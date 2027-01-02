// 4.1: end-of-game points breakdown. The rows of every player must add up exactly to the points shown.
// Run: node tests/run.js dev/index.html tests/t_v41.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra!==undefined&&extra!==''?' ('+extra+')':''));if(!c)pass=false;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
pushState=async()=>{};
const sum=i=>vpParts(i).reduce((a,x)=>a+x.pts,0);
const allMatch=()=>G.players.every((p,i)=>p.neu||sum(i)===vp(i,true));
const bad=()=>G.players.map((p,i)=>p.name+':'+sum(i)+'/'+vp(i,true)).join(' ');
// base game
T.start(3);
ok('B1 start of game: 2 settlements each',vpParts(0).length===1&&vpParts(0)[0].k==='s'&&vpParts(0)[0].pts===2&&allMatch(),bad());
const p0=G.players[0];G.verts[p0.settle[0]].city=true;G.longest=0;G.army=1;
p0.dev.push({t:'vp',b:0},{t:'vp',b:0});
ok('B2 city, longest road, army and hidden point cards add up',allMatch(),bad());
const k0=vpParts(0).map(x=>x.k).join(',');ok('B2 rows for player 1',k0==='s,c,lr,vp',k0);
ok('B2 army row for player 2',vpParts(1).some(x=>x.k==='la'&&x.pts===2));
// win screen shows it
G.phase='over';G.winner=0;showWin();
const html=$('#modal')?$('#modal').innerHTML:document.body.innerHTML;
ok('W1 win screen has the breakdown',/ממה כל אחד קיבל נקודות/.test(html)&&document.querySelectorAll('.vpr').length===3,document.querySelectorAll('.vpr').length);
ok('W1 winner card marked',!!document.querySelector('.vpr.win'));
ok('W1 hidden point cards shown at the end',/קלפי נקודת ניצחון/.test(html));
closeModal();
// Cities & Knights: metropolis, defender, progress point cards, merchant
T.start(4,{ck:true,win:13});
const c0=G.players[0];G.verts[c0.settle[0]].city=true;G.verts[c0.settle[1]].city=true;
G.ck.metro.science={o:0,v:c0.settle[0]};c0.vpt=2;c0.vpc=1;G.ck.merch={o:0,h:G.ck.merch?G.ck.merch.h:0};
ok('C1 C&K parts add up',allMatch(),bad());
const kc=vpParts(0).map(x=>x.k).join(',');ok('C1 C&K rows',kc==='c,m,d,pc,me',kc);
ok('C1 metropolis worth 2 on top of the city',vpParts(0).find(x=>x.k==='m').pts===2&&vpParts(0).find(x=>x.k==='c').pts===4);
// Seafarers: island bonus
T.start(3,{sf:'new'});
const s0=G.players[0];s0.ib=2;s0.isl=[1];
ok('S1 island bonus row and total',vpParts(0).some(x=>x.k==='ib'&&x.pts===2)&&allMatch(),bad());
// Barbarian Attack: prisoners
T.start(3,{ba:true});
const b0=G.players[0];b0.pr=5;
ok('A1 prisoners row and total',vpParts(0).some(x=>x.k==='pr'&&x.pts===2)&&allMatch(),bad());
// 2-player game: neutral players are left out of the screen
T.start(2,{duo:true});
G.phase='over';G.winner=0;showWin();
ok('D1 two-player game shows only the 2 real players',document.querySelectorAll('.vpr').length===2,document.querySelectorAll('.vpr').length);
closeModal();
// ---- players table by name ----
ok('V1 version 4.1 or later with what\'s new',verCmp(APP_VERSION,'4.1')>=0&&!!WHATSNEW['4.1']&&WHATSNEW['4.1'].l.length>=3);
const stObj=(winner,t0,names,neu)=>({phase:'over',winner,players:names.map((n,i)=>({name:n,neu:!!(neu&&neu.includes(i))})),stats:{dice:[],prod:[],t0},ck:null,sf:'',ba:null});
let r=resRec('ABCD',stObj(2,111,['דנה','N1','יוסי'],[1]),['u1','u2']);
ok('R1 neutral players left out and winner index follows',r&&r.id==='ABCD_111'&&r.d.names.join()==='דנה,יוסי'&&r.d.win===1&&r.d.m==='base',JSON.stringify(r));
ok('R1 game not over / one real player id: nothing',!resRec('ABCD',{...stObj(0,1,['a','b']),phase:'main'},['u1','u2'])&&!resRec('ABCD',stObj(0,1,['a','b']),['u1','u1']));
const rows=brdRows([{names:['דנה','יוסי'],win:0,at:1},{names:['  דנה ','Yossi'],win:1,at:2},{names:['yossi','דנה'],win:0,at:3},{names:['Dana','Dana'],win:0,at:4}]);
const rd=rows.find(x=>x.k==='דנה'),ry=rows.find(x=>x.k==='yossi'),rD=rows.find(x=>x.k==='dana');
ok('R2 grouped by name (spaces and capital letters ignored)',rd&&rd.p===3&&rd.w===1&&ry&&ry.p===2&&ry.w===2&&ry.name==='yossi',JSON.stringify(rows));
ok('R2 same name twice in one game counted once',rD&&rD.p===1&&rD.w===1);
ok('R2 sorted by wins',rows[0].k==='yossi');
// with a server: finished rooms are written once and the table reads them back
const F=makeFakeDb();MP.db=F.db;MP.uid='me';MP.ready=true;MP.on=false;BRD.done={};BRD.tried={};BRD.list=null;BRD.off=false;BRD.err=false;BRD.at=0;
localStorage.setItem('catanName','אוריאל');$('#myNameIn').value='אוריאל';
const sj=(w,t0,names)=>JSON.stringify(stObj(w,t0,names));
const docs=[
  {id:'AAAA',data:()=>({order:['me','b'],state:sj(0,10,['אוריאל','דנה']),at:10})},
  {id:'BBBB',data:()=>({order:['a','me','c'],state:sj(2,20,['דנה','אוריאל','יוסי']),at:20})},
  {id:'CCCC',data:()=>({order:['me','b'],state:JSON.stringify({...stObj(-1,30,['אוריאל','דנה']),phase:'main'}),at:30})}];
