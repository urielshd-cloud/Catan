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
}catch(e){out.push('ERR '+e.stack);pass=false;}return out.join('\n')+'\nPASS='+pass;})();
