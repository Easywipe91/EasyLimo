/* =====================================================================
   Limo-Imperium 3D – liebevoll gebaute, belebte Level
   Alle Objekte melden ihren Platz an (OCC), damit nichts ineinander steht.
   ===================================================================== */
let OCC=[],RECTS=[],PAVED=[],PSEG=[],AMB=[],LIGHT_MATS=[];
const G_LO=mkShared(new THREE.SphereGeometry(.5,12,9));
const G_CYLLO=mkShared(new THREE.CylinderGeometry(.5,.5,1,10));
const dot=(p,c,r,x,y,z,ns=true)=>add(p,G_LO,c,r*2,r*2,r*2,x,y,z,ns);
const eLo=(p,c,sx,sy,sz,x,y,z,ns=true)=>add(p,G_LO,c,sx,sy,sz,x,y,z,ns);
const cylLo=(p,c,r,h,x,y,z,ns=true)=>add(p,G_CYLLO,c,r*2,h,r*2,x,y+h/2,z,ns);
const dyn=o=>{o.userData.dyn=true;return o};
const FLOWERS=[0xff6b9d,0xffd23f,0xffffff,0xa855f7,0xff8a3d,0xff4d6d,0x7dd3fc];
const LEAF=[0x58b85f,0x4aa655,0x6cc56e,0x3f9a52];

/* ---------- Platz-Verwaltung ---------- */
function occReset(){
  OCC=[];PAVED=[];PSEG=[];AMB=[];
  RECTS=[[-7.5,-3.5,7.5,13.5],[-999,7.6,999,12.8]]; // Stand + Kundenweg
}
const blockC=(x,z,r)=>OCC.push([x,z,r]);
const blockR=(x0,z0,x1,z1)=>RECTS.push([Math.min(x0,x1),Math.min(z0,z1),Math.max(x0,x1),Math.max(z0,z1)]);
function isFree(x,z,r){
  for(const o of OCC)if(Math.hypot(x-o[0],z-o[1])<r+o[2])return false;
  for(const q of RECTS)if(x>q[0]-r&&x<q[2]+r&&z>q[1]-r&&z<q[3]+r)return false;
  return true;
}
const tryPut=(x,z,r)=>isFree(x,z,r)?(blockC(x,z,r),true):false;
function fill(R,n,area,r,fn){let k=0,t=0;while(k<n&&t++<n*30){const x=area[0]+R()*(area[1]-area[0]),z=area[2]+R()*(area[3]-area[2]);if(isFree(x,z,r)){const c=OCC.length;fn(x,z);if(OCC.length===c)blockC(x,z,r);k++}}return k}
function segDist(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1;let t=((x-a[0])*dx+(z-a[1])*dz)/l;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)}
function grassBlocked(x,z){
  if(Math.abs(x)<7&&z>-3&&z<13)return true;if(z>7.8&&z<12.6)return true;
  for(const q of PAVED)if(x>q[0]&&x<q[2]&&z>q[1]&&z<q[3])return true;
  for(const s of PSEG)if(segDist(x,z,s[0],s[1])<s[2])return true;
  for(const o of OCC)if(o[2]>.8&&Math.hypot(x-o[0],z-o[1])<o[2]*.7)return true;
  return false;
}
function lawn(g,R,n,area,cols){tufts(g,R,cols||GRASS,n,area,grassBlocked);flowers(g,R,FLW,Math.round(n/6),area,grassBlocked)}
const paved=(x0,z0,x1,z1,block)=>{PAVED.push([Math.min(x0,x1),Math.min(z0,z1),Math.max(x0,x1),Math.max(z0,z1)]);if(block)blockR(x0,z0,x1,z1)};

function tileTex(c1,c2,grout,rep,kind){
  const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');x.fillStyle=grout;x.fillRect(0,0,256,256);
  if(kind==='cobble'){for(let j=0;j<16;j++)for(let i=0;i<16;i++){x.fillStyle=Math.random()<.5?c1:c2;const o=(j%2)*8;x.beginPath();x.roundRect?x.roundRect(i*16+o+1.5,j*16+1.5,13,13,4):x.rect(i*16+o+1.5,j*16+1.5,13,13);x.fill()}}
  else{for(let j=0;j<4;j++)for(let i=0;i<4;i++){x.fillStyle=(i+j)%2?c1:c2;x.fillRect(i*64+2,j*64+2,60,60);x.fillStyle='rgba(255,255,255,.08)';x.fillRect(i*64+2,j*64+2,60,8)}}
  for(let i=0;i<300;i++){x.fillStyle='rgba(0,0,0,'+Math.random()*.05+')';x.fillRect(Math.random()*256,Math.random()*256,3,3)}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1]);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;
}
function plaza(g,x0,z0,x1,z1,c1,c2,grout,kind,scale){const w=x1-x0,d=z1-z0;const m=new THREE.MeshStandardMaterial({map:tileTex(c1,c2,grout,[w/(scale||6),d/(scale||6)],kind),roughness:.85,envMapIntensity:.3});box(g,m,w,.05,d,(x0+x1)/2,0,(z0+z1)/2,true,0);paved(x0,z0,x1,z1)}

/* ---------- Gäste genießen Limo neben dem Stand ---------- */
function drinkers(g,x,z,R,n,umb){
  const t=cafeTable(g,x,z,R,0,umb);for(let i=0;i<(n||2);i++){const p=sitter(t,i?.75:-.75,.51,0,i?-Math.PI/2:Math.PI/2,pickA(['adult','teen','senior','kid','tourist'],R));const cp=new THREE.Group();cylLo(cp,0xfff3b0,.07,.18,0,0,0,true);cylLo(cp,0xffd23f,.072,.06,0,.12,0,true);cylLo(cp,0xff7ab8,.01,.15,.03,.15,0,true);cp.position.set(0,-.4,.05);p.userData.armR.add(cp);const o=R()*6;worldAnims.push((dt,tt)=>{const k=Math.max(0,Math.sin(tt*.6+o));p.userData.armR.rotation.x=-.4-k*1.9})}
  return t;
}
function aboard(g,x,z,ry,txt){ // Kreidetafel-Aufsteller
  const b=new THREE.Group();b.position.set(x,0,z);b.rotation.y=ry||0;g.add(b);
  const cv=document.createElement('canvas');cv.width=128;cv.height=160;const c=cv.getContext('2d');c.fillStyle='#2f3a33';c.fillRect(0,0,128,160);c.fillStyle='#fff';c.font='bold 22px sans-serif';c.textAlign='center';c.fillText('🍋 Limo',64,40);c.font='16px sans-serif';c.fillStyle='#ffe58a';c.fillText(txt||'frisch & kalt',64,75);c.fillStyle='#fff';c.fillText('♥ hausgemacht',64,110);c.strokeStyle='#ffd23f';c.lineWidth=3;c.strokeRect(8,8,112,144);
  const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;const m=new THREE.MeshStandardMaterial({map:tx,roughness:.9});
  const f=box(b,0x8a5a3a,.8,1.1,.06,0,.15,.22,false,.02);f.rotation.x=-.2;const pl=new THREE.Mesh(G_PLANE,m);pl.scale.set(.66,.92,1);pl.position.set(0,.72,.29);pl.rotation.x=-.2;b.add(pl);
  const bk=box(b,0x8a5a3a,.8,1.1,.06,0,.15,-.22,false,.02);bk.rotation.x=.2;blockC(x,z,.6);
}
function lemonTree(g,x,z,R){pot(g,x,z,R,1.5);const t=new THREE.Group();t.position.set(x,0,z);g.add(t);cylLo(t,0x7a5230,.07,1.1,0,.7,0,false);[[0,2,0,.7],[.35,1.8,.2,.5],[-.3,1.85,-.15,.55]].forEach(([a,b,c,r])=>dot(t,0x4f9e4a,r,a,b,c,false));for(let i=0;i<7;i++){const a=R()*6.28,h=1.6+R()*.7;dot(t,0xffd23f,.1,Math.cos(a)*.6,h,Math.sin(a)*.6)}}
function crates(g,x,z,R){for(let i=0;i<3;i++){const y=i===2?.5:0,xx=x+(i===1?.75:0)+(i===2?.37:0);box(g,0xb98a5a,.7,.5,.5,xx,y,z,false,.04);for(let k=0;k<5;k++)dot(g,i===1?0x8bc34a:0xffd23f,.1,xx-.22+k*.11,y+.5,z+(R()-.5)*.25)}blockC(x+.4,z,.8)}
function standDressing(g,R,kind){
  const urban=kind==='urban';
  aboard(g,8.6,6,-.5,urban?'to go!':'frisch & kalt');
  lemonTree(g,-9.2,-1.6,R);crates(g,-10.2,1.6,R);
  drinkers(g,12.5,2.2,R,2,!urban?true:true);
  if(kind==='beach'){for(const[a,b]of[[-11.5,4.5],[-13,4.2]]){const c=new THREE.Group();c.position.set(a,0,b);c.rotation.y=.3;g.add(c);box(c,pickA([0x3b82f6,0xe5484d,0xffd23f],R),.7,.06,1.4,0,.35,0,false,.03).rotation.x=.4;for(const s of[-.32,.32])cylLo(c,0xffffff,.03,.4,s,0,.3);blockC(a,b,.7)}box(g,0x3b82f6,.9,.6,.6,10,0,-1.5,false,.12);box(g,0xffffff,.95,.15,.65,10,.6,-1.5,true,.06);blockC(10,-1.5,.6)}
  else if(urban){pot(g,9.5,-2,R,1.3);pot(g,-12.5,-1.2,R,1.1);for(let i=0;i<4;i++)box(g,0x8a5a3a,1.2,.6,.5,-12+i*1.3,0,5.6,false,.08);for(let i=0;i<14;i++)dot(g,pickA(FLOWERS,R),.1,-12.4+i*.37,.7,5.6);blockR(-12.8,5.2,-7.8,6)}
  else{flowerBed(g,10.2,-1.8,2.6,1.2,R);flowerBed(g,-13.4,4.6,2.2,1.4,R);bike(g,-11,-3.4,.4,pickA(BRIGHT,R))}
  const area=[-34,34,-2,7];
  if(kind==='green')fill(R,10,area,1.2,(x,z)=>{const k=R();if(k<.4)bushL(g,x,z,.55+R()*.25,R);else if(k<.7)flowerBed(g,x,z,1.6+R(),1.6+R(),R,true);else if(k<.85)rockM(g,x,z,.5,R);else mushrooms(g,x,z,R)});
  else if(urban)fill(R,7,area,1.2,(x,z)=>{const k=R();if(k<.5)pot(g,x,z,R,1.1+R()*.4);else if(k<.8){benchS(g,x,z,0);if(R()<.6)sitter(g,x-.3,.62,z,0)}else stander(g,x,z,R()*6,null)});
  else fill(R,8,area,1.2,(x,z)=>{const k=R();if(k<.4)eLo(g,0xe6c785,3,.6,2.4,x,0,z,false);else if(k<.7){umbrella(g,x,z,pickA(BRIGHT,R),R);lier(g,x+1.2,z,.3)}else rockM(g,x,z,.5,R)});
}

/* ---------- Leuchtende Materialien (gehen abends an) ---------- */
function glowMat(col,k,base){const m=new THREE.MeshStandardMaterial({color:C(col),emissive:C(col),emissiveIntensity:base||0,roughness:.4});m.userData.cached=true;LIGHT_MATS.push([m,k||2,base||0]);return m}
const BULB={};const bulb=c=>BULB[c]||(BULB[c]=glowMat(c,2.4,.12));
const winMat=(()=>{const m=new THREE.MeshStandardMaterial({color:C(0x9fd0f0),emissive:C(0xffc46b),emissiveIntensity:0,roughness:.15,metalness:.1});m.userData.cached=true;LIGHT_MATS.push([m,1.3,0]);return m})();
function applyLights(on){for(const [m,k,b] of LIGHT_MATS)m.emissiveIntensity=b+on*k}

