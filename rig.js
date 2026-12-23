function humanRig(T,scene){
 const data=Uint8Array.from(atob('__HUMAN__'),c=>c.charCodeAt(0)),v=new DataView(data.buffer),size=v.getUint32(12,true);
 const doc=JSON.parse(new TextDecoder().decode(data.subarray(20,20+size)));
 const buf=i=>{const part=doc.bufferViews[i],k=28+size+(part.byteOffset||0);return data.slice(k,k+part.byteLength).buffer};
 const tex=i=>{const u=URL.createObjectURL(new Blob([buf(i)],{type:'image/jpeg'})),m=new T.TextureLoader().load(u,()=>URL.revokeObjectURL(u));m.flipY=false;return m};
 const map=tex(4);map.colorSpace=T.SRGBColorSpace;
 const geo=new T.BufferGeometry(),pos=new Float32Array(buf(0)),ids=[],weights=[];
 const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);

 const twins=[],tri=new Uint32Array(buf(3)),keys=new Map(),graph=[],arm=new Set(),stack=[];
 for(let i=0;i<pos.length;i+=3){
  const k=pos.slice(i,i+3).join(),n=i/3;graph[n]=new Set();
  if(keys.has(k)){const j=keys.get(k);graph[n].add(j);graph[j].add(n)}
  twins[n]=keys.get(k)??n;keys.set(k,n);
  if(Math.abs(pos[i])>.31&&pos[i+1]<.14)stack.push(n)
 }
 for(let i=0;i<tri.length;i+=3)for(let k=0;k<3;k++){
  const a=tri[i+k],b=tri[i+(k+1)%3];graph[a].add(b);graph[b].add(a)
 }
 while(stack.length){
  const i=stack.pop();if(arm.has(i)||pos[3*i+1]>.419||Math.abs(pos[3*i])<.161)continue;
  arm.add(i);for(const j of graph[i])stack.push(j)
 }
 for(let i=0;i<pos.length;i+=3){
  const x=Math.abs(pos[i]),y=pos[i+1]+=.95724,d=pos[i]>0?2:8;
  let a=0,b=1,q=smooth(1.57,1.69,y);
  if(arm.has(i/3)||(y>=1.375&&y<1.64&&x>.166)){
   if(y>1.36){a=0;b=d;q=Math.max(smooth(.17,.234,x),smooth(1.36,1.5,2.86-y))}
   else if(y>1.085){a=d;b=d+1;q=1-smooth(1.165,1.298,y)}
   else {a=d+1;b=d+2;q=1-smooth(.94,1.025,y)}
  }else if(y<1.11){
   if(y>.65){a=0;b=d+3;q=(1-smooth(.84,1.08,y))*smooth(0,.056,x)}
   else if(y>.24){a=d+3;b=d+4;q=1-smooth(.448,.592,y)}
   else {a=d+4;b=d+5;q=1-smooth(.084,.178,y)}
  }
  ids.push(a,b,0,0);weights.push(1-q,q,0,0)
 }

 let values=graph.map((_,i)=>{const row=new Float32Array(14);for(let j=i*4;j<i*4+2;j++)row[ids[j]]+=weights[j];return row});
 for(let pass=0;pass<5;pass++)values=graph.map((neighbors,i)=>{
  const r=values[i].slice();for(const j of neighbors)for(let k=0;k<14;k++)r[k]+=values[j][k];
  return r.map(v=>v/(1+neighbors.size))
 });
 values.forEach((row,i)=>{
  row=values[twins[i]];
  const top=Array.from(row.keys()).sort((a,b)=>row[b]-row[a]).slice(0,4),sum=top.reduce((s,k)=>s+row[k],0);
  top.forEach((id,j)=>{ids[i*4+j]=id;weights[i*4+j]=row[id]/sum})
 });
 geo.setIndex(new T.BufferAttribute(new Uint32Array(buf(3)),1));
 for(const [key,array,n] of [['position',pos,3],['normal',new Float32Array(buf(1)),3],['uv',new Float32Array(buf(2)),2],['skinIndex',new Uint16Array(ids),4],['skinWeight',new Float32Array(weights),4]])geo.setAttribute(key,new T.BufferAttribute(array,n));
 const body=new T.SkinnedMesh(geo,new T.MeshStandardMaterial({map,roughness:.82,side:T.DoubleSide}));
 const bones=Array.from({length:14},()=>new T.Bone());body.add(...bones);scene.add(body);body.bind(new T.Skeleton(bones));body.frustumCulled=false;
 const V=(...p)=>new T.Vector3(...p),sub=(a,b)=>a.clone().sub(b);
 function bind(i,a,b,p,q,rot){
  const bone=bones[i],axis=sub(b,a),dest=sub(q,p);
  bone.quaternion.copy(rot||new T.Quaternion().setFromUnitVectors(axis.normalize(),dest.normalize()));
  bone.position.copy(p).sub(a.clone().applyQuaternion(bone.quaternion))
 }
 const base=V(0,.966,-.047),top=V(0,1.515,-.047);
 return {body,update(h,s,turn,limbs,sideAxis){
  const y=sub(s,h).normalize(),z=sideAxis.clone().cross(y).normalize(),x=y.clone().cross(z);
  const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
  bind(0,base,top,h,s,rot);
  const neck=V(0,1.62,-.027),neckPos=sub(neck,base).applyQuaternion(rot).add(h);
  bind(1,neck,top,neckPos,s,rot.clone().multiply(turn));
  for(const [d,A,E,W,H,K,F,foot,dir] of limbs){
   const i=d>0?2:8,a=V(d*.205,1.51,-.057),e=V(d*.294,1.229,-.083),w=V(d*.352,.987,.002);
   const hip=V(d*.103,.966,-.047),k=V(d*.141,.517,-.036),f=V(d*.176,.111,-.065);
   const shoulder=sub(a,base).applyQuaternion(rot).add(h),pelvis=sub(hip,base).applyQuaternion(rot).add(h);
   const toward=(a,b,p,l)=>sub(b,a).setLength(l).add(p);
   const elbow=toward(A,E,shoulder,a.distanceTo(e)),wrist=toward(E,W,elbow,e.distanceTo(w));
   const knee=toward(H,K,pelvis,hip.distanceTo(k)),ankle=toward(K,F,knee,k.distanceTo(f));
   bind(i,a,e,shoulder,elbow);bind(i+1,e,w,elbow,wrist);
   bind(i+2,w,V(d*.36,.829,.025),wrist,wrist.clone().add(dir));
   bind(i+3,hip,k,pelvis,knee);bind(i+4,k,f,knee,ankle);
   bind(i+5,f,f,ankle,ankle,sideAxis.length()?new T.Quaternion().setFromEuler(new T.Euler(-foot,Math.atan2(-x.z,x.x),0,'YXZ')):rot)
  }
 }}
}

