// 3.7: harbors placed by the players on the random New World map, city in the setup bubble, discard label, tidy log,
// fish kept moving, active knight glow + crown, knight activation by bubble, lobby colour picker, paved roads.
// Run: node tests/run.js dev/index.html tests/t_v37.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra!==undefined&&extra!==''?' ('+extra+')':''));if(!c)pass=false;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));

/* ---- 1. harbors on the random New World map (Seafarers rulebook, New World) ---- */
T.start(3,{sf:'world',raw:true});closeModal();
ok('H1 New World starts with the harbor round, no harbors yet',G.phase==='harbor'&&G.ports.length===0&&G.hb&&G.hb.left.length===10,G.phase+' '+(G.hb&&G.hb.left.length));
ok('H1 the stack: 5 special 2:1 (one of each) and 5 generic 3:1',G.hb.left.filter(t=>t==='any').length===5&&RK.every(r=>G.hb.left.includes(r)));
ok('H2 the first player places first',cur()===0);
const seen=[];let spacedOK=true,edgeOK=true;
for(let k=0;k<10&&G.phase==='harbor';k++){
  seen.push(cur());const t=[...targets().e];
  const used=new Set();G.ports.forEach(p=>{used.add(G.edges[p.edge].a);used.add(G.edges[p.edge].b);});
  if(t.some(i=>used.has(G.edges[i].a)||used.has(G.edges[i].b)))spacedOK=false;
  if(t.some(i=>{const e=G.edges[i];const land=e.hx.filter(h=>h.t!=='sea'&&h.t!=='desert').length,sea=e.hx.filter(h=>h.t==='sea').length;return !(e.hx.length===2?land===1&&sea===1:e.hx.length===1&&land===1);}))edgeOK=false;
  const op=spotOpts('e',t[0]);if(k===0)ok('H3 the bubble shows the harbor that was drawn',op&&op[0].pc==='port'&&op[0].pt===G.hb.left[0]);
  if(k===0)ok('H3 the hint names the drawn harbor',/נמל (2:1|3:1)/.test(hbHint()),hbHint());
  sel={kind:'e',id:t[Math.floor(t.length/2)]};confirmMove();
}
ok('H2 turns go round the players',seen.join('')==='0120120120',seen.join(''));
ok('H4 only edges between land and sea (or the frame)',edgeOK);
ok('H4 at least one edge away from every other harbor',spacedOK);
ok('H5 all 10 harbors placed, then the first settlements',G.ports.length===10&&G.phase==='setup'&&cur()===0);
ok('H5 harbors work for trading',G.ports.every(p=>G.portAt[G.edges[p.edge].a]===p.type&&G.portAt[G.edges[p.edge].b]===p.type));
ok('H5 log tells the round',G.log.some(t=>t.includes('כל הנמלים על הלוח')));
// sync: the harbor round survives the trip to another device
T.start(4,{sf:'world',raw:true});closeModal();{const t=[...targets().e];sel={kind:'e',id:t[0]};confirmMove();}
const left0=G.hb.left.join(),i0=G.hb.i;loadState(snap());
ok('H6 online: the harbor round and the placed harbor survive the trip',G.phase==='harbor'&&G.hb.left.join()===left0&&G.hb.i===i0&&G.ports.length===1&&cur()===1);
ok('H6 the turn deadline moves with each harbor',dkey()==='hb:1');
// the timer ran out: the harbor is placed for the player
proxyAct();ok('H7 time ran out: a harbor is placed for the player',G.ports.length===2&&G.hb.i===2);
// 5-6 players: 11 harbors
T.start(5,{sf:'world',raw:true});closeModal();ok('H8 5-6 players: 11 harbors (6 special, 5 generic)',G.hb.left.length===11&&G.hb.left.filter(t=>t==='any').length===5);
// other maps keep the printed harbors
T.start(3,{sf:'new',raw:true});closeModal();ok('H9 fixed Seafarers maps keep their printed harbors',G.phase==='setup'&&G.ports.length>0&&!G.hb);
T.start(3,{raw:true});closeModal();ok('H9 the base game keeps its harbors',G.phase==='setup'&&G.ports.length===9);
// combined mode and 2 players
T.start(4,{ba:true,ck:true,sf:'world',win:15,raw:true});closeModal();
ok('H10 combined mode: harbor round first, never on a castle',G.phase==='harbor'&&[...targets().e].every(i=>!G.edges[i].hx.some(h=>h.t==='castle')));
T.start(2,{duo:true,ck:true,sf:'world',raw:true});closeModal();
ok('H11 2 players: only the two players place harbors, never the neutral ones',G.phase==='harbor'&&G.hb.seq.every(s=>s===0||s===1)&&G.hb.left.length===10);
T.start(4,{ck:true,sf:'world'});closeModal();ok('H12 the full setup still ends in the first roll',G.phase==='roll'&&G.ports.length===10);