/* ---------- Kleine Bausteine ---------- */
function rod(p,c,a,b,r){ // Zylinder zwischen zwei Punkten
  const v=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=v.length();
  const m=add(p,G_CYLLO,c,r*2,l,r*2,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,true);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;
}
function sag(a,b,s,n){const pts=[];for(let i=0;i<=n;i++){const t=i/n;pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(Math.PI*t)*s,a[2]+(b[2]-a[2])*t])}return pts}
function fairy(p,a,b,cols,s){ // Lichterkette
  const pts=sag(a,b,s==null?.7:s,Math.max(4,Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.9)));
  for(let i=0;i<pts.length-1;i++)rod(p,0x333842,pts[i],pts[i+1],.018);
  pts.forEach((q,i)=>{if(i&&i<pts.length-1)dot(p,bulb(cols[i%cols.length]),.1,q[0],q[1]-.12,q[2])});
}
function bunting(p,a,b,cols,s){ // Wimpelkette
  const pts=sag(a,b,s==null?.6:s,Math.max(4,Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.7)));
  for(let i=0;i<pts.length-1;i++){rod(p,0xf5f5f5,pts[i],pts[i+1],.015);const q=pts[i],r=pts[i+1];
    const f=add(p,G_CONE,cols[i%cols.length],.34,.42,.04,(q[0]+r[0])/2,(q[1]+r[1])/2-.24,(q[2]+r[2])/2,true);f.rotation.x=Math.PI;f.rotation.y=Math.atan2(r[0]-q[0],r[2]-q[2])+Math.PI/2}
}
function picket(p,x0,z0,x1,z1,col,gap){ // Lattenzaun mit Lücke (gap = Mitte des Tors)
  col=col||0xfdfbf5;const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/.42),ang=Math.atan2(z1-z0,x1-x0);
  for(let i=0;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;if(gap&&Math.hypot(x-gap[0],z-gap[1])<.9)continue;
    const b=box(p,col,.14,.95,.06,x,0,z,true,.03);b.rotation.y=-ang;add(p,G_PYR,col,.14,.14,.06,x,1.02,z,true).rotation.y=-ang}
  const segs=gap?[[x0,z0,gap[0]-(x1-x0)/L*.95,gap[1]-(z1-z0)/L*.95],[gap[0]+(x1-x0)/L*.95,gap[1]+(z1-z0)/L*.95,x1,z1]]:[[x0,z0,x1,z1]];
  for(const s of segs)for(const y of[.32,.72])rod(p,col,[s[0],y,s[1]],[s[2],y,s[3]],.035);
}
function hedge(p,x,z,w,d,R){box(p,pickA([0x4f9e4a,0x5aa852],R),w,1.1,d,x,0,z,false,.45);if(R()<.6)for(let i=0;i<w*2;i++)dot(p,pickA([0xffffff,0xff9ac2],R),.07,x+(R()-.5)*w,.5+R()*.6,z+d/2+.02)}
function flowerBed(p,x,z,w,d,R,round){
  if(round){cylLo(p,0x8a6a4a,Math.max(w,d)/2+.15,.18,x,0,z,true);ell(p,0x6b4a2f,w,.2,d,x,.15,z,true)}
  else{box(p,0xb98a5a,w+.3,.22,d+.3,x,0,z,true,.06);box(p,0x6b4a2f,w,.24,d,x,.02,z,true,.04)}
  const n=Math.min(70,Math.round(w*d*5));const fc=[pickA(FLOWERS,R),pickA(FLOWERS,R),pickA(FLOWERS,R)];
  for(let i=0;i<n;i++){let a=(R()-.5)*w,b=(R()-.5)*d;if(round&&Math.hypot(a/w,b/d)>.48)continue;const h=.3+R()*.25;
    cylLo(p,0x4a8f3e,.02,h,x+a,.2,z+b);dot(p,pickA(LEAF,R),.1,x+a+.06,.28,z+b);dot(p,fc[i%3],.085+R()*.04,x+a,.2+h,z+b)}
  blockC(x,z,Math.max(w,d)/2+.2);
}
function pot(p,x,z,R,s){s=s||1;cyl(p,0xc8693f,.3*s,.5*s,x,0,z);cylLo(p,0xb05a35,.34*s,.08*s,x,.45*s,z);eLo(p,pickA(LEAF,R),.7*s,.5*s,.7*s,x,.65*s,z,false);for(let i=0;i<4;i++)dot(p,pickA(FLOWERS,R),.08*s,x+(R()-.5)*.5*s,.8*s+R()*.15,z+(R()-.5)*.5*s);blockC(x,z,.4*s)}
function mailbox(p,x,z,col){cylLo(p,0x6b4a2f,.05,1,x,0,z);box(p,col||0x3b82f6,.32,.32,.55,x,1,z,false,.14);box(p,0xe5484d,.04,.24,.06,x+.18,1.15,z-.1,true,.01)}
function gnome(p,x,z){cylLo(p,0x3b82f6,.14,.3,x,0,z,false);dot(p,0xf8d6b3,.1,x,.38,z);eLo(p,0xffffff,.2,.22,.12,x,.28,z+.08);cone(p,0xe5484d,.13,.35,x,.42,z,true);blockC(x,z,.3)}
function birdBath(p,x,z){cyl(p,0xd6d3cc,.1,.75,x,0,z);cyl(p,0xd6d3cc,.45,.12,x,.75,z);cylLo(p,0x7ec8f0,.38,.02,x,.86,z);dot(p,0x8b6b4a,.08,x+.3,.95,z);blockC(x,z,.5)}
function rockM(p,x,z,s,R){eLo(p,pickA([0x9aa0a8,0xa8a39a,0x8f969e],R),1.6*s,1*s,1.3*s,x,.25*s,z,false);eLo(p,0x6aa860,1*s,.25*s,.8*s,x-.1*s,.6*s,z+.05*s);blockC(x,z,.8*s)}
function mushrooms(p,x,z,R){for(let i=0;i<3;i++){const a=x+(R()-.5)*.6,b=z+(R()-.5)*.6,h=.12+R()*.12;cylLo(p,0xfff6e5,.04,h,a,0,b);eLo(p,0xe5484d,.22,.12,.22,a,h,b);dot(p,0xffffff,.025,a+.05,h+.05,b)}}
function bushL(p,x,z,s,R){const c=pickA([0x4fa856,0x5fbf62,0x3f9a52,0x6cc56e],R);eLo(p,c,2.2*s,1.5*s,2*s,x,.65*s,z,false);eLo(p,c,1.5*s,1.2*s,1.5*s,x+.9*s,.5*s,z+.3*s,false);if(R()<.5)for(let i=0;i<6;i++)dot(p,pickA([0xffffff,0xff9ac2,0xffd23f],R),.07,x+(R()-.5)*2*s,.6*s+R()*.7*s,z+.5*s+R()*.4*s);blockC(x,z,1.2*s)}
function benchS(p,x,z,ry,c){bench(p,x,z,ry,c);blockC(x,z,1.1)}
function treeS(g,x,z,s,R,kind){ // Baum mit Platzprüfung
  if(!tryPut(x,z,1.3*s))return null;
  const k=kind||(R()<.35?'pine':'fluff');
  if(k==='pine')return pineTree(g,x,z,s,R);
  if(k==='birch'){const t=new THREE.Group();cyl(t,0xf0ede6,.14*s,2.6*s,0,0,0);for(let i=0;i<4;i++)box(t,0x2b2b2b,.08*s,.05*s,.3*s,.12*s,(.5+i*.5)*s,0,true,.01);[[0,3.1,0,1],[.5,2.7,.2,.75],[-.45,2.8,-.1,.8]].forEach(([a,b,c,r])=>sph(t,pickA([0x9bd36a,0x8cc75f,0xa8dc78],R),r*s,a*s,b*s,c*s));t.position.set(x,0,z);g.add(t);if(nearSway(x,z)){sway.push([t,R()*6]);t.userData.dyn=true}return t}
  return fluffTree(g,x,z,s,pickA([0x58b85f,0x6cc56e,0x4aa655,0x7cc760],R),R);
}
const nearSway=(x,z)=>Math.abs(x)<36&&z>-30&&z<26;
function bike(p,x,z,ry,col){const b=new THREE.Group();[-.5,.5].forEach(a=>{const w=new THREE.Mesh(G_TORUS,M(0x222831));w.scale.set(.34,.34,4);w.position.set(a,.36,0);b.add(w)});rod(b,col,[-.5,.36,0],[0,.8,0],.03);rod(b,col,[.5,.36,0],[.3,.9,0],.03);rod(b,col,[0,.8,0],[.3,.9,0],.03);rod(b,col,[-.5,.36,0],[.2,.4,0],.03);rod(b,col,[.2,.4,0],[0,.8,0],.03);box(b,0x222831,.25,.06,.12,-.02,.85,0,true,.02);rod(b,0x333,[.3,.9,-.25],[.3,.9,.25],.02);b.position.set(x,0,z);b.rotation.y=ry||0;p.add(b);blockC(x,z,.7)}
function lampS(p,x,z){lamp(p,x,z);blockC(x,z,.3)}
function lantern2(p,x,z){ // nostalgische Laterne
  cyl(p,0x2f3640,.08,3.2,x,0,z);cylLo(p,0x2f3640,.16,.25,x,0,z);box(p,0x2f3640,.42,.08,.42,x,3.2,z,true,.03);
  box(p,bulb(0xffd28a),.3,.42,.3,x,3.28,z,true,.05);pyr(p,0x2f3640,.5,.28,.5,x,3.7,z);blockC(x,z,.35)}
function picnic(p,x,z,ry,R,people){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry||0;p.add(g);
  const c1=pickA([0xe5484d,0x3b82f6,0x4caf50],R);for(let i=0;i<4;i++)for(let j=0;j<4;j++)box(g,(i+j)%2?0xffffff:c1,.6,.03,.6,-.9+i*.6,0,-.9+j*.6,true,0);
  box(g,0xc89a5a,.6,.35,.42,.5,.03,.3,false,.08);const h=new THREE.Mesh(G_TORUS,M(0x9a6a3a));h.scale.set(.25,.25,3);h.position.set(.5,.38,.3);g.add(h);
  dot(g,0xe5484d,.1,-.3,.1,.5);dot(g,0x8bc34a,.1,-.1,.1,.6);cylLo(g,0xffffff,.12,.04,.1,.03,-.4);
  for(let i=0;i<(people||0);i++)sitter(g,i?.7:-.7,.05,i?-.55:-.45,i?-.6:.4,i?pickA(['kid','adult'],R):'adult',true);
  blockC(x,z,1.6);return g;
}
function cafeTable(p,x,z,R,people,umb){
  const g=new THREE.Group();g.position.set(x,0,z);p.add(g);cylLo(g,0x444b57,.04,.75,0,0,0);cyl(g,0xf5f0e6,.45,.05,0,.75,0);
  [[-.75,0,Math.PI/2],[.75,0,-Math.PI/2]].forEach(([a,b,r])=>{const c=new THREE.Group();c.position.set(a,0,b);c.rotation.y=r;g.add(c);box(c,0x9a6a3a,.45,.06,.45,0,.45,0,true,.03);box(c,0x9a6a3a,.45,.5,.05,0,.48,-.22,true,.02);for(const[u,v]of[[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]])cylLo(c,0x444b57,.02,.45,u,0,v)});
  if(umb||(umb==null&&R()<.8)){cylLo(g,0xdddddd,.03,2.2,0,0,0);const u=cone(g,pickA([0xe5484d,0x14b8a6,0xffb020,0x3b82f6],R),1.15,.55,0,2.1,0);u.castShadow=true}
  dot(g,0xffffff,.07,.1,.82,.05);dot(g,0x7a4a2b,.05,.1,.86,.05);
  for(let i=0;i<(people||0);i++)sitter(g,i?.75:-.75,.51,0,i?-Math.PI/2:Math.PI/2,pickA(['adult','senior','teen'],R),true);
  blockC(x,z,1.3);return g;
}
function foodTruck(p,x,z,ry,col,R){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry||0;p.add(g);
  box(g,col,5,2.6,2.3,0,.45,0,false,.35);box(g,col,1.6,1.8,2.3,3.2,.45,0,false,.35);box(g,0x9bd2ff,.1,.9,1.9,4.02,1.2,0,true,.05);
  box(g,0x2b2d42,3,1.1,.08,-.2,1.5,1.17,true,.05);box(g,0xfff3d0,3.2,.1,.5,-.2,1.42,1.38,true,.03);
  for(let i=0;i<6;i++)box(g,i%2?0xffffff:0xe5484d,.55,.12,.9,-1.6+i*.56,2.7,1.5,true,.02);
  [[-1.6,-1.1],[-1.6,1.1],[2.9,-1.1],[2.9,1.1]].forEach(([a,b])=>{const w=cyl(g,0x222831,.42,.3,a,.42,b,true);w.rotation.x=Math.PI/2});
  box(g,0xffffff,2.4,.7,.06,-.2,3.1,0,true,.05);fairy(g,[-2.4,2.75,1.55],[2.3,2.75,1.55],[0xffd28a,0xff8aa8,0x8ad8ff],.25);
  blockC(x,z,3.4);return g;
}
function striped(p,x,z,w,d,c1,R,goods){ // Marktbude mit gestreiftem Dach
  const g=new THREE.Group();g.position.set(x,0,z);p.add(g);
  box(g,0xf3e5c8,w,1.05,d*.6,0,0,d*.15,false,.1);box(g,0xb98a5a,w+.1,.08,d*.6+.1,0,1.05,d*.15,true,.03);
  for(const[a,b]of[[-w/2+.1,-d/2+.1],[w/2-.1,-d/2+.1],[-w/2+.1,d/2-.1],[w/2-.1,d/2-.1]])cylLo(g,0xffffff,.06,2.6,a,0,b);
  const n=Math.max(4,Math.round(w/.55));for(let i=0;i<n;i++){const s=box(g,i%2?0xffffff:c1,w/n+.01,.08,d+.4,-w/2+(i+.5)*w/n,2.6,0,false,.02);s.rotation.x=.12}
  for(let i=0;i<n;i++)add(g,G_CONE,i%2?c1:0xffffff,w/n,.35,.06,-w/2+(i+.5)*w/n,2.45,d/2+.22,true).rotation.x=Math.PI;
  if(goods)goods(g,w,d);blockC(x,z,Math.max(w,d)*.62);return g;
}
function fountain(p,x,z,s){
  s=s||1;const g=new THREE.Group();g.position.set(x,0,z);p.add(g);
  cyl(g,0xd8d2c4,2.4*s,.6*s,0,0,0);const w=cylLo(g,0x5bb8e8,2.15*s,.02,0,.52*s,0,true);w.material=new THREE.MeshStandardMaterial({color:C(0x5bb8e8),roughness:.05,metalness:.2,envMapIntensity:1.3});
  cyl(g,0xd8d2c4,.3*s,1.6*s,0,0,0);cyl(g,0xd8d2c4,.9*s,.18*s,0,1.5*s,0);cyl(g,0xd8d2c4,.18*s,.7*s,0,1.6*s,0);dot(g,0xd8d2c4,.22*s,0,2.35*s,0,false);
  const dm=new THREE.MeshStandardMaterial({color:C(0xbfe8ff),transparent:true,opacity:.75,roughness:.1});
  const drops=[];for(let i=0;i<14;i++){const d=new THREE.Mesh(G_LO,dm);d.scale.setScalar(.12*s);g.add(d);drops.push([d,i/14*Math.PI*2,i/14])}
  worldAnims.push((dt,t)=>drops.forEach(([d,a,o])=>{const k=(t*.7+o)%1;const r=(.2+k*1.5)*s;d.position.set(Math.cos(a)*r,(2.4+k*1.6-k*k*3.4)*s,Math.sin(a)*r)}));
  blockC(x,z,2.6*s);return g;
}
function flagPole(p,x,z,col,R,h){h=h||6;cylLo(p,0xdddddd,.06,h,x,0,z,false);dot(p,0xffd23f,.1,x,h,z);const f=dyn(new THREE.Group());f.position.set(x,h-.9,z);p.add(f);const fl=box(f,col,1.6,.9,.04,.8,0,0,true,.02);const o=R()*6;worldAnims.push((dt,t)=>{f.rotation.y=Math.sin(t*1.3+o)*.25;fl.rotation.y=Math.sin(t*2.6+o)*.12});blockC(x,z,.3)}
function hayBale(p,x,z,ry){const b=box(p,0xe2c070,1.4,.8,.9,x,0,z,false,.2);b.rotation.y=ry||0;for(const a of[-.35,.35])box(p,0xb8923e,.06,.82,.92,x+Math.cos(ry||0)*a,0,z-Math.sin(ry||0)*a,true,.02).rotation.y=ry||0;blockC(x,z,.9)}
function balloonsCluster(p,x,z,R,n){const g=dyn(new THREE.Group());g.position.set(x,0,z);p.add(g);for(let i=0;i<(n||6);i++){const a=(R()-.5)*1.2,b=(R()-.5)*1.2,h=3+R()*1.2;rod(g,0xffffff,[0,1.2,0],[a,h-.3,b],.008);eLo(g,pickA(BRIGHT,R),.5,.62,.5,a,h,b,false)}const o=R()*6;worldAnims.push((dt,t)=>{g.rotation.z=Math.sin(t*.8+o)*.04;g.rotation.x=Math.cos(t*.6+o)*.04})}

/* ---------- Häuser ---------- */
function cozyHouse(p,x,z,w,d,h,wall,roof,R,ry,o){
  o=o||{};const g=new THREE.Group();g.userData.keep=true;g.position.set(x,0,z);g.rotation.y=ry||0;p.add(g);
  box(g,0xb9b2a5,w+.3,.35,d+.3,0,0,0,true,.08);box(g,wall,w,h,d,0,.3,0,false,.22);
  const r=pyr(g,roof,w*1.25,h*.62,d*1.3,0,h+.3,0);
  box(g,roof,w*1.18,.18,d*1.22,0,h+.26,0,true,.08);
  const chx=w*.26*(R()<.5?-1:1);box(g,0xa0564a,.7,1.6,.7,chx,h+.4,-d*.12,false,.08);box(g,0x7b3f36,.85,.15,.85,chx,h+2,-d*.12,true,.04);
  if(o.smoke!==false)smoke(g,chx,h+2.2,-d*.12);
  // Tür + Vordach
  box(g,o.door||pickA([0x7a4a2b,0x2f6f8f,0xb5483a,0x3f7d4a],R),1,1.9,.12,0,.3,d/2+.02,true,.06);dot(g,0xffd23f,.05,.32,1.25,d/2+.12);
  box(g,0xd8d2c4,1.6,.2,.8,0,0,d/2+.4,true,.05);box(g,roof,1.7,.1,1,0,2.45,d/2+.45,true,.04);
  [-.7,.7].forEach(a=>cylLo(g,0xffffff,.05,2.15,a,.3,d/2+.85));
  dot(g,bulb(0xffd28a),.09,.75,2.05,d/2+.12);
  // Fenster mit Blumenkästen
  const wins=w>6?[-w*.3,w*.3]:[-w*.28,w*.28];
  for(const a of wins){box(g,0xffffff,1.25,1.15,.08,a,1.05,d/2+.02,true,.04);box(g,winMat,1.05,.95,.1,a,1.15,d/2+.03,true,.03);rod(g,0xffffff,[a,1.15,d/2+.1],[a,2.1,d/2+.1],.025);
    box(g,0x8a5a3a,1.25,.22,.3,a,.86,d/2+.18,true,.04);for(let i=0;i<5;i++)dot(g,pickA(FLOWERS,R),.08,a-.48+i*.24,1.12,d/2+.22);for(let i=0;i<4;i++)dot(g,pickA(LEAF,R),.09,a-.36+i*.24,1.06,d/2+.28);
    if(o.shutters!==false)[-1,1].forEach(sd=>box(g,o.shutter||0x4a7fb0,.3,1.15,.06,a+sd*.8,1.05,d/2+.03,true,.03))}
  if(h>3.6){for(const a of wins)box(g,winMat,.9,.8,.1,a,h-.6,d/2+.03,true,.03)}
  blockC(x,z,Math.max(w,d)*.7);return g;
}
function smoke(p,x,y,z){
  const ps=[];for(let i=0;i<5;i++){const m=new THREE.MeshStandardMaterial({color:C(0xf0f0f0),transparent:true,opacity:.5,depthWrite:false,roughness:1});const s=new THREE.Mesh(G_LO,m);p.add(dyn(s));ps.push([s,i/5])}
  worldAnims.push((dt,t)=>ps.forEach(([s,o])=>{const k=(t*.12+o)%1;s.position.set(x+Math.sin(k*4+o*9)*.3+k*1.2,y+k*3.2,z);s.scale.setScalar(.35+k*1.1);s.material.opacity=.42*(1-k)*(weatherKey==='hot'?.4:1)}));
}

