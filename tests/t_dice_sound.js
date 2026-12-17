// v1.3 dice sound: built in the page, varies each roll, respects the sound setting
(()=>{const r=[];const ok=(n,c)=>r.push((c?'ok ':'FAIL ')+n);
const a=synthDice(48000),b=synthDice(44100);
ok('length about 1.3s',Math.abs(a.length/48000-1.3)<0.01&&Math.abs(b.length/44100-1.3)<0.01);
let fin=true,pk=0;for(const x of a){if(!isFinite(x))fin=false;pk=Math.max(pk,Math.abs(x));}
ok('no broken samples',fin);ok('loud but not clipping',pk>0.5&&pk<=0.91);
const c=synthDice(48000);let diff=0;for(let i=0;i<a.length;i++)diff+=Math.abs(a[i]-c[i]);ok('two rolls sound different',diff>100);
ok('same table for the visit',!!SND.tbl&&SND.tbl.length===8);
let started=0;const fake={sampleRate:48000,state:'running',currentTime:0,destination:{},resume(){},
  createBuffer(ch,n,sr){const d=new Float32Array(n);return{sampleRate:sr,getChannelData:()=>d};},
  createBufferSource(){return{connect(){},start(){started++;}};},createGain(){return{gain:{value:1},connect(){}};}};
SND.ctx=fake;SND.nb=null;SND.on=true;sndDice();ok('plays when sound on',started===1);
SND.on=false;sndDice();ok('silent when sound off',started===1);SND.on=true;
ok('version is 1.3 or later',/^1\.\d+$/.test(APP_VERSION)&&+APP_VERSION.split('.')[1]>=3,APP_VERSION);
return r.join('\n')+'\nPASS='+r.every(x=>x.startsWith('ok'));})()
