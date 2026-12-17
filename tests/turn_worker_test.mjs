// Tests for the walkie-talkie TURN Worker (turn-worker/worker.js), in Node with fake Google keys and a fake Cloudflare API.
// Usage (from repo root): node tests/turn_worker_test.mjs
import { handle } from '../turn-worker/worker.js';
import nodeCrypto from 'crypto';

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
const b64u = b => Buffer.from(b).toString('base64url');
const { privateKey: rsaPriv, publicKey: rsaPub } = nodeCrypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...rsaPub.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' };
const { privateKey: evilPriv } = nodeCrypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
function token(uid, o = {}) {
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' }));
  const p = b64u(JSON.stringify({ aud: o.aud || 'catan-server', iss: 'https://securetoken.google.com/' + (o.aud || 'catan-server'), sub: uid, iat: now - 10, exp: o.exp || now + 3600 }));
  return h + '.' + p + '.' + b64u(nodeCrypto.sign('sha256', Buffer.from(h + '.' + p), o.key || rsaPriv));
}
const calls = []; let cfStatus = 201;
async function fetcher(u, o = {}) {
  if (u.includes('securetoken@system')) return new Response(JSON.stringify({ keys: [jwk] }));
  if (u.startsWith('https://rtc.live.cloudflare.com/')) {
    calls.push({ u, o });
    if (cfStatus !== 201) return new Response('{}', { status: cfStatus });
    return new Response(JSON.stringify({ iceServers: [
      { urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.cloudflare.com:53'] },
      { urls: ['turn:turn.cloudflare.com:3478?transport=udp', 'turn:turn.cloudflare.com:53?transport=udp', 'turns:turn.cloudflare.com:5349?transport=tcp', 'turns:turn.cloudflare.com:443?transport=tcp'], username: 'u1', credential: 'c1' }] }), { status: 201 });
  }
  return new Response('{}', { status: 404 });
}
const env = { TURN_KEY_ID: 'KEYID', TURN_KEY_SECRET: 'SECRET123' };
const GAME = 'https://urielshd-cloud.github.io';
const req = (path, h = {}, m = 'GET') => new Request('https://kliffcatan-turn.x.workers.dev' + path, { method: m, headers: h });
const ice = (h, e = env) => handle(req('/ice', h), e, fetcher);

let r = await handle(req('/'), env, fetcher); ok(r.status === 200 && (await r.json()).ok === true, 'health line says ready');
r = await handle(req('/'), {}, fetcher); ok(r.status === 500 && (await r.json()).msg.includes('TURN_KEY_ID'), 'health line names missing secrets');
r = await handle(req('/ice', { Origin: GAME }, 'OPTIONS'), env, fetcher); ok(r.status === 204 && r.headers.get('Access-Control-Allow-Origin') === GAME && /Authorization/.test(r.headers.get('Access-Control-Allow-Headers')), 'browser pre-check allowed for the game');
r = await ice({ Origin: GAME, Authorization: 'Bearer ' + token('p1') });
const d = await r.json();
ok(r.status === 200 && d.ttl === 21600, 'signed-in player gets credentials for 6 hours');
ok(d.iceServers.length === 2 && d.iceServers[1].username === 'u1' && d.iceServers[1].credential === 'c1', 'credentials passed on');
ok(!/:53(\?|")/.test(JSON.stringify(d)), 'port 53 addresses left out');
ok(d.iceServers[1].urls.length === 3, 'other relay addresses kept');
ok(!JSON.stringify(d).includes('SECRET123'), 'key secret never sent to the game');
ok(calls.length === 1 && calls[0].u.includes('/keys/KEYID/credentials/generate-ice-servers') && calls[0].o.headers.Authorization === 'Bearer SECRET123' && JSON.parse(calls[0].o.body).ttl === 21600, 'asks Cloudflare with the key');
ok(r.headers.get('Access-Control-Allow-Origin') === GAME && r.headers.get('Cache-Control') === 'no-store', 'answer readable by the game, not cached');
r = await ice({ Origin: 'https://evil.example', Authorization: 'Bearer ' + token('p1') }); ok(r.status === 403, 'other websites refused');
r = await ice({ Authorization: 'Bearer ' + token('p1') }); ok(r.status === 403, 'no web address refused');
r = await ice({ Origin: GAME }); ok(r.status === 401, 'no sign-in refused');
r = await ice({ Origin: GAME, Authorization: 'Bearer ' + token('p1', { key: evilPriv }) }); ok(r.status === 401, 'forged sign-in refused');
r = await ice({ Origin: GAME, Authorization: 'Bearer ' + token('p1', { aud: 'other-project' }) }); ok(r.status === 401, 'sign-in from another project refused');
r = await ice({ Origin: GAME, Authorization: 'Bearer ' + token('p1', { exp: Math.floor(Date.now() / 1000) - 5 }) }); ok(r.status === 401, 'expired sign-in refused');
r = await ice({ Origin: GAME, Authorization: 'Bearer ' + token('p1') }, {}); ok(r.status === 500, 'missing secrets reported');
cfStatus = 401; r = await ice({ Origin: GAME, Authorization: 'Bearer ' + token('p2') }); ok(r.status === 502, 'Cloudflare error reported');
cfStatus = 201;
let last; for (let i = 0; i < 31; i++) last = await ice({ Origin: GAME, Authorization: 'Bearer ' + token('p3') });
ok(last.status === 429, 'too many requests from one player limited');
r = await ice({ Origin: GAME, Authorization: 'Bearer ' + token('p4') }); ok(r.status === 200, 'other players not affected');
r = await handle(req('/other'), env, fetcher); ok(r.status === 404, 'unknown path');
console.log(`turn worker: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
