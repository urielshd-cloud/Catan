// Real-browser tap test: no screen part may vanish or be rebuilt when you tap.
// Runs the game in headless Chromium at phone widths with touch, in every game mode, taps the side buttons,
// the action buttons, the build and trade windows, the settings, the board and the test-settings panel,
// and fails if any of these happens during a tap:
//   - a button or panel of the screen is removed or swapped for a new copy (watched with a MutationObserver),
//   - a button that was on screen before the tap is not visible in some animation frame (checked every frame),
//   - a redraw with nothing changed touches the side buttons, action buttons, bank strip, player panels or hand,
//   - the zoomed combined map needs more graphics layers than a phone can hold (a frame of missing buttons on phones).
// Usage:  node tests/ui_taps.js [dev/index.html] [--quick]   (--quick: every update; full run: big releases)
// Exit code 0 = pass. On failure, screenshots go to tests/out/.
'use strict';
const path=require('path'),fs=require('fs');
const puppeteer=require('puppeteer');
const args=process.argv.slice(2);
const FILE=path.resolve(args.find(a=>!a.startsWith('--'))||path.join(__dirname,'..','dev','index.html'));
const QUICK=args.includes('--quick');
const TJS=fs.readFileSync(path.join(__dirname,'run.js'),'utf8').match(/w\.eval\(`([\s\S]*?)`\);;/)[1];
const OUT=path.join(__dirname,'out');
const MODES={
  base:{n:4,o:{}},
  ck:{n:4,o:{ck:true}},
  seafarers:{n:4,o:{sf:'new'}},
  ckworld:{n:4,o:{ck:true,sf:'world'}},
  barbarians:{n:4,o:{ba:true,ck:true}},
  combined:{n:4,o:{ba:true,ck:true,sf:'world',win:15}},
  combined6:{n:6,o:{ba:true,ck:true,sf:'world',win:15}},
  duo:{n:2,o:{duo:true}},                                  // CATAN for Two: 2 players + 2 neutral players, token button
  duock:{n:2,o:{duo:true,ck:true}},
  duobarb:{n:2,o:{duo:true,ba:true}},
  duocombined:{n:2,o:{duo:true,ba:true,ck:true,sf:'world',win:15}},
  fog:{n:4,o:{ck:true,sf:'world',win:15,fog:true}},           // 4.2: fog over the random New World map with C&K
};
const WIDTHS=QUICK?[[393,852]]:[[360,780],[393,852],[412,915]];
const LAYER_MAX=75,AREA_MAX=10.5; // drawing layers and their area in screens, combined map zoomed in (3.6.3 had 104 and 11.3)
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const fails=[];let checks=0;
function ok(name,cond,info){checks++;if(!cond){fails.push(name+(info?' :: '+info:''));console.log('  FAIL',name,info||'');}}

