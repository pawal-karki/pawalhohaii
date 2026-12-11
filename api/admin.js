// Admin API for superadmin.pawal.com.np. POST {action, ...}; every action except "login" needs "Authorization: Bearer <admin token>".
// Passwords are never readable: users' are scrypt hashes, and the admin password is a hash too (env ADMIN_SALT/ADMIN_HASH, or admin_cfg after "changepw").
import { timingSafeEqual } from 'node:crypto';
import { getDb, hashPassword, checkPassword, sign, clientIp, normEmail, EMAIL_RE, isDisabled } from './_db.js';

const HOSTS = (process.env.ADMIN_HOSTS || 'superadmin.pawal.com.np').split(',');
const TTL = 12 * 36e5, WINDOW = 15 * 6e4, MAX_FAILS = 5;

const adminToken = () => {
  const body = Buffer.from(JSON.stringify({ admin: true, exp: Date.now() + TTL })).toString('base64url');
  return `${body}.${sign(body)}`;
};
function isAdmin(req) {
  const [body, sig] = (req.headers.authorization || '').replace(/^Bearer /, '').split('.');
  if (!body || !sig || sig.length !== 43 || !timingSafeEqual(Buffer.from(sig), Buffer.from(sign(body)))) return false;
  const t = JSON.parse(Buffer.from(body, 'base64url').toString());
  return t.admin === true && t.exp > Date.now();
}
async function adminCred(db) {
  const { rows: [r] } = await db.execute("SELECT v FROM admin_cfg WHERE k = 'cred'");
  return r ? JSON.parse(r.v) : { salt: process.env.ADMIN_SALT, hash: process.env.ADMIN_HASH };
}
const okPw = p => typeof p === 'string' && p.length >= 6 && p.length <= 100;

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-robots-tag', 'noindex');
  const host = String(req.headers.host || '').split(':')[0];
  if (!HOSTS.includes(host)) return res.status(404).json({ error: 'nf' }); // the admin API only exists on the admin subdomain
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const b = req.body || {}, db = await getDb(), ip = clientIp(req);

  if (b.action === 'login') {
    const since = Date.now() - WINDOW;
    const { rows: [f] } = await db.execute({ sql: 'SELECT COUNT(*) AS n FROM admin_fail WHERE ip = ? AND t > ?', args: [ip, since] });
    if (f.n >= MAX_FAILS) return res.status(429).json({ error: 'locked' });
    const c = await adminCred(db);
    if (!c.salt || !c.hash || typeof b.password !== 'string' || !checkPassword(b.password, c.salt, c.hash)) {
      await db.execute({ sql: 'INSERT INTO admin_fail (ip, t) VALUES (?, ?)', args: [ip, Date.now()] });
      return res.status(401).json({ error: 'wrong' });
    }
    await db.execute({ sql: 'DELETE FROM admin_fail WHERE ip = ? OR t < ?', args: [ip, since] });
    return res.json({ token: adminToken() });
  }
  if (!isAdmin(req)) return res.status(401).json({ error: 'auth' });

  const email = normEmail(b.email), exists = async e => !!(await db.execute({ sql: 'SELECT 1 FROM accounts WHERE email = ?', args: [e] })).rows.length;
  const name = String(b.name ?? '').trim();

  switch (b.action) {
    case 'stats': {
      const one = async (sql, args = []) => (await db.execute({ sql, args })).rows[0].n;
      const day = Date.now() - 864e5;
      return res.json({
        users: await one('SELECT COUNT(*) AS n FROM accounts'),
        disabled: await one('SELECT COUNT(*) AS n FROM account_flags WHERE disabled = 1'),
        logins24: await one('SELECT COUNT(*) AS n FROM logins WHERE ok = 1 AND t > ?', [day]),
        failed24: await one('SELECT COUNT(*) AS n FROM logins WHERE ok = 0 AND t > ?', [day]),
      });
    }
    case 'users': {
      const q = `%${String(b.q ?? '').trim()}%`;
      const last = c => `(SELECT ${c} FROM logins WHERE email = a.email AND ok = 1 ORDER BY t DESC LIMIT 1)`;
      const { rows } = await db.execute({
        sql: `SELECT a.email, a.name, a.created, COALESCE(f.disabled, 0) AS disabled,
          ${last('t')} AS last_login, ${last('ip')} AS last_ip, ${last('country')} AS last_country, ${last('city')} AS last_city,
          COALESCE((SELECT COUNT(*) FROM json_each(p.data, '$.q')), 0) AS questions, COALESCE(json_array_length(p.data, '$.exams'), 0) AS exams
          FROM accounts a LEFT JOIN account_flags f ON f.email = a.email LEFT JOIN account_progress p ON p.email = a.email
          WHERE a.email LIKE ? OR a.name LIKE ? ORDER BY a.created DESC LIMIT 300`,
        args: [q, q],
      });
      return res.json({ users: rows });
    }
    case 'user': {
      const { rows: [u] } = await db.execute({ sql: 'SELECT email, name, created FROM accounts WHERE email = ?', args: [email] });
      if (!u) return res.status(404).json({ error: 'nouser' });
      const { rows: [p] } = await db.execute({ sql: 'SELECT data, updated FROM account_progress WHERE email = ?', args: [email] });
      const d = p ? JSON.parse(p.data) : {};
      const { rows: logins } = await db.execute({ sql: 'SELECT kind, ok, ip, country, city, ua, t FROM logins WHERE email = ? ORDER BY t DESC LIMIT 50', args: [email] });
      return res.json({ user: u, disabled: await isDisabled(db, email), progress: p ? { updated: p.updated, questions: Object.keys(d.q || {}).length, exams: d.exams || [] } : null, logins });
    }
    case 'logins': {
      const { rows } = await db.execute({
        sql: `SELECT email, kind, ok, ip, country, city, ua, t FROM logins ${b.failed ? 'WHERE ok = 0' : ''} ORDER BY t DESC LIMIT 200`,
      });
      return res.json({ logins: rows });
    }
    case 'create': {
      if (!EMAIL_RE.test(email) || !name || name.length > 30 || !okPw(b.password)) return res.status(400).json({ error: 'input' });
      if (await exists(email)) return res.status(409).json({ error: 'taken' });
      const { salt, hash } = hashPassword(b.password);
      await db.execute({ sql: 'INSERT INTO accounts (email, name, salt, hash, created) VALUES (?, ?, ?, ?, ?)', args: [email, name, salt, hash, Date.now()] });
      return res.json({ ok: true });
    }
    case 'update': { // rename and/or change the email (the email is the key everywhere, so move every row)
      const to = normEmail(b.newEmail || email);
      if (!name || name.length > 30 || !EMAIL_RE.test(to)) return res.status(400).json({ error: 'input' });
      if (!(await exists(email))) return res.status(404).json({ error: 'nouser' });
      if (to !== email && await exists(to)) return res.status(409).json({ error: 'taken' });
      await db.batch(to === email ? [{ sql: 'UPDATE accounts SET name = ? WHERE email = ?', args: [name, email] }] : [
        // copy the account to the new email first so the progress row's foreign key never dangles, then drop the old row
        { sql: 'INSERT INTO accounts (email, name, salt, hash, created) SELECT ?, ?, salt, hash, created FROM accounts WHERE email = ?', args: [to, name, email] },
        ...['account_progress', 'resets', 'account_flags', 'logins'].map(t => ({ sql: `UPDATE ${t} SET email = ? WHERE email = ?`, args: [to, email] })),
        { sql: 'DELETE FROM accounts WHERE email = ?', args: [email] },
      ], 'write');
      return res.json({ ok: true, email: to });
    }
    case 'setpassword': { // stores a fresh scrypt hash; the old sessions stay valid until they expire (disable the account to cut them)
      if (!okPw(b.password)) return res.status(400).json({ error: 'input' });
      if (!(await exists(email))) return res.status(404).json({ error: 'nouser' });
      const { salt, hash } = hashPassword(b.password);
      await db.batch([
        { sql: 'UPDATE accounts SET salt = ?, hash = ? WHERE email = ?', args: [salt, hash, email] },
        { sql: 'DELETE FROM resets WHERE email = ?', args: [email] },
      ], 'write');
      return res.json({ ok: true });
    }
    case 'disable':
      await db.execute({ sql: 'INSERT INTO account_flags (email, disabled) VALUES (?, ?) ON CONFLICT(email) DO UPDATE SET disabled = excluded.disabled', args: [email, b.disabled ? 1 : 0] });
      return res.json({ ok: true });
    case 'clearprogress':
      await db.execute({ sql: 'DELETE FROM account_progress WHERE email = ?', args: [email] });
      return res.json({ ok: true });
    case 'delete':
      await db.batch(['account_progress', 'resets', 'account_flags', 'accounts'].map(t => ({ sql: `DELETE FROM ${t} WHERE email = ?`, args: [email] })), 'write');
      return res.json({ ok: true });
    case 'changepw': {
      const c = await adminCred(db);
      if (!checkPassword(String(b.old ?? ''), c.salt, c.hash)) return res.status(401).json({ error: 'wrong' });
      if (typeof b.password !== 'string' || b.password.length < 10 || b.password.length > 100) return res.status(400).json({ error: 'input' });
      await db.execute({ sql: "INSERT INTO admin_cfg (k, v) VALUES ('cred', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", args: [JSON.stringify(hashPassword(b.password))] });
      return res.json({ ok: true });
    }
  }
  res.status(400).json({ error: 'action' });
}
