import { useEffect, useMemo, useState } from 'react';
import { demoLogin, fetchMe } from './api.js';
import './App.css';

const NOTE_KEY = 'quickdesk-note';
const TODO_KEY = 'quickdesk-todos';
const COUNTER_KEY = 'quickdesk-counter';
const SID_KEY = 'quickdesk-sid';

function readSid() {
  const params = new URLSearchParams(window.location.search);
  return params.get('sid') || localStorage.getItem(SID_KEY) || '';
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(TODO_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [sid, setSid] = useState(() => readSid());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(sid));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [note, setNote] = useState(() => localStorage.getItem(NOTE_KEY) || '');
  const [copied, setCopied] = useState(false);
  const [todoText, setTodoText] = useState('');
  const [todos, setTodos] = useState(() => loadTodos());
  const [count, setCount] = useState(() => Number(localStorage.getItem(COUNTER_KEY) || 0));

  const greeting = useMemo(() => (user ? user.name || 'there' : ''), [user]);

  useEffect(() => {
    if (!sid) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    fetchMe(sid)
      .then((data) => {
        if (cancelled) return;
        setUser(data.user);
        localStorage.setItem(SID_KEY, data.sid);
        setSid(data.sid);
      })
      .catch((err) => {
        if (cancelled) return;
        setUser(null);
        setError(err.message || 'Could not load session');
        localStorage.removeItem(SID_KEY);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sid]);

  useEffect(() => {
    localStorage.setItem(NOTE_KEY, note);
  }, [note]);

  useEffect(() => {
    localStorage.setItem(TODO_KEY, JSON.stringify(todos));
  }, [todos]);

  useEffect(() => {
    localStorage.setItem(COUNTER_KEY, String(count));
  }, [count]);

  async function handleDemoLogin() {
    setBusy(true);
    setError('');
    try {
      const data = await demoLogin({
        name: 'Helen Demo',
        email: 'helen.demo@example.com',
      });
      const nextSid = new URL(data.url).searchParams.get('sid');
      const url = new URL(window.location.href);
      url.pathname = '/app';
      url.searchParams.set('sid', nextSid);
      window.history.replaceState({}, '', url.toString());
      setSid(nextSid);
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setBusy(false);
    }
  }

  async function copyNote() {
    if (!note.trim()) return;
    try {
      await navigator.clipboard.writeText(note);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setError('Could not copy');
    }
  }

  function addTodo(e) {
    e.preventDefault();
    const text = todoText.trim();
    if (!text) return;
    setTodos((prev) => [{ id: Date.now(), text, done: false }, ...prev].slice(0, 50));
    setTodoText('');
  }

  function toggleTodo(id) {
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  function removeTodo(id) {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  }

  if (loading) {
    return (
      <div className="shell center">
        <div className="card quiet">
          <p className="brand">QuickDesk</p>
          <p>Opening your workspace…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="shell center">
        <div className="gate">
          <p className="brand">QuickDesk</p>
          <h1>Sign in through HelenAI</h1>
          <p className="lede">
            HelenAI posts a signed session to this app&apos;s API. After that, you get a simple desk
            for notes, todos, and a counter.
          </p>
          {error ? <p className="error">{error}</p> : null}
          <button type="button" className="primary" onClick={handleDemoLogin} disabled={busy}>
            {busy ? 'Starting…' : 'Try local demo login'}
          </button>
          <p className="hint">
            Local App API URL: <code>http://127.0.0.1:5055/session</code>
            <br />
            API key: <code>change-me-helen-demo-key</code>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <header className="top">
        <div>
          <p className="brand">QuickDesk</p>
          <h1>Your desk</h1>
          <p className="lede">
            Hello, <strong>{greeting}</strong>
            {user.email ? (
              <>
                {' '}
                · <span className="muted">{user.email}</span>
              </>
            ) : null}
          </p>
        </div>
      </header>

      <main className="workspace">
        <section className="panel">
          <div className="result-head">
            <label className="label" htmlFor="note">
              Quick note
            </label>
            <button type="button" className="ghost" disabled={!note.trim()} onClick={copyNote}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <textarea
            id="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Jot something down… saved on this device."
            rows={10}
          />
          <button type="button" className="ghost clear-btn" onClick={() => setNote('')}>
            Clear note
          </button>
        </section>

        <section className="panel">
          <label className="label" htmlFor="todo">
            Todos
          </label>
          <form className="todo-form" onSubmit={addTodo}>
            <input
              id="todo"
              value={todoText}
              onChange={(e) => setTodoText(e.target.value)}
              placeholder="Add a task…"
            />
            <button type="submit" className="primary inline">
              Add
            </button>
          </form>
          {todos.length === 0 ? (
            <p className="muted">No tasks yet.</p>
          ) : (
            <ul className="todo-list">
              {todos.map((t) => (
                <li key={t.id} className={t.done ? 'done' : ''}>
                  <label>
                    <input type="checkbox" checked={t.done} onChange={() => toggleTodo(t.id)} />
                    <span>{t.text}</span>
                  </label>
                  <button type="button" className="ghost tiny" onClick={() => removeTodo(t.id)}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <section className="history counter-panel">
        <h2>Counter</h2>
        <p className="counter-value">{count}</p>
        <div className="actions">
          <button type="button" className="tool" onClick={() => setCount((c) => c - 1)}>
            −1
          </button>
          <button type="button" className="tool" onClick={() => setCount(0)}>
            Reset
          </button>
          <button type="button" className="tool" onClick={() => setCount((c) => c + 1)}>
            +1
          </button>
        </div>
      </section>

      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
