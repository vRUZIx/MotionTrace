const {measure,Counter}=require('./core.js'), assert=require('node:assert/strict');
const p=[],pt=(x,y,visibility=1)=>({x,y,visibility});
p[23]=pt(.25,.25);p[25]=pt(.5,.5);p[27]=pt(.625,0);
assert.equal(measure(p,'left',1000,500).angle,90);
p[27]=pt(.75,.75);assert.equal(measure(p,'left',1000,500).angle,180);
assert.ok(measure(p,'right',1000,500).reason);
p[27].visibility=.4;assert.match(measure(p,'left',1000,500).reason,/ankle/);
p[27]=pt(.5,.5);assert.ok(measure(p,'left',1000,500).reason);
p[27]=pt(2,.5);assert.ok(measure(p,'left',1000,500).reason);
assert.ok(measure([],'left',1000,500).reason);
let t=0,c=new Counter();function feed(...a){for(const x of a)c.step(x,t+=60);return c.count}
const up=[160,161,162],down=[90,95,99];
assert.equal(feed(...up,...down,...up),1);
assert.equal(feed(...down,null,...up),1);
assert.equal(feed(90,92,...up),1);
feed(...down);t+=800;assert.equal(feed(...up),1);
assert.equal(feed(...down,...up,...down,...up),3);
const {jointsMap,sampleEMG,parseEMG}=require('./core.js');
for(const [key,[ids,low,high]] of Object.entries(jointsMap)){
 for(const off of [0,1]){
  const pts=[],side=off?'right':'left';
  ids.forEach((id,i)=>pts[id+off]=[pt(.25,.5),pt(.5,.5),pt(.5,.75)][i]);
  assert.equal(measure(pts,side,720,540,key).angle,90);
  pts[ids[1]+off].visibility=.1;assert.ok(measure(pts,side,720,540,key).reason);
 }
 const ctr=new Counter(low,high);
 [high,low,high].forEach(value=>{for(let i=0;i<3;i++)ctr.step(value,t+=60)});
 assert.equal(ctr.count,1)
}
assert.deepEqual(parseEMG(sampleEMG).map(r=>r.delta),[1,null,0]);
assert.equal(parseEMG(sampleEMG.replace('35,45','56,66'))[0].delta,-10);
for(const error of ['46,10,0,1','-1,20,,','10,30,21,12','10,20,1,','10,abc,,','10,20,,5'])assert.throws(()=>parseEMG(sampleEMG.replace('46,62,35,45',error)));
const {Track}=require('./core.js');
const knee=new Track('Knee','left'),hip=new Track('Hip','left');
knee.add({angle:170},0,'test');hip.add({angle:120},0,'test');
assert.ok(knee.add({angle:65},.04,'test').reason);
assert.equal(hip.valid,1);
assert.equal(knee.summary().coverage,50);
knee.add({angle:123},.64,'test');
assert.equal(knee.summary().interruptions,1);
assert.equal(knee.summary().range,'123° – 170°');
assert.ok(knee.summary().top.includes('Abrupt'));
assert.equal(hip.summary().range,'120° – 120°');
const {projection}=require('./core.js');
assert.equal(projection(0).angle.toFixed(1),'120.0');
assert.equal(projection(45).angle.toFixed(1),'101.5');
assert.equal(projection(75).angle.toFixed(1),'48.3');
console.log('60 checks passed');
