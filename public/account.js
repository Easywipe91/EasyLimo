/* Konten & Cloud-Speicherstand (nur aktiv, wenn der Server /api bereitstellt) */
const ACC={ok:false,reg:true,user:null,token:null,save:null,timer:null,dirty:false};
const TKEY='limo3d_token';
async function accApi(method,url,body,ms){
  const h={'Content-Type':'application/json'};if(ACC.token)h.Authorization='Bearer '+ACC.token;
  const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ms||8000);
  try{
    const r=await fetch(url,{method,headers:h,body:body!==undefined?JSON.stringify(body):undefined,signal:ac.signal});
    let j=null;try{j=await r.json()}catch(e){}
    return {status:r.status,data:j};
  }catch(e){return {status:0,data:null}}finally{clearTimeout(t)}
}
async function accInit(){
  try{ACC.token=localStorage.getItem(TKEY)||null}catch(e){}
  const p=await accApi('GET','api/ping',undefined,4000);
  if(!(p.status===200&&p.data&&p.data.accounts)){ACC.ok=false;return}
  ACC.ok=true;ACC.reg=p.data.register!==false;
  if(ACC.token){
    const m=await accApi('GET','api/me');
    if(m.status===200&&m.data&&m.data.user){ACC.user=m.data.user;await accFetchSave()}
    else if(m.status===401){ACC.token=null;try{localStorage.removeItem(TKEY)}catch(e){}}
  }
}
async function accFetchSave(){
  const s=await accApi('GET','api/save');
  ACC.save=(s.status===200&&s.data&&s.data.save)||null;
  return s.status===200;
}
async function accAuth(kind,name,pass){
  const r=await accApi('POST','api/'+kind,{name,pass});
  if(r.status===200&&r.data&&r.data.token){
    ACC.token=r.data.token;ACC.user=r.data.user;try{localStorage.setItem(TKEY,ACC.token)}catch(e){}
    await accFetchSave();
    return {ok:true};
  }
  return {ok:false,err:(r.data&&r.data.error)||(r.status===0?'Server nicht erreichbar.':'Das hat nicht geklappt.')};
}
async function accLogout(){
  await accApi('POST','api/logout',{});
  ACC.user=null;ACC.token=null;ACC.save=null;clearTimeout(ACC.timer);try{localStorage.removeItem(TKEY)}catch(e){}
}
/* Speichern: gebündelt, damit nicht bei jedem Klick ein Request rausgeht */
function accPush(obj){
  if(!ACC.user)return;ACC.save=JSON.parse(JSON.stringify(obj));ACC.dirty=true;
  clearTimeout(ACC.timer);ACC.timer=setTimeout(accFlush,700);
}
async function accFlush(){
  if(!ACC.user||!ACC.dirty)return;ACC.dirty=false;
  const r=await accApi('PUT','api/save',{save:ACC.save});
  if(r.status===401){ACC.dirty=false}else if(r.status!==200)ACC.dirty=true;
}
function accDelete(){ACC.save=null;ACC.dirty=false;clearTimeout(ACC.timer);if(ACC.user)accApi('PUT','api/save',{save:null})}
addEventListener('pagehide',()=>{
  if(ACC.user&&ACC.dirty&&ACC.save){try{fetch('api/save',{method:'PUT',keepalive:true,headers:{'Content-Type':'application/json',Authorization:'Bearer '+ACC.token},body:JSON.stringify({save:ACC.save})})}catch(e){}}
});
