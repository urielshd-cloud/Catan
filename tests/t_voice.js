// Voice messages start at once (v1.5). Fake mic and recorder in jsdom. Run: node tests/run.js index.html tests/t_voice.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let gum=0,gumDelay=300,stops=0;
const mkStream=()=>{const t={readyState:'live',stop(){t.readyState='ended';stops++;}};return {getAudioTracks:()=>[t],getTracks:()=>[t]};};
navigator.mediaDevices={getUserMedia:()=>{gum++;return new Promise(r=>setTimeout(()=>r(mkStream()),gumDelay));}};
window.MediaRecorder=class{constructor(s){this.state='inactive';this.mimeType='audio/webm';}
  static isTypeSupported(){return true;}
  start(){this.state='recording';setTimeout(()=>this.onstart&&this.onstart(),40);}
  stop(){this.state='inactive';setTimeout(()=>{this.ondataavailable&&this.ondataavailable({data:new Blob(['x'])});this.onstop&&this.onstop();},10);}};
MP.on=true;MP.spect=false;MP.seat=0;MP.code=null;
const btn=document.querySelector('.pttb');
const press=()=>vmStart(),release=()=>vmStop();
// 1. cold press: button reacts at once, countdown only when recording really starts
press();
ok('button red right on press',btn.classList.contains('rec'));
ok('waiting mark right on press',btn.classList.contains('arm')&&btn.dataset.t==='…',btn.dataset.t);
await wait(150);
ok('still waiting while mic opens',btn.classList.contains('arm'));
await wait(300);
ok('countdown at 20 once recording',btn.dataset.t==='20'&&!btn.classList.contains('arm'),btn.dataset.t);
release();await wait(50);
ok('button back to normal after release',!btn.classList.contains('rec')&&!('t' in btn.dataset));
ok('mic still open after release (warm)',VM.stream&&stops===0);
// 2. warm press: no new mic request, countdown within ~50ms
const g1=gum;press();await wait(60);
ok('second press reuses the open mic',gum===g1,'getUserMedia calls '+gum);
ok('second press counts down at once',btn.dataset.t==='20',btn.dataset.t);
await wait(500);release();await wait(50);
ok('recording duration counted from real start',VM.dur>=400&&VM.dur<800,VM.dur);
// 3. quick tap while mic is cold does not leave the button stuck
vmRelease();ok('release closes the mic',!VM.stream&&stops===1);
press();await wait(20);release();await wait(400);
ok('quick tap leaves no stuck state',!VM.want&&!VM.rec&&!btn.classList.contains('rec')&&!('t' in btn.dataset));
// 4. press, release, press again while the mic is still opening: one mic, one recording
vmRelease();const s0=stops,g0=gum;
press();await wait(30);release();await wait(30);press();await wait(450);
ok('double press opens the mic once',gum===g0+1,'calls '+(gum-g0));
ok('double press records once',!!VM.rec&&VM.live);
release();await wait(50);
// 5. app goes to background: mic closes
Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
document.dispatchEvent(new Event('visibilitychange'));await wait(30);
ok('mic closed when app hidden',!VM.stream,'stops '+(stops-s0));
Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});
// 6. leaving the room closes the mic
press();await wait(450);release();await wait(50);
MP.on=false;vmShow();ok('mic closed when leaving the room',!VM.stream);
}catch(e){out.push('ERR '+e.stack);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
