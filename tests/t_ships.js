// Ships lie on their edge like roads (v1.4). Run: node tests/run.js index.html tests/t_ships.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
T.start(3,{sf:'new'});G.phase='main';G.turn=0;closeModal();
const norm=d=>{d=((d%360)+360)%360;return d>180?d-360:d;};
const edgeAng=e=>{const a=G.verts[e.a],b=G.verts[e.b];let d=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;if(d>90)d-=180;if(d<=-90)d+=180;return d;};
const portE=new Set(G.ports.map(p=>p.edge));
const groups={};
G.edges.forEach((e,i)=>{if(!shipEdge(e))return;const k=Math.round(edgeAng(e))+'|'+(portE.has(i)?'port':e.hx.every(h=>h.t==='sea')?'sea':'coast');(groups[k]=groups[k]||[]).push(i);});
const picks=Object.values(groups).map(g=>g[0]);
ok('all edge directions and kinds covered',Object.keys(groups).length>=8,Object.keys(groups).join(','));
picks.forEach((i,n)=>{const e=G.edges[i];e.owner=n%3;e.ship=true;G.players[n%3].ships.push(i);});
const all=G.edges.map((e,i)=>i).filter(i=>G.edges[i].ship&&G.edges[i].owner>=0);
render();
const hulls=[...document.querySelectorAll('#svg path.hull')];
ok('one ship drawn per ship edge',hulls.length===all.length&&all.length>picks.length-1,hulls.length+'/'+all.length);
let centred=true,aligned=true,upright=true,seaSide=true,portSide=true;
hulls.forEach(h=>{const q=h.closest('g[transform^="rotate"]'),g=q.parentNode.closest('g[transform^="translate"]');
  const m=/translate\(([-\d.e]+),([-\d.e]+)\)/.exec(g.getAttribute('transform')),r=+/rotate\(([-\d.e]+)\)/.exec(q.getAttribute('transform'))[1];
  const x=+m[1],y=+m[2];
  const i=all.find(i=>{const e=G.edges[i],a=G.verts[e.a],b=G.verts[e.b];return Math.abs((a.x+b.x)/2-x)<.01&&Math.abs((a.y+b.y)/2-y)<.01;});
  if(i===undefined){centred=false;return;}
  const e=G.edges[i],ea=edgeAng(e),d=norm(r-ea);
  if(!(Math.abs(d)<.01||Math.abs(Math.abs(d)-180)<.01))aligned=false;
  const rad=r*Math.PI/180,nx=Math.sin(rad),ny=-Math.cos(rad); // the side the sail points to
  const sea=e.hx.find(h=>h.t==='sea'),land=e.hx.find(h=>h.t!=='sea');
  if(Math.abs(ea)<60&&ny>0)upright=false;
  if(sea&&land){const toSea=(sea.cx-x)*nx+(sea.cy-y)*ny>0;
    if(portE.has(i)&&Math.abs(ea)>60&&toSea)portSide=false;
    if(!portE.has(i)&&Math.abs(ea)>60&&!toSea)seaSide=false;}
});
ok('ship centred on its edge',centred);
ok('ship turned to the edge angle',aligned);
ok('slanted ships stay upright',upright);
ok('upright-edge ships face the open sea',seaSide);
ok('upright harbor-edge ships face away from the harbor',portSide);
}catch(e){out.push('ERR '+e.message);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
