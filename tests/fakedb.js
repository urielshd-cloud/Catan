// Tiny in-memory stand-in for the Firestore calls the walkie-talkie uses (doc/collection/where/onSnapshot/runTransaction).
// Used by t_walkie.js (inside the page) and e2e_walkie.js (shared by two pages).
function makeFakeDb(opts){
  opts=opts||{};
  const store=new Map(),subs=[];const log=[];
  const TS={__ts:1};
  const fix=d=>{const o={};for(const k in d)o[k]=d[k]===TS?{ms:Date.now(),toMillis(){return this.ms;}}:d[k];return o;};
  const snapDoc=p=>{const d=store.get(p);return {id:p.split('/').pop(),exists:!!d,data:()=>d?{...d}:undefined,ref:ref(p),metadata:{hasPendingWrites:false}};};
  const inColl=(p,c)=>p.startsWith(c+'/')&&!p.slice(c.length+1).includes('/');
  const match=(p,s)=>{if(!inColl(p,s.coll))return false;const d=store.get(p);return s.w.every(([f,o,v])=>d&&(o==='=='?d[f]===v:o==='>'?d[f]>v:false));};
  const qsnap=s=>{const docs=[...store.keys()].filter(p=>match(p,s)).map(snapDoc);const prev=s.prev||new Map();const ch=[];
    docs.forEach(d=>{const j=JSON.stringify(d.data());if(!prev.has(d.id))ch.push({type:'added',doc:d});else if(prev.get(d.id)!==j)ch.push({type:'modified',doc:d});});
    s.prev=new Map(docs.map(d=>[d.id,JSON.stringify(d.data())]));return {docs,docChanges:()=>ch,size:docs.length};};
  const fire=p=>setTimeout(()=>subs.slice().forEach(s=>{if(s.dead)return;if(s.doc){if(s.doc===p)s.cb(snapDoc(p));}else{const before=s.prev&&s.prev.has(p.split('/').pop());if(match(p,s)||before)s.cb(qsnap(s));}}),opts.delay||5);
  const write=(p,d)=>{if(opts.fail&&opts.fail(p,d))throw new Error('denied');store.set(p,fix(d));log.push(['set',p,store.get(p)]);fire(p);};
  const del=p=>{store.delete(p);log.push(['del',p]);fire(p);};
  function ref(p){return {path:p,id:p.split('/').pop(),
    set:async d=>write(p,d),update:async d=>write(p,{...(store.get(p)||{}),...d}),delete:async()=>del(p),get:async()=>snapDoc(p),
    onSnapshot(cb){const s={doc:p,cb};subs.push(s);setTimeout(()=>!s.dead&&cb(snapDoc(p)),1);return ()=>{s.dead=true;};}};}
  function coll(c,w){return {where:(f,o,v)=>coll(c,[...(w||[]),[f,o,v]]),orderBy:()=>coll(c,w),limitToLast:()=>coll(c,w),
    add:async d=>{const p=c+'/'+Math.random().toString(36).slice(2);write(p,d);return ref(p);},
    get:async()=>qsnap({coll:c,w:w||[]}),
    onSnapshot(cb){const s={coll:c,w:w||[],cb};subs.push(s);setTimeout(()=>!s.dead&&cb(qsnap(s)),1);return ()=>{s.dead=true;};}};}
  const db={doc:ref,collection:c=>coll(c,[]),
    async tx(fn){const sets=[];const r=await fn({get:async r=>snapDoc(r.path),set:(r,d)=>sets.push([r.path,d])});sets.forEach(([p,d])=>write(p,d));return r;}};
  return {db,store,log,TS,subs};
}
if(typeof module!=='undefined')module.exports=makeFakeDb;
