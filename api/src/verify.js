const crypto = require('crypto');

function timingSafeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verify helen_access HMAC-SHA256 using the API key.
 * Accepted forms:
 *   - "payload.signature" where signature = HMAC-SHA256(apiKey, payload) as hex or base64url
 *   - signature over a canonical JSON of claims (iss, sub, app, session, name, email, iat, exp)
 */
function verifyHelenAccess(body, apiKey) {
  if (!body || !apiKey) return false;
  const helenAccess = body.helen_access;
  if (!helenAccess || typeof helenAccess !== 'string') return false;

  const lastDot = helenAccess.lastIndexOf('.');
  if (lastDot <= 0) return false;

  const payloadPart = helenAccess.slice(0, lastDot);
  const signature = helenAccess.slice(lastDot + 1);
  if (!signature) return false;

  const candidates = [
    crypto.createHmac('sha256', apiKey).update(payloadPart).digest('hex'),
    crypto.createHmac('sha256', apiKey).update(payloadPart).digest('base64url'),
    crypto.createHmac('sha256', apiKey).update(payloadPart).digest('base64'),
  ];

  const claims = {
    iss: body.iss,
    sub: body.sub,
    app: body.app,
    session: body.session,
    name: body.name,
    email: body.email,
    iat: body.iat,
    exp: body.exp,
  };
  const canonical = JSON.stringify(claims);
  candidates.push(
    crypto.createHmac('sha256', apiKey).update(canonical).digest('hex'),
    crypto.createHmac('sha256', apiKey).update(canonical).digest('base64url')
  );

  return candidates.some((expected) => timingSafeEqual(expected, signature));
}

/**
 * Extract API key from Authorization Bearer or X-Api-Key header.
 */
function extractApiKey(req) {
  const xKey = req.get('X-Api-Key');
  if (xKey) return xKey.trim();

  const auth = req.get('Authorization') || '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (match) return match[1].trim();

  return null;
}

/**
 * Authorize a HelenAI session POST.
 * - Prefer header API key match
 * - Allow browser form-POST fallback when helen_access verifies with the configured key
 */
function authorizeHelenSession(req, apiKey) {
  const provided = extractApiKey(req);
  if (provided && timingSafeEqual(provided, apiKey)) {
    return { ok: true, via: 'header' };
  }

  // Form-POST / browser fallback: no Authorization header, rely on helen_access HMAC
  if (verifyHelenAccess(req.body, apiKey)) {
    return { ok: true, via: 'helen_access' };
  }

  // Local demo helper: if body includes a matching api_key field (never required in prod docs)
  if (req.body && req.body.api_key && timingSafeEqual(String(req.body.api_key), apiKey)) {
    return { ok: true, via: 'body' };
  }

  return { ok: false, via: null };
}

/**
 * Build a demo helen_access token for local testing.
 */
function signHelenAccess(claims, apiKey) {
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const signature = crypto.createHmac('sha256', apiKey).update(payload).digest('hex');
  return `${payload}.${signature}`;
}

module.exports = {
  verifyHelenAccess,
  extractApiKey,
  authorizeHelenSession,
  signHelenAccess,
  timingSafeEqual,
};
