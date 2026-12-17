// Spectator emoji reactions (v2.3). Fake Firestore in jsdom. Run: node tests/run.js index.html tests/t_spect_emoji.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
T.start(3);
const before=JSON.stringify(G);
const sets=[];let snapCb=null;
const mkDoc=(id,d,pend)=>({id,data:()=>d,metadata:{hasPendingWrites:!!pend}});
MP.db={doc:p=>({set:async d=>{sets.push({p,d});}}),collection:p=>({onSnapshot:(cb,err)=>{if(p.endsWith('/react'))snapCb=cb;return ()=>{};}})};
Object.assign(MP,{on:true,spect:true,seat:-1,code:'ABCDE',uid:'s1',unsubs:[]});
localStorage.setItem('catanName','דני');$('#myNameIn').value='';
render();
const btns=[...document.querySelectorAll('#hand [data-rx]')];
ok('spectator sees 8 emoji buttons',btns.length===8,btns.length);
// send
btns[3].click();await wait(20);
ok('one doc written',sets.length===1,sets.length);
ok('written to own doc under react',sets[0]&&sets[0].p==='rooms/ABCDE/react/s1',sets[0]&&sets[0].p);
ok('doc holds only emoji, name, time',sets[0]&&Object.keys(sets[0].d).sort().join()==='e,name,ts'&&sets[0].d.e==='🔥'&&sets[0].d.name==='דני');
let fl=document.querySelector('.rxfly');
ok('sender sees own emoji with name',fl&&fl.textContent.includes('🔥')&&fl.textContent.includes('דני'));
// rate limit
document.querySelector('#hand [data-rx]').click();await wait(20);
ok('second tap within 2s ignored',sets.length===1,sets.length);
ok('buttons show cooldown',document.querySelector('#hand .rxrow').classList.contains('wait'));
RX.last=Date.now()-2100;
document.querySelector('#hand [data-rx]').click();await wait(20);
ok('tap after 2s goes through',sets.length===2,sets.length);
// receiving
document.querySelectorAll('.rxfly').forEach(x=>x.remove());
rxListen('ABCDE');
ok('listener on react collection',typeof snapCb==='function');
snapCb({docChanges:()=>[{type:'added',doc:mkDoc('s9',{e:'👏',name:'old'})}]});
ok('existing reactions on join are not shown',!document.querySelector('.rxfly'));
snapCb({docChanges:()=>[{type:'modified',doc:mkDoc('s2',{e:'😂',name:'<b>רון</b>'})}]});
fl=document.querySelector('.rxfly');
ok('other spectator emoji shown with name',fl&&fl.textContent.includes('😂')&&fl.textContent.includes('רון'));
ok('name is cleaned, no html',fl&&!fl.querySelector('b b'));
const c1=document.querySelectorAll('.rxfly').length;
snapCb({docChanges:()=>[{type:'modified',doc:mkDoc('s1',{e:'🎉',name:'דני'})},{type:'modified',doc:mkDoc('s3',{e:'💩',name:'x'})},{type:'removed',doc:mkDoc('s4',{e:'🎉',name:'y'})}]});
ok('own echo, unknown emoji and removals ignored',document.querySelectorAll('.rxfly').length===c1);
for(let i=0;i<12;i++)snapCb({docChanges:()=>[{type:'modified',doc:mkDoc('s'+(10+i),{e:'👀',name:'n'+i})}]});
ok('at most 8 on screen',document.querySelectorAll('.rxfly').length<=8,document.querySelectorAll('.rxfly').length);
await wait(3400);
ok('emojis disappear by themselves',!document.querySelector('.rxfly'));
// no name yet: asks once, then sends
localStorage.removeItem('catanName');RX.last=0;const n0=sets.length;
document.querySelector('#hand [data-rx="🎉"]').click();await wait(80);
ok('asks for a name when none saved',!$('#modal').hidden&&!!$('#rxNameIn')&&sets.length===n0);
$('#rxNameIn').value='יעל';document.querySelector('#mbox [data-do="rxNameOk"]').click();await wait(20);
ok('sends after the name is given',sets.length===n0+1&&sets[n0].d.name==='יעל'&&sets[n0].d.e==='🎉');
ok('name kept for next time',localStorage.getItem('catanName')==='יעל');
// players don't get the buttons, and a player can't send
Object.assign(MP,{spect:false,seat:0});render();
ok('players see no emoji buttons',!document.querySelector('#hand [data-rx]'));
RX.last=0;const r=await rxSend('🔥');ok('player cannot send',r===false&&sets.length===n0+1);
ok('game state untouched',JSON.stringify(G)===before);
ok('version 2.3 or later',parseFloat(APP_VERSION)>=2.3,APP_VERSION);
}catch(e){out.push('ERR '+e.stack);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
