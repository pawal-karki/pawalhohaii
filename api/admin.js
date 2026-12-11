// Admin API for superadmin.pawal.com.np. POST {action, ...}; every action except "login" needs "Authorization: Bearer <admin token>".
// Passwords are never readable: users' are scrypt hashes, and the admin password is a hash too (env ADMIN_SALT/ADMIN_HASH, or admin_cfg after "changepw").
import { timingSafeEqual } from 'node:crypto';
import { getDb, hashPassword, checkPassword, sign, clientIp, normEmail, EMAIL_RE, isDisabled, sendMail, mailReady } from './_db.js';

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
const SITE = process.env.SITE_URL || 'https://exam.pawal.com.np';
const h = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Emails the login details an admin just set. Returns true when sent; a failure never undoes the password change.
async function mailCredentials(to, name, password, created) {
  if (!mailReady()) return false;
  try {
    const what = created ? 'An account was created for you' : 'An administrator set a new password for your account';
    const whatNe = created ? 'तपाईंको खाता बनाइएको छ' : 'प्रशासकले तपाईंको खाताको नयाँ पासवर्ड राखेको छ';
    await sendMail({
      to,
      subject: 'तपाईंको लगइन विवरण / Your Likhit NP login',
      text: `नमस्ते ${name},\n${whatNe}।\n\nइमेल: ${to}\nपासवर्ड: ${password}\n\nलगइन: ${SITE}\n\nHi ${name},\n${what}.\n\nEmail: ${to}\nPassword: ${password}\n\nLog in: ${SITE}\n\nKeep this private and don't share it.`,
      html: `<p>नमस्ते ${h(name)},<br>${whatNe}।</p><p>Hi ${h(name)},<br>${what}.</p><table style="border-collapse:collapse;font-size:15px"><tr><td style="padding:4px 14px 4px 0;color:#666">Email / इमेल</td><td><b>${h(to)}</b></td></tr><tr><td style="padding:4px 14px 4px 0;color:#666">Password / पासवर्ड</td><td><b style="font-family:monospace;font-size:16px">${h(password)}</b></td></tr></table><p><a href="${SITE}" style="background:#0b2a5b;color:#fff;padding:12px 20px;text-decoration:none;display:inline-block">Log in / लगइन</a></p><p style="color:#666;font-size:13px">Keep this private and don't share it.</p>`,
    });
    return true;
  } catch (e) { console.error('credential mail failed:', e.message); return false; }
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
    case 'overview': { // 30 days of activity for the dashboard charts, bucketed by Nepal calendar day (UTC+5:45)
      const DAYS = 30, DAY = 864e5, OFF = 345 * 6e4;
      const key = t => new Date(t + OFF).toISOString().slice(0, 10);
      const days = Array.from({ length: DAYS }, (_, i) => key(Date.now() - (DAYS - 1 - i) * DAY));
      const start = Date.parse(days[0] + 'T00:00:00Z') - OFF;
      const day = col => `strftime('%Y-%m-%d', ${col} / 1000, 'unixepoch', '+345 minutes')`;
      const series = (rows, f) => { const m = new Map(rows.map(r => [r.d, f(r)])); return days.map(d => m.get(d) ?? 0); };
      const q = async (sql, args = []) => (await db.execute({ sql, args })).rows;
      const signups = await q(`SELECT ${day('created')} AS d, COUNT(*) AS n FROM accounts WHERE created >= ? GROUP BY d`, [start]);
      const act = await q(`SELECT ${day('t')} AS d, SUM(kind IN ('login','signup','reset')) AS n, COUNT(DISTINCT email) AS u FROM logins WHERE ok = 1 AND t >= ? GROUP BY d`, [start]);
      const countries = await q('SELECT country AS c, COUNT(DISTINCT email) AS n FROM logins WHERE ok = 1 AND t >= ? AND country IS NOT NULL GROUP BY c ORDER BY n DESC LIMIT 8', [start]);
      const uas = await q('SELECT ua, email FROM logins WHERE ok = 1 AND t >= ? AND ua IS NOT NULL LIMIT 5000', [start]);
      const osOf = ua => /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Other';
      const seen = new Map();
      for (const r of uas) { const o = osOf(String(r.ua)); (seen.get(o) ?? seen.set(o, new Set()).get(o)).add(r.email); }
      const devices = [...seen].map(([name, set]) => ({ name, n: set.size })).sort((x, y) => y.n - x.n);
      const exams = await q("SELECT json_extract(e.value, '$.r') AS r, json_extract(e.value, '$.n') AS n FROM account_progress p, json_each(p.data, '$.exams') e");
      const buckets = [0, 0, 0, 0, 0];
      let passed = 0;
      for (const e of exams) { const pct = Number(e.r) / Number(e.n) * 100; buckets[Math.min(4, Math.floor(pct / 20))]++; if (pct >= 60) passed++; }
      return res.json({
        days, signups: series(signups, r => Number(r.n)), signins: series(act, r => Number(r.n)), active: series(act, r => Number(r.u)),
        countries: countries.map(r => ({ c: r.c, n: Number(r.n) })), devices, exams: { total: exams.length, passed, buckets },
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
      return res.json({ ok: true, mailed: b.notify ? await mailCredentials(email, name, b.password, true) : null });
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
      const { rows: [acc] } = await db.execute({ sql: 'SELECT name FROM accounts WHERE email = ?', args: [email] });
      if (!acc) return res.status(404).json({ error: 'nouser' });
      const { salt, hash } = hashPassword(b.password);
      await db.batch([
        { sql: 'UPDATE accounts SET salt = ?, hash = ? WHERE email = ?', args: [salt, hash, email] },
        { sql: 'DELETE FROM resets WHERE email = ?', args: [email] },
      ], 'write');
      return res.json({ ok: true, mailed: b.notify ? await mailCredentials(email, acc.name, b.password, false) : null });
    }
    case 'testmail': { // lets the admin check that sending works, with the provider's own error if it doesn't
      const to = normEmail(b.to);
      if (!EMAIL_RE.test(to)) return res.status(400).json({ error: 'input' });
      if (!mailReady()) return res.status(503).json({ error: 'mail', detail: 'RESEND_API_KEY is not set' });
      try { await sendMail({ to, subject: 'Likhit NP · test email', text: 'This is a test email from the Likhit NP admin panel. Sending works.', html: '<p>This is a test email from the Likhit NP admin panel. <b>Sending works.</b></p>' }); }
      catch (e) { return res.status(502).json({ error: 'mail', detail: e.message }); }
      return res.json({ ok: true });
    }
    case 'progress': { // the user's whole saved state: seed, answers per set (ans), latest answer per question (q) and exam results (exams)
      const { rows: [p] } = await db.execute({ sql: 'SELECT data, updated FROM account_progress WHERE email = ?', args: [email] });
      return res.json({ data: p ? JSON.parse(p.data) : null, updated: p?.updated ?? null });
    }
    case 'setprogress': { // replaces it after checking the shape; the user's device picks it up the next time the app opens
      const d = b.data, num = x => Number.isFinite(x);
      if (!(await exists(email))) return res.status(404).json({ error: 'nouser' });
      const sane = d && typeof d === 'object' && num(d.seed) && d.ans && typeof d.ans === 'object' && d.q && typeof d.q === 'object' && Array.isArray(d.exams)
        && d.exams.every(e => e && num(e.t) && num(e.r) && num(e.n) && e.n > 0 && e.r >= 0 && e.r <= e.n)
        && Object.values(d.q).every(v => v && Number.isInteger(v.c) && v.c >= 0 && v.c < 4 && num(v.t))
        && Object.values(d.ans).every(set => set && typeof set === 'object' && Object.values(set).every(c => Number.isInteger(c) && c >= 0 && c < 4));
      const json = JSON.stringify(d ?? null);
      if (!sane || json.length > 256 * 1024) return res.status(400).json({ error: 'input' });
      await db.execute({
        sql: 'INSERT INTO account_progress (email, data, updated) VALUES (?, ?, ?) ON CONFLICT(email) DO UPDATE SET data = excluded.data, updated = excluded.updated',
        args: [email, json, Date.now()],
      });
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
