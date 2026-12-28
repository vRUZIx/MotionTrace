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
