// C&K barbarians win: a player with 2+ cities chooses which one becomes a settlement (wall goes with it); the roll waits (v3.3).
// Run: node tests/run.js dev/index.html tests/t_pillage.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
T.start(3,{ck:true});closeModal();
let g=0;while(G.phase==='setup'&&g++<400){const t=targets();const k=G.stage==='settle'?'v':'e';const s=[...(t[k]||[])];if(!s.length)break;sel={kind:k,id:s[0]};confirmMove();}closeModal();
const cityOf=pi=>G.verts.map((v,i)=>i).filter(i=>G.verts[i].owner===pi&&G.verts[i].city);
const setOf=pi=>G.verts.map((v,i)=>i).filter(i=>G.verts[i].owner===pi&&!G.verts[i].city);
// player 0 gets a second city, with a wall; players 1 and 2 keep one city each
const extra=setOf(0)[0];G.verts[extra].city=true;G.ck.walls.push(extra);
ok('setup gives player 0 two cities',cityOf(0).length===2,cityOf(0).length);
G.ck.kn=[];G.ck.barb=6;G.turn=0;G.phase='roll';G.askq=[];
window.nextEv=()=>0;  // ship face
const res0=JSON.stringify(G.players.map(p=>p.res));
G.alch=[3,3];rollDice();window.nextEv=undefined;
ok('barbarians won: the roll waits for player 0 to choose',G.phase==='ask'&&G.askq[0]&&G.askq[0].k==='pill'&&G.askq[0].pi===0,G.phase+' '+JSON.stringify(G.askq.map(a=>a.k+a.pi)));
ok('players with one city lost it straight away',cityOf(1).length===0&&cityOf(2).length===0);
ok('player 0 still has both cities until choosing',cityOf(0).length===2);
ok('no production before the choice',JSON.stringify(G.players.map(p=>p.res))===res0);
ok('both cities can be picked on the board',targets().v.has(extra)&&targets().v.size===2);
ok('hint asks player 0 to choose',G.mode==='pill');
// player 0 picks the walled city (not the one the old code took automatically)
const other=cityOf(0).find(i=>i!==extra);
sel={kind:'v',id:extra};confirmMove();
ok('the chosen city became a settlement and lost its wall',!G.verts[extra].city&&G.verts[extra].owner===0&&!G.ck.walls.includes(extra));
ok('the other city stays a city',G.verts[other].city);
ok('the roll went on after the choice',G.phase!=='ask'&&G.phase!=='roll',G.phase);
ok('attack record lists the lost city',G.ck.batk&&G.ck.batk.lost.includes(extra));
// picking the other one in a fresh run also works (choice is free)
T.start(3,{ck:true});closeModal();g=0;while(G.phase==='setup'&&g++<400){const t=targets();const k=G.stage==='settle'?'v':'e';const s=[...(t[k]||[])];if(!s.length)break;sel={kind:k,id:s[0]};confirmMove();}closeModal();
const ex2=setOf(1)[0];G.verts[ex2].city=true;G.ck.kn=[];G.ck.barb=6;G.turn=0;G.phase='roll';G.askq=[];window.nextEv=()=>1;G.alch=[2,2];rollDice();window.nextEv=undefined;
const c1=cityOf(1).find(i=>i!==ex2);
ok('a player whose turn it is not also chooses',G.phase==='ask'&&G.askq[0].pi===1);
sel={kind:'v',id:c1};confirmMove();
ok('second player picked the other city',!G.verts[c1].city&&G.verts[ex2].city);
// state round trip keeps the pending choice (online games)
T.start(3,{ck:true});closeModal();g=0;while(G.phase==='setup'&&g++<400){const t=targets();const k=G.stage==='settle'?'v':'e';const s=[...(t[k]||[])];if(!s.length)break;sel={kind:k,id:s[0]};confirmMove();}closeModal();
const ex3=setOf(2)[0];G.verts[ex3].city=true;G.ck.kn=[];G.ck.barb=6;G.turn=0;G.phase='roll';G.askq=[];window.nextEv=()=>2;G.alch=[4,4];rollDice();window.nextEv=undefined;
const sn=snap();loadState(sn);
ok('pending choice survives sending the game to other phones',G.phase==='ask'&&G.askq[0]&&G.askq[0].k==='pill'&&G.askq[0].roll===1&&G.askq[0].pi===2);
}catch(e){out.push('ERR '+e.message+' '+(e.stack||'').split('\n')[1]);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
