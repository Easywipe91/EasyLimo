'use strict';
/* ===== Limo-Imperium 3D – Spiellogik & Oberfläche ===== */
const $=(s,r=document)=>r.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const money=n=>'$'+n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
const pct=v=>Math.round(clamp(v,0,100));
const bar=(v,cls)=>`<div class="bar ${cls||''}"><i style="width:${pct(v)}%"></i></div>`;
const DAY=90, SAVE_KEY='limo3d_v1';

/* ---------- Daten ---------- */
const WEATHER={
  sunny:{n:'Sonnig',i:'☀️',t:[22,29],m:1.2,w:.30},
  hot:{n:'Heiß',i:'🔥',t:[30,38],m:1.55,w:.18},
  cloudy:{n:'Bewölkt',i:'⛅',t:[15,22],m:.85,w:.25},
  rain:{n:'Regen',i:'🌧️',t:[9,17],m:.45,w:.17},
  cold:{n:'Kalt',i:'❄️',t:[1,8],m:.35,w:.10}
};
const WORDER=['cold','rain','cloudy','sunny','hot'];
const LOCS=[
 {n:'Vorstadt',ic:'🏡',rent:0,traffic:72,wealth:1.0,sens:1.0,mix:{kid:.3,teen:.15,adult:.35,senior:.2},desc:'Ruhige Nachbarschaft. Gratis, aber wenig los.'},
 {n:'Spielplatz',ic:'🛝',rent:6,traffic:75,wealth:.85,sens:1.1,mix:{kid:.55,teen:.1,adult:.3,senior:.05},desc:'Viele Kinder – aber kleine Geldbeutel.'},
 {n:'Stadtpark',ic:'🌳',rent:18,traffic:94,wealth:1.0,sens:1.2,mix:{kid:.2,teen:.2,adult:.3,senior:.15,sport:.15},desc:'Spaziergänger und Jogger.'},
 {n:'Strandpromenade',ic:'🏖️',rent:45,traffic:131,wealth:1.15,sens:1.6,mix:{kid:.2,teen:.25,adult:.25,senior:.05,tourist:.15,sport:.1},desc:'Bei Hitze ein Traum, bei Regen leer.'},
 {n:'Einkaufszentrum',ic:'🛍️',rent:40,traffic:119,wealth:1.1,sens:.35,mix:{kid:.15,teen:.25,adult:.4,senior:.2},desc:'Fast wetterunabhängig, treue Kundschaft.'},
 {n:'Sportstadion',ic:'🏟️',rent:70,traffic:156,wealth:1.2,sens:.9,mix:{kid:.15,teen:.2,adult:.3,sport:.35},desc:'Durstige Fans, die schnell bedient werden wollen.'},
 {n:'Innenstadt',ic:'🏙️',rent:100,traffic:200,wealth:1.35,sens:.8,mix:{kid:.05,teen:.15,adult:.45,senior:.1,tourist:.25},desc:'Zahlungskräftige Kundschaft und Touristen.'},
 {n:'Jahrmarkt',ic:'🎡',rent:160,traffic:262,wealth:1.3,sens:1.0,mix:{kid:.3,teen:.25,adult:.25,tourist:.2},desc:'Der Hotspot – wer hier nicht schnell ist, verliert.'}
];
const GR={
  kid:{n:'Kinder',limit:1.2,pat:11,speed:2.0,sour:-.6,sweet:.8,ice:.2},
  teen:{n:'Teenager',limit:1.7,pat:12,speed:2.3,sour:0,sweet:.3,ice:.4},
  adult:{n:'Erwachsene',limit:2.4,pat:15,speed:2.1,sour:0,sweet:0,ice:0},
  senior:{n:'Senioren',limit:2.1,pat:19,speed:1.5,sour:.4,sweet:-.4,ice:-.8},
  sport:{n:'Sportler',limit:2.8,pat:9,speed:2.9,sour:.2,sweet:0,ice:.6},
  tourist:{n:'Touristen',limit:3.5,pat:13,speed:1.9,sour:0,sweet:0,ice:.3}
};
const SUP={
  lemon:{n:'Zitronen',ic:'🍋',pack:12,price:.30},
  sugar:{n:'Zucker',ic:'🧂',pack:12,price:.20},
  ice:{n:'Eiswürfel',ic:'🧊',pack:25,price:.06},
  cup:{n:'Becher',ic:'🥤',pack:25,price:.07}
};
const TRACKS=[
 {id:'counter',n:'Stand',ic:'🏪',lv:[
  {n:'Kistenstand',d:'Zwei Obstkisten und ein Brett. Schlange für 5 Kunden.'},
  {n:'Klapptisch',cost:70,d:'Tisch mit Tischdecke und Stoffdach. Schlange für 7, etwas schnellerer Verkauf.'},
  {n:'Holzbude',cost:260,d:'Eine richtige Bude mit Markise. Schlange für 10, +4 % Laufkundschaft.'},
  {n:'Markisen-Bude',cost:800,d:'Zwei Verkaufsfenster, Lichterkette und Blumenkästen. Schlange für 14, +8 % Laufkundschaft.'},
  {n:'Limo-Kiosk',cost:2400,d:'Ein kleines Limo-Häuschen mit drei Fenstern. Schlange für 18, +14 % Laufkundschaft, Kunden zahlen 5 % mehr.'}]},
 {id:'pitch',n:'Krug & Presse',ic:'🫗',lv:[
  {n:'Glaskrug',d:'Ein Krug ergibt 10 Becher.'},
  {n:'Großer Krug',cost:110,d:'Ein Krug ergibt 14 Becher.'},
  {n:'Handpresse',cost:320,d:'Frisch gepresst: 18 Becher pro Krug, schneller fertig, +3 % Geschmack.'},
  {n:'Elektro-Presse',cost:850,d:'22 Becher pro Krug, viel schneller, +5 % Geschmack.'},
  {n:'Limo-Zapfanlage',cost:2000,d:'28 Becher pro Füllung, fast ohne Pause, +7 % Geschmack.'}]},
 {id:'reg',n:'Kasse',ic:'🧾',lv:[
  {n:'Blechdose',d:'Wechselgeld aus der Dose.'},
  {n:'Geldkassette',cost:90,d:'Kunden werden 12 % schneller bedient.'},
  {n:'Registrierkasse',cost:380,d:'Kunden werden 24 % schneller bedient.'},
  {n:'Kartenzahlung',cost:950,d:'35 % schneller, und mit Karte zahlen Kunden 5 % mehr.'}]},
 {id:'cool',n:'Kühlung',ic:'🧊',lv:[
  {n:'Keine',d:'Das ganze Eis schmilzt über Nacht.'},
  {n:'Kühlbox',cost:60,d:'60 % des Eises übersteht die Nacht.'},
  {n:'Kühltruhe',cost:240,d:'Kein Eis schmilzt mehr.'},
  {n:'Eismaschine',cost:650,d:'Macht jeden Morgen 50 Eiswürfel gratis.'},
  {n:'Profi-Eismaschine',cost:1600,d:'Macht jeden Morgen 150 Eiswürfel gratis.'}]},
 {id:'store',n:'Lager',ic:'📦',lv:[
  {n:'Ein paar Kisten',d:'Platz für 120 je Zutat.'},
  {n:'Lagerregal',cost:90,d:'Platz für 250 je Zutat.'},
  {n:'Schuppen',cost:380,d:'Platz für 450 je Zutat.'},
  {n:'Lagerhalle',cost:1000,d:'Platz für 800 je Zutat.'}]},
 {id:'comfort',n:'Gemütlichkeit',ic:'🪴',lv:[
  {n:'Nichts',d:'Kunden stehen in der prallen Sonne.'},
  {n:'Sonnenschirm',cost:60,d:'Kunden warten 15 % geduldiger.'},
  {n:'Sitzecke',cost:200,d:'Bänke und Tisch: 30 % geduldiger, zufriedenere Gäste.'},
  {n:'Lichter & Pflanzen',cost:520,d:'40 % geduldiger, Beliebtheit wächst schneller.'},
  {n:'Musik & Sprühnebel',cost:1200,d:'55 % geduldiger, Beliebtheit wächst deutlich schneller, bei Hitze +8 % Laufkundschaft.'}]},
 {id:'sign',n:'Schild & Werbefläche',ic:'🪧',lv:[
  {n:'Pappschild',d:'Handgeschrieben.'},
  {n:'Holzschild',cost:100,d:'+5 % Laufkundschaft.'},
  {n:'Leuchtschild',cost:380,d:'+10 % Laufkundschaft, auch abends gut sichtbar.'},
  {n:'Neon-Schild',cost:900,d:'+16 % Laufkundschaft, Beliebtheit wächst schneller.'},
  {n:'Riesen-Zitrone',cost:2200,d:'+25 % Laufkundschaft. Die kennt jeder!'}]},
 {id:'quality',n:'Zutaten',ic:'🌿',lv:[
  {n:'Supermarkt',d:'Normale Zitronen.'},
  {n:'Frische vom Markt',cost:200,d:'+4 % Geschmack, Zitronen 10 % teurer.'},
  {n:'Bio-Zitronen',cost:550,d:'+8 % Geschmack, Zitronen 25 % teurer.'}]},
 {id:'cups',n:'Becher',ic:'🥤',lv:[
  {n:'Pappbecher',d:'Schlicht und günstig.'},
  {n:'Bedruckte Becher',cost:180,d:'Kunden zahlen 6 % mehr. Becher kosten 30 % mehr.'},
  {n:'Premium-Becher',cost:520,d:'Kunden zahlen 12 % mehr und sind zufriedener. Becher kosten 60 % mehr.'}]}
];
const FB={sour:['🍋','zu sauer','weniger Zitronen'],weak:['💧','zu wässrig','mehr Zitronen'],sweet:['🍬','zu süß','weniger Zucker'],bland:['😕','nicht süß genug','mehr Zucker'],cold:['🥶','zu viel Eis','weniger Eis'],warm:['🥵','nicht kalt genug','mehr Eis']};
const STAFF=[
 {id:'cashier',n:'Kassierer',ic:'🧑‍💼',wage:18,d:'Bedient 25 % schneller.'},
 {id:'helper',n:'Limonadenmacher',ic:'🧑‍🍳',wage:22,d:'Neuer Krug in 40 % der Zeit, Kunden 10 % schneller bedient.'},
 {id:'clown',n:'Clown',ic:'🤡',wage:14,d:'Kunden warten 25 % geduldiger, +6 % Laufkundschaft.'},
 {id:'flyer',n:'Flyer-Verteiler',ic:'📄',wage:12,d:'+12 % Laufkundschaft.'}
];
const ADS=[
 {n:'Keine Werbung',ic:'🤷',cost:0,tr:1,pop:0},
 {n:'Flyer',ic:'📄',cost:10,tr:1.10,pop:.3},
 {n:'Plakat',ic:'🪧',cost:25,tr:1.22,pop:.6},
 {n:'Radiospot',ic:'📻',cost:60,tr:1.45,pop:1.0},
 {n:'TV-Spot',ic:'📺',cost:130,tr:1.8,pop:1.6},
 {n:'Himmelsschrift',ic:'✈️',cost:260,tr:2.3,pop:2.4}
];
const NEWS=[
 {t:'Hitzewelle im Anmarsch – alle wollen etwas Kaltes!',temp:4,traffic:1.12},
 {t:'Stadtfest in der Nähe: Mehr Leute unterwegs!',traffic:1.35},
 {t:'Straßenbau sorgt für Staus – die Leute sind ungeduldig.',patience:.75},
 {t:'Neue Konkurrenz: Ein Kind verkauft Limo ein paar Straßen weiter.',traffic:.8},
 {t:'Gesundheitstrend: Weniger Zucker ist angesagt!',sugar:-1.8},
 {t:'Yoga-Kurse in der Stadt – alle sind entspannt und geduldig.',patience:1.3},
 {t:'Zitronenmangel: Zitronen kosten 50 % mehr.',mk:{lemon:1.5}},
 {t:'Rekordernte beim Zucker: 30 % billiger.',mk:{sugar:.7}},
 {t:'Influencer lobt lokale Limonade – Ansturm!',traffic:1.25},
 {t:'Schulausflug in der Stadt – viele Kinder unterwegs.',kids:2.2},
 {t:'Sparwelle: Die Leute achten auf jeden Cent.',limit:.85},
 {t:'Eisverkäufer-Streik: Eiswürfel kosten das Doppelte.',mk:{ice:2}}
];
const MILES=[500,1000,2500,5000,10000,25000,50000,100000];

