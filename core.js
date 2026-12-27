// Name, three indices on the left side, low/high cycle thresholds, muscle context.
const jointsMap={
 Knee:[[23,25,27],110,155,'Quadriceps · hamstrings'],
 Hip:[[11,23,25],110,155,'Gluteals · hip flexors · hamstrings'],
 Ankle:[[25,27,31],85,110,'Calf muscles · tibialis anterior'],
 Shoulder:[[23,11,13],40,70,'Deltoid · rotator cuff'],
 Elbow:[[11,13,15],95,150,'Biceps · brachialis · triceps'],
 Wrist:[[13,15,19],130,160,'Wrist flexors · wrist extensors']
};
const pointName={11:'shoulder',13:'elbow',15:'wrist',19:'index finger',23:'hip',25:'knee',27:'ankle',31:'forefoot'};
// Image-plane geometry. MediaPipe's x and y are normalized independently.
function measure(points, side, width, height, name="Knee") {
  const indices=jointsMap[name][0],offset=side==='left'?0:1;
  const joints=indices.map(i=>pointName[i]), coords=[];
  for(let i=0;i<3;i++){
    const p=points?.[offset+indices[i]];
    if(!points?.length)return {reason:'No pose found. Keep one person in view.'};
    if(!p || !Number.isFinite(p.x+p.y) || !(p.visibility>=0.65) ||
       p.x<0 || p.y<0 || p.x>1 || p.y>1)
      return {reason:'Check framing. Keep your '+side+' '+joints[i]+' in view.'};
    coords.push([p.x*width,p.y*height]);
  }
  const [a,b,c]=coords, x=a[0]-b[0],y=a[1]-b[1],u=c[0]-b[0],v=c[1]-b[1];
  if(Math.min(Math.hypot(x,y),Math.hypot(u,v))<0.04*Math.min(width,height))
    return {reason:'Short projected segment. Move closer or adjust the camera angle.'};
  return {angle:Math.atan2(Math.abs(x*v-y*u),x*u+y*v)*180/Math.PI,coords};
}
class Counter{
  constructor(low=110,high=155,startLow=false){this.startLow=startLow;this.low=low;this.high=high;this.count=0;this.clear()}
  clear(){this.phase='Waiting';this.run=0;this.last=null;this.since=null}
  step(angle,t){
    if(!Number.isFinite(angle)){this.clear();return}
    if(this.last!=null&&(t-this.last>500||t<=this.last))this.clear();
    this.last=t;
    const goingLow=this.phase==='Waiting'?this.startLow:this.phase==='High angle';
    const pass=goingLow?angle<=this.low:angle>=this.high;
    if(pass)this.since??=t;else this.since=null;
    this.run=pass?this.run+1:0;
    if(this.run<3||t-this.since<55)return;
    if(this.phase===(this.startLow?'High angle':'Low angle'))this.count++;
    this.phase=goingLow?'Low angle':'High angle';this.run=0;this.since=null;
  }
}

const sampleEMG='muscle,mean_pct_mvc,peak_pct_mvc,ref_low,ref_high\nLeft quadriceps,46,62,35,45\nLeft hamstrings,22,48,15,35\nRight quadriceps,40,65,,';
function parseEMG(text){
 const lines=text.trim().split(/\r?\n/);
 if(lines.shift().trim()!=='muscle,mean_pct_mvc,peak_pct_mvc,ref_low,ref_high')throw Error('Use the template header. Values must be preprocessed %MVC, not raw EMG.');
 if(!lines.length||lines.length>100)throw Error('Use 1 to 100 muscle rows.');
 const seen=new Set();
 return lines.map((line,i)=>{
  const cells=line.split(',').map(x=>x.trim()),[muscle,m,p,l,h]=cells;
  const error=()=>{throw Error('Check line '+(i+2)+'. Use a unique muscle label, mean ≤ peak and either both reference limits or neither.')};
  if(cells.length!==5||!muscle||muscle.length>70||seen.has(muscle.toLowerCase())||!!l!==!!h)error();
  seen.add(muscle.toLowerCase());
  for(const v of [m,p,...(l?[l,h]:[])])if(!/^(?:\d+\.?\d*|\.\d+)$/.test(v)||!Number.isFinite(+v))error();
  if(+m>+p||+l>+h)error();
  const delta=!l?null:+m<+l?+m-+l:+m>+h?+m-+h:0;
  return {muscle,mean:+m,peak:+p,ref:l?l+'–'+h+'%':'—',delta};
 }).sort((a,b)=>b.mean-a.mean)
}

class Track {
 constructor(name,side){
  this.name=name;this.side=side;this.counter=new Counter(...jointsMap[name].slice(1,3),name==='Shoulder');
  this.rows=[];this.valid=0;this.min=Infinity;this.max=-Infinity;this.gaps=new Map();this.latest={};this.prev=null;this.interruptions=0;
 }
 add(raw,t,source){
  let r=raw;
  const prior=this.prev;
  if(prior&&t-prior.t>0.5)this.interruptions++;
  if(prior&&raw.angle!=null&&prior.angle!=null&&t>prior.t&&t-prior.t<=0.1&&Math.abs(raw.angle-prior.angle)>55){
    r={reason:'Abrupt angle change. Check for blur or another person in frame.'};
  }
  this.prev={angle:r.angle,t};
  this.counter.step(r.angle,t*1000);
  if(r.angle!=null){this.valid++;this.min=Math.min(this.min,r.angle);this.max=Math.max(this.max,r.angle)}
  else this.gaps.set(r.reason,(this.gaps.get(r.reason)||0)+1);
  this.latest=r;
  this.rows.push({split:!!this.split,name:this.name,side:this.side,t,angle:r.angle,cycles:this.counter.count,reason:r.reason||'',source});this.split=false;
  return r
 }
 summary(){
  const total=this.rows.length,coverage=total?Math.round(this.valid*1000/total)/10:0;
  const top=[...this.gaps.entries()].sort((a,b)=>b[1]-a[1])[0];
  return {total,coverage,range:this.valid?Math.round(this.min)+'° – '+Math.round(this.max)+'°':'—',top:top?top[0]+' ('+top[1]+' samples)':'',interruptions:this.interruptions}
 }
}
function projection(yaw){
 const p=[],rad=x=>x*Math.PI/180;
 for(let i=0;i<3;i++){
  let theta=rad(i===0?30:150),len=i===1?0:.32;
  p[23+2*i]={x:.5+len*Math.cos(theta)*Math.cos(rad(yaw)),y:.5+len*Math.sin(theta),visibility:1};
 }
 return measure(p,'left',1000,1000)
}
if(typeof module!=='undefined')module.exports={measure,Counter,parseEMG,jointsMap,sampleEMG,Track,projection};
