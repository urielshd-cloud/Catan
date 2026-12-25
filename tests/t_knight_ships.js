// Seafarers + Cities & Knights: an opponent's knight stops ships like roads, and a ship touching it cannot move (v3.2).
// Run: node tests/run.js dev/index.html tests/t_knight_ships.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
T.start(4,{ck:true,sf:'new'});closeModal();
let g=0;while(G.phase==='setup'&&g++<400){const t=targets();const k=G.stage==='settle'?'v':(t.e&&t.e.size?'e':'v');const s=[...(t[k]||[])];if(!s.length)break;sel={kind:k,id:s[0]};confirmMove();}closeModal();
G.phase='main';G.turn=0;G.nsh=[];G.shm=false;const pi=0,p=G.players[0];p.ships=p.ships||[];
const tgt=(mode)=>{const t={v:new Set(),e:new Set(),h:new Set()};sfTargets(t,mode,pi,p);return t.e;};
// find a ship spot from player 0's settlement whose far end is an empty junction with more sea edges past it
let found=null;
for(const ei of tgt('ship')){const e=G.edges[ei];const far=[e.a,e.b].find(x=>G.verts[x].owner<0);if(far==null)continue;
  const next=G.edges.map((f,j)=>j).filter(j=>j!==ei&&G.edges[j].owner<0&&shipEdge(G.edges[j])&&(G.edges[j].a===far||G.edges[j].b===far)&&![G.edges[j].a,G.edges[j].b].some(x=>x!==far&&(G.verts[x].owner===pi||ownShipAt(x,pi))));
  if(next.length&&!kAt(far)){found={ei,far,next};break;}}
ok('test spot found',!!found);
const {ei,far,next}=found;G.edges[ei].owner=pi;G.edges[ei].ship=true;p.ships.push(ei);
ok('without a knight the ship line goes on past the junction',next.some(j=>tgt('ship').has(j)));
ok('without a knight the end ship can be moved',tgt('shipfrom').has(ei));
G.ck.kn.push({o:1,v:far,l:1,a:false});
ok("an opponent's knight on the junction stops the ship line",next.every(j=>!tgt('ship').has(j)));
ok("a ship touching an opponent's knight cannot be moved",!tgt('shipfrom').has(ei));
G.ck.kn[G.ck.kn.length-1].o=pi;
ok('own knight does not stop own ships',next.some(j=>tgt('ship').has(j)));
G.ck.kn.pop();
}catch(e){out.push('ERR '+e.message);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
