const tasks=require('./tasks.json')
function plan(items){
 const rows=tasks.map(t=>{
  const issue=items.find(i=>i.number===t.number)
  if(!issue)throw Error('Missing '+t.id)
  const labels=issue.labels.map(l=>l.name)
  return {...t,priority:labels.find(l=>/^P[0-3]$/.test(l))||t.priority,active:labels.includes('mt:next'),
    hold:labels.includes('mt:hold'),closed:issue.state!=='open',assigned:labels.includes('mt:'+t.team)}
 }).sort((a,b)=>a.priority.localeCompare(b.priority)||a.number-b.number)
 const busy=new Set()
 for(const r of rows){
  r.next=!r.closed&&!r.hold&&!busy.has(r.team)
  if(r.next)busy.add(r.team)
 }
 return rows
}
module.exports=async({github,context,core})=>{
 const api=github.rest.issues
 const issues=[]
 for(const t of tasks)issues.push((await api.get({...context.repo,issue_number:t.number})).data)
 const rows=plan(issues)
 for(const r of rows){
  const args={...context.repo,issue_number:r.number}
  const labels=[]
  if(!r.assigned)labels.push('mt:'+r.team)
  if(r.next&&!r.active)labels.push('mt:next')
  if(r.active&&!r.next)await api.removeLabel({...args,name:'mt:next'})
  if(labels.length)await api.addLabels({...args,labels})
 }
 await core.summary.addHeading('MotionTrace · Növbə').addTable([['ID','Team','Priority','State'],...rows.map(r=>[r.id,r.team,r.priority,r.closed?'Closed':r.hold?'Hold':r.next?'Next':'Queue'])]).write()
}
module.exports.plan=plan
