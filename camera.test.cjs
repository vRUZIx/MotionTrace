const assert=require('node:assert/strict');
const fs=require('node:fs');
const {cameraPose,cameraDirection,stableDirection}=new Function(fs.readFileSync('camera.js','utf8')+'\nreturn {cameraPose,cameraDirection,stableDirection}')();
const front={width:.7,yaw:5},side={width:.18,yaw:80};
for(const type of ['ArmSide','LegSide','Squat','Lateral','Forward','Knee','Elbow','LegFront','March','KneeCurl','Lunge','SideSquat']){
 const needsFront=['ArmSide','LegSide','Squat','Lateral'].includes(type);
 const ok=needsFront?front:side,bad=needsFront?side:front;
 const c={type};
 assert(stableDirection(c,ok,0).warming);
 assert.equal(stableDirection(c,ok,.34).error,null);
 assert(stableDirection(c,bad,.4).error);
 assert(stableDirection(c,ok,.5).error);
 assert.equal(stableDirection(c,ok,.85).error,null);
 assert(stableDirection(c,ok,1,true).warming);
 assert(stableDirection(c,ok,2).warming)
}
const p=[],world=[];
p[11]={x:.4,y:.2,visibility:1};p[12]={...p[11],x:.6};p[23]={...p[11],y:.6};
world[11]={x:0,z:0};world[12]={x:.3,z:0};
assert.equal(cameraPose(p,world,600,600,'left').yaw,0);
assert(cameraPose([],[],600,600,'right').error);
assert(cameraDirection('ArmSide',{width:.7,yaw:75}).error);
assert(cameraDirection('Knee',{width:null,yaw:null}).error);
console.log('PASS camera checks for 12 exercises, tracking loss and recovery');

// Drive the real camera scheduler with an advancing playback clock and duplicate frames.
const app=fs.readFileSync('app.js','utf8');
const scheduler=app.slice(app.indexOf('let videoFrame='),app.indexOf('let tracker,realPose'));
for(const native of [true,false]){
 let callback,serial=1,inferences=0;
 const video={readyState:4,videoWidth:640,videoHeight:480,currentTime:1,
  getVideoPlaybackQuality:()=>({totalVideoFrames:serial})};
 const schedule=fn=>{callback=fn;return 1},cancel=()=>{callback=null};
 if(native)Object.assign(video,{requestVideoFrameCallback:schedule,cancelVideoFrameCallback:cancel});
 const sandbox={mode:'camera',paused:false,video,raf:null,lastTime:-1,realPose:null,
  ctx:{fillRect(){},drawImage(){}},motionReview:{capture(){}},performance,
  tracker:{detectForVideo(){inferences++;return {landmarks:[]}}},
  updateOrbit(){},analyze(){},frame(){},fail(e){throw e},
  requestAnimationFrame:schedule,cancelAnimationFrame:cancel};
 require('node:vm').runInNewContext(scheduler+';queueFrame()',sandbox);
 callback(1,native?{mediaTime:1}:undefined);
 video.currentTime=1.01;callback(2,native?{mediaTime:1}:undefined);
 assert.equal(inferences,1);
 serial++;video.currentTime=1.1;callback(3,native?{mediaTime:1.1}:undefined);
 assert.equal(inferences,2);
 sandbox.cancelFrame();assert.equal(callback,null);
 sandbox.queueFrame();sandbox.paused=true;callback(4,native?{mediaTime:1.2}:undefined);
 assert.equal(inferences,2)
}
console.log('PASS fresh frames, duplicates, cancellation and pause on native and fallback schedulers');
