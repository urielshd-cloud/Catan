// Espionage (v1.9): tapping a card only shows what it does; the confirm button takes it.
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
pushState=async()=>{};
const mbox=()=>$('#mbox').textContent,q=s=>document.querySelector('#mbox '+s);
T.start(3,{ck:true});G.phase='main';G.turn=0;closeModal();
const p=G.players[0],o=G.players[1];p.prog=['espionage'];o.prog=['medicine','sabotage'];G.players[2].prog=[];render();
playProg('espionage');
q('[data-do="pk"][data-v="1"]').click();
ok('opens the other player cards',mbox().includes('ריגול')&&mbox().includes('רפואה')&&mbox().includes('חבלה'));
ok('take disabled before choosing',q('.primary[data-do="spyTake"]').disabled);
q('[data-do="spySel"][data-j="1"]').click();
ok('tap shows the text, takes nothing',mbox().includes('שחקנים עם נקודות כמוך')&&o.prog.length===2&&p.prog.includes('espionage'));
ok('confirm names the card',q('.primary[data-do="spyTake"]').textContent.includes('חבלה'));
q('[data-do="spySel"][data-j="0"]').click();
ok('can switch choice',q('.primary[data-do="spyTake"]').textContent.includes('רפואה')&&mbox().includes('שדרג יישוב לעיר'));
q('.primary[data-do="spyTake"]').click();
ok('confirm takes the chosen card',p.prog.join()==='medicine'&&o.prog.join()==='sabotage'&&$('#modal').hidden);
// take nothing
p.prog=['espionage'];render();playProg('espionage');q('[data-do="pk"][data-v="1"]').click();
q('.ghost2[data-do="spyTake"]').click();ok('take nothing still works',p.prog.length===0&&o.prog.join()==='sabotage');
}catch(e){out.push('ERR '+e.message);pass=false;}
return out.join('\n')+'\nPASS='+pass;})()
