export const GUEST_CREDITS = 5;
export const guestIdPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const FREE_REPLY_WORDS = 120;
const wordSegmenter = new Intl.Segmenter('km', { granularity: 'word' });

export function quickReply(message, language) {
  if (typeof message !== 'string') return null;
  const text = message.trim().toLowerCase().replace(/[.!?]+$/, '').trim().replace(/\s+/g, ' ');
  const khmer = language === 'km';
  if (/^(hi|hello|hey|សួស្តី)$/.test(text)) {
    return khmer ? 'សួស្តី! តើអ្នកចង់ស្វែងរកជំនាញ សាកលវិទ្យាល័យ ឬអាហារូបករណ៍?' : 'Hi! Would you like to explore majors, universities, or scholarships?';
  }
  if (/^(ok(?:ay)?(?: bro)?|good|got it|cool|thanks(?: bro)?|thank you|អរគុណ)$/.test(text)) {
    return khmer ? 'រីករាយដែលបានជួយ!' : 'Happy to help!';
  }
  if (/^(what is edupath|what’s edupath|what's edupath)$/.test(text)) {
    return khmer ? 'EduPath ជួយអ្នកស្វែងរកជំនាញ សាកលវិទ្យាល័យ និងអាហារូបករណ៍។' : 'EduPath helps you find majors, universities, and scholarships in Cambodia.';
  }
  if (text === 'tell me something' || text === 'tell me sth') {
    return khmer ? 'តើអ្នកចង់ស្វែងរកជំនាញ ប្រៀបធៀបសាកលវិទ្យាល័យ ឬរកអាហារូបករណ៍?' : 'Try asking me to suggest a major, compare universities, or find scholarships.';
  }
  return null;
}

export function usesGuestCredit(kind, result) {
  if (kind !== 'chat') return true;
  if (typeof result?.reply !== 'string') return false;
  let words = 0;
  for (const part of wordSegmenter.segment(result.reply)) {
    if (part.isWordLike && ++words > FREE_REPLY_WORDS) return true;
  }
  return false;
}

export async function useGuestCredit(store, id, kind, work) {
  const reservation = await store.reserve(id);
  if (!reservation) return null;
  let charge = false;
  try {
    const result = await work();
    charge = usesGuestCredit(kind, result);
    return result;
  } finally {
    await store.finish(id, reservation, charge);
  }
}
