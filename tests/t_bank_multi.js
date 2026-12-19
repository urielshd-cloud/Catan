// Bank and harbour trades in one step (v2.1): every full group at the player's rate buys one card, so 4 cards at 2:1 give 2 cards at once.
// Run: node tests/run.js index.html tests/t_bank_multi.js
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x?' ('+x+')':''));if(!c)pass=false;};
try{
const badge=(sel,r)=>{const c=document.querySelector(`#tpanel [${sel}="${r}"]`);const b=c&&c.querySelector('.cnt');return b?b.textContent.trim():'';};
const prep=(res,rates)=>{T.start(3);G.phase='main';G.turn=0;closeModal();[0,1,2].forEach(T.clr);T.give(0,res);
  window.__rate=rates||{};ratio=(p,r)=>window.__rate[r]||4;openTradePanel();TR.mode='bank';render();};
const realRatio=ratio;
// A. 2:1 harbour: 4 sheep for 2 wood in one trade
prep({pasture:5},{pasture:2});
trGive('pasture');trGive('pasture');
ok('two groups of 2 sheep',TR.give.pasture===4&&bankUnits()===2,TR.give.pasture);
ok('count 4 on the given card',badge('data-giveoff','pasture')==='4');
ok('tells how many come back',$('#tpanel').textContent.includes('תקבל 2 מהבנק'));
trWantAdd('forest');ok('one wood not enough yet',TR.want.forest===1&&!trValid());
trWantAdd('forest');ok('two wood, valid',TR.want.forest===2&&trValid());
trWantAdd('forest');ok('a third wood refused',TR.want.forest===2&&/הוסף עוד קלפים/.test(note));
trGive('pasture');ok('no third group (only 1 sheep left)',TR.give.pasture===4);
const b0={...G.bank};document.querySelector('[data-tr="ok"]').click();
ok('trade done in one step',G.players[0].res.pasture===1&&G.players[0].res.forest===2&&G.bank.pasture===b0.pasture+4&&G.bank.forest===b0.forest-2,JSON.stringify(G.players[0].res));
ok('log line',/החליף 4 צמר ב-2 עץ מול הבנק/.test(G.log[G.log.length-1]),G.log[G.log.length-1]);
// B. mixed: 2 wheat at 2:1 and 4 ore at 4:1 -> 2 cards of two kinds
prep({fields:2,mountains:4},{fields:2});
trGive('fields');trGive('mountains');trWantAdd('hills');trWantAdd('pasture');
ok('mixed groups give 2',bankUnits()===2&&trValid());
trSend();ok('mixed trade done',G.players[0].res.hills===1&&G.players[0].res.pasture===1&&G.players[0].res.fields===0&&G.players[0].res.mountains===0);
// C. removing a group trims what you get
prep({pasture:4},{pasture:2});trGive('pasture');trGive('pasture');trWantAdd('forest');trWantAdd('hills');
document.querySelector('[data-giveoff="pasture"]').click();
ok('tap removes a whole group',TR.give.pasture===2&&sum(TR.want)===1&&trValid(),JSON.stringify([TR.give.pasture,sum(TR.want)]));
// D. single trade still works like before, and switching the wanted type replaces it
prep({hills:4});trGive('hills');trWantAdd('forest');trWantAdd('fields');
ok('single 4:1, switch wanted type',TR.give.hills===4&&TR.want.fields===1&&TR.want.forest===0&&trValid());
// E. can't ask for a type you give, nor more than the bank has
prep({pasture:4},{pasture:2});trGive('pasture');trGive('pasture');trWantAdd('pasture');ok('no same type',TR.want.pasture===0);
G.bank.forest=1;trWantAdd('forest');trWantAdd('forest');ok('bank stock respected',TR.want.forest===1);
// F. not enough for a group
prep({pasture:1},{pasture:2});trGive('pasture');ok('one sheep at 2:1 not added',TR.give.pasture===0);
ratio=realRatio;
// H. real harbour rate from a settlement on a 2:1 sheep harbour
T.start(3);G.phase='main';G.turn=0;closeModal();[0,1,2].forEach(T.clr);T.give(0,{pasture:4});
const pv=G.players[0].settle[0];G.portAt[pv]='pasture';ok('real rate is 2:1',ratio(G.players[0],'pasture')===2);
openTradePanel();TR.mode='bank';render();trGive('pasture');trGive('pasture');trWantAdd('fields');trWantAdd('mountains');
ok('real harbour: 4 sheep for 2 cards',trValid()&&bankUnits()===2);trSend();ok('real harbour trade done',G.players[0].res.pasture===0&&G.players[0].res.fields===1&&G.players[0].res.mountains===1);
// G. player offers unaffected: still one at a time
T.start(3);G.phase='main';G.turn=0;closeModal();[0,1].forEach(T.clr);T.give(0,{pasture:3});openTradePanel();trGive('pasture');trGive('pasture');
ok('player offer adds one by one',TR.give.pasture===2);
document.querySelector('[data-giveoff="pasture"]').click();ok('player offer removes one',TR.give.pasture===1);
}catch(e){pass=false;out.push('ERR '+e.stack);}
return out.join('\n')+'\nPASS='+pass;})()
