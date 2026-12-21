const speech=window.speechSynthesis,trackerVoice=new CueTracker();
let talking=null,audioQueue=[],voiceOn=false,screenHold=null,lockSeq=0,voiceChoice=null,voiceTimer;
const languageNames={az:'Azərbaycan dili',tr:'Türk dili',en:'İngilis dili'};
const canTalk=!!speech&&typeof SpeechSynthesisUtterance==='function';
function voiceStatus(s,error=false){put('voiceLine',s);$('voiceLine').classList.toggle('warn',error)}
function loadVoices(){
 const voices=canTalk?speech.getVoices():[];
 voiceChoice=promptLanguage(voices,$('voiceLang').value);
 put('voiceDisplay',voiceChoice?languageNames[voiceChoice.code]:canTalk?'Yerli səs axtarılır':'Səs dəstəyi yoxdur');
 if(!voiceChoice&&voices.length)put('voiceDisplay','Uyğun yerli səs yoxdur')
}
function voiceMissing(){
 voiceStatus(canTalk?'Telefonun danışıq ayarlarında Azərbaycan, türk və ya ingilis səsi quraşdır. Avtomatik dili seçib səsi yoxla.':'Səs üçün tətbiqi Chrome və ya Safari-də aç.',true)
}
function clearSpeech(){
 clearTimeout(voiceTimer);audioQueue=[];
 const wasTalking=talking;talking=null;
 if(wasTalking)speech.cancel()
}
function manageScreen(want){
 const seq=++lockSeq;
 if(!want){if(screenHold)screenHold.release().catch(()=>{});screenHold=null;return}
 if(screenHold&&!screenHold.released||!navigator.wakeLock||document.hidden)return;
 navigator.wakeLock.request('screen').then(lock=>{if(seq===lockSeq)screenHold=lock;else lock.release().catch(()=>{})}).catch(()=>{})
}
function voiceReset(){
 clearSpeech();trackerVoice.reset(coachMode()?.results.length??counter.count);
 manageScreen(voiceOn&&mode!=='idle'&&mode!=='demo'&&!paused&&!video.ended);
 if(voiceOn)voiceStatus('Səs açıqdır.')
}
function enableVoice(value){
 voiceOn=value;$('voiceToggle').setAttribute('aria-pressed',String(value));put('voiceToggle',value?'Səsi söndür':'Səsi aç');
 voiceReset();if(!value)voiceStatus('Səs bağlıdır.')
}
function pumpVoice(){
 if(talking||!voiceChoice||document.hidden)return;
 while(audioQueue.length&&audioQueue[0].expires<performance.now())audioQueue.shift();
 const event=audioQueue.shift();if(!event)return;
 const text=event.count!=null?String(event.count):cues[event.key][voiceChoice.index];
 const u=new SpeechSynthesisUtterance(text);u.lang=voiceChoice.voice.lang;u.voice=voiceChoice.voice;
 u.rate=event.count!=null?1.1:1.04;talking=u;
 u.onstart=()=>{if(talking===u)voiceStatus((mode==='demo'?'Demo · ':'')+text)};
 u.onend=()=>{if(talking===u){clearTimeout(voiceTimer);talking=null;pumpVoice()}};
 u.onerror=()=>{if(talking===u){enableVoice(false);voiceStatus('Səs alınmadı. Başqa dil seçib “Səsi yoxla” düyməsinə toxun.',true)}};
 voiceTimer=setTimeout(()=>{if(talking===u)u.onerror()},7000);
 try{speech.speak(u)}catch{u.onerror()}
}
function enqueueCue(event){
 const count=event.count!=null;
 if(count)audioQueue=audioQueue.filter(e=>e.count!=null);
 const item={...event,expires:performance.now()+(count?4500:2500)};
 if(count||!audioQueue.some(e=>e.key===event.key))audioQueue.push(item);
 pumpVoice()
}
function announceFrame(r,t){
 if(!voiceOn||paused||mode==='idle'||document.hidden||mode==='video'&&video.ended)return;
 const c=coachMode(),setting=$('voiceMode').value;
 for(const e of trackerVoice.update(c,{count:counter.count,reason:r.reason},t)){
 if(e.count!=null?setting==='tips':setting==='count')continue;
 enqueueCue(e)
 }
}
function voiceButton(test){
 if(voiceOn&&!test){enableVoice(false);return}
 loadVoices();
 if(!voiceChoice){enableVoice(false);voiceMissing();return}
 if(!test)enableVoice(true);else clearSpeech();
 enqueueCue({key:test?'test':mode==='demo'?'demo':'on'})
}
function setupSpeaker(){
 loadVoices();
 if(canTalk)speech.addEventListener?.('voiceschanged',loadVoices);
 $('voiceToggle').onclick=()=>voiceButton(false);
 $('voiceTest').onclick=()=>voiceButton(true);
 $('voiceMode').onchange=()=>voiceReset();
 $('voiceLang').onchange=()=>{voiceReset();loadVoices();if(!voiceChoice){enableVoice(false);voiceMissing()}else enqueueCue({key:'test'})};
 if(!canTalk)voiceMissing()
}
