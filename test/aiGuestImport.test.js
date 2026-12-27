import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

test('imports once, reads by account, and rejects an import already claimed by another account', {
  skip: !mock.module && 'Requires --experimental-test-module-mocks',
}, async () => {
  const rows = new Map();
  const matches = (row, where) => row && Object.entries(where).every(([key, value]) => row[key] === value);
  mock.module('../src/model/aiGuestSession.js', { namedExports: { AiGuestSession: {
    async findOrCreate({ where }) {
      if (!rows.has(where.id)) rows.set(where.id, { ...where, ownerId: null });
    },
    async update(values, { where }) {
      const row = rows.get(where.id);
      if (!matches(row, where)) return [0];
      Object.assign(row, values);
      return [1];
    },
    async findOne({ where }) { return rows.get(where.id)?.ownerId === where.ownerId; },
    async findAll({ where }) { return [...rows.values()].filter(row => matches(row, where)); },
  } } });
  const { importGuestChat, listImportedChats } = await import('../src/controller/aiGuestController.js');
  const messages = [{ id: 'm-1', role: 'user', type: 'text', text: 'Help me choose a major' }];
  const req = (id, body = { messages, lang: 'en' }) => ({
    user: { id }, body,
    get: () => 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  });
  const res = () => ({
    statusCode: 200, set() {},
    status(code) { this.statusCode = code; return this; },
    json(data) { this.data = data; return this; },
  });
  assert.equal((await importGuestChat(req(1), res())).statusCode, 200);
  assert.equal((await importGuestChat(req(1, { lang: 'en', messages: [{ ...messages[0], text: 'retry' }] }), res())).statusCode, 200);
  assert.equal((await importGuestChat(req(2), res())).statusCode, 409);
  assert.deepEqual((await listImportedChats(req(2), res())).data.conversations, []);
  assert.deepEqual((await listImportedChats(req(1), res())).data.conversations[0].messages, messages);
});
