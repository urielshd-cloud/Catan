// Card explanations (v1.7): tapping a special card in hand shows what it does, any time, and never plays it out of turn.
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
pushState=async()=>{};
const tapHand=sel=>{const c=document.querySelector('#hand '+sel);if(c)c.dispatchEvent(new MouseEvent('click',{bubbles:true}));return !!c;};
const mbox=()=>$('#mbox').textContent, playBtn=()=>document.querySelector('#mbox [data-do="playProg"],#mbox [data-do="playDev"]');

// A. C&K online, not my turn: progress card opens read-only info, no play button, state unchanged
T.start(3,{ck:true});G.phase='main';G.turn=0;closeModal();
G.players[1].prog=['medicine','sabotage'];MP.on=true;MP.seat=1;render();
const before=JSON.stringify(G.players[1].prog);
ok('card shown in my hand',tapHand('[data-prog="medicine"]'));
ok('info opens off-turn',!$('#modal').hidden&&mbox().includes('רפואה')&&mbox().includes('שדרג יישוב לעיר'));
ok('says when to play',mbox().includes('משחקים בתור שלך'));
ok('no play button off-turn',!playBtn());
MH.mclose();ok('nothing changed',JSON.stringify(G.players[1].prog)===before&&G.turn===0&&G.phase==='main');

// B. my turn, main phase: info has a play button
MP.seat=0;G.players[0].prog=['crane'];render();
tapHand('[data-prog="crane"]');ok('my turn shows play',!!playBtn()&&mbox().includes('מנוף'));
MH.mclose();
// alchemy in main phase: explained, but no play button (only before the roll)
G.players[0].prog=['alchemy'];render();tapHand('[data-prog="alchemy"]');
ok('alchemy explained, not playable after roll',mbox().includes('לפני גלגול')&&!playBtn());MH.mclose();

// C. keep-4 discard: each card shows its text; tap selects, confirm discards the chosen one
G.players[1].prog=['medicine','sabotage','crane','mining','wedding'];MP.seat=1;
G.phase='ask';G.askq=[{pi:1,k:'ptrim'}];closeModal();askOpen();
ok('discard list shows descriptions',mbox().includes('שדרג יישוב לעיר')&&mbox().includes('חבלה')&&mbox().includes('2 אבן על כל הר'));
const conf=()=>document.querySelector('#mbox [data-do="askTrim"]');
ok('confirm disabled until chosen',conf().disabled&&G.players[1].prog.length===5);
document.querySelector('#mbox [data-do="askTrimSel"][data-j="3"]').click();
ok('choice highlighted, still 5 cards',document.querySelector('#mbox .pci.on')&&G.players[1].prog.length===5&&conf().textContent.includes('כרייה'));
conf().click();ok('chosen card discarded',G.players[1].prog.length===4&&!G.players[1].prog.includes('mining'));

// D. base game dev cards: off-turn info, bought-this-turn note, victory point note
MP.on=false;MP.seat=-1;T.start(3);G.phase='main';G.turn=0;closeModal();
MP.on=true;MP.seat=2;G.players[2].dev=[{t:'mono',no:0}];render();
tapHand('[data-dev="mono"]');ok('dev info off-turn',mbox().includes('מונופול')&&mbox().includes('כל השחקנים נותנים לך')&&!playBtn());MH.mclose();
MP.seat=0;G.players[0].dev=[{t:'knight',no:G.turnNo},{t:'vp',no:0}];G.devPlayed=false;render();
tapHand('[data-dev="knight"]');ok('bought this turn: no play, says next turn',!playBtn()&&mbox().includes('מהתור הבא'));MH.mclose();
tapHand('[data-dev="vp"]');ok('vp: not played',!playBtn()&&mbox().includes('לא משחקים'));MH.mclose();
G.players[0].dev=[{t:'roadb',no:0}];render();tapHand('[data-dev="roadb"]');ok('playable dev has play button',!!playBtn());
playBtn().click();ok('play still works',G.devPlayed&&G.players[0].dev.length===0);

// E. help lists all progress cards
openHelp();ok('help lists progress cards',mbox().includes('קלפי התקדמות')&&mbox().includes('נפחות')&&mbox().includes('דמי גילדה'));closeModal();
}catch(e){out.push('ERR '+e.message);pass=false;}
return out.join('\n')+'\nPASS='+pass;})()
