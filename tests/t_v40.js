// 4.0: new look for the screens before the game. Checks that the parts the code relies on are still there and work.
// Run: node tests/run.js dev/index.html tests/t_v40.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra!==undefined&&extra!==''?' ('+extra+')':''));if(!c)pass=false;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
ok('V1 version 4.0 or later with 4.0 what\'s new',verCmp(APP_VERSION,'4.0')>=0&&!!WHATSNEW['4.0']&&WHATSNEW['4.0'].l.length>=3);
ok('V1 icons drawn for every tile',['base','castle','helmet','ship','islands','desert','globe','dice','scale','pin','eyeoff','robber','fair','two','lock','pass','logo'].every(k=>typeof ICO[k]==='string'&&ICO[k].startsWith('<svg')));
// home
show('home');
ok('H1 home keeps its buttons',['#homeSet','#homeHelp','#homeRefresh','#homeCreate','#homeJoin','#joinCode','#rejoin','#openGames','#homeLocal','#myNameIn','#homeVer'].every(q=>!!document.querySelector(q)));
ok('H1 logo and header icons drawn',!!document.querySelector('#homeLogo svg')&&!!document.querySelector('#homeSet svg')&&!!document.querySelector('#homeHelp svg'));
$('#myNameIn').value='דנה';$('#myNameIn').dispatchEvent(new window.Event('input',{bubbles:true}));
ok('H2 avatar shows the first letter of the name',$('#homeAv').textContent==='ד');
$('#myNameIn').value='';$('#myNameIn').dispatchEvent(new window.Event('input',{bubbles:true}));
ok('H2 avatar shows ? with no name',$('#homeAv').textContent==='?');
// room setup
S.mp=true;S.tab='mode';S.ck=false;S.sf='';S.ba=false;show('room');
ok('R1 three tabs with drawings',document.querySelectorAll('#room .tab svg').length===3);
ok('R1 seven mode tiles, base selected',document.querySelectorAll('#roomBody [data-m]').length===7&&document.querySelector('#roomBody [data-m="base"]').classList.contains('on'));
ok('R1 points to win on the tiles',/10 נק׳/.test(document.querySelector('#roomBody [data-m="base"]').textContent));
document.querySelector('#roomBody [data-m="ck"]').click();
ok('R2 tap on Cities & Knights selects it and the summary says so',S.ck&&document.querySelector('#roomBody [data-m="ck"]').getAttribute('aria-pressed')==='true'&&$('#roomSum').textContent.includes('ערים ואבירים'));
ok('R2 base no longer selected',!document.querySelector('#roomBody [data-m="base"]').classList.contains('on'));
document.querySelector('#roomBody [data-m="base"]').click();
document.querySelector('#room [data-tab="map"]').click();
ok('R3 map tab: three map tiles',document.querySelectorAll('#roomBody [data-mp]').length===3&&document.querySelector('#room [data-tab="map"]').getAttribute('aria-selected')==='true');
document.querySelector('#roomBody [data-mp="fair"]').click();ok('R3 balanced board picked',S.map==='fair'&&document.querySelector('#roomBody [data-mp="fair"]').classList.contains('on'));
S.map='r';
document.querySelector('#room [data-tab="set"]').click();
ok('R4 settings tab: five rule tiles with drawings',document.querySelectorAll('#roomBody [data-r]').length===5&&document.querySelectorAll('#roomBody [data-r] svg').length===5);
ok('R4 online room has private room, not pass screen',!!document.querySelector('#roomBody [data-r="priv"]')&&!document.querySelector('#roomBody [data-r="pass"]'));
S.timer=0;drawRoom();
ok('R5 timer off: minus disabled',document.querySelector('#roomBody [data-st="-1"]').disabled&&!document.querySelector('#roomBody [data-st="1"]').disabled);
document.querySelector('#roomBody [data-st="1"]').click();ok('R5 plus: 30 seconds',S.timer===30&&$('#roomBody .sv').textContent.includes('30'));
S.timer=180;drawRoom();ok('R5 at the longest timer plus is disabled',document.querySelector('#roomBody [data-st="1"]').disabled);
S.timer=0;drawRoom();
const w=$('#win');w.value='15';w.dispatchEvent(new window.Event('input',{bubbles:true}));
ok('R6 points slider sets the points and the number on the thumb',S.win===15&&$('#winv').textContent==='15');
ok('R6 slider fill follows',Math.abs(+w.parentNode.style.getPropertyValue('--f')-12/17)<.001,w.parentNode.style.getPropertyValue('--f'));
const l=$('#lim');l.value='9';l.dispatchEvent(new window.Event('input',{bubbles:true}));
ok('R6 discard limit slider',S.limit===9&&$('#limv').textContent==='9');
S.win=10;S.limit=7;
document.querySelector('#roomBody [data-r="friendly"]').click();ok('R7 rule tile toggles',S.friendly===true&&document.querySelector('#roomBody [data-r="friendly"]').classList.contains('on'));
ok('R7 summary counts special rules',/1 חוקים מיוחדים/.test($('#roomSum').textContent),$('#roomSum').textContent);
S.friendly=false;S.mp=false;drawRoom();ok('R8 local game: pass screen tile instead of private',!!document.querySelector('#roomBody [data-r="pass"]')&&$('#createRoom').textContent==='המשך');
S.tab='mode';
// lobby
S.players=[{name:'א'},{name:'ב'}];show('lobby');
ok('L1 player cards with colour, name and remove',document.querySelectorAll('#lobbyBody .plslot').length===2&&!!document.querySelector('#lobbyBody [data-lcol="1"]')&&!!document.querySelector('#lobbyBody [data-del="1"]'));
ok('L1 counter shows 2 of 6',document.querySelectorAll('#lobbyBody .cnt4 i.on').length===2&&document.querySelectorAll('#lobbyBody .cnt4 i').length===6);
$('#addp').click();ok('L2 add player',S.players.length===3&&document.querySelectorAll('#lobbyBody .plslot').length===3);
// settings
openSettings('home');ok('S1 settings sections have icons',document.querySelectorAll('#setBody .sset h2 svg').length>=5);
show('home');
// windows still open and close
{M=null;try{localStorage.setItem('catanSeenVer','3.9');}catch(e){}whatsNew();ok('W1 what\'s new 4.0 opens once',!$('#modal').hidden&&$('#mbox').textContent.includes('4.0'));closeModal();M=null;whatsNew();ok('W1 not again',$('#modal').hidden);}
}catch(e){out.push('ERR '+e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' '));pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
