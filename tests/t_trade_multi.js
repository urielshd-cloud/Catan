// Trading several cards of one type (v2.1): a normal offer and a counter-offer can ask for and give 2+ cards of the same type,
// the count shows on each card (the badge sits on the card, not in the panel's corner), and the earlier safety checks still hold.
// Run: node tests/run.js index.html tests/t_trade_multi.js
(async()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x?' ('+x+')':''));if(!c)pass=false;};
try{
const tick=()=>new Promise(r=>setTimeout(r,15));
const badge=(sel,r)=>{const c=document.querySelector(`#tpanel [${sel}="${r}"]`);const b=c&&c.querySelector('.cnt');return b?b.textContent.trim():'';};
// A. the count badge is placed on its own card
T.start(3);G.phase='main';G.turn=0;closeModal();T.clr(0);T.clr(1);T.clr(2);
T.give(0,{hills:1,pasture:3});T.give(1,{forest:3});T.give(2,{forest:1});
openTradePanel();
const cs=[...document.styleSheets].map(s=>[...s.cssRules].map(r=>r.cssText).join('\n')).join('\n');
ok('small cards are positioned so the count sits on them',/\.card\.sm\s*\{[^}]*position:\s*relative/.test(cs)&&!/\.card\.sm\s*\{[^}]*position:\s*static/.test(cs));
const anyC=document.querySelector('#tpanel .card.sm');ok('computed position of a small card',anyC&&getComputedStyle(anyC).position==='relative',anyC&&getComputedStyle(anyC).position);
// B. normal offer: 2 wood for 1 brick by tapping twice
document.querySelector('[data-wantadd="forest"]').click();document.querySelector('[data-wantadd="forest"]').click();
trGive('hills');
ok('two wood asked',TR.want.forest===2&&TR.give.hills===1,JSON.stringify(TR.want));
ok('count 2 shown on the wood card',badge('data-wantoff','forest')==='2',badge('data-wantoff','forest'));
ok('card reads its count aloud',(document.querySelector('[data-wantoff="forest"]')||{}).getAttribute?.('aria-label')==='2 '+RES.forest);
ok('help line about several cards',$('#tpanel').textContent.includes('הקש שוב כדי להוסיף עוד'));
document.querySelector('[data-wantoff="forest"]').click();ok('tap on chosen card removes one',TR.want.forest===1);
document.querySelector('[data-wantadd="forest"]').click();ok('back to two',TR.want.forest===2);
// give several of one type, never more than in hand
trGive('pasture');trGive('pasture');trGive('pasture');trGive('pasture');
ok('give 3 sheep, not more than hand',TR.give.pasture===3,TR.give.pasture);
document.querySelector('[data-giveoff="pasture"]').click();document.querySelector('[data-giveoff="pasture"]').click();
ok('give back down to 1 sheep',TR.give.pasture===1);
document.querySelector('[data-giveoff="pasture"]').click();ok('sheep removed',TR.give.pasture===0);
ok('offer valid',trValid());
document.querySelector('[data-tr="ok"]').click();
ok('offer sent with counts',G.offer&&G.offer.want.forest===2&&G.offer.give.hills===1&&TR.sent);
ok('sent view shows 2',badge('data-sentw','forest')==='2',badge('data-sentw','forest'));
// player 2 has only 1 wood: no tick; player 1 has 3: trade works
ok('player without 2 wood not marked as able',!document.querySelector('[data-exec="2"]'));
trExecPlayer(1);
ok('trade moved 2 wood and 1 brick',G.players[0].res.forest===2&&G.players[0].res.hills===0&&G.players[1].res.forest===1&&G.players[1].res.hills===1&&!G.offer,
  JSON.stringify([G.players[0].res.forest,G.players[0].res.hills,G.players[1].res.forest,G.players[1].res.hills]));
// C. online: offer can't be reduced after it's sent, and the answer only counts if the player still has the cards
T.start(3);G.phase='main';G.turn=0;closeModal();[0,1,2].forEach(T.clr);T.give(0,{hills:1});T.give(1,{forest:1});
MP.on=true;MP.seat=0;MP.uid='u0';MP.order=['u0','u1','u2'];MP.code='ABCDE';MP.acc={};const w=[];
MP.db={doc:p=>({set:async d=>{w.push([p,d]);},update:async()=>{}}),collection:()=>({add:async d=>{w.push(['add',d]);}}),tx:async()=>({ok:true,rev:1})};
G.offer={id:500,from:0,give:{hills:1},want:{forest:2}};TR.open=true;TR.sent=true;TR.mode='players';
MP.acc.u1={offer:500,ok:true};render();
document.querySelector('[data-sentw="forest"]')&&document.querySelector('[data-sentw="forest"]').click();
ok('sent offer not reduced by a tap',G.offer.want.forest===2);
trExecPlayer(1);ok('no trade when the other side has only 1 of 2',G.offer&&G.players[1].res.forest===1&&G.players[0].res.hills===1);
// D. receiver sees the counts, and can't accept without 2 wood
MP.seat=1;MP.uid='u1';TR.open=false;MP.acc={};G.offer={id:600,from:0,give:{hills:1},want:{forest:2}};render();
ok('receiver sees 2 on the wood',(()=>{const c=[...document.querySelectorAll('#tpanel .card')].find(x=>x.getAttribute('aria-label')==='2 '+RES.forest);return !!c&&c.querySelector('.cnt').textContent==='2';})());
ok('receiver cards laid out with room for counts',!!document.querySelector('#tpanel .trow .tcards'));
const acc=document.querySelector('[data-acc="1"]');ok('accept off with only 1 wood',acc&&acc.disabled);
// E. counter-offer: give 2 wood, ask 2 sheep... receiver composes several of one type
T.give(1,{forest:2});render();
document.querySelector('[data-coopen]').click();
ok('counter starts from the offer',CO.g.forest===2&&CO.w.hills===1,JSON.stringify([CO.g,CO.w]));
ok('counter help line',$('#tpanel').textContent.includes('הקש שוב כדי להוסיף עוד'));
document.querySelector('[data-cowa="pasture"]').click();await tick();document.querySelector('[data-cowa="pasture"]').click();await tick();
ok('counter asks 2 sheep',CO.w.pasture===2&&CO.w.hills===1);
ok('count 2 shown in counter',badge('data-cow','pasture')==='2',badge('data-cow','pasture'));
document.querySelector('[data-coga="forest"]').click();await tick();
ok('counter gives 3 wood (all in hand)',CO.g.forest===3);
document.querySelector('[data-coga="forest"]').click();await tick();
ok('cannot give a 4th wood not in hand',CO.g.forest===3);
document.querySelector('[data-cog="forest"]').click();await tick();ok('tap removes one given wood',CO.g.forest===2);
document.querySelector('[data-co="send"]').click();await tick();
const lw=w[w.length-1];ok('counter written with counts',lw&&lw[1].ok==='c'&&lw[1].cg.forest===2&&lw[1].cw.pasture===2&&lw[1].cw.hills===1,JSON.stringify(lw&&lw[1]));
// offerer takes the counter: needs the 2 sheep
MP.seat=0;MP.uid='u0';TR.open=true;TR.sent=true;MP.acc.u1={offer:600,...lw[1]};T.clr(0);T.give(0,{hills:1,pasture:1});render();
ok('counter read with 2s',counterOf(1)&&counterOf(1).w.pasture===2&&counterOf(1).g.forest===2);
TR.cv=1;render();ok('counter view shows 2 sheep',badge('data-cvw','pasture')==='2');
ok('accept counter off without 2 sheep',document.querySelector('[data-cvok="1"]').disabled);
trExecCounter(1);ok('no counter trade without the cards',G.offer&&G.players[0].res.pasture===1);
T.give(0,{pasture:1});TR.cv=1;render();document.querySelector('[data-cvok="1"]').click();
ok('counter trade 2 wood for 2 sheep + brick',G.players[0].res.forest===2&&G.players[0].res.pasture===0&&G.players[0].res.hills===0&&G.players[1].res.pasture===2&&G.players[1].res.hills===1&&G.players[1].res.forest===1&&!G.offer,
  JSON.stringify([G.players[0].res,G.players[1].res]));
// F. C&K commodities: several of one type
MP.on=false;MP.seat=-1;T.start(3,{ck:true});G.phase='main';G.turn=0;closeModal();[0,1,2].forEach(T.clr);T.give(0,{cloth:2});T.give(1,{coin:3});
openTradePanel();trGive('cloth');trGive('cloth');document.querySelector('[data-wantadd="coin"]').click();document.querySelector('[data-wantadd="coin"]').click();
ok('commodities: 2 cloth for 2 coin',TR.give.cloth===2&&TR.want.coin===2&&badge('data-giveoff','cloth')==='2');
trSend();trExecPlayer(1);ok('commodity trade done',G.players[0].res.coin===2&&G.players[0].res.cloth===0&&G.players[1].res.cloth===2&&G.players[1].res.coin===1);
// G. an older tab's offer has the same shape (no new fields)
T.give(0,{cloth:1});openTradePanel();trGive('cloth');document.querySelector('[data-wantadd="coin"]').click();trSend();
ok('offer shape unchanged',JSON.stringify(Object.keys(G.offer).sort())==='["from","give","id","want"]');
ok('version 2.1 or later',parseFloat(APP_VERSION)>=2.1);
}catch(e){pass=false;out.push('ERR '+e.stack);}
return out.join('\n')+'\nPASS='+pass;})()
