import { Op } from 'sequelize';
import { randomUUID } from 'node:crypto';
import { AiGuestSession } from '../model/aiGuestSession.js';
import { GUEST_CREDITS, guestIdPattern, useGuestCredit } from '../service/aiGuestPolicy.js';
import { TIMEOUT_MS } from '../service/aiClientService.js';
import { ApiError } from '../utils/ApiError.js';

const store = {
  async reserve(id) {
    await AiGuestSession.findOrCreate({ where: { id } });
    const reservationId = randomUUID();
    const [updated] = await AiGuestSession.update({
      reservationId,
      reservationExpiresAt: new Date(Date.now() + TIMEOUT_MS + 30_000),
    }, { where: {
      id, used: { [Op.lt]: GUEST_CREDITS },
      [Op.or]: [{ reservationExpiresAt: null }, { reservationExpiresAt: { [Op.lte]: new Date() } }],
    } });
    return updated === 1 ? reservationId : null;
  },
  async finish(id, reservationId, charge) {
    const [updated] = await AiGuestSession.update({
      reservationId: null,
      reservationExpiresAt: null,
      ...(charge ? { used: AiGuestSession.sequelize.literal('used + 1') } : {}),
    }, { where: { id, reservationId } });
    if (updated !== 1) throw ApiError.serviceUnavailable('Your AI request expired. Please try again.');
  },
};

function guestId(req) {
  const id = req.get('X-AI-Guest');
  return typeof id === 'string' && guestIdPattern.test(id) ? id : null;
}

async function remaining(id) {
  const session = await AiGuestSession.findByPk(id, { attributes: ['used'] });
  return Math.max(0, GUEST_CREDITS - (session?.used ?? 0));
}

export async function guestStatus(req, res) {
  res.set('Cache-Control', 'no-store');
  if (req.user) return res.json({ remaining: null });
  const id = guestId(req);
  if (!id) return res.status(400).json({ message: 'Guest session is required.' });
  return res.json({ remaining: await remaining(id) });
}

export async function replyWithGuestQuota(req, res, kind, work, quick = false) {
  if (req.user || quick) return res.json({ success: true, data: await work() });
  const id = guestId(req);
  if (!id) return res.status(400).json({ message: 'Guest session is required.' });
  const data = await useGuestCredit(store, id, kind, work);
  if (data === null) {
    if (await remaining(id) > 0) {
      return res.status(429).json({ message: 'A guest AI request is already in progress. Try again shortly.' });
    }
    return res.status(429).json({ code: 'AI_GUEST_LIMIT', remaining: 0, message: 'Sign in to continue with EduPath AI.' });
  }
  return res.json({ success: true, data, remaining: await remaining(id) });
}

export async function importGuestChat(req, res) {
  const id = guestId(req);
  const { messages, lang, guidedState } = req.body || {};
  if (!id || !Array.isArray(messages) || !messages.length ||
      !messages.every(message => message && typeof message.id === 'string' &&
        ['user', 'model'].includes(message.role) && typeof message.text === 'string') ||
      !['en', 'km'].includes(lang)) {
    return res.status(400).json({ message: 'Invalid guest conversation.' });
  }
  const transcript = { messages, lang, guidedState };
  await AiGuestSession.findOrCreate({ where: { id } });
  const [updated] = await AiGuestSession.update({ ownerId: req.user.id, transcript }, {
    where: { id, ownerId: null },
  });
  if (!updated && !await AiGuestSession.findOne({ where: { id, ownerId: req.user.id }, attributes: ['id'] })) {
    return res.status(409).json({ message: 'This guest conversation was already saved.' });
  }
  return res.json({ imported: true });
}

export async function listImportedChats(req, res) {
  res.set('Cache-Control', 'no-store');
  const rows = await AiGuestSession.findAll({ where: { ownerId: req.user.id }, attributes: ['transcript'] });
  return res.json({ conversations: rows.map(row => row.transcript) });
}