/* ---------- Leben: Menschen & Tiere ---------- */
function hideBlob(p){p.traverse(n=>{if(n.material===blobMat)n.visible=false})}
function sitter(g,x,y,z,ry,gk,inGroup){
  const p=personForGroup(gk||pickA(['adult','senior','teen','adult']));const u=p.userData,s=p.scale.x;
  u.legL.rotation.x=u.legR.rotation.x=-1.45;hideBlob(p);p.position.set(x,y-.42*s,z);p.rotation.y=ry||0;g.add(dyn(p));AMB.push(p);
  const o=Math.random()*6,talk=Math.random()<.5;
  worldAnims.push((dt,t)=>{u.armR.rotation.x=-.35+Math.sin(t*(talk?2.2:.7)+o)*(talk?.35:.12);u.armL.rotation.x=-.4+Math.sin(t*.6+o)*.08});return p;
}
function stander(g,x,z,ry,gk,act){ // steht und plaudert/winkt
  const p=personForGroup(gk||pickA(['adult','teen','senior']));p.position.set(x,0,z);p.rotation.y=ry||0;g.add(dyn(p));AMB.push(p);blockC(x,z,.45);
  const u=p.userData,o=Math.random()*6;
  worldAnims.push((dt,t)=>{if(act==='wave'){u.armR.rotation.x=Math.PI*.85;u.armR.rotation.z=Math.sin(t*5+o)*.35}else if(act==='cheer'){const k=Math.max(0,Math.sin(t*3+o));p.position.y=k*.25;u.armR.rotation.x=u.armL.rotation.x=Math.PI*(.6+k*.3)}else{u.armR.rotation.x=Math.sin(t*1.8+o)*.4;p.rotation.y=(ry||0)+Math.sin(t*.4+o)*.2}});return p;
}
function lier(g,x,z,ry,gk){const w=new THREE.Group();w.position.set(x,0,z);w.rotation.y=ry||0;g.add(w);const p=personForGroup(gk||pickA(['adult','teen','tourist']));hideBlob(p);p.rotation.x=-Math.PI/2;p.position.set(0,.22*p.scale.x,.9);w.add(dyn(p));AMB.push(p);const u=p.userData;u.armL.rotation.z=-.6;u.armR.rotation.z=.6;return w}
function makeDog(col){
  const d=new THREE.Group();ell(d,col,.42,.38,.85,0,.45,0);sph(d,col,.2,0,.68,.45);ell(d,0x2b2118,.08,.07,.08,0,.66,.66,true);
  for(const s of[-1,1]){ell(d,0x5a3825,.1,.22,.14,s*.15,.72,.4,true);dot(d,0x1d1d1d,.03,s*.08,.74,.6)}
  const legs=[];for(const [a,b] of[[-.13,-.28],[.13,-.28],[-.13,.28],[.13,.28]]){const l=new THREE.Group();l.position.set(a,.36,b);cylLo(l,col,.05,.34,0,-.34,0);d.add(l);legs.push(l)}
  const tail=new THREE.Group();tail.position.set(0,.55,-.42);rod(tail,col,[0,0,0],[0,.25,-.18],.04);d.add(tail);
  const b=new THREE.Mesh(G_CIRC,blobMat);b.scale.set(.7,1,1);b.position.y=.02;d.add(b);d.userData={legs,tail};return d;
}
function walker(g,pts,gk,spd,ph,opt){
  opt=opt||{};const p=personForGroup(gk||pickA(['adult','teen','senior','kid','adult']));g.add(dyn(p));AMB.push(p);
  const L=[];let tot=0;const loop=opt.loop!==false;const n=loop?pts.length:pts.length-1;
  for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%pts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);L.push([a,b,l]);tot+=l}
  const pos=d=>{d=((d%tot)+tot)%tot;for(const [a,b,l] of L){if(d<=l){const k=d/l;return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,Math.atan2(b[0]-a[0],b[1]-a[1])]}d-=l}return [pts[0][0],pts[0][1],0]};
  let dog=null;if(opt.dog){dog=makeDog(opt.dog);g.add(dyn(dog))}
  let bag=null;if(opt.bag){bag=box(p.userData.armR,pickA([0xffffff,0xe5484d,0xffd23f,0x14b8a6]),.28,.34,.12,0,-.62,0,true,.03)}
  if(opt.balloon){const bl=new THREE.Group();p.userData.armL.add(bl);rod(bl,0xffffff,[0,-.35,0],[0,1.6,.2],.006);eLo(bl,pickA(BRIGHT),.45,.55,.45,0,1.8,.2,false);p.userData.armL.rotation.x=-2.6}
  let d=(ph||0)*tot,back=1;
  worldAnims.push((dt,t)=>{
    if(!loop){d+=dt*spd*back;if(d>tot){d=tot;back=-1}if(d<0){d=0;back=1}}else d+=dt*spd;
    const q=pos(d);p.position.set(q[0],0,q[1]);p.rotation.y=q[2]+(back<0?Math.PI:0);animPerson(p,t*spd*4.2,1);
    if(opt.balloon)p.userData.armL.rotation.x=-2.6;
    if(dog){dog.visible=p.visible;const q2=pos(d-1.3*back);dog.position.set(q2[0]+.6,0,q2[1]);dog.rotation.y=q2[2]+(back<0?Math.PI:0);dog.userData.legs.forEach((l,i)=>l.rotation.x=Math.sin(t*12+i*Math.PI/2*(i%2?1:-1))*.6);dog.userData.tail.rotation.z=Math.sin(t*14)*.6}
  });return p;
}
function makeCat(p,x,y,z,col,R){
  const c=dyn(new THREE.Group());c.position.set(x,y,z);c.rotation.y=R()*6;p.add(c);
  const body=eLo(c,col,.55,.32,.42,0,.16,0,false);const hd=new THREE.Group();hd.position.set(.25,.2,.12);c.add(hd);dot(hd,col,.15,0,0,0,false);
  for(const s of[-1,1])add(hd,G_CONE,col,.08,.13,.08,.05*s,.13,.04*s*0+.0+s*.06,true);
  dot(hd,0x2b2118,.02,.12,.02,.06);dot(hd,0x2b2118,.02,.12,.02,-.06);
  const tail=new THREE.Group();tail.position.set(-.25,.1,0);c.add(tail);eLo(tail,col,.4,.08,.08,-.18,0,.06);
  const o=R()*6;worldAnims.push((dt,t)=>{body.scale.y=.32*(1+Math.sin(t*1.6+o)*.05);tail.rotation.y=Math.sin(t*.9+o)*.5;hd.rotation.z=Math.sin(t*.3+o)*.1});
}
function flock(p,cx,cz,y,n,col,R,rad){
  const g=dyn(new THREE.Group());p.add(g);const bs=[];
  for(let i=0;i<n;i++){const b=new THREE.Group();dot(b,col,.16,0,0,0);const wl=new THREE.Group(),wr=new THREE.Group();box(wl,col,.6,.03,.22,-.3,0,0,true,.01);box(wr,col,.6,.03,.22,.3,0,0,true,.01);b.add(wl,wr);g.add(b);bs.push([b,wl,wr,R()*6,(R()-.5)*3,(R()-.5)*2])}
  const o=R()*6;rad=rad||16;
  worldAnims.push((dt,t)=>bs.forEach(([b,wl,wr,ph,dx,dy],i)=>{const a=t*.12+o+i*.05;b.position.set(cx+Math.cos(a)*rad+dx,y+dy+Math.sin(t*.5+ph)*.6,cz+Math.sin(a)*rad*.6+dx*.5);b.rotation.y=-a;const f=Math.sin(t*9+ph)*.6;wl.rotation.z=f;wr.rotation.z=-f}));
}
function butterflies(p,n,area,R){
  const g=dyn(new THREE.Group());p.add(g);const bs=[];
  for(let i=0;i<n;i++){const col=pickA([0xffd23f,0xff8ac2,0xffffff,0x8ad8ff,0xffa94d],R);const m=new THREE.MeshStandardMaterial({color:C(col),side:THREE.DoubleSide,roughness:.6});
    const b=new THREE.Group();const wl=new THREE.Mesh(G_PLANE,m),wr=new THREE.Mesh(G_PLANE,m);wl.scale.set(.22,.18,1);wr.scale.set(.22,.18,1);wl.position.x=-.11;wr.position.x=.11;const pl=new THREE.Group(),pr=new THREE.Group();pl.add(wl);pr.add(wr);pl.rotation.x=pr.rotation.x=-Math.PI/2;b.add(pl,pr);
    g.add(b);const x=area[0]+R()*(area[1]-area[0]),z=area[2]+R()*(area[3]-area[2]);bs.push({b,pl,pr,x,z,ph:R()*6})}
  g.userData.bfly=true;
  worldAnims.push((dt,t)=>{g.visible=weatherKey!=='rain'&&weatherKey!=='cold';bs.forEach(o=>{o.b.position.set(o.x+Math.sin(t*.37+o.ph)*2.5,.8+Math.abs(Math.sin(t*1.3+o.ph))*.9,o.z+Math.cos(t*.29+o.ph*1.7)*2.5);o.b.rotation.y=t*.5+o.ph;const f=Math.sin(t*14+o.ph)*.9;o.pl.rotation.z=f;o.pr.rotation.z=-f})});
}
function kidKite(g,x,z,R){
  const kid=stander(g,x,z,Math.PI,'kid');const k=dyn(new THREE.Group());g.add(k);
  const col=pickA([0xe5484d,0x3b82f6,0xffb020,0xa855f7],R);const kb=box(k,col,1.1,1.1,.05,0,0,0,true,.02);kb.rotation.z=Math.PI/4;
  for(let i=0;i<4;i++)add(k,G_CONE,pickA(BRIGHT,R),.15,.2,.05,0,-1-i*.4,0,true).rotation.z=i*.6;
  const lg=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);const line=new THREE.Line(lg,new THREE.LineBasicMaterial({color:0xffffff}));line.frustumCulled=false;g.add(dyn(line));
  kid.userData.armR.rotation.x=-2.4;const o=R()*6;
  worldAnims.push((dt,t)=>{kid.userData.armR.rotation.x=-2.4;k.position.set(x+Math.sin(t*.5+o)*2,9+Math.sin(t*.9+o)*1.2,z-10+Math.cos(t*.4+o)*1.5);k.rotation.z=Math.sin(t*1.4+o)*.3;const a=lg.attributes.position;a.setXYZ(0,x,1.3*kid.scale.x,z-.2);a.setXYZ(1,k.position.x,k.position.y-.5,k.position.z);a.needsUpdate=true});
}

/* ---------- Straßen ---------- */
function road(g,z0,z1,x0,x1,opt){
  opt=opt||{};x0=x0==null?-200:x0;x1=x1==null?200:x1;const w=z1-z0,zc=(z0+z1)/2;
  box(g,0x4a4f5a,x1-x0,.06,w,(x0+x1)/2,0,zc,true,0);
  for(let x=x0+2;x<x1;x+=6)box(g,0xf2f2f2,2.6,.07,.18,x,0,zc,true,0);
  if(opt.curb!==false){box(g,0xd6d6d0,x1-x0,.14,.3,(x0+x1)/2,0,z0,true,.04);box(g,0xd6d6d0,x1-x0,.14,.3,(x0+x1)/2,0,z1,true,.04)}
  paved(x0,z0-.2,x1,z1+.2,true);
}
function sidewalkStrip(g,z0,z1,col){box(g,col||0xc9cdd4,400,.08,z1-z0,0,0,(z0+z1)/2,true,0);paved(-200,z0,200,z1)}
function traffic(g,zA,zB,n,R,spd){
  const cars=[];for(let i=0;i<n;i++){const dir=i%2?-1:1,z=dir>0?zA:zB;const m=carMesh(g,pickA([0xc0392b,0x3b82f6,0xffd23f,0xffffff,0x14b8a6,0x4caf50,0xf97316],R),-60+R()*120,z,dir>0?0:Math.PI);dyn(m);cars.push([m,dir,(spd||6)*(.8+R()*.5)])}
  worldAnims.push(dt=>cars.forEach(([m,dir,v])=>{m.position.x+=dir*v*dt;if(m.position.x>70)m.position.x=-70;if(m.position.x<-70)m.position.x=70}));
}
function parkedCar(g,x,z,ry,R){carMesh(g,pickA([0xc0392b,0x3b82f6,0xffd23f,0xf2f2f2,0x14b8a6,0x333b44,0xa855f7],R),x,z,ry);blockC(x,z,1.5)}
function pathLine(g,pts,w,col){ // geschwungener Kiesweg
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);const m=box(g,col,l,.05,w,(a[0]+b[0])/2,0,(a[1]+b[1])/2,true,0);m.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);cylLo(g,col,w/2,.05,a[0],0,a[1]);PSEG.push([a,b,w/2+.2])}
  const e=pts[pts.length-1];cylLo(g,col,w/2,.05,e[0],0,e[1]);
}
function ringPts(cx,cz,rx,rz,n,o){const a=[];for(let i=0;i<n;i++){const t=i/n*Math.PI*2+(o||0);a.push([cx+Math.cos(t)*rx,cz+Math.sin(t)*rz])}return a}
function patches(g,R,n,area,cols){for(let i=0;i<n;i++){const x=area[0]+R()*(area[1]-area[0]),z=area[2]+R()*(area[3]-area[2]);if(grassBlocked(x,z))continue;const m=add(g,G_CIRC,pickA(cols,R),3+R()*6,1,2+R()*5,x,.012,z,true);m.rotation.y=R()*3;m.receiveShadow=true}}
const LAWN=[0x5fae4c,0x7cc463,0x68b552,0x86c96a];

/* =====================================================================
   0 · Vorstadt
   ===================================================================== */