/* ---- 5. second placement in C&K / Barbarian Attack: the bubble shows a city ---- */
T.start(3,{ck:true,raw:true});closeModal();
let v=[...targets().v][0];ok('5 first placement bubble: settlement',spotOpts('v',v)[0].pc==='settle');
for(let g=0;g<20&&!(G.players[cur()].settle.length===1&&G.stage==='settle');g++){const t=targets(),k=G.stage==='settle'?'v':'e';sel={kind:k,id:[...t[k]][0]};confirmMove();}
v=[...targets().v][0];ok('5 second placement bubble: city',spotOpts('v',v)[0].pc==='city');
ok('5 hint says city',(render(),$('#selhint').textContent).includes('עיר'));
T.start(3,{raw:true});closeModal();
for(let g=0;g<20&&!(G.players[cur()].settle.length===1&&G.stage==='settle');g++){const t=targets(),k=G.stage==='settle'?'v':'e';sel={kind:k,id:[...t[k]][0]};confirmMove();}
ok('5 base game: second placement stays a settlement',spotOpts('v',[...targets().v][0])[0].pc==='settle');

/* ---- 8. 7 rolled: discarding players get a label under their box ---- */
T.start(3,{});closeModal();G.phase='main';G.turn=0;
T.clr(1);T.clr(2);T.give(1,{forest:5,hills:4});T.give(2,{fields:8});
G.discardQ=[1,2];G.phase='discard';render();
const tags=[...document.querySelectorAll('.pc .dtag')].map(e=>e.closest('.pc').dataset.pi+':'+e.textContent);
ok('8 labels under the players who discard',tags.join()==='1:זורק 4 קלפים,2:יזרוק 4 קלפים',tags.join());
const bar=document.querySelector('#players .pc[data-pi="0"]');G.discardQ=[2];render();
ok('8 label goes once done, the other panels stay the same nodes',!document.querySelector('.pc[data-pi="1"] .dtag')&&document.querySelector('.pc[data-pi="2"] .dtag')&&document.querySelector('#players .pc[data-pi="0"]')===bar);
G.discardQ=[];G.phase='main';render();ok('8 no labels outside the discard',!document.querySelector('.dtag'));

/* ---- 9. tidy log ---- */
T.start(3,{});closeModal();G.phase='roll';G.turn=0;
G.players[0].settle.forEach(()=>{});
log('P0 גלגל 8');log('P1 קיבל [[r:forest]] 2×[[r:hills]]');log('P2 קיבל [[r:fields]]');log('P0 הניח כביש');log('P0 הניח כביש');
G.turnNo=2;G.turn=1;log('P1 גלגל 7');log('P1 גנב קלף מP0');
$('#logBtn').click();const sh=$('#sheet');
const secs=[...sh.querySelectorAll('.lgr')];
ok('9 grouped by turn, newest on top',secs.length>=3&&secs[0].querySelector('header').textContent.includes('תור 2')&&secs[0].querySelector('header').textContent.includes('P1'),secs.map(s=>s.querySelector('header').textContent).join(' / '));
const t1=secs[1].querySelectorAll('li'),rl=[...t1].find(li=>li.textContent.includes('גלגל'));
ok('9 a roll and what everyone got is one line',rl&&rl.querySelector('.lgs')&&rl.querySelectorAll('.lgg').length===2&&![...t1].some(li=>li!==rl&&li.textContent.includes('קיבל')),rl&&rl.textContent);
ok('9 the same line twice shows once with ×2',[...t1].some(li=>li.textContent.includes('הניח כביש')&&li.textContent.includes('×2')));
ok('9 the player name carries the colour',!!secs[0].querySelector('.lgn'));
ok('9 the hidden turn mark never shows',!sh.textContent.includes('k_')&&!sh.textContent.includes('[['));
ok('9 older app versions hide the mark too',G.log[G.log.length-1].replace(/\[\[r:(\w+)\]\]/g,'')==='P1 גנב קלף מP0');
sh.hidden=true;

