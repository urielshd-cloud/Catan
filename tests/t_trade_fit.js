// Trade panel always shows its confirm button (v2.2): on a small phone screen the panel scrolls inside the board
// and the button row stays pinned at its bottom; bank trades at 4:1, 3:1 and 2:1, one set or several, enable the green check.
// Run: node tests/run.js index.html tests/t_trade_fit.js
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x?' ('+x+')':''));if(!c)pass=false;};
try{
const cs=[...document.styleSheets].map(s=>[...s.cssRules].map(r=>r.cssText).join('\n')).join('\n');
const rule=sel=>{const m=cs.match(new RegExp('(^|\\n)'+sel.replace(/[.>]/g,c=>'\\'+c)+'\\s*\\{([^}]*)\\}'));return m?m[2]:'';};
ok('panel never taller than the board',/max-height:\s*100%/.test(rule('.tpanel'))&&/overflow-y:\s*auto/.test(rule('.tpanel')),rule('.tpanel'));
ok('button row pinned to the panel bottom',/position:\s*sticky/.test(rule('.tpanel>.tbtns'))&&/bottom:/.test(rule('.tpanel>.tbtns')));
const okBtn=()=>document.querySelector('#tpanel .tpanel>.tbtns [data-tr="ok"]');
const setRate=(r,k)=>{const v=G.players[0].settle[0];G.portAt[v]=k===2?r:k===3?'any':null;};
const run=(r,k,sets,want)=>{
  T.start(3);G.phase='main';G.turn=0;closeModal();[0,1,2].forEach(T.clr);
  G.players[0].settle.forEach(v=>{G.portAt[v]=null;});setRate(r,k);T.give(0,{[r]:k*sets});
  openTradePanel();document.querySelector('[data-tm="bank"]').click();
  for(let i=0;i<sets;i++)document.querySelector(`#hand [data-give="${r}"]`).click();
  want.forEach(w=>document.querySelector(`[data-wantadd="${w}"]`).click());
  const b=okBtn();const res={btn:!!b,en:b&&!b.disabled,units:bankUnits(),help:!!document.querySelector('#tpanel .tpanel>.tbtns .thelp')};
  if(b&&!b.disabled)b.click();return res;};
for(const [r,k] of [['pasture',4],['fields',3],['mountains',2]]){
  const a=run(r,k,1,['forest']);ok(`${k}:1 one set: green check on`,a.btn&&a.en&&a.units===1,JSON.stringify(a));
  ok(`${k}:1 one set: trade done`,G.players[0].res[r]===0&&G.players[0].res.forest===1);
  const b=run(r,k,2,['forest','hills']);ok(`${k}:1 two sets: green check on`,b.btn&&b.en&&b.units===2,JSON.stringify(b));
  ok(`${k}:1 two sets: trade done`,G.players[0].res[r]===0&&G.players[0].res.forest===1&&G.players[0].res.hills===1);
}
const c=run('pasture',4,1,[]);ok('check off until a card to receive is picked',c.btn&&!c.en);
ok('help sits in the button row',c.help);
// counter-offer and receiver panels keep their buttons in a pinned row too
T.start(3);G.phase='main';G.turn=0;closeModal();[0,1].forEach(T.clr);T.give(1,{forest:2});
MP.on=true;MP.seat=1;MP.uid='u1';MP.order=['u0','u1','u2'];MP.acc={};MP.db={doc:()=>({set:async()=>{}}),collection:()=>({add:async()=>{}}),tx:async()=>({ok:true,rev:1})};
G.offer={id:9,from:0,give:{hills:1},want:{forest:2}};render();
ok('receiver buttons in pinned row',!!document.querySelector('#tpanel .tpanel>.tbtns [data-acc="1"]'));
document.querySelector('[data-coopen]').click();
ok('counter buttons in pinned row',!!document.querySelector('#tpanel .tpanel>.tbtns [data-co="send"]'));
MP.on=false;MP.seat=-1;
}catch(e){pass=false;out.push('ERR '+e.stack);}
return out.join('\n')+'\nPASS='+pass;})()
