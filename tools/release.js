#!/usr/bin/env node
// שחרור מגרסת הבדיקה לאתר הפתוח.
// קורא את dev/index.html, מוחק את כל הבלוקים של גרסת הבדיקה (<!--DEV:START--> ... <!--DEV:END-->),
// מחזיר את חיבור השרת הרגיל (שעטוף ב-<!--LIVEONLY ... LIVEONLY--> בגרסת הבדיקה), ובודק שלא נשאר שום שריד.
// שימוש (מתיקיית הריפו):
//   node tools/release.js           כותב את index.html של האתר הפתוח
//   node tools/release.js --check   רק בודק: האם index.html כבר זהה למה שהשחרור היה מייצר (יוצא עם 1 אם לא)
//   node tools/release.js --out x   כותב לקובץ אחר (לבדיקות)
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const args=process.argv.slice(2);
const devPath=path.join(root,'dev','index.html'),livePath=path.join(root,'index.html');
const outPath=args.includes('--out')?path.resolve(args[args.indexOf('--out')+1]):livePath;

function strip(src){
  let n=0;
  let out=src.replace(/<!--DEV:START-->[\s\S]*?<!--DEV:END-->\n?/g,()=>{n++;return '';});
  const a=(out.match(/<!--LIVEONLY\n/g)||[]).length,b=(out.match(/\nLIVEONLY-->/g)||[]).length;
  if(a!==1||b!==1)throw new Error('expected exactly one LIVEONLY block, found '+a+'/'+b);
  out=out.replace('<!--LIVEONLY\n','').replace('\nLIVEONLY-->','');
  const left=['DEV:START','DEV:END','DEVBUILD','DEVAUTH','DEVT','LIVEONLY','dev_rooms','devGate','devPanel','devBadge'].filter(w=>out.includes(w));
  if(left.length)throw new Error('dev leftovers in release: '+left.join(', '));
  if(!n)throw new Error('no DEV blocks found: is this really the dev build?');
  if(!/signInAnonymously/.test(out))throw new Error('live server connection missing');
  const v=(out.match(/const APP_VERSION='([0-9.]+)'/)||[])[1];
  if(!v)throw new Error('APP_VERSION missing');
  return {out,blocks:n,version:v};
}

const dev=fs.readFileSync(devPath,'utf8');
const r=strip(dev);
if(args.includes('--check')){
  const live=fs.existsSync(livePath)?fs.readFileSync(livePath,'utf8'):'';
  const liveV=(live.match(/const APP_VERSION='([0-9.]+)'/)||[])[1];
  if(live===r.out){console.log(`OK: index.html (live ${liveV}) is exactly the dev build ${r.version} without dev tools`);process.exit(0);}
  console.log(`DIFFERENT: live is ${liveV}, dev build is ${r.version}. Run "node tools/release.js" to release.`);process.exit(1);
}
fs.writeFileSync(outPath,r.out);
console.log(`released dev ${r.version} -> ${path.relative(root,outPath)} (${r.blocks} dev blocks removed, ${r.out.length} chars)`);
