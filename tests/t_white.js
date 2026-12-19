// White player colour in pink's place (v3.4): dark writing on its panel, saved games keep their colours.
// Run: node tests/run.js dev/index.html tests/t_white.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
ok('white is a colour and pink is gone',COLORS.length===6&&lightCol(COLORS[5])&&!COLORS.includes('#e0509a'));
ok('only white counts as light',COLORS.filter(lightCol).length===1);
T.start(6,{});closeModal();render();
ok('sixth player is white',G.players[5].color===COLORS[5]);
const pn=[...document.querySelectorAll('.pc .pn')];
ok('white panel gets dark writing, others do not',pn.filter(e=>e.classList.contains('lt')).length===1);
ok('lobby seat 5 maps to white',COLORS[seatCols([{c:5}])[0]]===COLORS[5]);
T.start(3,{});G.players[1].color='#e0509a';const s=snap();loadState(s);
ok('a game saved with pink keeps pink',G.players[1].color==='#e0509a');
}catch(e){out.push('ERR '+e.message);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
