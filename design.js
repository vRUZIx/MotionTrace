// Shared navigation and decorative motion trace.
(()=>{
 const glyphs={
 brand:'M2 13h4l4-10 4 18 4-12 2 4h2',
 goHome:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z',
 goAnalyze:'M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4M5 12h4l2-5 3 10 2-5h3',
 goHistory:'M3 12a9 9 0 1 0 2-5M3 3v5h5m4-1v5l3 2',
 shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM8.5 12l2 2 5-5',
 addToday:'M5 12h14M12 5v14',measureNow:'M4 12h16m-6-6 6 6-6 6',
 calendar:'M4 6h16v15H4zM8 3v5m8-5v5M4 11h16',
 bars:'M5 19v-5m7 5V5m7 14V9', notes:'M4 4h16v16H4zM8 9h8m-8 5h5',
 camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 open:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5'
 };
 function icon(k){return '<svg class="mtIcon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[k]+'"/></svg>'}
 const header=document.querySelector('header');
 header.querySelector('b').innerHTML=icon('brand')+'MotionTrace';
 header.insertBefore($('tabs'),$('privacy'));
 $('privacy').innerHTML=icon('shield')+'Cihazda saxlanır';
 for(const key of ['goHome','goAnalyze','goHistory'])$(key).querySelector('i').outerHTML=icon(key);
 $('addToday').innerHTML=icon('addToday')+'Seans yaz';
 $('measureNow').innerHTML='Hərəkəti ölç'+icon('measureNow');
 for(const key of ['camera','open'])$(key).insertAdjacentHTML('afterbegin',icon(key));
 for(const [sel,k] of [['#planCard h2','calendar'],['#response h2','notes'],['#history h1','bars']])
 document.querySelector(sel).insertAdjacentHTML('afterbegin',icon(k));
 const wave=Array.from({length:42},(_,i)=>{
  const t=i/41;
  return '<path d="M-35 '+(230-42*t)+' C95 '+(212-150*t)+' 140 '+(350-95*t)+' 225 '+(166+40*t)+' S335 '+(-65+355*t)+' 435 '+(122+39*t)+' S550 '+(320-390*t)+' 675 '+(62+95*t)+'" stroke="url(#traceInk)" opacity="'+(.32+t*.55)+'" stroke-width="'+(i%8===0?1.8:.85)+'"/>'
 }).join('');
 $('daily').insertAdjacentHTML('afterbegin','<svg aria-hidden="true" class="traceArt" viewBox="0 0 600 320" fill="none" preserveAspectRatio="none"><defs><linearGradient id="traceInk"><stop stop-color="#57e8cb" stop-opacity="0"/><stop offset=".42" stop-color="#58e6d6"/><stop offset=".72" stop-color="#cbff76"/><stop offset="1" stop-color="#62e5cb"/></linearGradient></defs>'+wave+'</svg>');
 const controls=document.createElement('div');controls.className='studioControls';
 $('training').before(controls);controls.append($('training'),$('soundBox'));
 const progress=document.createElement('div');progress.className='progressGroup';
 $('response').before(progress);progress.append($('hero'),$('response'));
 $('planCard').querySelector('h2').nextElementSibling?.classList.add('planState');
})();
const soundDetails=$('soundBox').querySelector('details');
soundDetails.querySelector('summary').after($('voiceTest').parentElement);
$('facing').setAttribute('aria-label','Çəkiliş kamerası');

$('demo').after($('facing'));
$('tabs').setAttribute('aria-label','Əsas menyu');
