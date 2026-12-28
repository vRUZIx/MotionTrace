const drawProgress=(()=>{
 make('style',`
 .pa{color:#143f3c;margin:16px 0 24px;font-variant-numeric:tabular-nums}
 .pa .paTop,.pa .paLine{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
 .pa .paTop{background:#103f40;color:white;border-radius:17px;padding:18px}
 .pa .paTop strong{font-size:32px;line-height:1.2;color:#d0f98c}
 .pa .paTop small{color:#cdf1e6}
 .pa .paTop progress{width:100%;accent-color:#c0ee87;height:12px}
 .pa .paTop details{width:100%;font-size:14px}
 .pa summary{cursor:pointer;padding:5px 0}
 .pa .paControls{display:flex;flex-wrap:wrap;gap:10px;margin:15px 0}
 .paControls label{flex:1 1 140px;min-width:0}.paControls label:last-child{flex-grow:2}
 .pa select{width:100%;min-width:0;background:white;color:#17423c;border:1px solid #cadfd9;border-radius:10px;padding:10px}
 .pa .paGraph{border:1px solid #d5e5e0;border-radius:14px;padding:14px;margin:10px 0;background:#fff}
 .pa .paGraph strong{font-size:20px}
 .pa .paBars{display:flex;align-items:stretch;gap:2px;height:86px;background:repeating-linear-gradient(to top,#e7efed 0 1px,transparent 1px 50%);margin:10px 0 6px}
 .pa .paBars button{flex:1 1 0;min-width:0;min-height:0;padding:0;border:0;background:none;display:flex;align-items:flex-end;justify-content:center;box-shadow:none}
 .pa .paBars button:focus-visible,.pa .paBars button:hover{background:#dfeee9;outline:1px solid #28877a}
 .pa .paBars i{width:100%;max-width:26px;border-radius:5px 5px 0 0}
 .pa .paHint{font-size:13px;color:#496763;min-height:22px;margin-top:6px}
 .pa .paLine small{font-size:12px}
 `,document.head);
 const side={left:'sol',right:'sağ',both:'hər iki tərəf'};
 const fmt=v=>String(Number(v.toFixed(1))).replace('.',',');
 const short=d=>d.slice(5).split('-').reverse().join('.');
 let selectedId,days=14,filter='';
 function div(parent,cls){const e=make('div','',parent);e.className=cls;return e}
 function graph(parent,series,k,title,color,unit,empty){
  const card=div(parent,'paGraph'),line=div(card,'paLine');
  make('b',title,line);
  const valid=series.filter(p=>p[k]!=null);
  if(!valid.length){make('p',empty,card);return}
  const last=valid.at(-1),value=p=>fmt(p[k])+unit;
  make('strong',value(last),line);
  const first=valid[0],delta=last[k]-first[k];
  const change=valid.length>1?' · İlk qeydlə fərq '+(delta>0?'+':'')+fmt(delta)+unit:'';
  make('small','Son qeyd '+short(last.day)+change,card);
  const bars=div(card,'paBars'),axis=div(card,'paLine'),hint=div(card,'paHint');
  const top=k==='pain'?10:Math.max(1,...valid.map(p=>p[k]));
  make('small',short(series[0].day),axis);make('small',short(series.at(-1).day),axis);
  hint.textContent='Günü seçərək nəticəyə bax';
  for(const p of series){
   const b=make('button','',bars);b.type='button';
   const label=p.day.split('-').reverse().join('.')+' · '+(p[k]==null?'Qeyd yoxdur':value(p));
   b.setAttribute('aria-label',title+' · '+label);b.title=label;
   b.onclick=b.onfocus=b.onmouseenter=()=>hint.textContent=label;
   if(p[k]!=null){
    const mark=make('i','',b);mark.style.height=Math.max(4,100*p[k]/top)+'%';mark.style.background=color
   }
  }
 }
 return function draw(p,parent){
  if(selectedId!==p.id){filter='';selectedId=p.id}
  const area=div(parent,'pa');
  function paint(){
   area.replaceChildren();
   let stats=progressStats(p,today(),days,filter);
   if(filter&&!stats.choices.has(filter)){filter='';stats=progressStats(p,today(),days)}
   const header=div(area,'paLine');
   make('h3','İnkişaf göstəriciləri',header);
   const pdf=make('button','PDF hesabatı yüklə',header);
   pdf.type='button';pdf.className='primary';pdf.id='progressPDF';
   const feedback=make('small','',area);feedback.setAttribute('role','status');
   pdf.onclick=async()=>{
    pdf.disabled=true;feedback.textContent='Hesabat hazırlanır…';
    const body={account:net.user.id,link:p.id,days,filter,day:today()};
    try{
     const response=await fetch('/progress.pdf',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
     if(!response.ok)throw Error((await response.json()).error);
     const file=await response.blob();
     if(!pdf.isConnected||file.type!=='application/pdf')return;
     const a=make('a','',area);a.download='MotionTrace-'+body.day+'.pdf';
     a.href=URL.createObjectURL(file);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
     feedback.textContent='PDF hazırdır. Faylı məxfi saxla.'
    }catch(e){feedback.textContent=e.message||'Hesabat hazırlanmadı.'}
    finally{pdf.disabled=false}
   };
   const top=div(area,'paTop');
   make('b','Cari proqram · bu günədək',top);
   if(stats.due){
    make('strong',stats.dueLabel,top);
    const meter=make('progress','',top);meter.max=stats.due;meter.value=stats.done;meter.setAttribute('aria-label','Tamamlanan setlər');
    make('span',stats.done+' / '+stats.due+' set tamamlanıb',top);
    const details=make('details','',top);make('summary','Hərəkətlər üzrə bölgü',details);
    for(const item of stats.items){
     const row=div(details,'paLine');make('span',item.name+' · '+side[item.side],row);make('b',item.done+' / '+item.due,row)
    }
    make('small','Yalnız bu versiyaya bağlı, hədəfə çatmış setlər sayılır. Əlavə setlər buraxılmış günləri əvəz etmir.',details)
   }else make('span',p.program?'Hələ planlaşdırılmış məşq günü olmayıb.':'Proqram təyin edilməyib.',top);
   if(stats.total){
    const full=div(top,'paLine');full.style.width='100%';full.style.borderTop='1px solid #63928b';full.style.paddingTop='10px';
    make('span','Bütün proqram · '+stats.done+' / '+stats.total+' set',full);
    make('b',stats.overallLabel,full)
   }
   const controls=div(area,'paControls');
   function select(label,options,value,set){
    const field=make('label',label,controls),s=make('select','',field);
    for(const [id,name] of options)s.add(new Option(name,id));
    s.value=value;s.onchange=()=>{set(s.value);paint()}
   }
   select('Dövr',[7,14,30].map(n=>[n,'Son '+n+' gün']),days,n=>days=+n);
   select('Hərəkət və tərəf',[['','Bütün hərəkətlər'],...Array.from(stats.choices,([id,r])=>[id,r.exercise+' · '+side[r.limb]])],filter,k=>filter=k);
   make('b',stats.count+' seans · '+stats.active+' aktiv gün',area);
   make('div','Əvvəlki '+days+' gündə '+stats.previous+' seans',area);
   const series=stats.series;
   graph(area,series,'reps','Gündəlik təkrarlar','#007b70','','Təkrar sayı qeyd edilməyib.');
   if(p.pain)graph(area,series,'pain','Orta gündəlik ağrı','#b45332',' / 10','Ağrı balı qeyd edilməyib.');
   else make('p','Pasiyent ağrı balını paylaşmır.',area);
   if(!p.span)make('p','Pasiyent hərəkət bucağını paylaşmır.',area);
   else if(filter)graph(area,series,'span','Orta bucaq fərqi','#525da4','°','Bu hərəkət üçün bucaq ölçüsü yoxdur.');
   else make('p','Bucaq fərqini müqayisə etmək üçün hərəkət və tərəf seç.',area);
   make('small','Boş günlərdə ölçü yoxdur. Qrafiklər məşq qeydlərini göstərir. Tamamlanma faizi sağalma dərəcəsini ölçmür.',area)
  }
  paint()
 }
})();
