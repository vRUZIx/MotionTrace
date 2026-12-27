const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict');
const ctx=vm.createContext({assert,console,Path2D:class{}});
for(const file of ['core.js','form.js','balance.js','motion.js','demo.js','balance-ui.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
vm.runInContext(`
const ctx=new Proxy({},{get:()=>()=>{}}),line=(_,points)=>points.flat().forEach(v=>assert.ok(Number.isFinite(v))),joint=(x,y)=>assert.ok(Number.isFinite(x+y));
const cells={get:()=>({})},bg=()=>{},side={value:'left'},$=()=>side;
let selected=()=>'',list=[];
for(const [type,pr] of Object.entries(profiles)){
 for(const limb of ['left','right']){
 side.value=limb;
 const c=new BalanceCheck(type);
 selected=()=>pr.joint;
 for(let i=0;i<300;i++)balanceDemo(i/20,c);
 const f=c.summary();console.log(type,limb,JSON.stringify(f));
 assert.ok(f.total>=2);assert.equal(f.ok,f.total);assert.ok(validForm(f,pr.joint,'camera'));
 assert.equal(f.results[0].pair.length,pr.both?2:1);
 assert.ok(balanceFrame(type,limb,[],960,600).error);
 assert.equal(validForm({...f,results:[{},{}]},pr.joint,'camera'),false);
 list.push({form:f,limb:pr.both?'both':limb});
 }
}
assert.equal(dailyPairs(list).length,Object.keys(profiles).length);assert.ok(dailyPairs(list).every(x=>x.includes('Fərq')));
assert.ok(dailyPairs([list[2]])[0].includes('sağ'));
console.log('51 balance checks passed')
`,ctx)
