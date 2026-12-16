(()=>{T.start(3);const fresh=snap();G.phase='over';G.winner=0;const over=snap();
MP.on=true;MP.seat=1;MP.uid='u1';MP.order=['u0','u1','u2'];MP.host=false;MP.db={doc:()=>({set:async()=>{},update:async()=>{}}),collection:()=>({}),tx:async()=>{}};
applyRemote({state:over,rev:10});const a=!$('#modal').hidden&&M&&M.kind==='win'&&$('#mbox').innerHTML.includes('המארח יכול');
applyRemote({state:fresh,rev:11});const b=!(M&&M.kind==='win');
MP.on=false;MP.seat=-1;
return 'guest sees end screen w/o rematch btn='+a+' | win screen closes on rematch='+b+' | PASS='+(a&&b);})()
