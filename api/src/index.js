const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const { createSession, getSession } = require('./sessions');
const { authorizeHelenSession, signHelenAccess } = require('./verify');

const PORT = Number(process.env.PORT) || 5055;
const HELEN_API_KEY = process.env.HELEN_API_KEY || 'change-me-helen-demo-key';
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || `http://127.0.0.1:${PORT}`).replace(
  /\/$/,
  ''
);

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// CSP: allow embedding in HelenAI App Station + local dev
app.use((req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    "frame-ancestors 'self' https://app.helenai.org https://*.helenai.org http://localhost:* http://127.0.0.1:* https://localhost:* http://*.localhost:*"
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

function parseSessionBody(req) {
  const body = req.body || {};
  if (body.helen_access && typeof body.helen_access === 'string' && !body.iss) {
    const lastDot = body.helen_access.lastIndexOf('.');
    if (lastDot > 0) {
      try {
        const payloadB64 = body.helen_access.slice(0, lastDot);
        const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
        return { ...decoded, helen_access: body.helen_access, api_key: body.api_key };
      } catch {
        /* ignore decode errors */
      }
    }
  }
  return body;
}

function handleHelenSession(req, res) {
  const body = parseSessionBody(req);
  req.body = body;

  const auth = authorizeHelenSession(req, HELEN_API_KEY);
  if (!auth.ok) {
    return res.status(401).json({
      error: 'Unauthorized',
      message:
        'Provide Authorization: Bearer {API_KEY} / X-Api-Key, or a valid helen_access signature.',
    });
  }

  const now = Math.floor(Date.now() / 1000);
  if (body.exp && Number(body.exp) < now) {
    return res.status(401).json({ error: 'Session expired' });
  }

  const session = createSession({
    sub: body.sub,
    name: body.name,
    email: body.email,
    app: body.app,
    session: body.session,
  });

  const url = `${PUBLIC_BASE_URL}/app?sid=${encodeURIComponent(session.id)}`;

  // HelenAI browser fallback posts an HTML form into /session. Redirect to the
  // logged-in app instead of showing raw JSON in the iframe.
  const wantsHtml =
    req.is('application/x-www-form-urlencoded') ||
    req.is('multipart/form-data') ||
    (typeof req.accepts === 'function' && req.accepts(['html', 'json']) === 'html');
  if (wantsHtml) {
    return res.redirect(302, url);
  }

  return res.json({ url });
}

app.post('/session', handleHelenSession);
app.post('/', handleHelenSession);

app.get('/api/me', (req, res) => {
  const sid = req.query.sid || req.get('X-Session-Id');
  const session = getSession(sid);
  if (!session) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
  return res.json({
    user: session.user,
    sid: session.id,
  });
});

// Local demo helper — creates a signed session without HelenAI
app.post('/api/demo-login', (req, res) => {
  const name = req.body?.name || 'Demo User';
  const email = req.body?.email || 'demo@helenai.local';
  const claims = {
    iss: 'helenai',
    sub: 1,
    app: 'quickdesk',
    session: Date.now(),
    name,
    email,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  const helen_access = signHelenAccess(claims, HELEN_API_KEY);
  const session = createSession(claims);
  const url = `${PUBLIC_BASE_URL}/app?sid=${encodeURIComponent(session.id)}`;
  return res.json({ url, helen_access, claims });
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    app: 'QuickDesk',
    publicBase: PUBLIC_BASE_URL,
  });
});

const webDist = path.join(__dirname, '..', '..', 'web', 'dist');
if (fs.existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get(['/app', '/app/', '/'], (req, res) => {
    res.sendFile(path.join(webDist, 'index.html'));
  });
} else {
  app.get(['/app', '/app/', '/'], (_req, res) => {
    res
      .status(200)
      .type('html')
      .send(`<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>QuickDesk</title></head>
<body style="font-family:system-ui;padding:2rem;max-width:40rem">
  <h1>QuickDesk API</h1>
  <p>API is running. Build the React app:</p>
  <pre>cd web && npm install && npm run build</pre>
  <p><a href="/api/health">/api/health</a></p>
</body></html>`);
  });
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`QuickDesk API listening on ${PUBLIC_BASE_URL} (port ${PORT})`);
  console.log(`HelenAI App API URL: ${PUBLIC_BASE_URL}/session`);
  console.log(`API key: ${HELEN_API_KEY}`);
});
