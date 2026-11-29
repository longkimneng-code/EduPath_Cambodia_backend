'use strict';

export async function up(queryInterface, Sequelize) {
  const tableInfo = await queryInterface.describeTable('users');

  if (!tableInfo.google_id) {
    await queryInterface.addColumn('users', 'google_id', {
      type: Sequelize.STRING(255),
      allowNull: true,
      defaultValue: null,
    });
  }

  const indexes = await queryInterface.showIndex('users');
  const hasGoogleIdIndex = indexes.some(
    (idx) =>
      idx.name === 'uniq_users_google_id' ||
      (idx.unique &&
        Array.isArray(idx.fields) &&
        idx.fields.length === 1 &&
        idx.fields[0].attribute === 'google_id')
  );

  if (!hasGoogleIdIndex) {
    await queryInterface.addIndex('users', ['google_id'], {
      name: 'uniq_users_google_id',
      unique: true,
    });
  }

  if (tableInfo.password_hash && tableInfo.password_hash.allowNull === false) {
    await queryInterface.changeColumn('users', 'password_hash', {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
  }
}

export async function down(queryInterface, Sequelize) {
  const tableInfo = await queryInterface.describeTable('users');
  const indexes = await queryInterface.showIndex('users');

  if (indexes.some((idx) => idx.name === 'uniq_users_google_id')) {
    await queryInterface.removeIndex('users', 'uniq_users_google_id');
  }

  if (tableInfo.google_id) {
    await queryInterface.removeColumn('users', 'google_id');
  }

  if (tableInfo.password_hash) {
    const [rows] = await queryInterface.sequelize.query(
      'SELECT COUNT(*) AS nullCount FROM users WHERE password_hash IS NULL'
    );
    if (Number(rows[0].nullCount) === 0) {
      await queryInterface.changeColumn('users', 'password_hash', {
        type: Sequelize.STRING(255),
        allowNull: false,
      });
    }
  }
}
