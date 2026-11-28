export async function fetchMe(sid) {
  const res = await fetch(`/api/me?sid=${encodeURIComponent(sid)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Session lookup failed');
  }
  return data;
}

export async function demoLogin({ name, email } = {}) {
  const res = await fetch('/api/demo-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Demo login failed');
  }
  return data;
}