function buildSuburb(g,R){
  hills(g,R,-95,9,[0x8cc08a,0x7fb48a,0x9ccf9a],14,26,220);
  patches(g,R,40,[-60,60,-30,30],LAWN);
  const walls=[0xf6dcb8,0xdbeaf7,0xf5cfcf,0xd2ecd4,0xfff0b8,0xe8dcf5],roofs=[0xc0603f,0x4f6288,0x8a5232,0x6a7f4a];
  // Hintere Häuserreihe mit Vorgärten
  const xs=[-26,-9,9,26];
  xs.forEach((x,i)=>{
    cozyHouse(g,x,-18,7,6,i===1?4.4:3.6,walls[i],roofs[i%4],R,0,{shutter:pickA([0x4a7fb0,0x5a8f5a,0xb5483a],R)});
    picket(g,x-7.6,-9,x+7.6,-9,0xfdfbf5,[x,-9]);blockR(x-7.7,-9.3,x+7.7,-8.7);
    for(let k=0;k<6;k++)cylLo(g,0xd8d2c4,.35,.05,x+(R()-.5)*.25,0,-14.2+k*.9);PSEG.push([[x,-14.5],[x,-9],.6]);
    flowerBed(g,x-3.4,-11.2,3.2,1.2,R);flowerBed(g,x+3.4,-11.2,3.2,1.2,R);
    mailbox(g,x+1.4,-8.6,pickA([0x3b82f6,0xe5484d,0x4caf50],R));blockC(x+1.4,-8.6,.3);
    treeS(g,x+(i%2?5.6:-5.6),-21,1+R()*.3,R,'fluff');
  });
  gnome(g,-29,-12.5);gnome(g,-28.3,-12.9);birdBath(g,-22.5,-13.5);
  makeCat(g,-9,.55,-14.2+.2,0xf0a050,R);bike(g,-5.2,-13.2,.3,0xe5484d);
  // Wäscheleine
  cylLo(g,0x8a5a3a,.05,2,4,0,-13.4,false);cylLo(g,0x8a5a3a,.05,2,13.5,0,-13.4,false);rod(g,0xffffff,[4,1.95,-13.4],[13.5,1.95,-13.4],.01);
  const cloth=dyn(new THREE.Group());g.add(cloth);[0xffffff,0xff9ac2,0x8ad8ff,0xffd23f,0xffffff].forEach((c,i)=>{const s=box(cloth,c,.9,1,.03,5.2+i*1.7,.95,-13.4,true,.02);s.userData.o=i});
  worldAnims.push((dt,t)=>cloth.children.forEach(s=>s.rotation.x=Math.sin(t*1.8+s.userData.o)*.15));
  // Gemüsebeet mit Schubkarre
  for(let r=0;r<3;r++){box(g,0x6b4a2f,4,.2,.6,26,0,-12.2+r*1.1,true,.08);for(let k=0;k<6;k++)eLo(g,r===1?0xff7a3d:0x5fae4f,.35,.3,.35,24.4+k*.65,.32,-12.2+r*1.1)}blockR(23.8,-12.6,28.2,-9.8);
  const wb=new THREE.Group();box(wb,0x3b82f6,1,.4,.6,0,.35,0,false,.1);cylLo(wb,0x222831,.18,.08,.6,.18,0);wb.position.set(30,0,-11);wb.rotation.y=.5;g.add(wb);blockC(30,-11,.8);
  standDressing(g,R,'green');
  // Wiese vor dem Stand
  const oak=fluffTree(g,-15,-3,1.6,0x58b85f,R);blockC(-15,-3,2.2);benchS(g,-15,.2,0);sitter(g,-15.4,.62,.2,0,'senior');
  flowerBed(g,15,-2.5,3,3,R,true);butterflies(g,6,[-24,24,-8,4],R);
  benchS(g,20,2,-.3);sitter(g,19.6,.62,2.1,-.3,'adult');
  for(const x of[-30,-18,18,30])lantern2(g,x,6.8);
  // Kinder spielen Fangen
  const kp=ringPts(-24,1.5,2.4,1.6,8);walker(g,kp,'kid',2.6,0);walker(g,kp,'kid',2.6,.45);
  dot(g,0xe5484d,.22,-21.5,.22,3,false);blockC(-24,1.5,3);
  // Straße hinter der Kamera + gegenüberliegende Häuser
  road(g,14,20);sidewalkStrip(g,20,22.5,0xd3d6dc);
  traffic(g,15.6,18.4,2,R,4);
  parkedCar(g,-31,15,0,R);parkedCar(g,23,15,0,R);
  [[-27,0],[-10,1],[7,2],[24,3]].forEach(([x,i])=>{cozyHouse(g,x,30,7,6,3.6,walls[(i+3)%6],roofs[(i+1)%4],R,Math.PI);picket(g,x-7.5,24,x+7.5,24,0xfdfbf5,[x,24]);blockR(x-7.6,23.7,x+7.6,24.3);flowerBed(g,x+3.3,25.6,3,1,R);treeS(g,x-4.8,26.3,.8,R,'birch')});
  walker(g,[[-50,21.2],[50,21.2]],'adult',1.4,.2,{dog:0xc68642,loop:false});
  walker(g,[[50,21.6],[-50,21.6]],'sport',2.6,.6,{loop:false});
  // Ränder & Hintergrund
  fill(R,26,[-60,-34,-30,40],1.6,(x,z)=>treeS(g,x,z,1+R()*.5,R));fill(R,26,[34,60,-30,40],1.6,(x,z)=>treeS(g,x,z,1+R()*.5,R));
  fill(R,30,[-60,60,-42,-23],1.6,(x,z)=>treeS(g,x,z,1.1+R()*.6,R));
  fill(R,14,[-36,36,-8,6],1,(x,z)=>R()<.6?bushL(g,x,z,.6+R()*.3,R):mushrooms(g,x,z,R));
  fill(R,10,[-60,60,23,45],1.4,(x,z)=>treeS(g,x,z,1+R()*.4,R));
  flock(g,0,-20,20,6,0x3a3a3a,R);
  lawn(g,R,900,[-60,60,-30,40]);
}

/* =====================================================================
   1 · Spielplatz
   ===================================================================== */
function buildPlay(g,R){
  hills(g,R,-90,8,[0x8cc08a,0x9ccf9a],12,22,220);
  patches(g,R,30,[-60,60,-30,30],LAWN);
  // Spielfläche (Rindenmulch) mit Zaun
  box(g,0xc9a77a,50,.05,19,0,0,-15,true,0);paved(-25,-24.5,25,-5.5);
  picket(g,-25,-5,25,-5,0xffd23f,[0,-5]);picket(g,-25,-25,25,-25,0xffd23f);picket(g,-25,-25,-25,-5,0xffd23f);picket(g,25,-25,25,-5,0xffd23f);
  blockR(-25.3,-5.3,-1,-4.7);blockR(1,-5.3,25.3,-4.7);
  // Rutsche mit rutschendem Kind
  const sl=new THREE.Group();sl.position.set(-15,0,-15);g.add(sl);
  box(sl,0xe5484d,2,3,2,0,0,0,false,.2);box(sl,0xffd23f,2.3,.2,2.3,0,3,0,true,.08);pyr(sl,0x3b82f6,2.6,1.5,2.6,0,4.6,0);for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])cylLo(sl,0xffffff,.07,1.6,a,3,b,false);
  const ramp=box(sl,0x14b8a6,1.2,.15,5,0,0,0,false,.06);ramp.position.set(0,1.6,3.6);ramp.rotation.x=.62;
  for(let i=0;i<6;i++)box(sl,0xffb020,1.2,.08,.25,0,.4+i*.45,-1.3-i*.05,true,.03);
  blockC(-15,-14,3.3);
  const sk=personForGroup('kid');g.add(dyn(sk));AMB.push(sk);
  worldAnims.push((dt,t)=>{const k=(t*.18)%1;if(k<.5){const q=k/.5;sk.position.set(-15+1.6*Math.sin(q*6),3.1,-15-1.3);sk.rotation.y=q*6;animPerson(sk,t*6,1);sk.rotation.x=0}else{const q=(k-.5)/.5;sk.position.set(-15,3.25-q*2.9,-13.6+q*4.4);sk.rotation.y=0;sk.rotation.x=.3;sk.userData.legL.rotation.x=sk.userData.legR.rotation.x=-1.3;sk.userData.armL.rotation.x=sk.userData.armR.rotation.x=-2.6}});
  // Schaukel mit Kindern
  const sw=new THREE.Group();sw.position.set(13,0,-17);g.add(sw);
  [-2.6,2.6].forEach(x=>{rod(sw,0x3b82f6,[x,0,-1],[x,3.6,0],.09);rod(sw,0x3b82f6,[x,0,1],[x,3.6,0],.09)});rod(sw,0x3b82f6,[-2.8,3.6,0],[2.8,3.6,0],.1);
  [-1.2,1.2].forEach((x,i)=>{const p=dyn(new THREE.Group());p.position.set(x,3.6,0);sw.add(p);rod(p,0x777,[-.3,0,0],[-.3,-2.7,0],.015);rod(p,0x777,[.3,0,0],[.3,-2.7,0],.015);box(p,0xe5484d,.8,.08,.38,0,-2.75,0,true,.03);
    const kid=personForGroup('kid');hideBlob(kid);kid.position.set(0,-2.7-.42*kid.scale.x,-.05);kid.userData.legL.rotation.x=kid.userData.legR.rotation.x=-1.4;kid.userData.armL.rotation.x=kid.userData.armR.rotation.x=-2.8;p.add(kid);AMB.push(kid);
    worldAnims.push((dt,t)=>{p.rotation.x=Math.sin(t*1.7+i*1.6)*.55;const k=Math.sin(t*1.7+i*1.6);kid.userData.legL.rotation.x=kid.userData.legR.rotation.x=-1.4+k*.4})});
  blockC(13,-17,3.3);
  // Sandkasten mit Kindern
  box(g,0xa0713f,6,.35,5,-2,0,-17,false,.1);box(g,0xf0dca4,5.4,.38,4.4,-2,0,-17,true,.06);blockC(-2,-17,3.3);
  sitter(g,-3.4,.4,-17.2,.6,'kid');sitter(g,-.6,.4,-16.4,-2.2,'kid');
  cylLo(g,0xe5484d,.2,.3,-2.2,.38,-15.8,false);cylLo(g,0x3b82f6,.15,.25,-1.4,.38,-18,false);eLo(g,0xf0dca4,.9,.5,.9,-2.4,.4,-17.8);cone(g,0xe5c890,.35,.6,-1.2,.38,-17.6);
  // Wippe
  const ss=new THREE.Group();ss.position.set(4,0,-9);g.add(ss);cone(ss,0x444b57,.45,.7,0,0,0);const bd=dyn(new THREE.Group());bd.position.y=.7;ss.add(bd);box(bd,0x4caf50,4.6,.14,.45,0,0,0,true,.05);
  const sk1=personForGroup('kid'),sk2=personForGroup('kid');[sk1,sk2].forEach((k,i)=>{hideBlob(k);k.userData.legL.rotation.x=k.userData.legR.rotation.x=-1.3;k.position.set(i?2:-2,.05-.42*k.scale.x,0);k.rotation.y=i?-Math.PI/2:Math.PI/2;bd.add(k);AMB.push(k)});
  worldAnims.push((dt,t)=>bd.rotation.z=Math.sin(t*1.3)*.22);blockC(4,-9,2.6);
  // Karussell
  const mg=new THREE.Group();mg.position.set(-20,0,-9);g.add(mg);cyl(mg,0x8a94a6,.25,.4,0,0,0);const disk=dyn(new THREE.Group());disk.position.y=.35;mg.add(disk);
  cyl(disk,0xffb020,1.8,.12,0,0,0);for(let i=0;i<4;i++){const a=i*Math.PI/2;rod(disk,0xe5484d,[Math.cos(a)*1.5,.1,Math.sin(a)*1.5],[0,1.2,0],.05)}
  [0,Math.PI].forEach((a,i)=>{const k=personForGroup('kid');hideBlob(k);k.userData.legL.rotation.x=k.userData.legR.rotation.x=-1.3;k.position.set(Math.cos(a)*1.1,.15-.42*k.scale.x+.3,Math.sin(a)*1.1);k.rotation.y=-a;disk.add(k);AMB.push(k)});
  worldAnims.push((dt,t)=>disk.rotation.y=t*.9);blockC(-20,-9,2.2);
  // Klettergerüst
  const cg=new THREE.Group();cg.position.set(19,0,-9);g.add(cg);for(let i=0;i<5;i++){const tor=new THREE.Mesh(G_TORUS,M(pickA([0xe5484d,0x3b82f6,0xffd23f,0x4caf50],R)));tor.scale.set(2.2,2.2,2.4);tor.rotation.y=i*Math.PI/5;cg.add(tor)}
  blockC(19,-9,2.4);const ck=stander(g,19.6,-9.4,.4,'kid','cheer');
  standDressing(g,R,'green');
  // Eltern vor dem Zaun
  benchS(g,-12,-2.5,Math.PI);sitter(g,-12.3,.62,-2.5,Math.PI,'adult');sitter(g,-11.5,.62,-2.6,Math.PI,'senior');
  benchS(g,12,-2.5,Math.PI);sitter(g,12.2,.62,-2.5,Math.PI,'adult');
  // Kinderwagen
  const st=new THREE.Group();st.position.set(10.2,0,-2.2);g.add(st);eLo(st,0x6b7a99,.9,.6,1.2,0,.75,0,false);cylLo(st,0x222831,.15,.06,.35,.15,.4);cylLo(st,0x222831,.15,.06,-.35,.15,.4);rod(st,0x444,[0,.9,-.6],[0,1.2,-.9],.03);blockC(10.2,-2.2,.8);
  picnic(g,18,2,0,R,2);kidKite(g,-22,3,R);
  for(const x of[-28,-17,17,28])lantern2(g,x,6.8);
  butterflies(g,8,[-30,30,-4,6],R);
  // Vordergrund: Wiese mit Weg und Teich
  pathLine(g,[[-50,17],[-30,15.5],[-10,17],[10,15.5],[30,17],[50,16]],2,0xe0d2a8);
  walker(g,[[-50,16.4],[50,16.2]],'adult',1.2,.3,{loop:false,dog:0xf2f2f2});walker(g,[[50,16.6],[-50,16.8]],'senior',.9,.1,{loop:false});
  const pd=add(g,G_CIRC,0x3f9fe0,14,1,8,-18,.03,23,true);pd.material=new THREE.MeshStandardMaterial({color:C(0x3f9fe0),roughness:.08,metalness:.1});cylLo(g,0xc9b785,7.3,.03,-18,0,23);blockC(-18,23,6.5);
  for(let i=0;i<5;i++)eLo(g,0x4caf50,.7,.03,.6,-20+R()*5,.05,21+R()*4);
  benchS(g,0,20,Math.PI);flowerBed(g,12,21,3,2,R);flowerBed(g,-4,24,2.5,2.5,R,true);
  fill(R,22,[-60,60,19,45],1.5,(x,z)=>treeS(g,x,z,1+R()*.5,R));
  fill(R,26,[-60,-27,-35,12],1.5,(x,z)=>treeS(g,x,z,1+R()*.5,R));fill(R,26,[27,60,-35,12],1.5,(x,z)=>treeS(g,x,z,1+R()*.5,R));
  fill(R,20,[-40,40,-42,-27],1.6,(x,z)=>treeS(g,x,z,1.2+R()*.4,R));
  fill(R,8,[-24,24,-4,6],.9,(x,z)=>R()<.5?bushL(g,x,z,.5,R):mushrooms(g,x,z,R));
  flock(g,0,-25,22,5,0x3a3a3a,R);
  lawn(g,R,900,[-60,60,-35,45]);
}

/* =====================================================================
   2 · Stadtpark
   ===================================================================== */
