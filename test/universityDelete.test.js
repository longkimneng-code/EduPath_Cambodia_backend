import assert from 'node:assert/strict';
import { mock, test as nodeTest } from 'node:test';
import { ForeignKeyConstraintError } from 'sequelize';

const links = {
  Department: 'departments', Event: 'events', Facility: 'facilities', Favorite: 'favorites',
  Review: 'reviews', Scholarship: 'scholarships', UniversityMajor: 'university_majors',
};
const transaction = { LOCK: { UPDATE: 'UPDATE' } };
const models = Object.fromEntries(Object.entries(links).map(([name, table]) => {
  const field = name === 'UniversityMajor' ? 'universityId' : 'university_id';
  return [name, { getTableName: () => table, rawAttributes: { [field]: { field } } }];
}));
const keys = Object.values(models).map(model => ({
  tableName: model.getTableName(), columnName: Object.keys(model.rawAttributes)[0],
  localSchema: 1, columnCount: 1, parentColumn: 'id',
}));
const University = { getTableName: () => 'universities' };
const test = mock.module ? nodeTest : (name, run) => nodeTest(name, { skip: 'Requires --experimental-test-module-mocks' }, run);
let createUniversityService;
let createDiscoveryRoutes;
if (mock.module) {
  mock.module('../src/model/index.js', { namedExports: { ...models, University, Major: {} } });
  mock.module('../src/middleware/authMiddleware.js', { namedExports: {
    verifyToken: (req, res, next) => req.user ? next() : res.status(401).json({}),
  } });
  ({ createUniversityService } = await import('../src/service/universityService.js'));
  ({ createDiscoveryRoutes } = await import('../src/Route/discoveryRoutes.js'));
}

function setup({ linkedTable, missing, server, engines, inboundKeys = keys, queryFailure, deleteFailure,
  session = { checksEnabled: 1, txnMode: 'pessimistic' } } = {}) {
  const steps = [];
  University.sequelize = {
    getDialect: () => 'mysql',
    async transaction(options, callback) {
      assert.equal(options.isolationLevel, 'REPEATABLE READ');
      steps.push('begin');
      return callback(transaction);
    },
    async query(sql, options) {
      if (sql.includes('VERSION()')) {
        steps.push('version');
        return [server || { version: '8.0.42', versionComment: 'MySQL Community Server' }];
      }
      if (sql.includes('@@SESSION.foreign_key_checks')) {
        steps.push('session');
        return [session];
      }
      if (sql.includes('KEY_COLUMN_USAGE')) {
        steps.push('tidb-keys');
        assert.equal(options.replacements.parentTable, 'universities');
        if (queryFailure) throw queryFailure;
        return inboundKeys;
      }
      assert.equal(options.transaction, transaction);
      if (sql.includes('INFORMATION_SCHEMA.TABLES')) {
        steps.push('engines');
        return options.replacements.tables.map(tableName => ({ tableName, engine: engines || 'InnoDB' }));
      }
      assert.match(sql, /INNODB_FOREIGN_COLS/);
      steps.push('keys');
      if (queryFailure) throw queryFailure;
      return inboundKeys;
    },
  };
  const assertLock = (options) => {
    assert.equal(options.transaction, transaction);
    assert.equal(options.lock, 'UPDATE');
  };
  University.findByPk = async (id, options) => {
    steps.push('parent');
    assertLock(options);
    assert.equal(id, 42);
    return missing ? null : { id };
  };
  for (const model of Object.values(models)) {
    const table = model.getTableName();
    const field = Object.keys(model.rawAttributes)[0];
    model.findOne = async (options) => {
      steps.push(table);
      assertLock(options);
      assert.deepEqual(options.where, { [field]: 42 });
      return table === linkedTable ? { [field]: 42 } : null;
    };
  }
  University.destroy = async (options) => {
    steps.push('delete');
    assert.deepEqual(options, { where: { id: 42 }, transaction });
    if (deleteFailure) throw deleteFailure;
    return 1;
  };
  return { service: createUniversityService(), steps };
}

for (const linkedTable of Object.values(links)) {
  test(`refuses a university linked by ${linkedTable}`, async () => {
    const { service, steps } = setup({ linkedTable });
    await assert.rejects(service.remove('42'), { statusCode: 409 });
    assert.equal(steps.at(-1), linkedTable);
  });
}

