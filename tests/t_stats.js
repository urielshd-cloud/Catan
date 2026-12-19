// Player stats (3.5): online games played and won. Run: node tests/run.js dev/index.html tests/t_stats.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
pushState=async()=>{};
localStorage.removeItem('catanStats');STATS.m=null;STATS.ok=false;
MP.uid='me';MP.ready=true;
const st=(phase,winner,t0)=>JSON.stringify({phase,winner,players:[],stats:{dice:[],prod:[],t0}});
const doc=(id,x)=>({id,data:()=>x});
const docs=[
  doc('AAAA',{order:['me','b'],state:st('over',0,1),at:10}),         // won
  doc('BBBB',{order:['a','me','c'],state:st('over',2,2),at:20}),     // lost
  doc('CCCC',{order:['me','b'],state:st('main',-1,3),at:30}),        // in progress: no
  doc('DDDD',{order:['me','me'],state:st('over',0,4),at:40}),        // one real player: no
  doc('EEEE',{order:['a','b'],state:st('over',0,5),at:50}),          // not mine: no
  doc('FFFF',{order:['me','b'],state:'{bad json "phase":"over"',at:60}), // broken: no
  doc('GGGG',{order:['me','b'],status:'lobby'}),                     // no state: no
  doc('HHHH',{order:['b','me'],state:{phase:'over',winner:1,stats:{t0:8}},at:70}), // object state, won
];
show('home');drawHome();
statsScan(docs);
let s=statsSum();
ok('counts only finished games with 2+ players',s.p===3,JSON.stringify(s));
ok('counts wins',s.w===2&&s.pct===67,JSON.stringify(s));
ok('home line shows',!$('#homeStats').hidden&&$('#homeStats').textContent==='📊 3 משחקים · 2 ניצחונות (67%)',$('#homeStats').textContent);
statsScan(docs);ok('same games not counted twice',statsSum().p===3);
ok('kept on device',JSON.parse(localStorage.getItem('catanStats')).u==='me');
// rematch in the same room: new game start time = a new game
statsScan([doc('AAAA',{order:['me','b'],state:st('over',1,99),at:90})]);
ok('rematch in same room counted as a new game',statsSum().p===4&&statsSum().w===2,JSON.stringify(statsSum()));
// another player id on this device sees its own count only
MP.uid='other';statsScan([]);ok('other player id starts at zero',statsSum().p===0&&$('#homeStats').textContent.includes('עוד אין משחקים'),$('#homeStats').textContent);
MP.uid='me';STATS.m=null;ok('back to my id restores count',statsSum().p===4);
// settings page shows it
$('#homeSet').click();ok('settings shows stats',$('#setBody').innerHTML.includes('הסטטיסטיקה שלי')&&$('#setStats').textContent.includes('4 משחקים'),$('#setStats')&&$('#setStats').textContent);
$('#setBack').click();
// a game that ends on this device is recorded at once
T.start(2);MP.on=true;MP.spect=false;MP.code='ZZZZ';MP.order=['b','me'];MP.seat=1;
G.turn=1;const pl=G.players[1];WIN_VP=2;checkWin();await wait(20);
ok('game won on this device recorded',statsSum().p===5&&statsSum().w===3,JSON.stringify(statsSum()));
showWin();ok('showing the win again does not add',statsSum().p===5);
// spectators and one-device games don't count
MP.on=false;MP.seat=-1;MH.rematch&&MH.rematch();G.phase='over';G.winner=0;statsEnded();ok('local game not counted',statsSum().p===5);
MP.on=true;MP.spect=true;MP.seat=-1;MP.code='YYYY';statsEnded();ok('spectator not counted',statsSum().p===5);
MP.on=false;MP.spect=false;
}catch(e){out.push('ERR '+e.stack);pass=false;}return out.join('\n')+'\nPASS='+pass;})();
