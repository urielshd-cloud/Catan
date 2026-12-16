// Smoke: whole games run with animations off and "confirm before ending turn" on (the timer path skips the question).
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
const errs=[];window.addEventListener('error',e=>errs.push(String(e.message)));
const realPush=pushState;pushState=async()=>{};
PREF.anim=false;PREF.confirmEnd=true;applyPrefs();
for(const o of [{},{ck:true},{sf:'new'},{friendly:true}]){
  T.start(3,{...o,timer:30});let turns0=G.turnNo,stuck=0,last='';
  for(let i=0;i<400&&G.phase!=='over';i++){
    if(M&&M.kind!=='gold'){closeModal();}
    if(G.phase==='roll'||G.phase==='main'){G.dl={k:dkey(),t:Date.now()-1000};DL.next=0;tick();}
    else if(G.phase==='gold'){if(!M)askGold();autoGold();}
    else{try{proxyAct();}catch(e){errs.push('proxy '+e.message);}}
    const k=G.phase+G.turn+G.turnNo;if(k===last)stuck++;else stuck=0;last=k;if(stuck>5)break;
  }
  ok('game runs '+JSON.stringify(o),G.turnNo-turns0>=20&&stuck<=5,'turns '+(G.turnNo-turns0)+' phase '+G.phase);
}
ok('no page errors',errs.length===0,errs.slice(0,3).join(' | '));
PREF.anim=true;PREF.confirmEnd=false;applyPrefs();pushState=realPush;
}catch(e){out.push('ERR '+String(e.stack).slice(0,400));pass=false;}
out.push('PASS='+pass);return out.join('\n');})()