test('locks and verifies all linked tables before the mocked DELETE', async () => {
  const { service, steps } = setup();
  assert.deepEqual(await service.remove('42'), { message: 'University removed.' });
  assert.deepEqual(steps, ['begin', 'version', 'parent', ...Object.values(links), 'engines', 'keys', 'delete']);
});

const tidb = { version: '8.0.11-TiDB-v8.5.3-serverless' };
test('TiDB verifies keys and checks all links before deleting an unlinked university', async () => {
  const { service, steps } = setup({ server: tidb });
  assert.deepEqual(await service.deleteCapability(), { guardedUniversityDeletion: 1 });
  assert.deepEqual(await service.remove('42'), { message: 'University removed.' });
  assert.deepEqual(steps, ['version', 'session', 'tidb-keys', 'begin', 'version', 'session', 'tidb-keys',
    'parent', ...Object.values(links), 'delete']);
});

test('TiDB never deletes a university with linked records', async () => {
  for (const linkedTable of Object.values(links)) {
    const { service, steps } = setup({ server: tidb, linkedTable });
    await assert.rejects(service.remove('42'), { statusCode: 409 });
    assert.equal(steps.at(-1), linkedTable);
  }
});

test('TiDB refuses deletion if checks, locking, or reference metadata are unavailable', async () => {
  for (const config of [
    { server: { version: '8.0.11-TiDB-v8.4.0' } },
    { session: { checksEnabled: 0, txnMode: 'pessimistic' } },
    { session: { checksEnabled: 1, txnMode: 'optimistic' } },
    { inboundKeys: keys.slice(1) },
    { inboundKeys: [...keys, { ...keys[0], tableName: 'unexpected' }] },
    { inboundKeys: [{ ...keys[0], localSchema: 0 }, ...keys.slice(1)] },
    { queryFailure: new Error('metadata denied') },
  ]) {
    const { service, steps } = setup({ server: tidb, ...config });
    await assert.rejects(service.deleteCapability(), { statusCode: 503 });
    await assert.rejects(service.remove('42'), { statusCode: 503 });
    assert.ok(!steps.includes('delete'));
  }
});

test('fails closed on mismatched engine, missing or unexpected keys, and unavailable metadata', async () => {
  const cases = [
    { engines: 'MyISAM' }, { inboundKeys: keys.slice(1) },
    { inboundKeys: [...keys, { ...keys[0], localSchema: 0 }] },
    { inboundKeys: [...keys, { ...keys[0], tableName: 'unrecognized' }] },
    { queryFailure: new Error('metadata denied') },
  ];
  for (const config of cases) {
    const { service, steps } = setup(config);
    await assert.rejects(service.remove('42'), { statusCode: 503 });
    assert.ok(!steps.includes('delete'));
  }
});

test('handles invalid and missing IDs and translates a database foreign key rejection', async () => {
  const missing = setup({ missing: true });
  await assert.rejects(missing.service.remove('no'), { status: 400 });
  assert.deepEqual(missing.steps, []);
  await assert.rejects(missing.service.remove('42'), { statusCode: 404 });
  const rejected = setup({ deleteFailure: new ForeignKeyConstraintError() });
  await assert.rejects(rejected.service.remove('42'), { statusCode: 409 });
});

test('both DELETE routes and capability require admin authorization without opening a listener', async () => {
  const { service, steps } = setup();
  const router = createDiscoveryRoutes(service);
  const request = (method, suffix, role) => new Promise((resolve, reject) => {
    const req = { method, url: '/universities/42' + suffix, user: role && { role } };
    const res = {
      statusCode: 200, headers: {},
      status(code) { this.statusCode = code; return this; },
      set(name, value) { this.headers[name] = value; return this; },
      json(body) { resolve({ status: this.statusCode, headers: this.headers, body }); },
    };
    router.handle(req, res, error => reject(error || new Error('No route matched')));
  });
  for (const [method, suffix] of [['GET', '/guarded-delete'], ['DELETE', '/guarded-delete'], ['DELETE', '']]) {
    assert.equal((await request(method, suffix)).status, 401);
    assert.equal((await request(method, suffix, 'student')).status, 403);
  }
  assert.deepEqual(steps, []);
  const capability = await request('GET', '/guarded-delete', 'admin');
  assert.equal(capability.headers['Cache-Control'], 'no-store');
  assert.deepEqual(capability.body, { guardedUniversityDeletion: 1 });
  assert.equal((await request('DELETE', '/guarded-delete', 'admin')).status, 200);
});