async function setup(b,w,h,mode){
  const p=await b.newPage();
  await p.setRequestInterception(true);p.on('request',r=>{r.url().startsWith('file:')?r.continue():r.abort();});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:w,height:h,deviceScaleFactor:3,isMobile:true,hasTouch:true});
  await p.goto('file://'+FILE,{waitUntil:'load'});await wait(400);
  await p.evaluate(TJS);
  await p.evaluate(m=>{
    const g=document.getElementById('devGate');if(g)g.remove();
    CFG.fog=!!m.o.fog;T.start(m.n,m.o);G.phase='main';G.turn=0;closeModal();
    T.give(0,{forest:9,hills:9,pasture:9,fields:9,mountains:9});render();
    const W=['.topbar','#players','.floaters','#acts','#hand','#devBadge','#devPanel'];
    window.__W=W;window.__rm=[];
    new MutationObserver(ms=>{for(const x of ms)for(const n of x.removedNodes){
      if(n.nodeType!==1)continue;const t=x.target.nodeType===1?x.target:x.target.parentElement;if(!t)continue;
      const s=W.find(q=>t.closest(q)||t.matches(q));if(s)window.__rm.push(s+' > '+(n.id?'#'+n.id:n.tagName.toLowerCase()+(n.className&&typeof n.className==='string'?'.'+n.className.trim().split(/\s+/).join('.'):'')));
    }}).observe(document.body,{childList:true,subtree:true});
    const vis=e=>e.isConnected&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&e.getBoundingClientRect().width>0;
    window.__vis=vis;
    window.__arm=keep=>{ // remember the buttons on screen now, then check them every frame
      window.__rm=[];window.__bad=[];window.__frames=0;
      const els=[...document.querySelectorAll('.topbar button,#players>*,.floaters button,#acts button,#devBadge'+(keep?',#devPanel button':''))].filter(vis);
      const tick=()=>{if(!window.__on)return;window.__frames++;for(const e of els)if(!vis(e))window.__bad.push(e.id||e.getAttribute('aria-label')||e.dataset.act||e.dataset.dv||e.className);requestAnimationFrame(tick);};
      window.__on=true;requestAnimationFrame(tick);return els.length;
    };
  },MODES[mode]);
  await wait(500);
  return {p,errs};
}
async function tapSel(p,sel){
  const r=await p.evaluate(s=>{const e=document.querySelector(s);if(!e||!window.__vis(e))return null;e.scrollIntoView({block:'nearest'});const q=e.getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2];},sel);
  if(!r)return false;await p.touchscreen.tap(r[0],r[1]);return true;
}
async function step(p,tag,label,fn,keepPanel,allow){
  const n=await p.evaluate(k=>window.__arm(k),!!keepPanel);
  const did=await fn();await wait(650);
  const res=await p.evaluate(()=>{window.__on=false;return {rm:window.__rm.slice(0,6),bad:[...new Set(window.__bad)].slice(0,6),frames:window.__frames};});
  if(did===false)return;
  if(allow)res.rm=res.rm.filter(x=>!allow.test(x));
  ok(`${tag} ${label}: nothing on screen removed or rebuilt`,!res.rm.length,res.rm.join(', '));
  ok(`${tag} ${label}: every button stays visible in all ${res.frames} frames (${n} watched)`,!res.bad.length,res.bad.join(', '));
  if(res.rm.length||res.bad.length){fs.mkdirSync(OUT,{recursive:true});await p.screenshot({path:path.join(OUT,(tag+'_'+label).replace(/[^\w]+/g,'_')+'.png')});}
}
const closeAll=p=>p.evaluate(()=>{try{closeModal();}catch(e){}try{if(typeof closeTradePanel==='function')closeTradePanel();}catch(e){}G.mode=null;render();});

