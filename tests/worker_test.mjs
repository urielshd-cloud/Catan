// Tests for the push Worker (push-worker/worker.js), run in Node with fake KV, fake Google keys and fake push services.
// Usage (from repo root): cd tests && npm install && cd .. && node tests/worker_test.mjs
import { handle } from '../push-worker/worker.js';
import { createRequire } from 'module';
import nodeCrypto from 'crypto';
const require = createRequire(import.meta.url);
const ece = require('http_ece');

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
const b64u = b => Buffer.from(b).toString('base64url');

// fake KV
function KV() {
  const m = new Map();
  return { m,
    async get(k, t) { const v = m.get(k); if (!v) return null; return t === 'json' ? JSON.parse(v.v) : v.v; },
    async getWithMetadata(k) { const v = m.get(k); return { value: v ? v.v : null, metadata: v ? v.md || null : null }; },
    async put(k, v, o = {}) { m.set(k, { v, md: o.metadata }); },
    async delete(k) { m.delete(k); },
    async list({ prefix }) { return { keys: [...m.keys()].filter(k => k.startsWith(prefix)).map(k => ({ name: k, metadata: m.get(k).md })), list_complete: true }; } };
}

// fake Google sign-in keys + tokens
const { privateKey: rsaPriv, publicKey: rsaPub } = nodeCrypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...rsaPub.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' };
const { privateKey: evilPriv } = nodeCrypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
function token(uid, o = {}) {
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' }));
  const p = b64u(JSON.stringify({ aud: o.aud || 'catan-server', iss: 'https://securetoken.google.com/' + (o.aud || 'catan-server'), sub: uid, iat: now - 10, exp: o.exp || now + 3600 }));
  const s = nodeCrypto.sign('sha256', Buffer.from(h + '.' + p), o.key || rsaPriv);
  return h + '.' + p + '.' + b64u(s);
}

// a fake browser subscription
function browser(host = 'fcm.googleapis.com') {
  const ecdh = nodeCrypto.createECDH('prime256v1'); ecdh.generateKeys();
  const auth = nodeCrypto.randomBytes(16);
  return { ecdh, auth, sub: { endpoint: `https://${host}/fcm/send/` + nodeCrypto.randomBytes(8).toString('hex'), keys: { p256dh: b64u(ecdh.getPublicKey()), auth: b64u(auth) } } };
}

const rooms = {}; const pushes = []; let pushStatus = 201;
async function fetcher(u, o = {}) {
  if (u.includes('securetoken@system')) return new Response(JSON.stringify({ keys: [jwk] }));
  if (u.startsWith('https://firestore.googleapis.com/')) {
    const code = u.split('/').pop(); const r = rooms[code];
    if (!(o.headers && o.headers.Authorization || '').startsWith('Bearer ')) return new Response('{}', { status: 403 });
    if (!r) return new Response('{}', { status: 404 });
    return new Response(JSON.stringify({ fields: { host: { stringValue: r.host }, hostName: { stringValue: r.hostName }, status: { stringValue: r.status },
      created: { integerValue: String(r.created) }, settings: { mapValue: { fields: { priv: { booleanValue: !!r.priv }, ck: { booleanValue: !!r.ck }, sf: { stringValue: r.sf || '' } } } } } }));
  }
  pushes.push({ u, o }); return new Response('', { status: pushStatus });
}
const env = { PUSH: KV() };
const call = (path, { method = 'POST', body, tok, origin = 'https://urielshd-cloud.github.io' } = {}) =>
  handle(new Request('https://w.example' + path, { method, body: body ? JSON.stringify(body) : undefined,
    headers: { 'Content-Type': 'application/json', Origin: origin, ...(tok ? { Authorization: 'Bearer ' + tok } : {}) } }), env, null, fetcher);
const J = async r => ({ s: r.status, j: await r.json() });

// 1. VAPID key made once
const v1 = await J(await call('/vapid', { method: 'GET' })), v2 = await J(await call('/vapid', { method: 'GET' }));
ok(v1.s === 200 && v1.j.key && v1.j.key === v2.j.key, 'vapid key stable');
ok(Buffer.from(v1.j.key, 'base64url').length === 65, 'vapid key is a raw P-256 public key');

// 2. subscribe
const A = browser(), B = browser('web.push.apple.com'), H = browser();
ok((await call('/sub', { body: { sub: A.sub } })).status === 401, 'no token -> 401');
ok((await call('/sub', { body: { sub: A.sub }, tok: token('a', { key: evilPriv }) })).status === 401, 'forged token -> 401');
ok((await call('/sub', { body: { sub: A.sub }, tok: token('a', { aud: 'other-project' }) })).status === 401, 'other project -> 401');
ok((await call('/sub', { body: { sub: A.sub }, tok: token('a', { exp: Math.floor(Date.now() / 1000) - 5 }) })).status === 401, 'expired -> 401');
ok((await call('/sub', { body: { sub: { ...A.sub, endpoint: 'https://evil.example/x' } }, tok: token('a') })).status === 400, 'non-push host -> 400');
ok((await call('/sub', { body: { sub: A.sub }, tok: token('a'), origin: 'https://evil.example' })).status === 403, 'other site -> 403');
ok((await call('/sub', { body: { sub: A.sub }, tok: token('a') })).status === 200, 'sub a ok');
ok((await call('/sub', { body: { sub: B.sub }, tok: token('b') })).status === 200, 'sub b (apple) ok');
ok((await call('/sub', { body: { sub: H.sub }, tok: token('h') })).status === 200, 'sub host ok');
ok([...env.PUSH.m.keys()].filter(k => k.startsWith('s:')).length === 3, '3 subs stored');

