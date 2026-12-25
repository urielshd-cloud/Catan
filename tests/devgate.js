// Sign-in gate of the test (dev) build, with a fake Firebase: signed out, signed in but not allowed, and allowed.
// Run (from repo root): node tests/devgate.js dev/index.html
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=process.argv[2]||'dev/index.html';
function fakeFirebase(w,user,allowedUids){
  const paths=[];
  let authCb=null;
  const auth={currentUser:user,onAuthStateChanged(cb){authCb=cb;setTimeout(()=>cb(user),10);},signInWithPopup:async()=>{},signInWithRedirect:async()=>{},getRedirectResult:async()=>null,signOut:async()=>{},signInAnonymously:async()=>{throw new Error('anonymous must not be used in dev');}};
  const db={doc:p=>{paths.push(p);return {path:p,get:async()=>({exists:p.startsWith('devs/')&&allowedUids.includes(p.slice(5)),data:()=>({})}),onSnapshot:()=>()=>{},set:async()=>{},update:async()=>{}};},
    collection:p=>{paths.push(p);const q={where:()=>q,orderBy:()=>q,limitToLast:()=>q,onSnapshot:()=>()=>{},get:async()=>({docs:[]}),add:async()=>({})};return q;},runTransaction:async f=>f({get:async()=>({exists:false}),update(){},set(){}})};
  // the dev build must use its own named app, so its Google sign-in never shares the live site's anonymous sign-in slot
  const apps=[],use={defaultAuth:0,defaultDb:0,persist:''};auth.setPersistence=p=>{use.persist=p;return Promise.resolve();};
  const named={firestore:()=>db,auth:()=>auth};
  const fb={initializeApp(cfg,name){apps.push(name||'[DEFAULT]');},app:n=>{if(!apps.includes(n||'[DEFAULT]'))throw new Error('no app '+n);return named;},
    firestore:Object.assign(()=>{use.defaultDb++;return db;},{FieldValue:{arrayUnion:x=>x,serverTimestamp:()=>0}}),
    auth:Object.assign(()=>{use.defaultAuth++;return auth;},{GoogleAuthProvider:class{setCustomParameters(){}},Auth:{Persistence:{LOCAL:'local'}}})};
  w.firebase=fb;return {paths,apps,use};
}
async function page(user,allowed){
  const vc=new VirtualConsole();const errs=[];vc.on('jsdomError',e=>errs.push(String(e.message||e).slice(0,160)));
  const src=fs.readFileSync(html,'utf8').replace(/<script src="https:[^"]*"><\/script>/g,'');
  let fk;
  const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/Catan/dev/',virtualConsole:vc,
    beforeParse(w){fk=fakeFirebase(w,user,allowed);w.matchMedia=q=>({matches:false,media:q,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});w.Element.prototype.scrollIntoView=function(){};}});
  await new Promise(r=>setTimeout(r,400));
  return {w:dom.window,paths:fk.paths,apps:fk.apps,use:fk.use,errs};
}
(async()=>{
  const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x?' ('+x+')':''));if(!c)pass=false;};
  // 1. signed out: gate with the Google button, server not opened
  let p=await page(null,[]);
  ok('signed out: gate shown',!!p.w.document.querySelector('#devGate #devLogin'));
  ok('signed out: no server access',p.w.eval('MP.ready')===false);
  p.w.close();
  // 2. signed in, not on the list: "no access", uid shown, no room data read
  p=await page({uid:'stranger123',email:'x@example.test',isAnonymous:false},['owner999']);
  const g=p.w.document.getElementById('devGate');
  ok('not allowed: no-access screen',g&&g.textContent.includes('אין גישה'));
  ok('not allowed: shows the uid to add',g&&g.textContent.includes('stranger123'));
  ok('not allowed: server closed',p.w.eval('MP.ready')===false);
  ok('not allowed: no room paths read',!p.paths.some(x=>/rooms/.test(x)),p.paths.join(','));
  p.w.close();
  // 3. allowed: gate gone, rooms go to dev_rooms, player id is per device
  p=await page({uid:'owner999xyzABC',email:'me@example.test',isAnonymous:false},['owner999xyzABC']);
  ok('allowed: gate removed',!p.w.document.getElementById('devGate'));
  ok('allowed: server ready',p.w.eval('MP.ready')===true);
  p.w.eval("MP.db.doc('rooms/ABCD');MP.db.collection('rooms');MP.db.collection('rooms/ABCD/seats')");
  ok('allowed: room paths rewritten to dev_rooms',p.paths.includes('dev_rooms/ABCD')&&p.paths.includes('dev_rooms')&&p.paths.includes('dev_rooms/ABCD/seats'));
  ok('allowed: never touches live rooms',!p.paths.some(x=>/^rooms/.test(x)),p.paths.filter(x=>/^rooms/.test(x)).join(','));
  const uid=p.w.eval('MP.uid');
  ok('allowed: virtual player id per device',/^owner999xy-[a-z0-9]+$/.test(uid),uid);
  ok('own Firebase app named dev, not the default one',p.apps.join()==='dev',p.apps.join());
  ok('never uses the live sign-in slot',p.use.defaultAuth===0&&p.use.defaultDb===0,JSON.stringify(p.use));
  ok('sign-in kept on this device',p.use.persist==='local',p.use.persist);
  await p.w.DEVAUTH.signOut();ok('sign out goes through the dev app',p.use.defaultAuth===0);
  if(p.errs.length)out.push('(page errors: '+p.errs.slice(0,3).join(' | ')+')');
  p.w.close();
  console.log(out.join(' | ')+' | PASS='+pass);process.exit(pass?0:1);
})();
