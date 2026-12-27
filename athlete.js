function createAthlete(canvas=$('orbit')){
 const T=window.THREE,V=(...xyz)=>new T.Vector3(...xyz),scene=new T.Scene();
 const render=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 render.setSize(1152,720,false);render.setClearColor(0x102c35);
 const human=humanRig(T,scene);
 const cam=new T.OrthographicCamera(-1.74,1.74,1.0875,-1.0875,.01,30);
 scene.add(new T.HemisphereLight(0xfff6ee,0x91cacb,2.2));
 for(const [x,y,z,c,i] of [[3,5,4,0xffe4cc,2.9],[-3,3,-3,0x96faff,3]]){
  const light=new T.DirectionalLight(c,i);light.position.set(x,y,z);scene.add(light)
 }
 const skin=0xc58b69,hair=0x271d1a,jersey=0x147d82,shorts=0x19263c,shoe=0xe55b32,ice=0xf0ffff;
 const ball=new T.SphereGeometry(1,28,20),materials=new Map(),pool=[],up=V(0,1,0);
 let used=0;
 function mesh(g,color,pos){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.78}));
  let m=pool[used++];
  if(!m){m=new T.Mesh(g,materials.get(color));pool.push(m);scene.add(m)}
  m.geometry=g;m.material=materials.get(color);m.position.copy(pos);m.visible=true;m.quaternion.identity();m.scale.setScalar(1);return m
 }
 function oval(p,x,y,z,c){const m=mesh(ball,c,p);m.scale.set(x,y,z);return m}
 const plus=(p,x,y,z)=>p.clone().add(V(x,y,z)),mix=(a,b,t)=>a.clone().lerp(b,t);
 function profile(rows){return new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),32)}
 const muscle=profile([[-.12,0],[-.07,.69],[.02,.88],[.22,1],[.42,.94],[.82,.65],[1,.62],[1.08,0]]);
 const tube=profile([[-.06,0],[0,1],[1,1],[1.06,0]]);
 function span(a,b,r,color,g=muscle,depth=1){
  const v=b.clone().sub(a),m=mesh(g,color,a);m.scale.set(r,v.length(),r*depth);m.quaternion.setFromUnitVectors(up,v.normalize());return m
 }
 // Cross sections from bottom to top: height, width, depth, forward offset.
 function loft(rows,face=false){
  const pts=[],idx=[],N=48;
  rows.forEach(([y,w,r,z=0],i)=>{
   for(let j=0;j<N;j++){
    const a=2*Math.PI*j/N,x=w*Math.sin(a),c=Math.cos(a);
    let f=z+r*c;
    if(face&&c>0){
     const bump=(u,v,p,q)=>Math.exp(-(((Math.abs(x)-u)/p)**2+((y-v)/q)**2));
     f+=c*(.019*bump(0,-.025,.012,.022)+.009*bump(0,.002,.011,.036)-.008*bump(.033,0,.019,.012)+.007*bump(.035,.018,.024,.009)+.006*bump(.042,-.025,.022,.017)+.005*bump(0,-.056,.031,.014))
    }
    pts.push(x,y,f);
    if(i){const b=i*N+j,k=i*N+(j+1)%N;idx.push(b-N,k-N,b,b,k-N,k)}
   }
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals();return g
 }
 const skull=loft([[-.115,.001,.001,.051],[-.111,.029,.034,.043],[-.098,.049,.052,.031],[-.082,.062,.067,.018],[-.06,.068,.076,.011],[-.045,.072,.084,.005],[-.034,.076,.089],[-.025,.079,.09],[-.013,.081,.091],[0,.082,.092],[.01,.083,.093],[.018,.084,.094],[.033,.084,.095],[.06,.082,.094],[.09,.071,.084],[.115,.04,.045],[.12,0,0]],true);
 const shirt=loft([[-.09,0,0],[-.055,.17,.113],[.035,.173,.119],[.065,.177,.121],[.084,.17,.118],[.19,.157,.11],[.26,.155,.108],[.285,.159,.112],[.307,.157,.108],[.46,.169,.115],[.65,.19,.127],[.78,.207,.136,.006],[.89,.218,.126],[.966,.216,.109],[1.02,.18,.087],[1.073,.085,.074],[1.08,0,0]]);
 const quad=profile([[-.15,0],[-.08,.83],[.1,1],[.32,.98],[.5,.88],[.72,.75],[.9,.61],[1,.59],[1.1,0]]);
 const calf=profile([[-.11,0],[-.03,.85],[.13,.93],[.28,1],[.39,.93],[.54,.73],[.78,.49],[.96,.47],[1.03,.48],[1.1,0]]);
 const sleeve=profile([[-.36,0],[-.29,.56],[-.18,.88],[0,1],[.55,.96],[.96,.89],[1,.91],[1.01,0]]);
 const pants=profile([[-.31,0],[-.19,.8],[0,.98],[.35,1],[.94,.94],[1,.96],[1.01,0]]);
 const sole=loft([[-.088,0,0,.055],[-.084,.053,.128,.055],[-.073,.057,.14,.055],[-.058,.058,.14,.055],[-.055,0,0,.055]]);
 const upper=loft([[-.061,.058,.138,.055],[-.043,.057,.135,.055],[-.03,.053,.126,.048],[-.014,.05,.09,.017],[.012,.045,.061,-.009],[.024,.043,.055,-.011],[.025,0,0]]);
 
 const pad=document.createElement('canvas');pad.width=pad.height=128;
 const brush=pad.getContext('2d'),fade=brush.createRadialGradient(64,64,0,64,64,64);
 fade.addColorStop(0,'#000b');fade.addColorStop(1,'#0000');brush.fillStyle=fade;brush.fillRect(0,0,128,128);
 const contacts=[1,2].map(()=>{const m=new T.Mesh(new T.PlaneGeometry(.34,.55),new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;scene.add(m);return m});
 const floor=new T.Mesh(new T.CylinderGeometry(1.12,1.14,.04,80),new T.MeshStandardMaterial({color:0x21434c}));floor.position.y=-.025;scene.add(floor);
 for(const r of [.7,1.08]){
  const ring=new T.Mesh(new T.RingGeometry(r,r+.005,100),new T.MeshBasicMaterial({color:0x548185}));ring.rotation.x=-Math.PI/2;scene.add(ring)
 }
 oval(V(0,.002,0),.46,.005,.39,0x122d35);const permanent=used;
 let yaw=.78,pitch=.14,zoom=1,target=V(0,.94,0),factor=1;
 function paint(){
  cam.position.copy(target).add(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5));
  cam.lookAt(target);cam.zoom=zoom*factor;cam.updateProjectionMatrix();render.render(scene,cam);
 }
 function pose(t,replay){
  for(const m of contacts)m.visible=true;used=permanent;const limbs=[];
  const routine=replay?.type??$('routine').value,n=routine==='SideSquat'?'Squat':routine||replay?.joint||selected(),active=(replay?.side??$('side').value)==='left'?1:-1;
  const {lift,secondary}=motion(n,t,!!routine),bad=false;
  $('tag').textContent=bad?'DEMO · Yayınma nümunəsi':'DEMO · 3D';
  const rad=d=>d*Math.PI/180,deg=routine?0:demoPose(n,replay?.side??$('side').value,t).direction;
  const sitting=n==='Knee'||n==='Ankle',squat=n==='Squat',lunge=n==='Lunge';
  const breath=Math.sin(t*1.64),drive=n==='Hip'?Math.cos(rad(deg)):0;
  const load=n==='Hip'?.52+.48*Math.sqrt(drive):0,shift=-active*.119*load;
  const h=V(shift,sitting?.55:squat?.94-.35*lift:lunge?.835-.255*lift:.952-.008*drive,squat?-.28*lift:sitting?-.19:lunge?.065*lift:0);
  const s=plus(h,-active*.031*load,.55,squat?Math.min(.34,Math.max(0,.14*lift+.004*secondary)):bad&&['Knee','Lunge','Forward'].includes(n)?.22*lift:sitting?.045:.015-.048*drive+(n==="Hip"?.006*secondary:lunge?Math.min(.11,Math.abs(secondary)*.005):0));
  s.y=h.y+Math.sqrt(.55**2-(s.z-h.z)**2)+.003*breath;
  const body=span(h,s,1,jersey,shirt,1+.014*breath);
  body.rotateY(-active*.095*drive);
  oval(plus(h,0,.005,-.009),.186,.115,.128,shorts);
  const head=plus(s,0,.205,.035+.006*breath);
  span(s,head,.062,skin,tube);oval(plus(s,0,.037,0),.092,.023,.079,0x123946);
  const first=used;
  mesh(skull,skin,head);
  oval(plus(head,0,.077,-.017),.091,.075,.108,hair);
  oval(plus(head,0,.032,-.051),.087,.099,.061,hair);
  for(let i=0;i<8;i++){
   const tuft=oval(plus(head,(i-3.5)*.018,.1+.011*Math.sin(i*.65),.034),.029,.041,.06,hair);
   tuft.rotation.z=-.55;tuft.rotation.x=-.32
  }
  oval(plus(head,0,-.058,.093),.023,.002,.002,0x743d31);
  oval(plus(head,0,-.063,.092),.017,.003,.003,0xb96b54);
  const blink=1-.95*Math.pow(Math.max(0,Math.cos(t*1.85+1)),110);
  for(const d of [-1,1]){
   oval(plus(head,d*.08,-.014,-.002),.013,.025,.014,skin);
   oval(plus(head,d*.032,0,.081),.014,.005*blink,.004,0xdbc7ae);
   oval(plus(head,d*.032,0,.085),.0047,.005*blink,.002,hair);
   oval(plus(head,d*.034,.016,.09),.021,.0035,.003,hair).rotation.z=-d*.09;
   oval(plus(head,d*.077,.042,.008),.013,.042,.038,hair)
  }
  const turn=new T.Quaternion().setFromEuler(new T.Euler((sitting?.13:.022)+.018*breath,.035*Math.sin(.84*t)+active*.07*drive,0));
  for(let i=first;i<used;i++){const m=pool[i];m.position.sub(head).applyQuaternion(turn).add(head);m.quaternion.premultiply(turn)}
  for(const d of [-1,1]){
   const on=d===active,A=plus(s,d*.195,-.012,d*active*.021*drive),H=plus(h,d*.102,0,0);
   let E=plus(A,d*.052,-.301,-.031-d*active*.103*drive),W=plus(E,-d*.015,-.267,.086-d*active*.048*drive),K=plus(H,d*.024,-.435,0),F=plus(K,d*.018,-.435,0),foot=0;
   if(!sitting&&!squat&&!lunge){
    F=V(d*.137,.088,0);
    const axis=F.clone().sub(H),forward=V(0,0,1);
    forward.addScaledVector(axis,-axis.dot(forward)/axis.lengthSq()).normalize();
    K=mix(H,F,.5).addScaledVector(forward,Math.sqrt(Math.max(0,.437**2-axis.lengthSq()/4)))
   }
   if(sitting){
    K=plus(H,0,0,.43);const a=rad(on&&n==='Knee'?(routine?65*lift:90-deg):0);
    F=plus(K,0,on&&n==="Ankle"?-.29:-.462*Math.cos(a),on&&n==="Ankle"?.332:.462*Math.sin(a));foot=on&&n==='Ankle'?rad(-deg):a;
    E=plus(A,d*.04,-.284,.088);W=plus(E,-d*.098,-.131,.222)
   }
   if(squat||lunge){
    F=V(d*(squat?.27:.135),.09,squat?.035:on?.37:-.41);
    if(lunge&&!on){
     foot=-.42-.71*lift;
     F.y=.084*Math.cos(foot)-.184*Math.sin(foot);
     F.z=-.226-.184*Math.cos(foot)-.084*Math.sin(foot)
    }
    const axis=F.clone().sub(H),bend=V(squat?d*(bad?-.22:.37):0,0,1);
    bend.addScaledVector(axis,-axis.dot(bend)/axis.lengthSq()).normalize();
    K=mix(H,F,.5).addScaledVector(bend,Math.sqrt(Math.max(0,.44**2-axis.lengthSq()/4)));
    E=plus(A,d*.025,-.254+.03*lift,.16+.048*lift);W=plus(E,-d*.158,.119,.166)
   }
   if(on&&n==='Hip'){K=plus(H,0,-.435*Math.sin(rad(deg)),.435*Math.cos(rad(deg)));F=plus(K,0,-.425+.024*drive,-.028-.11*drive);foot=-.13*drive}
   if(n==='Lateral'||on&&['Shoulder','Forward'].includes(n)){
    const a=rad(routine?lift*(bad&&d<0&&n==='Lateral'?55:100):90-deg);
    const v=V(n==='Forward'?0:d*Math.sin(a),-Math.cos(a),n==='Forward'?Math.sin(a):0);
    A.y+=.029*Math.sin(a);E=A.clone().addScaledVector(v,.312);W=E.clone().addScaledVector(v,.277);W.z+=.024*Math.sin(a);const flex=rad(Math.max(-25,Math.min(35,secondary)));W.sub(E).applyAxisAngle(n==="Forward"?V(1,0,0):V(0,1,0),-d*flex).add(E)
   }
   if(on&&(n==='Elbow'||n==='Wrist')){
    const drift=n==="Elbow"?rad(Math.max(-18,Math.min(18,secondary))):0,a=rad(n==='Wrist'?90:routine?100*lift:90-deg)+drift;
    E=plus(A,d*.048,-.307*Math.cos(drift),.307*Math.sin(drift));W=plus(E,0,-.28*Math.cos(a),.28*Math.sin(a))
   }

   span(H,K,.099,skin,quad,1.12);span(H,mix(H,K,.59),.101,shorts,pants,1.16);
   oval(K,.059,.078,.064,skin);span(K,F,.064,skin,calf,1.1);
   span(mix(K,F,.71),F,.037,ice,tube,1.12);
   span(mix(K,F,.75),mix(K,F,.77),.038,jersey,tube,1.14);
   const shadow=contacts[d===1?1:0];shadow.position.set(F.x,.008,F.z+.045);
   shadow.material.opacity=Math.max(.08,1-(F.y-.088)*4);
   const begin=used;
   mesh(sole,ice,F);mesh(upper,shoe,F);
   for(let j=0;j<4;j++)oval(plus(F,0,.004-j*.01,.048+j*.02),.037,.004,.005,ice);
   const shoeTurn=new T.Quaternion().setFromEuler(new T.Euler(-foot,d*.09,0,'YXZ'));
   for(let i=begin;i<used;i++){const m=pool[i];m.position.sub(F).applyQuaternion(shoeTurn).add(F);m.quaternion.premultiply(shoeTurn)}
   span(A,E,.062,skin);span(A,mix(A,E,.44),.072,jersey,sleeve,1.08);
   oval(E,.043,.057,.043,skin);span(E,W,.048,skin,calf);
   if(on)span(mix(E,W,.79),mix(E,W,.91),.032,0x142732,tube);
   const dir=W.clone().sub(E).normalize();
   if(on&&n==='Wrist')dir.applyAxisAngle(V(1,0,0),rad(deg));
   limbs.push([d,A,E,W,H,K,F,foot,dir]);
   const palm=W.clone().addScaledVector(dir,.084);
   span(W,palm,.029,skin,tube,1.28);
   const across=V(1,0,0).cross(dir).normalize();
   for(let j=0;j<4;j++){
    const root=palm.clone().addScaledVector(across,(j-1.5)*.018);
    const tip=root.clone().addScaledVector(dir,[.056,.066,.061,.046][j]);
    const curl=n==="Wrist"&&on?.003:.019+.004*breath;const knuckle=mix(root,tip,.52);tip.x-=d*curl;span(root,knuckle,.009,skin,tube);span(knuckle,tip,.008,skin,tube);oval(tip,.008,.008,.008,skin)
   }
   oval(plus(mix(W,palm,.6),-d*.033,.012,0),.017,.022,.028,skin);
   if(on){
    target=sitting?V(0,.78,.24):V(0,.94,0);factor=sitting?1.16:1;
    if(n==='Wrist'||n==='Ankle'){target=n==='Wrist'?W:F;factor=3.25}
   }
  }
  for(let i=permanent;i<used;i++)pool[i].visible=false;
  human.update(h,s,turn,limbs,V(1,0,active*.09*drive));
  if(sitting||n==='Ankle'){
   oval(V(0,.427,-.19),.31,.041,.253,0x597785);
   for(const d of [-1,1])for(const z of [-.33,-.04])span(V(d*.17,0,z),V(d*.17,.426,z),.021,0x71909a,tube)
  }
  for(let i=used;i<pool.length;i++)pool[i].visible=false;
  paint()
 }

 let previous=null;
 function follow(points){
  const needed=[11,12,13,14,15,16,23,24,25,26,27,28];
  if(!points||points.length<33||needed.some(i=>!points[i]||points[i].visibility<.32||![points[i].x,points[i].y,points[i].z].every(Number.isFinite))){previous=null;return false}
  const p=points.map(({x,y,z},i)=>{
   const v=V(x,-y,-z);return previous?previous[i].clone().lerp(v,.57):v
  });previous=p;
  const unit=(a,b)=>p[b].clone().sub(p[a]).normalize(),mid=(i)=>mix(p[i],p[i+1],.5);
  const axis=unit(12,11),base=mid(23),spine=mid(11).sub(base).normalize(),h=V(0,0,0),s=spine.multiplyScalar(.55),limbs=[];
  let low=Infinity;
  for(const i of [0,1]){
   const d=i?-1:1,H=axis.clone().multiplyScalar(d*.103),A=axis.clone().multiplyScalar(d*.205).add(s);
   const K=H.clone().addScaledVector(unit(23+i,25+i),.45),F=K.clone().addScaledVector(unit(25+i,27+i),.408);
   const E=A.clone().addScaledVector(unit(11+i,13+i),.297),W=E.clone().addScaledVector(unit(13+i,15+i),.263);
   const dir=p[19+i].visibility>.5?unit(15+i,19+i):unit(13+i,15+i);
   const foot=p[31+i].visibility>.5?Math.asin(T.MathUtils.clamp(unit(29+i,31+i).y,-.8,.8)):0;
   low=Math.min(low,F.y);limbs.push([d,A,E,W,H,K,F,foot,dir])
  }
  h.y=.109-low;s.y+=h.y;
  for(let i=permanent;i<pool.length;i++)pool[i].visible=false;
  for(const m of contacts)m.visible=false;
  human.update(h,s,new T.Quaternion(),limbs,axis);
  target=V(0,.94,0);factor=.95;paint();return true
 }
 return {pose,follow,reset(){previous=null},rotate(dx,dy){yaw-=dx;pitch=Math.max(-.38,Math.min(.95,pitch+dy));paint()},preset(a){yaw=a*Math.PI/180;pitch=.075;zoom=1;paint()},zoom(v){zoom=Math.max(.6,Math.min(2.8,zoom*v));paint()}}
}
let athlete3D,flatMode=false,drag3D=null;
const orbit=$('orbit'),angles=$('angles');
function updateOrbit(t){
 angles.hidden=mode==='idle';orbit.hidden=angles.hidden||flatMode;
 $('flat').textContent=mode==='demo'?'2D':flatMode?'Moti 3D':'Orijinal';
 $('orbitHelp').textContent=mode==='demo'?motion($('routine').value||selected(),t).source+' · Videodan uyğunlaşdırılıb. Modeli sürüşdürüb çevir.':'Tam bədəni göstərən video və ya kamera ilə Moti 3D-ni seç.';
 $('flat').setAttribute('aria-pressed',String(flatMode));
 if(flatMode&&mode==='demo')$('tag').textContent='DEMO · 2D';if(!orbit.hidden)try{athlete3D??=createAthlete();if(mode==="demo")athlete3D.pose(t);else if(!athlete3D.follow(realPose)){orbit.hidden=true;$('orbitHelp').textContent="Bütün bədən görünməlidir. İzləmə bərpa olunanda Moti 3D görünəcək."}else $('orbitHelp').textContent="Videodan təxmini 3D poza · Görüntünü sürüşdürüb çevir."}
 catch(err){console.error(err);orbit.hidden=true;flatMode=true;$('orbitHelp').textContent='3D açılmadı. WebGL dəstəyini yoxla.'}
}
$('flat').onclick=()=>{flatMode=!flatMode;updateOrbit(lastTime)};
for(const btn of angles.querySelectorAll('[data-deg]'))btn.onclick=()=>{
 flatMode=false;updateOrbit(lastTime);athlete3D?.preset(Number(btn.dataset.deg)===90&&$('side').value==='right'?-90:Number(btn.dataset.deg))
};
$('nearer').onclick=()=>{flatMode=false;updateOrbit(lastTime);athlete3D?.zoom(1.2)};
$('farther').onclick=()=>{flatMode=false;updateOrbit(lastTime);athlete3D?.zoom(1/1.2)};
orbit.onpointerdown=e=>{orbit.setPointerCapture(e.pointerId);drag3D=e};
orbit.onpointermove=e=>{
 if(drag3D?.pointerId!==e.pointerId)return;
 athlete3D.rotate((e.clientX-drag3D.clientX)*6.28/orbit.clientWidth,(e.clientY-drag3D.clientY)*2/orbit.clientHeight);drag3D=e
};
orbit.onlostpointercapture=()=>drag3D=null;
