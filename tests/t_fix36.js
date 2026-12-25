// 3.6 test-build fixes (Uriel, Dec 25): board beside the side buttons, ✓ stays for a single choice, knight on the recruit button,
// and a clear line when knights next to barbarians do not fight. Run: node tests/run.js dev/index.html tests/t_fix36.js
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x!==undefined?' ('+x+')':''));if(!c)pass=false;};
try{
const OPT={ba:true,ck:true,sf:'world',win:15};
/* ---- 1. the board keeps clear of the side buttons ---- */
T.start(4,{ck:true,win:13});G.phase='main';closeModal();render();
const bw=$('#bw'),fl=bw.querySelector('.floaters'),rect=(l,t,w,h)=>()=>({left:l,top:t,width:w,height:h,right:l+w,bottom:t+h,x:l,y:t});
const keepB=bw.getBoundingClientRect,keepF=fl.getBoundingClientRect;
Object.defineProperty(bw,'clientWidth',{configurable:true,get:()=>390});Object.defineProperty(bw,'clientHeight',{configurable:true,get:()=>560});
bw.getBoundingClientRect=rect(0,200,390,560);fl.getBoundingClientRect=rect(4,500,44,250);   // a phone: buttons down the left side
const hud=$('#barb');if(hud)hud.getBoundingClientRect=rect(2,204,40,180);
const sb=$('#selbar'),keepS=sb.getBoundingClientRect;sb.getBoundingClientRect=rect(0,700,390,60);   // the action bar at the bottom
applyView();
const C=$('#bclip'),B=$('#board3'),px=x=>parseFloat(C.style[x])||0,w=parseFloat(B.style.width),h=parseFloat(B.style.height);
ok('1 the board box starts right of the buttons and the barbarian track',px('left')>=51.5,px('left'));
ok('1 the board box ends above the action bar',px('bottom')>=60,px('bottom'));
ok('1 the board is fitted in that box',Math.abs(w-(390-px('left')-px('right')))<1&&Math.abs(h-(560-px('top')-px('bottom')))<1,w+'x'+h);
ok('1 the box clips the board, so zooming in never shows tiles under a button',getComputedStyle(C).overflow==='hidden'&&B.parentNode===C);
V.k=2.2;applyView();ok('1 zoomed in: the same box',px('left')>=51.5&&px('bottom')>=60);V.k=1;V.x=0;V.y=0;applyView();
fl.getBoundingClientRect=rect(342,500,44,250);if(hud)hud.getBoundingClientRect=rect(0,0,0,0);applyView();     // buttons on the right side
ok('1 buttons on the other side: the space is kept on that side',px('left')<1&&px('right')>=51.5,px('left')+' '+px('right'));
fl.getBoundingClientRect=rect(0,0,0,0);applyView();
ok('1 no side buttons: the whole width again',px('left')<1&&px('right')<1);
T.start(4,OPT);G.phase='main';closeModal();fl.getBoundingClientRect=rect(4,500,44,250);render();applyView();
ok('1 also in the combined mode (map starts zoomed on the land)',px('left')>=51.5);
sb.getBoundingClientRect=keepS;
bw.getBoundingClientRect=keepB;fl.getBoundingClientRect=keepF;delete bw.clientWidth;delete bw.clientHeight;
/* ---- build sheet: all choices show (C&K + Seafarers has 7) ---- */
T.start(1,OPT);G.phase='main';closeModal();T.give(0,{forest:9,hills:9,pasture:9,fields:9,mountains:9});render();toggleBuild();
ok('2 the build sheet puts the 7 choices 4 to a row, recruit included',$('#sheet .buildrow').classList.contains('many')&&$('#sheet').querySelectorAll('[data-b]').length===7&&!!$('#sheet [data-b="recruit"]'));
$('#sheet [data-b="recruit"]').click();ok('2 recruit from the sheet starts picking a castle path',G.mode==='recruit');G.mode=null;
T.start(4,{ck:true,win:13});G.phase='main';closeModal();render();toggleBuild();ok('2 five choices stay 3 to a row',!$('#sheet .buildrow').classList.contains('many'));$('#sheet').hidden=true;
ok('test build number on the tag',typeof window.DEV_BUILD==='string'&&/^\d+\.\d+(\.\d+)?$/.test(window.DEV_BUILD));
/* ---- 2. a single choice keeps ✓, and the recruit button shows a knight ---- */
T.start(1,OPT);G.phase='main';closeModal();T.give(0,{pasture:5,mountains:5,fields:5});render();
startBuild('recruit');render();
const e0=[...targets().e][0];
[...document.querySelectorAll('#svg [data-k="e"]')].find(x=>+x.dataset.id===e0).dispatchEvent(new window.MouseEvent('click',{bubbles:true}));
ok('2 one choice on the spot: ✓ stays on screen',sel&&sel.opts&&sel.opts.length===1&&!$('#selOk').hidden&&!$('#selOk').disabled);
const flo=document.querySelector('#svg g[data-fl]');
ok('2 the floating button shows a knight, not an arrow',!!flo&&!flo.innerHTML.includes('M-5 5 L5 -5')&&flo.querySelectorAll('*').length>8);
$('#selOk').click();
ok('2 ✓ recruits the knight on that path',G.ck.kn.length===1&&G.ck.kn[0].e===e0&&G.mode==null&&!sel);
// two choices on one spot: ✓ hides, the floating buttons choose
T.start(4,{ck:true,win:13});G.phase='main';closeModal();T.give(0,{forest:5,hills:5,pasture:5,fields:5,mountains:5});render();
const v2=[...autoTargets().v.keys()].find(v=>{const o=spotOpts('v',v);return o&&o.length>1;});
if(v2!=null){sel={kind:'v',id:v2,opts:spotOpts('v',v2)};render();ok('2 two choices: ✓ hides and the floating buttons choose',$('#selOk').hidden);}
else ok('2 two-choice spot (none on this board)',true);
sel=null;
/* ---- 3. knights next to barbarians ---- */
T.start(1,OPT);G.phase='main';closeModal();G.ba.b=G.hexes.map(()=>0);G.ck.kn=[];
const hi=G.ba.coast[0],es=G.edges.map((e,i)=>i).filter(i=>G.edges[i].hx.some(h=>h.ix===hi)&&!G._ce.has(i));
G.ba.b[hi]=1;G.ck.kn=[{id:1,v:-1,e:es[0],o:0,l:1,a:false,n:false,p:false},{id:2,v:-1,e:es[1],o:0,l:1,a:false,n:false,p:false}];
const L0=G.log.length;note='';baExpel();
ok('3 two knights that are not active do not fight (C12)',G.ba.b[hi]===1);
ok('3 the log says why',G.log.slice(L0).some(t=>t.includes('לא פעילים')&&t.includes('משושה '+G.hexes[hi].n)),G.log.slice(L0).join(' / '));
ok('3 the player gets a note: only active knights fight',note.includes('רק אביר פעיל נלחם'));
G.ck.kn.forEach(k=>{k.a=true;});window.baDie=()=>{const o=baEdgeOri(es[0]),o2=baEdgeOri(es[1]);return ['p','g','b'].map(x=>({p:1,g:2,b:3})[x]).find(d=>baDieOri(d)!==o&&baDieOri(d)!==o2)||1;};
baExpel();
ok('3 the same two knights, active: strength 2 beats 1 barbarian',G.ba.b[hi]===0&&G.players[0].pr===1);
window.baDie=null;
}catch(e){out.push('ERR '+e.stack);pass=false;}
out.push('PASS='+pass);return out.join(' | ');})()
