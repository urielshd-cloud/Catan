// Walkie-talkie relay server (v2.7): credentials from the Cloudflare Worker, and direct connections when it fails.
// Run: node tests/run.js index.html tests/t_walkie_turn.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra!=null?' ('+extra+')':''));if(!c)pass=false;};
HTMLMediaElement.prototype.play=function(){return Promise.resolve();};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const F=makeFakeDb();
let tokCalls=0;
window.firebase={firestore:{FieldValue:{serverTimestamp:()=>F.TS,arrayUnion:()=>null}},auth:()=>({currentUser:{getIdToken:async()=>{tokCalls++;return 'TOKEN1';}}})};
let pcs=[];
window.RTCPeerConnection=class{constructor(c){this.cfg=c;this.connectionState='new';this.signalingState='stable';this.iceGatheringState='complete';this.tr=[];pcs.push(this);}
  addTransceiver(){const t={direction:'sendrecv',sender:{replaceTrack:async()=>{}},receiver:{track:{kind:'audio'}}};this.tr.push(t);return t;}
  getTransceivers(){return this.tr;}
  async createOffer(){return {type:'offer',sdp:'v=0 offer'};} async createAnswer(){return {type:'answer',sdp:'v=0 answer'};}
  async setLocalDescription(d){this.localDescription=d;if(d.type==='offer')this.signalingState='have-local-offer';}
  async setRemoteDescription(d){this.remoteDescription=d;this.signalingState='stable';if(!this.tr.length)this.addTransceiver();}
  addEventListener(){} close(){this.connectionState='closed';}};
let fetches=[],mode='ok';
window.fetch=async(u,o)=>{fetches.push({u,o});
  if(mode==='hang')return new Promise((res,rej)=>{o&&o.signal&&o.signal.addEventListener('abort',()=>rej(new Error('aborted')));});
  if(mode==='slow')await new Promise(r=>setTimeout(r,300));
  if(mode==='fail')return {ok:false,status:502,json:async()=>({error:'turn'})};
  return {ok:true,status:200,json:async()=>({ttl:21600,iceServers:[{urls:['stun:stun.cloudflare.com:3478']},{urls:['turn:turn.cloudflare.com:3478?transport=udp'],username:'u1',credential:'c1'}]})};};
const hasRelay=pc=>!!(pc&&pc.cfg.iceServers.some(s=>s.username==='u1'));
MP.db=F.db;
const join=async(code)=>{pcs=[];fetches=[];Object.assign(MP,{on:true,spect:false,seat:0,code,uid:'m',name:'מיכל',unsubs:[],order:['m','x'],seats:[{uid:'m',name:'מיכל'},{uid:'x',name:'רון'}]});
  await F.db.doc(`rooms/${code}/ptt/x`).set({k:'p',sid:'sx',at:Date.now(),name:'רון'});wtSync();};
const leave=()=>{MP.on=false;wtSync();};
ok('no relay address yet in the release',WT_TURN==='');
// 1. no relay configured: direct only, nothing fetched
WT.turn='';await join('TURN1');await wait(80);
ok('without a relay: nothing asked',fetches.length===0);
ok('without a relay: direct connection made',pcs.length===1&&!hasRelay(pcs[0]));
leave();
// 2. relay configured and working
WT.turn='https://kliffcatan-turn.test/';WT.ice=null;WT.iceExp=0;WT.iceFail=0;
await join('TURN2');await wait(80);
ok('asks the relay server once',fetches.length===1&&fetches[0].u==='https://kliffcatan-turn.test/ice',fetches.map(f=>f.u).join());
ok('sends the sign-in token',fetches[0]&&fetches[0].o.headers.Authorization==='Bearer TOKEN1');
ok('connection uses the relay',pcs.length===1&&hasRelay(pcs[0]));
ok('direct addresses kept too',pcs[0]&&pcs[0].cfg.iceServers.some(s=>[].concat(s.urls).some(u=>u.includes('stun.l.google.com'))));
leave();
// credentials reused on the next room
await join('TURN3');await wait(80);
ok('credentials reused, not asked again',fetches.length===0&&hasRelay(pcs[0]));
// an offer that arrives while credentials load is answered after they load
leave();WT.ice=null;WT.iceExp=0;mode='slow';
await join('TURN4');await wait(20);
await F.db.doc('rooms/TURN4/ptt/a').set({k:'p',sid:'sa',at:Date.now(),name:'אבי'});
await F.db.doc('rooms/TURN4/ptt/a~m').set({k:'s',from:'a',to:'m',sid:'sa',tsid:WT.sid,n:1,typ:'offer',sdp:'v=0 offer',at:Date.now()});
await wait(100);ok('call arriving while credentials load waits for them',!WT.peers.a);
await wait(400);ok('then answered through the relay',WT.peers.a&&hasRelay(WT.peers.a.pc)&&F.store.get('rooms/TURN4/ptt/m~a')&&F.store.get('rooms/TURN4/ptt/m~a').typ==='answer');
leave();
// 3. relay server fails: direct connection still made, not asked again right away
WT.ice=null;WT.iceExp=0;WT.iceFail=0;mode='fail';
await join('TURN5');await wait(80);
ok('relay failed: direct connection still made',pcs.length===1&&!hasRelay(pcs[0]));
leave();await join('TURN6');await wait(80);
ok('relay failed: not asked again for a minute',fetches.length===0);
leave();
// 4. relay server does not answer: direct connection after a few seconds at most
WT.ice=null;WT.iceExp=0;WT.iceFail=0;mode='hang';
const t0=Date.now();await join('TURN7');await wait(200);
ok('slow relay: waits before calling',pcs.length===0);
await wait(3100);
ok('slow relay: direct connection after 3s',pcs.length===1&&!hasRelay(pcs[0]),Date.now()-t0);
leave();
// 5. with a relay, gathering waits for the relay address, not just the public one
WT.ice=[...WT_ICE,{urls:'turn:x',username:'u1',credential:'c1'}];WT.iceExp=Date.now()+3600e3;
{const mk=()=>{const t=new EventTarget();t.iceGatheringState='gathering';return t;};
 const ev=c=>{const e=new Event('icecandidate');e.candidate=c;return e;};
 let g=mk(),t1=Date.now(),done=false;const w=wtGather(g).then(()=>{done=true;});
 setTimeout(()=>g.dispatchEvent(ev({candidate:'candidate:2 1 udp 1 81.1.1.1 5000 typ srflx raddr 192.168.1.5 rport 5000'})),20);
 await wait(500);ok('with relay: not done after the public address alone',!done);
 g.dispatchEvent(ev({candidate:'candidate:3 1 udp 1 104.1.1.1 6000 typ relay raddr 81.1.1.1 rport 5000'}));
 await w;const d=Date.now()-t1;ok('with relay: done soon after the relay address',d>=800&&d<1300,d);
 g=mk();t1=Date.now();await wtGather(g);ok('with relay: never waits more than 3s',Date.now()-t1>=2900&&Date.now()-t1<3400,Date.now()-t1);}
WT.ice=null;WT.iceExp=0;WT.turn=WT_TURN;
ok('version 2.7 or later',parseFloat(APP_VERSION)>=2.7,APP_VERSION);
}catch(e){out.push('ERR '+e.stack);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
