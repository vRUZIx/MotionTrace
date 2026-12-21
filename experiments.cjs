const {measure,Track,Counter}=require('./core.js');
const {projection}=require('./core.js');
for(const yaw of [0,30,45,60,75]){
 const observed=projection(yaw).angle;
 console.log('Yaw',yaw,'true 120 observed',observed.toFixed(1),'absolute error',Math.abs(observed-120).toFixed(1))
}
for(const fps of [5,10,15,30]){
 for (const hidden of [false,true]){
 const tr=new Track('Knee','left');
 for(let i=0;i<13*fps;i++){
 const t=i/fps,angle=131+39*Math.cos(t*Math.PI/2);
 tr.add(hidden&&t>=5&&t<6.5?{reason:'Occluded'}:{angle},t,'generated')
 }
 console.log({fps,hidden,cycles:tr.counter.count,coverage:tr.summary().coverage})
 }
}
const before=new Counter(),after=new Track('Knee','left');
[165,165,165,85,85,85,165,165,165].forEach((angle,i)=>{before.step(angle,i*40);after.add({angle},i*.04,'generated')});
console.log('Abrupt artificial jumps: baseline',before.count,'filtered',after.counter.count);
