(async()=>{const out=[];let pass=true;const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
// 1 boards
const fx=buildHexes('fixed');ok('fixed map same every time',JSON.stringify(fx)===JSON.stringify(buildHexes('fixed')));
ok('fixed map balanced',boardScore(fx,true)===0,'score '+boardScore(fx,true));
let t0=Date.now(),sc=[];for(let i=0;i<5;i++)sc.push(boardScore(buildHexes('fair'),true));
ok('fair boards low score',Math.max(...sc)<=10,'scores '+sc+' '+(Date.now()-t0)+'ms');
let bad=0;for(let i=0;i<20;i++){const h=buildHexes('r');if(boardScore(h,false)>=100)bad++;}ok('random: no 6 next to 8',bad===0);
const b56=buildHexes56('fair');ok('5-6p fair board',b56.length>19&&boardScore(b56,false)<100,'n '+b56.length+' score '+boardScore(b56,true));
// 2 game uses CFG.map
CFG.map='fixed';T.start(4);ok('new game uses fixed map',G.hexes.map(h=>h.t).join()===FIXED_T.join());CFG.map='r';
// 3 stats
T.start(3);G.phase='roll';G.turn=0;const before=G.stats.dice.reduce((a,b)=>a+b,0);
for(let i=0;i<6;i++){G.phase='roll';G.sub=null;G.mode=null;try{rollDice();}catch(e){}if(G.phase==='discard'||G.phase==='robber'){G.phase='main';}}
await new Promise(r=>setTimeout(r,1800));
const rolled=G.stats.dice.reduce((a,b)=>a+b,0)-before;ok('dice counted',rolled>=1,rolled+' rolls, prod '+G.stats.prod);
const s1=snap();loadState(s1);ok('stats survive save/load',JSON.stringify(JSON.parse(snap()).stats)===JSON.stringify(JSON.parse(s1).stats));
// 4 end screen + rematch
G.phase='over';G.winner=1;closeModal();showWin();const mb=$('#mbox').innerHTML;
ok('end screen table',mb.includes('<table')&&mb.includes('<svg')&&mb.includes('data-do="rematch"'));
document.querySelector('[data-do="rematch"]').click();ok('rematch: new game, same names',G.phase==='setup'&&G.players.map(p=>p.name).join()==='P0,P1,P2'&&$('#modal').hidden);
// 5 help
openHelp();ok('help modal',document.querySelectorAll('#mbox details').length>=8&&$('#mbox').textContent.includes('יורדי ים'));closeModal();
// 6 pass cover
CFG.pass=true;T.start(3);G.phase='main';G.turn=0;PASS.seat=-1;render();
ok('cover shows for P0',!$('#passCover').hidden&&$('#pcName').textContent.includes('P0'));
$('#pcGo').click();ok('cover hides after tap',$('#passCover').hidden);render();ok('no cover again same seat',$('#passCover').hidden);
endTurn();render();ok('cover for P1 after end turn',!$('#passCover').hidden&&$('#pcName').textContent.includes('P1'),G.phase);
CFG.pass=false;PASS.seat=-1;G.turn=2;render();ok('cover off when setting off',$('#passCover').hidden);CFG.pass=true;
// 7 hit areas
T.start(3);T.give(0,{forest:3,hills:3,pasture:3,fields:3,mountains:3});G.phase='main';G.turn=0;closeModal();render();
const hv=document.querySelectorAll('.hitV').length,he=document.querySelectorAll('.hitE').length;
ok('big touch areas',hv>0&&he>0,hv+' spots, '+he+' edges');
const hE=document.querySelector('.hitE');ok('touch area carries action',hE&&hE.getAttribute('data-k')==='e'&&hE.hasAttribute('data-m'));
// 8 css
const css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('');
ok('build sheet wraps',css.includes('minmax(86px,1fr))!important'));ok('slider ltr',css.includes('.slider{direction:ltr}'));
// 9 seafarers focus
T.start(3,{sf:'new'});G.phase='main';render();BW=600;BH=520;BCX=300;BCY=260;const lv=landView();ok('land focus view',lv&&lv.k>=1&&lv.k<=2.6,lv&&lv.k.toFixed(2));
// 10 counter-offer (mock online)
T.start(3);G.phase='main';G.turn=0;T.clr(0);T.clr(1);T.give(0,{forest:2,hills:1});T.give(1,{mountains:2});
MP.on=true;MP.seat=0;MP.uid='u0';MP.order=['u0','u1','u2'];MP.code='ABCDE';MP.acc={};let w=[];
MP.db={doc:p=>({set:async d=>{w.push([p,d]);},update:async()=>{}}),collection:()=>({add:async d=>{w.push(['add',d]);}}),tx:async()=>({ok:1,rev:(MP.rev||0)+1})};
G.offer={id:111,from:0,give:{forest:2},want:{mountains:1}};TR.open=true;TR.sent=true;TR.mode='players';
MP.acc.u1={offer:111,ok:'c',cg:{mountains:1},cw:{forest:1,hills:1}};MP.acc.u2={offer:111,ok:'c',cg:{mountains:'<b>'},cw:{forest:-3}};
render();const co=counterOf(1),co2=counterOf(2);ok('counter read & cleaned',co&&co.g.mountains===1&&co.w.hills===1&&co2===null);
ok('counter mark shown',!!document.querySelector('[data-cview="1"]'));
document.querySelector('[data-cview="1"]').click();ok('counter details',!!document.querySelector('[data-cvok="1"]'));
document.querySelector('[data-cvok="1"]').click();
const r=[G.players[0].res.forest,G.players[0].res.hills,G.players[0].res.mountains,G.players[1].res.mountains,G.players[1].res.forest];
ok('counter trade done',JSON.stringify(r)==='[1,0,1,1,1]'&&!G.offer,JSON.stringify(r));
// responder side
MP.seat=1;MP.uid='u1';G.offer={id:222,from:0,give:{forest:1},want:{mountains:1}};TR.open=false;MP.acc={};render();
const cb=document.querySelector('[data-coopen]');ok('responder counter button',!!cb);cb.click();
document.querySelector('[data-cowa="hills"]').click();await new Promise(r=>setTimeout(r,10));
const send=document.querySelector('[data-co="send"]');ok('counter send enabled',send&&!send.disabled);send.click();await new Promise(r=>setTimeout(r,20));
const lw=w[w.length-1];ok('counter written',lw&&lw[1].ok==='c'&&lw[1].cw.hills===1&&lw[1].cg.mountains===1,JSON.stringify(lw&&lw[1]));
// edit sent offer
MP.seat=0;MP.uid='u0';G.offer={id:333,from:0,give:{forest:1},want:{mountains:1}};TR.open=true;TR.sent=true;render();
document.querySelector('[data-tr="edit"]').click();ok('edit offer',!G.offer&&!TR.sent&&TR.give.forest===1&&TR.want.mountains===1);
// 11 chat
MP.chat=[{id:'a',from:'u1',name:'x',t:'<img src=x onerror=alert(1)>hi',at:1},{id:'b',from:'u0',name:'me',t:'yo',at:2}];MP.chatSeen=0;MP.seats=[];
chatDraw();const cbtn=$('#chatBtn');ok('chat button + unread',!cbtn.hidden&&cbtn.querySelector('.dotn').textContent==='2');
cbtn.click();ok('chat opens, escaped',!$('#sheet').hidden&&$('#sheet').querySelectorAll('.chatmsg').length===2&&!$('#sheet').querySelector('img'));
ok('chat read clears badge',cbtn.querySelector('.dotn').hidden);
const inp=$('#sheet').querySelector('input');inp.value='שלום';MP.chatLast=0;$('#sheet').querySelector('form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
await new Promise(r=>setTimeout(r,20));const lc=w[w.length-1];ok('chat send',lc[0]==='add'&&lc[1].t==='שלום'&&lc[1].from==='u0');
$('#sheet').hidden=true;
MP.on=false;MP.seat=-1;MP.db=null;trReset();
// 12 room tabs
S.mp=false;S.tab='map';show('room');drawRoom();ok('local wording',$('#roomTitle').textContent==='הגדרות משחק'&&$('#createRoom').textContent==='המשך');
document.querySelector('[data-mp="fair"]').click();ok('map choice',S.map==='fair'&&document.querySelectorAll('[data-mp]').length===3);
S.tab='rules';drawRoom();ok('pass toggle in local rules',$('#roomBody').innerHTML.includes('מסך העברת טלפון'));
S.mp=true;drawRoom();ok('private toggle online',$('#roomBody').innerHTML.includes('חדר פרטי'));S.mp=false;
return out.join('\n')+'\nPASS='+pass;})()
