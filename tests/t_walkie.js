// Walkie-talkie (v2.4) inside one page: buttons, one-speaker lock, mic denied, 30s limit, leaving. Fake Firestore and fake WebRTC.
// Live sound between two pages is checked by e2e_walkie.js. Run: node tests/run.js index.html tests/t_walkie.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra!=null?' ('+extra+')':''));if(!c)pass=false;};
HTMLMediaElement.prototype.play=function(){return Promise.resolve();};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const F=makeFakeDb();window.firebase={firestore:{FieldValue:{serverTimestamp:()=>F.TS,arrayUnion:()=>null}}};
let pcs=[],replaced=[];
window.RTCPeerConnection=class{constructor(){this.connectionState='new';this.signalingState='stable';this.iceGatheringState='complete';this.tr=[];pcs.push(this);}
  addTransceiver(){const t={direction:'sendrecv',sender:{replaceTrack:async k=>{replaced.push(k);}},receiver:{track:{kind:'audio'}}};this.tr.push(t);return t;}
  getTransceivers(){return this.tr;}
  async createOffer(){return {type:'offer',sdp:'v=0 offer'};} async createAnswer(){return {type:'answer',sdp:'v=0 answer'};}
  async setLocalDescription(d){this.localDescription=d;if(d.type==='offer')this.signalingState='have-local-offer';}
  async setRemoteDescription(d){this.remoteDescription=d;this.signalingState='stable';if(!this.tr.length)this.addTransceiver();}
  addEventListener(){} close(){this.connectionState='closed';}};
