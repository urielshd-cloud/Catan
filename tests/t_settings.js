// Settings page and version (v1.4). Run: node tests/run.js index.html tests/t_settings.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const vis=id=>!$('#'+id).hidden;
const realPush=pushState;pushState=async()=>{};
let wl={req:0,rel:0};
Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async()=>{wl.req++;return {release:async()=>{wl.rel++;},addEventListener(){}};}}});

// A. version
ok('version constant is N.x (after 1.0)',/^\d+\.\d$/.test(APP_VERSION)&&parseFloat(APP_VERSION)>1.0,APP_VERSION);
ok('version on home screen',$('#homeVer').textContent.trim()==='גרסה '+APP_VERSION,$('#homeVer').textContent);

// B. open from home, contents, back
show('home');$('#homeSet').click();
ok('settings opens from home',vis('settings')&&!vis('home'));
const body=$('#setBody').innerHTML;
ok('version on settings page',$('#setVer').textContent.includes('גרסה '+APP_VERSION));
ok('all sections there',['השם שלי','צלילים ורטט','התראות','משחק','עזרה ונתונים'].every(t=>body.includes(t)));
ok('all switches there',['[data-s="snd"]','[data-pref="vib"]','[data-s="vm"]','[data-s="notif"]','[data-pref="confirmEnd"]','[data-pref="anim"]','[data-pref="wake"]'].every(q=>document.querySelector('#setBody '+q)));
ok('reload button from home',!!document.querySelector('#setBody [data-s="reload"]'));
ok('no game rules from home',!body.includes('החוקים של המשחק הזה'));
ok('switches have aria',[...document.querySelectorAll('#setBody .sw')].every(b=>b.getAttribute('role')==='switch'&&b.hasAttribute('aria-checked')));
ok('no notifications in this browser: switch off and explained',document.querySelector('#setBody [data-s="notif"]').disabled&&body.includes('לא תומך בהתראות'));
$('#setBack').click();ok('back goes home',vis('home')&&!vis('settings'));

// C. name
$('#homeSet').click();const ni=$('#setName');ni.value='  דנה<b>  ';ni.dispatchEvent(new Event('input',{bubbles:true}));
ok('name saved and copied to home box',localStorage.getItem('catanName')==='דנהb'&&$('#myNameIn').value==='דנהb',localStorage.getItem('catanName'));

// D. sound
const snd0=SND.on;document.querySelector('#setBody [data-s="snd"]').click();
ok('sound switch',SND.on===!snd0&&localStorage.getItem('catanSnd')===(SND.on?'1':'0')&&$('#sndBtn').textContent===(SND.on?'🔔':'🔕'));
ok('switch redrawn',document.querySelector('#setBody [data-s="snd"]').classList.contains('on')===SND.on);
document.querySelector('#setBody [data-s="snd"]').click();ok('sound back',SND.on===snd0);
// in-game bell button still updates the same setting
$('#sndBtn').click();ok('game bell and settings share one value',localStorage.getItem('catanSnd')===(SND.on?'1':'0'));$('#sndBtn').click();

// E. voice
const vm0=VM.mute;document.querySelector('#setBody [data-s="vm"]').click();
ok('voice auto-play switch',VM.mute===!vm0&&localStorage.getItem('catanVmMute')===(VM.mute?'1':'0'));
document.querySelector('#setBody [data-s="vm"]').click();

// F. vibration
T.start(3);MP.on=true;MP.seat=0;MP.uid='u0';G.turn=0;G.phase='roll';window.__vib.length=0;SND.tk=undefined;sndWatch();
ok('vibrates when my turn starts',window.__vib.length===1,JSON.stringify(window.__vib));
show('home');$('#homeSet').click();document.querySelector('#setBody [data-pref="vib"]').click();
ok('vibration off saved',PREF.vib===false&&JSON.parse(localStorage.getItem('catanPrefs')).vib===false);
window.__vib.length=0;SND.tk=undefined;sndWatch();ok('no vibration when off',window.__vib.length===0);
document.querySelector('#setBody [data-pref="vib"]').click();ok('vibration back on',PREF.vib===true);
MP.on=false;MP.seat=-1;