function buildPark(g,R){
  hills(g,R,-90,9,[0x7fb888,0x6fa87a,0x8cc596],14,28,220);
  patches(g,R,40,[-60,60,-35,35],LAWN);
  // Teich
  const PX=-13,PZ=-15;
  const pond=add(g,G_CIRC,0x3f9fe0,22,1,14,PX,.03,PZ,true);pond.material=new THREE.MeshStandardMaterial({color:C(0x3f9fe0),roughness:.06,metalness:.15,envMapIntensity:1.4});
  const rim=add(g,G_CIRC,0xc9b785,23.4,1,15.4,PX,.015,PZ,true);blockC(PX,PZ,10.5);blockC(PX-5,PZ,7);blockC(PX+5,PZ,7);
  for(let i=0;i<14;i++){const a=R()*6.28,r=R()*.8;const l=add(g,G_CIRC,0x4caf50,.9,1,.9,PX+Math.cos(a)*9*r,.05,PZ+Math.sin(a)*5.6*r,true);if(R()<.3)dot(g,0xff9ac2,.1,l.position.x,.12,l.position.z)}
  for(let i=0;i<22;i++){const a=R()*6.28;const x=PX+Math.cos(a)*11,z=PZ+Math.sin(a)*7;cylLo(g,0x6a9a4a,.04,.9+R()*.6,x,0,z);eLo(g,0x7a5230,.1,.3,.1,x,1.2,z)}
  for(let i=0;i<4;i++){const d=dyn(new THREE.Group());ell(d,i?0xffffff:0x8a6a3a,.55,.4,.7,0,.22,0,true);sph(d,i?0xffffff:0x3a7a4a,.17,0,.5,.3,true);ell(d,0xf0a030,.12,.06,.2,0,.5,.5,true);g.add(d);
    const o=i*1.6;worldAnims.push((dt,t)=>{const a=t*.18+o;d.position.set(PX+Math.cos(a)*5.5,.02+Math.sin(t*2+o)*.02,PZ+Math.sin(a)*3.2);d.rotation.y=-a})}
  // Steg + Ruderboot
  box(g,0xa0713f,2,.25,5,PX+3,.15,PZ+6,false,.05);for(const[a,b]of[[-.9,-2.3],[.9,-2.3],[-.9,2.3],[.9,2.3]])cylLo(g,0x7a5230,.1,.6,PX+3+a,-.2,PZ+6+b,false);
  const boat=dyn(new THREE.Group());g.add(boat);eLo(boat,0xb5483a,1.4,.6,3,0,.15,0,false);eLo(boat,0x8a5a3a,1.1,.3,2.5,0,.32,0);const rower=personForGroup('adult');hideBlob(rower);rower.userData.legL.rotation.x=rower.userData.legR.rotation.x=-1.4;rower.position.set(0,.1,0);boat.add(rower);AMB.push(rower);
  worldAnims.push((dt,t)=>{const a=t*.06;boat.position.set(PX-3+Math.cos(a)*3,0,PZ-1+Math.sin(a)*2);boat.rotation.y=-a;boat.rotation.z=Math.sin(t*1.2)*.04;const k=Math.sin(t*1.5);rower.userData.armL.rotation.x=rower.userData.armR.rotation.x=-1.2+k*.5});
  // Rundweg mit Spaziergängern
  const loop=ringPts(PX,PZ,14,9.5,18);pathLine(g,[...loop,loop[0]],2,0xe0d2a8);
  walker(g,loop,'sport',2.6,0);walker(g,loop.slice().reverse(),'adult',1.1,.3,{dog:0x8a5a2b});walker(g,loop,'senior',.8,.6);walker(g,loop.slice().reverse(),'teen',1.2,.8);
  // Brunnenplatz
  const FX=16,FZ=-11;cylLo(g,0xe8dcc0,6,.05,FX,0,FZ);PAVED.push([FX-6,FZ-6,FX+6,FZ+6]);fountain(g,FX,FZ,1);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,x=FX+Math.cos(a)*4.6,z=FZ+Math.sin(a)*4.6;bench(g,x,z,-a-Math.PI/2);blockC(x,z,1);if(i!==1)sitter(g,x,.62,z,-a-Math.PI/2+Math.PI)}
  pathLine(g,[[FX,FZ+6],[FX-4,2],[FX-10,6.8]],1.8,0xe0d2a8);
  // Pavillon mit Lichterkette
  const pv=new THREE.Group();pv.position.set(26,0,-24);g.add(pv);cyl(pv,0xe8e2d6,3.4,.3,0,0,0);for(let i=0;i<6;i++){const a=i*Math.PI/3;cyl(pv,0xffffff,.13,3,Math.cos(a)*3,.3,Math.sin(a)*3)}cone(pv,0x4f8a6a,4.2,2,0,3.3,0);dot(pv,0xffd23f,.2,0,5.4,0,false);
  for(let i=0;i<6;i++){const a=i*Math.PI/3,b=a+Math.PI/3;fairy(pv,[Math.cos(a)*3.4,3.2,Math.sin(a)*3.4],[Math.cos(b)*3.4,3.2,Math.sin(b)*3.4],[0xffd28a,0xffb36b],.3)}
  blockC(26,-24,4);sitter(pv,-.6,.75,0,.4,'senior');sitter(pv,.6,.75,.2,-.4,'senior');box(pv,0x9a6a3a,2.2,.45,.6,0,.3,0,true,.05);
  standDressing(g,R,'green');
  // Blumen & Bänke
  flowerBed(g,-24,-2,3.6,3.6,R,true);flowerBed(g,26,-3,3,3,R,true);flowerBed(g,-2,-6,5,1.2,R);
  benchS(g,-14,-1,0);sitter(g,-14.2,.62,-1,0,'adult');
  for(const x of[-30,-16,16,30])lantern2(g,x,6.8);
  butterflies(g,10,[-30,30,-10,5],R);
  // Vordergrund: Picknickwiese
  picnic(g,-18,19,.3,R,2);picnic(g,14,20,-.4,R,3);
  const fa=stander(g,-4,22,.2,'kid','wave'),fb=stander(g,4,19,Math.PI+.2,'teen','wave');
  const fr=dyn(new THREE.Group());g.add(fr);cyl(fr,0xff4fa3,.25,.04,0,0,0);worldAnims.push((dt,t)=>{const k=(Math.sin(t*.8)+1)/2;fr.position.set(-4+8*k,1.4+Math.sin(k*Math.PI)*1.2,22-3*k);fr.rotation.y=t*8});
  fill(R,24,[-60,60,17,45],1.6,(x,z)=>treeS(g,x,z,1.1+R()*.6,R));
  fill(R,30,[-60,-28,-40,14],1.6,(x,z)=>treeS(g,x,z,1.1+R()*.7,R));fill(R,30,[28,60,-40,14],1.6,(x,z)=>treeS(g,x,z,1.1+R()*.7,R));
  fill(R,26,[-40,40,-45,-27],1.6,(x,z)=>treeS(g,x,z,1.3+R()*.5,R));
  fill(R,16,[-32,32,-28,6],1,(x,z)=>R()<.5?bushL(g,x,z,.6+R()*.3,R):(R()<.5?rockM(g,x,z,.6,R):mushrooms(g,x,z,R)));
  flock(g,PX,PZ,18,6,0x3a3a3a,R,12);
  lawn(g,R,1000,[-60,60,-40,45]);
}

/* =====================================================================
   3 · Strandpromenade
   ===================================================================== */
function palmTree(p,x,z,s,R){
  if(!tryPut(x,z,1*s))return;const t=new THREE.Group();t.position.set(x,0,z);p.add(t);
  const lean=(R()-.5)*.5;let px=0,py=0;for(let i=0;i<6;i++){const nx=px+lean*.35*s*(i/3),ny=py+.9*s;rod(t,i%2?0xa0713f:0x8a6232,[px,py,0],[nx,ny,0],(.24-i*.02)*s);px=nx;py=ny}
  for(let i=0;i<3;i++)dot(t,0x6b4423,.2*s,px+(i-1)*.18*s,py-.15*s,(i%2-.5)*.2*s,false);
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2+R()*.3;let q=[px,py,0];for(let k=1;k<=4;k++){const r=k*.72*s,droop=k*k*.1*s;const n=[px+Math.cos(a)*r,py+.3*s-droop,Math.sin(a)*r];const l=eLo(t,k%2?0x3aa85a:0x47b866,.95*s,.12*s,(1.05-k*.15)*s,(q[0]+n[0])/2,(q[1]+n[1])/2,(q[2]+n[2])/2,false);l.rotation.y=-a;l.rotation.z=-(Math.atan2(n[1]-q[1],.75*s));q=n}}
  if(nearSway(x,z)){sway.push([t,R()*5]);t.userData.dyn=true}
}
function umbrella(p,x,z,col,R){const u=new THREE.Group();u.position.set(x,0,z);u.rotation.z=(R()-.5)*.15;p.add(u);cylLo(u,0xeeeeee,.05,2.8,0,0,0,false);const c=cone(u,col,2,.8,0,2.45,0);c.scale.y=.8;for(let i=0;i<8;i++){const a=i/8*Math.PI*2;add(u,G_CONE,i%2?0xffffff:col,.5,.3,.05,Math.cos(a)*1.95,2.35,Math.sin(a)*1.95,true).rotation.set(Math.PI,0,0)}blockC(x,z,.6)}
function buildBeach(g,R){
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(400,110,90,26),new THREE.MeshStandardMaterial({color:C(0x0f86c4),roughness:.3,metalness:.0,envMapIntensity:.9}));
  sea.rotation.x=-Math.PI/2;sea.position.set(0,.02,-75);sea.receiveShadow=true;g.add(dyn(sea));
  const sp=sea.geometry.attributes.position,base=Float32Array.from(sp.array);let fr=0;
  worldAnims.push((dt,t)=>{if((fr++&1))return;for(let i=0;i<sp.count;i++){const x=base[i*3],y=base[i*3+1];sp.setZ(i,Math.sin(x*.08+t*.9)*.25+Math.cos(y*.2+t*.7)*.2)}sp.needsUpdate=true;sea.geometry.computeVertexNormals()});
  const shallow=add(g,G_PLANE,0x5fd0e0,400,8,1,0,.04,-23.5,true);shallow.rotation.x=-Math.PI/2;shallow.material=new THREE.MeshStandardMaterial({color:C(0x6ad6dc),transparent:true,opacity:.7,roughness:.2});
  const foam=dyn(box(g,0xffffff,400,.05,1.4,0,.03,-20,true,.02));worldAnims.push((dt,t)=>{foam.position.z=-20+Math.sin(t*.9)*1.1});
  blockR(-999,-200,999,-19);
  ell(g,0x7fb888,60,14,24,60,-2,-120,true);ell(g,0x6aa070,30,10,16,70,-1,-124,true);
  const lh=new THREE.Group();cyl(lh,0xffffff,1.1,9,0,0,0);cyl(lh,0xe5484d,1.12,2,0,3,0);cyl(lh,0xe5484d,1.12,2,0,6.5,0);sph(lh,bulb(0xfff0b0),.9,0,10.5,0,true);cone(lh,0xe5484d,1.4,1.4,0,11,0);lh.position.set(-70,0,-60);g.add(lh);
  // Steg ins Meer
  const PX2=32;for(let z=-14;z>-42;z-=1)box(g,z%2?0xb98a5a:0xa87a4a,3,.15,.9,PX2,.8,z,true,.03);for(let z=-14;z>-42;z-=4){cylLo(g,0x7a5230,.15,1.4,PX2-1.4,-.5,z,false);cylLo(g,0x7a5230,.15,1.4,PX2+1.4,-.5,z,false)}
  rod(g,0xffffff,[PX2-1.45,1.6,-14],[PX2-1.45,1.6,-41],.04);rod(g,0xffffff,[PX2+1.45,1.6,-14],[PX2+1.45,1.6,-41],.04);blockR(PX2-1.8,-42,PX2+1.8,-13);
  const angler=sitter(g,PX2+1,.95,-38,Math.PI,'senior');rod(g,0x5a3825,[PX2+1.2,1.6,-38.4],[PX2+2.5,3.2,-41],.025);
  standDressing(g,R,'beach');
  // Strandleben
  [[-14,-6,0xe5484d],[-6,-12,0x3b82f6],[9,-9,0xffb020],[19,-4,0x4caf50],[-24,-1,0xa855f7],[24,-13,0xff7ab8]].forEach(([x,z,c])=>{umbrella(g,x,z,c,R);box(g,pickA([0xff6b9d,0x14b8a6,0xffd23f,0x8ad8ff],R),1.2,.04,2.2,x+1.4,0,z+1.2,true,.02);lier(g,x+1.4,z+.3,0);blockC(x+1.4,z+1.2,1.1)});
  // Volleyball
  const VX=-18,VZ=-12;[-4,4].forEach(a=>cylLo(g,0xffffff,.07,2.6,VX+a,0,VZ,false));const net=box(g,0x333333,8,.9,.03,VX,1.6,VZ,true,0);net.material=new THREE.MeshStandardMaterial({color:C(0x222222),transparent:true,opacity:.55});blockR(VX-4.5,VZ-4,VX+4.5,VZ+4);
  const vp=[stander(g,VX-1.8,VZ-2.4,0,'sport','cheer'),stander(g,VX+1.6,VZ-2.6,0,'teen','cheer'),stander(g,VX-1.4,VZ+2.6,Math.PI,'sport','cheer'),stander(g,VX+1.9,VZ+2.2,Math.PI,'tourist','cheer')];
  const vb=dyn(new THREE.Group());g.add(vb);sph(vb,0xffffff,.22,0,0,0);sph(vb,0xffd23f,.225,0,0,0).scale.set(.5,1,1);
  worldAnims.push((dt,t)=>{const k=(t*.45)%2,side=k<1?1:-1,q=k%1;vb.position.set(VX+(side>0?-1.4+2.8*q:1.4-2.8*q)*.3,1.6+Math.sin(q*Math.PI)*3.4,VZ+(side>0?-2.4+4.8*q:2.4-4.8*q));vb.rotation.x=t*4});
  // Rettungsturm
  const lt=new THREE.Group();lt.position.set(14,0,-17);g.add(lt);for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])rod(lt,0xffffff,[a*1.2,0,b*1.2],[a*.9,3,b*.9],.08);box(lt,0xe5484d,2.4,.2,2.4,0,3,0,true,.05);box(lt,0xffffff,2.4,1.2,.1,0,3.2,1.15,true,.04);box(lt,0xe5484d,2.8,.15,2.8,0,5,0,true,.05);for(const[a,b]of[[-1.2,-1.2],[1.2,-1.2],[-1.2,1.2],[1.2,1.2]])cylLo(lt,0xffffff,.05,1.8,a,3.2,b);
  sitter(lt,0,3.75,-.2,0,'sport');flagPole(g,15.6,-15.6,0xffd23f,R,5);blockC(14,-17,1.9);
  // Sandburg, Surfbretter, Muscheln
  const castle=new THREE.Group();castle.position.set(-5,0,3);g.add(castle);cyl(castle,0xeccb87,1.3,.7,0,0,0);for(let i=0;i<4;i++){const a=i*Math.PI/2;cyl(castle,0xeccb87,.35,1.2,Math.cos(a)*.9,.5,Math.sin(a)*.9);cone(castle,0xeccb87,.4,.4,Math.cos(a)*.9,1.7,Math.sin(a)*.9)}cyl(castle,0xeccb87,.5,1.6,0,.6,0);flagPole(castle,0,0,0xe5484d,R,2.8);blockC(-5,3,1.6);
  sitter(g,-6.8,.1,3.8,1.2,'kid');cylLo(g,0xe5484d,.2,.3,-3.6,0,4.2,false);
  [[27,-4,0xffd23f],[28.2,-4.3,0x3b82f6],[29.4,-4,0xe5484d]].forEach(([x,z,c])=>{const b=eLo(g,c,.6,2.6,.15,x,1.1,z,false);b.rotation.z=(R()-.5)*.25});blockC(28.2,-4,2);
  for(let i=0;i<14;i++){const x=-34+R()*68,z=-18+R()*24;if(isFree(x,z,.3))dot(g,pickA([0xffffff,0xffc0cb,0xffe0b0],R),.08,x,.04,z)}
  for(let i=0;i<3;i++){const x=-30+R()*60,z=-17+R()*3;if(isFree(x,z,.3)){const s=add(g,G_CONE,0xff7a3d,.5,.06,.5,x,.04,z,true);s.rotation.y=R()}}
  // Krabbe
  const cr=dyn(new THREE.Group());g.add(cr);eLo(cr,0xe5484d,.45,.2,.32,0,.12,0,false);for(const s of[-1,1]){dot(cr,0xe5484d,.08,s*.3,.18,.12);dot(cr,0x111,.03,s*.07,.26,.14)}
  worldAnims.push((dt,t)=>{cr.position.set(6+Math.sin(t*.4)*4,0,-16+Math.sin(t*2)*.05);cr.rotation.y=Math.PI/2});
  // Schwimmer
  for(let i=0;i<6;i++){const sw=dyn(new THREE.Group());g.add(sw);dot(sw,pickA(SKIN,R),.28,0,.1,0,false);eLo(sw,pickA([0xe5484d,0x3b82f6,0xffd23f,0xffffff],R),.6,.3,.6,0,.25,0);if(i%2){const ring=new THREE.Mesh(G_TORUS,M(i%4===1?0xe5484d:0xffffff));ring.scale.set(.6,.6,8);ring.rotation.x=Math.PI/2;sw.add(ring)}
    const ox=-30+R()*55,oz=-26-R()*10,o=R()*6;worldAnims.push((dt,t)=>{sw.position.set(ox+Math.sin(t*.15+o)*3,Math.sin(t*1.4+o)*.15-.05,oz+Math.cos(t*.12+o)*1.5)})}
  const boat=dyn(new THREE.Group());box(boat,0xffffff,4,.8,1.4,0,0,0,false,.3);box(boat,0xe5484d,4,.2,1.45,0,.5,0,true,.08);cylLo(boat,0x888888,.06,3.5,0,.8,0,false);eLo(boat,0xffffff,.1,2.6,1.8,.1,2.2,0,false);boat.position.set(14,.1,-45);g.add(boat);worldAnims.push((dt,t)=>{boat.position.x=14+Math.sin(t*.05)*20;boat.rotation.z=Math.sin(t*.8)*.05});
  // Strandbar mit Lichterkette
  const bar=new THREE.Group();bar.position.set(-31,0,-3);g.add(bar);box(bar,0xb98a5a,5,1.1,1.4,0,0,.8,false,.1);box(bar,0x8a5a3a,5.4,.12,1.7,0,1.1,.8,true,.04);for(const a of[-2.4,2.4])cylLo(bar,0x8a5a3a,.1,3,a,0,-.4,false);
  for(let i=0;i<9;i++)box(bar,0xe2c070,.75,.12,3.2,-2.8+i*.7,3,-.1,true,.02).rotation.x=.2;fairy(bar,[-2.7,2.8,1.6],[2.7,2.8,1.6],[0xff8aa8,0xffd28a,0x8ad8ff,0xa8f08a],.3);
  stander(bar,0,-.4,0,'adult');for(let i=0;i<3;i++){cylLo(bar,0x8a5a3a,.2,.75,-1.6+i*1.6,0,2.4,false);sitter(bar,-1.6+i*1.6,.8,2.5,Math.PI,pickA(['tourist','adult','teen'],R))}
  blockC(-31,-2.5,3.4);
  // Vordergrund: Promenade mit Strandhütten
  sidewalkStrip(g,13.5,17.5,0xc8a87a);for(let x=-60;x<60;x+=1.2)box(g,0xa87a4a,.06,.1,4,x,0,15.5,true,0);
  [0xff8a8a,0x8ad8ff,0xffe08a,0xa8f08a,0xd8b0ff,0xffb36b,0x8ad8ff,0xff8aa8].forEach((c,i)=>{const x=-35+i*10;if(Math.abs(x)<3)return;const h=new THREE.Group();h.position.set(x,0,21);h.rotation.y=Math.PI;g.add(h);box(h,c,3.2,2.6,3,0,.2,0,false,.15);for(let k=0;k<5;k++)box(h,0xffffff,.08,2.6,3.02,-1.2+k*.6,.2,0,true,.01);pyr(h,0xffffff,4,1.4,3.8,0,2.8,0);box(h,0x7a4a2b,.9,1.8,.08,0,.2,1.52,true,.04);box(h,0xd6c29a,3.6,.2,1.4,0,0,2.2,true,.04);blockC(x,21,2.4)});
  walker(g,[[-50,14.6],[50,14.6]],'tourist',1.2,.1,{loop:false});walker(g,[[50,16.4],[-50,16.4]],'adult',1.4,.5,{loop:false,dog:0xd8a94a});walker(g,[[-50,16],[50,16]],'teen',1.1,.8,{loop:false,balloon:true});
  for(const x of[-40,-20,20,40])lantern2(g,x,12.9+.0);
  fill(R,22,[-60,60,25,45],1.2,(x,z)=>palmTree(g,x,z,.9+R()*.4,R));
  [[-22,-3,1],[-10,-6,1.1],[6,-4,.9],[22,-8,1.2],[30,-1,1],[-36,-9,1.1],[40,-6,1],[-44,2,1.1],[44,4,1],[-12,5.5,.9],[12,5,.9]].forEach(a=>palmTree(g,a[0],a[1],a[2],R));
  fill(R,14,[-60,-36,-18,10],1.2,(x,z)=>palmTree(g,x,z,1+R()*.3,R));fill(R,14,[36,60,-18,10],1.2,(x,z)=>palmTree(g,x,z,1+R()*.3,R));
  fill(R,26,[-60,60,18,45],1.4,(x,z)=>eLo(g,pickA([0xe6c785,0xd9bb78],R),5+R()*3,1.2+R(),4+R()*2,x,0,z,false));
  tufts(g,R,[0xb8c97a,0x9fb86a],260,[-60,60,18,45],grassBlocked);
  flock(g,0,-30,14,5,0xffffff,R,20);flock(g,-20,-10,18,3,0xffffff,R,10);
}

