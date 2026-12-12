'use strict';
const L = require('./_lib');

/* POST /api/delete-account { password } -> removes the account and its cloud data. */
module.exports = async (req, res) => {
  if (L.guard(req, res, 'POST')) return;
  try {
    const user = await L.getUser(req);
    if (!user) return L.send(res, 401, { error: 'Please log in.' });
    const pw = L.body(req).password;
    if (typeof pw !== 'string' || pw.length > 200) return L.send(res, 400, { error: 'Enter your password.' });
    if (!(await L.rateLimit('rl:del:' + user, 5, 900))) {
      return L.send(res, 429, { error: 'Too many attempts. Please wait and try again.' });
    }
    if (!(await L.checkPassword(user, pw))) return L.send(res, 401, { error: 'Wrong password.' });
    await L.redis(['DEL', 'user:' + user, 'data:' + user]);
    await L.endSession(req, res);
    L.send(res, 200, { ok: true });
  } catch (e) {
    console.error(e);
    L.send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
};
