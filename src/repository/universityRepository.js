import {Op, QueryTypes, Transaction} from "sequelize";
import {University, Major, UniversityMajor, Department, Event, Facility, Favorite, Review, Scholarship} from "../model/index.js";
import {ApiError} from "../utils/ApiError.js";

const universityLinks = [
    [Department, "university_id"],
    [Event, "university_id"],
    [Facility, "university_id"],
    [Favorite, "university_id"],
    [Review, "university_id"],
    [Scholarship, "university_id"],
    [UniversityMajor, "universityId"],
];
const unsafeDeletion = () => ApiError.serviceUnavailable("University deletion is unavailable because linked records could not be checked safely.");

async function assertUniversityDeleteSupport(sequelize, transaction) {
    if (sequelize.getDialect() !== "mysql") throw unsafeDeletion();
    const [server] = await sequelize.query("SELECT VERSION() AS version, @@version_comment AS versionComment", {
        type: QueryTypes.SELECT,
        transaction,
    });
    if (/tidb/i.test(`${server?.version} ${server?.versionComment}`)) {
        throw ApiError.serviceUnavailable("University deletion is unavailable on TiDB because safe deletion cannot be verified.");
    }
    if (!/^8\./.test(server?.version ?? "")) throw unsafeDeletion();
}

const cardAttributes = [
    "id",
    "slug",
    "name",
    "shortName",
    "description",
    "type",
    "province",
    "website",
    "imageUrl",
    "logoUrl",
    "tuitionMin",
    "tuitionMax",
    "currency",
    "tuitionPeriod",
    "isFeatured",
    "sourceUrl",
    "informationVerifiedAt",
];
const majorInclude = {model: Major, as: "majors", through: {attributes: []}};
const literalSearch = (value) => value.replace(/[\\%_]/g, "\\$&");

export function buildUniversityWhere(query, matchingIds) {
    const where = {};
    if (query.search) {
        const pattern = `%${literalSearch(query.search)}%`;
        where[Op.or] = ["name", "shortName"].map((field) => ({[field]: {[Op.like]: pattern}}));
    }
    if (query.location) where.province = query.location;
    if (query.type) where.type = query.type;
    if (query.featured !== undefined) where.isFeatured = query.featured;
    if (matchingIds !== undefined) where.id = {[Op.in]: matchingIds};
    return where;
}

export function universityOrder(sort) {
    return {
        name: [
            ["name", "ASC"],
            ["id", "ASC"],
        ],
        name_desc: [
            ["name", "DESC"],
            ["id", "ASC"],
        ],
        newest: [
            ["createdAt", "DESC"],
            ["id", "DESC"],
        ],
        tuition_asc: [
            ["tuitionMin", "ASC"],
            ["id", "ASC"],
        ],
    }[sort];
}

