'use strict';
const L = require('./_lib');

module.exports = async (req, res) => {
  if (L.guard(req, res, 'POST')) return;
  try {
    const b = L.body(req);
    const email = L.normEmail(b.email);
    const pw = b.password;
    if (!email || typeof pw !== 'string' || pw.length > 200) {
      return L.send(res, 401, { error: 'Wrong email or password.' });
    }
    if (!(await L.rateLimit('rl:login:' + L.ip(req) + ':' + email, 10, 900))) {
      return L.send(res, 429, { error: 'Too many attempts. Please wait 15 minutes and try again.' });
    }
    if (!(await L.checkPassword(email, pw))) {
      return L.send(res, 401, { error: 'Wrong email or password.' });
    }
    await L.createSession(req, res, email);
    L.send(res, 200, { user: email });
  } catch (e) {
    console.error(e);
    L.send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
};
