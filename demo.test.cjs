const assert=require('node:assert/strict');
const {measure,jointsMap,Counter}=require('./core.js');
const {demoPose,demoSpec}=require('./demo.js');
assert.deepEqual(Object.keys(demoSpec).sort(),Object.keys(jointsMap).sort());
const signatures=new Set();
for(const [name,[ids,lo,hi]] of Object.entries(jointsMap)){
 const spec=demoSpec[name];
 signatures.add([spec.pivot,spec.anchor,spec.period].join('/'));
 for(const side of ['left','right']){
  const counter=new Counter(lo,hi),angles=[];
  for(let i=0;i<=650;i++){
   const t=i/20, data=demoPose(name,side,t),p=[];
   data.points.forEach((q,k)=>{
    assert.ok(q.x>0&&q.x<1&&q.y>0&&q.y<1);
    const [x,y]=data.coords[k];
    assert.ok(Math.abs((side==='left'?q.x:1-q.x)*960-x)<1e-6&&Math.abs(q.y*600-y)<1e-6);
    p[ids[k]+Number(side==='right')]=q
   });
   const r=measure(p,side,960,600,name);
   assert.equal(r.angle==null,false);
   if(r.angle!=null)angles.push(r.angle);
   counter.step(r.angle,t*1000)
  }
  assert.ok(Math.min(...angles)<lo&&Math.max(...angles)>hi,name);
  assert.ok(counter.count>=1,name+' '+side);
 }
}
assert.equal(signatures.size,6);
console.log('Demo checks passed for 6 joints on both sides');

const {motion,samples}=require('./motion.js');
assert.equal(Object.keys(samples).length,9);
for(const key of [...Object.keys(samples),'Lateral']){
 const rows=samples[key==='Lateral'?'Shoulder':key].values;
 assert.ok(rows.length>24);
 assert.ok(rows.every(([a,b])=>a>=0&&a<=1000&&Number.isFinite(b)));
 assert.ok(rows.some(([a])=>a>970));
 for(const coach of [true,false]){
  const duration=(rows.length+(coach?10:0))/12;
  assert.ok(Math.abs(motion(key,duration,coach).lift-motion(key,0,coach).lift)<1e-5);
 }
}
console.log('All recorded curves verified');
for(const [key,clip] of Object.entries(samples)){
 const v=clip.values;
 for(let i=0;i<v.length-1;i++){
  const at=u=>motion(key,(i+u)/12);
  assert.ok(Math.abs(at(0).lift-v[i][0]/1000)<1e-6);
  for(const u of [.2,.5,.8]){
   const r=at(u);
   assert.ok(Number.isFinite(r.secondary));
   assert.ok(r.lift>=Math.min(v[i][0],v[i+1][0])/1000-1e-8);
   assert.ok(r.lift<=Math.max(v[i][0],v[i+1][0])/1000+1e-8);
  }
  if(i>0)assert.ok(Math.abs(at(.0001).lift+at(-.0001).lift-2*at(0).lift)<1e-6);
 }
}
console.log('Smooth interpolation verified across nine motion recordings');
