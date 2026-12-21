// Each illustration and its measured landmarks share one geometry.
// Coordinates are in the 960 x 600 demo canvas, independent of camera data.
const demoSpec={
 Knee:{pivot:[513,300],anchor:[295,300],length:204,start:14,end:94,period:4,label:'Dizin açılıb-bükülməsi'},
 Hip:{pivot:[415,280],anchor:[415,133],length:142,start:88,end:4,period:4.8,label:'Dizin yuxarı qaldırılması'},
 Ankle:{pivot:[443,390],anchor:[443,125],length:155,start:34,end:-17,period:3.2,label:'Pəncənin yuxarı və aşağı hərəkəti'},
 Shoulder:{pivot:[382,196],anchor:[382,396],length:142,start:76,end:-32,period:4.5,label:'Qolun yana qaldırılması'},
 Elbow:{pivot:[440,372],anchor:[440,156],length:183,start:82,end:-54,period:3.6,label:'Dirsəyin bükülməsi'},
 Wrist:{pivot:[488,318],anchor:[174,318],length:194,start:5,end:-65,period:2.8,label:'Əl biləyinin açılması'}
};
function along([x,y],d,deg){
 const a=deg*Math.PI/180;
 return [x+d*Math.cos(a),y+d*Math.sin(a)]
}
function demoPose(name,side,t){
 const s=demoSpec[name],phase=(1-Math.cos(t*2*Math.PI/s.period))/2;
 const direction=s.start+(s.end-s.start)*phase;
 const tip=along(s.pivot,s.length,direction),hide=t%12>=5&&t%12<6.4;
 const flip=side==='right',coords=[s.anchor,s.pivot,tip];
 const points=coords.map(([x,y],i)=>({x:(flip?960-x:x)/960,y:y/600,visibility:hide&&i===2?.1:1}));
 return {coords,points,direction,flip,hide}
}
function drawDemo(name,pose){
 const {coords:[a,b,c],direction:d,flip,hide}=pose;
 const bone='#357073',shade='#245357',light='#438789',ink='#183f43';
 const stroke=(points,w,color=bone)=>line(ctx,points,color,w);
 function head(x,y){joint(x,y,33,light);stroke([[x,y+18],[x,y+48]],27,light)}
 function foot(p,angle=0,size=1){
  const heel=along(p,17*size,angle+120),toe=along(heel,64*size,angle);
  stroke([p,heel,toe],25*size,light)
 }
 function hand(p,angle){
  stroke([p,along(p,32,angle)],27,light);
  stroke([along(p,9,angle),along(p,24,angle-29)],10,light)
 }
 bg();ctx.save();
 if(flip){ctx.translate(960,0);ctx.scale(-1,1)}
 switch(name){
 case 'Knee':
  stroke([[212,524],[212,148],[212,345],[440,345],[440,524]],15,shade);
  head(303,84);stroke([[288,151],a],88,shade);stroke([a,b],72,bone);
  stroke([b,c],52,light);foot(c,d-90);break;
 case 'Hip':
  head(415,72);stroke([[392,278],[373,407],[373,540]],48,shade);foot([373,540]);
  stroke([a,b],83,bone);stroke([b,c],59,light);
  {const ankle=along(c,129,94);stroke([c,ankle],42,bone);foot(ankle)}break;
 case 'Ankle':
  stroke([[254,125],a],83,shade);stroke([a,b],60,bone);
  stroke([[440,186],[440,265]],82,bone);
  {const heel=along(b,30,d+120),toe=along(c,38,d);
   stroke([b,heel,c,toe],48,light);stroke([b,c],40,light)}break;
 case 'Shoulder':
  head(326,118);stroke([[285,198],[367,198]],63,bone);
  stroke([[326,222],[326,402]],128,shade);stroke([[284,202],[247,345],[247,477]],37,bone);
  stroke([[295,410],[277,551]],53,shade);stroke([[359,410],[375,551]],53,shade);
  stroke([b,c],45,light);
  {const wrist=along(c,116,d);stroke([c,wrist],34,bone);hand(wrist,d)}break;
 case 'Elbow':
  head(385,86);stroke([[377,168],[377,399]],105,shade);
  stroke([a,b],61,bone);stroke([b,c],44,light);hand(c,d);break;
 case 'Wrist':
  stroke([a,b],65,bone);stroke([a,along(a,105,0)],87,bone);
  stroke([b,along(b,83,d)],81,light);
  for(const [offset,len] of [[31,150],[10,187],[-12,194],[-33,174]]){
   const start=along(b,offset,d+90);
   stroke([along(start,66,d),along(start,len,d)],18,light)
  }
  stroke([along(b,47,d-29),along(b,107,d-44)],23,light);break;
 }
 if(!hide){
  const from=Math.atan2(a[1]-b[1],a[0]-b[0]),to=d*Math.PI/180;
  const arc=Math.atan2(Math.sin(to-from),Math.cos(to-from));
  ctx.beginPath();ctx.moveTo(...b);ctx.arc(...b,74,from,from+arc,arc<0);ctx.closePath();
  ctx.fillStyle='#ffd17a35';ctx.fill();ctx.strokeStyle='#ffd17a';ctx.lineWidth=4;ctx.stroke();
 }else{
  joint(...c,46,ink);ctx.strokeStyle='#ffc47b';ctx.lineWidth=4;ctx.setLineDash([8,8]);
  ctx.beginPath();ctx.arc(...c,45,0,2*Math.PI);ctx.stroke()
 }
 ctx.restore();
 ctx.save();ctx.textAlign='right';ctx.fillStyle=hide?'#ffd17a':white;ctx.font='600 30px Segoe UI';
 ctx.fillText(hide?'İzləmə fasiləsi':(flip?'Sağ':'Sol')+' · '+names[name],929,51);
 ctx.restore()
}
if(typeof module!=='undefined')module.exports={demoPose,demoSpec,drawDemo};
