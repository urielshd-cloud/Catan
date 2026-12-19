// קליפקאטן: שרת התראות (Cloudflare Worker).
// מדביקים את כל הקובץ הזה בעורך של ה־Worker ב־Cloudflare. אין צורך בהתקנות.
// צריך חיבור (Binding) אחד: KV namespace בשם המשתנה PUSH.
//
// What it does:
//   GET  /vapid   -> the public key the browser subscribes with (made once, kept in KV; the private key never leaves Cloudflare)
//   POST /sub     -> save this device's push subscription         (needs the player's Firebase sign-in token)
//   POST /unsub   -> remove it                                     (same)
//   POST /notify  -> {code}: a player opened room <code>; push to every other subscribed device
//
// Spam protection on /notify: the token must be a real Firebase sign-in of project catan-server, and the room is read
// from Firestore with that same token. It must exist, be hosted by the caller, be in the lobby, be new and not private.
// Each room is announced once, each player at most once every few minutes, and there is a cap for everyone together.
// Subscriptions are only accepted for the browsers' own push services, so this Worker can't be used to post anywhere else.

const PROJECT_ID = 'catan-server';
const ALLOWED_ORIGINS = ['https://urielshd-cloud.github.io'];
const GAME_URL = 'https://urielshd-cloud.github.io/Catan/';
const VAPID_SUBJECT = 'https://urielshd-cloud.github.io/Catan/';
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^push\.services\.mozilla\.com$/,
  /(^|\.)push\.apple\.com$/, /\.notify\.windows\.com$/];
const MAX_SUBS = 400;          // devices kept in total
const MAX_SEND = 40;           // devices per announcement (the free plan allows 50 outgoing requests per call)
const ROOM_MAX_AGE = 5 * 60e3; // only rooms opened in the last 5 minutes
const USER_GAP = 120;          // seconds between announcements by the same player
const GLOBAL_MAX = 12;         // announcements by everyone together in 10 minutes
const SF_NAMES = { new: 'אל חופים חדשים', four: 'ארבעה איים', desert: 'דרך המדבר', new5: 'אל חופים חדשים (5–6)',
  four5: 'ששת האיים', world: 'עולם חדש (אקראי)', world5: 'עולם חדש (אקראי, 5–6)' };

const te = new TextEncoder();
const b64u = buf => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = str => { str = String(str).replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; const s = atob(str); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
const cat = (...a) => { const n = a.reduce((x, y) => x + y.length, 0), o = new Uint8Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return { 'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(o) ? o : ALLOWED_ORIGINS[0], 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
}
const json = (req, obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...cors(req) } });

/* ---------- Firebase sign-in token check ---------- */
let JWKS = null, JWKS_AT = 0;
async function googleKeys(fetcher) {
  if (JWKS && Date.now() - JWKS_AT < 3600e3) return JWKS;
  const r = await fetcher('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  if (!r.ok) throw new Error('keys');
  JWKS = (await r.json()).keys || []; JWKS_AT = Date.now();
  return JWKS;
}
async function verifyIdToken(tok, fetcher) {
  const parts = String(tok || '').split('.');
  if (parts.length !== 3) throw new Error('token');
  const head = JSON.parse(new TextDecoder().decode(unb64u(parts[0])));
  const claims = JSON.parse(new TextDecoder().decode(unb64u(parts[1])));
  if (head.alg !== 'RS256') throw new Error('alg');
  let keys = await googleKeys(fetcher), jwk = keys.find(k => k.kid === head.kid);
  if (!jwk) { JWKS = null; keys = await googleKeys(fetcher); jwk = keys.find(k => k.kid === head.kid); }
  if (!jwk) throw new Error('kid');
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64u(parts[2]), te.encode(parts[0] + '.' + parts[1]));
  const now = Math.floor(Date.now() / 1000);
  if (!ok || claims.aud !== PROJECT_ID || claims.iss !== 'https://securetoken.google.com/' + PROJECT_ID ||
    !(claims.exp > now) || !(claims.iat <= now + 300) || typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 128)
    throw new Error('claims');
  return claims.sub;
}
async function caller(req, fetcher) {
  const h = req.headers.get('Authorization') || '';
  const tok = h.startsWith('Bearer ') ? h.slice(7) : '';
  return { uid: await verifyIdToken(tok, fetcher), tok };
}