/* ---- 4. fish keep moving even with the moving-items cap ---- */
{const items=[];for(let i=0;i<40;i++)items.push({x:i,y:0,cls:i%9===4?'fish':'sway',inner:'<circle r="2"/>'});
 const k=fxKeep(items);const fish=[...k].filter(i=>items[i].cls==='fish').length;
 ok('4 a few fish always move',fish===3&&k.size===FXMAX,fish+' '+k.size);
 const h=fxHTML(items);ok('4 a fish that does not move is not drawn',(h.match(/class="an fish"/g)||[]).length===3&&!/an still[^>]*>[^]*?ffb347/.test(''));}
T.start(4,{sf:'new'});closeModal();render();
ok('4 fish on the Seafarers board move',document.querySelectorAll('#fxbg .an.fish').length>0,document.querySelectorAll('#fxbg .an.fish').length);

/* ---- 6. active knight: yellow glow and floating gold crown ---- */
T.start(3,{ck:true});closeModal();G.phase='main';G.turn=0;
{const vv=[...recruitTargets(0)][0];G.ck.kn.push({v:vv,o:0,l:2,a:true,n:false,p:false});render();
 const fg=$('#fxfg').innerHTML;ok('6 active knight: glow in yellow',/ffd640/.test(fg));
 ok('6 active knight: crown hovering above it',document.querySelectorAll('#fxfg .an.hover').length===1);
 G.ck.kn[G.ck.kn.length-1].a=false;render();ok('6 inactive knight: no crown, no glow',document.querySelectorAll('#fxfg .an.hover').length===0&&!/ffd640/.test($('#fxfg').innerHTML));}

/* ---- 2. paved roads ---- */
T.start(3,{});closeModal();render();
{const r=[...document.querySelectorAll('#svg line[stroke="#9a6b3f"]')].length,c=[...document.querySelectorAll('#svg line[stroke="#6e4a2a"]')].length,w=[...document.querySelectorAll('#svg line[stroke="#f4f1e6"],#svg line[stroke="#4a5058"]')].length;
 ok('2 every road: a dirt track with two wheel ruts, no highway lines',r>=3&&c>=6&&!w,r+' '+c+' '+w);}

/* ---- 3. lobby colour picker (local lobby) ---- */
S.players=[{name:'A'},{name:'B'},{name:'C'}];show('lobby');drawLobby();
document.querySelector('#lobbyBody [data-lcol="1"]').click();
let cp=document.getElementById('colpick');
ok('3 tap on the colour opens a picker with every colour',cp&&cp.querySelectorAll('[data-cp]').length===COLORS.length);
ok('3 other players\' colours are taken',cp.querySelector('[data-cp="0"]').disabled&&cp.querySelector('[data-cp="2"]').disabled&&!cp.querySelector('[data-cp="5"]').disabled);
cp.querySelector('[data-cp="5"]').click();
ok('3 one tap picks the colour',S.players[1].c===5&&!document.getElementById('colpick'));
$('#startGame').click();closeModal();ok('3 the game uses the picked colour',G.players[1].color===COLORS[5]&&G.players[0].color===COLORS[0]);
show('lobby');drawLobby();document.querySelector('#lobbyBody [data-lcol="0"]').click();document.querySelector('#colpick [data-cpx]').click();
ok('3 close leaves the colour as it was',!document.getElementById('colpick')&&S.players[0].c===undefined);
S.players=[{name:'A'},{name:'B'}];

/* ---- 10. voice message: the buzz comes on the press ---- */
{let vib=[];const nv=navigator.vibrate;navigator.vibrate=p=>{vib.push(p);return true;};MP.on=true;MP.spect=false;VM.rec=null;VM.want=false;
 vmBuzz();ok('10 pressing the record button vibrates at once (45 ms)',vib.length===1&&vib[0]===45,JSON.stringify(vib));
 PREF.vib=false;vib=[];vmBuzz();ok('10 the turn-vibration setting does not switch it off',vib.length===1);PREF.vib=true;
 MP.on=false;navigator.vibrate=nv;}

ok('version 3.7 or later with what\'s new',verCmp(APP_VERSION,'3.7')>=0&&WHATSNEW['3.7']&&WHATSNEW['3.7'].l.length>=8);
}catch(e){out.push('ERR '+e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' '));pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
