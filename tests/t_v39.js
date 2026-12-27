// 3.9: the old 5-6 player special building phase with a bell per player, and steps everyone does at once online.
// Run: node tests/run.js dev/index.html tests/t_v39.js
(async()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x!==undefined?' ('+x+')':''));if(!c)pass=false;};
const off=()=>{MP.on=false;MP.seat=-1;MP.redo=[];MP.acc={};MP.rev=0;MP.last='';MP.code=null;};
try{
// ---------- bell and build phase (one device) ----------
const fresh=(n,o)=>{off();T.start(n,Object.assign({win:10},o||{}));G.phase='main';G.turn=0;G.root=0;G.sub=false;closeModal();};
fresh(5);
ok('5 players: build-phase rule on, no paired turn',G.sbp===true&&!('pair' in JSON.parse(snap())&&JSON.parse(snap()).pair));
ok('no bell for the player whose turn it is',!canBell(0)&&canBell(2));
endTurn();
ok('no bell rung: the turn goes straight to the next player',G.phase==='roll'&&G.turn===1&&!G.sub);
fresh(5);
bellToggle(3);bellToggle(1);
ok('bells show as rung on the panels',bellOn(3)&&bellOn(1)&&document.querySelectorAll('#players .bell.on').length===2);
bellToggle(1);bellToggle(1);
ok('a second tap turns the bell off, a third on again',bellOn(1));
endTurn();
ok('first bell clockwise builds first (seat 1)',G.phase==='main'&&G.sub&&G.turn===1&&G.root===0);
ok('panel tag says build phase',(document.querySelector('.pc.active .tag')||{}).textContent.includes('בנייה'));
ok('the bell is used up',!bellOn(1)&&bellOn(3));
openTradePanel();ok('no trade in a build phase',!TR.open);
openBank();ok('no bank trade in a build phase',!M||M.kind!=='bank');closeModal();
ok('trade button disabled',!!document.querySelector('#acts [data-act="trade"][disabled]'));
const p1=G.players[1];T.give(1,{fields:1,pasture:1,mountains:1});const dl=p1.dev.length;buyDev();closeModal();
ok('buying a development card is allowed',p1.dev.length===dl+1);
const boughtNo=p1.dev[p1.dev.length-1].no;
p1.dev.push({t:'knight',no:0});openPlayDev();ok('no development card played in a build phase',!M||M.kind!=='playdev');closeModal();
ok('card info shows no play button',(()=>{openCardInfo('dev','knight');const b=!document.querySelector('#modal [data-do="playDev"]');closeModal();return b;})());
endTurn();
ok('then the next rung bell (seat 3), seat 2 skipped',G.sub&&G.turn===3);
endTurn();
ok('after the last bell the next player rolls',G.phase==='roll'&&G.turn===1&&!G.sub&&G.root===1);
ok('a card bought in the build phase can be played on the own turn',boughtNo<G.turnNo);
// ringing during someone's build phase: only seats still ahead build this round
fresh(6);bellToggle(4);endTurn();
ok('6 players: seat 4 builds',G.sub&&G.turn===4);
ok('the builder has no bell, the owner of the turn neither',!canBell(4)&&!canBell(0));
bellToggle(2);bellToggle(5);endTurn();
ok('a bell rung during the phase: seat 5 (ahead) builds now',G.sub&&G.turn===5);
endTurn();ok('seat 2 (already passed) waits for the next turn',G.phase==='roll'&&G.turn===1&&bellOn(2));
G.phase='main';endTurn();ok('and builds after seat 1 ends',G.sub&&G.turn===2);
// the next player may ring too
fresh(5);bellToggle(1);endTurn();endTurn();ok('the next player can build and then plays the turn',G.phase==='roll'&&G.turn===1);
// win counts on the own turn
fresh(5,{win:5});bellToggle(2);endTurn();
const v2=G.verts.filter(v=>v.owner<0).slice(0,1);G.verts.forEach((v,i)=>{if(v.owner===2){v.city=true;}});
G.players[2].vpc=6;G.players[2].dev.push({t:'vp',no:0},{t:'vp',no:0},{t:'vp',no:0},{t:'vp',no:0},{t:'vp',no:0});render();
ok('reaching the target in a build phase is no win yet',G.phase==='main'&&G.sub&&G.winner===-1);
endTurn();ok('next player rolls',G.phase==='roll'&&G.turn===1);
G.phase='main';endTurn();ok('the win counts when that player\'s own turn starts',G.phase==='over'&&G.winner===2);
closeModal();
// state round trip
fresh(5);bellToggle(3);const st=snap();loadState(st);ok('bells survive a save and reload',bellOn(3)&&G.sbp);
// an old saved game with the paired turn loads as a bell game
const o=JSON.parse(st);delete o.sbp;o.pair=true;loadState(JSON.stringify(o));ok('an old paired-turn save becomes a bell game',G.sbp===true);
fresh(4);ok('3-4 players: no bells',!G.sbp&&!document.querySelector('#players .bell'));
// ---------- Cities & Knights build phase ----------
fresh(5,{ck:true,win:13});bellToggle(2);endTurn();
ok('C&K: player 2 builds',G.sub&&G.turn===2);
const ev=G.verts.findIndex(v=>v.owner===2);G.ck.kn=[{id:1,v:G.verts.findIndex((v,i)=>v.owner<0&&G.edges.some(e=>e.owner===2&&(e.a===i||e.b===i))),o:2,l:1,a:true,n:false,p:false}];
const kv=G.ck.kn[0].v;if(kv>=0){openKnightSheet(kv);ok('C&K: knight move and robber chase are off in a build phase',!!document.querySelector('#sheet [data-kn="mov"][disabled]')&&!!document.querySelector('#sheet [data-kn="chs"][disabled]'));
  ok('C&K: activate / promote buttons are there',!!document.querySelector('#sheet [data-kn="act"]')&&!!document.querySelector('#sheet [data-kn="pro"]'));$('#sheet').hidden=true;}
G.players[2].prog.push('alchemy');const nprog=G.players[2].prog.length;playProg('alchemy');ok('C&K: no progress card in a build phase',G.players[2].prog.length===nprog);
G.players[2].res.paper=5;openImprove();ok('C&K: city improvements are allowed',!!M||!$('#sheet').hidden);closeModal();$('#sheet').hidden=true;
// ---------- Barbarian Attack: a build phase has no knight phase ----------
fresh(5,{ba:true,win:12});G.ba.kn=[{id:1,e:[...G._ce][0],o:3}];
bellToggle(3);endTurn();
if(G.phase==='bend'){baPickKnight(1);const t=[...targets().e];if(t.length){sel={kind:'e',id:t[0]};confirmMove();}baFinishEnd();}
ok('BA: after the knight phase seat 3 builds',G.sub&&G.turn===3&&G.phase==='main');
endTurn();ok('BA: the build phase ends with no knight phase',G.phase==='roll'&&G.turn===1);
// ---------- Seafarers: no ship moves ----------
fresh(5,{sf:'world',win:12});bellToggle(1);endTurn();toggleBuild();
ok('Seafarers: building ships yes, moving ships no',!!document.querySelector('#sheet [data-b="ship"]')&&!document.querySelector('#sheet [data-b="shipfrom"]'));$('#sheet').hidden=true;
// ---------- timer ----------
fresh(5,{timer:120});bellToggle(1);endTurn();render();ok('build phase clock is half the turn time',Math.abs(G.dl.t-Date.now()-60000)<3000,G.dl.t-Date.now());

// ---------- online: bells live outside the game state ----------
fresh(5);
const sets=[];
MP.on=true;MP.seat=3;MP.uid='u3';MP.order=['u0','u1','u2','u3','u4'];MP.code='TEST';MP.acc={};
MP.db={doc:p=>({set:async(d,o)=>{sets.push([p,d,o]);}}),collection:()=>({}),tx:async()=>({ok:1,rev:1})};
const before=snap();await bellToggle(3);
ok('online bell: written to the player\'s own answer doc, merged',sets.length===1&&sets[0][0]==='rooms/TEST/acc/u3'&&sets[0][1].bell===G.turnNo&&sets[0][2]&&sets[0][2].merge);
ok('online bell: the game state is untouched',snap()===before);
ok('online bell: only my own',!canBell(2)&&canBell(3));
MP.seat=0;MP.acc={u3:{bell:G.turnNo}};
endTurn();ok('the device ending the turn sees the bell and starts the build phase',G.sub&&G.turn===3);
ok('used ring stays off though the doc still says rung',!bellOn(3));
MP.on=false;

// ---------- online: everyone discards at once ----------
// a tiny server with the real write rule: a write goes in only on top of the version the device last saw
const server={rev:0,state:null};
const db={doc:p=>({set:async()=>{},update:async()=>{}}),collection:()=>({}),tx:async fn=>fn({get:async()=>({exists:true,data:()=>({state:server.state,rev:server.rev,status:'playing'})}),update:(r,d)=>{server.state=d.state;server.rev=d.rev;}})};
const dev=(seat,st,rev)=>{MP.on=true;MP.seat=seat;MP.uid='u'+seat;MP.order=['u0','u1','u2','u3','u4'];MP.code='TEST';MP.db=db;MP.redo=[];MP.pushing=false;MP.rev=rev;G=null;closeModal();applyRemote({state:st,rev});};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
fresh(5);[1,2,4].forEach(i=>{T.clr(i);T.give(i,{forest:4,hills:4});});T.clr(0);T.clr(3);G.phase='roll';G.dice=[3,4];rollRest(7);
ok('7 rolled: three players have to discard',G.phase==='discard'&&G.discardQ.join()==='1,2,4');
server.state=snap();server.rev=10;const s0=server.state;
dev(4,s0,10);
ok('online: seat 4 may discard right away (not waiting for 1 and 2)',mine()&&M&&M.kind==='discard'&&M.pi===4);
ok('red label: all three are discarding now',[...document.querySelectorAll('.dtag')].filter(e=>e.textContent.includes('זורק')).length===3);
const dk0=dkey();
M.sel={...zero(),forest:4};M.redraw();MH.discardOk();await wait(1500);
ok('seat 4 discard reached the server',server.rev===11&&JSON.parse(server.state).discardQ.join()==='1,2');
ok('one clock for the whole step',(()=>{loadState(server.state);return dkey()===dk0;})());
// seat 2 chose on the old state at the same moment: its write clashes, and is applied again on top
dev(2,s0,10);
ok('online: seat 2 sees its own discard window too',M&&M.kind==='discard'&&M.pi===2);
M.sel={...zero(),hills:4};M.redraw();MH.discardOk();await wait(2500);
const S1=JSON.parse(server.state);
ok('clashing discard is redone on top, not lost',server.rev===12&&S1.discardQ.join()==='1'&&S1.players[2].res.hills===0&&S1.players[4].res.forest===0,server.rev+' '+S1.discardQ);
ok('no "try again" message for the redone choice',!/נסה שוב/.test(note));
// the same choice arriving twice is not counted twice
dev(1,server.state,12);M.sel={...zero(),forest:4};M.redraw();MH.discardOk();await wait(1500);
const S2=JSON.parse(server.state);
ok('last discard moves on to the robber',S2.phase==='robber'&&S2.discardQ.length===0,S2.phase);
ok('cards in the bank add up (each discard counted once)',S2.bank.forest===G.bank.forest&&S2.players[1].res.forest===0&&S2.players[1].res.hills===4);
// a late player is moved on for by the host without touching the host's own open window
fresh(5,{timer:30});[1,2].forEach(i=>{T.clr(i);T.give(i,{forest:5,hills:5});});G.phase='roll';G.dice=[3,4];rollRest(7);
server.state=snap();server.rev=20;dev(1,server.state,20);MP.host=true;
ok('host is choosing its own discard',M&&M.kind==='discard'&&M.pi===1);
G.dl={k:dkey(),t:Date.now()-PROXY_GRACE-1000};DL.next=0;tick();
ok('host moved on for the late seat 2 only',!G.discardQ.includes(2)&&G.discardQ.includes(1)&&M&&M.kind==='discard'&&M.pi===1);
closeModal();MP.host=false;

// ---------- online: gold picks at once when the bank can cover them ----------
off();fresh(5,{sf:'world',win:12});
G.phase='gold';G.goldNext=null;G.gq=[{pi:1,n:1},{pi:3,n:2}];
server.state=snap();server.rev=30;const g0=server.state;
dev(3,g0,30);ok('gold: seat 3 picks without waiting for seat 1',M&&M.kind==='gold'&&M.pi===3);
M.sel={...zero(),forest:2};MH.goldOk();await wait(1500);
dev(1,g0,30);ok('gold: seat 1 picks on the old state',M&&M.kind==='gold'&&M.pi===1);
M.sel={...zero(),hills:1};MH.goldOk();await wait(2500);
const SG=JSON.parse(server.state);
ok('gold: both picks are in and the game goes on',SG.gq.length===0&&SG.phase==='main'&&SG.players[3].res.forest>=2&&SG.players[1].res.hills>=1,SG.phase+' '+SG.gq.length);
// one by one when the bank is short
off();fresh(5,{sf:'world',win:12});RK.forEach(r=>G.bank[r]=1);G.phase='gold';G.gq=[{pi:1,n:1},{pi:3,n:2}];
MP.on=true;MP.seat=3;MP.order=['u0','u1','u2','u3','u4'];ok('gold with a short bank stays in turn order',parList()===null&&!mine());MP.on=false;

// ---------- online: which choices run at once ----------
off();fresh(5,{ck:true,win:13});G.phase='ask';G.askq=[{pi:1,k:'ptrim'},{pi:3,k:'ptrim'},{pi:2,k:'tie'}];
MP.on=true;MP.order=['u0','u1','u2','u3','u4'];MP.seat=3;
ok('progress-card trims: everyone at once',(parList()||[]).join()==='1,3'&&mine()&&askCur().pi===3);
MP.seat=2;ok('a tie draw waits for its turn',!mine());
G.askq=[{pi:1,k:'tie'},{pi:3,k:'tie'}];MP.seat=3;ok('tie draws stay one by one (turn order)',parList()===null&&!mine());
G.askq=[{pi:1,k:'pill',opts:[1]},{pi:4,k:'pill',opts:[2]}];MP.seat=4;ok('choosing the city the barbarians take: at once',mine()&&askCur().pi===4&&targets().v.has(2)&&!targets().v.has(1));
G.askq=[{pi:1,k:'metro',tr:'trade',opts:[1]}];MP.seat=4;ok('a single player\'s choice is still only theirs',parList()===null&&!mine());
off();
// one device: still one after another
fresh(5);[1,2].forEach(i=>{T.clr(i);T.give(i,{forest:5,hills:5});});G.phase='roll';G.dice=[3,4];rollRest(7);
ok('one device: discards one after another as before',M&&M.kind==='discard'&&M.pi===1);autoDiscard();ok('then the next',M&&M.kind==='discard'&&M.pi===2);autoDiscard();
ok('then the robber',G.phase==='robber');
ok('help explains the bell',helpHTML().includes('פעמון'));
ok('version 3.9 with what\'s new',APP_VERSION==='3.9'&&!!WHATSNEW['3.9']);
}catch(e){out.push('ERR '+e.stack);pass=false;}
off();
return out.join(' | ')+' | PASS='+pass;})()
