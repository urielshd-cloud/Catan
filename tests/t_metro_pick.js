// C&K: reaching level 4 (or taking a metropolis at 5) with 2+ free cities, the player picks the city (v3.3).
// Run: node tests/run.js dev/index.html tests/t_metro_pick.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
const start=()=>{T.start(3,{ck:true});closeModal();let g=0;while(G.phase==='setup'&&g++<400){const t=targets();const k=G.stage==='settle'?'v':'e';const s=[...(t[k]||[])];if(!s.length)break;sel={kind:k,id:s[0]};confirmMove();}closeModal();G.phase='main';G.turn=0;G.askq=[];};
const cityOf=pi=>G.verts.map((v,i)=>i).filter(i=>G.verts[i].owner===pi&&G.verts[i].city);
const setOf=pi=>G.verts.map((v,i)=>i).filter(i=>G.verts[i].owner===pi&&!G.verts[i].city);
start();const p=G.players[0];G.verts[setOf(0)[0]].city=true;const [c1,c2]=cityOf(0);
p.imp.trade=3;p.res.cloth=10;buyImprove('trade');
ok('level 4 with two cities: the player is asked',G.phase==='ask'&&G.askq[0]&&G.askq[0].k==='metro'&&G.mode==='metro',G.phase+' '+G.mode);
ok('metropolis belongs to the player but is not placed yet',G.ck.metro.trade.o===0&&G.ck.metro.trade.v===-1);
ok('both cities can be picked',targets().v.has(c1)&&targets().v.has(c2));
const pick=c1>c2?c1:c2; // not the first one the old code took
sel={kind:'v',id:pick};confirmMove();
ok('the chosen city gets the metropolis',G.ck.metro.trade.v===pick&&G.phase==='main',G.ck.metro.trade.v+' '+G.phase);
// one free city: no question
start();const q=G.players[0];q.imp.science=3;q.res.paper=10;const only=cityOf(0)[0];buyImprove('science');
ok('one city: metropolis placed straight away',G.ck.metro.science.v===only&&G.phase==='main');
// taking a level-4 metropolis from another player at level 5
start();const a=G.players[0],b=G.players[1];G.verts[setOf(0)[0]].city=true;const bc=cityOf(1)[0];
b.imp.politics=4;G.ck.metro.politics={o:1,v:bc,lv:4};a.imp.politics=4;a.res.coin=10;buyImprove('politics');
ok('taking it at level 5: the player is asked',G.phase==='ask'&&G.askq[0].k==='metro'&&G.ck.metro.politics.o===0);
const ac=cityOf(0)[1];sel={kind:'v',id:ac};confirmMove();
ok('taken metropolis lands on the chosen city',G.ck.metro.politics.v===ac&&G.ck.metro.politics.lv===5&&!nMetro(bc));
// online: the pending choice survives a state round trip
start();const r=G.players[0];G.verts[setOf(0)[0]].city=true;r.imp.trade=3;r.res.cloth=10;buyImprove('trade');loadState(snap());
ok('pending choice survives sending the game to other phones',G.askq[0]&&G.askq[0].k==='metro'&&G.ck.metro.trade.v===-1);
}catch(e){out.push('ERR '+e.message+' '+(e.stack||'').split('\n')[1]);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
