'use strict';
const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto');
const derive=require('node:util').promisify(crypto.scrypt);
const uid=()=>crypto.randomUUID(),token=()=>crypto.randomBytes(32).toString('hex');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const password=(p,s)=>derive(p,s,64,{N:131072,r:8,p:1,maxmem:160*1024*1024});
function validateProgram(p){
 if(p===null)return null;
 const date=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 check(validText(p?.title,80)&&date(p.start)&&date(p.end)&&p.start<=p.end);
 check(Array.isArray(p.days)&&p.days.length&&p.days.length<=7&&p.days.every(n=>Number.isInteger(n)&&n>=0&&n<=6));
 check(Array.isArray(p.items)&&p.items.length&&p.items.length<=12);
 const items=p.items.map(x=>{
  check(validText(x?.name,65)&&['left','right','both'].includes(x.side)&&['reps','seconds','minutes'].includes(x.unit));
  check(Number.isInteger(x.sets)&&x.sets>=1&&x.sets<=99&&Number.isInteger(x.amount)&&x.amount>=1&&x.amount<=9999);
  check(typeof x.note==='string'&&x.note.length<=400);
  if(x.motion){
   check(['Knee','Elbow','Squat','SideSquat','Lunge','Lateral','Forward','March','LegFront','LegSide','KneeCurl','ArmSide'].includes(x.motion));
   check(['Squat','Lateral'].includes(x.motion)===(x.side==='both')&&x.unit==='reps');
  }
  return {...(x.motion?{motion:x.motion}:{}),name:x.name.trim(),side:x.side,sets:x.sets,amount:x.amount,unit:x.unit,note:x.note.trim()}
 });
 return {title:p.title.trim(),start:p.start,end:p.end,days:[...new Set(p.days)],items}
}
const admin=require('./admin.cjs');
const schema=[
 "CREATE TABLE IF NOT EXISTS members(id uuid PRIMARY KEY,email text UNIQUE NOT NULL,label text NOT NULL,role text NOT NULL,salt text NOT NULL,hash text NOT NULL, diary jsonb NOT NULL DEFAULT '{\"version\":1,\"records\":[],\"plans\":[]}',rev int DEFAULT 0, invite text UNIQUE,until_at timestamptz)",
 'ALTER TABLE members ADD COLUMN IF NOT EXISTS verified boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS verify_key text, ADD COLUMN IF NOT EXISTS verify_until timestamptz, ADD COLUMN IF NOT EXISTS reset_key text, ADD COLUMN IF NOT EXISTS reset_until timestamptz, ADD COLUMN IF NOT EXISTS trial_until timestamptz',
 'CREATE TABLE IF NOT EXISTS sessions(id text PRIMARY KEY,member uuid REFERENCES members ON DELETE CASCADE,expires timestamptz NOT NULL)',
 'CREATE TABLE IF NOT EXISTS links(id uuid PRIMARY KEY,patient uuid UNIQUE REFERENCES members, specialist uuid REFERENCES members, pain boolean NOT NULL, notes boolean NOT NULL)',
 'ALTER TABLE links ADD COLUMN IF NOT EXISTS span boolean NOT NULL DEFAULT false',
 'ALTER TABLE links ADD COLUMN IF NOT EXISTS program jsonb',
 'ALTER TABLE links ADD COLUMN IF NOT EXISTS program_rev integer NOT NULL DEFAULT 0',
 'CREATE TABLE IF NOT EXISTS replies(id uuid PRIMARY KEY,link uuid REFERENCES links ON DELETE CASCADE,body text NOT NULL,sent timestamptz DEFAULT now())'
];
const check=(ok,status=400,msg='Məlumatları yoxla.')=>{if(!ok)throw Object.assign(Error(msg),{status})};
const validText=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const strip=(d,l)=>d.records.map(r=>({day:r.day,exercise:r.exercise,limb:r.limb,reps:r.reps,minutes:r.minutes,
 ...(l.span&&Number.isFinite(r.span)?{span:r.span}:{}),
 ...(r.assignment?.link===l.id&&r.assignment.revision===l.program_rev&&Number.isInteger(r.assignment.index)?{item:r.assignment.index}:{}),
 ...l.pain?{pain:r.pain}:{},...l.notes?{note:r.note}:{}}));
