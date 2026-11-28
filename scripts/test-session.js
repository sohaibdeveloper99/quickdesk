/**
 * Quick acceptance check for POST /session
 */
const crypto = require('crypto');

const BASE = process.env.PUBLIC_BASE_URL || 'http://127.0.0.1:5055';
const KEY = process.env.HELEN_API_KEY || 'change-me-helen-demo-key';

async function main() {
  const claims = {
    iss: 'helenai',
    sub: 123,
    app: 'quickdesk',
    session: 456,
    name: 'Test User',
    email: 'test@example.com',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const signature = crypto.createHmac('sha256', KEY).update(payload).digest('hex');
  const helen_access = `${payload}.${signature}`;

  const res = await fetch(`${BASE}/session`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KEY}`,
      'X-Api-Key': KEY,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ...claims, helen_access }),
  });

  const data = await res.json();
  console.log('status', res.status);
  console.log(data);

  if (!res.ok || !data.url) {
    process.exit(1);
  }

  const sid = new URL(data.url).searchParams.get('sid');
  const me = await fetch(`${BASE}/api/me?sid=${sid}`);
  const meData = await me.json();
  console.log('me', meData);

  if (!me.ok || !meData.user) process.exit(1);
  console.log('OK — session acceptance passed');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