/* ---------- Zustand ---------- */
let G=null,SIM=null,phase='loading',speed=1,paused=false,tab='buy',gameMode='career',lastSave='';
const news=()=>G&&G.newsI>=0?NEWS[G.newsI]:null;

function newGame(name,mode){
  G={name:name||'Omas Limo',mode,day:1,cash:100,loc:0,price:1.25,
    locs:LOCS.map((l,i)=>({pop:i?25:30,sat:55,visited:i===0})),
    stock:{lemon:0,sugar:0,ice:0,cup:0},recipe:{lemon:6,sugar:4,ice:2},
    upg:{},staff:{},ad:0,mk:{lemon:1,sugar:1,ice:1,cup:1},W:null,fc:null,newsI:-1,
    spent:0,totalServed:0,totalIncome:0,ms:0,history:[],debt:0,
    lv:{counter:0,pitch:0,reg:0,cool:0,store:0,comfort:0,sign:0,quality:0,cups:0}};
  G.locs.forEach(l=>l.rep=.5);G.locs[0].pop=35;
  setupDay(true);
}
function randKey(){let r=Math.random(),acc=0;for(const k in WEATHER){acc+=WEATHER[k].w;if(r<=acc)return k}return 'sunny'}
function setupDay(first){
  const prev=G.W&&G.W.key;
  const key=first?'sunny':(prev&&Math.random()<.3?prev:randKey());
  G.newsI=(first||Math.random()>.38)?-1:Math.floor(Math.random()*NEWS.length);
  const def=WEATHER[key];G.W={key,temp:Math.round(rand(def.t[0],def.t[1]))+(news()&&news().temp||0)};
  let fk=key;if(!first&&Math.random()>.8){const i=WORDER.indexOf(key)+(Math.random()<.5?-1:1);fk=WORDER[clamp(i,0,4)]}
  G.fc=fk===key?{key,temp:G.W.temp+Math.round(rand(-2,2))}:{key:fk,temp:Math.round(rand(WEATHER[fk].t[0],WEATHER[fk].t[1]))};
  for(const k in G.mk)G.mk[k]=clamp(1+(G.mk[k]-1)*.6+rand(-.12,.12),.8,1.3);
  if(first)for(const k in G.mk)G.mk[k]=1;
  G.spent=0;G.bought={};
}

/* ---------- Werte aus Upgrades/Personal ---------- */
function migrate(){
  if(!G.lv){const u=G.upg||{};G.lv={counter:u.counter2?3:u.counter1?2:1,pitch:u.press&&u.pitcher?3:u.press?2:u.pitcher?1:0,reg:u.register?2:0,cool:u.icemaker?3:u.cooler?2:0,store:u.storage2?3:u.storage1?1:0,
    comfort:(u.sound||u.fan)&&u.benches?3:u.benches?2:u.parasol?1:0,sign:u.neon?3:0,quality:u.organic?2:0,cups:u.cups?2:0}}
  G.locs.forEach(l=>{if(l.rep==null)l.rep=.55});if(G.debt==null)G.debt=0;
}
const lvl=id=>{if(!G.lv)migrate();return G.lv[id]||0};
function mods(){
  const s=G.staff,m={queueCap:5,servers:1,svc:.85,pitchMake:2,pitcher:10,patience:1,sat:0,limit:1,taste:0,storage:120,iceKeep:0,iceFree:0,traffic:1,pop:0,cupCost:1,lemonCost:1};
  const c=lvl('counter');m.queueCap=[5,7,10,14,18][c];m.servers=[1,1,1,2,3][c];m.svc*=[1,.92,.88,.85,.82][c];m.traffic*=[1,1,1.04,1.08,1.14][c];m.sat+=[0,.01,.02,.04,.06][c];if(c>=4)m.limit*=1.05;
  const p=lvl('pitch');m.pitcher=[10,14,18,22,28][p];m.pitchMake=[2,1.8,1.3,.8,.5][p];m.taste+=[0,0,.03,.05,.07][p];
  const r=lvl('reg');m.svc*=[1,.88,.76,.65][r];if(r>=3)m.limit*=1.05;
  const k=lvl('cool');m.iceKeep=[0,.6,1,1,1][k];m.iceFree=[0,0,0,50,150][k];
  m.storage=[120,250,450,800][lvl('store')];
  const co=lvl('comfort');m.patience*=[1,1.15,1.3,1.4,1.55][co];m.sat+=[0,.01,.03,.05,.07][co];m.pop+=[0,0,0,.3,.6][co];if(co>=4&&G.W&&G.W.temp>=27)m.traffic*=1.08;
  const sg=lvl('sign');m.traffic*=[1,1.05,1.1,1.16,1.25][sg];m.pop+=[0,0,.1,.3,.6][sg];
  const q=lvl('quality');m.taste+=[0,.04,.08][q];m.lemonCost=[1,1.1,1.25][q];
  const cu=lvl('cups');m.limit*=[1,1.06,1.12][cu];m.sat+=[0,.02,.04][cu];m.cupCost=[1,1.3,1.6][cu];m.pop+=[0,.2,.3][cu];
  if(s.cashier)m.svc*=.75;if(s.helper){m.pitchMake*=.4;m.svc*=.9}
  if(s.clown){m.patience*=1.25;m.traffic*=1.06}if(s.flyer)m.traffic*=1.12;
  return m;
}
function unitPrice(k){
  let p=SUP[k].price*G.mk[k];const nw=news();if(nw&&nw.mk&&nw.mk[k])p*=nw.mk[k];
  const m=mods();if(k==='cup')p*=m.cupCost;if(k==='lemon')p*=m.lemonCost;return p;
}
function dayCosts(){
  const rent=LOCS[G.loc].rent,wages=STAFF.reduce((a,s)=>a+(G.staff[s.id]?s.wage:0),0),ad=ADS[G.ad].cost;
  return {rent,wages,ad,total:rent+wages+ad};
}
function expTraffic(){
  const L=LOCS[G.loc],st=G.locs[G.loc],m=mods(),nw=news()||{};
  let w=Math.max(.15,1+(WEATHER[G.W.key].m-1)*L.sens);
  return L.traffic*(.45+st.pop/100*1.1)*w*(nw.traffic||1)*ADS[G.ad].tr*m.traffic;
}