show('home');drawHome();statsScan(docs);
await BRD.q;await wait(30);await brdLoad(true);
ok('S1 two finished games written to the table',[...F.store.keys()].filter(k=>k.startsWith('results/')).length===2,[...F.store.keys()].join());
ok('S1 table: אוריאל 2 games 1 win, דנה 2 games, יוסי 1 win',(()=>{const g=n=>BRD.list.find(x=>x.k===n);return g('אוריאל').p===2&&g('אוריאל').w===1&&g('דנה').p===2&&g('דנה').w===0&&g('יוסי').w===1;})(),JSON.stringify(BRD.list));
ok('S2 my stats come from the table by my name',$('#homeStats').textContent==='📊 2 משחקים · ניצחון אחד (50%)',$('#homeStats').textContent);
ok('S2 table button on the home screen',!$('#homeBoard').hidden&&/3 שחקנים/.test($('#homeBoard').textContent),$('#homeBoard').textContent);
// another device (new player id) with the same name sees the same count
STATS.m=null;MP.uid='newphone';localStorage.removeItem('catanStats');drawStats();
ok('S3 new phone, same name: count kept',statsSum().p===2&&statsSum().w===1,JSON.stringify(statsSum()));
MP.uid='me';
// scanning again writes nothing new
const nw=F.log.length;statsScan(docs);await BRD.q;ok('S4 same games not written twice',F.log.length===nw);
// board
$('#homeBoard').click();await wait(30);
ok('B1 board opens with every player and my row marked',M&&M.kind==='board'&&document.querySelectorAll('.brdt tr').length===4&&document.querySelector('.brdt tr.me')&&document.querySelector('.brdt tr.me').textContent.includes('אוריאל'),document.getElementById('brdBody')&&document.getElementById('brdBody').textContent);
closeModal();
// a game won online on this device is written right away
T.start(2);MP.on=true;MP.spect=false;MP.code='ZZZZ';MP.order=['b','me'];MP.seat=1;G.players[0].name='דנה';G.players[1].name='אוריאל';
G.phase='over';G.winner=1;statsEnded();await BRD.q;await wait(20);await brdLoad(true);
ok('E1 game ended here goes into the table',BRD.list.find(x=>x.k==='אוריאל').w===2,JSON.stringify(BRD.list));
MP.on=false;MP.seat=-1;closeModal();
// server rules not in yet: reads fail, nothing breaks, table says it isn't ready
const deny={doc:()=>({get:async()=>{throw {code:'permission-denied'};}}),collection:()=>({get:async()=>{throw {code:'permission-denied'};}}),tx:async()=>{throw {code:'permission-denied'};}};
MP.db=deny;BRD.done={};BRD.tried={};BRD.list=null;BRD.off=false;BRD.err=false;BRD.at=0;
statsScan(docs);await BRD.q;await wait(20);
ok('P1 no permission: stops trying this session',BRD.off===true);
openBoard();await wait(30);
ok('P1 board says it is not ready yet',/עוד לא זמינה/.test(document.getElementById('brdBody').textContent));
closeModal();
ok('P1 my stats fall back to this device',/משחק/.test($('#homeStats').textContent),$('#homeStats').textContent);
}catch(e){out.push('ERR '+e.stack);pass=false;}return out.join('\n')+'\nPASS='+pass;})();
