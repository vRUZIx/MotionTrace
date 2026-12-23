// Each illustration and its measured landmarks share one geometry.
// Coordinates are in the 960 x 600 demo canvas, independent of camera data.
const readMotion=typeof module!=='undefined'&&module.exports?require('./motion.js').motion:motion;
const demoSpec={
 Knee:{pivot:[513,300],anchor:[295,300],length:204,start:94,end:14,period:4,label:'Dizin açılıb-bükülməsi'},
 Hip:{pivot:[415,280],anchor:[415,133],length:142,start:88,end:4,period:4.8,label:'Dizin yuxarı qaldırılması'},
 Ankle:{pivot:[443,390],anchor:[443,125],length:155,start:-17,end:34,period:3.2,label:'Pəncənin yuxarı və aşağı hərəkəti'},
 Shoulder:{pivot:[382,196],anchor:[382,396],length:142,start:76,end:-32,period:4.5,label:'Qolun yana qaldırılması'},
 Elbow:{pivot:[440,372],anchor:[440,156],length:183,start:82,end:-54,period:3.6,label:'Dirsəyin bükülməsi'},
 Wrist:{pivot:[488,318],anchor:[174,318],length:194,start:5,end:-65,period:2.8,label:'Əl biləyinin açılması'}
};
function along([x,y],d,deg){
 const a=deg*Math.PI/180;
 return [x+d*Math.cos(a),y+d*Math.sin(a)]
}
function demoPose(name,side,t){
 const s=demoSpec[name],phase=readMotion(name,t).lift;
 const direction=s.start+(s.end-s.start)*phase;
 const tip=along(s.pivot,s.length,direction),hide=false;
 const flip=side==='right',coords=[s.anchor,s.pivot,tip];
 const points=coords.map(([x,y],i)=>({x:(flip?960-x:x)/960,y:y/600,visibility:hide&&i===2?.1:1}));
 return {coords,points,direction,flip,hide}
}
const shell='#f2a26b',trim='#40e1bd',suit='#233956',visor='#102435',sun='#ff7141';
function shape(color,path){ctx.fillStyle=color;ctx.fill(new Path2D(path))}
function link(a,b,w,color=shell){line(ctx,[a,b],color,w)}
function segment(a,b,r,t,color){
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
 ctx.save();ctx.translate(...a);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
 ctx.scale(len/100,1);
 shape(color,`M0 -${r} Q36 -${r*1.36} 100 -${t} L100 ${t} Q40 ${r*1.35} 0 ${r}Z`);
 shape('#54273836',`M0 ${r*.55} Q38 ${r*.95} 100 ${t*.55} L100 ${t} Q40 ${r*1.35} 0 ${r}Z`);
 ctx.restore();joint(...a,r,color);joint(...b,t,color)
}
function athleteHead(x,y,k,look){
 ctx.save();ctx.translate(x,y);ctx.scale(k*(look<0?-1:1),k);
 joint(0,-5,36,visor);
 for(const i of [-1,1])joint(32*i,6,8,shell);
 shape(shell,'M-32 -22 Q0 -51 32 -20 L31 10 Q26 36 4 39 Q-24 38 -31 12Z');
 shape('#be603d','M-31 -4 Q-19 33 10 37 Q-25 44 -31 8Z');
 shape(visor,'M-34 6 Q-48 -11 -37 -32 L-46 -43 L-22 -40 L-26 -54 L-3 -47 Q17 -63 37 -43 L49 -44 Q43 -20 21 -19 L-24 -14Z');
 shape(sun,'M-36 -23 Q0 -32 35 -24 L35 -11 Q0 -18 -35 -10Z');
 shape('#fff7df','M-7 -24 L3 -25 L-1 -16 L-11 -15Z');
 ctx.translate(Math.abs(look),0);
 for(const i of [-1,1]){
  const u=i*14;
  link([u-7*i,-4],[u+6*i,-7],4,visor);
  joint(u,5,7,'white');joint(u+1,5,5,visor);joint(u+2,3,1.7,'white')
 }
 shape('#903c31','M-11 20 Q1 24 15 17 Q5 35 -11 20');
 shape('white','M-9 20 Q2 23 14 17 Q5 27 -9 20');
 ctx.restore()
}
function torso(s,h,w=100,look=6){
 const [x,y]=s,k=Math.min(1,y/116);
 ctx.save();ctx.translate(x,y);ctx.transform(w/110,0,(h[0]-x)/180,(h[1]-y)/180,0,0);
 shape(suit,'M-43 139 L43 139 L49 193 Q0 213 -49 193Z');
 shape(trim,'M-17 -15 Q-66 -12 -63 16 L-41 100 L-46 151 Q0 165 46 151 L41 100 L63 16 Q66 -12 17 -15Z');
 shape('#089a91','M-61 4 L-27 70 L-34 128 L36 103 L42 127 L-45 149 L-41 100Z');
 shape(visor,'M-31 -12 Q0 44 31 -12Z');
 shape('#d0784d','M-14 -41 L14 -41 L17 -10 Q0 18 -17 -10Z');
 shape(visor,'M-25 70 L-12 36 L0 56 L19 36 L24 70 L13 70 L11 56 L-2 70 L-10 56 L-15 70Z');
 shape(sun,'M-44 143 L44 128 L45 135 L-45 150Z');
 ctx.restore();athleteHead(x,y-55*k,k,look)
}
function limb(a,b,c,leg=false,dir=1,angle=0){
 const mid=(u,v,f)=>u.map((x,i)=>x+(v[i]-x)*f);
 if(leg){
  segment(a,b,26,18,suit);segment(a,mid(a,b,.58),31,29,'#334e70');
  const stripe=mid(a,b,.52);ctx.save();ctx.translate(...stripe);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));ctx.fillStyle=trim;ctx.fillRect(-4,-29,8,58);ctx.restore();
  segment(b,c,18,11,'#263f5e');segment(mid(b,c,.79),c,13,11,'#e4f8f5');
  ctx.save();ctx.translate(...c);ctx.rotate(angle*Math.PI/180);ctx.scale(dir,1);
  shape(sun,'M-14 -6 Q-4 3 11 -6 L30 6 Q52 7 48 21 L-15 21Z');
  shape('white','M-15 15 Q16 19 48 13 L49 21 Q21 26 -16 22Z');
  link([9,9],[21,3],4,'white');ctx.restore()
 }else{
  segment(a,b,20,14,shell);segment(b,c,15,9,shell);
  segment(a,mid(a,b,.23),23,21,trim);
  segment(mid(b,c,.78),mid(b,c,.9),12,11,sun);
  const end=mid(b,c,1+22/Math.max(1,Math.hypot(c[0]-b[0],c[1]-b[1])));
  segment(c,end,10,12,shell);link(mid(c,end,.35),[end[0]+8,end[1]-5],9,'#df8957')
 }
}
function seat(x,y){
 line(ctx,[[x-85,543],[x-85,y-145],[x-85,y+40],[x+135,y+40],[x+135,543]],'#638492',14)
}
function athleteRoutine(p,type,bad){
 const ids=[0,1].filter(i=>p[11+i]),pt=i=>[p[i].x*960,p[i].y*600];
 const center=i=>ids.map(j=>pt(i+j)).reduce((a,b)=>a.map((v,k)=>(v+b[k])/2));
 const s=center(11),h=center(23),dir=ids[0]?-1:1;
 if(type==='Knee')seat(...h);
 if(type==='Lunge')limb(h,[h[0]-dir*122,h[1]+136],[h[0]-dir*194,540],true,dir);
 if(!p[25+ids[0]])for(const d of [-1,1])limb(h,[h[0]+d*40,434],[h[0]+d*55,545],true,d);
 torso(s,h,ids.length===2?143:98,ids.length===2?0:dir*6);
 for(const i of ids){
  const d=i?-1:1,a=pt(11+i),b=pt(23+i);
  if(p[25+i])limb(b,pt(25+i),pt(27+i),true,d);
  if(p[13+i])limb(a,pt(13+i),pt(15+i));
  else if(ids.length===2)limb(a,[a[0]+d*59,a[1]+85],[b[0]+d*12,b[1]-22]);
  else limb(a,[a[0]-d*56,a[1]+91],[b[0]+d*22,b[1]-20])
 }
 ctx.save();ctx.fillStyle=bad?'#ffd17a':'#78ffe0';ctx.font='bold 24px Segoe UI';
 ctx.fillText(bad?'Yayınma nümunəsi':'Moti · Demo',24,42);ctx.restore()
}
function detailAthlete(x,y,wrist,d){
 ctx.save();ctx.translate(x,y);ctx.scale(.52,.52);
 joint(0,0,174,'#163f49');ctx.scale(.56,.56);
 torso([0,-144],[0,29],114);
 limb([-46,-138],[-90,-49],[-86,27]);
 limb([45,-138],[104,-48],wrist?along([104,-48],78,d):[103,35]);
 limb([-27,30],[-48,123],[-48,225],true,-1);
 limb([27,30],[54,123],[54,225],true,1,wrist?0:d);
 const focus=wrist?[104,-48]:[54,225];
 joint(...focus,30,'#ffc45c');joint(...focus,15,visor);ctx.restore()
}
function drawDemo(name,pose){
 const {coords:[a,b,c],direction:d,flip,hide}=pose,ink=visor;
 bg();ctx.save();
 if(flip){ctx.translate(960,0);ctx.scale(-1,1)}
 switch(name){
 case 'Knee':
  seat(...a);torso([295,138],a);limb(a,b,c,true,1,d-90);
  limb([285,149],[255,245],[347,266]);break;
 case 'Hip':
  limb(b,[369,410],[369,540],true);torso(a,b);
  limb(a,[340,205],[354,292]);limb(b,c,along(c,129,94),true);break;
 case 'Shoulder':
  for(const i of [-1,1])limb([326+i*32,396],[326+i*39,468],[326+i*50,550],true,i);
  torso([326,196],[326,396],121,0);limb([270,196],[231,331],[231,447]);
  limb(b,c,along(c,116,d));break;
 case 'Elbow':
  for(const i of [-1,1])limb([375,375],[375+32*i,460],[375+39*i,551],true,i);
  torso([375,156],[375,375],112);limb(a,b,c);break;
 case 'Ankle':
  link([240,125],a,85,suit);link(a,b,72);link(b,along(c,23,d),58,sun);
  link(along(b,19,d+90),along(along(c,19,d+90),25,d),19,"white");
  detailAthlete(176,385,false,d);break;
 case 'Wrist':
  segment(a,b,49,32,shell);link([405,318],[429,318],77,sun);
  link(b,along(b,91,d),88,shell);
  for(const [offset,len] of [[33,150],[11,187],[-11,194],[-33,174]]){
   const start=along(b,offset,d+90);link(along(start,75,d),along(start,len,d),16)
  }
  link(along(b,47,d-29),along(b,107,d-44),22);detailAthlete(288,133,true,d);break;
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
