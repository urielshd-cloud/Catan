// Push notifications (v1.2): settings switch, subscribe/unsubscribe with the server, room announcement, iPhone help, no ntfy.
// Run: node tests/run.js dev/index.html tests/t_push.js   (on index.html it is skipped until push is released)
(async()=>{const out=[];let pass=true;
if(typeof PUSH==='undefined')return 'skipped: push is in the test build (dev/index.html) and not released yet\nPASS=true';
try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const sw=()=>document.querySelector('#setBody [data-s="notif"]');
const setText=()=>$('#setBody').innerHTML;

// A. without a server address nothing changes
ok('version set',/^\d+\.\d$/.test(APP_VERSION));
ok('push off without server address',!pushCan()&&PUSH.url==='');
ok('no ntfy left',!document.documentElement.outerHTML.toLowerCase().includes('ntfy'));

// fake browser push support + fake server
const calls=[];let subState=null,perm='default',unsubs=0,subscribeArg=null;
const KEY='B'+'A'.repeat(86);
window.Notification=function(){};Notification.requestPermission=async()=>{perm='granted';return perm;};
Object.defineProperty(Notification,'permission',{get:()=>perm,configurable:true});
window.PushManager=function(){};
const fakeSub=()=>({endpoint:'https://fcm.googleapis.com/fcm/send/x1',toJSON(){return {endpoint:this.endpoint,keys:{p256dh:'P',auth:'A'}};},unsubscribe:async()=>{unsubs++;subState=null;return true;}});
const reg={pushManager:{getSubscription:async()=>subState,subscribe:async o=>{subscribeArg=o;subState=fakeSub();return subState;}}};
Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{register:async()=>reg,getRegistration:async()=>reg,ready:Promise.resolve(reg),addEventListener(){}}});
window.claude={use:async n=>n==='user'?{id:async()=>'me',me:async()=>({name:''}),token:async()=>'TOKEN123'}:null};
window.fetch=async(u,o={})=>{calls.push({u,o,body:o.body?JSON.parse(o.body):null});return {ok:true,status:200,json:async()=>u.endsWith('/vapid')?{key:KEY}:{ok:true}};};
PUSH.url='https://kliffcatan-push.test.workers.dev/';

// B. settings text and switching on
ok('push available',pushCan()&&!pushOn());
show('home');openSettings('home');
ok('settings explains push',setText().includes('גם כשהמשחק סגור')&&!sw().disabled,setText().match(/<small>[^<]*סגור[^<]*/)&&'');
sw().click();await wait(60);
const sub=calls.find(c=>c.u.endsWith('/sub'));
ok('permission asked and granted',perm==='granted');
ok('subscribed with the server key',subscribeArg&&subscribeArg.userVisibleOnly===true&&subscribeArg.applicationServerKey.length===65);
ok('subscription sent to server with sign-in',sub&&sub.u==='https://kliffcatan-push.test.workers.dev/sub'&&sub.o.headers.Authorization==='Bearer TOKEN123'&&sub.body.sub.endpoint.includes('fcm.googleapis.com'));
ok('switch on, both flags',pushOn()&&notifOn()&&localStorage.getItem('catanPushKey')===KEY);
ok('switch drawn on',sw().classList.contains('on'));
drawOpen();ok('home bell says phone alerts on',$('#openGames').innerHTML.includes('התראות לטלפון פעילות'));

// C. creating a room announces it, private rooms don't
const realEnter=enterRoom;enterRoom=async()=>{};MP.db={doc:()=>({set:async()=>{}})};
calls.length=0;S.priv=false;await createMpRoom();await wait(20);
const nt=calls.find(c=>c.u.endsWith('/notify'));
if(window.DEVBUILD)ok('test build never announces rooms',!nt);
else ok('room announced',nt&&/^[A-Z0-9]{5}$/.test(nt.body.code)&&nt.o.headers.Authorization==='Bearer TOKEN123');
calls.length=0;S.priv=true;await createMpRoom();await wait(20);
ok('private room not announced',!calls.some(c=>c.u.endsWith('/notify')));
S.priv=false;enterRoom=realEnter;

// D. daily refresh and lost subscription
calls.length=0;localStorage.setItem('catanPushAt','1');await pushRefresh();
ok('daily refresh re-sends subscription',calls.some(c=>c.u.endsWith('/sub')));
calls.length=0;await pushRefresh();ok('no refresh needed right after',!calls.some(c=>c.u.endsWith('/sub')));
subState=null;calls.length=0;await pushRefresh();ok('lost subscription is made again',subState&&calls.some(c=>c.u.endsWith('/sub')));

// E. switching off
calls.length=0;sw().click();await wait(60);
ok('unsubscribed at server',calls.some(c=>c.u.endsWith('/unsub')&&c.o.headers.Authorization==='Bearer TOKEN123'));
ok('unsubscribed in browser',unsubs>=1&&subState===null);
ok('switch off',!pushOn()&&!notifOn()&&!sw().classList.contains('on'));

// F. server failure leaves a clear message
window.fetch=async(u)=>({ok:!u.endsWith('/sub'),status:u.endsWith('/sub')?500:200,json:async()=>u.endsWith('/vapid')?{key:KEY}:{}});
sw().click();await wait(60);
ok('failed sign-up explained',notifOn()&&!pushOn()&&setText().includes('ההרשמה לא הצליחה'));
sw().click();await wait(60);

// G. iPhone in a Safari tab
Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 Version/17.2 Mobile/15E148 Safari/604.1'});
const N=window.Notification;delete window.Notification;
drawSettings();
ok('iPhone tab: switch off and explained',sw().disabled&&setText().includes('מותקן במסך הבית')&&!!document.querySelector('#setBody [data-s="ioshow"]'));
document.querySelector('#setBody [data-s="ioshow"]').click();
ok('iPhone help opens',!$('#modal').hidden&&$('#mbox').innerHTML.includes('הוספה למסך הבית'));
closeModal();
drawOpen();ok('home shows iPhone help button',!!document.querySelector('#iosHow'));
window.Notification=N;
setBackNow&&setBackNow();
}catch(e){out.push('ERR '+String(e.stack).slice(0,400));pass=false;}
out.push('PASS='+pass);return out.join('\n');})()
