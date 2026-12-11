const U = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const T = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const cmd = async a => {
  const r = await fetch(U, { method: 'POST', headers: { Authorization: 'Bearer ' + T }, body: JSON.stringify(a) });
  if (!r.ok) throw new Error('redis');
  return (await r.json()).result;
};
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!U || !T) return res.status(503).json({ error: 'storage' });
  const id = String(req.query.id || '');
  if (!/^[a-f0-9]{64}$/.test(id)) return res.status(400).json({ error: 'id' });
  const key = 'hocphi:' + id;
  try {
    if (req.method === 'GET') { const v = await cmd(['GET', key]); return res.status(200).json(v ? JSON.parse(v) : {}); }
    if (req.method === 'PUT') {
      const b = req.body || {}, t = Number(b.t);
      if (!t || !b.data || JSON.stringify(b.data).length > 200000) return res.status(400).json({ error: 'body' });
      const cur = await cmd(['GET', key]);
      if (cur && JSON.parse(cur).t > t) return res.status(409).json({ error: 'old' });
      await cmd(['SET', key, JSON.stringify({ t, data: b.data })]);
      return res.status(200).json({ ok: 1 });
    }
    res.status(405).end();
  } catch (e) { res.status(500).json({ error: 'server' }); }
};
