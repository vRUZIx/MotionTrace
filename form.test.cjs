const {FormCheck,observation,validForm}=require('./form.js'),assert=require('node:assert/strict');
function test(type,options={}){
 const c=new FormCheck(type);
 for(let i=0;i<=65;i++){
 let d=i<=20?0:i<=40?(i-20)*3:Math.max(0,60-(i-40)*3);
 if(options.reverse&&i>=52&&i<=57)d=45;
 const x={angle:type==='Knee'?90+d:170-d,trunk:d>30&&options.trunk?22:0,support:d>30&&options.support?25:0,lens:[1,1,1]};
 if(options.hide&&i===35)x.error='lost';
 if(options.zoom&&i===35)x.lens[1]=.35;
 c.step(x,i*.05+(options.gap&&i>=35?1:0))
 }
 return c.summary()
}
for(const type of ['Knee','Elbow']){
 const a=test(type);
 assert.equal(a.ok,1);assert.equal(a.total,1);assert.equal(validForm(a,type,'camera'),true);
 assert.equal(validForm(a,type,'manual'),false);
 assert.equal(test(type,{support:true}).results[0].issues[type==='Knee'?'thigh':'arm'],25);
 assert.equal(test(type,{trunk:true}).results[0].issues.trunk,22);
 assert.ok(test(type,{reverse:true}).results[0].issues.reverse);
 for(const k of ['hide','gap','zoom']){const x=test(type,{[k]:true});assert.equal(x.total,0);assert.equal(x.lost,1)}
}
assert.ok(observation([],100,100,{name:'Knee',side:'left'},{}).error);
console.log('27 form checks passed')
