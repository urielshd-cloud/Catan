// 2.9 fixes for Barbarian Attack: a waiting card can't be left by building or trading; a knight activated this turn can't go 5 paths or push;
// combined-mode card texts; improvements button with only conquered cities; what's new after a small fix release.
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x!==undefined?' ('+x+')':''));if(!c)pass=false;};
try{
const fresh=(n,o)=>{window.baRoll=null;window.baDie=null;window.nextEv=null;T.start(n||3,Object.assign({ba:true,win:12},o||{}));G.phase='main';G.turn=0;G.root=0;closeModal();render();};
const btn=a=>document.querySelector(`#acts [data-act="${a}"]`);
// 1. waiting card blocks build and trade
fresh();G.ba.deck=['kh'];T.give(0,{pasture:1,fields:1,mountains:1,forest:5,hills:5});buyDev();closeModal();render();
ok('card waits',G.ba.pend==='kh'&&G.mode==='bkh');
ok('build and trade buttons disabled while a card waits',btn('build').disabled&&btn('trade').disabled);
startBuild('road');openTradePanel();toggleBuild();
ok('build/trade calls do nothing while a card waits',G.mode==='bkh'&&!TR.open&&$('#sheet').hidden);
G.mode=null;render();ok('render puts the turn back on the card',G.mode==='bkh');
const ce=[...G._ce].find(e=>!baKAt(e));sel={kind:'e',id:ce};confirmMove();render();
ok('card done, build and trade open again',G.ba.pend===null&&!btn('build').disabled&&!btn('trade').disabled&&!btn('end').disabled);
// treason: barbarians conserved even if something clears the mode
fresh();G.ba.deck=['tr'];T.give(0,{pasture:1,fields:1,mountains:1});const tot=()=>G.ba.b.reduce((a,b)=>a+b,0)+G.ba.sup+G.players.reduce((a,p)=>a+(p.pr||0),0);
const t0=tot();buyDev();closeModal();render();const src=[...targets().h][0];sel={kind:'h',id:src};confirmMove();G.mode=null;render();
ok('treason keeps its mode after a stray clear',G.mode==='btr');
// 2. C&K: knight activated this turn
fresh(4,{ck:true,win:13});G.ba.b=G.hexes.map(()=>0);G.ck.kn=[];G.ba.nid=50;
const a0=G.edges.findIndex((e,i)=>!G._ce.has(i)&&G._ea[i].length===4),a1=G._ea[a0].find(i=>!G._ce.has(i));
G.ck.kn=[{id:1,v:-1,e:a0,o:0,l:2,a:false,n:false,p:false},{id:2,v:-1,e:a1,o:1,l:1,a:false,n:false,p:false}];
T.clr(0);T.give(0,{fields:1});openKnightSheet(a0);knAction('act');closeModal();
endTurn();baPickKnight(1);let mt=[...targets().e],R=baReach(G.ck.kn[0]);
ok('knight activated this turn: no push, no 5 paths, still up to 3',!mt.includes(a1)&&!mt.some(e=>R.get(e)>3)&&mt.length>0,mt.length);
fresh(4,{ck:true,win:13});G.ba.b=G.hexes.map(()=>0);G.ba.nid=50;
G.ck.kn=[{id:1,v:-1,e:a0,o:0,l:2,a:true,n:false,p:false},{id:2,v:-1,e:a1,o:1,l:1,a:false,n:false,p:false}];
endTurn();baPickKnight(1);mt=[...targets().e];R=baReach(G.ck.kn[0]);
ok('knight active from before: push and 5 paths',mt.includes(a1)&&mt.some(e=>R.get(e)>3));
// 3. texts
ok('combined mode: changed card texts',pcText('intrigue').includes('אסירים')&&pcText('invention').includes('השחורים')&&pcText('taxation').includes('לא כבושים')&&pcText('treason').includes('באותו מקום')&&pcText('merchant').includes('נכבש'));
ok('help names the combined rules',baHelp().includes('מטרופולין לא נכבש')&&baHelp().includes('הופעל באותו תור'));
const g=G;G=null;ok('plain C&K texts unchanged',pcText('intrigue')===PC.intrigue[3]);G=g;
// 4. improvements button with only conquered cities
G.phase='main';G.turn=0;const p=G.players[0];T.give(0,{paper:5,cloth:5,coin:5});
G.verts.forEach(v=>{if(v.owner===0&&v.city)v.city=false;});
const cv=G.verts.findIndex(v=>v.hex.length>0&&v.hex.every(h=>G.ba.coast.includes(h.ix)));G.verts[cv].owner=0;G.verts[cv].city=true;
ok('improvements button on with a free city',impOK(p));
G.verts[cv].hex.forEach(h=>{G.ba.b[h.ix]=3;});
ok('improvements button off when every city is conquered',baVCq(cv)&&!impOK(p));
// 5. what's new: nothing again on the same version; every missed big update in one window
localStorage.setItem('catanSeenVer',APP_VERSION);G=null;closeModal();show('home');whatsNew();
ok('already saw '+APP_VERSION+': no popup',!M);
localStorage.setItem('catanSeenVer','2.9');closeModal();whatsNew();
ok('missed 3.0 only: sees 3.0, not 2.8',M&&$('#mbox').innerHTML.includes('3.0')&&!$('#mbox').innerHTML.includes('2.8'));closeModal();whatsNew();ok('then not again',!M);
localStorage.setItem('catanSeenVer','2.7');closeModal();whatsNew();
const mb=M?$('#mbox').innerHTML:'';ok('missed 2.8 and 3.0: both in one window, newest first',mb.includes('3.0')&&mb.includes('2.8')&&mb.indexOf('3.0')<mb.indexOf('2.8'));closeModal();whatsNew();ok('then not again (2)',!M);
}catch(e){out.push('ERR '+e.stack);pass=false;}
return out.join('\n')+'\nPASS='+pass;})()
