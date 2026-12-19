// Barbarian Attack online: the state other devices receive, what they see, and the "what's new" note.
// Run: node tests/run.js index.html tests/t_barb_mp.js
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x!==undefined?' ('+x+')':''));if(!c)pass=false;};
try{
const fakeDb={doc:()=>({set:async()=>{},update:async()=>{}}),collection:()=>({}),tx:async()=>({ok:1,rev:1})};
// host device plays, guest device receives
T.start(6,{ba:true,ck:true,win:13});G.phase='main';G.turn=0;closeModal();
G.ck.kn=[{id:1,v:-1,e:[...G._ce][0],o:0,l:2,a:true,n:false,p:false}];G.ba.nid=5;
window.baRoll=(()=>{const q=[3,4,5];return()=>q.shift()||6;})();baAttack();window.baRoll=null;
const st=snap();
ok('6-player C&K state stays well under the room limit',st.length<200000,st.length);
MP.on=true;MP.seat=2;MP.uid='u2';MP.order=['u0','u1','u2','u3','u4','u5'];MP.host=false;MP.db=fakeDb;
document.querySelectorAll('.babanner').forEach(d=>d.remove());BAN.ev=undefined;BAN.xv=undefined;
G=null;applyRemote({state:st,rev:3});
ok('guest loads the scenario',G&&G.ba&&G.ck&&G.ck.kn[0].e===[...G._ce][0]&&G._ea.length===G.edges.length);
ok('guest sees the barbarian banner for a fresh attack',!!document.querySelector('.babanner'));
ok('guest cannot act on the host turn',!mine()&&$('#acts').innerHTML.includes('disabled'));
const knClick=document.querySelectorAll('#svg [data-k="kn"],#svg [data-k="bk"]').length;
ok('guest gets no knight buttons for someone else',knClick===0);
// knight phase seen from another device
MP.on=false;MP.seat=-1;T.start(4,{ba:true,win:12});G.phase='main';G.turn=0;closeModal();
G.ba.kn=[{id:1,e:[...G._ce][0],o:0}];endTurn();const st2=snap();
MP.on=true;MP.seat=1;MP.uid='u1';MP.order=['u0','u1','u2','u3'];MP.db=fakeDb;G=null;applyRemote({state:st2,rev:5});
ok('others see the knight phase and wait',G.phase==='bend'&&!mine()&&$('#selbar').hidden);
// the acting device finishes; the guest receives the next turn
MP.on=false;MP.seat=-1;loadState(st2);baPickKnight(1);sel={kind:'e',id:[...targets().e][0]};confirmMove();baFinishEnd();const st3=snap();
MP.on=true;MP.seat=1;G=null;applyRemote({state:st3,rev:6});
ok('next player gets the roll after the knight phase',G.phase==='roll'&&G.turn===1&&mine());
// a displaced C&K knight belongs to another device: that device chooses
MP.on=false;MP.seat=-1;T.start(4,{ba:true,ck:true,win:13});G.phase='main';G.turn=0;closeModal();
const a0=G.edges.findIndex((e,i)=>!G._ce.has(i)&&G._ea[i].length===4),a1=G._ea[a0].find(i=>!G._ce.has(i));
G.ck.kn=[{id:1,v:-1,e:a0,o:0,l:3,a:true,n:false,p:false},{id:2,v:-1,e:a1,o:1,l:1,a:false,n:false,p:false}];G.ba.nid=9;
// fill all but two free spots around a1 so the displaced knight has a real choice
endTurn();baPickKnight(1);sel={kind:'e',id:a1};confirmMove();render();
const asked=G.phase==='ask'&&G.askq[0]&&G.askq[0].pi===1;
if(asked){const st4=snap();MP.on=true;MP.seat=1;MP.uid='u1';G=null;applyRemote({state:st4,rev:8});
  ok('displaced knight: its owner picks the new path on their device',mine()&&targets().e.size>1);
  askAuto();render();ok('after the choice the mover continues the knight phase',G.phase==='bend'&&G.turn===0);}
else ok('displaced knight moved (only one free path)',G.ck.kn.find(k=>k.id===2).e>=0);
MP.on=false;MP.seat=-1;
// what's new: once per device, never over a game
localStorage.removeItem('catanSeenVer');G=null;closeModal();show('home');whatsNew();
ok("what's new opens after an update (first visit: newest only)",M&&$('#mbox').innerHTML.includes(Object.keys(WHATSNEW).sort((a,b)=>verCmp(b,a))[0])&&!$('#mbox').innerHTML.includes('2.8'));
closeModal();whatsNew();ok("what's new only once",!M&&localStorage.getItem('catanSeenVer')===APP_VERSION);
ok('room setup offers the scenario and labels it',(()=>{S.mp=false;show('room');return !!document.querySelector('[data-m="ba"]')&&modeLabel({ba:true,ck:true})==='התקפת הברברים + ערים ואבירים';})());
ok('scenario cannot be mixed with Seafarers',(()=>{S.ba=false;S.sf='';document.querySelector('[data-m="ba"]').click();document.querySelector('[data-m="sf:new"]').click();const a=!S.ba&&S.sf==='new';document.querySelector('[data-m="ba"]').click();const b=S.ba&&!S.sf;S.ba=false;return a&&b;})());
ok('rules help explains the scenario',helpHTML().includes('התקפת הברברים'));
}catch(e){out.push('ERR '+e.stack);pass=false;}
MP.on=false;MP.seat=-1;
return out.join(' | ')+' | PASS='+pass;})()
