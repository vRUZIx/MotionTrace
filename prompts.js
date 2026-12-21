const cues={
 test:['Səsli məşqçi hazırdır. Bir, iki, üç.','Sesli koç hazır. Bir, iki, üç.','Voice coach ready. One, two, three.'],
 on:['Səsli məşqçi açıldı.','Sesli koç açık.','Voice coach on.'],
 ready:['Hazırdır.','Hazır.','Ready.'],
 demo:['Nümunə rejimi.','Örnek hareket.','Demo mode.'],
 frame:['Kadrı yoxla. Oynaq görünmür.','Kadrajı kontrol et. Eklem görünmüyor.','Check framing. Joint not visible.'],
 front:['Kameranı düz qarşına qoy.','Kamerayı tam karşına koy.','Put the camera in front.'],
 side:['Kameranı yan tərəfə qoy.','Kamerayı yanına koy.','Film from the side.'],
 start:['Başlanğıc mövqeyini göstər.','Başlangıç konumunu göster.','Show your starting position.'],
 still:['Kameranı sabit saxla.','Kamerayı sabit tut.','Keep the camera still.'],
 near:['Kameranı yaxınlaşdır.','Kamerayı yaklaştır.','Move the camera closer.'],
 missed:['Təkrar tanınmadı. Kadrı yoxla.','Tekrar algılanmadı. Kadrajı kontrol et.','Rep not detected. Check framing.'],
 trunk:['Gövdən əyildi. Dik saxla.','Gövden eğildi. Dik tut.','Leaning. Stay upright.'],
 lean:['Gövdən əyildi. Sabit saxla.','Gövden eğildi. Sabit tut.','Leaning. Steady your torso.'],
 arm:['Qol sürüşdü. Dirsəyi yanında saxla.','Kol kaydı. Dirseğini yanında tut.','Arm moved. Keep elbow by your side.'],
 thigh:['Bud tərpəndi. Oturacaqda sabit saxla.','Uyluk oynadı. Sandalyede sabit tut.','Thigh moved. Keep it on the seat.'],
 reverse:['İstiqamət dəyişdi. Nəzarətlə qayıt.','Yön değişti. Kontrollü dön.','Direction changed. Return smoothly.'],
 inward:['Dizlər yaxınlaşdı. Ayaq istiqamətini yoxla.','Dizler yaklaştı. Ayak hizasını kontrol et.','Knees moved in. Check foot alignment.'],
 bend:['Dirsək büküldü. Qol mövqeyini yoxla.','Dirsek büküldü. Kol konumunu kontrol et.','Elbow bent. Check arm position.'],
 spread:['Qollar fərqli qalxdı. Ritmi yoxla.','Kollar farklı kalktı. Ritmi kontrol et.','Uneven arm lift. Check timing.'],
 pelvic:['Omba qeyri-bərabər endi. Kameranı yoxla.','Kalça eşit inmedi. Kamerayı kontrol et.','Uneven hip drop. Check the camera.']
};
function promptLanguage(voices,pref){
 const languages=['az','tr','en'];
 const local=voices.filter(v=>v.localService!==false);
 const order=pref==='auto'?languages:[pref];
 for(const code of order){
 const voice=local.find(v=>v.lang.toLowerCase().split(/[-_]/)[0]===code);
 if(voice)return {voice,code,index:languages.indexOf(code)}
 }
 return null
}
function frameCue(msg){
 if(/qarşına/.test(msg))return 'front';
 if(/Yandan|yandan|Öndən görün/.test(msg))return 'side';
 if(/yaxınlaşdır/.test(msg))return 'near';
 if(/Başlanğıc|başlanğıc/.test(msg))return 'start';
 if(/sabitlə|məsafəsi/.test(msg))return 'still';
 return 'frame'
}
class CueTracker{
 constructor(){this.reset()}
 reset(count=0){this.count=count;this.ready=false;this.gap=null;this.lastGap=-Infinity;this.hints=new Map();this.warned=false;this.lastMiss=-Infinity}
 update(c,raw,t){
 const n=c?c.results.length:raw.count,events=[];
 const done=n>this.count;
 if(done)events.push({count:n});
 this.count=n;
 const lost=c?!c.base&&c.bad:!!raw.reason;
 if(lost){
 this.ready=false;this.warned=false;
 this.gap??=t;
 if(t-this.gap>=.6&&t-this.lastGap>=6){events.push({key:frameCue(c?.live||'')});this.lastGap=t}
 return events
 }
 this.gap=null;
 if(c?.base&&!this.ready){this.ready=true;if(!done&&!c.active)events.push({key:'ready'})}
 if(c?.active||done&&c){
 const issues=done?c.results.at(-1).issues:c.issues;
 const k=Object.keys(issues).filter(k=>cues[k]&&t-(this.hints.get(k)??-Infinity)>=5).sort((a,b)=>(this.hints.get(a)??-Infinity)-(this.hints.get(b)??-Infinity))[0];
 if(k&&!this.warned){events.push({key:k});this.hints.set(k,t);this.warned=true}
 }
 if(!c?.active){
 if(c?.bad&&!done&&/Təkrar seçilmədi|etibarlı ayırmaq/.test(c.live)&&t-this.lastMiss>6){events.push({key:'missed'});this.lastMiss=t}
 this.warned=false
 }
 return events
 }
}
if(typeof module!=='undefined')module.exports={CueTracker,cues,promptLanguage,frameCue};