/* ---------- Geschmack ---------- */
const idealIce=T=>clamp((T-8)/7,0,4.5);
function taste(c,T,rec,ice,m){
  const iL=6+c.sour*1.5,iS=4+c.sweet*1.5+((news()&&news().sugar)||0),iI=Math.max(0,idealIce(T)+c.ibias);
  const pen=Math.abs(rec.lemon-iL)*.11+Math.abs(rec.sugar-iS)*.11+Math.abs(ice-iI)*.14;
  return clamp(1-pen+m.taste,0,1);
}
const avgCust={sour:0,sweet:0,ibias:0};
function complaint(c,T,rec,ice){
  const iL=6+c.sour*1.5,iS=4+c.sweet*1.5+((news()&&news().sugar)||0),iI=Math.max(0,idealIce(T)+c.ibias);
  let best=null,bv=.1;for(const [v,a,b] of[[(rec.lemon-iL)*.11,'sour','weak'],[(rec.sugar-iS)*.11,'sweet','bland'],[(ice-iI)*.14,'cold','warm']])if(Math.abs(v)>bv){bv=Math.abs(v);best=v>0?a:b}
  return best;
}
/* Prognose: wie viele kaufen bei diesem Preis? */
function willShare(price,temp){
  const L=LOCS[G.loc],m=mods(),nw=news()||{},tk=clamp(1+(temp-25)*.01,.85,1.15),mix=L.mix;let tot=0,yes=0;
  for(const gk in mix){const g=GR[gk];for(let i=0;i<24;i++){const lim=g.limit*L.wealth*(.7+.6*(i+.5)/24)*m.limit*(nw.limit||1)*tk*repK();tot+=mix[gk];if(lim>=price)yes+=mix[gk]}}
  return tot?yes/tot:0;
}
function forecast(){
  const m=mods(),r=G.recipe,N=expTraffic(),T=G.fc.temp,share=willShare(G.price,T);
  const cap=m.servers*(DAY+10)/(m.svc+.45+m.pitchMake/m.pitcher)*.92;
  const pit=r.lemon?Math.floor(G.stock.lemon/r.lemon):99,ps=r.sugar?Math.floor(G.stock.sugar/r.sugar):99;
  const stockCups=Math.min(G.stock.cup,Math.min(pit,ps)*m.pitcher,r.ice?Math.floor((G.stock.ice+m.iceFree)/r.ice):9999);
  const demand=N*share*.9,sold=Math.max(0,Math.round(Math.min(demand,cap,stockCups)));
  const co=dayCosts(),varCost=sold*(r.ice*unitPrice('ice')+unitPrice('cup'));
  return {N:Math.round(N),share,demand:Math.round(demand),cap:Math.round(cap),stockCups,sold,rev:sold*G.price,profit:sold*G.price-co.total,limitBy:sold>=Math.round(demand)?'demand':sold>=stockCups?'stock':'cap'};
}
function cupCost(){const r=G.recipe,m=mods();return (r.lemon*unitPrice('lemon')+r.sugar*unitPrice('sugar'))/m.pitcher+r.ice*unitPrice('ice')+unitPrice('cup')}
function recommended(){const T=G.fc.temp;return {lemon:6,sugar:clamp(Math.round(4+((news()&&news().sugar)||0)),1,10),ice:clamp(Math.round(idealIce(T)),0,6)}}

/* ---------- Einkauf ---------- */
function buy(k,units,disc){
  disc=disc||0;const m=mods(),up=unitPrice(k)*(1-disc),space=m.storage-G.stock[k];
  const n=Math.floor(Math.min(units,space,G.cash/up+1e-9));
  if(n<=0){toast(space<=0?'Lager ist voll.':'Nicht genug Geld.');return 0}
  G.stock[k]+=n;const c=n*up;G.cash-=c;G.spent+=c;
  G.bought=G.bought||{};const b=G.bought[k]||(G.bought[k]={n:0,c:0});b.n+=n;b.c+=c;return n;
}
/* Heute Gekauftes zurückgeben (voller Preis) */
function unbuy(k,units){
  const b=(G.bought||{})[k];if(!b||b.n<=0){toast('Davon hast du heute nichts gekauft.');return 0}
  const n=Math.min(units,b.n,G.stock[k]);if(n<=0)return 0;
  const c=b.c/b.n*n;b.n-=n;b.c-=c;G.stock[k]-=n;G.cash+=c;G.spent=Math.max(0,G.spent-c);return n;
}
function takeLoan(){G.cash+=50;G.debt=(G.debt||0)+55;toast('👵 Oma leiht dir $50. Du zahlst $55 nach und nach von deinen Einnahmen zurück.');sfx('coin')}
function autoBuy(){
  const m=mods(),r=G.recipe,N=Math.round(expTraffic()*.8),pitchers=Math.ceil(N/m.pitcher);
  const need={lemon:pitchers*r.lemon,sugar:pitchers*r.sugar,ice:N*r.ice,cup:N};
  for(const k of['lemon','sugar','ice','cup']){const miss=need[k]-G.stock[k];if(miss>0)buy(k,miss)}
  toast(`Einkauf für ca. ${N} Kunden erledigt.`);
}

