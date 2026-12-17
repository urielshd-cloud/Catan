// C&K: each player's panel shows how many progress cards of each color they hold, never which cards.
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
pushState=async()=>{};
T.start(4,{ck:true});G.phase='main';closeModal();
const P=G.players;
P[1].prog=['alchemy','crane','espionage','merchant'];// 2 green, 1 yellow, 1 blue
P[2].prog=[];P[3].prog=['irrigation'];render();
const cell=i=>document.querySelector(`.pc[data-pi="${i}"] .r1 .st:nth-child(2)`);
const pills=i=>[...cell(i).querySelectorAll('.pgs i')].map(e=>[e.className,e.textContent]);
const exp=i=>{const c={science:0,trade:0,politics:0};G.players[i].prog.forEach(id=>c[PC[id][0]]++);return ['science','trade','politics'].filter(k=>c[k]).map(k=>['pg-'+k,String(c[k])]);};
ok('player 1 pills match colors',JSON.stringify(pills(1))===JSON.stringify(exp(1)),JSON.stringify(pills(1)));
ok('player 3 one green pill',JSON.stringify(pills(3))===JSON.stringify([['pg-science','1']]));
ok('no cards shows 0',cell(2).textContent.trim()==='0'&&!cell(2).querySelector('.pgs'));
const names=Object.values(PC).map(v=>v[1]);
const panelTxt=$('#players').textContent+[...document.querySelectorAll('#players [title]')].map(e=>e.title).join(' ');
ok('no card names in panels',!names.some(n=>panelTxt.includes(n)));
// live: after a sync the counts follow the new state
const s=snap();const o=JSON.parse(JSON.stringify(s));
P[1].prog.push('irrigation');render();ok('local draw updates',pills(1).find(x=>x[0]==='pg-science')[1]==String(exp(1).find(x=>x[0]==='pg-science')[1]));
loadState(s);render();ok('state from sync renders',JSON.stringify(pills(1))===JSON.stringify(exp(1))&&G.players[1].prog.length===4,JSON.stringify(pills(1)));
// info popup lists all three colors, no names
const P1=G.players[1];ckInfo(1);const mt=document.querySelector('#modal, .modal, #sheet')?document.body.textContent:'';
const pop=[...document.querySelectorAll('.pgs.pgr i')].map(e=>e.textContent);
ok('popup shows three colors',pop.length===3,pop.join('|'));
ok('popup has no card names',!names.some(n=>pop.join(' ').includes(n)));
closeModal();M=null;
// state shape unchanged (no new fields)
ok('no new state fields',Object.keys(P1).every(k=>!k.startsWith('pg'))&&Array.isArray(P1.prog));
// base game unaffected
T.start(3,{});G.phase='main';closeModal();render();ok('base game still renders',!!document.querySelector('.pc')&&!document.querySelector('#players .pgs'));
}catch(e){pass=false;out.push('ERR '+e.stack);}
return out.join('\n')+'\nPASS='+pass;})()
