/* EasyLimo-Server: liefert das Spiel aus und verwaltet Konten + Spielstände (ohne Abhängigkeiten) */
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=+process.env.PORT||80,ROOT=path.resolve(process.env.ROOT||path.join(__dirname,'..','public')),DATA=process.env.DATA_DIR||'/data';
const MAX_USERS=+process.env.MAX_USERS||500,ALLOW_REG=process.env.ALLOW_REGISTER!=='false';
const SESSION_DAYS=90,MAX_SAVE=300000;
fs.mkdirSync(path.join(DATA,'saves'),{recursive:true});
const rd=(f,d)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){return d}};
const wr=(f,o)=>{const t=f+'.tmp';fs.writeFileSync(t,JSON.stringify(o));fs.renameSync(t,f)};
const UF=path.join(DATA,'users.json'),SF=path.join(DATA,'sessions.json');
let users=rd(UF,{}),sessions=rd(SF,{});
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const saveFile=k=>path.join(DATA,'saves',Buffer.from(k).toString('hex')+'.json');
const NAME_RE=/^[A-Za-z0-9_\-äöüÄÖÜß]{3,20}$/;
const hash=(pw,salt)=>new Promise((res,rej)=>crypto.scrypt(pw,salt,64,(e,k)=>e?rej(e):res(k.toString('hex'))));
/* einfache Bremse gegen Durchprobieren */
const hits=new Map();
const over=(k,max)=>{const h=hits.get(k);return !!h&&h.r>Date.now()&&h.c>=max};
const bump=(k,ms)=>{limited(k,1e9,ms)};
function limited(key,max,ms){const n=Date.now(),h=hits.get(key);if(!h||h.r<n){hits.set(key,{c:1,r:n+ms});return false}h.c++;return h.c>max}
setInterval(()=>{const n=Date.now();for(const[k,v]of hits)if(v.r<n)hits.delete(k);let ch=false;for(const[k,v]of Object.entries(sessions))if(Date.now()-v.t>SESSION_DAYS*864e5){delete sessions[k];ch=true}if(ch)wr(SF,sessions)},6e4).unref();
const ip=req=>String((req.headers['x-forwarded-for']||'').split(',')[0].trim()||req.socket.remoteAddress);
const send=(res,code,obj)=>{const b=JSON.stringify(obj);res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(b)};
const body=(req,max)=>new Promise((ok,no)=>{let n=0;const c=[];req.on('data',d=>{n+=d.length;if(n>max){no(new Error('big'));req.destroy()}else c.push(d)});req.on('end',()=>{try{ok(JSON.parse(Buffer.concat(c).toString()||'{}'))}catch(e){no(new Error('json'))}});req.on('error',no)});
function auth(req){
  const m=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization||'');if(!m)return null;
  const s=sessions[sha(m[1])];if(!s||Date.now()-s.t>SESSION_DAYS*864e5)return null;
  s.t=Date.now();return s.user;
}
function newSession(key){const tok=crypto.randomBytes(32).toString('hex');sessions[sha(tok)]={user:key,t:Date.now()};wr(SF,sessions);return tok}
async function api(req,res,p){
  if(p==='/api/ping')return send(res,200,{accounts:true,register:ALLOW_REG&&Object.keys(users).length<MAX_USERS});
  try{
    if(req.method==='POST'&&(p==='/api/login'||p==='/api/register')){
      if(limited('ip:'+ip(req),30,6e5))return send(res,429,{error:'Zu viele Versuche. Bitte warte ein paar Minuten.'});
      const b=await body(req,4096),name=String(b.name||'').trim(),pass=String(b.pass||'');
      if(!NAME_RE.test(name))return send(res,400,{error:'Der Benutzername darf 3 bis 20 Zeichen haben (Buchstaben, Zahlen, _ und -).'});
      if(pass.length<6||pass.length>64)return send(res,400,{error:'Das Passwort braucht 6 bis 64 Zeichen.'});
      const key=name.toLowerCase();
      if(p==='/api/register'){
        if(!ALLOW_REG||Object.keys(users).length>=MAX_USERS)return send(res,403,{error:'Neue Konten sind gerade nicht möglich.'});
        if(users[key])return send(res,409,{error:'Diesen Benutzernamen gibt es schon.'});
        const salt=crypto.randomBytes(16).toString('hex');users[key]={name,salt,hash:await hash(pass,salt),created:Date.now()};wr(UF,users);
        return send(res,200,{user:name,token:newSession(key)});
      }
      if(over('u:'+key,10))return send(res,429,{error:'Zu viele Fehlversuche für dieses Konto. Bitte warte kurz.'});
      const u=users[key],h=await hash(pass,u?u.salt:'0'.repeat(32));
      if(!u||!crypto.timingSafeEqual(Buffer.from(h,'hex'),Buffer.from(u.hash,'hex'))){bump('u:'+key,9e5);return send(res,401,{error:'Benutzername oder Passwort stimmt nicht.'})}
      return send(res,200,{user:u.name,token:newSession(key)});
    }
    const key=auth(req);
    if(!key)return send(res,401,{error:'Nicht angemeldet.'});
    if(p==='/api/me'&&req.method==='GET')return send(res,200,{user:users[key]?users[key].name:key});
    if(p==='/api/logout'&&req.method==='POST'){const m=/^Bearer (.+)$/.exec(req.headers.authorization);delete sessions[sha(m[1])];wr(SF,sessions);return send(res,200,{ok:true})}
    if(p==='/api/save'&&req.method==='GET'){const d=rd(saveFile(key),null);return send(res,200,{save:d?d.save:null,updated:d?d.updated:null})}
    if(p==='/api/save'&&req.method==='PUT'){
      const b=await body(req,MAX_SAVE+1000);
      if(b.save===null){try{fs.unlinkSync(saveFile(key))}catch(e){}return send(res,200,{ok:true})}
      if(!b.save||typeof b.save!=='object'||Array.isArray(b.save)||JSON.stringify(b.save).length>MAX_SAVE)return send(res,400,{error:'Ungültiger Spielstand.'});
      wr(saveFile(key),{save:b.save,updated:Date.now()});return send(res,200,{ok:true});
    }
    send(res,404,{error:'Unbekannt.'});
  }catch(e){send(res,e.message==='big'?413:400,{error:'Ungültige Anfrage.'})}
}
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2'};
function stat(req,res,p){
  let f=path.join(ROOT,decodeURIComponent(p));if(!f.startsWith(ROOT))return send(res,403,{error:'Nein.'});
  try{if(fs.statSync(f).isDirectory())f=path.join(f,'index.html')}catch(e){f=path.join(ROOT,'index.html')}
  fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);return res.end('Nicht gefunden')}
    res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:d)});
}
http.createServer((req,res)=>{
  let p;try{p=new URL(req.url,'http://x').pathname}catch(e){res.writeHead(400);return res.end()}
  if(p.startsWith('/api/'))return api(req,res,p);
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end()}
  try{stat(req,res,p)}catch(e){res.writeHead(400);res.end()}
}).listen(PORT,()=>console.log('[easylimo] läuft auf Port '+PORT+', Daten in '+DATA));
