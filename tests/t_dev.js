// Developer tools of the test (dev) build. On the live index.html it checks that none of it is there.
// Run: node tests/run.js dev/index.html tests/t_dev.js   (and on index.html for the "nothing leaked" check)
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x?' ('+x+')':''));if(!c)pass=false;};
try{
if(!window.DEVBUILD){
  ok('live: no dev badge',!document.getElementById('devBadge'));
  ok('live: no dev tools object',typeof window.DEVT==='undefined');
  ok('live: no dev gate',!document.getElementById('devGate'));
  ok('live: storage keys not prefixed',(()=>{localStorage.setItem('zz','1');const r=Object.keys(localStorage).includes('zz');localStorage.removeItem('zz');return r;})());
  return out.join(' | ')+' | PASS='+pass;
}
const D=window.DEVT;
const openP=()=>{if(!D.open)document.getElementById('devBadge').click();};
const click=s=>{const e=document.querySelector(s);if(!e)throw new Error('missing '+s);e.click();};
ok('dev badge shown',!!document.getElementById('devBadge'));
localStorage.setItem('zz','1');
ok('device settings kept apart (dev: prefix)',Object.keys(localStorage).includes('dev:zz')&&localStorage.getItem('zz')==='1');
localStorage.removeItem('zz');
// panel opens from the badge, also on the home screen
openP();
ok('panel opens',!!document.getElementById('devPanel')&&D.open);
// quick game with setup skipped
click('#devPanel [data-dv="skipq"]');
click('#devPanel [data-dv="q"][data-n="3"]');
ok('quick game started and setup skipped',G&&G.players.length===3&&G.phase==='roll'&&G.players.every(p=>p.settle.length===2),G&&G.phase);
// chosen dice
D.next=[2,3];rollDice();
ok('next roll uses the chosen dice',G.dice[0]+G.dice[1]===5);
G.phase='roll';rollDice();
ok('only the next roll is fixed',D.next===null);
// give resources from the panel, then undo
openP();
const f0=G.players[1].res.forest;
click('#devPanel [data-dv="g"][data-p="1"][data-r="forest"]');
ok('tap adds one card',G.players[1].res.forest===f0+1);
click('#devPanel [data-dv="undo"]');
ok('undo goes back one step',G.players[1].res.forest===f0,G.players[1].res.forest+' vs '+f0);
// export, change, import
G.phase='main';render();
click('#devPanel [data-dv="exp"]');
const saved=document.getElementById('devTxt').value;
ok('export gives the game state',saved.includes('"state"')&&saved.length>500);
const turn0=G.turn;T.give(0,{mountains:9});render();
openP();document.getElementById('devTxt').value=saved;click('#devPanel [data-dv="imp"]');
ok('import brings the saved state back',G.players[0].res.mountains<9&&G.turn===turn0&&!$('#game').hidden);
// force end of turn
const t1=G.turn;G.phase='main';openP();click('#devPanel [data-dv="end"]');
ok('turn ends from the panel',G.turn!==t1&&G.phase==='roll',G.turn+' '+G.phase);
// give a development card that can be played now
openP();const sel1=document.querySelector('#devPanel [data-dv="gp"]');sel1.value='0';
document.querySelector('#devPanel [data-dv="dt"]').value='knight';click('#devPanel [data-dv="gd"]');
ok('dev card given and playable this turn',G.players[0].dev.some(c=>c.t==='knight'&&c.no<G.turnNo));
// Cities & Knights: event die choice and barbarians now
openP();click('#devPanel [data-dv="q"][data-n="4"][data-o=\'{"ck":1}\']');
ok('C&K quick game',G.ck&&G.phase==='roll');
D.ev=3;D.next=[1,2];rollDice();
ok('event die forced',G.ev===3);
G.phase='main';openP();click('#devPanel [data-dv="barbnear"]');
ok('barbarian ship one step before attack',G.ck.barb===6);
click('#devPanel [data-dv="barb"]');
ok('barbarians attack now',G.ck.barb===0&&G.ck.robOn===true&&G.log.some(l=>l.includes('הברברים תקפו')));
// Barbarian Attack scenario: attack from the panel
click('#devPanel [data-dv="q"][data-n="4"][data-o=\'{"ba":1}\']');
G.phase='main';const b0=G.ba.b.reduce((a,b)=>a+b,0);openP();click('#devPanel [data-dv="barb"]');
ok('BA attack from the panel adds barbarians',G.ba.b.reduce((a,b)=>a+b,0)>b0);
// online: control every seat from one device
const realPush=pushState;let pushes=0;pushState=async()=>{pushes++;};
MP.on=true;MP.seat=0;MP.code='TEST';G.phase='main';G.turn=2;D.follow=true;render();
ok('follow mode sits in the acting seat',MP.seat===2);
G.turn=3;render();ok('follow mode moves with the turn',MP.seat===3);
D.follow=false;MP.on=false;MP.seat=-1;pushState=realPush;
// no notifications to friends from the test build
ok('friend notifications disabled',String(pushAnnounce).replace(/\s/g,'')==='function(){}');
openP();click('#devPanel [data-dv="close"]');
ok('panel closes',!document.getElementById('devPanel'));
}catch(e){out.push('ERR '+e.stack);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