/* =====================================================================
   4 · Einkaufszentrum
   ===================================================================== */
function buildMall(g,R){
  hills(g,R,-100,6,[0x8cb58f,0x7fa985],10,20,220);
  // Platz
  plaza(g,-45,-25,45,7.5,'#e9d9c0','#dcc7a8','#c9b393',null,6);
  // Gebäude
  const mallG=new THREE.Group();mallG.userData.keep=true;g.add(mallG);{const g=mallG;
  box(g,0xf3e8d9,62,12,12,0,0,-32,false,.35);box(g,0xdccfba,62,1.2,12.4,0,12,-32,true,.3);
  const glass=new THREE.MeshStandardMaterial({color:C(0x7fc4ee),emissive:C(0xffd9a0),emissiveIntensity:0,roughness:.05,metalness:.4,envMapIntensity:1.6});LIGHT_MATS.push([glass,.8,0,1]);
  for(let i=-4;i<=4;i++)box(g,glass,6,6.5,.2,i*6.8,.4,-25.9,true,.05);
  box(g,0x3b82f6,62,1.4,.4,0,8.6,-25.8,true,.1);box(g,0xffd23f,12,2.4,.5,0,9.4,-25.6,true,.15);
  box(g,0xe5484d,9,.4,3.4,0,4.4,-24.2,false,.15);[-4.2,4.2].forEach(x=>cylLo(g,0x555b66,.12,4.4,x,0,-22.7,false));blockR(-31,-38,31,-25);
  [[-20,0xe5484d],[-13.6,0x14b8a6],[13.6,0xffb020],[20,0xa855f7]].forEach(([x,c])=>{for(let k=0;k<6;k++){const s=box(g,k%2?0xffffff:c,1,.1,1.6,x-2.5+k+.5,7,-25.1,true,.02);s.rotation.x=-.35}box(g,c,3.6,.8,.15,x,7.7,-25.7,true,.06)});
  for(let x=-28;x<=28;x+=4)fairy(g,[x,10.6,-25.6],[x+4,10.6,-25.6],[0xffd28a,0xffb36b],.4);}
  standDressing(g,R,'urban');
  // Brunnen & Pflanzkübel
  fountain(g,-15,-12,1.1);
  [[-26,-6],[-26,-18],[26,-6],[26,-18],[-8,-20],[8,-20]].forEach(([x,z])=>{box(g,0xb9b2a5,2.6,.7,2.6,x,0,z,false,.2);box(g,0x6b4a2f,2.3,.1,2.3,x,.65,z,true,.05);const t=fluffTree(g,x,z,.8,pickA(LEAF,R),R);t.position.y=.6;blockC(x,z,1.6);for(let i=0;i<6;i++)dot(g,pickA(FLOWERS,R),.1,x+(R()-.5)*2,.8,z+(R()-.5)*2)});
  // Café-Terrasse
  for(let i=0;i<5;i++)cafeTable(g,10+(i%3)*4.6,-16+Math.floor(i/3)*4.2,R,R()<.7?(R()<.5?2:1):0);
  box(g,0x7a4a2b,9,.5,.4,15,0,-19.5,true,.1);for(let i=0;i<9;i++)dot(g,pickA(LEAF,R),.25,11+i,.65,-19.5);blockR(9,-20,24,-10);
  // Bänke & Shopper
  [[-6,-6,0],[6,-6,0],[-20,2,0]].forEach(([x,z,r],i)=>{benchS(g,x,z,r);if(i!==1)sitter(g,x-.3,.62,z,r,'senior')});
  flagPole(g,-34,-20,0xe5484d,R,7);flagPole(g,-30,-20,0x3b82f6,R,7);flagPole(g,34,-20,0x4caf50,R,7);flagPole(g,30,-20,0xffd23f,R,7);
  for(let i=0;i<4;i++)bike(g,-33+i*1.1,-2,Math.PI/2,pickA(BRIGHT,R));box(g,0x8a94a6,4.8,.05,.1,-31.4,.4,-2,true,.02);
  balloonsCluster(g,22,1,R,8);stander(g,22.6,1.4,-.4,'adult');
  stander(g,-24,-11,.6,'adult');stander(g,-23,-10.2,-2.4,'senior');stander(g,2,-12,0,'kid','wave');stander(g,2.8,-12.6,-.6,'adult');
  const jug=stander(g,-6,-15,0,'teen');const balls=dyn(new THREE.Group());g.add(balls);for(let i=0;i<3;i++)dot(balls,pickA(BRIGHT,R),.12,0,0,0,false);
  worldAnims.push((dt,t)=>{jug.userData.armR.rotation.x=jug.userData.armL.rotation.x=-1.3+Math.sin(t*6)*.25;balls.children.forEach((b,i)=>{const k=t*2.2+i*2.09;b.position.set(-6+Math.cos(k)*.4,1.9+Math.abs(Math.sin(k))*.9,-14.6)})});
  for(let i=0;i<8;i++)flowerBed(g,-30+i*8.6,-23.2,4,.9,R);
  walker(g,[[-40,4],[-10,-4],[-10,-22],[10,-23],[30,-8],[40,4]],'adult',1.2,0,{bag:true});
  walker(g,[[40,3],[18,-6],[-2,-22],[-30,-10],[-40,3]],'teen',1.3,.4,{bag:true});
  walker(g,[[-30,-22],[30,-22]],'senior',.8,.2,{loop:false,bag:true});walker(g,[[30,-23],[-30,-23]],'adult',1.1,.6,{loop:false,bag:true,dog:0x2b2118});
  for(const x of[-38,-22,22,38])lampS(g,x,6.8);
  // Parkplatz seitlich
  box(g,0x4b5160,34,.05,40,62,0,-8,true,0);paved(45,-28,79,12,true);for(let z=-24;z<=8;z+=4)for(const x of[51,73])box(g,0xffffff,5,.02,.15,x,.06,z,true,0);
  for(let z=-22;z<=6;z+=4){if(R()<.75)carMesh(g,pickA([0xc0392b,0x2563eb,0xf2f2f2,0x14b8a6,0xffb020,0x333b44],R),51,z,Math.PI);if(R()<.75)carMesh(g,pickA([0xc0392b,0x2563eb,0xf2f2f2,0x14b8a6,0xffb020,0x333b44],R),73,z,0)}
  for(const z of[-24,-8,8]){box(g,0x8ccf6a,2,.25,2,62,0,z,true,.1);fluffTree(g,62,z,.7,0x58b85f,R)}
  // Straße vorne
  road(g,14,21);sidewalkStrip(g,21,24,0xd3d6dc);traffic(g,15.8,19.2,4,R,7);
  for(let x=-40;x<=40;x+=13){if(Math.abs(x)<4)continue;cylLo(g,0x6b4a2f,.7,.05,x,0,22.5);fluffTree(g,x,22.5,.75,0x58b85f,R);blockC(x,22.5,1)}
  const bs=new THREE.Group();bs.position.set(-14,0,23);g.add(bs);box(bs,0x3b82f6,5,.2,2,0,3,0,false,.08);[-2,2].forEach(x=>cylLo(bs,0x555b66,.08,3,x,0,0,false));box(bs,0xcfd8e3,4.6,2,.1,0,.9,-.9,true,.04);box(bs,0x9a6a3a,3.6,.12,.5,0,.5,-.4,true,.03);sitter(bs,-.6,.62,-.4,Math.PI,'adult');sitter(bs,.8,.62,-.4,Math.PI,'teen');blockC(-14,23,2.6);
  fill(R,30,[-60,60,27,48],1.6,(x,z)=>treeS(g,x,z,1+R()*.5,R));fill(R,20,[-60,-46,-30,12],1.6,(x,z)=>treeS(g,x,z,1+R()*.5,R));
  fill(R,16,[-50,50,-48,-40],1.6,(x,z)=>treeS(g,x,z,1.3,R));
  flock(g,0,-30,24,7,0x555555,R,18);
  lawn(g,R,500,[-60,60,-48,48]);
}

/* =====================================================================
   5 · Stadion
   ===================================================================== */
function buildStadium(g,R){
  hills(g,R,-110,7,[0x87b890,0x7aab86],12,24,220);
  const SZ=-62;
  const mk=(c,r1,r2,h,y)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,48,1,true),new THREE.MeshStandardMaterial({color:C(c),roughness:.8,side:THREE.DoubleSide,envMapIntensity:.4}));m.position.set(0,y,SZ);m.castShadow=true;m.receiveShadow=true;g.add(m)};
  mk(0xdfe2ea,28,25,12,6);mk(0xe5484d,23,17,7,3.5);mk(0x3b82f6,26.5,24,3,10.5);
  cyl(g,0x46b052,16,.3,0,0,SZ,true);blockC(0,SZ,29);
  for(let i=0;i<36;i++){const a=i/36*Math.PI*2;const x=Math.cos(a)*28.4,z=SZ+Math.sin(a)*28.4;const p=box(g,i%2?0xe5484d:0xffffff,4.6,9.5,.3,x,1.2,z,false,.08);p.rotation.y=-a+Math.PI/2}
  for(const a of[Math.PI/2-.35,Math.PI/2,Math.PI/2+.35]){const x=Math.cos(a)*28.8,z=SZ+Math.sin(a)*28.8;const e=box(g,0x2b2d42,4,4,.4,x,0,z,true,.3);e.rotation.y=-a+Math.PI/2;const s=box(g,0xffd23f,5,1,.4,x,4.4,z+.1,true,.2);s.rotation.y=-a+Math.PI/2}
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2;const x=Math.cos(a)*28.2,z=SZ+Math.sin(a)*28.2;cylLo(g,0xdddddd,.05,3,x,12,z,false);const f=box(g,i%2?0xe5484d:0xffd23f,1,.6,.03,x+.5,14.4,z,true,.01);f.rotation.y=-a}
  for(const [x,z] of[[-30,SZ+22],[30,SZ+22],[-34,SZ-18],[34,SZ-18]]){cyl(g,0x666b75,.3,20,x,0,z);box(g,0x555b66,4,2,.5,x,20,z,false,.1);for(let i=0;i<6;i++)dot(g,bulb(0xfff6d0),.25,x-1.5+(i%3)*1.5,20.6+Math.floor(i/3)*.9,z+.3)}
  // Fanmeile
  standDressing(g,R,'urban');
  plaza(g,-40,-30,40,3,'#e6dccb','#d8ccb6','#c4b69c',null,5);
  foodTruck(g,-22,-12,.3,0xffb020,R);foodTruck(g,22,-12,-.3,0x14b8a6,R);
  for(let i=0;i<3;i++)cafeTable(g,-24+i*3.4,-5,R,i===1?2:1);for(let i=0;i<3;i++)cafeTable(g,18+i*3.4,-5,R,i===0?2:1);
  striped(g,0,-17,6,3,0x3b82f6,R,(t,w,d)=>{for(let i=0;i<6;i++)box(t,i%2?0xe5484d:0xffd23f,.7,.45,.05,-2+i*.8,1.6,d/2,true,.02)});
  stander(g,0,-15.2,0,'adult');
  // Fans
  const team=[0xe5484d,0x3b82f6];
  const fan=(gk,i)=>{const p=personForGroup(gk);p.traverse(n=>{});return p};
  for(let i=0;i<7;i++){const x=-30+R()*60,z=-20+R()*14;if(isFree(x,z,.6)){const s=stander(g,x,z,R()*6,pickA(['adult','teen','sport'],R),R()<.4?'cheer':null);s.children.forEach(c=>{if(c.material&&c.material!==blobMat&&c.position.y>.7&&c.position.y<.9)c.material=M(pickA(team,R))})}}
  for(let i=0;i<6;i++)walker(g,[[-44+i*14,12.5],[-12+i*5,-30]],pickA(['adult','teen','sport'],R),1.4,R(),{loop:false});
  // Wimpelketten & Fahnen
  for(let x=-36;x<36;x+=12)bunting(g,[x,4.5,-1],[x+12,4.5,-1],[0xe5484d,0xffffff,0x3b82f6,0xffd23f],.8);
  for(let x=-36;x<=36;x+=12)cylLo(g,0xcccccc,.07,4.6,x,0,-1,false),blockC(x,-1,.3);
  [-38,38].forEach((x,i)=>flagPole(g,x,-22,team[i],R,8));
  // Riesen-Fußball
  const ball=new THREE.Group();ball.position.set(-34,0,-18);g.add(ball);sph(ball,0xffffff,2,0,2.2,0);for(let i=0;i<10;i++){const a=i*2.4,b=Math.acos(1-2*(i+.5)/10);dot(ball,0x222222,.55,Math.sin(b)*Math.cos(a)*1.85,2.2+Math.cos(b)*1.85,Math.sin(b)*Math.sin(a)*1.85)}cyl(ball,0x9aa0a8,1.3,.4,0,0,0);blockC(-34,-18,2.3);
  // Kassenhäuschen
  [-10,10].forEach(x=>{box(g,0xffffff,3,2.6,2.4,x,0,-22,false,.25);box(g,0xe5484d,3.4,.4,2.8,x,2.6,-22,true,.1);box(g,winMat,1.6,.8,.1,x,1.2,-20.8,true,.04);blockC(x,-22,2)});
  // Parkplatz links
  box(g,0x4b5160,30,.05,40,-58,0,-10,true,0);paved(-73,-30,-43,10,true);
  for(let z=-26;z<=6;z+=4){if(R()<.8)carMesh(g,pickA([0xc0392b,0x2563eb,0xf2f2f2,0x14b8a6,0xffb020],R),-50,z,0);if(R()<.8)carMesh(g,pickA([0xc0392b,0x2563eb,0xf2f2f2,0x14b8a6,0xffb020],R),-66,z,Math.PI)}
  for(const x of[-30,-18,18,30])lampS(g,x,6.8);
  // Straße vorne mit Bus
  road(g,14,21);sidewalkStrip(g,21,24,0xd3d6dc);traffic(g,15.8,19.2,3,R,6);
  fill(R,30,[-60,60,25,48],1.6,(x,z)=>treeS(g,x,z,1+R()*.5,R));fill(R,20,[42,62,-40,10],1.6,(x,z)=>treeS(g,x,z,1.1+R()*.4,R));
  fill(R,8,[-40,40,-1,6],.9,(x,z)=>bushL(g,x,z,.5,R));
  flock(g,0,SZ,26,6,0x555555,R,24);
  lawn(g,R,600,[-60,60,-60,48]);
}