/* ---------- Tagesstart / Simulation ---------- */
function weightedGroup(mix){let t=0;for(const k in mix)t+=mix[k];let r=Math.random()*t;for(const k in mix){r-=mix[k];if(r<=0)return k}return 'adult'}
function startDay(){
  const co=dayCosts();
  G.cash-=co.total;const m=mods(),L=LOCS[G.loc],nw=news()||{};
  if(m.iceFree)G.stock.ice=Math.min(m.storage,G.stock.ice+m.iceFree);
  const N=Math.max(3,Math.round(expTraffic()*rand(.92,1.08)));
  const mix={...L.mix};if(nw.kids)mix.kid=(mix.kid||.1)*nw.kids;
  const spawn=[];
  for(let i=0;i<N;i++){const r=Math.random(),mu=r<.3?.28:r<.7?.55:.8;spawn.push({t:clamp(mu+(Math.random()+Math.random()+Math.random()-1.5)*.26,.02,.95)*DAY,g:weightedGroup(mix)})}
  spawn.sort((a,b)=>a.t-b.t);
  const tempK=clamp(1+(G.W.temp-25)*.01,.85,1.15);
  SIM={t:0,spawn,custs:[],queue:[],m,tempK,pitcherCups:0,pitchPause:0,soldOut:false,closing:false,closeT:0,done:false,
    sold:0,income:0,lostExp:0,lostFull:0,lostStock:0,lostWait:0,tasteSum:0,scoreSum:0,happy:0,meh:0,sad:0,N,cost:co,
    sat0:G.locs[G.loc].sat,pop0:G.locs[G.loc].pop,rep0:(migrate(),G.locs[G.loc].rep),nextTip:0,tipFull:false,lims:[],fb:{}};
  makePitcher(true);
  phase='day';paused=false;speed=1;document.body.classList.add('day');
  setWeatherFx(G.W.key);setDayTime(0);
  show('planner',false);show('hud',true);renderTop();sceneShift(0);setSpeedUI();
  tick(`${WEATHER[G.W.key].i} ${WEATHER[G.W.key].n}, ${G.W.temp} °C – der Stand öffnet!`);
  sfx('bell');auAmbient({loc:G.loc,weather:G.W.key,on:true});auMusicMode('day');
}
function makePitcher(free){
  const S=SIM,r=G.recipe;
  if(G.stock.lemon>=r.lemon&&G.stock.sugar>=r.sugar){G.stock.lemon-=r.lemon;G.stock.sugar-=r.sugar;S.pitcherCups=S.m.pitcher;if(!free){S.pitchPause=S.m.pitchMake;if(performance.now()-lastPitchTick>9000){lastPitchTick=performance.now();tick('🫗 Neuer Krug wird gemacht …')}sfx('pour')}return true}
  return false;
}
function spawnCust(sp){
  const S=SIM,g=GR[sp.g],L=LOCS[G.loc],nw=news()||{};
  const side=Math.random()<.5?-1:1,x=side*22,z=11+rand(-.9,1.2);
  const c={g:sp.g,limit:g.limit*L.wealth*rand(.7,1.3)*S.m.limit*(nw.limit||1)*S.tempK*repK(),
    pat:g.pat*S.m.patience*(nw.patience||1)*rand(.8,1.2),sour:g.sour+rand(-.25,.25),sweet:g.sweet+rand(-.25,.25),ibias:g.ice+rand(-.25,.25),
    state:'walk',decided:false,x,z,tx:0,tz:8,side,speed:g.speed*rand(.9,1.1),face:-side*Math.PI/2,phase:rand(0,6),waited:0,serveT:0,moving:true};
  c.patMax=c.pat;c.mesh=addCustomerMesh(sp.g,x,z);S.custs.push(c);
}
function decide(c){
  const S=SIM;c.decided=true;
  if(S.soldOut){reject(c,'stock');return}
  S.lims.push(c.limit);
  if(unitPriceCup()>c.limit){reject(c,'exp');return}
  if(S.queue.length>=S.m.queueCap){reject(c,'full');return}
  c.state='queue';S.queue.push(c);
}
const unitPriceCup=()=>G.price;
const repK=()=>{migrate();return .8+.45*G.locs[G.loc].rep};
function reject(c,why){
  const S=SIM;c.state='pass';c.tx=-c.side*24;c.tz=c.z;
  if(why==='exp'){S.lostExp++;bubble(c.x,c.z,'💲',2)}
  else if(why==='full'){S.lostFull++;bubble(c.x,c.z,'⌛',2);satHit(.02)}
  else{S.lostStock++;bubble(c.x,c.z,'🚫',2);satHit(.02)}
}
function satHit(k){const L=G.locs[G.loc];L.sat+=(10-L.sat)*k}
function abandon(c,why){
  const S=SIM;c.state='leave';c.tx=(Math.random()<.5?-1:1)*24;c.tz=11+rand(-.5,1);
  if(why==='wait'){S.lostWait++;bubble(c.x,c.z,'😠',2);satHit(.045)}else{S.lostStock++;bubble(c.x,c.z,'🚫',2);satHit(.03)}
}
function completeSale(c){
  const S=SIM,m=S.m,r=G.recipe,T=G.W.temp;
  S.queue.splice(S.queue.indexOf(c),1);
  const ice=Math.min(r.ice,G.stock.ice);G.stock.ice-=ice;G.stock.cup--;S.pitcherCups--;
  const tst=taste(c,T,r,ice,m),ps=clamp((1-G.price/c.limit)/.4,0,1),ws=clamp(1-c.waited/c.patMax,0,1);
  const score=clamp(tst*.55+ps*.2+ws*.15+m.sat+.05,0,1);
  G.cash+=G.price;S.income+=G.price;S.sold++;S.tasteSum+=tst;S.scoreSum+=score;
  const L=G.locs[G.loc];L.sat+=(score*100-L.sat)*.05;
  let e='😊';if(score<.4){e='😞';S.sad++}else if(score<.62){e='😐';S.meh++}else S.happy++;
  const cp=tst<.78?complaint(c,T,r,ice):null;if(cp){S.fb[cp]=(S.fb[cp]||0)+1;if(score<.62)e=FB[cp][0]}
  bubble(c.x,c.z,e,2);sfx(score<.4?'sad':'coin');
  c.state='leave';c.tx=(Math.random()<.5?-1:1)*24;c.tz=11+rand(-.5,1);c.serveT=0;
  if(G.stock.cup<=0||(S.pitcherCups<=0&&!(G.stock.lemon>=r.lemon&&G.stock.sugar>=r.sugar))){if(!S.soldOut){S.soldOut=true;tick('🚫 Ausverkauft!');sfx('alarm')}}
}
function updateCust(c,dt){
  const dx=c.tx-c.x,dz=c.tz-c.z,d=Math.hypot(dx,dz);
  if(d>.06){const st=Math.min(d,c.speed*dt);c.x+=dx/d*st;c.z+=dz/d*st;c.face=Math.atan2(dx,dz);c.phase+=dt*c.speed*4;c.moving=true}
  else{c.moving=false;if(c.state==='queue')c.face=Math.PI}
  if(c.state==='walk'&&!c.decided&&Math.abs(c.x)<8)decide(c);
  else if((c.state==='pass'||c.state==='leave')&&Math.abs(c.x)>=23.5)c.state='gone';
}
function stepSim(dt){
  const S=SIM;if(!S||S.done)return;
  S.t+=dt;
  while(S.spawn.length&&S.spawn[0].t<=S.t)spawnCust(S.spawn.shift());
  if(S.pitchPause>0)S.pitchPause=Math.max(0,S.pitchPause-dt);
  SC.making=S.pitchPause>0;
  for(const c of S.custs)updateCust(c,dt);
  processQueue(dt);
  S.custs=S.custs.filter(c=>{if(c.state==='gone'){removeMesh(c.mesh);return false}return true});
  if(S.queue.length>=S.m.queueCap&&!S.tipFull&&S.t>5){S.tipFull=true;tick('⚠️ Die Schlange ist voll – Kunden gehen verloren!')}
  if(S.t>=DAY){
    S.closing=true;S.closeT+=dt;
    const walking=S.custs.some(c=>c.state==='walk'&&!c.decided);
    if((!S.queue.length&&!walking&&!S.spawn.length)||S.closeT>16)finishDay();
  }
}
function processQueue(dt){
  const S=SIM,m=S.m;
  if(S.soldOut){while(S.queue.length)abandon(S.queue.shift(),'stock');SC.serving=false;return}
  S.queue.forEach((c,i)=>{const p=standSlot(i,m.servers);c.tx=p[0];c.tz=p[1]});
  for(let i=S.queue.length-1;i>=0;i--){const c=S.queue[i];if(c.serveT>0)continue;c.waited+=dt;if(c.waited>c.patMax){S.queue.splice(i,1);abandon(c,'wait')}}
  const active=S.queue.slice(0,m.servers);SC.serving=false;
  for(const c of active){
    if(S.queue.indexOf(c)<0)continue;
    const atSlot=Math.hypot(c.tx-c.x,c.tz-c.z)<.3;
    if(c.serveT>0){
      if(S.pitchPause>0)continue;
      c.serveT-=dt;SC.serving=true;
      if(c.serveT<=0)completeSale(c);
    }else if(atSlot&&S.pitchPause<=0){
      if(S.pitcherCups<=0){if(!makePitcher(false)){S.soldOut=true;tick('🚫 Ausverkauft!');break}continue}
      if(G.stock.cup<=0){S.soldOut=true;tick('🚫 Keine Becher mehr!');break}
      c.serveT=m.svc*rand(.85,1.15);
    }
  }
}
function syncMeshes(){
  if(!SIM)return;
  for(const c of SIM.custs){const m=c.mesh;m.position.set(c.x,0,c.z);{let d=(c.face-m.rotation.y)%6.2832;if(d>Math.PI)d-=6.2832;if(d<-Math.PI)d+=6.2832;m.rotation.y+=d*.2}animPerson(m,c.phase,c.moving?1:0);m.position.y=c.moving?Math.abs(Math.sin(c.phase))*.05:0}
}
function skipDay(){AU.mute=true;let n=0;while(phase==='day'&&n++<8000)stepSim(.05);AU.mute=false}

/* ---------- Tagesende ---------- */
function finishDay(){
  const S=SIM;if(S.done)return;S.done=true;phase='report';
  S.custs.forEach(c=>removeMesh(c.mesh));S.custs=[];SC.making=false;SC.serving=false;
  const L=G.locs[G.loc],m=S.m,ad=ADS[G.ad];
  const lostAll=S.lostWait+S.lostStock,total=S.sold+S.lostExp+S.lostFull+lostAll;
  const dPop=(L.sat-50)*.12+ad.pop+m.pop-(total?lostAll/total*3:0);
  L.pop=clamp(L.pop+dPop,5,100);L.sat=clamp(L.sat,0,100);
  const iceBefore=G.stock.ice;G.stock.ice=Math.floor(G.stock.ice*m.iceKeep);
  if(S.sold>=3){L.rep+=(S.tasteSum/S.sold-L.rep)*.35}
  const net=S.income-S.cost.total-G.spent;
  G.totalServed+=S.sold;G.totalIncome+=S.income;
  G.history.push({d:G.day,inc:S.income,net});if(G.history.length>60)G.history.shift();
  S.res={dPop,iceLost:iceBefore-G.stock.ice,net,total,avgTaste:S.sold?S.tasteSum/S.sold:0};
  while(G.ms<MILES.length&&G.cash>=MILES[G.ms]){toast(`🏆 Meilenstein: ${money(MILES[G.ms])} auf dem Konto!`);sfx('miles');G.ms++}
  if(G.debt>0&&S.income>0){const pay=Math.min(G.debt,S.income*.3);G.debt-=pay;G.cash-=pay;S.res.repay=pay;if(G.debt<.01){G.debt=0;toast('👵 Omas Kredit ist komplett zurückgezahlt!')}}
  sfx('end');auAmbient({on:false});auMusicMode('plan');
  saveGame();renderTop();show('hud',false);renderReport();
}
function nextDay(){
  if(G.mode==='challenge'&&G.day>=30){showFinal();return}
  G.day++;setupDay(false);
  phase='plan';document.body.classList.remove('day');show('report',false);show('planner',true);show('hud',false);
  clearSimMeshes();setWeatherFx(G.fc.key);setDayTime(.22);
  tab='buy';folded=false;$('#planner').classList.remove('folded');renderAll();sceneShift(250);saveGame();auAmbient({loc:G.loc,weather:G.fc.key,on:false});
}
function clearSimMeshes(){if(SIM)SIM.custs.forEach(c=>removeMesh(c.mesh));SIM=null}

/* ---------- Speichern ---------- */
function saveGame(){try{lastSave=JSON.stringify(G);if(ACC.user)accPush(G);else localStorage.setItem(SAVE_KEY,lastSave)}catch(e){}}
function loadSave(){if(ACC.user)return ACC.save?JSON.parse(JSON.stringify(ACC.save)):null;try{const s=localStorage.getItem(SAVE_KEY);return s?JSON.parse(s):null}catch(e){return null}}

