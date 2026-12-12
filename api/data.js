'use strict';
const L = require('./_lib');

/* GET  /api/data -> { data: {...} | null }
   PUT  /api/data  { data: {...} } -> { ok: true }   (whole document, last write wins) */
module.exports = async (req, res) => {
  if (L.guard(req, res, ['GET', 'PUT'])) return;
  try {
    const user = await L.getUser(req);
    if (!user) return L.send(res, 401, { error: 'Please log in.' });

    if (req.method === 'GET') {
      const raw = await L.redis(['GET', 'data:' + user]);
      let data = null;
      try { data = raw ? JSON.parse(raw) : null; } catch (e) { data = null; }
      return L.send(res, 200, { data });
    }

    if (!(await L.rateLimit('rl:put:' + user, 600, 3600))) {
      return L.send(res, 429, { error: 'Too many saves. Please try again later.' });
    }
    const clean = L.sanitize(L.body(req).data);
    if (!clean) return L.send(res, 400, { error: 'Invalid data.' });
    const json = JSON.stringify(clean);
    if (json.length > 400000) return L.send(res, 413, { error: 'Too much data.' });
    await L.redis(['SET', 'data:' + user, json]);
    L.send(res, 200, { ok: true, t: clean.t });
  } catch (e) {
    console.error(e);
    L.send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
};