/* =====================================================================
   6 · Innenstadt
   ===================================================================== */
function shopFront(g,x,z,w,h,col,awn,R,sign){
  const b=new THREE.Group();b.userData.keep=true;b.position.set(x,0,z);g.add(b);
  const t=winTex().clone();t.needsUpdate=true;t.repeat.set(Math.max(1,Math.round(w/4)),Math.max(1,Math.round((h-4)/3.4)));
  const m=new THREE.MeshStandardMaterial({map:t,color:C(col),roughness:.7,envMapIntensity:.4});
  box(b,col,w,4,4,0,0,0,false,.12);box(b,m,w,h-4,4,0,4,0,false,.12);box(b,0x8a5a3a,w+.3,.4,4.3,0,h,0,true,.1);
  box(b,winMat,w*.62,2.2,.1,-w*.1,.6,2.02,true,.04);box(b,0x7a4a2b,1,2.6,.1,w*.36,.1,2.02,true,.04);
  for(let k=0;k<Math.round(w/.7);k++){const s=box(b,k%2?0xffffff:awn,.7,.1,1.6,-w/2+.35+k*.7,3.2,2.6,true,.02);s.rotation.x=-.32}
  box(b,sign||awn,w*.5,.7,.15,0,3.8,2.1,true,.06);
  for(let k=0;k<Math.max(1,Math.round(w/4));k++){const ax=-w/2+2+k*4;box(b,0x8a5a3a,1.4,.2,.35,ax,4.9,2.18,true,.04);for(let i=0;i<5;i++)dot(b,pickA(FLOWERS,R),.09,ax-.5+i*.25,5.15,2.3)}
  blockC(x,z,Math.max(w,4)*.6);return b;
}
function buildCity(g,R){
  // Fußgängerzone
  plaza(g,-60,-20.5,60,7.5,'#d9c6a8','#cdb898','#a8957a','cobble',5);
  const cols=[0xf4e1c1,0xdbe7f3,0xf3d0c8,0xd8ead4,0xfff0c2,0xe6d8f0],aw=[0xe5484d,0x14b8a6,0x3b82f6,0xffb020,0x4caf50,0xa855f7];
  let x=-46;while(x<46){const w=7+Math.round(R()*4);shopFront(g,x+w/2,-23,w,8+R()*8,pickA(cols,R),pickA(aw,R),R);x+=w+.3}
  blockR(-60,-26,60,-20.6);
  // Hochhäuser dahinter
  const cv=document.createElement('canvas');cv.width=64;cv.height=128;const c2=cv.getContext('2d');c2.fillStyle='#cdd6e2';c2.fillRect(0,0,64,128);for(let r=0;r<8;r++)for(let c=0;c<4;c++){c2.fillStyle=R()<.25?'#ffe9a0':'#5a7ea3';c2.fillRect(5+c*15,5+r*15,10,9)}
  const baseTex=new THREE.CanvasTexture(cv);baseTex.wrapS=baseTex.wrapT=THREE.RepeatWrapping;baseTex.encoding=THREE.sRGBEncoding;
  const layer=(z0,n,hMin,hMax,spread,tint)=>{for(let i=0;i<n;i++){const w=7+R()*5,h=hMin+R()*(hMax-hMin),d=8,t=baseTex.clone();t.needsUpdate=true;t.repeat.set(Math.round(w/3),Math.round(h/3.5));const m=new THREE.MeshStandardMaterial({map:t,roughness:.6,color:C(tint||pickA([0xffffff,0xf4e6d6,0xdbe7f3],R)),envMapIntensity:.7});const xx=(i/(n-1)-.5)*spread+(R()-.5)*3;box(g,m,w,h,d,xx,0,z0-R()*8,false,.5)}};
  layer(-40,12,22,44,110);layer(-75,16,30,70,200,0xb9c6d8);
  standDressing(g,R,'urban');
  // Café-Terrasse & Leben
  for(let i=0;i<6;i++)cafeTable(g,-30+(i%3)*4.2,-15+Math.floor(i/3)*4,R,R()<.75?2:1);
  for(const tx of[-38,-18,-6,22,34]){cylLo(g,0x6b4a2f,.8,.06,tx,0,-8);for(let i=0;i<8;i++){const a=i*Math.PI/4;box(g,0x3d4452,.4,.07,.08,tx+Math.cos(a)*.75,0,-8+Math.sin(a)*.75,true,.01).rotation.y=-a}treeS(g,tx,-8,.85,R,'fluff')}
  [[-12,-14],[12,-14]].forEach(([bx,bz])=>{benchS(g,bx,bz,0);sitter(g,bx-.3,.62,bz,0)});
  stander(g,-2,-11,.5,'adult');stander(g,-1.2,-10.4,-2.6,'adult');stander(g,32,-4,0,'kid','wave');stander(g,32.8,-4.6,-.8,'senior');stander(g,-40,-4,1,'teen');stander(g,-39.2,-4.4,-1.8,'teen');
  // Kiosk
  const k=new THREE.Group();k.position.set(16,0,-13);g.add(k);cyl(k,0x2f6f4f,1.6,2.6,0,0,0);cone(k,0x2f6f4f,2,1.2,0,2.6,0);dot(k,0xffd23f,.25,0,4,0,false);box(k,winMat,1.6,.8,.1,0,1.2,1.55,true,.04);for(let i=0;i<5;i++)box(k,pickA([0xffffff,0xffd23f,0xe5484d],R),.32,.42,.05,-.8+i*.4,2,1.58,true,.01);blockC(16,-13,2);
  // Straßenmusiker
  const mu=stander(g,26,-14,-.3,'teen');const gt=new THREE.Group();gt.position.set(0,.85,.3);gt.rotation.z=.7;mu.add(gt);eLo(gt,0xc68642,.45,.55,.15,0,0,0);box(gt,0x5a3825,.08,.7,.05,0,.55,0,true,.01);
  cylLo(g,0x333,.3,.3,26.6,0,-13,false);worldAnims.push((dt,t)=>{mu.userData.armR.rotation.x=-1+Math.sin(t*9)*.25;mu.userData.armL.rotation.x=-1.2});
  // Tauben
  for(let i=0;i<6;i++){const p=dyn(new THREE.Group());eLo(p,0x8a94a6,.3,.22,.42,0,.18,0,false);dot(p,0x6a7486,.1,0,.32,.16);dot(p,0x7ab08a,.06,0,.26,.12);g.add(p);const px=4+R()*8,pz=-10+R()*6,o=R()*6;worldAnims.push((dt,t)=>{const k=Math.max(0,Math.sin(t*3+o));p.position.set(px+Math.sin(t*.3+o),k*.05,pz+Math.cos(t*.25+o)*.6);p.rotation.x=Math.sin(t*6+o)>.7?.5:0;p.rotation.y=t*.3+o})}
  for(let i=0;i<3;i++)bike(g,-46+i*1.1,-12,Math.PI/2,pickA(BRIGHT,R));
  flowerBed(g,-2,-16,4,1.2,R);pot(g,-44,-18,R,1.2);pot(g,44,-18,R,1.2);pot(g,8,-18.5,R);
  for(let i=0;i<6;i++)walker(g,[[-55+R()*10,3+R()*3],[-20+R()*40,-17+R()*4],[45+R()*10,2+R()*3]],pickA(['adult','teen','senior','tourist'],R),1+R()*.5,R(),{loop:false,bag:R()<.5,dog:R()<.2?0xc68642:0});
  for(const lx of[-40,-24,24,40])lantern2(g,lx,6.8);
  for(let lx=-44;lx<44;lx+=11)fairy(g,[lx,6,-20.6],[lx+11,6,-20.6],[0xffd28a,0xffb36b],1.2);
  // Straße hinter der Kamera
  road(g,14,21);sidewalkStrip(g,21,25,0xc9cdd4);traffic(g,15.8,19.2,5,R,7);
  const bs=new THREE.Group();bs.position.set(-14,0,22.6);g.add(bs);box(bs,0x3b82f6,5,.2,2,0,3,0,false,.08);[-2,2].forEach(xx=>cylLo(bs,0x555b66,.08,3,xx,0,0,false));box(bs,0xcfd8e3,4.6,2,.1,0,.9,.9,true,.04);sitter(bs,-.5,.62,.3,0,'senior');blockC(-14,22.6,2.6);
  let xx=-50;while(xx<50){const w=8+Math.round(R()*4);const s=shopFront(g,xx+w/2,29,w,9+R()*10,pickA(cols,R),pickA(aw,R),R);s.rotation.y=Math.PI;xx+=w+.3}
  for(let tx=-44;tx<=44;tx+=12)if(Math.abs(tx)>4){cylLo(g,0x6b4a2f,.7,.06,tx,0,12.9);fluffTree(g,tx,12.9,.7,0x58b85f,R);blockC(tx,12.9,1)}
  flock(g,0,-10,22,5,0x6a7486,R,14);
}

/* =====================================================================
   7 · Jahrmarkt
   ===================================================================== */
