'use strict';
const L = require('./_lib');

/* GET /api/me -> { user: email | null }. A 503 "not_configured" tells the page to hide sync. */
module.exports = async (req, res) => {
  if (L.guard(req, res, 'GET')) return;
  try {
    L.send(res, 200, { user: await L.getUser(req) });
  } catch (e) {
    console.error(e);
    L.send(res, 500, { error: 'Something went wrong.' });
  }
};
