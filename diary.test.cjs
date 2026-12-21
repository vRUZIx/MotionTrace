const {adherence:a,shiftDate,consistency:c}=require('./diary.js'),assert=require('node:assert/strict');
const p=[{from:'2026-12-14',week:[1,3,5,0]}],d='2026-12-20',r=[14,14,15,18].map(n=>({day:'2026-12-'+n}));
assert.equal(shiftDate('2027-01-01',-1),'2026-12-31');
assert.equal(shiftDate('2024-03-01',-1),'2024-02-29');
let x=a(d,p,r);
assert.deepEqual([x.due,x.met,x.streak,x.rate,x.days.length],[3,2,1,67,28]);
r.push({day:d});assert.equal(a(d,p,r).streak,2);
assert.equal(a(d,[...p,{from:d,week:[]}],r).due,3);
assert.equal(a(d,[],r).rate,null);
const rows=Array.from({length:17},(_,i)=>({t:i/4,angle:i%4===2?90:160,cycles:Math.floor(i/4)}));
assert.deepEqual(c(rows),{n:3,tempo:0,swing:0});
rows[6].angle=120;assert.ok(c(rows).swing>0);
rows[6].split=true;assert.equal(c(rows).tempo,null);
rows[6].split=false;rows[6].angle=null;assert.equal(c(rows).n,2);
console.log('10 diary checks passed')
