const crypto = require('crypto');

/** @type {Map<string, { id: string, user: object, createdAt: number }>} */
const sessions = new Map();

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function createSession(user) {
  const id = crypto.randomBytes(16).toString('hex');
  const record = {
    id,
    user: {
      sub: user.sub,
      name: user.name || 'HelenAI User',
      email: user.email || '',
      app: user.app || '',
      session: user.session,
    },
    createdAt: Date.now(),
  };
  sessions.set(id, record);
  return record;
}

function getSession(id) {
  if (!id) return null;
  const record = sessions.get(id);
  if (!record) return null;
  if (Date.now() - record.createdAt > SESSION_TTL_MS) {
    sessions.delete(id);
    return null;
  }
  return record;
}

module.exports = { createSession, getSession };