// G. animations
document.querySelector('#setBody [data-pref="anim"]').click();
ok('animations off saved',PREF.anim===false&&JSON.parse(localStorage.getItem('catanPrefs')).anim===false&&document.body.classList.contains('noanim'));
T.start(3);G.phase='roll';G.turn=0;G.dice=null;doRoll();
ok('dice roll at once without animation',!rolling&&!!G.dice&&G.phase!=='roll',G.phase);
let flown=0;const oa=Element.prototype.animate;Element.prototype.animate=function(){flown++;return oa.apply(this,arguments);};
const fl0=document.querySelectorAll('.fly').length;flyCard('forest',[0,0],[50,50],0);ok('no flying cards',flown===0&&document.querySelectorAll('.fly').length===fl0,flown+' '+fl0);
show('home');$('#homeSet').click();document.querySelector('#setBody [data-pref="anim"]').click();
ok('animations back on',PREF.anim===true&&!document.body.classList.contains('noanim'));
T.start(3);G.phase='roll';G.turn=0;G.dice=null;doRoll();ok('dice tumble when on',rolling===true);await wait(800);ok('roll finishes',!rolling&&!!G.dice);
Element.prototype.animate=oa;

// H. confirm before ending turn
const endBtn=()=>document.querySelector('#acts [data-act="end"]');
T.start(3);G.phase='main';G.turn=0;closeModal();render();endBtn().click();ok('ends at once by default',G.turn!==0||G.phase!=='main');
PREF.confirmEnd=true;T.start(3);G.phase='main';G.turn=0;closeModal();render();
endBtn().click();ok('asks before ending',!$('#modal').hidden&&$('#mbox').textContent.includes('לסיים את התור')&&G.turn===0&&G.phase==='main');
document.querySelector('[data-do="mclose"]').click();ok('cancel keeps the turn',$('#modal').hidden&&G.turn===0&&G.phase==='main');
endBtn().click();document.querySelector('[data-do="endYes"]').click();ok('yes ends the turn',$('#modal').hidden&&G.turn===1&&G.phase==='roll',G.turn+' '+G.phase);
PREF.confirmEnd=false;

// I. from inside a game
T.start(3);G.phase='main';G.turn=0;closeModal();render();
$('#gear').click();ok('game menu has settings',!!document.querySelector('[data-do="openSet"]'));
document.querySelector('[data-do="openSet"]').click();
ok('settings opens from game',vis('settings')&&!vis('game')&&$('#modal').hidden);
ok('game rules shown',$('#setBody').textContent.includes('החוקים של המשחק הזה')&&$('#setBody').textContent.includes(String(WIN_VP)));
ok('no reload inside a game',!document.querySelector('#setBody [data-s="reload"]'));
document.querySelector('#setBody [data-s="help"]').click();ok('help opens over settings',!$('#modal').hidden&&$('#mbox').textContent.includes('איך משחקים'));closeModal();
$('#setBack').click();ok('back returns to the same game',vis('game')&&!vis('settings')&&G.turn===0&&G.phase==='main');

// J. keep screen awake
wl={req:0,rel:0};document.querySelector('#gear').click();document.querySelector('[data-do="openSet"]').click();
document.querySelector('#setBody [data-pref="wake"]').click();await wait(30);
ok('screen lock taken in a game',PREF.wake&&wl.req===1&&!!WAKE.s,JSON.stringify(wl));
$('#setBack').click();await wait(30);ok('kept while back in game',wl.req===1&&wl.rel===0&&!!WAKE.s);
show('home');await wait(30);ok('released on home screen',wl.rel===1&&!WAKE.s);
show('game');await wait(30);ok('taken again in game',wl.req===2);
PREF.wake=false;prefSave();await wakeSync();ok('released when switched off',wl.rel===2&&!WAKE.s);

// K. clear local data
show('home');localStorage.setItem('catanRoom','ABCD');localStorage.setItem('otherApp','x');
$('#homeSet').click();document.querySelector('#setBody [data-s="clear"]').click();
ok('asks before clearing',!$('#modal').hidden&&$('#mbox').textContent.includes('למחוק את הנתונים'));
document.querySelector('[data-do="mclose"]').click();ok('cancel keeps data',localStorage.getItem('catanRoom')==='ABCD');
document.querySelector('#setBody [data-s="clear"]').click();document.querySelector('[data-do="clearLocal"]').click();
const left=[];for(let i=0;i<localStorage.length;i++)left.push(localStorage.key(i));
ok('only this game\'s data cleared',!left.some(k=>k.startsWith('catan'))&&localStorage.getItem('otherApp')==='x',left.join());

// L. preferences read safely
ok('defaults',JSON.stringify(PREF_DEF)==='{"vib":true,"anim":true,"confirmEnd":false,"wake":false}');
pushState=realPush;
}catch(e){out.push('ERR '+String(e.stack).slice(0,400));pass=false;}
out.push('PASS='+pass);return out.join('\n');})()
