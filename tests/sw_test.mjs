// Tests for the push part of sw.js, in Node with a fake service worker. Run: node tests/sw_test.mjs
import fs from 'fs'; import vm from 'vm';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
function load(ua, clients) {
  const h = {}, shown = [];
  const self = { navigator: { userAgent: ua }, addEventListener: (t, f) => { h[t] = f; },
    registration: { showNotification: async (t, o) => { shown.push({ t, o }); } },
    clients: { matchAll: async () => clients, claim: async () => {}, openWindow: async () => {} }, skipWaiting() {} };
  vm.runInNewContext(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), { self, URL, caches: {}, fetch: () => {}, location: { origin: 'x' } });
  return { h, shown };
}
async function push(w, data) { let p; w.h.push({ data: data === undefined ? null : { json: () => JSON.parse(data) }, waitUntil: x => { p = x; } }); await p; }
const android = 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36', iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2) Version/17.2 Mobile Safari/604.1';
let w = load(android, []);
await push(w, JSON.stringify({ t: 'קליפקאטן', b: 'דנה פתח משחק', c: 'AB12C' }));
ok(w.shown.length === 1 && w.shown[0].o.body === 'דנה פתח משחק' && w.shown[0].o.tag === 'room-AB12C' && w.shown[0].o.data.code === 'AB12C', 'shown when closed');
w = load(android, [{ visibilityState: 'visible' }]); await push(w, JSON.stringify({ c: 'AB12C' }));
ok(w.shown.length === 0, 'not shown on android while game is on screen');
w = load(iphone, [{ visibilityState: 'visible' }]); await push(w, JSON.stringify({ c: 'AB12C' }));
ok(w.shown.length === 1, 'always shown on iPhone');
w = load(android, []); await push(w, undefined);
ok(w.shown.length === 1 && w.shown[0].o.tag === 'kliffcatan', 'empty push still shows something');
w = load(android, []); await push(w, JSON.stringify({ c: '"><script>' }));
ok(w.shown[0].o.data.code === '' , 'bad code dropped');
console.log(`sw: ${pass} passed, ${fail} failed`); console.log(fail ? 'SOME FAILED' : 'PASS=true'); process.exit(fail ? 1 : 0);
