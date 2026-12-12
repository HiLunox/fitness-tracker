'use strict';
const L = require('./_lib');

module.exports = async (req, res) => {
  if (L.guard(req, res, 'POST')) return;
  try {
    await L.endSession(req, res);
    L.send(res, 200, { ok: true });
  } catch (e) {
    console.error(e);
    L.send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
};
