// Smithing (נפחות): promotes up to 2 of your knights for free, one level each.
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
pushState=async()=>{};
const setup=(n,grain)=>{T.start(3,{ck:true});G.phase='main';G.turn=0;closeModal();T.give(0,{pasture:9,mountains:9});
  for(let j=0;j<n;j++){G.mode='recruit';const tv=[...targets().v];sel={kind:'v',id:tv[0]};confirmMove();}
  T.clr(0);if(grain)T.give(0,{fields:grain});const p=G.players[0];p.prog=['smithing'];return p;};
const tap=v=>{const c=document.querySelector(`[data-k="v"][data-id="${v}"]`)||document.querySelector(`[data-id="${v}"][data-k="kn"],[data-id="${v}"][data-k="kact"]`);if(c)c.dispatchEvent(new MouseEvent('click',{bubbles:true}));return c&&c.getAttribute('data-k');};

// A. two basic knights, with grain in hand (the game-night case): both get promoted, no grain spent
let p=setup(2,2);playProg('smithing');
let ks=G.ck.kn.filter(k=>k.o===0);
ok('card asks to pick knights',G.mode==='smith'&&p.smith===2&&p.prog.length===0&&$('#selhint').textContent.includes('נפחות'));
ok('both knights are targets',[...targets().v].length===2);
for(const k of ks){const h=tap(k.v);if(h==='v')$('#selOk').click();}
ok('both knights promoted for free',ks.every(k=>k.l===2)&&p.smith===0&&G.mode===null,ks.map(k=>k.l).join(','));
ok('no grain or resources spent',p.res.fields===2&&p.res.pasture===0&&p.res.mountains===0);
ok('knights stay inactive',ks.every(k=>!k.a));

// B. synced: state after promotion survives a save and reload
const s=snap();loadState(s);ok('promotion survives sync',G.ck.kn.filter(k=>k.o===0).every(k=>k.l===2));

// C. with smith left, tapping an inactive knight opens the menu (not quick-activate), and the menu says free
p=setup(1,2);p.smith=2;render();
let k=G.ck.kn.find(k=>k.o===0);const h=tap(k.v);
ok('tap opens knight menu when promotion possible',h==='kn'&&!$('#sheet').hidden&&$('#sheet').textContent.includes('חינם'),h);
document.querySelector('[data-kn="pro"]').click();ok('menu promotes for free',k.l===2&&p.smith===1&&p.res.fields===2);
$('#sheet').hidden=true;

// D. no knight can move up: card stays in hand with a clear reason
p=setup(1,0);k=G.ck.kn.find(k=>k.o===0);k.l=2;p.imp.politics=2;playProg('smithing');
ok('strong knight w/o fortress: card kept',p.prog.length===1&&!(p.smith>0)&&G.mode===null);
ok('reason shown',($('#noteEl').textContent||'').includes('פוליטיקה ברמה 3'),$('#noteEl').textContent);
p.imp.politics=3;playProg('smithing');ok('with fortress it works',G.mode==='smith'&&p.prog.length===0);
tap(k.v);$('#selOk').click();ok('promoted to mighty',k.l===3);

// E. no knights at all: card kept
p=setup(0,0);playProg('smithing');ok('no knights: card kept',p.prog.length===1&&G.mode===null);

// F. one knight: promote once, mode ends, same knight can't be promoted twice
p=setup(1,0);playProg('smithing');k=G.ck.kn.find(k=>k.o===0);tap(k.v);$('#selOk').click();
ok('single knight promoted once and mode ends',k.l===2&&G.mode===null&&p.smith===1);
// G. limit of 2 per level
p=setup(2,0);let kk=G.ck.kn.filter(k=>k.o===0);kk[0].l=2;p.imp.politics=3;
const fv=G.verts.findIndex((v,i)=>v.owner<0&&!kAt(i));G.ck.kn.push({v:fv,o:0,l:2,a:false,n:false,p:false});playProg('smithing');
const tg=[...targets().v];ok('level limit respected (no 3rd strong knight)',tg.length===2&&!tg.includes(kk[1].v),'targets '+tg.length);
// H. paid promotion still works and quick-activate still works when nothing to promote
p=setup(1,1);k=G.ck.kn.find(k=>k.o===0);T.give(0,{pasture:1,mountains:1});render();tap(k.v);document.querySelector('[data-kn="pro"]').click();
ok('paid promote',k.l===2&&p.res.pasture===0&&p.res.mountains===0);
k.p=true;render();const tk=tap(k.v);ok('activate: one tap only opens the bubble',tk==='kact'&&!k.a&&p.res.fields===1&&sel&&sel.kact,tk);
const fb=document.querySelector('#svg [data-fl="0"]');ok('activate bubble is on the board',!!fb);
if(fb)fb.dispatchEvent(new MouseEvent('click',{bubbles:true}));ok('quick activate when promotion not possible (second tap on the bubble)',k.a&&p.res.fields===0&&!sel);
}catch(e){pass=false;out.push('ERR '+e.stack);}
return out.join('\n')+'\nPASS='+pass;})()