export const universityRepository = {
    create(values) {
        return University.create(values);
    },
    async update(id, getChanges) {
        return University.sequelize.transaction(async (transaction) => {
            const university = await University.findByPk(id, {transaction, lock: transaction.LOCK.UPDATE});
            if (!university) return null;
            const changes = getChanges(university);
            if (changes.name && changes.name !== university.name) {
                const existing = await University.findOne({
                    where: {name: changes.name, id: {[Op.ne]: id}},
                    transaction,
                });
                if (existing) return {duplicate: true};
            }
            await university.update(changes, {transaction});
            return {university};
        });
    },
    async list(query) {
        // Filter on the join table first so pagination counts universities, not joined majors.
        const matchingIds =
            query.majorId === undefined
                ? undefined
                : (
                      await UniversityMajor.findAll({
                          where: {majorId: query.majorId},
                          attributes: ["universityId"],
                          raw: true,
                      })
                  ).map((row) => row.universityId);
        return University.findAndCountAll({
            attributes: cardAttributes,
            where: buildUniversityWhere(query, matchingIds),
            include: [majorInclude],
            distinct: true,
            order: universityOrder(query.sort),
            limit: query.limit,
            offset: query.offset,
        });
    },
    async assertDeleteSupport() {
        await assertUniversityDeleteSupport(University.sequelize);
    },
    async destroy(id) {
        const sequelize = University.sequelize;
        if (sequelize.getDialect() !== "mysql") throw unsafeDeletion();

        return sequelize.transaction({isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ}, async (transaction) => {
            await assertUniversityDeleteSupport(sequelize, transaction);
            const lockOptions = {transaction, lock: transaction.LOCK.UPDATE};
            const university = await University.findByPk(id, {...lockOptions, attributes: ["id"]});
            if (!university) return null;

            // InnoDB locking reads protect the matching child ranges, including empty ranges,
            // until commit. Keep every checked table open in the transaction while checking its engine.
            for (const [model, field] of universityLinks) {
                const linked = await model.findOne({
                    ...lockOptions,
                    attributes: [field],
                    where: {[field]: id},
                    raw: true,
                });
                if (linked) return {linked: true};
            }

            const parentTable = University.getTableName();
            const childColumns = new Map(universityLinks.map(([model, field]) => [
                model.getTableName(), model.rawAttributes[field].field,
            ]));
            const tables = [parentTable, ...childColumns.keys()];
            const tableEngines = await sequelize.query(`
                SELECT TABLE_NAME AS tableName, ENGINE AS engine
                FROM INFORMATION_SCHEMA.TABLES
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (:tables)
            `, {type: QueryTypes.SELECT, transaction, replacements: {tables}});
            if (!tables.every(table => tableEngines.some(row => row.tableName === table && row.engine === "InnoDB"))) {
                throw unsafeDeletion();
            }

            // The InnoDB dictionary also includes inbound keys from schemas the app cannot read.
            const foreignKeys = await sequelize.query(`
                SELECT SUBSTRING(fk.FOR_NAME, CHAR_LENGTH(DATABASE()) + 2) AS tableName,
                       LEFT(fk.FOR_NAME, CHAR_LENGTH(DATABASE()) + 1) = CONCAT(DATABASE(), '/') AS localSchema,
                       fk.N_COLS AS columnCount, cols.FOR_COL_NAME AS columnName, cols.REF_COL_NAME AS parentColumn
                FROM INFORMATION_SCHEMA.INNODB_FOREIGN AS fk
                JOIN INFORMATION_SCHEMA.INNODB_FOREIGN_COLS AS cols ON cols.ID = fk.ID
                WHERE fk.REF_NAME = CONCAT(DATABASE(), '/', :parentTable)
            `, {type: QueryTypes.SELECT, transaction, replacements: {parentTable}});
            const checkedTables = new Set();
            for (const key of foreignKeys) {
                if (Number(key.localSchema) !== 1 || Number(key.columnCount) !== 1 || key.parentColumn !== "id" ||
                    childColumns.get(key.tableName) !== key.columnName) {
                    throw unsafeDeletion();
                }
                checkedTables.add(key.tableName);
            }
            if (checkedTables.size !== childColumns.size) throw unsafeDeletion();

            await University.destroy({where: {id}, transaction});
            return {linked: false};
        });
    },
    findById(id) {
        return University.findByPk(id, {include: [majorInclude]});
    },
    async filters() {
        const [rows, majors] = await Promise.all([
            University.findAll({
                attributes: ["province"],
                group: ["province"],
                order: [["province", "ASC"]],
                raw: true,
            }),
            Major.findAll({attributes: ["id", "name", "degreeLevel"], order: [["name", "ASC"]]}),
        ]);
        return {locations: rows.map((row) => row.province), majors, types: ["public", "private"]};
    },
    async homepage(limit) {
        const [featuredUniversities, universities, majors, locations] = await Promise.all([
            University.findAll({
                attributes: cardAttributes,
                where: {isFeatured: true},
                include: [majorInclude],
                order: [
                    ["name", "ASC"],
                    ["id", "ASC"],
                ],
                limit,
            }),
            University.count(),
            Major.count(),
            University.count({distinct: true, col: "province"}),
        ]);
        return {featuredUniversities, stats: {universities, majors, locations}};
    },
};
