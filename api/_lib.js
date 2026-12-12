'use strict';
/* Shared helpers for the /api functions. Files starting with "_" are not routed by Vercel.
   Storage: Upstash Redis over its REST API (no npm packages needed).
   Env vars (set automatically by the Vercel Upstash/KV integration):
     UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN   or   KV_REST_API_URL + KV_REST_API_TOKEN */

const crypto = require('crypto');

const SESSION_TTL = 60 * 60 * 24 * 30; // 30 days
const TYPES = ['Walk', 'Run', 'Strength', 'Cycling', 'Swim', 'Yoga', 'Sport', 'Other'];
const EFFS = ['Easy', 'Moderate', 'Hard'];
const DUMMY_SALT = '00000000000000000000000000000000';

function cfg() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

async function redis(cmd) {
  const c = cfg();
  const r = await fetch(c.url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + c.token, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd)
  });
  let j = {};
  try { j = await r.json(); } catch (e) { /* ignore */ }
  if (!r.ok || j.error) throw new Error('redis ' + r.status + ' ' + (j.error || ''));
  return j.result;
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

function body(req) {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  return b && typeof b === 'object' ? b : {};
}

function originOk(req) {
  const o = req.headers.origin;
  if (o) { try { return new URL(o).host === req.headers.host; } catch (e) { return false; } }
  const sf = req.headers['sec-fetch-site'];
  return sf === 'same-origin' || sf === 'none';
}

/* Returns true when it has already sent a response (caller should stop). */
function guard(req, res, methods) {
  const ms = [].concat(methods);
  if (!cfg()) { send(res, 503, { error: 'not_configured' }); return true; }
  if (ms.indexOf(req.method) < 0) { res.setHeader('Allow', ms.join(', ')); send(res, 405, { error: 'Method not allowed.' }); return true; }
  if (req.method !== 'GET') {
    if (!originOk(req)) { send(res, 403, { error: 'Blocked request.' }); return true; }
    if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
      send(res, 415, { error: 'Unsupported request.' }); return true;
    }
  }
  return false;
}

function ip(req) {
  const f = req.headers['x-forwarded-for'];
  return (f ? String(f).split(',')[0].trim() : req.socket && req.socket.remoteAddress) || 'unknown';
}

async function rateLimit(key, max, ttl) {
  const n = await redis(['INCR', key]);
  if (n === 1) await redis(['EXPIRE', key, ttl]);
  return n <= max;
}

/* ---- Accounts ---- */
function normEmail(v) {
  if (typeof v !== 'string') return null;
  const e = v.trim().toLowerCase();
  return e.length <= 254 && /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e) ? e : null;
}

function scrypt(pw, salt) {
  return new Promise((ok, no) => crypto.scrypt(pw, salt, 64, (e, k) => (e ? no(e) : ok(k))));
}

async function checkPassword(email, password) {
  const raw = await redis(['GET', 'user:' + email]);
  let rec = null;
  try { rec = raw ? JSON.parse(raw) : null; } catch (e) { rec = null; }
  const got = await scrypt(password, rec ? rec.salt : DUMMY_SALT); // same work either way
  if (!rec) return false;
  const want = Buffer.from(rec.hash, 'hex');
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}

/* ---- Sessions (random token in an HttpOnly cookie; only its hash is stored) ---- */
const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');

function cookieStr(req, val, maxAge) {
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host || '');
  return 'sid=' + val + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' + maxAge + (local ? '' : '; Secure');
}

async function createSession(req, res, email) {
  const t = crypto.randomBytes(32).toString('hex');
  await redis(['SET', 'sess:' + hashToken(t), email, 'EX', SESSION_TTL]);
  res.setHeader('Set-Cookie', cookieStr(req, t, SESSION_TTL));
}

function sessionToken(req) {
  const m = /(?:^|;\s*)sid=([0-9a-f]{64})(?:;|$)/.exec(req.headers.cookie || '');
  return m ? m[1] : null;
}

async function getUser(req) {
  const t = sessionToken(req);
  if (!t) return null;
  const email = await redis(['GET', 'sess:' + hashToken(t)]);
  if (!email) return null;
  const exists = await redis(['EXISTS', 'user:' + email]);
  return exists ? email : null;
}

async function endSession(req, res) {
  const t = sessionToken(req);
  if (t) await redis(['DEL', 'sess:' + hashToken(t)]);
  res.setHeader('Set-Cookie', cookieStr(req, '', 0));
}

/* ---- Data validation: keep only the shape the app uses ---- */
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const num = (v, lo, hi) => (typeof v === 'number' && isFinite(v) && v >= lo && v <= hi ? v : 0);

function sanitize(doc) {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return null;
  const out = { w: [], d: {} };
  if (Array.isArray(doc.w)) {
    for (const x of doc.w.slice(0, 20000)) {
      if (x && isDate(x.date) && TYPES.includes(x.type) && EFFS.includes(x.eff) &&
          typeof x.min === 'number' && x.min >= 1 && x.min <= 1440) {
        out.w.push({ date: x.date, type: x.type, min: Math.round(x.min), eff: x.eff });
      }
    }
  }
  if (doc.d && typeof doc.d === 'object' && !Array.isArray(doc.d)) {
    for (const k of Object.keys(doc.d).slice(0, 20000)) {
      const v = doc.d[k];
      if (isDate(k) && v && typeof v === 'object') {
        out.d[k] = { steps: num(v.steps, 0, 500000), water: num(v.water, 0, 100), sleep: num(v.sleep, 0, 24), kg: num(v.kg, 0, 400) };
      }
    }
  }
  const p = doc.p;
  if (p && typeof p === 'object' && typeof p.name === 'string' && p.name.trim() && isDate(p.bday) &&
      num(p.cm, 50, 260) && num(p.kg, 10, 400)) {
    out.p = {
      name: p.name.trim().slice(0, 60), bday: p.bday, cm: p.cm, kg: p.kg,
      goal: ['auto', 'lose', 'keep', 'gain'].includes(p.goal) ? p.goal : 'auto',
      cui: p.cui === 'int' ? 'int' : 'fil'
    };
    if (p.sex === 'M' || p.sex === 'F') out.p.sex = p.sex;
  }
  const now = Date.now();
  out.t = typeof doc.t === 'number' && doc.t > 0 && doc.t <= now + 86400000 ? Math.floor(doc.t) : now;
  return out;
}

module.exports = {
  cfg, redis, send, body, guard, ip, rateLimit, normEmail, scrypt, checkPassword,
  createSession, getUser, endSession, sanitize, SESSION_TTL
};