let micOk=true,gum=0;
const mkStream=()=>{const t={kind:'audio',readyState:'live',stop(){t.readyState='ended';}};return {getAudioTracks:()=>[t],getTracks:()=>[t]};};
navigator.mediaDevices={getUserMedia:()=>{gum++;return micOk?new Promise(r=>setTimeout(()=>r(mkStream()),50)):Promise.reject(new Error('denied'));}};
T.start(3);const before=JSON.stringify(G);
MP.db=F.db;Object.assign(MP,{on:true,spect:false,seat:0,code:'WALK1',uid:'m',name:'מיכל',unsubs:[],order:['m','x','y'],seats:[{uid:'m',name:'מיכל'},{uid:'x',name:'רון'},{uid:'y',name:'טל'}]});
show('game');render();await wait(30);
const btn=document.querySelector('.fl.wtb');
ok('talk button shown to a player',btn&&!btn.hidden);
ok('presence written',F.store.get('rooms/WALK1/ptt/m')&&F.store.get('rooms/WALK1/ptt/m').k==='p');
// another player appears: the smaller id calls
await F.db.doc('rooms/WALK1/ptt/x').set({k:'p',sid:'sx',at:Date.now(),name:'רון'});
await F.db.doc('rooms/WALK1/ptt/a').set({k:'p',sid:'sa',at:Date.now(),name:'אבי'});
await wait(60);
ok('calls the player with a bigger id',F.store.get('rooms/WALK1/ptt/m~x')&&F.store.get('rooms/WALK1/ptt/m~x').typ==='offer'&&F.store.get('rooms/WALK1/ptt/m~x').tsid==='sx');
ok('waits for a call from a smaller id',!F.store.has('rooms/WALK1/ptt/m~a'));
await F.db.doc('rooms/WALK1/ptt/a~m').set({k:'s',from:'a',to:'m',sid:'sa',tsid:WT.sid,n:1,typ:'offer',sdp:'v=0 offer',at:Date.now()});
await wait(60);
ok('answers the call',F.store.get('rooms/WALK1/ptt/m~a')&&F.store.get('rooms/WALK1/ptt/m~a').typ==='answer');
await F.db.doc('rooms/WALK1/ptt/a~m').set({k:'s',from:'a',to:'m',sid:'old',tsid:'oldsession',n:1,typ:'offer',sdp:'v=0',at:1});
await wait(40);ok('ignores calls meant for an older session',F.store.get('rooms/WALK1/ptt/m~a').tsid==='sa');
const stale=Date.now()-200000;await F.db.doc('rooms/WALK1/ptt/z').set({k:'p',sid:'sz',at:stale,name:'ישן'});await wait(40);
ok('ignores a player gone for long',!WT.pres.z&&!F.store.has('rooms/WALK1/ptt/m~z'));
// someone else talks: my button is locked
await F.db.doc('rooms/WALK1/ptt/_floor').set({k:'f',by:'x',name:'רון',t:F.TS});await wait(40);
ok('button locked while another talks',btn.classList.contains('busy'));
ok('shows who talks',document.querySelector('.wtbub')&&document.querySelector('.wtbub').textContent.includes('רון'));
await wtStart();ok('press refused while another talks',!WT.want&&!WT.talking&&note.includes('רון'),note);
WT.floorAt=Date.now()-36000;wtBtns();
ok('lock expires after 35s',!btn.classList.contains('busy'));
// free: I talk
await F.db.doc('rooms/WALK1/ptt/_floor').set({k:'f',by:'',name:'',t:F.TS});await wait(40);
replaced=[];const p=wtStart();ok('button reacts at once',btn.classList.contains('arm'));
await p;await wait(20);
ok('on air after mic and lock',WT.talking&&btn.classList.contains('live'));
ok('lock is mine',F.store.get('rooms/WALK1/ptt/_floor').by==='m');
ok('mic sent to every connection',replaced.length>=2&&replaced.every(k=>k&&k.kind==='audio'),replaced.length);
ok('countdown from 30',btn.dataset.t==='30',btn.dataset.t);
vmStart();ok('voice message blocked while on air',!VM.want);
replaced=[];wtStop();await wait(40);
ok('release stops sending',replaced.length>=2&&replaced.every(k=>k===null));
ok('release frees the lock',F.store.get('rooms/WALK1/ptt/_floor').by==='');
ok('button back to normal',!btn.classList.contains('live')&&!('t' in btn.dataset));
// 30s limit
await wtStart();await wait(20);WT.t0=Date.now()-30100;wtTick();await wait(40);
ok('stops by itself after 30s',!WT.talking&&F.store.get('rooms/WALK1/ptt/_floor').by==='');
// release before mic is ready: no stuck lock
vmRelease();const q=wtStart();await wait(5);wtStop();await q;await wait(60);
ok('quick tap leaves no lock and no stuck state',!WT.talking&&!WT.want&&F.store.get('rooms/WALK1/ptt/_floor').by!=='m');
// mic denied
vmRelease();micOk=false;await wtStart();await wait(40);
ok('mic denied: clear message',note.includes('מיקרופון'),note);
ok('mic denied: lock released',F.store.get('rooms/WALK1/ptt/_floor').by!=='m');
micOk=true;
// lock taken away while talking
await wtStart();await wait(20);
await F.db.doc('rooms/WALK1/ptt/_floor').set({k:'f',by:'x',name:'רון',t:F.TS});await wait(40);
ok('stops if the lock goes to another',!WT.talking);
await F.db.doc('rooms/WALK1/ptt/_floor').set({k:'f',by:'',name:'',t:F.TS});await wait(20);
// mute applies to live sound
wtPlay('x',{id:'s'});const a=WT.audios.x;
document.querySelector('.fl.pttm').click();ok('mute silences the walkie-talkie',a.muted===true);
document.querySelector('.fl.pttm').click();ok('unmute brings it back',a.muted===false);
// the page's db wrapper has tx, not runTransaction (the bug in 2.4)
ok('db wrapper in test has no runTransaction, like the real page',!MP.db.runTransaction&&typeof MP.db.tx==='function');
// released while the browser still asks for the mic: tell the player it is ready now
vmRelease();let slow=null;navigator.mediaDevices.getUserMedia=()=>new Promise(r=>{slow=r;});
const q2=wtStart();await wait(5);wtStop();slow(mkStream());await q2;await wait(10);
ok('mic ready message after allowing',note.includes('המיקרופון מוכן'),note);
navigator.mediaDevices.getUserMedia=()=>Promise.resolve(mkStream());
// in the lobby messages show in a bubble (there is no game note line)
show('mplobby');await wait(20);
await F.db.doc('rooms/WALK1/ptt/_floor').set({k:'f',by:'x',name:'רון',t:F.TS});await wait(40);
WT.floorAt=Date.now();await wtStart();
const mb=document.querySelector('.wtmsg');
ok('lobby: busy message visible',mb&&!mb.hidden&&mb.textContent.includes('רון'),mb&&mb.textContent);
ok('lobby: speaker bubble separate from message',document.querySelector('.wtbub:not(.wtmsg)')&&document.querySelector('.wtbub:not(.wtmsg)').textContent.includes('רון מדבר'));
await F.db.doc('rooms/WALK1/ptt/_floor').set({k:'f',by:'',name:'',t:F.TS});await wait(40);
await wtStart();await wait(20);ok('lobby: can talk',WT.talking&&F.store.get('rooms/WALK1/ptt/_floor').by==='m');
wtStop();await wait(30);show('game');render();await wait(20);
// spectators
MP.spect=true;vmShow();ok('spectator has no talk button',btn.hidden);
ok('spectator leaves the walkie-talkie',!WT.code&&!F.store.has('rooms/WALK1/ptt/m'));
MP.spect=false;vmShow();await wait(40);ok('back as player rejoins',WT.code==='WALK1'&&F.store.has('rooms/WALK1/ptt/m'));
// leaving the room
MP.on=false;vmShow();await wait(20);
ok('leaving removes presence',!F.store.has('rooms/WALK1/ptt/m'));
ok('leaving removes own call notes',!F.store.has('rooms/WALK1/ptt/m~x')&&!F.store.has('rooms/WALK1/ptt/m~a'));
ok('leaving closes connections',pcs.every(c=>c.connectionState==='closed')&&!Object.keys(WT.peers).length);
ok('leaving removes sound players',!document.querySelector('audio'));
ok('game state untouched',JSON.stringify(G)===before);
ok('nothing written outside the walkie-talkie folder',F.log.every(([,p])=>p.startsWith('rooms/WALK1/ptt/')||p.startsWith('rooms/WALK1/vmsg/')));
ok('version 2.4 or later',parseFloat(APP_VERSION)>=2.4,APP_VERSION);
}catch(e){out.push('ERR '+e.stack);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
