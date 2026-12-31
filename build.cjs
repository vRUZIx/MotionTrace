const fs=require('node:fs'),read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const cloud=process.argv.includes('--cloud');
let assets={};
for(const [k,v] of Object.entries({bundle:'vision_bundle.mjs',loader:'wasm/vision_wasm_internal.js',wasm:'wasm/vision_wasm_internal.wasm',model:'pose.task'}))
 assets[k]=fs.readFileSync('vendor/'+v).toString('base64');
const html=read('index.html').replace('<script>__CORE__',()=>'<script>\n'+read('vendor/three.min.js')+'\n</script><script>__CORE__').replace('__ANGLES__',()=>read('angles.html')+read('review.html')).replace('__LICENSE__',()=>read('SOURCES.md')+'\n'+read('vendor/THREE-LICENSE.txt')+'\n__LICENSE__').replace('lang="en"','lang="az"').replace('initial-scale=1','initial-scale=1,viewport-fit=cover').replace('Motion study','Reabilitasiya')
.replace('<h1>',()=>read(cloud?'online.html':'care.html')+read('mobile.html')+'<h1>').replace('</main>','</div></main>')
.replace('<button id="camera">','<select aria-label="Kamera" id="facing"><option value="user">Ön kamera</option><option value="environment">Arxa kamera</option></select><button id="camera">')
.replace('<div class="stack">','<section style="margin-bottom:16px"><h2>Təkrarların sabitliyi</h2><p id="steady"></p><button class="primary" id="attachSession" disabled>Ölçünü gündəliyə əlavə et</button><p class="muted">CV təkrarlar arasındakı vaxtın və bucaq fərqinin nisbi dəyişkənliyidir. Aşağı dəyər daha sabit təkrarı göstərir. Bu göstərici sağalmanı və ya hərəkətin düzgünlüyünü ölçmür. İzləmə boşluqları olan intervallar hesablanmır.</p></section><div class="stack">')
.replace('<nav><button id="open">',()=>read('coach.html')+read('speaker.html')+'<nav><button id="open">').replace('<div id="state"',()=>read('coachbox.html')+'<div id="state"')
.replace('</main>',()=>'</main><style>'+read('design.css')+'</style>').replace('__LICENSE__',()=>read('LICENSE-Apache-2.0.txt')).replace('__CORE__',()=>read('core.js')+'\n'+read('diary.js')+'\n'+read('daily.js')+'\n'+read('form.js')+'\n'+read('balance.js')+'\n'+read('prompts.js')).replace('__APP__',()=>[...(cloud?['network.js']:[]),'motion.js','demo.js','camera.js','app.js','rig.js','athlete.js','journal.js','feedback.js','balance-ui.js','coach.js','speaker.js','connect.js','review.js','design.js',...(cloud?['progress.js','progress-ui.js','guided.js','program.js','realtime.js','online.js']:['care.js'])].map(read).join('\n').replace('__HUMAN__',()=>fs.readFileSync('vendor/athlete.glb').toString('base64')).replace('__ASSETS__',()=>JSON.stringify(assets)));
if(cloud){fs.writeFileSync('cloud.html',html);process.exit(0)}
fs.writeFileSync('MotionTrace_Rehab.html',html);
fs.mkdirSync('pwa',{recursive:true});
fs.writeFileSync('pwa/index.html',html.replace('<title>','<meta name="theme-color" content="#0b3838"><link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./180.png"><title>'));
for(const f of ['manifest.webmanifest','180.png','192.png','512.png'])fs.copyFileSync(f,'pwa/'+f);
// A different worker script triggers a cache refresh after a new Pages build.
const digest=require('node:crypto').createHash('sha256').update(read('sw.js'));
for(const f of ['index.html','manifest.webmanifest','180.png','192.png','512.png'])digest.update(fs.readFileSync('pwa/'+f));
fs.writeFileSync('pwa/sw.js',read('sw.js').replace('__REVISION__',digest.digest('hex').slice(0,16)));