/* ---------- UI-Helfer ---------- */
function show(id,v){$('#'+id).classList.toggle('hidden',!v)}
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;$('#toasts').appendChild(d);setTimeout(()=>d.remove(),4600)}
function tick(t){const d=document.createElement('div');d.className='tk';d.textContent=t;const tk=$('#ticker');tk.appendChild(d);while(tk.children.length>3)tk.firstChild.remove();setTimeout(()=>d.remove(),4000)}
function miniBar(v,cls){return `<span style="width:64px;display:inline-block">${bar(v,cls)}</span>`}

function renderTop(){
  if(!G)return;const L=G.locs[G.loc],lc=LOCS[G.loc];
  const wk=phase==='day'||phase==='report'?G.W:G.fc,w=WEATHER[wk.key];
  const dayTxt=G.mode==='challenge'?`Tag ${G.day}/30`:`Tag ${G.day}`;
  const topH=`<div class="chip"><span class="dsk">🍋 ${esc(G.name)}</span> <small>${dayTxt}</small></div>${ACC.user?`<div class="chip dsk" title="Angemeldet, Fortschritt wird im Konto gespeichert">☁️ ${esc(ACC.user)}</div>`:''}
   <div class="chip cash">💰 ${money(G.cash)}</div>
   <div class="chip" title="${lc.n}">${lc.ic}<span class="dsk"> ${lc.n}</span></div>
   <div class="chip">${w.i} ${wk.temp}°<span class="dsk">C <small>${phase==='day'||phase==='report'?w.n:'Prognose'}</small></span></div>
   <div class="chip bars" title="Zufriedenheit und Beliebtheit am Standort"><span>😊 ${miniBar(L.sat)}</span><span>⭐ ${miniBar(L.pop,'y')}</span></div>
   <div class="chip snd" data-snd="sfx" title="Effekte an/aus">${AU.sfxOn?'🔊':'🔇'}</div><div class="chip snd" data-snd="mus" title="Musik an/aus">${AU.musOn?'🎵':'🔕'}</div><div class="chip snd" data-snd="set" title="Einstellungen">⚙️<span class="dsk"> Einstellungen</span></div>`;
  if(topH!==renderTop.h||!$('#top').firstChild){renderTop.h=topH;$('#top').innerHTML=topH}
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function renderAll(){renderTop();renderPlanHead();renderTabs();renderBody();renderFoot()}
function renderPlanHead(){
  const w=WEATHER[G.fc.key],nw=news(),co=dayCosts();
  $('#planHead').innerHTML=`<div class="fc"><b style="font-size:1.05rem">${G.mode==='challenge'?`Tag ${G.day} von 30`:`Tag ${G.day}`}</b><span class="chip" style="box-shadow:none;background:#f4f6fb">${w.i} ${w.n}, ca. ${G.fc.temp} °C</span><small class="dsk" style="color:var(--mute)">Prognose · ca. 80 % sicher</small></div>
   ${nw?`<div class="news">📰 <b class="dsk">Zeitung:</b> ${esc(nw.t)}</div>`:`<div class="news dsk" style="background:#f4f6fb">📰 Heute nichts Besonderes in den Nachrichten.</div>`}`;
}
let folded=false;
function setFold(v){folded=v;$('#planner').classList.toggle('folded',v);renderPlanHead();sceneShift(v?60:250)}
const TABS=[['buy','🛒 Einkauf'],['recipe','🍋 Rezept & Preis'],['loc','📍 Standort'],['upg','🔧 Upgrades'],['staff','👥 Personal'],['ads','📣 Werbung']];
function renderTabs(){$('#tabs').innerHTML=TABS.map(([k,n])=>`<button type="button" class="${tab===k?'on':''}" data-tab="${k}">${n}</button>`).join('')}
function renderFoot(){
  const co=dayCosts(),ok=true,short=G.cash<co.total-1e-9,fc=forecast();
  const warn=!G.stock.cup?'⚠️ Du hast keine Becher! ':(!G.stock.lemon&&G.recipe.lemon>0?'⚠️ Keine Zitronen im Lager! ':'');
  $('#planFoot').innerHTML=`<div class="sum">${warn?`<b class="bad">${warn}</b>`:''}<span class="dsk">Tageskosten: Miete ${money(co.rent)} · Personal ${money(co.wages)} · Werbung ${money(co.ad)} = </span><span class="mob">Kosten </span><b>${money(co.total)}</b> · <span class="dsk">Erwartet </span>ca. ${Math.round(expTraffic())} Passanten<br>📈 Prognose: <b>~${fc.sold} Becher</b> · Einnahmen ca. <b>${money(fc.rev)}</b>${fc.limitBy==='stock'?' <b class="bad">(Vorrat reicht nicht)</b>':fc.limitBy==='cap'?' <span class="bad">(Stand zu langsam)</span>':''}${short?' · <b class="bad">Kasse reicht nicht, der Rest geht ins Minus</b>':''}${G.debt>0?` · 👵 Schulden ${money(G.debt)}`:''}</div>
   <button class="primary" type="button" data-a="start" style="width:100%;padding:11px" ${ok?'':'disabled'}>▶ Tag starten</button>`;
}
function renderBody(){
  const b=$('#planBody');
  if(tab==='buy')b.innerHTML=bodyBuy();else if(tab==='recipe'){b.innerHTML=bodyRecipe();updateRecipeInfo()}
  else if(tab==='loc')b.innerHTML=bodyLoc();else if(tab==='upg')b.innerHTML=bodyUpg();
  else if(tab==='staff')b.innerHTML=bodyStaff();else b.innerHTML=bodyAds();
}
function bodyBuy(){
  const m=mods(),r=G.recipe;
  const rows=Object.keys(SUP).map(k=>{
    const s=SUP[k],up=unitPrice(k),base=s.price*(k==='cup'?m.cupCost:k==='lemon'?m.lemonCost:1),tr=up/base,arrow=tr>1.03?'<span class="bad">▲</span>':tr<.97?'<span class="good">▼</span>':'';
    return `<div class="item"><div class="row sp"><h4>${s.ic} ${s.n}</h4><small>${money(up)} / Stk. ${arrow}</small></div>
      <div class="kv" style="grid-template-columns:1fr 70px"><div>${bar(G.stock[k]/m.storage*100,k==='ice'?'b':'y')}</div><span style="text-align:right">${G.stock[k]} / ${m.storage}</span></div>
      <div class="btns"><button class="sm" type="button" data-a="buy" data-k="${k}" data-n="${s.pack}">+${s.pack} · ${money(s.pack*up)}</button><button class="sm" type="button" data-a="buy" data-k="${k}" data-n="${s.pack*5}" data-d=".08">+${s.pack*5} <small class="good">−8 %</small></button><button class="sm" type="button" data-a="buy" data-k="${k}" data-n="9999" data-d=".12">Max. <small class="good">−12 %</small></button>${(G.bought&&G.bought[k]&&G.bought[k].n>0)?`<button class="sm" type="button" data-a="unbuy" data-k="${k}" data-n="${s.pack}" title="Heute gekaufte Ware zurückgeben">−${Math.min(s.pack,G.bought[k].n)}</button><button class="sm" type="button" data-a="unbuy" data-k="${k}" data-n="9999">↩ alles (${G.bought[k].n})</button>`:''}</div></div>`}).join('');
  const co=dayCosts(),low=G.cash<Math.max(15,co.total);
  return `<div class="btns" style="margin:0 0 10px"><button class="primary" type="button" data-a="auto">⚡ Auto-Einkauf für den Tag</button>${low?'<button type="button" data-a="loan">👵 Oma fragen (+$50)</button>':''}</div>${G.debt>0?`<p class="note">👵 Du schuldest Oma noch <b>${money(G.debt)}</b>. Es gehen automatisch 30 % der Tageseinnahmen an sie.</p>`:''}
   <p class="note">${m.iceKeep>=1?'Dein Eis bleibt über Nacht erhalten.':m.iceKeep?'Über Nacht bleiben 60 % des Eises erhalten.':'Eis schmilzt über Nacht – eine Kühlung hilft.'}${m.iceFree?` Deine Eismaschine macht morgens ${m.iceFree} Eiswürfel.`:''} Ein Krug ergibt ${m.pitcher} Becher.</p>${rows}`;
}
function bodyRecipe(){
  const r=G.recipe;
  return `<div class="item"><h4>🍹 Rezept</h4><p class="d">Zitronen & Zucker gelten pro Krug (${mods().pitcher} Becher), Eis pro Becher.</p>
    <div class="sl"><span>🍋 Zitronen</span><input type="range" min="0" max="12" step="1" value="${r.lemon}" data-r="lemon"><b id="v_lemon"></b></div>
    <div class="sl"><span>🧂 Zucker</span><input type="range" min="0" max="10" step="1" value="${r.sugar}" data-r="sugar"><b id="v_sugar"></b></div>
    <div class="sl"><span>🧊 Eis</span><input type="range" min="0" max="6" step="1" value="${r.ice}" data-r="ice"><b id="v_ice"></b></div>
    <div class="btns"><button class="sm" type="button" data-a="rec">✨ Empfehlung für Prognose</button></div></div>
   <div class="item"><h4>💵 Preis pro Becher</h4>
    <div class="sl"><span>Preis</span><input type="range" min="0.25" max="6" step="0.05" value="${G.price}" data-r="price"><b id="v_price" style="width:60px"></b></div></div>
   <div class="item"><h4>📊 Vorschau</h4>
    <div class="kv" style="grid-template-columns:110px 1fr 52px"><span>Geschmack</span><div id="b_taste"></div><b id="t_taste"></b></div>
    <div class="kv" style="grid-template-columns:110px 1fr 52px"><span>Kosten/Becher</span><span></span><b id="t_cost"></b></div>
    <div class="kv" style="grid-template-columns:110px 1fr 52px"><span>Gewinn/Becher</span><span></span><b id="t_margin"></b></div>
    <div class="kv" style="grid-template-columns:110px 1fr 52px"><span>Vorrat reicht</span><span></span><b id="t_stock"></b></div>
    <div class="kv" style="grid-template-columns:110px 1fr 52px"><span>Kaufen würden</span><div id="b_share"></div><b id="t_share"></b></div>
    <p class="note" id="t_hint"></p><p class="note" id="t_price"></p></div>`;
}
function updateRecipeInfo(){
  const r=G.recipe,m=mods(),T=G.fc.temp,tst=taste(avgCust,T,r,r.ice,m),cost=cupCost();
  const set=(i,t)=>{const e=$('#'+i);if(e)e.textContent=t};
  set('v_lemon',r.lemon);set('v_sugar',r.sugar);set('v_ice',r.ice);set('v_price',money(G.price));
  const bt=$('#b_taste');if(bt)bt.innerHTML=bar(tst*100,tst>.7?'':tst>.45?'y':'r');
  set('t_taste',Math.round(tst*100)+'%');set('t_cost',money(cost));
  const mg=G.price-cost,e=$('#t_margin');if(e){e.textContent=money(mg);e.className=mg>=0?'good':'bad'}
  const pit=r.lemon?Math.floor(G.stock.lemon/r.lemon):99,ps=r.sugar?Math.floor(G.stock.sugar/r.sugar):99,pc=Math.min(pit,ps)*m.pitcher;
  const cups=Math.min(G.stock.cup,pc,r.ice?Math.floor(G.stock.ice/r.ice):9999);
  set('t_stock',(cups>=9999?'∞':cups)+' Bch.');
  const sh=willShare(G.price,T),bs=$('#b_share');if(bs)bs.innerHTML=bar(sh*100,sh>.6?'':sh>.35?'y':'r');set('t_share',Math.round(sh*100)+'%');
  let lo=.25,hi=6;for(let i=0;i<20;i++){const mid=(lo+hi)/2;if(willShare(mid,T)>.5)lo=mid;else hi=mid}
  set('t_price',`💲 Am Standort ${LOCS[G.loc].n} würde die Hälfte der Kunden bis ca. ${money(lo)} zahlen. Guter Geschmack spricht sich herum: Dein Ruf hier liegt bei ${Math.round(G.locs[G.loc].rep*100)} % und erhöht, was die Leute zahlen.`);
  const rec=recommended();set('t_hint',`Bei ca. ${T} °C schmeckt den meisten: ca. ${rec.lemon} Zitronen, ${rec.sugar} Zucker, ${rec.ice} Eis. Kinder mögen es süßer, Senioren säuerlicher und mit weniger Eis.`);
}
function bodyLoc(){
  return LOCS.map((l,i)=>{const s=G.locs[i],cur=i===G.loc,sensTxt=l.sens>1.3?'sehr wetterabhängig':l.sens>.9?'wetterabhängig':l.sens>.6?'etwas wetterabhängig':'kaum wetterabhängig';
    return `<div class="item ${cur?'cur':''}"><div class="row sp"><h4>${l.ic} ${l.n}</h4><small><b>Miete ${money(l.rent)}</b>/Tag</small></div><p class="d">${l.desc} (${sensTxt})</p>
     <div class="kv"><span>Passanten</span>${bar(l.traffic/262*100,'b')}<small>${l.traffic}</small></div>
     <div class="kv"><span>Kaufkraft</span>${bar((l.wealth-.7)/.8*100,'y')}<small>×${l.wealth}</small></div>
     <div class="kv"><span>Beliebtheit</span>${bar(s.pop,'y')}<small>${pct(s.pop)}%</small></div>
     <div class="kv"><span>Zufriedenheit</span>${bar(s.sat)}<small>${pct(s.sat)}%</small></div>
     <div class="btns"><button class="sm ${cur?'':'primary'}" type="button" data-a="loc" data-n="${i}" ${cur?'disabled':''}>${cur?'Hier bist du':'Hierhin umziehen'}</button></div></div>`}).join('');
}
function bodyUpg(){
  return `<p class="note">Jedes Upgrade hat mehrere Stufen. Der Stand wächst sichtbar mit.</p>`+TRACKS.map(t=>{const L=lvl(t.id),cur=t.lv[L],nx=t.lv[L+1];
    const pips=t.lv.map((_,i)=>`<i class="${i<=L?'on':''}"></i>`).join('');
    return `<div class="item ${nx?'':'on'}"><div class="row sp"><h4>${t.ic} ${t.n}</h4><span class="pips" title="Stufe ${L+1} von ${t.lv.length}">${pips}</span></div>
     <p class="d"><b>Jetzt: ${cur.n}</b> – ${cur.d}</p>
     ${nx?`<p class="d">➡️ <b>Stufe ${L+2}: ${nx.n}</b> – ${nx.d}</p><div class="btns"><button class="sm primary" type="button" data-a="upg" data-k="${t.id}" ${G.cash>=nx.cost?'':'disabled'}>Ausbauen · ${money(nx.cost)}</button></div>`:'<p class="d good">✔ Höchste Stufe erreicht</p>'}</div>`}).join('');
}
function bodyStaff(){
  return `<p class="note">Löhne werden jeden Tag beim Öffnen fällig.</p>`+STAFF.map(s=>{const has=G.staff[s.id];
    return `<div class="item ${has?'on':''}"><div class="row sp"><h4>${s.ic} ${s.n}</h4><small><b>${money(s.wage)}</b>/Tag</small></div><p class="d">${s.d}</p>
     <div class="btns"><button class="sm ${has?'':'primary'}" type="button" data-a="staff" data-k="${s.id}">${has?'Entlassen':'Einstellen'}</button></div></div>`}).join('');
}
function bodyAds(){
  return `<p class="note">Werbung gilt nur für den nächsten Tag. Sie bringt mehr Laufkundschaft und steigert die Beliebtheit.</p>`+ADS.map((a,i)=>{const cur=G.ad===i;
    return `<div class="item ${cur?'on':''}"><div class="row sp"><h4>${a.ic} ${a.n}</h4><small><b>${money(a.cost)}</b></small></div><p class="d">${a.tr>1?`+${Math.round((a.tr-1)*100)} % Passanten, Beliebtheit +${a.pop}`:'Kein Effekt.'}</p>
     <div class="btns"><button class="sm ${cur?'':'primary'}" type="button" data-a="ad" data-n="${i}" ${cur?'disabled':''}>${cur?'Gewählt':'Wählen'}</button></div></div>`}).join('');
}
function rebuildStand(){migrate();buildStand({name:G.name,price:money(G.price),lv:G.lv,staff:G.staff})}

/* ---------- Aktionen ---------- */
function onPlanClick(e){
  const t=e.target.closest('[data-a],[data-tab]');if(!t||t.disabled)return;
  if(t.dataset.tab){tab=t.dataset.tab;if(folded)setFold(false);renderTabs();renderBody();t.scrollIntoView({block:'nearest',inline:'center'});return}
  if(t.dataset.a==='fold'){setFold(!folded);return}
  const a=t.dataset.a,k=t.dataset.k,n=+t.dataset.n;
  if(a==='start'){startDay();return}
  if(a==='buy'){const d=+t.dataset.d||0;if(d===.12&&n===9999){const sp=mods().storage-G.stock[k];if(sp<SUP[k].pack*3){buy(k,n,0)}else buy(k,n,d)}else buy(k,n,d);renderTop();renderBody();renderFoot()}
  else if(a==='unbuy'){unbuy(k,n);renderTop();renderBody();renderFoot()}
  else if(a==='loan'){takeLoan();renderTop();renderBody();renderFoot()}
  else if(a==='auto'){autoBuy();renderTop();renderBody();renderFoot()}
  else if(a==='rec'){Object.assign(G.recipe,recommended());renderBody()}
  else if(a==='loc'){G.loc=n;G.locs[n].visited=true;buildWorld(n);auAmbient({loc:n});renderAll();toast(`Umzug zu: ${LOCS[n].n}`)}
  else if(a==='upg'){const tr=TRACKS.find(x=>x.id===k),nx=tr.lv[lvl(k)+1];if(nx&&G.cash>=nx.cost){G.cash-=nx.cost;G.lv[k]++;rebuildStand();renderAll();toast(`${tr.ic} ${nx.n} – ausgebaut!`);sfx('buy')}}
  else if(a==='staff'){G.staff[k]=!G.staff[k];if(!G.staff[k])delete G.staff[k];rebuildStand();renderAll()}
  else if(a==='ad'){G.ad=n;renderAll()}
  saveGame();
}
function onPlanInput(e){
  const t=e.target.closest('[data-r]');if(!t)return;
  const k=t.dataset.r,v=parseFloat(t.value);
  if(k==='price'){G.price=Math.round(v*100)/100;setSign(G.name,money(G.price))}else G.recipe[k]=v;
  updateRecipeInfo();
}

/* ---------- Tages-HUD ---------- */
let hudT=0,lastPitchTick=0;
function updateHud(){
  if(phase!=='day'||!SIM)return;const S=SIM,m=S.m;
  const hr=9+9*clamp(S.t/DAY,0,1),hh=Math.floor(hr),mm=Math.floor((hr-hh)*60);
  $('#clock').textContent=`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} Uhr`;
  $('#dayBar').style.width=pct(S.t/DAY*100)+'%';
  $('#sold').style.display=S.soldOut?'inline':'none';
  {const net=S.income-S.cost.total-G.spent,e=$('#net');e.innerHTML=`<small>${S.sold} verkauft · </small>${net>=0?'Gewinn':'Verlust'} <b>${net>=0?'+':'−'}${money(Math.abs(net))}</b>`;e.classList.toggle('neg',net<0)}
  $('#liveStats').innerHTML=`<span>🥤 Verkauft <b>${S.sold}</b></span><span>💰 <b>${money(S.income)}</b></span><span>🚶 Schlange <b>${S.queue.length}/${m.queueCap}</b></span><span title="zu teuer / Schlange voll / ausverkauft / zu lange gewartet">❌ <b>${S.lostExp+S.lostFull+S.lostStock+S.lostWait}</b><span class="dsk"> (<b>${S.lostExp}</b> teuer · <b>${S.lostFull}</b> voll · <b>${S.lostStock}</b> leer · <b>${S.lostWait}</b> Warten)</span><span class="mob"> verloren</span></span><span>🫗 Krug <b>${S.pitcherCups}</b></span>`;
  $('#liveStock').innerHTML=['lemon','sugar','ice','cup'].map(k=>`<div>${SUP[k].ic}<span class="dsk"> ${SUP[k].n}</span> ${G.stock[k]}${bar(G.stock[k]/m.storage*100,k==='ice'?'b':'y')}</div>`).join('');
  renderTop();
}
function setSpeedUI(){
  document.querySelectorAll('#hud [data-sp]').forEach(b=>b.style.outline=(+b.dataset.sp===speed&&!paused)?'2px solid var(--lemon-d)':'');
  $('#bPause').textContent=paused?'▶':'⏸';
}

/* ---------- Bericht ---------- */
function renderReport(){
  const S=SIM,R=S.res,L=G.locs[G.loc],lc=LOCS[G.loc],w=WEATHER[G.W.key];
  const tips=[];
  if(S.lostExp>S.sold*.35&&S.lostExp>5)tips.push(`💲 ${S.lostExp} Kunden fanden dich zu teuer – senke den Preis oder wähle einen Standort mit mehr Kaufkraft.`);
  if(S.lostStock>3)tips.push('🚫 Du warst zeitweise ausverkauft. Kaufe mehr ein (Auto-Einkauf hilft) oder prüfe das Lager.');
  if(S.lostWait+S.lostFull>S.sold*.25&&S.lostWait+S.lostFull>4)tips.push('⌛ Viele Kunden gingen wegen langer Schlangen. Stand, Kasse, Presse oder ein Kassierer machen dich schneller.');
  if(S.sold>=5&&R.avgTaste<.6)tips.push(`🍋 Der Geschmack war nur bei ${Math.round(R.avgTaste*100)} %. Heute: ${G.W.temp} °C – ideal wären ca. ${Math.round(idealIce(G.W.temp))} Eiswürfel pro Becher.`);
  if(R.iceLost>0)tips.push(`🧊 ${R.iceLost} Eiswürfel sind über Nacht geschmolzen. Eine bessere Kühlung verhindert das.`);
  if(S.sold>=10&&S.lostExp<S.sold*.05&&G.price<LOCS[G.loc].wealth*2)tips.push('💡 Fast niemand findet dich zu teuer – du könntest den Preis testweise anheben.');
  if(!tips.length)tips.push('👍 Läuft rund! Probiere neue Standorte oder Upgrades aus.');
  const fbE=Object.entries(S.fb).sort((a,b)=>b[1]-a[1]);
  const fbHtml=fbE.length?`<div class="tip">🗣️ <b>Kundenstimmen:</b> ${fbE.slice(0,3).map(([k,n])=>`${FB[k][0]} ${n}× „${FB[k][1]}“`).join(' · ')}<br><small>Tipp: ${FB[fbE[0][0]][2]}.</small></div>`:(S.sold>=5?'<div class="tip">🗣️ <b>Kundenstimmen:</b> Allen hat es geschmeckt! 😋</div>':'');
  let priceHtml='';if(S.lims.length>=8){const ls=S.lims.slice().sort((a,b)=>a-b);let best=G.price,bv=0;for(let p=.25;p<=6;p+=.05){const n=ls.filter(l=>l>=p).length;const v=Math.min(n,S.sold+S.lostFull+S.lostWait+S.lostStock+ (p<G.price?S.lostExp:0))*p;if(v>bv){bv=v;best=p}}
    const med=ls[Math.floor(ls.length/2)];priceHtml=`<div class="tip">💲 <b>Preis-Check:</b> Die Hälfte deiner Besucher hätte bis ${money(med)} gezahlt. Heute wäre ein Preis um ${money(Math.round(best*20)/20)} am lohnendsten gewesen (du: ${money(G.price)}).</div>`}
  const repHtml=S.sold>=3?`<div class="kv" style="grid-template-columns:120px 1fr 90px"><span>Ruf (Geschmack)</span><div>${bar(L.rep*100,'y')}</div><small>${Math.round(S.rep0*100)} → ${Math.round(L.rep*100)} %</small></div>`:'';
  $('#report').innerHTML=`<div class="card"><h2 style="margin:0 0 2px">Tagesbericht – Tag ${G.day}</h2>
   <p style="margin:0">${lc.ic} ${lc.n} · ${w.i} ${w.n}, ${G.W.temp} °C</p>
   <table class="tbl"><tr><td>🥤 Verkaufte Becher</td><td>${S.sold} von ${R.total} Besuchern</td></tr>
   <tr><td>Einnahmen</td><td>${money(S.income)}</td></tr><tr><td>Miete</td><td>−${money(S.cost.rent)}</td></tr><tr><td>Personal</td><td>−${money(S.cost.wages)}</td></tr><tr><td>Werbung</td><td>−${money(S.cost.ad)}</td></tr><tr><td>Einkäufe (heute)</td><td>−${money(G.spent)}</td></tr>${S.res&&S.res.repay?`<tr><td>👵 an Oma zurück</td><td>−${money(S.res.repay)}</td></tr>`:''}
   <tr class="tot"><td>Kassenänderung</td><td class="${R.net>=0?'good':'bad'}">${R.net>=0?'+':''}${money(R.net)}</td></tr></table>
   <div class="kv" style="grid-template-columns:120px 1fr 90px"><span>Zufriedenheit</span><div id="rb1">${bar(S.sat0)}</div><small>${pct(S.sat0)} → ${pct(L.sat)} %</small></div>
   <div class="kv" style="grid-template-columns:120px 1fr 90px"><span>Beliebtheit</span><div id="rb2">${bar(S.pop0,'y')}</div><small>${pct(S.pop0)} → ${pct(L.pop)} %</small></div>
   <div class="kv" style="grid-template-columns:120px 1fr 90px"><span>Kundenstimmung</span><div>${bar(S.sold?S.happy/S.sold*100:0)}</div><small>😊${S.happy} 😐${S.meh} 😞${S.sad}</small></div>
   ${repHtml}
   <p class="note">Verloren: ${S.lostExp} zu teuer · ${S.lostFull} Schlange voll · ${S.lostStock} ausverkauft · ${S.lostWait} zu lange gewartet</p>
   ${fbHtml}${priceHtml}${tips.map(t=>`<div class="tip">${t}</div>`).join('')}
   <div class="row" style="margin-top:12px"><button class="primary" type="button" id="bNext">${G.mode==='challenge'&&G.day>=30?'🏁 Endergebnis':'Nächster Tag ▶'}</button></div></div>`;
  show('report',true);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const f1=$('#rb1 i'),f2=$('#rb2 i');if(f1)f1.style.width=pct(L.sat)+'%';if(f2)f2.style.width=pct(L.pop)+'%';
  }));
  $('#bNext').onclick=nextDay;
}
function showFinal(){
  const c=G.cash;const rank=c<300?'Pfützen-Verkäufer':c<1000?'Limo-Lehrling':c<3000?'Limo-Profi':c<8000?'Zitronen-Baron':'Limo-Imperator';
  $('#report').innerHTML=`<div class="card" style="text-align:center"><div class="logo">🏆</div><h1>Challenge geschafft!</h1><p>30 Tage sind vorbei.</p>
   <h2 style="margin:6px 0">${money(c)}</h2><p><b>Rang: ${rank}</b></p><p>${G.totalServed} Becher verkauft · ${money(G.totalIncome)} Umsatz</p>
   <div class="row" style="justify-content:center;margin-top:12px"><button class="primary" type="button" id="bAgain">Neues Spiel</button></div></div>`;
  show('report',true);if(ACC.user)accDelete();else try{localStorage.removeItem(SAVE_KEY)}catch(e){}
  $('#bAgain').onclick=()=>{show('report',false);toMenu()};
}