function buildFair(g,R){
  hills(g,R,-100,7,[0x8cc08a,0x7fb48a],12,22,220);
  patches(g,R,30,[-60,60,-35,35],LAWN);
  // Trampelpfade
  pathLine(g,[[-45,5],[-25,-2],[-5,-6],[15,-6],[35,-1],[50,4]],3,0xd8c29a);pathLine(g,[[-5,-6],[-8,-24]],2.6,0xd8c29a);pathLine(g,[[15,-6],[18,-12]],2.6,0xd8c29a);
  // Riesenrad
  const wheel=dyn(new THREE.Group());wheel.position.set(18,10,-22);g.add(wheel);
  const ring=new THREE.Mesh(G_TORUS,M(0xe5484d));ring.scale.set(8.5,8.5,8);ring.castShadow=true;wheel.add(ring);const ring2=new THREE.Mesh(G_TORUS,M(0xffffff));ring2.scale.set(4,4,6);wheel.add(ring2);
  const gond=[];for(let i=0;i<12;i++){const a=i*Math.PI/6;const sp=box(wheel,0xe9e9ef,.12,8.5,.12,0,-4.25,0,true,.04);sp.rotation.z=a;dot(wheel,bulb(0xffd28a),.14,Math.sin(a)*8.5,Math.cos(a)*8.5,.3);
    const gp=new THREE.Group();gp.position.set(Math.sin(a)*8.5,Math.cos(a)*8.5,0);box(gp,pickA(BRIGHT,R),1.4,1.1,1.4,0,-1.4,0,false,.3);box(gp,0xffffff,1.5,.12,1.5,0,-.35,0,true,.04);cylLo(gp,0xeeeeee,.03,.6,0,-.4,0);wheel.add(gp);gond.push(gp)}
  [-1,1].forEach(s=>{rod(g,0x666b75,[18+s*3.4,0,-22],[18,10,-22],.25)});box(g,0x8a94a6,7,.6,4,18,0,-22,true,.1);blockC(18,-22,4.5);
  worldAnims.push((dt,t)=>{wheel.rotation.z=-t*.15;gond.forEach(gp=>gp.rotation.z=t*.15)});
  // Karussell
  const car=new THREE.Group();car.position.set(-16,0,-13);g.add(car);cyl(car,0xe9e9ef,4.4,.45,0,0,0);
  const spin=dyn(new THREE.Group());car.add(spin);cyl(spin,0xffd23f,.4,3.8,0,.45,0);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const h=new THREE.Group();h.position.set(Math.sin(a)*3.1,0,Math.cos(a)*3.1);h.rotation.y=a+Math.PI/2;cylLo(h,0xd8c060,.05,3.3,0,.5,0,true);ell(h,pickA([0xffffff,0xf4a261,0xe5484d,0x8ad8ff],R),.5,.75,1.4,0,1.3,0);sph(h,0xffffff,.3,0,1.9,.6);if(i%2){const k=personForGroup('kid');hideBlob(k);k.userData.legL.rotation.x=k.userData.legR.rotation.x=-.6;k.userData.legL.rotation.z=-.5;k.userData.legR.rotation.z=.5;k.position.set(0,1.55-.42*k.scale.x,-.1);h.add(k);AMB.push(k)}h.userData.o=i;spin.add(h)}
  cone(car,0xe5484d,5.2,1.8,0,4.2,0);for(let i=0;i<16;i++){const a=i/16*Math.PI*2;add(car,G_CONE,i%2?0xffffff:0xe5484d,.7,.4,.08,Math.cos(a)*5.1,4.05,Math.sin(a)*5.1,true).rotation.set(Math.PI,-a+Math.PI/2,0);dot(car,bulb(i%2?0xffd28a:0xff8aa8),.12,Math.cos(a)*4.9,4.2,Math.sin(a)*4.9)}
  cone(car,0xffd23f,1.2,1,0,5.9,0);dot(car,bulb(0xfff0b0),.3,0,7,0);blockC(-16,-13,5);
  worldAnims.push((dt,t)=>{spin.rotation.y=t*.6;spin.children.forEach(h=>{if(h.userData.o!==undefined)h.position.y=Math.sin(t*2+h.userData.o)*.25})});
  standDressing(g,R,'green');
  // Buden
  striped(g,-30,-3,4,3,0xe5484d,R,(t,w,d)=>{for(let i=0;i<5;i++)eLo(t,0xffb6d9,.55,.5,.55,-1.4+i*.7,1.5,.4)});stander(g,-30,-4.4,0,'adult');
  striped(g,-27,-20,5,3,0x3b82f6,R,(t,w,d)=>{const ducks=dyn(new THREE.Group());t.add(ducks);box(t,0x5bb8e8,4,.2,.8,0,1,.8,true,.05);for(let i=0;i<6;i++){const dd=new THREE.Group();ell(dd,0xffd23f,.3,.25,.4,0,0,0);dot(dd,0xffd23f,.12,0,.18,.15);dot(dd,0xff8a3d,.05,0,.18,.27);dd.userData.o=i;ducks.add(dd)}worldAnims.push((dt,tt)=>ducks.children.forEach(dd=>{const k=((tt*.3+dd.userData.o/6)%1);dd.position.set(-1.8+k*3.6,1.3,.8)}));for(let i=0;i<5;i++)dot(t,pickA(BRIGHT,R),.22,-1.6+i*.8,2.1,-.8)});stander(g,-27,-21.4,0,'teen');
  striped(g,33,-6,4.5,3,0x4caf50,R,(t,w,d)=>{for(let i=0;i<4;i++){cylLo(t,0xffe9a8,.15,.3,-1.3+i*.85,1.1,.5,false);eLo(t,0xffd23f,.3,.4,.3,-1.3+i*.85,1.6,.5)}});stander(g,33,-7.4,0,'adult');
  striped(g,36,-18,4,3,0xa855f7,R,(t,w,d)=>{for(let i=0;i<3;i++)for(let j=0;j<2;j++)eLo(t,pickA([0xff8ac2,0x8ad8ff,0xffd23f],R),.5,.6,.5,-1+i,1.6+j*.65,-.6,false)});
  foodTruck(g,4,-18,0,0xff7ab8,R);
  // Heuballen & Sitzgruppen
  [[-6,-1,0],[-4.4,-1.8,1.2],[10,-1.5,.2],[26,-12,1.1]].forEach(([a,b,r])=>hayBale(g,a,b,r));sitter(g,-6.2,.8,-1,0,'teen');sitter(g,10,.8,-1.5,.2,'kid');
  for(let i=0;i<3;i++)cafeTable(g,-36+i*3.6,-12,R,i!==1?2:1);
  balloonsCluster(g,22,1.5,R,9);stander(g,22.6,1.8,-.3,'senior');
  // Lichterketten über den Wegen
  const poles=[[-40,4],[-26,-6],[-12,-9],[2,-10],[12,-3],[28,-2],[42,2],[-4,-22],[18,-12]];poles.forEach(([a,b])=>{cylLo(g,0x5a4a3a,.1,5.5,a,0,b,false);blockC(a,b,.3)});
  [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[2,7],[4,8],[3,8]].forEach(([a,b])=>fairy(g,[poles[a][0],5.4,poles[a][1]],[poles[b][0],5.4,poles[b][1]],[0xff8aa8,0xffd28a,0x8ad8ff,0xa8f08a,0xffd28a],.9));
  for(let i=0;i<4;i++)bunting(g,[-44+i*22,4,6.5],[-22+i*22,4,6.5],[0xe5484d,0xffd23f,0x3b82f6,0x4caf50,0xff7ab8],.5);
  // Menschen
  const mainPath=[[-45,5],[-25,-2],[-5,-6],[15,-6],[35,-1],[50,4]];
  for(let i=0;i<7;i++)walker(g,i%2?mainPath.slice().reverse():mainPath,pickA(['adult','teen','kid','senior','tourist'],R),1+R()*.4,i/7,{loop:false,balloon:R()<.35});
  walker(g,[[-5,-6],[-8,-24]],'adult',.9,.3,{loop:false});
  // Vordergrund
  road(g,15,21);sidewalkStrip(g,21,23.5,0xd3d6dc);traffic(g,16.6,19.4,2,R,5);
  for(let i=0;i<6;i++){const xx=-36+i*12;if(Math.abs(xx)<5)continue;hayBale(g,xx,13.6,R())}
  fill(R,28,[-60,60,25,48],1.6,(x,z)=>treeS(g,x,z,1+R()*.5,R));
  fill(R,24,[-60,-42,-40,14],1.6,(x,z)=>treeS(g,x,z,1.1+R()*.5,R));fill(R,24,[42,60,-40,14],1.6,(x,z)=>treeS(g,x,z,1.1+R()*.5,R));
  fill(R,22,[-42,42,-45,-30],1.6,(x,z)=>treeS(g,x,z,1.2+R()*.5,R));
  flock(g,0,-25,26,5,0x3a3a3a,R);
  lawn(g,R,700,[-60,60,-45,48]);
}

/* ---------- Statische Teile zusammenfassen (viel weniger Draw-Calls) ---------- */
function bakeStatic(root){
  root.updateMatrixWorld(true);
  const buckets=new Map(),kill=[],bb=new THREE.Box3(),sz=new THREE.Vector3();
  root.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o===groundMesh)return;
    for(let p=o;p&&p!==root;p=p.parent)if(p.userData.dyn||p.userData.keep)return;
    const m=o.material;if(Array.isArray(m)||m.transparent||!o.geometry.attributes.normal)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);bb.getSize(sz);
    if(sz.y>2&&Math.min(sz.x,sz.z)>1.2&&sz.x<110&&sz.z<110)return; // bleibt einzeln (Durchsicht-Effekt)
    const k=m.uuid+'|'+o.castShadow;let b=buckets.get(k);if(!b){b={m,cs:o.castShadow,list:[],nv:0,ni:0};buckets.set(k,b)}
    const g=o.geometry,nv=g.attributes.position.count;b.list.push(o);b.nv+=nv;b.ni+=g.index?g.index.count:nv;kill.push(o);
  });
  const nm=new THREE.Matrix3(),v=new THREE.Vector3();
  for(const b of buckets.values()){
    if(b.list.length<2){kill.splice(kill.indexOf(b.list[0]),1);continue}
    const P=new Float32Array(b.nv*3),N=new Float32Array(b.nv*3),U=new Float32Array(b.nv*2),I=new Uint32Array(b.ni);let vo=0,io=0;
    for(const o of b.list){
      const g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,n=pa.count;nm.getNormalMatrix(o.matrixWorld);
      for(let i=0;i<n;i++){v.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);P[(vo+i)*3]=v.x;P[(vo+i)*3+1]=v.y;P[(vo+i)*3+2]=v.z;v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();N[(vo+i)*3]=v.x;N[(vo+i)*3+1]=v.y;N[(vo+i)*3+2]=v.z;if(ua){U[(vo+i)*2]=ua.getX(i);U[(vo+i)*2+1]=ua.getY(i)}}
      if(g.index){const ix=g.index.array;for(let i=0;i<ix.length;i++)I[io+i]=ix[i]+vo;io+=ix.length}else{for(let i=0;i<n;i++)I[io+i]=vo+i;io+=n}
      vo+=n;
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));geo.setAttribute('uv',new THREE.BufferAttribute(U,2));geo.setIndex(new THREE.BufferAttribute(I,1));geo.computeBoundingSphere();
    const mesh=new THREE.Mesh(geo,b.m);mesh.castShadow=b.cs;mesh.receiveShadow=true;mesh.userData.noFade=true;root.add(mesh);
  }
  for(const o of kill)if(o.parent)o.parent.remove(o);
}

/* =====================================================================
   Kulissen rund ums Level: Ring aus Details + gemalte Silhouetten + Dunst
   ===================================================================== */
function instanced(g,geo,col,list,shadow){
  if(!list.length)return;const m=new THREE.InstancedMesh(geo,M(col),list.length);const o=new THREE.Object3D();
  list.forEach((t,i)=>{o.position.set(t[0],t[1],t[2]);o.scale.set(t[3],t[4],t[5]);o.rotation.set(0,t[6]||0,0);o.updateMatrix();m.setMatrixAt(i,o.matrix)});
  m.castShadow=!!shadow;m.receiveShadow=true;m.frustumCulled=false;m.userData.noFade=true;g.add(m);return m;
}
const ringPos=(R,r0,r1,arc0,arc1)=>{const a=arc0+R()*(arc1-arc0),r=r0+R()*(r1-r0);return [Math.cos(a)*r,Math.sin(a)*r]};
// 1) dichter Baumring (Kulisse)
function treeWall(g,R,r0,r1,n,arc,cols,pal){
  const crowns=[],trunks=[],pines=[];cols=cols||[0x4f9e4a,0x5aa852,0x3f8f45,0x6cbf5e];const byCol={};
  for(let i=0;i<n;i++){const [x,z]=ringPos(R,r0,r1,arc?arc[0]:0,arc?arc[1]:Math.PI*2);if(!isFree(x,z,1.5))continue;const s=1.2+R()*1.1;
    if(pal){pines.push([x,0,z,s,s,s,R()*6]);continue}
    if(R()<.3){pines.push([x,0,z,s,s*1.2,s,R()*6]);continue}
    trunks.push([x,s*1.2,z,.35*s,2.4*s,.35*s]);const c=pickA(cols,R);(byCol[c]=byCol[c]||[]).push([x,s*3,z,3.4*s,3*s,3.4*s],[x+.8*s,s*2.5,z+.5*s,2.4*s,2.2*s,2.4*s])}
  instanced(g,G_CYLLO,0x7a5230,trunks,false);for(const c in byCol)instanced(g,G_LO,+c,byCol[c],false);
  if(pal){const tr=[],lf=[];pines.forEach(p=>{tr.push([p[0],p[3]*2.6,p[2],.3*p[3],5.2*p[3],.3*p[3]]);for(let k=0;k<6;k++){const a=k/6*Math.PI*2;lf.push([p[0]+Math.cos(a)*1.2*p[3],5.1*p[3],p[2]+Math.sin(a)*1.2*p[3],2.6*p[3],.25*p[3],1*p[3],-a])}});instanced(g,G_CYLLO,0x9a6a3a,tr);instanced(g,G_LO,0x3aa85a,lf)}
  else{const cn=[],tr=[];pines.forEach(p=>{tr.push([p[0],.6*p[3],p[2],.3*p[3],1.2*p[3],.3*p[3]]);cn.push([p[0],1.2*p[3]+1.6*p[4],p[2],2.6*p[3],3.2*p[4],2.6*p[3]],[p[0],1.2*p[3]+3.4*p[4],p[2],1.8*p[3],2.4*p[4],1.8*p[3]])});instanced(g,G_CYLLO,0x7a5230,tr);instanced(g,G_CONE,0x2f7d4a,cn)}
}
// Häuserdächer zwischen den Bäumen
function houseWall(g,R,r0,r1,n,arc){
  const walls={},roofs={};const wc=[0xf6dcb8,0xdbeaf7,0xf5cfcf,0xd2ecd4,0xfff0b8],rc=[0xc0603f,0x4f6288,0x8a5232];
  for(let i=0;i<n;i++){const [x,z]=ringPos(R,r0,r1,arc[0],arc[1]);if(!isFree(x,z,4))continue;blockC(x,z,4);const w=5+R()*3,h=3+R()*2,ry=Math.atan2(-x,-z);
    const a=pickA(wc,R),b=pickA(rc,R);(walls[a]=walls[a]||[]).push([x,h/2,z,w,h,w*.85,ry]);(roofs[b]=roofs[b]||[]).push([x,h+1.1,z,w*1.25,2.2,w*1.1,ry])}
  for(const c in walls)instanced(g,G_BOX1||G_CYLLO,+c,walls[c]);for(const c in roofs)instanced(g,G_PYR,+c,roofs[c]);
}
// Stadt-Silhouette (Hochhäuser)
function skyline(g,R,r0,r1,n,arc,hMin,hMax,cols){
  const by={};cols=cols||[0xb9c6d8,0xc8d2e0,0xa9b8cc,0xd6dde8];
  for(let i=0;i<n;i++){const [x,z]=ringPos(R,r0,r1,arc[0],arc[1]);const w=6+R()*8,h=hMin+R()*(hMax-hMin),c=pickA(cols,R);(by[c]=by[c]||[]).push([x,h/2,z,w,h,w*.9,R()*3])}
  for(const c in by)instanced(g,G_BOX1,+c,by[c]);
}
// Wald-Silhouetten in Schichten (Parallax)
function forestLayers(g,R,layers,arc){
  layers.forEach(([r,col,sz])=>{const l=[];const n=Math.round(r*.55);for(let i=0;i<n;i++){const a=arc[0]+(i+R()*.6)/n*(arc[1]-arc[0]),rr=r+R()*8;const s=sz*(.7+R()*.6);l.push([Math.cos(a)*rr,s*.45,Math.sin(a)*rr,s*1.6,s*1.4,s*1.6])}instanced(g,G_LO,col,l)});
}
function mountains(g,R,r,n,arc){
  const m=[],snow=[];for(let i=0;i<n;i++){const a=arc[0]+(i+R()*.5)/n*(arc[1]-arc[0]),h=35+R()*40,w=40+R()*40;const x=Math.cos(a)*r,z=Math.sin(a)*r;m.push([x,h/2,z,w,h,w,R()*3]);snow.push([x,h*.86,z,w*.3,h*.3,w*.3,0])}
  instanced(g,G_CONE,0x8fa3b8,m);instanced(g,G_CONE,0xf4f8fc,snow);
}
let G_BOX1=null;
function backdrop(g,R,idx){
  if(!G_BOX1)G_BOX1=mkShared(new THREE.BoxGeometry(1,1,1));
  const ALL=[0,Math.PI*2],FAR=[-Math.PI*.92,-Math.PI*.08]; // FAR = hinter dem Stand (negative z)
  const fogs=[[55,185],[55,185],[50,180],[70,240],[60,200],[60,200],[60,210],[55,190]];
  backdrop.fog=fogs[idx];
  if(idx===0){treeWall(g,R,64,80,150);houseWall(g,R,58,70,10,[Math.PI*.1,Math.PI*.9]);forestLayers(g,R,[[100,0x5b9a62,9],[125,0x6fa878,12]],ALL);mountains(g,R,190,7,[-Math.PI*.95,-Math.PI*.05])}
  else if(idx===1){treeWall(g,R,62,80,170);forestLayers(g,R,[[100,0x5b9a62,9],[125,0x77ae80,12]],ALL);mountains(g,R,200,6,[-Math.PI*.9,-Math.PI*.1])}
  else if(idx===2){treeWall(g,R,62,82,200);forestLayers(g,R,[[100,0x4f9058,10]],ALL);skyline(g,R,130,150,26,FAR,25,60)}
  else if(idx===3){treeWall(g,R,60,78,90,[Math.PI*.05,Math.PI*.95],null,true);skyline(g,R,95,115,14,[Math.PI*.1,Math.PI*.45],12,30,[0xfff3e0,0xffe8d0,0xe8f4ff]);skyline(g,R,95,115,14,[Math.PI*.55,Math.PI*.9],12,30,[0xfff3e0,0xffe8d0,0xe8f4ff]);
    const isl=[];for(let i=0;i<4;i++)isl.push([-80+i*55+R()*20,-2,-150-R()*40,30+R()*25,10+R()*8,18,0]);instanced(g,G_LO,0x6aa070,isl)}
  else if(idx===4){treeWall(g,R,62,76,90);skyline(g,R,85,105,40,ALL,14,40);skyline(g,R,120,145,40,ALL,30,70,[0xa9b8cc,0xb9c6d8])}
  else if(idx===5){treeWall(g,R,64,78,90);skyline(g,R,95,115,34,ALL,14,38);skyline(g,R,130,150,30,FAR,30,60,[0xa9b8cc,0xb9c6d8])}
  else if(idx===6){skyline(g,R,55,75,60,ALL,18,50,[0xd8cfc0,0xcdb8a6,0xb9c6d8,0xe0d4c4]);skyline(g,R,90,120,60,ALL,30,80)}
  else{treeWall(g,R,62,80,160);forestLayers(g,R,[[100,0x5b9a62,9]],ALL);skyline(g,R,130,150,20,FAR,20,45);mountains(g,R,200,6,[Math.PI*.1,Math.PI*.9])}
}
