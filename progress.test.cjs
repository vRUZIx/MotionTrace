const assert=require('node:assert/strict'),stats=require('./progress.js');
const start='2026-12-28',end='2027-01-04';
const p={program:{start,end,days:[1,3],items:[
 {name:'A',side:'right',sets:2,unit:'reps',amount:4},
 {name:'B',side:'both',sets:1,unit:'seconds',amount:30}
]},rows:[],pain:true,span:true};
const read=(day,filter)=>stats(p,day,7,filter);
assert.equal(read('2026-12-27').percent,null);
assert.equal(read(start).due,3);
const r={exercise:'A',limb:'right',day:start,item:0,reps:4,pain:0,span:30};
p.rows=[r,{...r,reps:3,pain:4,span:50},{...r,item:undefined,pain:null,span:null}];
let s=read(start);
assert.equal(s.done,1);assert.equal(s.percent,33);
assert.equal(s.series.at(-1).pain,2);assert.equal(s.series.at(-1).span,40);
assert.equal(s.series.at(-2).pain,null);
p.rows.push(r,r,{exercise:'B',limb:'both',item:1,minutes:0.5,day:start},{...r,day:'2026-12-29'},{...r,day:end});
assert.equal(read(start).percent,100);assert.equal(read(start).overall,33);assert.equal(read(start).total,9);
assert.equal(read('2026-12-30').percent,50);
assert.equal(read(end).done,4);assert.equal(read('2027-01-30').due,9);
s=read(start,JSON.stringify(['B','both']));assert.equal(s.count,1);assert.equal(s.done,3);
p.pain=p.span=false;s=read(start);
assert.equal(s.series.at(-1).pain,null);assert.equal(s.series.at(-1).span,null);
p.program=null;assert.equal(read(start).percent,null);
console.log('PASS: progress, scheduled sets, consent, missing data, side and date filters');

for(const [a,b,label] of [[0,0,'—'],[0,840,'0%'],[1,840,'0,12%'],[1,10001,'<0,01%'],[1,100,'1%'],[3,3,'100%']])assert.equal(stats.completionLabel(a,b),label);
