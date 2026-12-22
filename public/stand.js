/* =====================================================================
   Limo-Imperium 3D – der Stand in 5 Ausbaustufen + sichtbare Upgrades
   ===================================================================== */
let signStyle=2;
function checkerMat(c1,c2,n){
  const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d');const s=64/n;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){x.fillStyle=(i+j)%2?c1:c2;x.fillRect(i*s,j*s,s,s)}
  const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.magFilter=THREE.NearestFilter;return new THREE.MeshStandardMaterial({map:t,roughness:.9});
}
function drawSign(){
  if(!signCtx)return;const c=signCtx,w=512,h=160,st=signStyle;
  c.clearRect(0,0,w,h);
  if(st===0){ // Pappe, mit Filzstift
    c.fillStyle='#c9a46a';c.fillRect(0,0,w,h);for(let i=0;i<40;i++){c.fillStyle='rgba(120,80,30,'+Math.random()*.15+')';c.fillRect(0,Math.random()*h,w,2)}
    c.fillStyle='#2b2118';c.textAlign='center';c.textBaseline='middle';
    let fs=52;c.font=`bold ${fs}px "Comic Sans MS","Segoe Print",cursive`;while(c.measureText(signData.name).width>w-60&&fs>22){fs-=3;c.font=`bold ${fs}px "Comic Sans MS","Segoe Print",cursive`}
    c.save();c.translate(w/2,58);c.rotate(-.03);c.fillText(signData.name,0,0);c.restore();
    c.font='bold 42px "Comic Sans MS",cursive';c.fillStyle='#b02a1a';c.fillText('LIMO '+signData.price+' !',w/2,118);
  }else if(st===1){ // bemaltes Holzbrett
    c.fillStyle='#f6efe0';c.fillRect(0,0,w,h);for(let i=0;i<6;i++){c.fillStyle='rgba(160,120,70,.12)';c.fillRect(0,i*27,w,2)}
    c.strokeStyle='#3b82f6';c.lineWidth=8;c.strokeRect(10,10,w-20,h-20);
    c.fillStyle='#2b2d42';c.textAlign='center';c.textBaseline='middle';let fs=50;c.font=`bold ${fs}px "Segoe UI",sans-serif`;while(c.measureText(signData.name).width>w-70&&fs>22){fs-=3;c.font=`bold ${fs}px "Segoe UI",sans-serif`}
    c.fillText(signData.name,w/2,58);c.font='bold 40px "Segoe UI",sans-serif';c.fillStyle='#e5484d';c.fillText('🍋 Limonade · '+signData.price,w/2,114);
  }else{
    const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,st>=4?'#fff6c8':'#ffe26a');gr.addColorStop(1,st>=4?'#ffe07a':'#ffc928');c.fillStyle=gr;c.fillRect(0,0,w,h);
    c.strokeStyle=st>=3?'#2f7d5b':'#8b5a2b';c.lineWidth=12;c.strokeRect(6,6,w-12,h-12);if(st>=3){c.strokeStyle='#fff';c.lineWidth=3;c.strokeRect(18,18,w-36,h-36)}
    c.fillStyle='#2b2d42';c.textAlign='center';c.textBaseline='middle';let fs=54;c.font=`bold ${fs}px "Segoe UI",sans-serif`;while(c.measureText(signData.name).width>w-80&&fs>24){fs-=3;c.font=`bold ${fs}px "Segoe UI",sans-serif`}
    c.fillText(signData.name,w/2,56);c.font='bold 44px "Segoe UI",sans-serif';c.fillStyle='#c0392b';c.fillText('🍋 Limo  '+signData.price,w/2,116);
  }
  signTex.needsUpdate=true;
}
function setSign(name,price){signData={name:name||'Limo',price:price||''};drawSign()}
function signPlane(g,w,x,y,z,ry,glow){
  const cv=document.createElement('canvas');cv.width=512;cv.height=160;signCtx=cv.getContext('2d');signTex=new THREE.CanvasTexture(cv);signTex.encoding=THREE.sRGBEncoding;signTex.anisotropy=4;drawSign();
  const m=new THREE.MeshStandardMaterial({map:signTex,roughness:.7,emissive:C(0xffffff),emissiveMap:signTex,emissiveIntensity:glow||.08});
  if(glow)LIGHT_MATS_STAND.push(m);
  const p=new THREE.Mesh(new THREE.PlaneGeometry(w,w*160/512),m);p.position.set(x,y,z);p.rotation.y=ry||0;g.add(p);return p;
}
let LIGHT_MATS_STAND=[];
function crateBox(g,x,y,z,w,h,d){box(g,0xb8874f,w,h,d,x,y,z,false,.05);for(let i=0;i<3;i++)box(g,0x94683a,w+.02,.07,d+.02,x,y+.12+i*(h-.2)/2,z,true,.02)}
function scallops(g,W,y,z,cols){const n=Math.round(W/.5);for(let i=0;i<n;i++){const s=add(g,G_CONE,cols[i%cols.length],W/n*.95,.32,.06,-W/2+(i+.5)*W/n,y,z,true);s.rotation.x=Math.PI}}
function stripes(g,W,D,y,z,c1,tilt){const n=Math.round(W/.55);for(let i=0;i<n;i++){const s=box(g,i%2?0xffffff:c1,W/n+.01,.1,D,-W/2+(i+.5)*W/n,y,z,false,.03);s.rotation.x=tilt||.18}}