const file=n=>fs.readFileSync(n,'utf8').replace(/\r/g,'');
async function create(db,origin,testMailer){
const deliver=process.env.RESEND_API_KEY&&process.env.MAIL_FROM?async(to,kind,key)=>{
 const reset=kind==='reset';
 const subject=reset?'MotionTrace · Şifrənin bərpası':'MotionTrace · E-poçtu təsdiqlə';
 const text=subject+'\n\nBu birdəfəlik keçidi 20 dəqiqə ərzində aç:\n'+origin+'/access#'+kind+'='+key+'\n\nSorğunu sən göndərməmisənsə, məktubu nəzərə alma. Keçidi heç kimlə paylaşma.';
 const r=await fetch('https://api.resend.com/emails',{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.MAIL_FROM,to:[to],subject,text})});
 if(!r.ok)throw Error('Delivery failed')
}:null;
const mailer=testMailer||deliver;
const testAddress=process.env.MAIL_TEST_TO?.trim().toLowerCase();
const mailEnabled=email=>!!mailer&&(testAddress?email===testAddress:!/@resend\.dev/i.test(process.env.MAIL_FROM||''));

async function issue(email,kind){
 if(!mailEnabled(email))return;
 const raw=token();
 const [m]=await query(`UPDATE members SET ${kind}_key=$1,${kind}_until=now()+interval '20 minutes' WHERE email=$2 AND (${kind}_until IS NULL OR ${kind}_until<now()+interval '19 minutes') RETURNING id`,digest(raw),email);
 if(m)await mailer(email,kind,raw)
}
function queue(email,kind){
 issue(email,kind).catch(()=>console.error('Mail delivery failed',kind))
}

 const query=async(sql,...args)=>(await db.query(sql,args)).rows;
 for(const s of [...schema,...admin.schema])await query(s);

 if(process.env.ADMIN_EMAIL&&!process.env.ADMIN_MEMBER_ID){
  const [owner]=await query('SELECT id,verified,suspended FROM members WHERE email=$1',process.env.ADMIN_EMAIL.trim().toLowerCase());
  if(owner)process.env.ADMIN_MEMBER_ID=owner.id;
  // Stage a single externally delivered verification link for the configured owner.
  const [hash,recipient]=String(process.env.OWNER_MAIL_DIGEST||'').split('.');
  if(owner&&!owner.verified&&!owner.suspended&&/^[a-f0-9]{64}$/.test(hash)&&recipient===digest(process.env.ADMIN_EMAIL)){
   const rows=await query("UPDATE members SET verify_key=$1,verify_until=now()+interval '20 minutes' WHERE id=$2 AND NOT verified AND NOT suspended AND verify_key IS DISTINCT FROM $1 AND (verify_until IS NULL OR verify_until<now()) RETURNING id",hash,owner.id);
   console.log('Owner link staged:',rows.length===1)
  }
  console.log('Admin account:',!owner?'missing':owner.suspended?'disabled':owner.verified?'verified':'verification required')
 }
 const online=file('cloud.html').replace('Gündəlik yalnız bu brauzerdə saxlanır. Video saxlanmır. Məlumatlar şifrələnməyib. Sayt məlumatlarını silsən, gündəlik itə bilər. Cihaz dəyişəndə həmin nüsxəni bərpa et.','Hesab gündəliyi serverdə saxlanır. Video cihazda qalır. Test bazası müvəqqətidir.');
 check(online.includes('id="netLink"')&&!online.includes('const role=$(\'careRole\')'));
 const login=file('login.html'),secure=origin.startsWith('https:'),cookie=secure?'__Host-mt':'mt';
 const rates=new Map();let busy=false;
 function limit(key,max){
  const t=Date.now();for(const [k,v] of rates)if(v.until<t)rates.delete(k);
  let v=rates.get(key)||{until:t+600000,n:0};rates.set(key,v);
  check(++v.n<=max,429,'Çox sayda cəhd. Bir az sonra yenidən yoxla.')
 }
 return http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Frame-Options','DENY');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  function send(x,status=200,html=false){res.writeHead(status,{'Content-Type':(html?'text/html':'application/json')+'; charset=utf-8'});res.end(html?x:JSON.stringify(x))}
  const set=(val,age)=>res.setHeader('Set-Cookie',cookie+'='+val+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(secure?'; Secure':''));
  try{
   const path=req.url.split('?')[0];
   if(path==='/health'){await query('SELECT 1');return send({ok:true})}
   const sid=digest((req.headers.cookie||'').split('; ').find(c=>c.startsWith(cookie+'='))?.split('=')[1]||'');
   const [user]=await query('SELECT m.id,m.label,m.role,m.rev,m.email,m.verified,m.review_state,m.review_note,m.trial_until,CASE WHEN m.trial_until>now() THEN 30 ELSE 3 END AS capacity FROM members m JOIN sessions s ON s.member=m.id WHERE s.id=$1 AND s.expires>now() AND NOT m.suspended',sid);
   if(user){
    user.mailReady=mailEnabled(user.email);
    user.admin=user.verified&&user.id===process.env.ADMIN_MEMBER_ID
   }
   if(req.method==='GET'&&path==='/admin'){
    if(!user)return send(login,200,true);
    check(user.admin,403,'Admin girişi tələb olunur.');return send(file('admin.html').replace('__OWNER_ID__',user.id),200,true)
   }
   if(req.method==='GET'&&path==='/')return send(user?online:login,200,true);
   if(req.method==='GET'&&path==='/access')return send(login,200,true);
   check(req.method==='POST'&&req.headers.origin===origin&&req.headers['content-type']==='application/json',403);
   let size=0,parts=[];for await(const chunk of req){size+=chunk.length;check(size<=2000000,413,'Gündəlik çox böyükdür.');parts.push(chunk)}
   const a=JSON.parse(Buffer.concat(parts).toString());check(a&&typeof a==='object');
   if(path==='/forgot'){
    check(mailer,503,'Poçt xidməti hələ qoşulmayıb.');
    const email=String(a.email||'').trim().toLowerCase();
    check(validText(email,254));limit('forgot'+email,4);
    limit('recovery'+(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1),25);
    check(mailEnabled(email),503,'Sınaq rejimində bu ünvan üçün poçt xidməti bağlıdır.');
    queue(email,'reset');return send({ok:true})
   }
   if(path==='/verify'||path==='/reset'){
    check(typeof a.key==='string'&&/^[a-f0-9]{64}$/.test(a.key));
    const key=digest(a.key),invalid='Keçid etibarsızdır və ya vaxtı bitib.';
    if(path==='/verify'){
     const rows=await query('UPDATE members SET verified=true,verify_key=NULL WHERE verify_key=$1 AND verify_until>now() RETURNING id',key);
     check(rows.length,400,invalid);return send({ok:true})
    }
    check(validText(a.password,128)&&a.password.length>=12);
    check(!busy,429,'Yenidən sına.');busy=true;
    try{
     const found=await query('SELECT id FROM members WHERE reset_key=$1 AND reset_until>now()',key);
     check(found.length,400,invalid);
     const salt=token(),hash=(await password(a.password,salt)).toString('hex');
     const rows=await query('WITH changed AS (UPDATE members SET salt=$1,hash=$2,verified=true,verify_key=NULL,reset_key=NULL,invite=NULL WHERE reset_key=$3 AND reset_until>now() RETURNING id), revoked AS (DELETE FROM sessions WHERE member IN (SELECT id FROM changed)) SELECT id FROM changed',salt,hash,key);
     check(rows.length,400,invalid);set('',0);return send({ok:true})
    }finally{busy=false}
   }
   if(path==='/register'||path==='/login'){
    const email=String(a.email||'').trim().toLowerCase();
    check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&email.length<=254&&validText(a.password,128)&&a.password.length>=12);
    limit('email'+email,15);limit('auth'+(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1),60);
    check(!busy,429,'Giriş xidməti məşğuldur. Yenidən sına.');busy=true;
    try{
     const [m]=await query('SELECT id,salt,hash,suspended FROM members WHERE email=$1',email);
     const salt=m?.salt||token(),hash=await password(a.password,salt);
     let id=m?.id;
     if(path==='/register'){
      check(!m,409,'Qeydiyyat alınmadı. Giriş etməyi sına.');
      check(validText(a.label,42)&&['patient','specialist'].includes(a.role));
      id=uid();await query('INSERT INTO members (id,email,label,role,salt,hash) VALUES($1,$2,$3,$4,$5,$6)',id,email,a.label.trim(),a.role,salt,hash.toString('hex'));if(mailer)queue(email,'verify')
     }else check(m&&crypto.timingSafeEqual(hash,Buffer.from(m.hash,'hex')),401,'E-poçt və ya şifrə yanlışdır.');
     check(!m?.suspended,403,'Hesab dayandırılıb.');
     const key=token();await query('DELETE FROM sessions WHERE expires<=now() OR id=$1',sid);
     await query("INSERT INTO sessions VALUES($1,$2,now()+interval '12 hours')",digest(key),id);
     set(key,43200);return send({ok:true})
    }finally{busy=false}
   }
   check(user,401,'Sessiya bitdi.');
   const {id,role}=user;
   check(path==='/init'||a.account===id,401);
   if(path==='/apply'){
    limit('apply'+id,5);return send(await admin.apply(query,user,a,check))
   }
   if(path==='/admin/api'){
    check(user.admin,403);limit('admin'+id,180);
    if(a.action!=='list'){
     limit('admin-pass'+id,15);
     check(validText(a.password,128)&&!busy,403,'Şifrəni yoxla və yenidən sına.');
     busy=true;
     try{
      const [owner]=await query('SELECT salt,hash FROM members WHERE id=$1',id);
      check(crypto.timingSafeEqual(await password(a.password,owner.salt),Buffer.from(owner.hash,'hex')),403,'Şifrə yanlışdır.');
     }finally{busy=false}
    }
    return send(await admin.manage(query,user,a,check))
   }
   if(path==='/resend'){
    check(user.mailReady,503,'Poçt xidməti hələ qoşulmayıb.');check(!user.verified);
    limit('verify'+id,4);
    try{await issue(user.email,'verify')}catch{check(false,503,'Məktub göndərilmədi. Bir dəqiqədən sonra yenidən sına.')}
    return send({ok:true})
   }
   if(path==='/trial'){
    check(role==='specialist'&&user.verified,403,'Əvvəlcə e-poçtunu təsdiqlə.');
    const rows=await query("UPDATE members SET trial_until=now()+interval '14 days' WHERE id=$1 AND trial_until IS NULL RETURNING id",id);
    check(rows.length,409,'Sınaq artıq istifadə edilib.');return send({ok:true})
   }
   if(path==='/logoutAll'){
    await query('DELETE FROM sessions WHERE member=$1',id);set('',0);return send({ok:true})
   }
   if(path==='/password'){
    check(validText(a.current,128)&&validText(a.next,128)&&a.next.length>=12&&a.current!==a.next,400,'Yeni şifrə ən azı 12 simvol olmalı və əvvəlkindən fərqlənməlidir.');
    limit('password'+id,8);
    check(!busy,429,'Yenidən sına.');busy=true;
    try{
     const [m]=await query('SELECT salt,hash FROM members WHERE id=$1',id);
     check(m&&crypto.timingSafeEqual(await password(a.current,m.salt),Buffer.from(m.hash,'hex')),403,'Cari şifrə yanlışdır.');
     const salt=token(),hash=(await password(a.next,salt)).toString('hex');
     const [updated]=await query('WITH changed AS (UPDATE members SET salt=$1,hash=$2,reset_key=NULL WHERE id=$3 AND hash=$4 AND EXISTS (SELECT 1 FROM sessions WHERE id=$5 AND member=$3 AND expires>now()) RETURNING id), revoked AS (DELETE FROM sessions WHERE member IN (SELECT id FROM changed)) SELECT id FROM changed',salt,hash,id,m.hash,sid);
     check(updated,401);set('',0);return send({ok:true})
    }finally{busy=false}
   }
   if(path==='/logout'){await query('DELETE FROM sessions WHERE id=$1',sid);set('',0);return send({ok:true})}
   if(path==='/init'||path==='/state'){
    if(role==='patient'){
     const [link]=await query('SELECT l.id,l.program,l.program_rev,l.pain,l.span,l.notes,m.label,m.review_state,m.suspended FROM links l JOIN members m ON l.specialist=m.id WHERE l.patient=$1',id);
     const replies=await query('SELECT r.body,r.sent FROM replies r JOIN links l ON l.id=r.link WHERE l.patient=$1 ORDER BY r.sent DESC LIMIT 40',id);
     const [data]=path==='/init'?await query('SELECT diary,rev FROM members WHERE id=$1',id):[];
     if(link&&(link.suspended||link.review_state!=='approved')){
      link.program=null;link.inactive=true;return send({user,link,replies:[],...data})
     }
     return send({user,link,replies,...data})
    }
    if(user.review_state!=='approved')return send({user,patients:[]});
    const rows=await query('SELECT l.id,l.program,l.program_rev,m.label,m.diary,l.pain,l.span,l.notes,m.rev,(SELECT body FROM replies WHERE link=l.id ORDER BY sent DESC LIMIT 1) AS last FROM links l JOIN members m ON l.patient=m.id WHERE l.specialist=$1 AND NOT m.suspended ORDER BY m.label,l.id',id);
    return send({user,patients:rows.map(({diary,...l})=>({...l,rows:strip(diary,l)}))})
   }
   if(role==='specialist'){
    check(user.review_state==='approved',403,'Mütəxəssis təsdiqi tələb olunur.');
    if(path==='/progress.pdf'){
     limit('pdf'+id,30);
     check([7,14,30].includes(a.days)&&typeof a.filter==='string'&&a.filter.length<=500);
     check(typeof a.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(a.day)&&Math.abs(Date.parse(a.day)-Date.now())<2*86400000);
     const [link]=await query('SELECT l.id,l.program,l.program_rev,l.pain,l.span,m.label,m.diary FROM links l JOIN members m ON m.id=l.patient WHERE l.id=$1 AND l.specialist=$2 AND NOT m.suspended',a.link,id);
     check(link,403,'Pasiyentlə aktiv əlaqə yoxdur.');
     const {diary,...patient}=link;
     patient.rows=strip(diary,link);
     const stats=require('./progress.js')(patient,a.day,a.days,a.filter);
     check(!a.filter||stats.choices.has(a.filter),409,'Hərəkət siyahısı dəyişib. Filtri yenidən seç.');
     const pdf=await require('./report.cjs')(patient,user.label,stats,a.filter);
     res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="MotionTrace-'+a.day+'.pdf"','Content-Length':pdf.length});
     return res.end(pdf)
    }
    if(path==='/program'){
     const program=validateProgram(a.program);
     check(Number.isInteger(a.rev)&&a.rev>=0);
     const rows=await query('UPDATE links SET program=$1,program_rev=program_rev+1 WHERE id=$2 AND specialist=$3 AND program_rev=$4 AND EXISTS(SELECT 1 FROM members WHERE id=links.patient AND NOT suspended) RETURNING program_rev',program?JSON.stringify(program):null,a.link,id,a.rev);
     check(rows.length,409,'Əlaqə və ya proqram dəyişib. Proqramı yenidən aç.');
     return send(rows[0])
    }
    if(path==='/invite'){
     const [usage]=await query('SELECT count(*) AS total FROM links WHERE specialist=$1',id);
     check(+usage.total<user.capacity,409,'Pasiyent limitinə çatmısan.');
     const code=crypto.randomBytes(6).toString('hex').toUpperCase();
     await query("UPDATE members SET invite=$1,until_at=now()+interval '15 minutes' WHERE id=$2",digest(code),id);return send({code})
    }
    if(path==='/reply'){
     check(validText(a.body,1500));limit('reply'+id,120);
     const r=await query('INSERT INTO replies(id,link,body) SELECT $1,id,$2 FROM links WHERE specialist=$3 AND id=$4 AND EXISTS(SELECT 1 FROM members WHERE id=links.patient AND NOT suspended) RETURNING id',uid(),a.body.trim(),id,a.link);
     check(r.length,403);return send({ok:true})
    }
   }else{
    if(path==='/save'){
     const d=a.diary;check(d?.version===1&&Array.isArray(d.records)&&Array.isArray(d.plans)&&d.records.every(r=>validText(r.exercise,65)&&/^\d{4}-\d\d-\d\d$/.test(r.day)&&['left','right','both'].includes(r.limb)&&typeof r.note==='string'&&r.note.length<=400&&[r.minutes,r.pain,r.reps].every(v=>v===null||Number.isFinite(v))));
     const params=[JSON.stringify(d),id,a.rev];
     let guard='';
     if(a.assignment){
      const {link,revision}=a.assignment;
      guard=' AND EXISTS (SELECT 1 FROM links WHERE patient=$2 AND id=$4 AND program_rev=$5 AND program IS NOT NULL AND EXISTS(SELECT 1 FROM members owner WHERE owner.id=links.specialist AND owner.review_state=\'approved\' AND NOT owner.suspended))';
      params.push(link,revision)
     }
     const [result]=await query('UPDATE members SET diary=$1,rev=rev+1 WHERE id=$2 AND rev=$3'+guard+' RETURNING rev',...params);
     check(result,409,'Gündəlik başqa cihazda dəyişib. Səhifəni yenilə.');return send(result)
    }
    if(path==='/lookup'||path==='/link'){
     limit('link'+id,30);const hash=digest(String(a.code).trim().toUpperCase());
     const [m]=await query("SELECT label,id FROM members WHERE invite=$1 AND until_at>now() AND role='specialist' AND review_state='approved' AND NOT suspended",hash);
     check(m,400,'Kod yanlışdır və ya vaxtı bitib.');
     if(path==='/lookup')return send(m);
     check(a.specialist===m.id&&a.consent===true);
     const r=await query('WITH used AS (UPDATE members SET invite=NULL WHERE id=$1 AND invite=$2 AND NOT suspended AND review_state=\'approved\' AND until_at>now() AND (SELECT count(*) FROM links WHERE specialist=$1)<CASE WHEN trial_until>now() THEN 30 ELSE 3 END RETURNING id) INSERT INTO links(id,patient,specialist,pain,notes,span) SELECT $3,$4,id,$5,$6,$7 FROM used RETURNING id',m.id,hash,uid(),id,a.pain===true,a.notes===true,a.span===true);
     check(r.length,409);return send({ok:true})
    }
    if(path==='/privacy'){
     const r=await query('UPDATE links SET pain=$1,notes=$2,span=$5 WHERE patient=$3 AND id=$4 RETURNING id',a.pain===true,a.notes===true,id,a.link,a.span===true);check(r.length,403);return send({ok:true})
    }
   }
   if(path==='/unlink'){const r=await query('DELETE FROM links WHERE id=$1 AND (patient=$2 OR specialist=$2) RETURNING id',a.link,id);check(r.length,403);return send({ok:true})}
   send({error:'İcazə yoxdur.'},403)
  }catch(e){send({error:e.status?e.message:'Əməliyyat tamamlanmadı.'},e.status||400)}
 })
}
module.exports=create;
if(require.main===module){
 const port=Number(process.env.PORT||9000),origin=process.env.RENDER_EXTERNAL_URL||'http://localhost:'+port;
 if(!process.env.DATABASE_URL)throw Error('DATABASE_URL is required');
 create(new (require('pg').Pool)({connectionString:process.env.DATABASE_URL,max:4}),origin).then(s=>s.listen(port,'0.0.0.0')).catch(e=>{console.error('Server startup failed',e.code||e.status);process.exit(1)})
}