/* ---------- VAPID keys (made once, kept in KV) ---------- */
async function vapid(env) {
  const have = await env.PUSH.get('vapid', 'json');
  if (have && have.jwk && have.pub) return have;
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const v = { jwk: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', kp.publicKey)) };
  await env.PUSH.put('vapid', JSON.stringify(v));
  return v;
}
async function vapidAuth(v, endpoint) {
  const aud = new URL(endpoint).origin;
  const head = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: VAPID_SUBJECT })));
  const key = await crypto.subtle.importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(head + '.' + body));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${v.pub}`;
}

/* ---------- Message encryption (RFC 8291, aes128gcm) ---------- */
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
async function encrypt(sub, text, eph) {
  const uaPub = unb64u(sub.p), auth = unb64u(sub.a);
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(auth, secret, cat(te.encode('WebPush: info\0'), uaPub, eph.pub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, cat(te.encode(text), new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt, 0); new DataView(head.buffer).setUint32(16, 4096); head[20] = eph.pub.length;
  return cat(head, eph.pub, ct);
}

/* ---------- Subscriptions ---------- */
function cleanSub(s) {
  if (!s || typeof s.endpoint !== 'string' || !s.keys) return null;
  let u; try { u = new URL(s.endpoint); } catch (e) { return null; }
  if (u.protocol !== 'https:' || !PUSH_HOSTS.some(r => r.test(u.hostname))) return null;
  const p = String(s.keys.p256dh || ''), a = String(s.keys.auth || '');
  if (!/^[A-Za-z0-9_-]{80,100}$/.test(p.replace(/=+$/, '')) || !/^[A-Za-z0-9_-]{16,32}$/.test(a.replace(/=+$/, ''))) return null;
  const m = { e: s.endpoint, p: p.replace(/=+$/, ''), a: a.replace(/=+$/, ''), t: Date.now() };
  if (JSON.stringify(m).length > 1000) return null;
  return m;
}
async function allSubs(env) {
  const out = []; let cursor;
  do { const r = await env.PUSH.list({ prefix: 's:', cursor }); for (const k of r.keys) if (k.metadata) out.push({ uid: k.name.slice(2), ...k.metadata }); cursor = r.list_complete ? null : r.cursor; } while (cursor);
  return out;
}

/* ---------- The room, read from Firestore with the caller's own sign-in ---------- */
async function readRoom(code, tok, fetcher) {
  const r = await fetcher(`https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/rooms/${code}`,
    { headers: { Authorization: 'Bearer ' + tok } });
  if (!r.ok) return null;
  const f = (await r.json()).fields || {};
  const val = x => x == null ? undefined : 'stringValue' in x ? x.stringValue : 'integerValue' in x ? Number(x.integerValue) :
    'doubleValue' in x ? x.doubleValue : 'booleanValue' in x ? x.booleanValue : undefined;
  const st = (f.settings && f.settings.mapValue && f.settings.mapValue.fields) || {};
  return { host: val(f.host), hostName: val(f.hostName), status: val(f.status), created: val(f.created),
    priv: !!val(st.priv), ck: !!val(st.ck), sf: val(st.sf) || '' };
}
const modeLabel = r => { const a = []; if (r.sf && SF_NAMES[r.sf]) a.push(SF_NAMES[r.sf]); if (r.ck) a.push('ערים ואבירים'); return a.join(' + ') || 'בסיס'; };
const cleanName = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'חבר';

async function sendAll(env, subs, msg, fetcher) {
  const v = await vapid(env);
  const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const eph = { privateKey: kp.privateKey, pub: new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)) };
  const auths = {}, text = JSON.stringify(msg);
  let sent = 0, gone = 0;
  await Promise.all(subs.map(async s => {
    try {
      const aud = new URL(s.e).origin;
      auths[aud] = auths[aud] || vapidAuth(v, s.e);
      const body = await encrypt(s, text, eph);
      const r = await fetcher(s.e, { method: 'POST', body, headers: { Authorization: await auths[aud], 'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream', TTL: '1800', Urgency: 'high', Topic: String(msg.c || 'room').replace(/[^A-Za-z0-9]/g, '').slice(0, 32) || 'room' } });
      if (r.status === 404 || r.status === 410) { gone++; await env.PUSH.delete('s:' + s.uid); }
      else if (r.ok) sent++;
    } catch (e) {}
  }));
  return { sent, gone };
}

async function handle(req, env, ctx, fetcher) {
  const url = new URL(req.url);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (!env.PUSH) return json(req, { error: 'חסר חיבור KV בשם PUSH' }, 500);
  if (req.method === 'GET' && url.pathname === '/vapid') { const v = await vapid(env); return json(req, { key: v.pub }); }
  if (req.method === 'GET' && url.pathname === '/') return json(req, { ok: true, app: 'kliffcatan-push' });
  if (req.method !== 'POST') return json(req, { error: 'not found' }, 404);
  const o = req.headers.get('Origin');
  if (o && !ALLOWED_ORIGINS.includes(o)) return json(req, { error: 'origin' }, 403);
  let who; try { who = await caller(req, fetcher); } catch (e) { return json(req, { error: 'sign-in' }, 401); }
  let body = {}; try { body = await req.json(); } catch (e) {}

  if (url.pathname === '/sub') {
    const m = cleanSub(body.sub);
    if (!m) return json(req, { error: 'subscription' }, 400);
    const old = await env.PUSH.getWithMetadata('s:' + who.uid);
    if (!old.metadata && (await allSubs(env)).length >= MAX_SUBS) return json(req, { error: 'full' }, 429);
    await env.PUSH.put('s:' + who.uid, '1', { metadata: m });
    return json(req, { ok: true });
  }
  if (url.pathname === '/unsub') { await env.PUSH.delete('s:' + who.uid); return json(req, { ok: true }); }
  if (url.pathname === '/notify') {
    const code = String(body.code || '').toUpperCase();
    if (!/^[A-Z0-9]{4,6}$/.test(code)) return json(req, { error: 'code' }, 400);
    const room = await readRoom(code, who.tok, fetcher);
    if (!room || room.host !== who.uid || room.status !== 'lobby' || room.priv || !(Date.now() - room.created < ROOM_MAX_AGE))
      return json(req, { error: 'room' }, 403);
    if (await env.PUSH.get('sent:' + code)) return json(req, { ok: true, dup: true });
    if (await env.PUSH.get('rl:' + who.uid)) return json(req, { error: 'too soon' }, 429);
    const win = 'g:' + Math.floor(Date.now() / 600e3), n = Number(await env.PUSH.get(win) || 0);
    if (n >= GLOBAL_MAX) return json(req, { error: 'busy' }, 429);
    await Promise.all([env.PUSH.put('sent:' + code, '1', { expirationTtl: 86400 }), env.PUSH.put('rl:' + who.uid, '1', { expirationTtl: USER_GAP }),
      env.PUSH.put(win, String(n + 1), { expirationTtl: 1200 })]);
    const subs = (await allSubs(env)).filter(s => s.uid !== who.uid).sort((a, b) => b.t - a.t).slice(0, MAX_SEND);
    const msg = { t: 'קליפקאטן', b: `${cleanName(room.hostName)} פתח משחק (${modeLabel(room)}). לחץ כדי להצטרף`, c: code, u: GAME_URL + '?join=' + code };
    const job = sendAll(env, subs, msg, fetcher);
    if (ctx && ctx.waitUntil) { ctx.waitUntil(job); return json(req, { ok: true, to: subs.length }); }
    return json(req, { ok: true, ...(await job) });
  }
  return json(req, { error: 'not found' }, 404);
}

export default {
  async fetch(req, env, ctx) {
    try { return await handle(req, env, ctx, (u, o) => fetch(u, o)); }
    catch (e) { return json(req, { error: 'server' }, 500); }
  }
};
export { handle, encrypt, verifyIdToken, cleanSub, b64u, unb64u };
