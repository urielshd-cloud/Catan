// v3.0 living board: drawn models, short effects for what changed, nothing blocks the game. Run: node tests/run.js dev/index.html tests/t_fx3.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
const $$=q=>[...document.querySelectorAll(q)];
{const mm=window.matchMedia;window.matchMedia=q=>({matches:/reduced-motion/.test(q),media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
 PREF.anim=true;applyPrefs();ok('a device asking for less motion still gets the animations (only the game setting turns them off)',fx3On()&&!document.body.classList.contains('noanim'));
 window.__ua=Object.getOwnPropertyDescriptor(Navigator.prototype,'hardwareConcurrency');try{Object.defineProperty(navigator,'hardwareConcurrency',{configurable:true,get:()=>2});Object.defineProperty(navigator,'deviceMemory',{configurable:true,get:()=>1});}catch(e){}
 applyPrefs();ok('a weak device keeps the animations on (only small extras fade)',fx3On()&&!document.body.classList.contains('noanim')&&document.body.classList.contains('fxlite'));
 try{delete navigator.hardwareConcurrency;delete navigator.deviceMemory;}catch(e){}window.matchMedia=mm;}
PREF.anim=true;applyPrefs();
T.start(4,{});G.phase='main';G.turn=0;render();
const bg=document.getElementById('svgbg'),mv=document.getElementById('fxbg');
ok('moving layer holds the tile scenes (trees, sheep, wheat)',mv.querySelectorAll('.fi>.an.sway').length>0&&mv.querySelectorAll('.fi>.an.graze').length>0&&mv.querySelectorAll('.fi>.an.wheat').length>0);
ok('tiles drawn once in the still layer, with nothing moving in it',bg.querySelectorAll('.an').length===0&&bg.querySelectorAll('polygon,path').length>50);
ok('sea and foam move',!!document.querySelector('#fxsea .fi>.an.surf')&&$$('.seafx').length===2);
ok('no heavy shadow filters on the board',!document.querySelector('#svg [filter],#svgbg [filter]'));
const first=bg.firstChild;render();render();
ok('background not rebuilt on an ordinary redraw',bg.firstChild===first);
ok('number discs are drawn',$$('#svg circle').length>18);
ok('robber is a bandit with a sword',$$('#fxfg .fi>.an.breathe').length>=1);
FX3.ev=[];T.start(4,{raw:true});render();ok('a new board plays no effects',FX3.ev.length===0);
T.start(4,{});G.phase='main';G.turn=0;render();FX3.ev=[];
// build a settlement: it drops in with dust
const vi=G.verts.findIndex((v,i)=>v.owner<0);G.verts[vi].owner=0;render();
ok('new settlement drops in',$$('#svg .fx.dropIn').length===1&&$$('#svg .fx.dust').length>=3);
render();ok('a redraw continues the same effect, not a new one',$$('#svg .fx.dropIn').length===1&&FX3.ev.filter(e=>e.k==='v').length===1);
// road stretches
const ei=G.edges.findIndex(e=>e.owner<0&&!e.ship);G.edges[ei].owner=1;render();
ok('new road stretches along its edge',$$('#svg .fx.rdIn').length>=2);
{const near=G.edges.map((e,i)=>i).find(i=>G.edges[i].owner<0&&!G.edges[i].ship&&(G.verts[G.edges[i].b].owner===0)&&G.verts[G.edges[i].a].owner<0&&!G.edges.some((f,j)=>j!==i&&f.owner===0&&(f.a===G.edges[i].a||f.b===G.edges[i].a)));
 if(near!==undefined){FX3.ev=[];G.edges[near].owner=0;render();const ln=$$('#svg line.fx.rdIn')[0],e=G.edges[near],B=G.verts[e.b];
  ok('new road grows out of the settlement',ln&&Math.hypot(+ln.getAttribute('x1')-B.x,+ln.getAttribute('y1')-B.y)<Math.hypot(+ln.getAttribute('x2')-B.x,+ln.getAttribute('y2')-B.y));}
 else ok('new road grows out of the settlement (no test spot)',false);}
// robber moves: lands and swings
const old=G.robber;G.robber=(old+3)%G.hexes.length;render();
ok('robber lands and swings the sword',$$('#fxfg .fx.robIn').length===1&&$$('#fxfg .fx.swing').length===1&&$$('#fxfg .fx.slash').length===1);
// dice: hexes with the number light up
G.robber=old;const h0=G.hexes.findIndex(h=>h.n&&h.n!==7&&G.hexes.indexOf(h)!==G.robber);const n=G.hexes[h0].n;
G.turnNo++;G.dice=[Math.min(6,n-1),n-Math.min(6,n-1)];render();
ok('rolled hexes light up',$$('#svg .fx.hitGlow').length>=1&&$$('#svg .fx.ring').length>=1);
ok('dice land',$$('#dice .die.land').length===2);
// city lost to barbarians crumbles back to a settlement
const cv=G.verts.findIndex(v=>v.owner===0);G.verts[cv].city=true;render();FX3.ev=[];G.verts[cv].city=false;render();
ok('lost city crumbles while the settlement rises',$$('#svg .fx.crumble').length===1&&$$('#svg .fx.rise').length===1);
// animations off: no effects are started
PREF.anim=false;applyPrefs();FX3.ev=[];const vj=G.verts.findIndex(v=>v.owner<0);G.verts[vj].owner=2;render();
ok('animations off: no new effects',FX3.ev.length===0&&$$('#svg .fx').length===0);
PREF.anim=true;applyPrefs();
// pan and pinch move the layers with a transform only; the view is set when the fingers lift (no flicker)
T.start(4,{});G.phase='main';render();
const bwEl=$('#bw');bwEl.getBoundingClientRect=()=>({left:0,top:0,width:400,height:400,right:400,bottom:400});Object.defineProperty(bwEl,'clientWidth',{configurable:true,get:()=>400});Object.defineProperty(bwEl,'clientHeight',{configurable:true,get:()=>400});
applyView();const svgE=$('#svg'),vb0=svgE.getAttribute('viewBox');
const pe=(t,id,x,y)=>{const e=new Event(t,{bubbles:true});e.pointerId=id;e.clientX=x;e.clientY=y;svgE.dispatchEvent(e);};
const B3=$('#board3'),w0=B3.style.width;
pe('pointerdown',1,100,200);pe('pointerdown',2,300,200);pe('pointermove',2,330,200);pe('pointermove',2,360,200);
ok('pinch: the whole board moves as one picture, nothing is laid out again',B3.style.transform.includes('scale')&&B3.style.width===w0&&svgE.getAttribute('viewBox')===vb0&&vb0===`${BCX-BW/2} ${BCY-BH/2} ${BW} ${BH}`&&$('#svgbg').getAttribute('viewBox')===vb0,B3.style.transform+' | '+w0+' / '+B3.style.width);
pe('pointerup',2,360,200);pe('pointerup',1,100,200);
ok('fingers lift: board laid out once at the new zoom (at most twice the screen)',V.k>1&&Math.abs(parseFloat(B3.style.width)-400*Math.min(V.k,2))<.01&&svgE.getAttribute('viewBox')===vb0,V.k+' '+B3.style.width+' '+B3.style.transform);
V.k=1;V.x=0;V.y=0;applyView();pe('pointerdown',1,100,200);pe('pointermove',1,160,240);pe('pointermove',1,200,260);
ok('drag at normal zoom never relays out the board',B3.style.width==='400px');pe('pointerup',1,200,260);
V.k=4;applyView();ok('deep zoom keeps the layer at twice the screen and enlarges it',B3.style.width==='800px'&&/scale\(2(\.0+)?\)/.test(B3.style.transform),B3.style.width+' '+B3.style.transform);
V.k=1;V.x=0;V.y=0;applyView();
// development cards each have their own picture
G.players[0].dev=[{t:'knight',no:0},{t:'mono',no:0},{t:'vp',no:0}];render();
ok('dev cards have their own pictures',['knight','mono','vp'].every(t=>{const c=document.querySelector(`#hand [data-dev="${t}"]`);return c&&c.innerHTML.includes(ART[DVART[t]].slice(0,40));}));
// Cities & Knights: knights by level, walls, metropolis, merchant, the attack scene
T.start(4,{ck:true});G.phase='main';G.turn=0;render();
const vs=G.verts.map((v,i)=>i).filter(i=>G.verts[i].owner<0&&G.verts[i].hex.length===3).slice(0,3);
vs.forEach((v,j)=>G.ck.kn.push({o:0,v,l:j+1,a:j!==1}));render();
ok('a level-3 knight rides a horse',$$('#svg ellipse').some(e=>e.getAttribute('rx')==='9.5'));
ok('active knights glow, the inactive one does not',$$('#fxfg .an.glow').length===2);
FX3.ev=[];G.ck.kn[G.ck.kn.length-3].l=2;render();
ok('promotion flashes',$$('#svg .fx.flash').length===1&&$$('#svg .fx.lvUp').length===1,$$('#svg .fx.flash').length+'/'+$$('#svg .fx.lvUp').length+' '+JSON.stringify(FX3.ev.map(e=>e.k)));
const city=G.verts.findIndex(v=>v.owner===0);G.verts[city].city=true;G.ck.walls.push(city);G.ck.metro.trade={o:0,v:city,lv:4};G.ck.merch={h:G.hexes.findIndex(h=>h.t==='pasture'),o:0};render();
ok('wall, metropolis tower and merchant cart drawn',$$('#fxfg .an.flag').length>=2&&$$('#svg .an').length===0);
G.ck.barb=7;barbAttack();render();
ok('barbarian attack recorded for every device',G.ck.batk&&G.ck.batk.n===1&&typeof G.ck.batk.win==='boolean'&&Array.isArray(G.ck.batk.lost));
ok('attack scene shown over the board, taps pass through',!!document.querySelector('.bat3')&&getComputedStyle(document.querySelector('.bat3')).pointerEvents==='none');
ok('the game goes on under the scene',G.ck.barb===0&&!M);
// Traders & Barbarians: loss die and hit knights shown to everyone
T.start(4,{ba:true});G.phase='main';G.turn=0;render();
const hi=G.ba.coast[0];G.ba.b[hi]=1;const es=G.edges.map((e,i)=>i).filter(i=>G.edges[i].hx.some(h=>h.ix===hi));
G.ba.kn=G.ba.kn||[];es.slice(0,6).forEach((e,j)=>G.ba.kn.push({id:900+j,o:j%2,e}));render();
window.baDie=()=>1;baExpel();window.baDie=null;render();
const xr=G.ba.xv&&G.ba.xv.r&&G.ba.xv.r[0];
ok('expel records the loss die and the hit knights',xr&&xr.die===1&&xr.ori==='p'&&Array.isArray(xr.hit)&&xr.hit.every(x=>x.w&&x.e>=0));
ok('loss die rolls on the board',$$('#svg .fx.bdRoll').length===1);
ok('hit knights shown before they leave',$$('#svg .fx.kHit').length===xr.hit.length);
baBanner();const ban=$$('.babanner').pop();
ok('banner shows the die colour and who was hit',ban&&ban.querySelector('.bdie')&&ban.innerHTML.includes('סגול'),ban&&ban.textContent.slice(0,120));
}catch(e){out.push('ERR '+e.stack);pass=false;}
return out.join('\n')+'\nPASS='+pass;})()
