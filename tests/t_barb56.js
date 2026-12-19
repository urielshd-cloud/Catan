// Barbarian Attack with 5-6 players (T&B 5-6 rulebook pages 4, 8-9). Run: node tests/run.js index.html tests/t_barb56.js
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x!==undefined?' ('+x+')':''));if(!c)pass=false;};
try{
const Q=a=>{const q=a.slice();return ()=>q.length?q.shift():7;};
const coastN=n=>G.ba.coast.filter(i=>G.hexes[i].n===n);
const cnt=(arr)=>arr.reduce((o,t)=>(o[t]=(o[t]||0)+1,o),{});
const fresh=n=>{window.baRoll=null;window.baDie=null;T.start(n,{ba:true,win:12});G.phase='main';G.turn=0;G.root=0;G.sub=false;closeModal();};
[5,6].forEach(n=>{
fresh(n);
const rows=[['c12','c9','c3'],['c4','i5','i10','c8'],['c5','i11','i6','i3','D'],['K','i8','i10','i4','i6','K'],['D','i3','i8','i11','c9'],['c6','i4','i9','c10'],['c2','c5','c11']];
let lay=true;const rs=[...new Set(G.hexes.map(h=>h.r))].sort((a,b)=>a-b);
rows.forEach((cs,ri)=>{const hs=G.hexes.filter(h=>h.r===rs[ri]).sort((a,b)=>a.cx-b.cx);if(hs.length!==cs.length)lay=false;cs.forEach((c,k)=>{const h=hs[k];if(!h){lay=false;return;}if(c==='D'?h.t!=='desert':c==='K'?h.t!=='castle':h.n!==+c.slice(1)||(c[0]==='c')!==G.ba.coast.includes(h.ix))lay=false;});});
ok(n+'p R2.12 fixed 5-6 layout, 2 castles, 2 deserts',lay&&G.hexes.length===30);
const ct=cnt(G.ba.coast.map(i=>G.hexes[i].t)),it=cnt(G.hexes.filter(h=>h.n&&!G.ba.coast.includes(h.ix)).map(h=>h.t));
ok(n+'p R2.13 coast 3 hills 3 forest 2 pasture 2 fields 2 mountains',ct.hills===3&&ct.forest===3&&ct.pasture===2&&ct.fields===2&&ct.mountains===2,JSON.stringify(ct));
ok(n+'p R2.13 inner 2 hills 2 forest 3 pasture 4 fields 3 mountains',it.hills===2&&it.forest===2&&it.pasture===3&&it.fields===4&&it.mountains===3,JSON.stringify(it));
ok(n+'p R2.11 one 2 and one 12',G.hexes.filter(h=>h.n===2).length===1&&G.hexes.filter(h=>h.n===12).length===1);
ok(n+'p R1.2 48 barbarians (2 on the board)',G.ba.sup===46&&G.ba.b.reduce((a,b)=>a+b,0)===2);
ok(n+'p 12 castle edges',G._ce.size===12);
ok(n+'p R7.6 order starts at the 5 next to the castle',G.hexes[G.ba.coast[0]].n===5&&G.hexes[G.ba.coast[0]].v.some(v=>G.verts[v].hex.some(h=>h.t==='castle'))&&G.ba.coast.length===12);
ok(n+'p R1.3 six knights for every colour',G.players.every((p,i)=>baKLeft(i)===6));
});
fresh(6);G.ba.b=G.hexes.map(()=>0);G.ba.sup=48;window.baRoll=Q([5,9,3]);baAttack();
ok('R5.3b a 5 and a 9 land on both hexes: 5 barbarians',coastN(5).every(i=>G.ba.b[i]===1)&&coastN(9).every(i=>G.ba.b[i]===1)&&G.ba.b.reduce((a,b)=>a+b,0)===5);
// paired turn: player 1 and player 2 each move knights and expel
fresh(5);G.ba.b=G.hexes.map(()=>0);G.ba.kn=[];
const ce=[...G._ce];G.ba.kn=[{id:1,e:ce[0],o:0},{id:2,e:ce[3],o:3}];
endTurn();
ok('R9.1 player 1 ends with the knight phase',G.phase==='bend'&&G.turn===0);
baPickKnight(1);let t=[...targets().e];sel={kind:'e',id:t[0]};confirmMove();baFinishEnd();
ok('R9.1 then player 2 (third to the left) gets an action phase',G.phase==='main'&&G.turn===3&&G.sub);
openTradePanel();ok('R4.6 player 2 trades with the bank only',TR.mode==='bank'&&document.querySelector('[data-tm="players"]').disabled);
G.players[3].gc=4;T.clr(3);trGive('gc');trWantAdd('forest');trSend();
ok('R4.6 player 2 may buy with coins',G.players[3].gc===2&&G.players[3].res.forest===1);
closeTradePanel();endTurn();
ok('R9.1 player 2 also has the knight phase (castle knight must move)',G.phase==='bend'&&G.turn===3&&baMustMove(3).length===1);
baPickKnight(2);t=[...targets().e];sel={kind:'e',id:t[0]};confirmMove();baFinishEnd();
ok('R9.1 next round starts with the next player 1',G.phase==='roll'&&G.turn===1&&!G.sub);
// player 2 can win during their part
fresh(5);G.turn=3;G.sub=true;G.root=0;G.players[3].pr=0;G.verts.forEach(v=>{v.owner=-1;v.city=false;});G.players.forEach(p=>{p.settle=[];});
G.verts.filter(v=>v.hex.length===3).slice(0,6).forEach(v=>{const i=G.verts.indexOf(v);v.owner=3;v.city=true;G.players[3].settle.push(i);});
render();ok('R9.2 player 2 wins on reaching the target',G.phase==='over'&&G.winner===3);
// render of a 6-player board with everything on it
fresh(6);G.ba.b[G.ba.coast[3]]=3;G.ba.kn=[{id:1,e:[...G._ce][0],o:5}];render();
ok('6 players render with no error',document.querySelectorAll('#svg circle').length>10);
}catch(e){out.push('ERR '+e.stack);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
