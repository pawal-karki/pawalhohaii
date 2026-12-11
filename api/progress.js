// GET -> the signed-in user's saved progress; PUT {data} -> replace it. Requires "Authorization: Bearer <token>".
import { getDb, readToken, isDisabled, logSession } from './_db.js';

const MAX = 256 * 1024;
export default async function handler(req, res) {
  const email = readToken(req);
  if (!email) return res.status(401).json({ error: 'auth' });
  const db = await getDb();
  if (await isDisabled(db, email)) return res.status(403).json({ error: 'disabled' });
  if (req.method === 'GET') {
    await logSession(db, req, email);
    const { rows: [p] } = await db.execute({ sql: 'SELECT data FROM account_progress WHERE email = ?', args: [email] });
    return res.json({ data: p ? JSON.parse(p.data) : null });
  }
  if (req.method === 'PUT') {
    const json = JSON.stringify(req.body?.data ?? null);
    if (json === 'null' || json.length > MAX) return res.status(400).json({ error: 'data' });
    await db.execute({
      sql: 'INSERT INTO account_progress (email, data, updated) VALUES (?, ?, ?) ON CONFLICT(email) DO UPDATE SET data = excluded.data, updated = excluded.updated',
      args: [email, json, Date.now()],
    });
    return res.json({ ok: true });
  }
  res.status(405).json({ error: 'method' });
}
