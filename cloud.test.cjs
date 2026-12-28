const assert=require('node:assert/strict'),create=require('./server.cjs');
const {PGlite}=require('@electric-sql/pglite');
(async()=>{
 const db=new PGlite(),origin='http://localhost:9010',s=await create(db,origin);
 await new Promise(r=>s.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+s.address().port;
 function client(){
  let cookie='',account;
  return async(path,data={},status=200)=>{
   const r=await fetch(url+'/'+path,{method:'POST',headers:{'Content-Type':'application/json',origin,cookie},body:JSON.stringify({...data,account})});
   const body=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(body).slice(0,120));
   if(path==='init'&&r.ok)account=body.user.id;
   if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return body
  }
 }
 try{
 const p=client(),m=client(),other=client(),auth={email:'sample@example.test',label:'P',password:'example-test-1234',role:'patient'};
 await p('state',{},401);await p('register',auth);await p('init');
 for(const [i,c] of [m,other].entries()){await c('register',{...auth,email:'pro'+i+'@example.test',role:'specialist',label:'S'+i});await c('init')}
 const {code}=await m('invite'),spec=await p('lookup',{code});
 await p('link',{specialist:spec.id,code},400);
 await p('link',{specialist:spec.id,code,consent:true});
 await p('lookup',{code},400);
 const diary={version:1,plans:[],records:[{exercise:'Test',day:'2026-12-26',limb:'left',minutes:2,pain:3,note:'private',reps:4}]};
 await p('save',{rev:0,diary});await p('save',{rev:0,diary},409);
 let info=(await m('state')).patients[0];assert.equal(info.rows[0].reps,4);assert.ok(!('pain' in info.rows[0]||'note' in info.rows[0]));
 assert.equal((await other('state')).patients.length,0);
 const program={title:'Demo',start:'2026-12-01',end:'2027-01-01',days:[1,3],items:[{name:'Demo',side:'both',sets:2,amount:8,unit:'reps',note:'Test'}]};
 const data={program,link:info.id,rev:0};
 await p('program',data,403);await other('program',data,409);
 await m('program',{...data,program:{...program,days:[]}},400);
 await m('program',data);assert.deepEqual((await p('state')).link.program,program);
 await m('program',data,409);
 await m('program',{...data,rev:1,program:{...program,title:'New'}});
 assert.equal((await p('init')).link.program.title,'New');
 await m('program',{...data,rev:2,program:null});assert.equal((await p('state')).link.program,null);
 await m('program',{...data,rev:3});
 await other('reply',{link:info.id,body:'blocked'},403);
 await p('privacy',{link:info.id,pain:true});assert.equal((await m('state')).patients[0].rows[0].pain,3);
 await m('reply',{link:info.id,body:'ok'});assert.equal((await p('state')).replies[0].body,'ok');
 await p('unlink',{link:info.id});assert.equal((await m('state')).patients.length,0);await m('reply',{link:info.id,body:'blocked'},403);
 await p('logout');await p('init',{},401);await p('login',{...auth,password:'wrong-password'},401);await p('login',auth);assert.equal((await p('init')).diary.records.length,1);
 const second=client(),next='updated-test-pass-992';
 await second('login',auth);await second('init');
 await p('password',{current:'invalid',next},403);
 await p('password',{current:auth.password,next});
 await second('init',{},401);await p('init',{},401);
 await p('login',auth,401);await p('login',{...auth,password:next});await p('init');
 await second('login',{...auth,password:next});await second('init');
 await p('logoutAll');await second('init',{},401);await p('init',{},401);
 console.log('PASS: password rotation and session revocation');
 console.log('PASS: accounts, sessions, consent, patient isolation, sync, revision conflict, feedback and revocation')
 }finally{s.close();await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
