// קליפקאטן: שרת תיווך לקשר (Cloudflare Worker).
// מדביקים את כל הקובץ הזה בעורך של ה־Worker ב־Cloudflare. אין צורך בהתקנות.
// צריך שני סודות (Secrets) ב־Worker: TURN_KEY_ID ו־TURN_KEY_SECRET, מהמפתח שיוצרים ב־Realtime > TURN Server.
//
// What it does:
//   GET /ice -> short-lived TURN credentials for the walkie-talkie ({iceServers, ttl}).
//               Needs the player's Firebase sign-in token (project catan-server) and the game's own web address.
//   GET /    -> a short health line, so you can check the setup in a browser.
// The TURN key secret stays in Cloudflare: the game only ever gets credentials that expire after a few hours.

const PROJECT_ID = 'catan-server';
const ALLOWED_ORIGINS = ['https://urielshd-cloud.github.io'];
const TTL = 6 * 3600;          // credentials last 6 hours, longer than a game
const USER_MAX = 30;           // requests per player in 10 minutes (per Cloudflare server, a soft limit)

const te = new TextEncoder();
const unb64u = str => { str = String(str).replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; const s = atob(str); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return { 'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(o) ? o : ALLOWED_ORIGINS[0], 'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
}
const json = (req, obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(req) } });

/* ---------- Firebase sign-in token check (same as the notifications server) ---------- */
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

/* ---------- a small limit per player ---------- */
const HITS = new Map();
function tooMany(uid) {
  const now = Date.now(), h = (HITS.get(uid) || []).filter(t => now - t < 600e3);
  h.push(now); HITS.set(uid, h);
  if (HITS.size > 2000) HITS.clear();
  return h.length > USER_MAX;
}

/* ---------- TURN credentials from Cloudflare ---------- */
async function iceServers(env, fetcher) {
  const r = await fetcher(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(env.TURN_KEY_ID)}/credentials/generate-ice-servers`, {
    method: 'POST', headers: { 'Authorization': 'Bearer ' + env.TURN_KEY_SECRET, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: TTL }) });
  if (!r.ok) throw new Error('turn ' + r.status);
  const d = await r.json();
  const list = Array.isArray(d.iceServers) ? d.iceServers : d.iceServers ? [d.iceServers] : [];
  // browsers wait a long time on port 53, so leave those addresses out
  return list.map(s => ({ ...s, urls: [].concat(s.urls || []).filter(u => !/:53(\?|$)/.test(u)) })).filter(s => s.urls.length);
}

export async function handle(req, env, fetcher = fetch) {
  const url = new URL(req.url);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (url.pathname === '/' || url.pathname === '') {
    const ready = !!(env.TURN_KEY_ID && env.TURN_KEY_SECRET);
    return json(req, { ok: ready, msg: ready ? 'שרת התיווך של הקשר מוכן' : 'חסרים הסודות TURN_KEY_ID ו־TURN_KEY_SECRET' }, ready ? 200 : 500);
  }
  if (url.pathname !== '/ice' || req.method !== 'GET') return json(req, { error: 'not found' }, 404);
  if (!env.TURN_KEY_ID || !env.TURN_KEY_SECRET) return json(req, { error: 'חסרים הסודות TURN_KEY_ID ו־TURN_KEY_SECRET' }, 500);
  const origin = req.headers.get('Origin') || '';
  if (!ALLOWED_ORIGINS.includes(origin)) return json(req, { error: 'origin' }, 403);
  let uid;
  try {
    const h = req.headers.get('Authorization') || '';
    uid = await verifyIdToken(h.startsWith('Bearer ') ? h.slice(7) : '', fetcher);
  } catch (e) { return json(req, { error: 'sign-in' }, 401); }
  if (tooMany(uid)) return json(req, { error: 'too many' }, 429);
  try { return json(req, { iceServers: await iceServers(env, fetcher), ttl: TTL }); }
  catch (e) { return json(req, { error: 'turn' }, 502); }
}

export default { fetch: (req, env) => handle(req, env) };