(async()=>{
  if(!fs.existsSync(FILE)){console.log('no such file',FILE);process.exit(2);}
  const b=await puppeteer.launch({args:['--no-sandbox']});
  for(const [w,h] of WIDTHS)for(const mode of Object.keys(MODES)){
    if(QUICK&&!['base','ck','combined','duo','fog'].includes(mode))continue;
    const tag=`${w}px ${mode}`;console.log(tag);
    const {p,errs}=await setup(b,w,h,mode);
    // a redraw with nothing changed must not touch the screen's buttons
    await p.evaluate(()=>window.__arm(false));
    const rd=await p.evaluate(()=>{render();render();render();return new Promise(r=>setTimeout(()=>{window.__on=false;r(window.__rm.slice(0,6));},80));}); // the observer reports after the redraw, so wait a moment
    ok(`${tag} unchanged redraw leaves every button in place`,!rd.length,rd.join(', '));
    // side buttons
    const fl=await p.evaluate(()=>[...document.querySelectorAll('.floaters button')].map((e,i)=>window.__vis(e)?`.floaters button:nth-of-type(${i+1})`:null).filter(Boolean));
    for(const s of fl){await step(p,tag,'side '+s.slice(-3),()=>tapSel(p,s));await closeAll(p);await wait(200);}
    // settings and action buttons
    await step(p,tag,'settings',()=>tapSel(p,'#gear'));await closeAll(p);
    for(const a of ['build','trade','improve','buydev']){
      if(a==='buydev')continue; // buying changes the game; the window-opening buttons are enough
      await step(p,tag,'tap '+a,()=>tapSel(p,`#acts [data-act="${a}"]`));
      await step(p,tag,'tap '+a+' again',()=>tapSel(p,`#acts [data-act="${a}"]`));
      await closeAll(p);await wait(200);
    }
    // build menu: pick road, then cancel
    if(await tapSel(p,'#acts [data-act="build"]')){await wait(400);
      await step(p,tag,'build road',()=>tapSel(p,'[data-b="road"]'));
      await step(p,tag,'cancel build',()=>tapSel(p,'#selNo'));await closeAll(p);}
    // empty board
    await step(p,tag,'tap board',async()=>{const r=await p.evaluate(()=>{const q=document.getElementById('bclip').getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2];});await p.touchscreen.tap(r[0],r[1]);});
    await closeAll(p);
    // test-settings panel (test build only)
    if(await p.$('#devBadge')){
      await step(p,tag,'open test settings',()=>tapSel(p,'#devBadge'));
      for(const [s,l] of [['#devPanel [data-dv="skipq"]','panel toggle'],['#devPanel [data-dv="skipq"]','panel toggle back'],['#devPanel [data-dv="sum"][data-s="8"]','panel next dice'],['#devPanel [data-dv="g"][data-p="1"]','panel add card'],['#devPanel [data-dv="dclr"]','panel random dice']])
        await step(p,tag,l,()=>tapSel(p,s),true);
      await p.evaluate(()=>window.__arm(true));
      const pr=await p.evaluate(()=>{render();render();return new Promise(r=>setTimeout(()=>{window.__on=false;r(window.__rm.slice(0,6));},150));});
      ok(`${tag} redraw with test settings open leaves the panel in place`,!pr.length,pr.join(', '));
      await tapSel(p,'#devPanel [data-dv="close"]');await wait(200);
    }
    ok(`${tag} no script errors`,!errs.length,errs.slice(0,3).join(' | '));
    await p.close();
  }
  // screens before the game: home, room setup, lobby and its colour picker (quick and full)
  {const tag=`${WIDTHS[0][0]}px screens`;console.log(tag);
   const p=await b.newPage();await p.setRequestInterception(true);p.on('request',r=>{r.url().startsWith('file:')?r.continue():r.abort();});
   const errs=[];p.on('pageerror',e=>errs.push(e.message));
   await p.setViewport({width:WIDTHS[0][0],height:WIDTHS[0][1],deviceScaleFactor:3,isMobile:true,hasTouch:true});
   await p.goto('file://'+FILE,{waitUntil:'load'});await wait(1100); // the "what's new" window opens 0.7 s after load: let it, then close it
   const vis=s=>p.evaluate(q=>{const e=document.querySelector(q);return !!e&&e.isConnected&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&e.getBoundingClientRect().width>0;},s);
   await p.evaluate(()=>{const g=document.getElementById('devGate');if(g)g.remove();try{closeModal();}catch(e){}window.__vis=e=>e.isConnected&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&e.getBoundingClientRect().width>0;show('home');});await wait(300);
   ok(`${tag} home screen shows`,await vis('#home h1'));
   await p.evaluate(()=>show('room'));await wait(200);ok(`${tag} room setup shows`,await vis('#createRoom'));
   // 4.0: icon tiles, tabs, stepper and sliders of the room setup, by real taps; no screen wider than the phone
   const wide=()=>p.evaluate(()=>[...document.querySelectorAll('.screen:not([hidden]) .scroll')].some(e=>e.scrollWidth>e.clientWidth+1));
   ok(`${tag} 4.0 room: tabs and tiles have their drawings`,await p.evaluate(()=>document.querySelectorAll('#room .tab svg').length===3&&document.querySelectorAll('#roomBody .tile4 .ti svg').length>=7));
   await tapSel(p,'#roomBody [data-m="ck"]');await wait(250);
   ok(`${tag} 4.0 room: tap on a mode tile selects it`,await p.evaluate(()=>S.ck&&!!document.querySelector('#roomBody [data-m="ck"].on')&&/ערים ואבירים/.test($('#roomSum').textContent)));
   await tapSel(p,'#roomBody [data-m="base"]');await wait(250);
   // 4.2: the fog tile turns on fog and the New World map by one real tap, and a second tap turns fog off
   await tapSel(p,'#roomBody [data-m="fog"]');await wait(250);
   ok(`${tag} 4.2 room: tap on the fog tile turns fog and New World on`,await p.evaluate(()=>S.fog&&S.sf==='world'&&!!document.querySelector('#roomBody [data-m="fog"].on')&&/ערפל/.test($('#roomSum').textContent)));
   await tapSel(p,'#roomBody [data-m="fog"]');await wait(250);
   ok(`${tag} 4.2 room: second tap turns fog off`,await p.evaluate(()=>!S.fog));
   await tapSel(p,'#roomBody [data-m="base"]');await wait(250);
   await tapSel(p,'#room [data-tab="set"]');await wait(250);
   ok(`${tag} 4.0 room: tab switches to rules and settings`,await p.evaluate(()=>S.tab==='set'&&!!document.querySelector('#roomBody [data-r="friendly"]')));
   const fr0=await p.evaluate(()=>!!S.friendly);await tapSel(p,'#roomBody [data-r="friendly"]');await wait(250);
   ok(`${tag} 4.0 room: tap on a rule tile toggles it`,await p.evaluate(f=>!!S.friendly!==f&&document.querySelector('#roomBody [data-r="friendly"]').classList.contains('on')!==f,fr0));
   const t0=await p.evaluate(()=>S.timer);await tapSel(p,'#roomBody [data-st="1"]');await wait(250);
   ok(`${tag} 4.0 room: + makes the turn timer longer`,await p.evaluate(t=>S.timer>t&&$('#roomBody .sv').textContent.includes(String(S.timer)),t0));
   const sr=await p.evaluate(()=>{const e=document.getElementById('win');e.scrollIntoView({block:'center'});const q=e.getBoundingClientRect();return [q.left+20+(q.width-40)*0.85,q.top+q.height/2];});
   await p.touchscreen.tap(sr[0],sr[1]);await wait(250);
   ok(`${tag} 4.0 room: a tap on the points slider moves it and the number on the thumb`,await p.evaluate(()=>S.win>=16&&$('#winv').textContent===String(S.win)&&Math.abs(+$('#win').parentNode.style.getPropertyValue('--f')-(S.win-3)/17)<.01),await p.evaluate(()=>S.win));
   ok(`${tag} 4.0 room: nothing wider than the phone`,!(await wide()));
   await p.evaluate(()=>{S.friendly=false;S.timer=0;S.win=10;S.tab='mode';});
   await p.evaluate(()=>show('home'));await wait(250);ok(`${tag} 4.0 home: nothing wider than the phone`,!(await wide()));
   // 4.1: the players table button on the home screen opens the table by a real tap
   await p.evaluate(()=>{const docs=[{names:['אוריאל','דנה'],win:0,at:1},{names:['דנה','יוסי','אוריאל'],win:1,at:2}];MP.ready=true;MP.uid='me';MP.db={collection:()=>({get:async()=>({docs:docs.map(d=>({data:()=>d}))})}),doc:()=>({}),tx:async()=>{}};BRD.list=null;BRD.at=0;$('#mpBtns').hidden=false;$('#mpWait').hidden=true;drawStats();});await wait(250);
   await tapSel(p,'#homeBoard');await wait(500);
   ok(`${tag} 4.1 home: tap on the players table opens it with every player`,await p.evaluate(()=>!!M&&M.kind==='board'&&document.querySelectorAll('.brdt tr').length===4));
   ok(`${tag} 4.1 players table fits the phone`,await p.evaluate(()=>{const t=document.querySelector('.brdt'),b=document.getElementById('mbox');return !!t&&t.getBoundingClientRect().right<=b.getBoundingClientRect().right+1&&t.getBoundingClientRect().left>=b.getBoundingClientRect().left-1;}));
   await p.evaluate(()=>{closeModal();MP.ready=false;MP.db=null;BRD.list=null;drawStats();$('#mpBtns').hidden=true;});await wait(150);
   await p.evaluate(()=>show('settings'));await wait(250);ok(`${tag} 4.0 settings: nothing wider than the phone`,!(await wide()));
   await p.evaluate(()=>{S.players=[{name:'A'},{name:'B'},{name:'C'}];S.mp=false;show('lobby');});await wait(200);
   ok(`${tag} lobby shows the players`,await vis('#lobbyBody [data-lcol="1"]'));
   ok(`${tag} 4.0 lobby: nothing wider than the phone`,!(await wide()));
   await tapSel(p,'#lobbyBody [data-lcol="1"]');await wait(300);
   ok(`${tag} tap on a colour opens the colour picker`,await vis('#colpick [data-cp="4"]'));
   await tapSel(p,'#colpick [data-cp="4"]');await wait(300);
   ok(`${tag} one tap picks the colour and closes the picker`,await p.evaluate(()=>!document.getElementById('colpick')&&S.players[1].c===4));
   await tapSel(p,'#startGame');await wait(400);
   ok(`${tag} start game opens the board`,await p.evaluate(()=>!!G&&!document.getElementById('game').hidden&&G.players[1].color===COLORS[4]));
   // 4.1: win screen shows where every player's points came from, inside the phone width
   await p.evaluate(()=>{G.phase='over';G.winner=0;showWin();});await wait(400);
   ok(`${tag} 4.1 win screen: a points card for every player`,await p.evaluate(()=>document.querySelectorAll('#mbox .vpr').length===3&&[...document.querySelectorAll('#mbox .vpr')].every(e=>e.getBoundingClientRect().width>0)));
   ok(`${tag} 4.1 win screen: points cards fit the phone`,await p.evaluate(()=>{const b=document.getElementById('mbox').getBoundingClientRect();return [...document.querySelectorAll('#mbox .vpi')].every(e=>{const r=e.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1;});}));
   await p.evaluate(()=>closeModal());
   ok(`${tag} no script errors`,!errs.length,errs.slice(0,3).join(' | '));
   if(fails.some(f=>f.startsWith(tag))){fs.mkdirSync(OUT,{recursive:true});await p.screenshot({path:path.join(OUT,'screens.png')});}
   await p.close();}
  // 3.7: harbor round (tap a coast edge, then the harbor bubble) and knight activation (tap, then the bubble)
  for(const [w,h] of WIDTHS.slice(0,QUICK?1:2)){
    const tag=`${w}px v3.7`;console.log(tag);
    const {p,errs}=await setup(b,w,h,'combined');
    await p.evaluate(()=>{T.start(4,{ba:true,ck:true,sf:'world',win:15,raw:true,pass:false});closeModal();render();});await wait(400);
    const tapEdge=async()=>{const r=await p.evaluate(()=>{const i=[...targets().e].find(i=>{const e=G.edges[i],a=G.verts[e.a],b=G.verts[e.b],m=document.getElementById('svg').getScreenCTM(),pt=new DOMPoint((a.x+b.x)/2,(a.y+b.y)/2).matrixTransform(m),q=document.getElementById('bclip').getBoundingClientRect();return pt.x>q.left+40&&pt.x<q.right-40&&pt.y>q.top+90&&pt.y<q.bottom-30;});if(i==null)return null;const e=G.edges[i],a=G.verts[e.a],b=G.verts[e.b],pt=new DOMPoint((a.x+b.x)/2,(a.y+b.y)/2).matrixTransform(document.getElementById('svg').getScreenCTM());return [pt.x,pt.y];});if(!r)return false;await p.touchscreen.tap(r[0],r[1]);return true;};
    const n0=await p.evaluate(()=>G.ports.length);
    await step(p,tag,'harbor: tap a coast edge',tapEdge);
    const hasB=await p.evaluate(()=>!!(sel&&sel.opts&&sel.opts[0].pc==='port'));ok(`${tag} harbor bubble shows`,hasB);
    await step(p,tag,'harbor: tap the bubble',()=>tapSel(p,'#svg [data-fl="0"]'),false,/^#players > div\.tag$/); // the turn label moves to the next player: expected
    ok(`${tag} harbor placed by the two taps`,await p.evaluate(n=>G.ports.length===n+1,n0));
    await p.evaluate(()=>{T.start(3,{ck:true,pass:false});closeModal();G.phase='main';G.turn=0;T.clr(0);T.give(0,{fields:3});const v=[...recruitTargets(0)][0];G.ck.kn.push({v,o:0,l:1,a:false,n:false,p:false});render();});await wait(300);
    await step(p,tag,'knight: first tap opens the bubble',()=>tapSel(p,'#svg [data-k="kact"]'));
    ok(`${tag} first tap does not activate`,await p.evaluate(()=>!G.ck.kn.find(k=>k.o===0).a&&!!(sel&&sel.kact)));
    await step(p,tag,'knight: tap the bubble',()=>tapSel(p,'#svg [data-fl="0"]'));
    ok(`${tag} second tap activates`,await p.evaluate(()=>G.ck.kn.find(k=>k.o===0).a));
    await p.evaluate(()=>{G.discardQ=[1];G.phase='discard';render();});await p.evaluate(()=>window.__arm(false));
    const dr=await p.evaluate(()=>{render();render();return new Promise(r=>setTimeout(()=>{window.__on=false;r(window.__rm.slice(0,6));},80));});
    ok(`${tag} discard label: unchanged redraw leaves every button in place`,!dr.length,dr.join(', '));
    ok(`${tag} no script errors`,!errs.length,errs.slice(0,3).join(' | '));
    await p.close();
  }
  // 3.9: build-phase bell on the player boxes (5-6 players), and the build phase itself
  for(const [w,h] of WIDTHS.slice(0,QUICK?1:2)){
    const tag=`${w}px v3.9`;console.log(tag);
    const {p,errs}=await setup(b,w,h,'base');
    await p.evaluate(()=>{T.start(5,{pass:false});closeModal();G.phase='main';G.turn=0;G.root=0;G.sub=false;render();});await wait(400);
    ok(`${tag} every other player has a bell, the player whose turn it is has none`,await p.evaluate(()=>document.querySelectorAll('#players .bell').length===4&&!document.querySelector('#players .pc[data-pi="0"] .bell')));
    await step(p,tag,'tap the bell of player 3',()=>tapSel(p,'#players [data-bell="2"]'));
    ok(`${tag} the bell is on after one tap`,await p.evaluate(()=>bellOn(2)&&!!document.querySelector('#players [data-bell="2"].on')));
    ok(`${tag} tapping the bell opens no player info`,await p.evaluate(()=>!M));
    await p.evaluate(()=>{endTurn();});await wait(400);
    ok(`${tag} end of turn: player 3 gets the build phase`,await p.evaluate(()=>G.sub&&G.turn===2&&G.phase==='main'));
    ok(`${tag} trade button is off in the build phase`,await p.evaluate(()=>!!document.querySelector('#acts [data-act="trade"][disabled]')));
    await step(p,tag,'open the build window in the build phase',()=>tapSel(p,'#acts [data-act="build"]'),true);
    ok(`${tag} no script errors`,!errs.length,errs.slice(0,3).join(' | '));
    if(fails.some(f=>f.startsWith(tag))){fs.mkdirSync(OUT,{recursive:true});await p.screenshot({path:path.join(OUT,'v39.png')});}
    await p.close();
  }
  // graphics layers: combined map zoomed in on a phone
  {const {p}=await setup(b,396,858,'combined');
   const c=await p.target().createCDPSession();await c.send('LayerTree.enable');let L=null;c.on('LayerTree.layerTreeDidChange',e=>{if(e.layers)L=e.layers;});
   await wait(3000); // let the one-off build effects of the opening placement finish: the steady board is what counts
   await p.evaluate(()=>{V.k=2.2;applyView();render();});await wait(1500);
   if(L){const d=L.filter(l=>l.drawsContent),area=d.reduce((a,l)=>a+l.width*l.height,0)/(396*858);
     ok(`graphics layers on the zoomed combined map: ${d.length} (max ${LAYER_MAX})`,d.length<=LAYER_MAX);
     ok(`graphics layer area: ${area.toFixed(1)} screens (max ${AREA_MAX})`,area<=AREA_MAX);}
   else ok('graphics layers measured',false,'no layer data');
   await p.close();}
  await b.close();
  console.log(`\n${checks} checks, ${fails.length} failed`);
  if(fails.length){console.log('UI TAPS FAILED\n'+fails.join('\n'));process.exit(1);}
  console.log('UI TAPS PASS');
})().catch(e=>{console.error(e);process.exit(3);});