/* ---------- Menü & Start ---------- */
function toMenu(){
  phase='menu';document.body.classList.remove('day');show('planner',false);show('hud',false);show('top',false);show('menu',true);clearSimMeshes();sceneShift(0);
  renderAcc();$('#btnContinue').classList.toggle('hidden',!hasSave());
}
let pendingResume=null;
const hasSave=()=>ACC.user?!!ACC.save:!!(loadSave()||pendingResume);
function renderAcc(){
  $('#acc').classList.toggle('hidden',!ACC.ok);
  $('#accOut').classList.toggle('hidden',!!ACC.user);$('#accIn').classList.toggle('hidden',!ACC.user);
  $('#accUser').textContent=ACC.user||'';$('#accReg').classList.toggle('hidden',!ACC.reg);
}
function accMsg(t,err){const m=$('#accMsg');m.textContent=t;m.classList.toggle('err',!!err)}
async function accGo(kind){
  const n=$('#accName').value.trim(),p=$('#accPass').value;
  if(n.length<3){accMsg('Der Benutzername braucht mindestens 3 Zeichen.',1);return}
  if(p.length<6){accMsg('Das Passwort braucht mindestens 6 Zeichen.',1);return}
  accMsg('Moment …');$('#accLogin').disabled=$('#accReg').disabled=true;
  const r=await accAuth(kind,n,p);$('#accLogin').disabled=$('#accReg').disabled=false;
  if(!r.ok){accMsg(r.err,1);return}
  $('#accPass').value='';accMsg('');
  /* Neues Konto ohne Cloud-Spielstand: vorhandenen Browser-Spielstand übernehmen */
  if(!ACC.save){try{const s=localStorage.getItem(SAVE_KEY);if(s){accPush(JSON.parse(s));toast('Dein Browser-Spielstand wurde ins Konto übernommen.')}}catch(e){}}
  renderAcc();$('#btnContinue').classList.toggle('hidden',!hasSave());
}
function beginPlan(){
  show('menu',false);show('top',true);show('planner',true);phase='plan';tab='buy';folded=false;$('#planner').classList.remove('folded');
  buildWorld(G.loc);rebuildStand();setSign(G.name,money(G.price));setWeatherFx(G.fc.key);setDayTime(.22);
  renderAll();sceneShift(250);saveGame();auAmbient({loc:G.loc,weather:G.fc.key,on:false});auMusicMode('plan');
  if(G.day===1&&!G.stock.cup)toast('Tipp: Kaufe Zutaten ein, stelle Rezept & Preis ein und starte den Tag.');
}
function bindUI(){
  $('#mCareer').onclick=()=>{gameMode='career';$('#mCareer').classList.add('on');$('#mChallenge').classList.remove('on')};
  $('#mChallenge').onclick=()=>{gameMode='challenge';$('#mChallenge').classList.add('on');$('#mCareer').classList.remove('on')};
  $('#btnStart').onclick=()=>{newGame(($('#bizName').value||'Omas Limo').trim().slice(0,22),gameMode);beginPlan()};
  $('#btnContinue').onclick=()=>{const s=ACC.user?loadSave():(pendingResume||loadSave());if(!s)return;G=s;beginPlan()};
  $('#accLogin').onclick=()=>accGo('login');$('#accReg').onclick=()=>accGo('register');
  $('#accPass').addEventListener('keydown',e=>{if(e.key==='Enter')accGo('login')});
  $('#accLogout').onclick=async()=>{await accLogout();accMsg('Du bist abgemeldet.');renderAcc();$('#btnContinue').classList.toggle('hidden',!hasSave())};
  $('#planner').addEventListener('click',onPlanClick);
  $('#top').addEventListener('click',e=>{const c=e.target.closest('[data-snd]');if(!c)return;if(c.dataset.snd==='set'){openSet();return}if(c.dataset.snd==='sfx')auSetSfx(!AU.sfxOn);else auSetMusic(!AU.musOn);renderTop()});
  document.querySelectorAll('.gfxsel').forEach(x=>x.addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b)pickGfx(b.dataset.g)}));
  $('#bSet').onclick=openSet;$('#setClose').onclick=closeSet;$('#settings').addEventListener('click',e=>{if(e.target.id==='settings')closeSet()});
  $('#setSfx').onclick=()=>{auSetSfx(!AU.sfxOn);markSet()};$('#setMus').onclick=()=>{auSetMusic(!AU.musOn);markSet()};
  $('#setMenu').onclick=()=>{closeSet();saveGame();toMenu()};markGfx();
  GFX.onAuto=q=>{toast(`✨ Grafik automatisch auf „${GFX_N[q]}“ gestellt, damit es flüssig läuft.`);if(G)renderTop()};
  addEventListener('pointerdown',auStart,{passive:true});
  document.addEventListener('click',e=>{if(e.target.closest('button'))sfx('click')});
  SC.onThunder=()=>sfx('thunder');
  $('#planner').addEventListener('input',onPlanInput);
  $('#bPause').onclick=()=>{paused=!paused;setSpeedUI()};
  $('#bSkip').onclick=skipDay;
  document.querySelectorAll('#hud [data-sp]').forEach(b=>b.onclick=()=>{speed=+b.dataset.sp;paused=false;setSpeedUI()});
  addEventListener('keydown',e=>{
    if(phase!=='day'||/INPUT|TEXTAREA/.test(e.target.tagName))return;
    if(e.code==='Space'){e.preventDefault();paused=!paused;setSpeedUI()}
    else if(/^[1-4]$/.test(e.key)){speed=[1,2,3,4][+e.key-1];paused=false;setSpeedUI()}
  });
}

