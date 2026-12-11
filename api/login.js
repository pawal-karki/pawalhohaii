// POST {email, password, mode: 'login'|'signup', name?} -> {token, name, email, data}.
import { getDb, hashPassword, checkPassword, makeToken, normEmail, EMAIL_RE, isDisabled, logLogin } from './_db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const email = normEmail(req.body?.email), password = String(req.body?.password ?? '');
  const signup = req.body?.mode === 'signup', name = String(req.body?.name ?? '').trim();
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'email' });
  if (password.length < 6 || password.length > 100) return res.status(400).json({ error: 'password' });
  if (signup && (!name || name.length > 30)) return res.status(400).json({ error: 'name' });
  const db = await getDb();
  const { rows: [u] } = await db.execute({ sql: 'SELECT name, salt, hash FROM accounts WHERE email = ?', args: [email] });
  let display;
  if (signup) {
    if (u) return res.status(409).json({ error: 'taken' });
    const { salt, hash } = hashPassword(password);
    await db.execute({ sql: 'INSERT INTO accounts (email, name, salt, hash, created) VALUES (?, ?, ?, ?, ?)', args: [email, name, salt, hash, Date.now()] });
    display = name;
    await logLogin(db, req, email, 'signup', true);
  } else {
    if (!u) return res.status(404).json({ error: 'nouser' });
    if (!checkPassword(password, u.salt, u.hash)) { await logLogin(db, req, email, 'login', false); return res.status(401).json({ error: 'wrong' }); }
    if (await isDisabled(db, email)) { await logLogin(db, req, email, 'blocked', false); return res.status(403).json({ error: 'disabled' }); }
    display = u.name;
    await logLogin(db, req, email, 'login', true);
  }
  const { rows: [p] } = await db.execute({ sql: 'SELECT data FROM account_progress WHERE email = ?', args: [email] });
  res.json({ token: makeToken(email), name: display, email, created: signup, data: p ? JSON.parse(p.data) : null });
}
