// Password reset in two steps.
//   POST {email}               -> emails a one-hour reset link (always answers ok, so it can't be used to probe which emails exist)
//   POST {token, password}     -> sets the new password and returns a login session
import { randomBytes } from 'node:crypto';
import { getDb, hashPassword, makeToken, normEmail, EMAIL_RE, sha256, sendMail, mailReady, isDisabled, logLogin } from './_db.js';

const SITE = process.env.SITE_URL || 'https://likhitnp.vercel.app';
const HOUR = 36e5;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const db = await getDb();

  if (req.body?.token) {
    const password = String(req.body.password ?? '');
    if (password.length < 6 || password.length > 100) return res.status(400).json({ error: 'password' });
    const th = sha256(String(req.body.token));
    const { rows: [r] } = await db.execute({ sql: 'SELECT email, exp FROM resets WHERE token_hash = ?', args: [th] });
    if (!r || r.exp < Date.now()) return res.status(400).json({ error: 'expired' });
    if (await isDisabled(db, r.email)) return res.status(403).json({ error: 'disabled' });
    const { salt, hash } = hashPassword(password);
    await db.batch([
      { sql: 'UPDATE accounts SET salt = ?, hash = ? WHERE email = ?', args: [salt, hash, r.email] },
      { sql: 'DELETE FROM resets WHERE email = ?', args: [r.email] }, // single use; also kills any other pending links
    ], 'write');
    const { rows: [u] } = await db.execute({ sql: 'SELECT name FROM accounts WHERE email = ?', args: [r.email] });
    const { rows: [p] } = await db.execute({ sql: 'SELECT data FROM account_progress WHERE email = ?', args: [r.email] });
    await logLogin(db, req, r.email, 'reset', true);
    return res.json({ token: makeToken(r.email), name: u.name, email: r.email, data: p ? JSON.parse(p.data) : null });
  }

  const email = normEmail(req.body?.email);
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'email' });
  if (!mailReady()) return res.status(503).json({ error: 'mail' });
  const { rows: [u] } = await db.execute({ sql: 'SELECT name FROM accounts WHERE email = ?', args: [email] });
  if (u) {
    const { rows: [last] } = await db.execute({ sql: 'SELECT MAX(created) AS c FROM resets WHERE email = ?', args: [email] });
    if (!last?.c || Date.now() - last.c > 60e3) { // at most one email a minute per address
      const token = randomBytes(32).toString('hex');
      await db.batch([
        { sql: 'DELETE FROM resets WHERE email = ? OR exp < ?', args: [email, Date.now()] },
        { sql: 'INSERT INTO resets (token_hash, email, exp, created) VALUES (?, ?, ?, ?)', args: [sha256(token), email, Date.now() + HOUR, Date.now()] },
      ], 'write');
      const link = `${SITE}/#reset=${token}`;
      try { await sendMail({
        to: email,
        subject: 'पासवर्ड रिसेट / Reset your password — Likhit NP',
        text: `नमस्ते ${u.name},\nपासवर्ड बदल्न यो लिङ्क खोल्नुहोस् (१ घण्टासम्म मान्य):\n${link}\n\nHi ${u.name},\nOpen this link to set a new password (valid for 1 hour):\n${link}\n\nIf you didn't ask for this, ignore this email.`,
        html: `<p>नमस्ते ${u.name.replace(/[<>&]/g, '')},</p><p>पासवर्ड बदल्न तलको बटन थिच्नुहोस् (१ घण्टासम्म मान्य)।<br>Open the link below to set a new password (valid for 1 hour).</p><p><a href="${link}" style="background:#0b2a5b;color:#fff;padding:12px 20px;text-decoration:none;display:inline-block">पासवर्ड रिसेट गर्नुहोस् / Reset password</a></p><p style="color:#666;font-size:13px">If you didn't ask for this, ignore this email.</p>`,
      }); } catch (e) { console.error('reset mail failed:', e.message); return res.status(502).json({ error: 'mail' }); }
    }
  }
  res.json({ ok: true });
}
