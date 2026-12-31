function createAthlete(canvas=$('orbit')){
 const T=window.THREE,V=(...xyz)=>new T.Vector3(...xyz),scene=new T.Scene();
 const render=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 render.setSize(1152,720,false);render.setClearColor(0x102c35);
 const human=humanRig(T,scene,rigData);
 const cam=new T.OrthographicCamera(-1.74,1.74,1.0875,-1.0875,.01,30);
 const backdrop=document.createElement('canvas');backdrop.width=512;backdrop.height=320;
 const brushBg=backdrop.getContext('2d'),glow=brushBg.createRadialGradient(264,130,5,256,175,307);
 glow.addColorStop(0,'#426566');glow.addColorStop(.65,'#203e45');glow.addColorStop(1,'#0a222b');
 brushBg.fillStyle=glow;brushBg.fillRect(0,0,512,320);
 scene.background=new T.CanvasTexture(backdrop);scene.background.colorSpace=T.SRGBColorSpace;
 scene.add(new T.HemisphereLight(0xfff5e6,0xb4c9cc,1.32));
 render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap;
 human.body.castShadow=human.body.receiveShadow=true;
 for(const [x,y,z,c,i] of [[3,5,3,0xffe0c6,3.05],[-3,2,-3,0xb9ffed,3.7],[-2,2,4,0xd9ecff,.86]]){
  const light=new T.DirectionalLight(c,i);light.position.set(x,y,z);scene.add(light);
  if(x===3){
   light.castShadow=true;light.shadow.mapSize.set(1024,1024);
   Object.assign(light.shadow.camera,{top:2.1,bottom:-1.3,left:-1.5,right:1.5,near:.5,far:11});
   light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=.009;light.shadow.bias=-.0002
  }
 }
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
 const tube=profile([[-.06,0],[0,1],[1,1],[1.06,0]]);
 function span(a,b,r,color,g=tube){
  const v=b.clone().sub(a),m=mesh(g,color,a);m.scale.set(r,v.length(),r);m.quaternion.setFromUnitVectors(up,v.normalize());m.castShadow=true;return m
 }
 const pad=document.createElement('canvas');pad.width=pad.height=128;
 const brush=pad.getContext('2d'),fade=brush.createRadialGradient(64,64,0,64,64,64);
 fade.addColorStop(0,'#000b');fade.addColorStop(1,'#0000');brush.fillStyle=fade;brush.fillRect(0,0,128,128);
 const contacts=[1,2].map(()=>{const m=new T.Mesh(new T.PlaneGeometry(.34,.55),new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;scene.add(m);return m});
 const floor=new T.Mesh(new T.CylinderGeometry(1.12,1.14,.04,80),new T.MeshStandardMaterial({color:0x30494f}));floor.receiveShadow=true;floor.position.y=-.021;scene.add(floor);
 for(const r of [.7,1.08]){
  const ring=new T.Mesh(new T.RingGeometry(r,r+.005,100),new T.MeshBasicMaterial({color:0x638084}));ring.rotation.x=-Math.PI/2;scene.add(ring)
 }
 const permanent=used;
 let yaw=.78,pitch=.14,zoom=1,target=V(0,.94,0),factor=1;
 function paint(){
  cam.position.copy(target).add(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5));
  cam.lookAt(target);cam.zoom=zoom*factor;cam.updateProjectionMatrix();render.render(scene,cam);
 }
 // Two-link IK using the rest mesh lengths. Project the bend direction onto
 // the plane normal to the hip-to-ankle axis, so planted ankles stay put.
 function legIK(H,F,pole){
  const a=Math.hypot(.038,.449,.011),b=Math.hypot(.035,.406,.029);
  const axis=F.clone().sub(H),len=T.MathUtils.clamp(axis.length(),Math.abs(a-b)+1e-5,a+b-1e-5);
  axis.normalize();pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const mid=(a*a-b*b+len*len)/(2*len);
  return H.clone().addScaledVector(axis,mid).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-mid*mid)))
 }
 function pose(t,replay){
  for(const m of contacts)m.visible=true;used=permanent;const limbs=[];
  const routine=replay?.type??$('routine').value,n=routine==='SideSquat'?'Squat':routine||replay?.joint||selected(),active=(replay?.side??$('side').value)==='left'?1:-1;
  const {lift,secondary}=motion(n,t,!!routine);
  if(!replay)$('tag').textContent='DEMO · 3D';
  const rad=d=>d*Math.PI/180,deg=routine?0:demoPose(n,replay?.side??$('side').value,t).direction;
  const sitting=n==='Knee'||n==='Ankle',squat=n==='Squat',lunge=n==='Lunge';
  const guidedLeg=profiles[n]?.standing;
  const breath=Math.sin(t*1.64),drive=guidedLeg?lift:n==='Hip'?Math.cos(rad(deg)):0;
  const load=guidedLeg?1-(1-lift)**3:n==='Hip'?.52+.48*Math.sqrt(Math.max(0,drive)):0,shift=-active*.119*load;
  const h=V(shift,sitting?.519:squat?.942-.345*lift:lunge?.83-.231*lift:.956-.008*drive,squat?-.225*lift:sitting?-.19:lunge?.065*lift:0);
  const s=plus(h,-active*.031*load,.55,squat?Math.min(.31,Math.max(0,.21*lift+.0032*secondary)):sitting?.022:.015-.048*drive+(n==="Hip"?.006*secondary:lunge?Math.min(.11,Math.abs(secondary)*.005):0));
  // A small counter-shift at the shoulders balances unilateral lifts.
  if(n==='Forward'||n==='Shoulder'||n==='ArmSide')s.x-=active*.014*lift;
  s.z+=.004*breath;s.y=h.y+Math.sqrt(.55**2-(s.z-h.z)**2-(s.x-h.x)**2);
  // Stabilize gaze while the torso tilts, leaving a little natural head movement.
  const lean=Math.atan2(s.z-h.z,s.y-h.y);
  const turn=new T.Quaternion().setFromEuler(new T.Euler((sitting?.09:.012)-lean*.67+.009*breath,.023*Math.sin(.84*t)+active*.055*drive,.012*Math.sin(1.3*t)));
  for(const d of [-1,1]){
   const on=d===active,A=plus(s,d*.195,-.012,d*active*.021*drive),H=plus(h,d*.102,0,0);
   let E=plus(A,d*(.057+.003*breath),-.301,-.022-d*active*.103*drive+.005*Math.sin(t*1.64-.38)),W=plus(E,-d*.015,-.267,.086-d*active*.048*drive),K=plus(H,d*.024,-.435,0),F=plus(K,d*.018,-.435,0),foot=0;
   if(!sitting&&!squat&&!lunge){
    F=V(d*.137,.111,0);
    K=legIK(H,F,V(0,0,1))
   }
   if(sitting){
    K=plus(H,d*.022,0,.45);const a=rad(on&&n==='Knee'?(routine?65*lift:90-deg):0);
    F=plus(K,0,on&&n==="Ankle"?-.29:-.408*Math.cos(a),on&&n==="Ankle"?.332:.408*Math.sin(a));foot=on&&n==='Ankle'?rad(-deg):a;
    E=plus(A,d*.064,-.284,.076);W=plus(E,-d*.052,-.116,.23)
   }
   if(squat||lunge){
    F=V(d*(squat?.235:.135),.111,squat?.035:on?.37:-.41);
    if(lunge&&!on){
     foot=-.42-.71*lift;
     F.y=.111*Math.cos(foot)-.185*Math.sin(foot);
     F.z=-.226-.185*Math.cos(foot)-.111*Math.sin(foot)
    }
    K=legIK(H,F,V(squat?d*.235:0,0,1));
    E=plus(A,d*.06,-.246+.036*lift,.162+.045*lift+.006*breath);
    W=plus(E,-d*.176,.106+.02*lift,.145)
   }
   if(on&&n==='Hip'){K=plus(H,0,-.435*Math.sin(rad(deg)),.435*Math.cos(rad(deg)));F=plus(K,0,-.425+.024*drive,-.028-.11*drive);foot=-.13*drive}
   if(on&&guidedLeg){
    const {thigh,shin}=guidedAngles(n,lift),lateral=n==='LegSide';
    const legVector=(angle,length)=>V(lateral?d*length*Math.sin(angle):0,-length*Math.cos(angle),lateral?0:length*Math.sin(angle));
    K=H.clone().add(legVector(thigh,.43));
    F=K.clone().add(legVector(shin,.415));
    F.x+=d*.035;
    if(!lateral)foot=shin*.50
   }
   if(n==='LegSide'&&on){
    E=plus(A,d*.12,-.245,.135);W=plus(E,-d*.025,-.06,.27)
   }
   if(n==='Lateral'||on&&['ArmSide','Shoulder','Forward'].includes(n)){
    const a=n==='ArmSide'?guidedAngles(n,lift).arm:rad(routine?lift*100:90-deg);
    const v=V(n==='Forward'?0:d*Math.sin(a),-Math.cos(a),n==='Forward'?Math.sin(a):0);
    A.y+=.029*Math.sin(a);E=A.clone().addScaledVector(v,.312);W=E.clone().addScaledVector(v,.277);W.z+=.024*Math.sin(a);const flex=rad(Math.max(-25,Math.min(35,secondary)));W.sub(E).applyAxisAngle(n==="Forward"?V(1,0,0):V(0,1,0),-d*flex).add(E)
   }
   if(on&&(n==='Elbow'||n==='Wrist')){
    const drift=n==="Elbow"?rad(Math.max(-18,Math.min(18,secondary))):0,a=rad(n==='Wrist'?90:routine?100*lift:90-deg)+drift;
    E=plus(A,d*.048,-.307*Math.cos(drift),.307*Math.sin(drift));W=plus(E,0,-.28*Math.cos(a),.28*Math.sin(a))
   }

   const shadow=contacts[d===1?1:0];shadow.position.set(F.x,.005,F.z+.05);
   shadow.material.opacity=Math.max(.03,.88-(F.y-.111)*4);
   const dir=W.clone().sub(E).normalize();
   if(squat||lunge)dir.lerp(V(-d*.36,.82,.31),.68).normalize();
   if(on&&n==='Wrist')dir.applyAxisAngle(V(1,0,0),rad(deg));
   limbs.push([d,A,E,W,H,K,F,foot,dir]);
   if(on){
    target=sitting?V(0,.79,.24):V(0,.95,0);factor=sitting?1.15:.99;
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

 let previous=null,previousTime=null;
 function follow(points,stamp=performance.now()/1000){
  const needed=[11,12,13,14,15,16,23,24,25,26,27,28];
  if(!points||points.length<33||needed.some(i=>!points[i]||points[i].visibility<.32||![points[i].x,points[i].y,points[i].z].every(Number.isFinite))){previous=null;return false}
  const dt=stamp-previousTime;
  if(dt<0||dt>.32)previous=null;
  previousTime=stamp;
  const p=points.map(({x,y,z},i)=>{
   const v=V(x,-y,-z);
   if(previous){
    const distance=previous[i].distanceTo(v);
    const alpha=1-Math.exp(-dt*(12+Math.min(32,distance*190)));
    v.lerp(previous[i],1-alpha)
   }
   v.visibility=points[i].visibility;return v
  });previous=p;
  const unit=(a,b)=>p[b].clone().sub(p[a]).normalize(),mid=(i)=>mix(p[i],p[i+1],.5);
  const axis=unit(12,11),base=mid(23),spine=mid(11).sub(base).normalize(),h=V(0,0,0),s=spine.multiplyScalar(.55),limbs=[];
  let low=Infinity;
  for(const i of [0,1]){
   const d=i?-1:1,H=axis.clone().multiplyScalar(d*.103),A=axis.clone().multiplyScalar(d*.205).add(s);
   const K=H.clone().addScaledVector(unit(23+i,25+i),.45),F=K.clone().addScaledVector(unit(25+i,27+i),.408);
   const E=A.clone().addScaledVector(unit(11+i,13+i),.297),W=E.clone().addScaledVector(unit(13+i,15+i),.263);
   const dir=unit(13+i,15+i);if(p[19+i].visibility>.5)dir.lerp(unit(15+i,19+i),.58).normalize();
   const foot=p[31+i].visibility>.5&&p[29+i].visibility>.5?Math.asin(T.MathUtils.clamp(unit(29+i,31+i).y,-.8,.8)):0;
   low=Math.min(low,F.y);limbs.push([d,A,E,W,H,K,F,foot,dir])
  }
  h.y=.109-low;s.y+=h.y;
  for(let i=permanent;i<pool.length;i++)pool[i].visible=false;
  const headTurn=new T.Quaternion();
  if(p[0].visibility>.6&&p[7].visibility>.55&&p[8].visibility>.55){
   const face=p[0].clone().sub(mid(7)).normalize(),forward=axis.clone().cross(spine).normalize();
   const clamp=T.MathUtils.clamp;
   headTurn.setFromEuler(new T.Euler(clamp(-face.dot(spine.clone().normalize())-.12,-.45,.38),clamp(Math.atan2(face.dot(axis),face.dot(forward)),-.75,.75),0,'YXZ'))
  }
  human.update(h,s,headTurn,limbs,axis);
  limbs.forEach((l,i)=>{const m=contacts[i],f=l[6];m.visible=true;m.position.set(f.x,.005,f.z+.05);m.material.opacity=Math.max(.02,.9-(f.y-low)*5)});
  target=V(0,.94,0);factor=.95;paint();return true
 }
 return {pose,follow,reset(){previous=null},rotate(dx,dy){yaw-=dx;pitch=Math.max(-.38,Math.min(.95,pitch+dy));paint()},preset(a){yaw=a*Math.PI/180;pitch=.075;zoom=1;paint()},zoom(v){zoom=Math.max(.6,Math.min(2.8,zoom*v));paint()}}
}
let athlete3D,flatMode=false,drag3D=null;
const orbit=$('orbit'),angles=$('angles');
let rigData,loadingRig,threeReady;
function loadThree(){
 if(window.THREE)return Promise.resolve();
 return threeReady??=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src=assets.three;
  script.onload=()=>window.THREE?resolve():reject(Error('Three.js'));
  script.onerror=()=>reject(Error('Three.js'));
  document.head.append(script)
 }).catch(e=>{threeReady=null;throw e})
}
function loadRig(){
 return loadingRig??=Promise.all([assetBytes('human'),loadThree()]).then(([data])=>{
  rigData=data
 }).catch(error=>{loadingRig=null;throw error})
}
let orbitPending=false;
function prepareRig(){
 if(orbitPending)return;
 orbitPending=true;
 loadRig().then(()=>{
  if(mode!=='idle'&&!flatMode)updateOrbit(Math.max(lastTime,0))
 }).catch(()=>{
  if(mode==='idle'||flatMode)return;
  flatMode=true;orbit.hidden=true;
  $('flat').textContent='Moti 3D';
  $('orbitHelp').textContent='3D modeli yüklənmədi. İnterneti yoxla və Moti 3D düyməsinə toxun.'
 }).finally(()=>{orbitPending=false})
}
function updateOrbit(t){
 angles.hidden=mode==='idle';orbit.hidden=angles.hidden||flatMode;
 $('flat').textContent=mode==='demo'?'2D':flatMode?'Moti 3D':'Orijinal';
 $('orbitHelp').textContent=mode==='demo'?motion($('routine').value||selected(),t).source+(currentProfile()?.metric?' · Modeli sürüşdürüb çevir.':' · Videodan uyğunlaşdırılıb. Modeli sürüşdürüb çevir.'):'Tam bədəni göstərən video və ya kamera ilə Moti 3D-ni seç.';
 $('flat').setAttribute('aria-pressed',String(flatMode));
 if(!orbit.hidden&&!rigData){
  orbit.hidden=true;
  $('orbitHelp').textContent='Moti 3D yüklənir…';
  prepareRig();return
 }
 if(flatMode&&mode==='demo')$('tag').textContent='DEMO · 2D';if(!orbit.hidden)try{athlete3D??=createAthlete();if(mode==="demo")athlete3D.pose(t);else if(!athlete3D.follow(realPose,t)){orbit.hidden=true;$('orbitHelp').textContent="Bütün bədən görünməlidir. İzləmə bərpa olunanda Moti 3D görünəcək."}else $('orbitHelp').textContent="Videodan təxmini 3D poza · Görüntünü sürüşdürüb çevir."}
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