function buildStand(S){
  clearGroup(standG);standAnims=[];LIGHT_MATS_STAND=[];const g=standG,L=S.lv||{},F=S.staff;
  const cl=L.counter||0;const W=[2.4,3.2,3.8,5.6,7.4][cl];const servers=[1,1,1,2,3][cl];
  const sgn=L.sign||0;signStyle=Math.max(cl,sgn>=2?3:0,sgn>=4?4:0);if(cl===0&&sgn<2)signStyle=0;if(cl===1&&sgn<2)signStyle=1;
  let top=1.05,sw=2;           // Höhe der Theke, Breite des Schilds
  if(cl===0){ // ---- Kistenstand
    crateBox(g,-.7,0,0,1,.85,.8);crateBox(g,.7,0,0,1,.85,.8);box(g,0xa77b47,2.6,.08,1,0,.86,0,false,.03);top=.94;
    for(let i=0;i<6;i++)dot(g,0xffd23f,.12,-.95+(i%3)*.15,.78,.15+Math.floor(i/3)*.15);
    const st=new THREE.Group();st.position.set(1.5,0,.55);st.rotation.y=-.25;st.rotation.z=.05;g.add(st);cylLo(st,0x7a5230,.04,2.2,0,0,0,false);signPlane(st,1.5,0,2.05,.05,0);
    box(g,0x6b8aa8,.55,.4,.55,-1.6,0,.6,false,.08);for(let i=0;i<5;i++)dot(g,0xffd23f,.11,-1.75+i*.08,.45,.6+(i%2)*.1);sw=0;
  }else if(cl===1){ // ---- Klapptisch
    const cm=checkerMat('#e5484d','#ffffff',8);cm.userData.cached=false;
    box(g,cm,3.3,.06,1.15,0,.96,0,false,.01);const fr=box(g,cm,3.3,.55,.03,0,.43,.58,true,.01);
    for(const s of[-1,1]){rod(g,0x777f8c,[s*1.4,0,-.4],[s*1.4,.95,.4],.03);rod(g,0x777f8c,[s*1.4,0,.4],[s*1.4,.95,-.4],.03)}
    top=1.0;for(const[a,b]of[[-1.7,-.7],[1.7,-.7],[-1.7,.75],[1.7,.75]])cylLo(g,0xdddddd,.04,2.6,a,0,b,false);
    const cloth=box(g,0xffd23f,3.7,.06,1.9,0,2.55,.03,false,.02);cloth.rotation.x=.08;scallops(g,3.7,2.42,1.02,[0xffd23f,0xffe58a]);
    bunting(g,[-1.7,2.5,.78],[1.7,2.5,.78],[0xe5484d,0x3b82f6,0x4caf50,0xffffff],.25);
    signPlane(g,2.2,0,1.95,.8,0);sw=0;
  }else if(cl===2){ // ---- Holzbude
    box(g,0x9a6a3a,W,1.1,1.1,0,0,0,false,.12);box(g,0xcf9b5c,W+.25,.14,1.35,0,1.1,0,false,.06);for(let i=0;i<5;i++)box(g,0x86592f,.05,1.05,.02,-W/2+.4+i*(W-.8)/4,.02,.56,true,.01);
    for(const sx of[-1,1])for(const z of[-.5,.5])cyl(g,0x7a5230,.09,3.4,sx*(W/2),0,z);
    stripes(g,W,2.6,3.4,.3,0xe5484d,.16);scallops(g,W,3.18,1.6,[0xe5484d,0xffffff]);
    top=1.24;sw=Math.min(W*.9,3.4);box(g,0x7a5230,sw+.25,1.2,.18,0,3.75,-.2,false,.1);signPlane(g,sw,0,4.33,-.1,0,sgn>=2?.35:.08);
    pot(g,-W/2-.4,1,rng(3),1);
  }else if(cl===3){ // ---- Markisen-Bude
    box(g,0xfff1c9,W,1.15,1.15,0,0,0,false,.14);box(g,0xe8f5ff,W+.3,.14,1.4,0,1.15,0,false,.06);
    for(let i=0;i<6;i++)box(g,0x9fd3b0,.08,1.12,.03,-W/2+.3+i*(W-.6)/5,.02,.58,true,.01);
    for(const x of[-W/2,0,W/2])for(const z of[-.55,.55])cyl(g,0xffffff,.1,3.3,x,0,z);
    box(g,0xfff1c9,W,3.2,.2,0,0,-1.3,false,.08);for(let i=0;i<2;i++){box(g,0xb98a5a,W-.8,.08,.35,0,1.6+i*.7,-1.1,true,.02);for(let k=0;k<9;k++)dot(g,k%2?0xffd23f:0x8bc34a,.11,-W/2+.7+k*(W-1.4)/8,1.75+i*.7,-1.05)}
    stripes(g,W+.3,2.7,3.32,.25,0x2f9e7e,.2);scallops(g,W+.3,3.08,1.6,[0x2f9e7e,0xffffff]);
    pyr(g,roofM(0x2f7d5b),W+.6,.9,3,0,3.5,-.4);
    fairy(g,[-W/2,3.05,1.62],[W/2,3.05,1.62],[0xffd28a,0xff8aa8,0x8ad8ff],.35);
    for(const s of[-1,1]){box(g,0x8a5a3a,1.2,.25,.35,s*(W/2-.7),.75,.72,true,.04);for(let i=0;i<5;i++)dot(g,FLOWERS[(i+(s>0?2:0))%FLOWERS.length],.1,s*(W/2-.7)-.45+i*.22,1.02,.78)}
    for(let i=0;i<7;i++)dot(g,0xffd23f,.12,-W/2+.6+i*(W-1.2)/6,2.85-Math.sin(i/6*Math.PI)*.25,1.45);
    top=1.29;sw=4;box(g,0xffffff,sw+.35,1.45,.2,0,4.2,-.3,false,.1);signPlane(g,sw,0,4.92,-.18,0,sgn>=2?.4:.12);
    for(const s of[-1,1])dot(g,bulb(0xffd28a),.12,s*(sw/2+.05),5.7,-.15);
  }else{ // ---- Limo-Kiosk
    const wall=0xffe9a8,trim=0xffffff;
    box(g,0xd8d2c4,W+.6,.3,3.8,0,0,-1,true,.08);
    box(g,wall,W,1.2,.25,0,.3,.55,false,.06);box(g,0xf0fff4,W+.25,.14,.55,0,1.5,.6,false,.05);top=1.64;
    box(g,wall,W,3.3,.25,0,.3,-2.7,false,.08);for(const s of[-1,1])box(g,wall,.25,3.3,3.4,s*W/2,.3,-1.05,false,.08);
    box(g,wall,W,.9,.25,0,3,.55,false,.06);for(const x of[-W/2,-W/6,W/6,W/2])box(g,trim,.28,2.7,.3,x,.3,.58,false,.05);
    for(const s of[-1,1])for(const k of[0,1]){const sh=box(g,0x5aaed6,.55,1.4,.06,s*(W/2+.35)+s*k*.6,1.6,.7,true,.03);sh.rotation.y=s*.3}
    const rf=pyr(g,roofM(0xd9734e),W+1.2,1.9,4.6,0,3.9,-1);
    box(g,0xf0e0d0,1,1.1,1,W/3,4.6,-1.6,false,.08);smoke(g,W/3,5.9,-1.6);
    const lemon=dyn(new THREE.Group());lemon.position.set(-W/4,6.1,-1);g.add(lemon);eLo(lemon,0xffd23f,1.6,1.15,1.15,0,0,0,false);dot(lemon,0xffd23f,.18,.85,0,0,false);dot(lemon,0xffd23f,.15,-.83,0,0,false);eLo(lemon,0x4caf50,.6,.1,.35,0,.6,.1,false).rotation.z=.4;
    standAnims.push((dt,t)=>{lemon.rotation.y=Math.sin(t*.6)*.3;lemon.position.y=6.1+Math.sin(t*1.2)*.08});
    stripes(g,W+.4,1.3,2.85,1.15,0xe5484d,.32);scallops(g,W+.4,2.62,1.8,[0xe5484d,0xffffff]);
    fairy(g,[-W/2-.2,2.6,1.85],[W/2+.2,2.6,1.85],[0xffd28a,0xff8aa8,0x8ad8ff,0xa8f08a],.3);
    for(let i=0;i<3;i++){box(g,0x8a5a3a,1.5,.25,.3,-W/3+i*W/3,.9,.78,true,.04);for(let k=0;k<6;k++)dot(g,FLOWERS[(k+i)%FLOWERS.length],.1,-W/3+i*W/3-.6+k*.24,1.15,.85)}
    for(let i=0;i<3;i++){box(g,0xb98a5a,W-1,.08,.35,0,1.9+i*.55,-2.45,true,.02);for(let k=0;k<12;k++)dot(g,[0xffd23f,0x8bc34a,0xff9ac2][i],.1,-W/2+.8+k*(W-1.6)/11,2.04+i*.55,-2.4)}
    for(const s of[-1,1]){box(g,0x2f3640,.12,.5,.12,s*(W/2+.2),2.1,.75,true,.02);dot(g,bulb(0xffd28a),.13,s*(W/2+.2),2.45,.85)}
    sw=4.4;box(g,0x2f7d5b,sw+.4,1.65,.2,0,3.8,1.25,false,.08);signPlane(g,sw,0,4.62,1.37,0,sgn>=2?.4:.15);
    box(g,0x2f3a33,1,1.3,.06,W/2-.9,1.85,-.75,true,.02);
  }
  // ---- Schild-Upgrades
  if(sgn>=1&&cl<=1){const p=new THREE.Group();p.position.set(-W/2-.9,0,1.2);g.add(p);cylLo(p,0x7a5230,.06,1.8,0,0,0,false);const ar=box(p,0xf6efe0,1.2,.35,.06,.35,1.45,0,true,.04);add(p,G_CONE,0xf6efe0,.4,.4,.06,1.05,1.62,0,true).rotation.z=-Math.PI/2}
  if(sgn>=3&&sw){const neon=glowLine(0xff4fd8);const hh=sw*160/512+.25,yy=cl===4?4.62:cl===3?4.92:4.33,zz=cl===4?1.42:cl===3?-.1:0;
    box(g,neon,sw+.3,.07,.07,0,yy+hh/2,zz,true,.02);box(g,neon,sw+.3,.07,.07,0,yy-hh/2,zz,true,.02);box(g,neon,.07,hh,.07,-(sw+.3)/2,yy-hh/2,zz,true,.02);box(g,neon,.07,hh,.07,(sw+.3)/2,yy-hh/2,zz,true,.02)}
  if(sgn>=4){const p=new THREE.Group();p.position.set(W/2+1.6,0,-1.8);g.add(p);cyl(p,0xdddddd,.12,6.5,0,0,0);const lm=new THREE.Group();lm.position.y=7.3;p.add(lm);eLo(lm,0xffd23f,2,1.45,1.45,0,0,0,false);dot(lm,0xffd23f,.22,1.05,0,0,false);dot(lm,0xffd23f,.18,-1.03,0,0,false);eLo(lm,0x4caf50,.8,.12,.45,0,.75,.1,false).rotation.z=.4;
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2;dot(lm,bulb(0xfff0b0),.09,Math.cos(a)*1.05,Math.sin(a)*.78,.73)}standAnims.push((dt,t)=>{lm.rotation.y=t*.7})}
  // ---- Krug & Presse (links auf der Theke)
  const pl=L.pitch||0,px=-W/2+(cl===0?.55:.75);
  if(pl<=1){const r=pl?.3:.22;const pit=cyl(g,0xffe066,r,pl?.7:.5,px,top,.1,true);pit.material=new THREE.MeshStandardMaterial({color:C(0xffe066),roughness:.15,transparent:true,opacity:.85,envMapIntensity:1.5});box(g,0xffe066,.08,.28,.08,px+r+.03,top+.25,.1,true,.03)}
  else if(pl===2){box(g,0x8a94a6,.5,.08,.4,px,top,.0,true,.02);rod(g,0x8a94a6,[px-.15,top,0],[px-.15,top+.7,0],.04);rod(g,0x333,[px-.15,top+.7,0],[px+.35,top+.55,0],.04);dot(g,0xffd23f,.12,px+.05,top+.25,0);const pit=cyl(g,0xffe066,.25,.55,px+.55,top,.15,true);pit.material=new THREE.MeshStandardMaterial({color:C(0xffe066),transparent:true,opacity:.85,roughness:.15})}
  else if(pl===3){box(g,0xcfd6df,.6,.75,.55,px+.1,top,-.05,false,.12);box(g,0x7ee0a0,.3,.12,.03,px+.1,top+.5,.23,true,.02);dot(g,bulb(0x7ee0a0),.04,px+.3,top+.62,.24);const pit=cyl(g,0xffe066,.24,.5,px+.65,top,.15,true);pit.material=new THREE.MeshStandardMaterial({color:C(0xffe066),transparent:true,opacity:.85,roughness:.15})}
  else{const tk=new THREE.Group();tk.position.set(px+.2,top,-.1);g.add(tk);for(const s of[-.3,.3]){const glass=cylLo(tk,0xffffff,.27,1.1,s,.1,0,true);glass.material=new THREE.MeshStandardMaterial({color:C(0xeaf8ff),transparent:true,opacity:.35,roughness:.05});const liq=cylLo(tk,0xffe066,.24,.8,s,.12,0,true);liq.material=new THREE.MeshStandardMaterial({color:C(0xffe066),transparent:true,opacity:.85,roughness:.1});dot(tk,0xffd23f,.07,s,.6,.2);cylLo(tk,0xcfd6df,.29,.12,s,0,0,true)}
    const pad=dyn(new THREE.Group());pad.position.set(-.3,.5,0);tk.add(pad);box(pad,0xffffff,.32,.04,.04,0,0,0,true,.01);standAnims.push((dt,t)=>pad.rotation.y=t*3)}
  // ---- Becher
  const cu=L.cups||0;for(let i=0;i<3;i++){const x=-W/2+(cl===0?1.05:1.6)+i*.3;cyl(g,[0xffffff,0xffd23f,0x2f9e7e][cu],.12,.3,x,top,.2,true);if(cu===1)cylLo(g,0xe5484d,.125,.06,x,top+.15,.2);if(cu===2){cylLo(g,0xffffff,.13,.05,x,top+.3,.2);rod(g,0xff7ab8,[x+.03,top+.32,.2],[x+.06,top+.55,.2],.015)}}
  // ---- Kasse (rechts auf der Theke)
  const rl=L.reg||0,rx=W/2-(cl===0?.45:.7);
  if(rl===0){cyl(g,0x9aa3ad,.13,.22,rx,top,.05,true);dot(g,0xffd23f,.05,rx,top+.24,.05)}
  else if(rl===1){box(g,0x3b6fb0,.5,.22,.35,rx,top,-.05,false,.04);box(g,0x2f5a90,.52,.05,.37,rx,top+.22,-.05,true,.02)}
  else{box(g,0x333b4a,.55,.4,.45,rx,top,-.1,false,.08);box(g,0x7ee0a0,.4,.2,.05,rx,top+.28,.12,true,.02);if(rl>=3){box(g,0x222831,.18,.28,.08,rx-.5,top,.15,true,.03);box(g,0x4fd1ff,.12,.08,.02,rx-.5,top+.2,.2,true,.01)}}
  if(cl>=2)for(let i=0;i<4;i++)sph(g,0xffe14d,.15,-.4+i*.27,top+.16,.32,true);
  // ---- Kühlung (rechts neben dem Stand)
  const kl=L.cool||0,kx=W/2+(cl===4?.95:.85);
  if(kl===1){box(g,0x3b82f6,1,.65,.6,kx,0,.2,false,.15);box(g,0xffffff,1.05,.12,.65,kx,.62,.2,true,.06)}
  else if(kl===2){box(g,0xf2f4f7,1.2,.9,.8,kx,0,-.1,false,.15);box(g,0xdfe3ea,1.25,.1,.85,kx,.9,-.1,true,.05);box(g,0x8a94a6,.4,.06,.04,kx,.75,.32,true,.01)}
  else if(kl>=3){const s=kl===4?1.25:1;box(g,0xcfd6df,1*s,1.5*s,.8*s,kx,0,-.3,false,.12);box(g,0x7ee0ff,.6*s,.45*s,.05,kx,.4*s,.12*s,true,.03);dot(g,bulb(0x4fd1ff),.05,kx+.3,1.3*s,.12*s);box(g,0xdfe7ef,.9*s,.4*s,.6*s,kx,0,.55,false,.08);for(let i=0;i<4;i++)box(g,0xe6f7ff,.15,.15,.15,kx-.25+i*.17,.4*s,.55,true,.03)}
  // ---- Lager (links neben dem Stand)
  const so=L.store||0,sx=-W/2-(cl===4?1.3:1.25);
  if(so===0){crateBox(g,sx,0,-.4,.9,.5,.7);for(let i=0;i<4;i++)dot(g,0xffd23f,.14,sx-.25+i*.17,.55,-.4)}
  else if(so===1){const sh=new THREE.Group();sh.position.set(sx,0,-.7);sh.rotation.y=Math.PI/2;g.add(sh);for(const y of[.6,1.3,2])box(sh,0xa87a4a,1.8,.08,.55,0,y,0,true,.03);for(const s of[-.9,.9])box(sh,0x7a5230,.08,2.2,.55,s,0,0,true,.03);for(let i=0;i<4;i++){box(sh,0xffd23f,.35,.35,.35,-.6+i*.4,.68,0,true,.06);box(sh,0xffffff,.35,.35,.35,-.6+i*.4,1.38,0,true,.06)}}
  else{const sh=new THREE.Group();sh.position.set(sx-.3,0,-1);g.add(sh);const sc=so===3?1.2:1;box(sh,0x9a6a3a,1.8*sc,1.9*sc,1.8*sc,0,0,0,false,.1);pyr(sh,0x5a8f5a,2.2*sc,.8,2.2*sc,0,1.9*sc,0);box(sh,0x6b4a2f,.8,1.4,.06,0,0,.92*sc,true,.03);if(so===3)for(let i=0;i<3;i++)crateBox(sh,-.6+i*.6,0,1.4*sc,.5,.45,.5)}
  // ---- Gemütlichkeit
  const co=L.comfort||0,ex=W/2+2.6;
  if(co>=1){const p=new THREE.Group();p.position.set(ex,0,2.2);g.add(p);cyl(p,0xeeeeee,.05,2.5,0,0,0);const c=cone(p,0x3b82f6,1.25,.6,0,2.2,0);c.scale.y=.7;for(let i=0;i<10;i++){const a=i/10*Math.PI*2;add(p,G_CONE,i%2?0xffffff:0x3b82f6,.32,.2,.05,Math.cos(a)*1.22,2.15,Math.sin(a)*1.22,true).rotation.set(Math.PI,0,0)}
    cyl(g,0xf5f0e6,.45,.06,ex,.72,2.2);cylLo(g,0x666b75,.05,.72,ex,0,2.2,false);for(const s of[-1,1]){box(g,0x9a6a3a,.4,.06,.4,ex+s*.75,.45,2.2,true,.03);cylLo(g,0x666b75,.03,.45,ex+s*.75,0,2.2)}}
  if(co>=2){bench(g,-W/2-2.2,3.2,.5,0x2f7d5b);pot(g,-W/2-3.3,2.1,rng(7),1);if(co<4)pot(g,ex+1.3,1.4,rng(8),.9)}
  if(co>=3){for(const[a,b]of[[-W/2-.6,2],[W/2+.6,2]]){cylLo(g,0x5a4a3a,.06,3,a,0,b,false)}fairy(g,[-W/2-.6,2.9,2],[-W/2-3,2.6,4.2],[0xffd28a,0xffb36b],.25);fairy(g,[W/2+.6,2.9,2],[ex+1.2,2.6,4.6],[0xffd28a,0xffb36b],.25);
    lemonTree(g,-W/2-.5,-1.9,rng(9))}
  if(co>=4){for(const s of[-1,1]){box(g,0x222831,.4,.6,.35,s*(W/2+.15),top+(cl>=3?1.3:1),-.3,true,.08);dot(g,0x666b75,.1,s*(W/2+.15),top+(cl>=3?1.6:1.3),-.1);dot(g,0x888e99,.14,s*(W/2+.15),top+(cl>=3?1.4:1.1),-.1)}
    const mist=[];const mm=new THREE.MeshStandardMaterial({color:C(0xeaf8ff),transparent:true,opacity:.35,depthWrite:false});for(let i=0;i<8;i++){const d=new THREE.Mesh(G_LO,mm);g.add(d);mist.push([d,i/8])}
    standAnims.push((dt,t)=>mist.forEach(([d,o])=>{const k=(t*.5+o)%1;d.position.set(-W/2+(o*W),2.5-k*1.6,1.4+k*.6);d.scale.setScalar(.3+k*.7);d.visible=(G&&G.W&&G.W.temp>=24)}))}
  // ---- Zutaten
  const ql=L.quality||0;if(ql>=1){const b=new THREE.Group();b.position.set(-W/2-.45,0,1.35);g.add(b);cyl(b,0xb98a5a,.35,.35,0,0,0);for(let i=0;i<6;i++)dot(b,0xffd23f,.12,(i%3-1)*.15,.4,(Math.floor(i/3)-.5)*.15);eLo(b,0x4caf50,.25,.05,.12,.1,.5,0).rotation.z=.4;if(ql>=2){cylLo(b,0x7a5230,.02,.8,.4,0,0);box(b,0x4caf50,.4,.25,.03,.4,.8,0,true,.02)}}
  // ---- Verkäufer
  const sxs=servers===1?[0]:servers===2?[-1.4,1.4]:[-2.4,0,2.4];const team=[];
  const looks=[{skin:0xf1c27d,hair:0x6b3f1d,long:true},{skin:0xc68642,hair:0x1d1d1d},{skin:0xf5d0a9,hair:0xd8a94a}];
  sxs.forEach((x,i)=>{const p=makePerson({body:cl>=3?0xfff3c4:0xffffff,...looks[i],apron:cl>=4?0x2f9e7e:cl>=1?0x4caf50:0xe5a93a,hat:'cap',capc:cl>=4?0x2f9e7e:0xffd23f,scale:1.05});p.position.set(x,0,cl===4?-.65:-.55);g.add(p);team.push(p)});SC.server=team[0];
  if(F.cashier){const p=makePerson({body:0x3b82f6,skin:0xe0a96d,hair:0x2b1d14,apron:0xffd23f,scale:1.05});p.position.set(Math.min(W/2-.9,2.8),0,-1.1);g.add(p)}
  let helper=null;if(F.helper){helper=makePerson({body:0x4caf50,skin:0xf5d0a9,hair:0x8a5a2b,apron:0xffffff,scale:1.05,hat:'cap',capc:0x4caf50});helper.position.set(-W/2+.9,0,-1.2);g.add(helper)}
  standAnims.push((dt,t)=>{
    team.forEach((s,i)=>{animPerson(s,0,0);s.userData.armR.rotation.x=-.5+Math.sin(t*3+i)*.15*(SC.serving?1:0);s.position.y=Math.abs(Math.sin(t*2.2+i))*.03});
    if(helper){const m=SC.making?1:0;animPerson(helper,0,0);helper.userData.armL.rotation.x=-.9+Math.sin(t*10)*.4*m;helper.userData.armR.rotation.x=-.9-Math.sin(t*10)*.4*m}
  });
  if(F.clown){const clw=makePerson({body:0xff4fa3,skin:0xffffff,hair:0x59c36a,hat:'clown',scale:1.1,legs:0xffe14d});clw.position.set(-6,0,6);g.add(clw);let tx=-6,tz=6,ph=0,wait=0;
    standAnims.push((dt,t)=>{const dx=tx-clw.position.x,dz=tz-clw.position.z,d=Math.hypot(dx,dz);if(d<.2){wait-=dt;if(wait<=0){tx=-7+Math.random()*14;tz=4.5+Math.random()*3;wait=1.2+Math.random()*2}animPerson(clw,t*8,0);clw.position.y=Math.abs(Math.sin(t*4))*.25}else{clw.position.x+=dx/d*1.6*dt;clw.position.z+=dz/d*1.6*dt;clw.rotation.y=Math.atan2(dx,dz);ph+=dt*8;animPerson(clw,ph,1);clw.position.y=Math.abs(Math.sin(ph))*.12}})}
  if(F.flyer){const fl=makePerson({body:0xf97316,skin:0xe0a96d,hair:0x2b1d14,hat:'cap',capc:0xf97316,scale:1});box(fl.userData.armR,0xffffff,.35,.01,.25,0,-.3,.15,true,0);fl.position.set(-16,0,9);g.add(fl);let dir=1,ph=0;
    standAnims.push((dt)=>{fl.position.x+=dir*1.3*dt;if(fl.position.x>16)dir=-1;if(fl.position.x<-16)dir=1;fl.rotation.y=dir>0?Math.PI/2:-Math.PI/2;ph+=dt*7;animPerson(fl,ph,1);fl.position.y=Math.abs(Math.sin(ph))*.05;fl.userData.armR.rotation.x=-1.3})}
  SC.standW=W;SC.servX=sxs;if(lantern)lantern.position.set(0,cl>=3?3:2.4,1.4);
  if(typeof lastLamp!=='undefined')applyStandLights(lastLamp);
}
function glowLine(col){const m=new THREE.MeshStandardMaterial({color:C(col),emissive:C(col),emissiveIntensity:1.2,roughness:.4});LIGHT_MATS_STAND.push(m);return m}
function applyStandLights(on){for(const m of LIGHT_MATS_STAND)m.emissiveIntensity=(m.emissiveMap?.15:1)+on*(m.emissiveMap?.5:1.6)}
function standSlot(i,servers){
  const xs=SC.servX||[0];
  if(i<servers)return [xs[i]||0,1.9];
  return [((i%2)?.3:-.3),2.9+(i-servers)*.95];
}
