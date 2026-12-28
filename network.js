let net,netSaving=false;
async function netCall(path,data={}){
 const response=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,account:net?.user.id})});
 if(response.status===401){document.body.replaceChildren();location.replace('/');throw Error('Sessiya bitdi.')}
 const result=await response.json();
 if(!response.ok)throw Error(result.error||'Əməliyyat alınmadı.');
 return result
}
try{net=await netCall('init')}catch(e){document.body.textContent='Hesab açılmadı. Səhifəni yenilə.';throw e}
