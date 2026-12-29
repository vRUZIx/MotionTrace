const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const scope=vm.createContext({assert});
for(const file of ['core','form','balance'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),scope);
vm.runInContext(`
for(const fps of [10,12,24,30,60]){
 for(const type of [...Object.keys(profiles),'Elbow','Knee']){
  const run=(pattern)=>{
   const c=profiles[type]?new BalanceCheck(type):new FormCheck(type);
   for(let i=0;i<=fps*7;i++){
    const t=i/fps,phase=Math.max(0,t-1)%2;
    const a=pattern(t,phase),drift=Math.sin(3*i)*.6;
    const val=type==='Squat'?200-55*a+drift:(profiles[type]?.standing||['SideSquat','Lunge'].includes(type))?165-80*a+drift:16+72*a+drift;
    const x={ankleY:230-40*a,knee:170-(type==='March'?70*a:0),thigh:170,values:profiles[type]?.both?[val,val]:[val],sizes:[100],knees:1,elbows:[170],trunk:0,support:0,lens:[100,100,100],angle:type==='Elbow'?165-70*a+drift:90+70*a+drift};
    c.step(x,t);
   }
   return c.results;
  };
  const reps=run((t,p)=>Math.sin(p*Math.PI/2)**2);
  assert.equal(reps.length,3,type+' '+fps);
  assert.ok(reps.every((r,i)=>r.start<r.t&&(!i||r.start>reps[i-1].t)));
  assert.equal(run(()=>0).length,0);
  assert.equal(run(t=>t>=1?1:0).length,0);
  assert.equal(run(t=>t===2?1:0).length,0);
 }
}
const tr=new Track('Shoulder','left');
[15,15,15,48,80,80,80,48,15,15,15].forEach((angle,i)=>tr.add({angle},i*.08,'video'));
assert.equal(tr.counter.count,1);
`,scope);
console.log('Rep checks passed at 10, 12, 24, 30 and 60 fps');

vm.runInContext(`
{
 const knee=new FormCheck('Knee'),arm=new BalanceCheck('Forward'),march=new BalanceCheck('March');
 for(let i=0;i<=300;i++){
  const t=i/20,up=t>1&&t<13,blip=i===85||i===86;
  knee.step({angle:up&&!blip?150:90,trunk:0,support:0,lens:[1,1,up ? .72 : 1]},t);
  arm.step({values:[up?95:t<=1?5:29],trunk:0,elbows:[170],sizes:[100]},t);
  march.step({uncertain:up,ankleY:up?220:300,knee:up?110:175,thigh:up?100:175,values:[up?100:175],trunk:0,sizes:[100]},t);
  if(t<13){assert.equal(knee.results.length,0);assert.equal(arm.results.length,0)}
 }
 assert.equal(knee.results.length,1);assert.equal(arm.results.length,1);assert.equal(arm.active,false);
 assert.equal(march.results.length,0);
 const small=new FormCheck('Elbow');
 for(let i=0;i<=150;i++){
  const a=i>=20&&i<60?22:i>=80&&i<120?18:0;
  small.step({angle:165-a,trunk:0,support:0,lens:[1,1,1]},i/20)
 }
 assert.equal(small.results.length,2);
 small.gap('reset');assert.equal(small.minRise(),20)
}
`,scope);
console.log('PASS holds, transient dips, residual angles, uncertain legs and bounded range calibration');

vm.runInContext(`
for(const type of ['Elbow','Knee','ArmSide']){
 function sparse(sequence){
  const c=type==='ArmSide'?new BalanceCheck(type):new FormCheck(type);
  [0,0,0,0,...sequence].forEach((d,i)=>c.step({
   angle:type==='Knee'?90+d:165-d,trunk:0,support:0,lens:[1,1,1],
   values:[12+d],elbows:[165],sizes:[100]
  },i/4));
  return c.results.length
 }
 assert.equal(sparse([38,60,0,0]),1);
 assert.equal(sparse([0,70,0,0]),0);
 assert.equal(sparse([40,70,50,45]),0);
 assert.equal(sparse([40,70,0]),0);
 assert.equal(sparse([13,15,0,0]),0);
}
`,scope);
console.log('PASS sparse 4 FPS cycles, spikes and incomplete returns');
