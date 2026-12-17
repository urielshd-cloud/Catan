// Walkie-talkie end to end (v2.4): two pages, real WebRTC (node build of the browser's WebRTC), a shared fake Firestore.
// Checks that the phones connect, that a press sends live sound and a release stops it, and the one-speaker lock.
// Needs the optional package @roamhq/wrtc:  cd tests && npm i --no-save @roamhq/wrtc && cd .. && node tests/e2e_walkie.js index.html
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
let wrtc;try{wrtc=require('@roamhq/wrtc');}catch(e){try{wrtc=require(process.env.WRTC||'/tmp/wrtc/node_modules/@roamhq/wrtc');}catch(x){console.log('SKIP: @roamhq/wrtc not installed');process.exit(0);}}
const makeFakeDb=require('./fakedb.js');
const html=process.argv[2]||path.join(__dirname,'..','index.html');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x!=null?' ('+x+')':''));if(!c)pass=false;};
(async()=>{
const F=makeFakeDb();
const src=fs.readFileSync(html,'utf8').replace(/<script src="https:[^"]*"><\/script>/g,'');
const sources=[];
async function page(uid,name){
  const vc=new VirtualConsole();const errs=[];vc.on('jsdomError',e=>{const m=String(e.message||e);if(!/Not implemented: HTMLMediaElement/.test(m))errs.push(m.slice(0,200));});
  const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/Catan/',virtualConsole:vc,beforeParse(w){
    w.matchMedia=q=>({matches:false,media:q,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});
    w.Element.prototype.scrollIntoView=function(){};
    w.RTCPeerConnection=wrtc.RTCPeerConnection;w.MediaStream=wrtc.MediaStream;
    w.firebase={firestore:{FieldValue:{serverTimestamp:()=>F.TS,arrayUnion:()=>null}}};
    w.HTMLMediaElement.prototype.play=function(){return Promise.resolve();};
    w.navigator.mediaDevices={getUserMedia:async()=>{const s=new wrtc.nonstandard.RTCAudioSource();sources.push(s);return new wrtc.MediaStream([s.createTrack()]);}};
  }});
  const w=dom.window;await wait(200);
  w.__db=F.db;w.eval('MP.db=window.__db;window.__WT=WT;');
  w.eval(`Object.assign(MP,{on:true,spect:false,seat:-1,code:'ROOM1',uid:'${uid}',name:'${name}',unsubs:[],seats:[{uid:'a',name:'אלון',t:1},{uid:'b',name:'בני',t:2},{uid:'c',name:'גל',t:3}]});show('mplobby');`);
  return {w,errs};
}
// sound generator: 10ms frames of a sine tone, sent through every mic the pages opened
const tone=setInterval(()=>{const n=480,s=new Int16Array(n);for(let i=0;i<n;i++)s[i]=Math.round(8000*Math.sin(i/6));sources.forEach(src=>{try{src.onData({samples:s,sampleRate:48000,bitsPerSample:16,channelCount:1,numberOfFrames:n});}catch(e){}});},10);
const A=await page('a','אלון'),B=await page('b','בני');
ok('both on the walkie-talkie',A.w.__WT.code==='ROOM1'&&B.w.__WT.code==='ROOM1');
let t0=Date.now();
while(Date.now()-t0<15000){if(A.w.wtUp(A.w.__WT.peers.b)&&B.w.wtUp(B.w.__WT.peers.a))break;await wait(200);}
ok('phones connected',A.w.wtUp(A.w.__WT.peers.b)&&B.w.wtUp(B.w.__WT.peers.a),A.w.wtState(A.w.__WT.peers.b)+'/'+B.w.wtState(B.w.__WT.peers.a)+' '+(Date.now()-t0)+'ms');
ok('the smaller id made the call',F.store.has('rooms/ROOM1/ptt/a~b')&&F.store.get('rooms/ROOM1/ptt/a~b').typ==='offer'&&F.store.get('rooms/ROOM1/ptt/b~a').typ==='answer');
// listen on B to what comes from A
const aud=B.w.__WT.audios.a;ok('B has a player for A',!!(aud&&aud.srcObject));
let loud=0,frames=0;const sink=new wrtc.nonstandard.RTCAudioSink(aud.srcObject.getAudioTracks()[0]);
sink.ondata=d=>{frames++;let m=0;for(let i=0;i<d.samples.length;i+=8)m=Math.max(m,Math.abs(d.samples[i]));if(m>500)loud++;};
await wait(800);ok('silence before anyone talks',loud===0,'loud frames '+loud+' of '+frames);
// A presses
A.w.wtStart();await wait(1500);
ok('A is on air',A.w.__WT.talking);
ok('lock says A talks',F.store.get('rooms/ROOM1/ptt/_floor').by==='a');
const l1=loud;await wait(1000);
ok('B hears A live',loud-l1>30,'loud frames in 1s: '+(loud-l1));
ok('B sees who talks',(B.w.document.querySelector('.wtbub')||{}).textContent.includes('אלון מדבר בקשר'));
ok("B's button is locked",B.w.document.querySelector('.wtb').classList.contains('busy'));
B.w.wtStart();await wait(300);
ok('B cannot talk over A',!B.w.__WT.talking&&!B.w.__WT.want);
ok('A sees B listening',(A.w.document.querySelector('.wtbub')||{}).textContent.includes('שחקן אחד שומע'));
// A releases
A.w.wtStop();await wait(1200);const l2=loud;await wait(1000);
ok('sound stops on release',loud-l2<5,'loud frames after release: '+(loud-l2));
ok('lock released',F.store.get('rooms/ROOM1/ptt/_floor').by==='');
ok("B's button free again",!B.w.document.querySelector('.wtb').classList.contains('busy'));
// now B talks back on the same connection
B.w.wtStart();await wait(1500);
let aloud=0;const sinkA=new wrtc.nonstandard.RTCAudioSink(A.w.__WT.audios.b.srcObject.getAudioTracks()[0]);
sinkA.ondata=d=>{let m=0;for(let i=0;i<d.samples.length;i+=8)m=Math.max(m,Math.abs(d.samples[i]));if(m>500)aloud++;};
await wait(1000);ok('A hears B',aloud>30,'loud frames '+aloud);
B.w.wtStop();await wait(300);
// B reloads (new session): A calls again
B.w.eval('MP.on=false;vmShow();');await wait(300);
ok('leaving removes presence and own call notes',!F.store.has('rooms/ROOM1/ptt/b')&&!F.store.has('rooms/ROOM1/ptt/b~a'));
await wait(300);ok('A drops the connection to B',!A.w.__WT.peers.b);
B.w.eval('MP.on=true;vmShow();');t0=Date.now();
while(Date.now()-t0<15000){if(A.w.wtUp(A.w.__WT.peers.b)&&B.w.wtUp(B.w.__WT.peers.a))break;await wait(200);}
ok('reconnects after rejoin',A.w.wtUp(A.w.__WT.peers.b)&&B.w.wtUp(B.w.__WT.peers.a),(Date.now()-t0)+'ms');
// a third player joins while nobody talks, then A talks to both
const C=await page('c','גל');t0=Date.now();
while(Date.now()-t0<15000){if(A.w.wtUp(A.w.__WT.peers.c)&&B.w.wtUp(B.w.__WT.peers.c))break;await wait(200);}
ok('third player connects to both',A.w.wtUp(A.w.__WT.peers.c)&&B.w.wtUp(B.w.__WT.peers.c)&&C.w.wtUp(C.w.__WT.peers.a)&&C.w.wtUp(C.w.__WT.peers.b));
A.w.wtStart();await wait(1500);
let cl=0;const sinkC=new wrtc.nonstandard.RTCAudioSink(C.w.__WT.audios.a.srcObject.getAudioTracks()[0]);
sinkC.ondata=d=>{let m=0;for(let i=0;i<d.samples.length;i+=8)m=Math.max(m,Math.abs(d.samples[i]));if(m>500)cl++;};
await wait(1000);ok('C hears A',cl>30,'loud frames '+cl);
ok('A sees two listening',(A.w.document.querySelector('.wtbub')||{}).textContent.includes('2 שחקנים שומעים'));
A.w.wtStop();await wait(300);sinkC.stop();
C.w.eval('MP.on=false;vmShow();');
ok('no page errors',!A.errs.length&&!B.errs.length&&!C.errs.length,[...A.errs,...B.errs,...C.errs].slice(0,3).join(' | '));
sink.stop();sinkA.stop();clearInterval(tone);
A.w.eval('MP.on=false;vmShow();');B.w.eval('MP.on=false;vmShow();');await wait(300);
console.log(out.join('\n')+'\nPASS='+pass);process.exit(pass?0:1);
})().catch(e=>{console.log(out.join('\n')+'\nERR '+e.stack);process.exit(1);});
