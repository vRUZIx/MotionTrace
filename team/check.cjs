const {execFileSync}=require('node:child_process')
const suites={
 Camera:['test.cjs','form.test.cjs','balance.test.cjs','counting.test.cjs','camera.test.cjs'],
 QA:['diary.test.cjs','daily.test.cjs','voice.test.cjs','demo.test.cjs'],
 Data:['build.cjs --cloud','backend/test.cjs','progress.test.cjs','cloud.test.cjs'],
 Product:['build.cjs','pages.test.cjs','team/queue.test.cjs']
}
const list=suites[process.argv[2]]
if(!Array.isArray(list))throw Error('Unknown suite')
for(const file of list)execFileSync(process.execPath,file.split(' '),{stdio:'inherit'})
