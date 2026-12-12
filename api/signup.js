'use strict';
const crypto = require('crypto');
const L = require('./_lib');

module.exports = async (req, res) => {
  if (L.guard(req, res, 'POST')) return;
  try {
    const b = L.body(req);
    const email = L.normEmail(b.email);
    const pw = b.password;
    if (!email) return L.send(res, 400, { error: 'Enter a valid email address.' });
    if (typeof pw !== 'string' || pw.length < 8 || pw.length > 200) {
      return L.send(res, 400, { error: 'Password must be 8 to 200 characters.' });
    }
    if (!(await L.rateLimit('rl:signup:' + L.ip(req), 10, 3600))) {
      return L.send(res, 429, { error: 'Too many attempts. Please try again later.' });
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = (await L.scrypt(pw, salt)).toString('hex');
    const ok = await L.redis(['SET', 'user:' + email, JSON.stringify({ salt, hash, created: Date.now() }), 'NX']);
    if (ok !== 'OK') return L.send(res, 409, { error: 'An account with this email already exists. Try logging in.' });
    await L.createSession(req, res, email);
    L.send(res, 200, { user: email });
  } catch (e) {
    console.error(e);
    L.send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
};
