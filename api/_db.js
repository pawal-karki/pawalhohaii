// Shared Turso (SQLite) client, session tokens, password hashing and mail sending for the API routes.
import { createClient } from '@libsql/client';
import { scryptSync, randomBytes, timingSafeEqual, createHmac, createHash } from 'node:crypto';

let db, ready;
export async function getDb() {
  db ??= createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
  ready ??= db.batch([
    'CREATE TABLE IF NOT EXISTS accounts (email TEXT PRIMARY KEY, name TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS account_progress (email TEXT PRIMARY KEY REFERENCES accounts(email), data TEXT NOT NULL, updated INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS resets (token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, exp INTEGER NOT NULL, created INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS logins (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, kind TEXT NOT NULL, ok INTEGER NOT NULL, ip TEXT, country TEXT, city TEXT, ua TEXT, t INTEGER NOT NULL)',
    'CREATE INDEX IF NOT EXISTS logins_email ON logins(email, t)',
    'CREATE TABLE IF NOT EXISTS account_flags (email TEXT PRIMARY KEY, disabled INTEGER NOT NULL DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS admin_cfg (k TEXT PRIMARY KEY, v TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS admin_fail (ip TEXT NOT NULL, t INTEGER NOT NULL)',
  ], 'write');
  await ready;
  return db;
}

export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
export const normEmail = e => String(e ?? '').trim().toLowerCase();
export const sha256 = s => createHash('sha256').update(s).digest('hex');

export const hashPassword = (pw, salt = randomBytes(16).toString('hex')) => ({ salt, hash: scryptSync(pw, salt, 32).toString('hex') });
export const checkPassword = (pw, salt, hash) => timingSafeEqual(Buffer.from(hashPassword(pw, salt).hash, 'hex'), Buffer.from(hash, 'hex'));

const secret = () => { if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET not set'); return process.env.SESSION_SECRET; };
export const sign = s => createHmac('sha256', secret()).update(s).digest('base64url');
const DAY = 864e5;
export function makeToken(email) {
  const body = Buffer.from(JSON.stringify({ email, exp: Date.now() + 30 * DAY })).toString('base64url');
  return `${body}.${sign(body)}`;
}
export function readToken(req) {
  const [body, sig] = (req.headers.authorization || '').replace(/^Bearer /, '').split('.');
  if (!body || !sig || sig.length !== 43) return null;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(sign(body)))) return null;
  const { email, exp } = JSON.parse(Buffer.from(body, 'base64url').toString());
  return email && exp > Date.now() ? email : null;
}

// Sends via Resend's HTTP API. Needs RESEND_API_KEY and MAIL_FROM (a sender on a domain verified in Resend).
export const mailReady = () => !!process.env.RESEND_API_KEY;
export async function sendMail({ to, subject, html, text }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM || 'Likhit NP <onboarding@resend.dev>', to, subject, html, text }),
  });
  if (!r.ok) throw new Error(`mail ${r.status} ${(await r.text().catch(() => '')).slice(0, 300)}`);
}

export const isDisabled = async (db, email) => !!(await db.execute({ sql: 'SELECT 1 FROM account_flags WHERE email = ? AND disabled = 1', args: [email] })).rows.length;

// Records who logged in from where (Vercel adds the geo headers). Shown only in the admin panel.
export const clientIp = req => String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || '').split(',')[0].trim() || 'unknown';
export async function logLogin(db, req, email, kind, ok) {
  const h = k => { try { return decodeURIComponent(req.headers[k] || '') || null; } catch { return null; } };
  await db.execute({
    sql: 'INSERT INTO logins (email, kind, ok, ip, country, city, ua, t) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    args: [email, kind, ok ? 1 : 0, clientIp(req), h('x-vercel-ip-country'), h('x-vercel-ip-city'), String(req.headers['user-agent'] || '').slice(0, 200), Date.now()],
  }).catch(() => {}); // logging must never break a login
}

// An open session (the app loading with a saved login) counts as activity too: record its IP at most once per 30 minutes per address.
export async function logSession(db, req, email) {
  const ip = clientIp(req);
  const { rows } = await db.execute({ sql: 'SELECT 1 FROM logins WHERE email = ? AND ip = ? AND ok = 1 AND t > ?', args: [email, ip, Date.now() - 30 * 6e4] });
  if (!rows.length) await logLogin(db, req, email, 'session', true);
}
