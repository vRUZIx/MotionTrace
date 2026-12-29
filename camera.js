// Unsigned torso orientation, not a physical camera angle.
function cameraPose(points,world,w,h,side){
 const i=side==='left'?11:12,j=23-i;
 const visible=p=>p&&p.visibility>=.65&&p.x>.01&&p.x<.99&&p.y>.01&&p.y<.99;
 const a=points?.[i],b=points?.[j],hip=points?.[i+12];
 if(!visible(a)||!visible(hip))return {error:'Çiyin və ombanı kadrda saxla.'};
 const size=Math.hypot((a.x-hip.x)*w,(a.y-hip.y)*h);
 if(size<.12*Math.min(w,h))return {error:'Kameranı bir qədər yaxınlaşdır.'};
 const l=world?.[11],r=world?.[12];
 const yaw=l&&r&&Math.hypot(l.x-r.x,l.z-r.z)>.12?
  Math.atan2(Math.abs(l.z-r.z),Math.abs(l.x-r.x))*180/Math.PI:null;
 const width=visible(b)?Math.abs(a.x-b.x)*w/size:null;
 return {yaw,width}
}
function cameraDirection(type,pose){
 const front=['ArmSide','LegSide','Squat','Lateral'].includes(type);
 const target=front?'Öndən':'Yandan';
 const hint=front?'Kameranı qarşına qoy. Hər iki çiyin görünsün.':'Kameranı yana qoy. Seçilən tərəf kameraya yaxın olsun.';
 const {yaw,width,error}=pose;
 if(error)return {target,error};
 if(width==null&&(front||yaw==null||yaw<55))return {target,error:hint};
 const wrong=front?width<.43||yaw!=null&&yaw>42:width>.53||yaw!=null&&yaw<44;
 const view=yaw==null?(width<.43?'Yan':width>.53?'Ön':'Çəp'):yaw<30?'Ön':yaw>60?'Yan':'Çəp';
 return {target,view,error:wrong?hint:null}
}

function stableDirection(check,pose,t,split){
 let a=cameraDirection(check.type,pose);
 if(split||check.cameraTime==null||t<=check.cameraTime||t-check.cameraTime>.45){
  check.cameraSince=null;check.cameraWarning=null
 }

 // Ignore one borderline depth estimate only after a stable lock.
 const locked=check.cameraSince!=null&&t-check.cameraSince>=.32;
 const front=a.target==='Öndən',yaw=pose.yaw;
 if(locked&&a.error&&a.view&&yaw!=null&&pose.width!=null&&
   (front?yaw<=48&&pose.width>=.43:yaw>=38&&pose.width<=.53)){
  check.borderSince??=t;
  if(t-check.borderSince<.16)a={...a,error:null}
 }else check.borderSince=null;
 check.cameraTime=t;
 if(a.error){
  check.cameraSince=null;check.cameraWarning=a.error;
 }else{
  check.cameraSince??=t;
  if(t-check.cameraSince<.32){
   a.error=check.cameraWarning||'Kamera bucağı yoxlanılır.';
   a.warming=!check.cameraWarning
  }else check.cameraWarning=null
 }
 return a
}
