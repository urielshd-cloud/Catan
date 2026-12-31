// Test runner: loads index.html in jsdom and runs each test file in the page. Usage (from repo root):
//   cd tests && npm install && cd .. && node tests/run.js index.html tests/t_*.js
// usage: node run.js <index.html> <test.js> [more tests...]
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const [,,html,...tests]=process.argv;
(async()=>{let allPass=true;
for(const tf of tests){
  const vc=new VirtualConsole();const errs=[];vc.on('jsdomError',e=>errs.push(String(e.message||e).slice(0,200)));
  const src=fs.readFileSync(html,'utf8').replace(/<script src="https:[^"]*"><\/script>/g,'');
  const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/Catan/',virtualConsole:vc,
    beforeParse(w){
      w.matchMedia=q=>({matches:false,media:q,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});
      w.Element.prototype.animate=function(){const a={onfinish:null,cancel(){}};setTimeout(()=>a.onfinish&&a.onfinish(),5);return a;};
      w.Element.prototype.scrollIntoView=function(){};
      w.__vib=[];w.navigator.vibrate=p=>{w.__vib.push(p);return true;};
    }});
  const w=dom.window;await new Promise(r=>setTimeout(r,200));
  w.eval(`window.T={start(n,o){o=o||{};nPlayers=n;names=Array.from({length:n},(_,i)=>'P'+i);CFG.ck=!!o.ck;CFG.sf=o.sf||'';CFG.ba=!!o.ba;CFG.duo=!!o.duo;CFG.friendly=!!o.friendly;CFG.balanced=!!o.balanced;CFG.timer=o.timer||0;if('pass' in o)CFG.pass=!!o.pass;if(o.map)CFG.map=o.map;WIN_VP=o.win||10;HAND_LIMIT=7;MP.on=false;MP.seat=-1;lastVps=[];lastKey='';rolling=false;PASS.seat=-1;newGame();show('game');render();
     if(o.raw)return;let g=0;while(G.phase==='harbor'&&g++<60){const s=[...targets().e];if(!s.length)break;sel={kind:'e',id:s[0]};confirmMove();}g=0;while(G.phase==='setup'&&g++<300){const t=targets();const k=G.stage==='settle'?'v':'e';const s=[...t[k]];if(!s.length)break;sel={kind:k,id:s[0]};confirmMove();if(G.phase==='gold'){let q=0;while(G.phase==='gold'&&q++<8){if(!M)askGold();autoGold();}}}closeModal();},
   give(i,o){for(const k in o)G.players[i].res[k]=(G.players[i].res[k]||0)+o[k];},
   clr(i){for(const k in G.players[i].res)G.players[i].res[k]=0;}};`);;
  try{w.eval(fs.readFileSync(require('path').join(__dirname,'fakedb.js'),'utf8'));}catch(e){}
  let out;try{out=await w.eval(fs.readFileSync(tf,'utf8'));}catch(e){out='ERR '+e.stack;}
  console.log('== '+tf+'\n'+out+(errs.length?'\n(page errors: '+errs.slice(0,5).join(' | ')+')':''));
  if(!/PASS=true/.test(String(out)))allPass=false;w.close();
}
console.log(allPass?'ALL PASS':'SOME FAILED');process.exit(allPass?0:1);})();