/* ---------- Hauptschleife ---------- */
let lastT=0;
let setPaused=false;
function markSet(){$('#setSfx').textContent=(AU.sfxOn?'🔊 An':'🔇 Aus');$('#setMus').textContent=(AU.musOn?'🎵 An':'🔕 Aus');$('#setSfx').classList.toggle('on',AU.sfxOn);$('#setMus').classList.toggle('on',AU.musOn);$('#setNow').textContent='Gerade aktiv: '+GFX_N[GFX.q];$('#setMenu').classList.toggle('hidden',phase!=='plan');if(G)renderTop()}
function openSet(){if(phase==='day'&&!paused){paused=true;setPaused=true;setSpeedUI()}markGfx();markSet();show('settings',true)}
function closeSet(){show('settings',false);if(setPaused){setPaused=false;paused=false;setSpeedUI()}}
function markGfx(){document.querySelectorAll('.gfxsel button').forEach(b=>b.classList.toggle('on',b.dataset.g===GFX.mode))}
function pickGfx(q){toast(`✨ Grafik: ${q==='auto'?'Automatisch':GFX_N[q]} …`);markGfx();setTimeout(()=>{setGfx(q);markGfx();markSet()},60)}
function loop(now){
  requestAnimationFrame(loop);
  const rdt=Math.min(.1,(now-lastT)/1000||0);lastT=now;
  if(phase==='day'&&!paused&&SIM){let rem=rdt*speed;while(rem>1e-6&&phase==='day'){const dt=Math.min(.05,rem);stepSim(dt);rem-=dt}if(SIM&&phase==='day')setDayTime(clamp(SIM.t/DAY,0,1))}
  syncMeshes();
  hudT+=rdt;if(hudT>.12){hudT=0;updateHud()}
  sceneFrame(rdt);gfxAuto(rdt);
}

