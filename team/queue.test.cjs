const assert=require('node:assert/strict'),tasks=require('./tasks.json'),{plan}=require('./queue.cjs')
const data=tasks.map(t=>({number:t.number,state:'open',labels:[{name:t.priority},...t.hold?[{name:'mt:hold'}]:[]]}))
assert.equal(new Set(tasks.map(t=>t.number)).size,14)
const next=()=>plan(data).filter(t=>t.next).map(t=>t.id)
assert.deepEqual(next(),['MT-02','MT-05','MT-12'])
data[1].state='closed'
assert(next().includes('MT-04'))
data[0].labels.pop()
assert(next().includes('MT-01'))
data[5].labels=[{name:'P0'}]
assert(next().includes('MT-06'))
console.log('Queue checks passed')
