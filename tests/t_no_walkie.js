// v2.7: the walkie-talkie (📻) is removed; the voice message button stays. Run: node tests/run.js index.html tests/t_no_walkie.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra!=null?' ('+extra+')':''));if(!c)pass=false;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const F=makeFakeDb();window.firebase={firestore:{FieldValue:{serverTimestamp:()=>F.TS,arrayUnion:()=>null}}};
let made=0;window.RTCPeerConnection=class{constructor(){made++;}};
T.start(3);MP.db=F.db;Object.assign(MP,{on:true,spect:false,seat:0,code:'NOWT1',uid:'m',name:'מיכל',unsubs:[],order:['m','x','y'],seats:[{uid:'m',name:'מיכל'},{uid:'x',name:'רון'},{uid:'y',name:'טל'}]});
show('game');render();vmShow&&vmShow();await wait(50);
ok('no walkie-talkie button',!document.querySelector('.wtb')&&!document.body.innerHTML.includes('📻'));
ok('no walkie-talkie code',typeof WT==='undefined'&&typeof wtStart==='undefined');
const rec=document.querySelector('.fl.pttb');ok('record button shown in a game',rec&&!rec.hidden);
const lob=document.querySelector('.pttrow .pttb');ok('lobby record button keeps its full label',lob&&lob.textContent.includes('החזק כדי להקליט הודעה'),lob&&lob.textContent);
ok('no live connections made',made===0);
ok('nothing written to the walkie-talkie folder',![...F.store.keys()].some(k=>k.includes('/ptt/')));
ok('version 2.7 or later',parseFloat(APP_VERSION)>=2.7,APP_VERSION);
}catch(e){out.push('ERR '+e.stack);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