/* ---------- Start ---------- */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function boot(data){
  const setP=(p,t)=>{$('#loadBar').style.width=p+'%';$('#loadTxt').textContent=t};
  setP(8,'Starte 3D-Engine …');await wait(40);
  if(typeof THREE==='undefined'){$('#loadTxt').textContent='3D-Bibliothek konnte nicht geladen werden. Bitte Seite neu laden.';return}
  initScene($('#c'));setP(35,'Baue die Nachbarschaft …');await wait(40);
  G=newGameStub();buildWorld(0);setP(65,'Zimmere den Limonadenstand …');await wait(40);
  rebuildStand();setP(90,'Mische Zitronen …');await wait(40);
  G=null;bindUI();
  if(data&&data.s){try{pendingResume=JSON.parse(data.s)}catch(e){}}
  setP(96,'Prüfe Konto …');await accInit();
  setP(100,'Fertig!');await wait(250);
  show('loader',false);toMenu();
  requestAnimationFrame(loop);
}
function newGameStub(){return {name:'Omas Limo',price:1.5,upg:{},lv:{counter:2,comfort:2,sign:2,pitch:1,cool:1},locs:LOCS.map(()=>({pop:30,sat:55,rep:.5})),debt:0,staff:{},loc:0,W:{key:'sunny',temp:25},mk:{lemon:1,sugar:1,ice:1,cup:1}}}
try{window.claude&&window.claude.hot&&window.claude.hot.snapshot&&window.claude.hot.snapshot(()=>({s:lastSave||(G?JSON.stringify(G):'')}))}catch(e){}
if(window.claude&&window.claude.hot&&window.claude.hot.ready)window.claude.hot.ready(d=>boot(d));else boot((window.claude&&window.claude.hot&&window.claude.hot.data)||{});
