// Robber steal: the thief picks the victim, the log says why when it doesn't ask, and only the thief and the victim see the stolen card (v1.7).
// Run: node tests/run.js index.html tests/t_steal.js
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x?' ('+x+')':''));if(!c)pass=false;};
try{
const land=()=>G.hexes.findIndex((h,i)=>i!==G.robber&&h.t!=='sea'&&h.t!=='desert'&&h.v.length===6);
function setup(withCards){
  T.start(3);G.phase='main';G.turn=0;G.mode=null;closeModal();
  const hi=land();const vs=G.hexes[hi].v;
  // clear owners on and next to the hex, then put player 1 and player 2 on opposite corners
  G.verts.forEach(v=>{v.owner=-1;});vs.forEach(v=>{G.verts[v].owner=-1;});
  G.verts[vs[0]].owner=1;G.verts[vs[3]].owner=2;
  [0,1,2].forEach(i=>T.clr(i));
  if(withCards[0])T.give(1,{fields:2});if(withCards[1])T.give(2,{mountains:3});
  startRobber('main');return hi;
}
// A. two opponents with cards: the thief is asked, nothing is taken yet
let hi=setup([1,1]);moveRobber(hi);
ok('asked to choose between both',Array.isArray(G.stv)&&G.stv.length===2&&G.stv.includes(1)&&G.stv.includes(2)&&M&&M.kind==='victim'&&!$('#modal').hidden);
ok('nothing stolen before the choice',G.players[0].res.fields===0&&G.players[0].res.mountains===0&&G.players[1].res.fields===2);
ok('both names on the buttons',$('#mbox').innerHTML.includes('P1')&&$('#mbox').innerHTML.includes('P2'));
MH.stealFrom({i:'2'});
ok('stole from the chosen player',G.players[0].res.mountains===1&&G.players[2].res.mountains===2&&G.players[1].res.fields===2&&G.phase==='main');
const line=G.log[G.log.length-1];
ok('log line has the hidden tag',/גנב קלף מP2\[\[r:st_0_2_[a-z0-9]+\]\]$/.test(line),line);
ok('thief sees the card type in the log',logHTML(line).includes(': ')&&logHTML(line).includes(RES.mountains),logHTML(line));
ok('the type is not in the shared state text',!line.includes('mountains')&&!line.includes(RES.mountains));
ok('thief gets a note',note.includes('גנבת '+RES.mountains),note);
// older versions render [[r:xxx]] with no picture for an unknown key, so they show only the plain line
const oldRender=t=>esc(t).replace(/\[\[r:(\w+)\]\]/g,(m,k)=>BG[k]?miniHTML(k):'');
ok('older version shows the plain line only',oldRender(line)==='P0 גנב קלף מP2',oldRender(line));

// B. second neighbour has no cards: automatic, and the log says why
hi=setup([0,1]);moveRobber(hi);
ok('auto steal from the only one with cards',G.players[0].res.mountains===1&&!G.stv&&G.phase==='main');
ok('log explains the automatic pick',G.log.some(t=>t.includes('רק לP2 יש קלפים')),G.log.slice(-3).join(' | '));

// C. nobody has cards
hi=setup([0,0]);moveRobber(hi);
ok('nobody to rob: says so',G.log[G.log.length-1].includes('אין ממי לגנוב')&&G.phase==='main');

// D. one neighbour only: no extra line
hi=setup([1,0]);G.verts[G.hexes[hi].v[3]].owner=-1;const n0=G.log.length;moveRobber(hi);
ok('single neighbour: steals with no explanation line',G.players[0].res.fields===1&&!G.log.slice(n0).some(t=>t.includes('רק ל')));

// E. knight card leads to the same choice
hi=setup([1,1]);finishRobber();G.turnNo=5;G.players[0].dev=[{t:'knight',no:1}];G.devPlayed=false;
MH.playDev({t:'knight'});
ok('knight card opens the robber',G.phase==='robber');moveRobber(hi);ok('knight: asked to choose',Array.isArray(G.stv)&&G.stv.length===2&&M&&M.kind==='victim');closeModal();finishRobber();

// F. online: the victim's device learns the type from the change; a third device sees a face-down card fly
hi=setup([1,1]);moveRobber(hi);const before=snap();MH.stealFrom({i:'1'});const after=snap();
const id=(G.log[G.log.length-1].match(/_([a-z0-9]+)\]\]$/)||[])[1];
delete STL.m[id];
const moves=[];const realMove=FX.move;FX.move=(a,b,r,n)=>moves.push([a,b,r,n]);
MP.on=true;MP.uid='u1';MP.order=['u0','u1','u2'];MP.host=false;MP.db={doc:()=>({set:async()=>{},update:async()=>{}}),collection:()=>({}),tx:async()=>({gone:1})};
const realPush=pushState;pushState=async()=>{};
MP.seat=1;applyRemote({state:before,rev:20});note='';applyRemote({state:after,rev:21});
const vline=G.log[G.log.length-1];
ok('victim device learned the type',STL.get(id)&&STL.get(id).r==='fields'&&logHTML(vline).includes(RES.fields),logHTML(vline));
ok('victim gets a note',note.includes('גנב ממך '+RES.fields),note);
ok('victim sees the real card move',moves.some(m=>m[0]===1&&m[1]===0&&m[2]==='fields'));
delete STL.m[id];moves.length=0;
MP.seat=2;applyRemote({state:before,rev:30});moves.length=0;applyRemote({state:after,rev:31});
ok('third player: no type in the log',!logHTML(G.log[G.log.length-1]).includes(RES.fields)&&!STL.get(id));
ok('third player: the card flies face down',moves.some(m=>m[0]===1&&m[1]===0&&m[2]==='unk')&&!moves.some(m=>m[2]==='fields'),JSON.stringify(moves));
FX.move=realMove;pushState=realPush;MP.on=false;MP.seat=-1;

// G. room setup: plain dice by default
ok('balanced dice off by default',S.balanced===false);
}catch(e){out.push('ERR '+e.stack);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
