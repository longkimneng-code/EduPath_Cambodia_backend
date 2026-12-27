import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GUEST_CREDITS, quickReply, useGuestCredit, usesGuestCredit } from '../src/service/aiGuestPolicy.js';

test('acknowledgments are free while greetings with actual questions go to AI', () => {
  for (const prompt of ['ok bro', 'Hello!', 'what is EduPath?', 'tell me sth', 'Thanks.']) {
    assert.ok(quickReply(prompt, 'en'));
  }
  assert.equal(quickReply('Hi, suggest a major for me.', 'en'), null);
  assert.equal(quickReply('ok bro, compare computer science and IT', 'en'), null);
});

test('only replies over 120 words and finished assessments use a credit', () => {
  const freeReply = 'university '.repeat(120);
  assert.equal(usesGuestCredit('chat', { reply: `**${freeReply.trim()}**!\n` }), false);
  assert.equal(usesGuestCredit('chat', { reply: `${freeReply}college.` }), true);
  assert.equal(usesGuestCredit('chat', { reply: 'សូមអរគុណ'.repeat(61) }), true);
  assert.equal(usesGuestCredit('assessment', { studentSummary: 'Short result' }), true);
});

test('charges five shared credits, excludes short replies and failures, and rejects overlapping requests', async () => {
  let used = 0;
  let busy = false;
  const store = {
    async reserve() {
      if (busy || used === GUEST_CREDITS) return null;
      busy = true;
      return 'reservation';
    },
    async finish(_id, reservation, charge) {
      assert.equal(reservation, 'reservation');
      if (charge) used++;
      busy = false;
    },
  };
  await useGuestCredit(store, 'guest', 'chat', () => ({ reply: 'Hi' }));
  await assert.rejects(useGuestCredit(store, 'guest', 'assessment', () => { throw new Error('Unavailable'); }));
  assert.equal(used, 0);
  const generated = { reply: 'university '.repeat(121) };
  const first = useGuestCredit(store, 'guest', 'assessment', () => generated);
  assert.equal(await useGuestCredit(store, 'guest', 'chat', () => assert.fail('overlapping call')), null);
  assert.deepEqual(await first, generated);
  for (let index = 1; index < 5; index++) {
    assert.deepEqual(await useGuestCredit(store, 'guest', 'chat', () => generated), generated);
  }
  assert.equal(await useGuestCredit(store, 'guest', 'chat', () => assert.fail('sixth call')), null);
  assert.equal(used, GUEST_CREDITS);
});
