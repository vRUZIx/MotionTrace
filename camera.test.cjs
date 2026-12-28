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