// 3. notify checks
rooms.AAAAA = { host: 'x', hostName: 'X', status: 'lobby', created: Date.now() };
ok((await call('/notify', { body: { code: 'AAAAA' }, tok: token('h') })).status === 403, 'not my room -> 403');
rooms.BBBBB = { host: 'h', hostName: 'H', status: 'lobby', created: Date.now(), priv: true };
ok((await call('/notify', { body: { code: 'BBBBB' }, tok: token('h') })).status === 403, 'private -> 403');
rooms.CCCCC = { host: 'h', hostName: 'H', status: 'lobby', created: Date.now() - 10 * 60e3 };
ok((await call('/notify', { body: { code: 'CCCCC' }, tok: token('h') })).status === 403, 'old room -> 403');
ok((await call('/notify', { body: { code: 'NOPE1' }, tok: token('h') })).status === 403, 'missing room -> 403');
ok((await call('/notify', { body: { code: '../x' }, tok: token('h') })).status === 400, 'bad code -> 400');
ok(pushes.length === 0, 'no pushes yet');

// 4. real announcement
rooms.DDDDD = { host: 'h', hostName: 'אוריאל<b>', status: 'lobby', created: Date.now(), sf: 'new', ck: true };
const n1 = await J(await call('/notify', { body: { code: 'DDDDD' }, tok: token('h') }));
ok(n1.s === 200 && n1.j.sent === 2, 'sent to 2 others: ' + JSON.stringify(n1.j));
ok(pushes.length === 2 && !pushes.some(p => p.u === H.sub.endpoint), 'host not notified');
for (const [who, br] of [['a', A], ['b', B]]) {
  const p = pushes.find(x => x.u === br.sub.endpoint);
  ok(p && p.o.headers['Content-Encoding'] === 'aes128gcm' && p.o.headers.TTL && p.o.headers.Urgency === 'high', who + ' headers');
  const m = /^vapid t=([^,]+), k=(.+)$/.exec(p.o.headers.Authorization);
  ok(m && m[2] === v1.j.key, who + ' vapid header');
  const [h, c, s] = m[1].split('.');
  const claims = JSON.parse(Buffer.from(c, 'base64url'));
  ok(claims.aud === new URL(br.sub.endpoint).origin && claims.sub.startsWith('https://') && claims.exp > Date.now() / 1000, who + ' jwt claims');
  const pub = nodeCrypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64u(Buffer.from(m[2], 'base64url').subarray(1, 33)), y: b64u(Buffer.from(m[2], 'base64url').subarray(33)) }, format: 'jwk' });
  ok(nodeCrypto.verify('sha256', Buffer.from(h + '.' + c), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')), who + ' jwt signature');
  const plain = ece.decrypt(Buffer.from(p.o.body), { version: 'aes128gcm', privateKey: br.ecdh, authSecret: b64u(br.auth) });
  const msg = JSON.parse(plain.toString());
  ok(msg.c === 'DDDDD' && msg.t === 'קליפקאטן' && msg.b.includes('אוריאלb') && !msg.b.includes('<') && msg.b.includes('ערים ואבירים') && msg.b.includes('אל חופים חדשים'), who + ' decrypted: ' + msg.b);
  ok(msg.u === 'https://urielshd-cloud.github.io/Catan/?join=DDDDD', who + ' link');
}

// 5. spam limits
ok((await J(await call('/notify', { body: { code: 'DDDDD' }, tok: token('h') }))).j.dup === true && pushes.length === 2, 'same room only once');
rooms.EEEEE = { host: 'h', hostName: 'H', status: 'lobby', created: Date.now() };
ok((await call('/notify', { body: { code: 'EEEEE' }, tok: token('h') })).status === 429 && pushes.length === 2, 'same player too soon -> 429');
let blocked = false;
for (let i = 0; i < 15; i++) {
  const code = 'G' + String(i).padStart(4, '0'); rooms[code] = { host: 'u' + i, hostName: 'U', status: 'lobby', created: Date.now() };
  const r = await call('/notify', { body: { code }, tok: token('u' + i) });
  if (r.status === 429) blocked = true;
}
ok(blocked, 'global cap reached');

// 6. dead subscriptions are removed
pushStatus = 410; env.PUSH.m.forEach((v, k) => { if (k.startsWith('g:') || k.startsWith('rl:')) env.PUSH.m.delete(k); });
rooms.FFFFF = { host: 'h', hostName: 'H', status: 'lobby', created: Date.now() };
await call('/notify', { body: { code: 'FFFFF' }, tok: token('h') });
ok(!env.PUSH.m.has('s:a') && !env.PUSH.m.has('s:b') && env.PUSH.m.has('s:h'), 'gone subs deleted');

// 7. unsubscribe
ok((await call('/unsub', { tok: token('h') })).status === 200 && !env.PUSH.m.has('s:h'), 'unsub');

console.log(`worker: ${pass} passed, ${fail} failed`);
console.log(fail ? 'SOME FAILED' : 'PASS=true');
process.exit(fail ? 1 : 0);
