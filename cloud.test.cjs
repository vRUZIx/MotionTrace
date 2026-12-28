const assert=require('node:assert/strict'),create=require('./server.cjs');
const {PGlite}=require('@electric-sql/pglite');
(async()=>{
 const mail=new Map(),db=new PGlite(),origin='http://localhost:9010',s=await create(db,origin,async(to,kind,key)=>mail.set(kind+to,key));
 await new Promise(r=>s.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+s.address().port;
 function client(){
  let cookie='',account;
  return async(path,data={},status=200)=>{
   const r=await fetch(url+'/'+path,{method:'POST',headers:{'Content-Type':'application/json',origin,cookie},body:JSON.stringify({...data,account})});
   if(path==='progress.pdf'&&r.ok){
    assert.equal(status,200);assert.equal(r.headers.get('content-type'),'application/pdf');
    assert.equal(r.headers.get('cache-control'),'no-store');
    const pdf=Buffer.from(await r.arrayBuffer());
    assert.equal(pdf.subarray(0,5).toString(),'%PDF-');return pdf
   }
   const body=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(body).slice(0,120));
   if(path==='init'&&r.ok)account=body.user.id;
   if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return body
  }
 }
 try{
 const p=client(),m=client(),other=client(),auth={email:'sample@example.test',label:'P',password:'example-test-1234',role:'patient'};
 await p('state',{},401);await p('register',auth);await p('init');
 for(const [i,c] of [m,other].entries()){await c('register',{...auth,email:'pro'+i+'@example.test',role:'specialist',label:'S'+i});await c('init')}
 const owner=client(),ownerEmail='owner@example.test';
 await owner('register',{...auth,email:ownerEmail,role:'patient'});
 const ownerId=(await owner('init')).user.id;
 process.env.ADMIN_MEMBER_ID=ownerId;
 const list={action:'list',offset:0,search:'',filter:'pending'};
 await owner('admin/api',list,403);await p('admin/api',list,403);
 await owner('verify',{key:mail.get('verify'+ownerEmail)});
 const form={name:'Demo Test',field:'Rehab',workplace:'Demo Centre',reference:'demo-001'};
 await p('apply',form,403);await m('invite',{},403);
 const decision=(member,action)=>({target:member.id,version:member.admin_version,reason:'Demo review',action,password:auth.password});
 await owner('admin/api',decision({id:ownerId,admin_version:0},'suspend'),403);
 for(const c of [m,other])await c('apply',form);
 await m('apply',form,409);
 let pending=(await owner('admin/api',list)).members;
 assert.equal(pending.length,2);assert.ok(!('diary' in pending[0]||'hash' in pending[0]));
 const change=decision(pending[0],'reject');
 await owner('admin/api',{...change,password:'wrong-password'},403);
 await owner('admin/api',change);await owner('admin/api',change,409);
 await (pending[0].label==='S0'?m:other)('apply',form);
 for(const x of (await owner('admin/api',list)).members)await owner('admin/api',decision(x,'approve'));
 const all=await owner('admin/api',{...list,filter:'all'});
 assert.equal(+all.counts.approved,2);assert.equal(all.events.length,3);
 const pro=all.members.find(x=>x.label==='S1'),old=await other('invite');
 await owner('admin/api',decision(pro,'suspend'));
 await other('state',{},401);await p('lookup',old,400);
 await other('login',{...auth,email:pro.email},403);
 await owner('admin/api',decision({...pro,admin_version:pro.admin_version+1},'restore'));
 await other('login',{...auth,email:pro.email});await other('init');
 console.log('PASS: admin checks, application, approval, suspension, audit and restoration');
 const {code}=await m('invite'),spec=await p('lookup',{code});
 await p('link',{specialist:spec.id,code},400);
 await p('link',{specialist:spec.id,code,consent:true});
 await p('lookup',{code},400);
 const diary={version:1,plans:[],records:[{exercise:'Test',day:'2026-12-26',limb:'left',minutes:2,pain:3,span:62,note:'private',reps:4}]};
 await p('save',{rev:0,diary});await p('save',{rev:0,diary},409);
 let info=(await m('state')).patients[0];assert.equal(info.rows[0].reps,4);assert.ok(!('span' in info.rows[0]||'pain' in info.rows[0]||'note' in info.rows[0]));
 assert.equal((await other('state')).patients.length,0);
 const program={title:'Demo',start:'2026-12-01',end:'2027-01-01',days:[1,3],items:[{name:'Demo',side:'both',sets:2,amount:8,unit:'reps',note:'Test'}]};
 const data={program,link:info.id,rev:0};
 await p('program',data,403);await other('program',data,409);
 await m('program',{...data,program:{...program,days:[]}},400);
 for(const motion of ['Unknown','Elbow']){
  await m('program',{...data,program:{...program,items:[{...program.items[0],motion}]}},400)
 }
 const extended=['March','LegFront','LegSide','ArmSide','KneeCurl'].map(motion=>({...program.items[0],side:'left',motion}));
 program.items.push(...extended);
 program.items[0].motion='Squat';
 await m('program',data);assert.deepEqual((await p('state')).link.program,program);
 await m('program',data,409);
 await m('program',{...data,rev:1,program:{...program,title:'New'}});
 await p('save',{diary,rev:1,assignment:{link:info.id,revision:1,index:0}},409);
 assert.equal((await p('init')).link.program.title,'New');
 await m('program',{...data,rev:2,program:null});assert.equal((await p('state')).link.program,null);
 await m('program',{...data,rev:3});
 await other('reply',{link:info.id,body:'blocked'},403);
 await p('privacy',{link:info.id,span:true});assert.equal((await m('state')).patients[0].rows[0].span,62);
 await p('privacy',{link:info.id,pain:true});assert.ok(!('span' in (await m('state')).patients[0].rows[0]));assert.equal((await m('state')).patients[0].rows[0].pain,3);
 await m('reply',{link:info.id,body:'ok'});assert.equal((await p('state')).replies[0].body,'ok');
 const requestPDF={link:info.id,days:14,day:new Date().toISOString().slice(0,10),filter:''};
 await p('progress.pdf',requestPDF,403);await other('progress.pdf',requestPDF,403);
 await m('progress.pdf',{...requestPDF,days:99},400);await m('progress.pdf',requestPDF);
 await p('privacy',{link:info.id,pain:false,span:false});await m('progress.pdf',requestPDF);
 await p('unlink',{link:info.id});await m('progress.pdf',requestPDF,403);
 console.log('PASS: PDF export, role, scope and revocation');assert.equal((await m('state')).patients.length,0);await m('reply',{link:info.id,body:'blocked'},403);
 await p('logout');await p('init',{},401);await p('login',{...auth,password:'wrong-password'},401);await p('login',auth);assert.equal((await p('init')).diary.records.length,1);
 const second=client(),next='updated-test-pass-992';
 await second('login',auth);await second('init');
 await p('password',{current:'invalid',next},403);
 await p('password',{current:auth.password,next});
 await second('init',{},401);await p('init',{},401);
 await p('login',auth,401);await p('login',{...auth,password:next});await p('init');
 await second('login',{...auth,password:next});await second('init');
 await p('logoutAll');await second('init',{},401);await p('init',{},401);
 const specialist=(await m('init')).user;
 assert.equal(specialist.capacity,3);await m('trial',{},403);
 const verify=mail.get('verify'+specialist.email);
 assert.ok(verify);await m('verify',{key:verify});await m('verify',{key:verify},400);
 const clients=[];
 for(let i=0;i<4;i++){
  const t=client();clients.push(t);await t('register',{...auth,email:'team'+i+'@example.test'});await t('init');
  if(i===3){await m('invite',{},409);await m('trial');await m('trial',{},409);assert.equal((await m('state')).user.capacity,30)}
  const invite=await m('invite');await t('link',{code:invite.code,specialist:specialist.id,consent:true});
 }
 await db.query("UPDATE members SET trial_until=now()-interval '1 second' WHERE id=$1",[specialist.id]);
 const expired=await m('state');assert.equal(expired.user.capacity,3);assert.equal(expired.patients.length,4);
 await m('invite',{},409);await m('trial',{},409);
 await p('forgot',{email:auth.email});for(let i=0;i<100&&!mail.has('reset'+auth.email);i++)await new Promise(r=>setTimeout(r,10));
 const key=mail.get('reset'+auth.email);assert.ok(key);
 await p('login',{...auth,password:next});await p('init');
 await second('reset',{key,password:'recovered-demo-234'});
 await p('init',{},401);await second('reset',{key,password:'recovered-demo-234'},400);
 await p('login',{...auth,password:'recovered-demo-234'});
 const expiredEmail='team0@example.test';
 await clients[0]('forgot',{email:expiredEmail});
 for(let i=0;i<100&&!mail.has('reset'+expiredEmail);i++)await new Promise(r=>setTimeout(r,10));
 await db.query("UPDATE members SET verify_until=now()-interval '1 minute',reset_until=now()-interval '1 minute' WHERE email=$1",[expiredEmail]);
 for(const kind of ['verify','reset']){
  const expiredKey=mail.get(kind+expiredEmail);assert.ok(expiredKey);
  await clients[0](kind,{key:expiredKey,password:'expired-test-234'},400)
 }
 process.env.MAIL_TEST_TO='allowed@example.test';
 const restricted=await create(db,origin,async()=>{throw Error('unexpected delivery')});
 await new Promise(r=>restricted.listen(0,'127.0.0.1',r));
 try{
  for(const [email,status] of [['other@example.test',503],['ALLOWED@example.test',200]]){
   const response=await fetch('http://127.0.0.1:'+restricted.address().port+'/forgot',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({email})});
   assert.equal(response.status,status)
  }
 }finally{restricted.close();delete process.env.MAIL_TEST_TO}
 console.log('PASS: test recipient restriction');
 console.log('PASS: expired links rejected');
 console.log('PASS: verification, recovery, limits, trial expiry and retention');
 console.log('PASS: password rotation and session revocation');
 console.log('PASS: accounts, sessions, consent, patient isolation, sync, revision conflict, feedback and revocation')
 }finally{s.close();await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
