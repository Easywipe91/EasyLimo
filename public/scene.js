'use strict';
/* ===== 3D-Szene (Three.js r128) – weicher Pixar-Look, dynamisches Licht ===== */
const SC={making:false,serving:false,shift:0,standW:3.8,onThunder:null,lowQ:(innerWidth<700)};
let renderer,scene,camera,sun,hemi,skyMesh,skyU,cloudG,worldG,standG,crowdG,fxG,rainObj=null,snowObj=null,groundMesh=null,lantern=null;
let envScene,pmrem,envRT=null,envKey='',envU=-9;
let worldAnims=[],standAnims=[],bubbles=[],signCtx=null,signTex=null,signData={},clouds=[];
let weatherKey='sunny',timeU=.3,flash=0,flashT=9,lastApplied=-9,duskF=0,simT=0;
const cam={az:.3,pol:1.05,r:24,tx:0,ty:1.6,tz:3.5};

const C=h=>new THREE.Color(h).convertSRGBToLinear();
const clamp01=v=>Math.max(0,Math.min(1,v));
const smooth=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t)};
const mkShared=g=>{g.userData.shared=true;return g};

/* ---------- Geometrien ---------- */
const G_CYL=mkShared(new THREE.CylinderGeometry(.5,.5,1,22));
const G_SPH=mkShared(new THREE.SphereGeometry(.5,26,18));
const G_CONE=mkShared(new THREE.ConeGeometry(.5,1,22));
const G_PYR=(()=>{const g=new THREE.ConeGeometry(.7071,1,4,1).toNonIndexed();g.rotateY(Math.PI/4);g.computeVertexNormals();return mkShared(g)})();
const G_TORUS=mkShared(new THREE.TorusGeometry(1,.03,10,64));
const G_CIRC=mkShared((()=>{const g=new THREE.CircleGeometry(.5,20);g.rotateX(-Math.PI/2);return g})());
const G_PLANE=mkShared(new THREE.PlaneGeometry(1,1));
const rcache={};
function rbox(w,h,d,r){
  r=Math.min(r,w/2-1e-3,h/2-1e-3,d/2-1e-3);if(r<.004)r=0;
  const key=[w,h,d,r].map(v=>v.toFixed(3)).join();if(rcache[key])return rcache[key];
  const S=8,g=new THREE.BoxGeometry(w,h,d,S,S,S);
  if(r>0){
    const p=g.attributes.position,n=g.attributes.normal,hx=w/2-r,hy=h/2-r,hz=d/2-r;
    const T=(v,H)=>{const i=Math.round((v+H)/(2*H)*S),a=[-H,-H+.3*r,-H+.65*r,-H+r,0,H-r,H-.65*r,H-.3*r,H];return a[i]};
    for(let i=0;i<p.count;i++){
      const x=T(p.getX(i),w/2),y=T(p.getY(i),h/2),z=T(p.getZ(i),d/2);
      const cx=Math.max(-hx,Math.min(hx,x)),cy=Math.max(-hy,Math.min(hy,y)),cz=Math.max(-hz,Math.min(hz,z));
      let dx=x-cx,dy=y-cy,dz=z-cz;const l=Math.hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l;
      p.setXYZ(i,cx+dx*r,cy+dy*r,cz+dz*r);n.setXYZ(i,dx,dy,dz);
    }
  }
  mkShared(g);rcache[key]=g;return g;
}

/* ---------- Materialien ---------- */
const matCache={};
function M(c,rough,metal){
  const k=c+'|'+rough+'|'+metal;let m=matCache[k];
  if(!m){m=new THREE.MeshStandardMaterial({color:C(c),roughness:rough==null?.68:rough,metalness:metal||0,envMapIntensity:.45});m.userData.cached=true;matCache[k]=m}
  return m;
}
const lampMat=new THREE.MeshStandardMaterial({color:C(0xfff2c0),emissive:C(0xffc870),emissiveIntensity:0,roughness:.4});lampMat.userData.cached=true;
const blobMat=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.2,depthWrite:false});blobMat.userData.cached=true;

function add(p,geo,c,sx,sy,sz,x,y,z,noShadow){
  const m=new THREE.Mesh(geo,typeof c==='number'?M(c):c);
  m.scale.set(sx,sy,sz);m.position.set(x,y,z);m.castShadow=!noShadow;m.receiveShadow=true;p.add(m);return m;
}
function box(p,c,w,h,d,x,y,z,ns,r){
  const m=new THREE.Mesh(rbox(w,h,d,r==null?Math.min(.14,Math.min(w,h,d)*.3):r),typeof c==='number'?M(c):c);
  m.position.set(x,y+h/2,z);m.castShadow=!ns;m.receiveShadow=true;p.add(m);return m;
}
const cyl=(p,c,r,h,x,y,z,ns)=>add(p,G_CYL,c,r*2,h,r*2,x,y+h/2,z,ns);
const cone=(p,c,r,h,x,y,z,ns)=>add(p,G_CONE,c,r*2,h,r*2,x,y+h/2,z,ns);
const pyr=(p,c,w,h,d,x,y,z)=>add(p,G_PYR,c,w,h,d,x,y+h/2,z);
const sph=(p,c,r,x,y,z,ns)=>add(p,G_SPH,c,r*2,r*2,r*2,x,y,z,ns);
const ell=(p,c,sx,sy,sz,x,y,z,ns)=>add(p,G_SPH,c,sx,sy,sz,x,y,z,ns);
function disposeTree(o){o.traverse(n=>{if(n.geometry&&!n.geometry.userData.shared)n.geometry.dispose();if(n.material){const ms=Array.isArray(n.material)?n.material:[n.material];ms.forEach(m=>{if(!m.userData.cached){if(m.map)m.map.dispose();m.dispose()}})}})}
function clearGroup(g){while(g.children.length){const c=g.children[0];g.remove(c);disposeTree(c)}}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const pickA=(a,r)=>a[Math.floor((r||Math.random)()*a.length)];

/* ---------- Personen (Pixar-Stil) ---------- */
function makePerson(o){
  const g=new THREE.Group(),s=o.scale||1,hs=o.head||1,skin=o.skin||0xf1c27d,hr=.27*hs,hy=1.12+hr*.95;
  const mkLeg=x=>{const p=new THREE.Group();p.position.set(x,.46,0);cyl(p,o.legs||0x3d4a6b,.08,.36,0,-.36,0,true);ell(p,o.shoe||0x3a2f2c,.2,.12,.32,0,-.42,.05,true);g.add(p);return p};
  const mkArm=x=>{const p=new THREE.Group();p.position.set(x,1.02,0);cyl(p,o.body,.06,.3,0,-.3,0,true);sph(p,skin,.07,0,-.33,0,true);g.add(p);return p};
  g.userData.legL=mkLeg(-.1);g.userData.legR=mkLeg(.1);g.userData.armL=mkArm(-.27);g.userData.armR=mkArm(.27);
  ell(g,o.body,.56,.66,.42,0,.8,0);
  ell(g,o.legs||0x3d4a6b,.5,.3,.38,0,.55,0,true);
  ell(g,skin,.54*hs,.54*hs,.5*hs,0,hy,0);
  // Gesicht
  for(const sx of[-1,1]){ell(g,0xffffff,.115*hs,.13*hs,.06,sx*.095*hs,hy+.03*hs,hr*.86,true);sph(g,0x2b2118,.032*hs,sx*.095*hs,hy+.03*hs,hr*.86+.03,true);sph(g,0xffffff,.01*hs,sx*.095*hs+.01,hy+.045*hs,hr*.86+.06,true);ell(g,0xff9a9a,.08*hs,.05*hs,.03,sx*.16*hs,hy-.06*hs,hr*.7,true)}
  const sm=new THREE.Mesh(new THREE.TorusGeometry(.06*hs,.011*hs,6,12,Math.PI),M(0x7a2f2f));sm.rotation.z=Math.PI;sm.position.set(0,hy-.07*hs,hr*.9);g.add(sm);
  sph(g,skin,.032*hs,0,hy-.01*hs,hr*.98,true);
  // Haare
  if(o.hair!==null){const hc=o.hair==null?0x3b2a20:o.hair;ell(g,hc,.58*hs,.42*hs,.56*hs,0,hy+.09*hs,-.025,true);if(o.long)ell(g,hc,.5*hs,.55*hs,.3*hs,0,hy-.13*hs,-.12*hs,true)}
  if(o.hat==='straw'){cyl(g,0xe8cf7a,.36,.03,0,hy+hr*.82,0,true);cyl(g,0xe8cf7a,.18,.13,0,hy+hr*.82,0,true);cyl(g,0xc0392b,.185,.03,0,hy+hr*.82+.02,0,true)}
  else if(o.hat==='cap'){ell(g,o.capc||0x3b82f6,.58*hs,.34*hs,.56*hs,0,hy+hr*.55,0,true);box(g,o.capc||0x3b82f6,.24,.03,.22,0,hy+hr*.45,hr*1.0,true,.012)}
  else if(o.hat==='band'){cyl(g,0xe5484d,.27*hs,.06,0,hy+hr*.3,0,true)}
  else if(o.hat==='clown'){cone(g,0xff4fa3,.2,.5,0,hy+hr*.8,0,true);sph(g,0xffe14d,.07,0,hy+hr*.8+.52,0,true);sph(g,0xe5484d,.08,0,hy-.02,hr*1.0,true)}
  else if(o.hat==='visor'){box(g,0xffffff,.4,.04,.4,0,hy+hr*.5,.1,true,.02)}
  const b=new THREE.Mesh(G_CIRC,blobMat);b.scale.set(.9,1,.9);b.position.y=.03;b.renderOrder=1;g.add(b);
  g.scale.setScalar(s);
  g.traverse(n=>{if(n.isMesh&&n!==b&&n.material.userData.cached){}});
  return g;
}
function animPerson(g,phase,moving){
  const u=g.userData,a=Math.sin(phase)*.8*moving;
  u.legL.rotation.x=a;u.legR.rotation.x=-a;u.armL.rotation.x=-a*.8;u.armR.rotation.x=a*.8;
}
const SKIN=[0xf8d6b3,0xf1c27d,0xe0a96d,0xc68642,0x8d5524,0x6b4423];
const HAIR=[0x2b1d14,0x5a3825,0x8a5a2b,0xd8a94a,0xb04a2a,0x1d1d1d];
const BRIGHT=[0xe5484d,0x3b82f6,0x4caf50,0xffb020,0xa855f7,0x14b8a6,0xff7ab8,0xf97316];
function personForGroup(gk){
  const o={skin:pickA(SKIN),hair:pickA(HAIR),body:pickA(BRIGHT),legs:pickA([0x3d4a6b,0x4b5563,0x6b4f3a,0x2f3e46]),long:Math.random()<.35};
  switch(gk){
    case 'kid':o.scale=.68;o.head=1.3;o.legs=pickA([0x3b82f6,0x4caf50,0xf97316]);if(Math.random()<.4){o.hat='cap';o.capc=pickA(BRIGHT)}break;
    case 'teen':o.scale=.94;o.head=1.12;if(Math.random()<.45){o.hat='cap';o.capc=pickA(BRIGHT)}break;
    case 'senior':o.scale=.95;o.hair=0xe2e2e2;o.long=false;o.body=pickA([0x8a9a5b,0x9d7a7a,0x6b7a99,0xb08968]);if(Math.random()<.4)o.hat='straw';break;
    case 'sport':o.scale=1.03;o.body=pickA([0xe5484d,0x3b82f6,0x14b8a6]);o.legs=0x1f2937;o.long=false;o.hat=Math.random()<.5?'band':'visor';break;
    case 'tourist':o.scale=1;o.body=pickA([0xff6b9d,0xffb020,0x2dd4bf,0xf472b6]);o.hat='straw';break;
    default:o.scale=1;if(Math.random()<.15){o.hat='cap';o.capc=pickA(BRIGHT)}
  }
  return makePerson(o);
}

/* ---------- Emoji-Sprechblasen ---------- */
const emoTex={};
function emoTexture(e){
  if(emoTex[e])return emoTex[e];
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  x.fillStyle='rgba(255,255,255,.96)';x.beginPath();x.arc(64,60,52,0,7);x.fill();x.beginPath();x.moveTo(50,106);x.lineTo(64,126);x.lineTo(78,106);x.fill();
  x.font='64px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(e,64,64);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;emoTex[e]=t;return t;
}
function bubble(x,z,e,y){
  if(!scene||bubbles.length>36)return;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:emoTexture(e),transparent:true,depthTest:false,fog:false}));
  s.scale.set(.9,.9,1);s.position.set(x,(y||2)+.3,z);s.renderOrder=10;fxG.add(s);bubbles.push({s,age:0,life:1.6});
}

/* ---------- Himmel ---------- */
function makeSky(){
  skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunCol:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},glow:{value:1}};
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
    vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 top,hor,sunCol,sunDir;uniform float glow;varying vec3 vP;void main(){vec3 d=normalize(vP);float h=clamp(d.y,0.,1.);vec3 c=mix(hor,top,pow(h,.5));float s=max(dot(d,normalize(sunDir)),0.);c+=sunCol*(pow(s,900.)*4.+pow(s,10.)*.35*glow+pow(s,3.)*.08*glow);c=mix(c,hor*.9,smoothstep(.0,-.25,d.y));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'});
  m.userData.cached=true;
  return m;
}
const PAL={ // [Zenit, Horizont]
  sunny:[0x2f7fe6,0xaad8ff],hot:[0x3a86e8,0xeadfbc],cloudy:[0x7a98b4,0xcdd7e0],rain:[0x48576a,0x8b97a3],cold:[0x8fb0d4,0xdde8f1]};
const SUNB={sunny:2.3,hot:2.3,cloudy:1.25,rain:.55,cold:1.8};
const HEMB={sunny:.6,hot:.6,cloudy:.85,rain:.8,cold:.7};
function cloudTex(){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  for(let i=0;i<9;i++){const px=60+Math.random()*136,py=100+Math.random()*60,r=45+Math.random()*40,g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,256)}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;
}

/* ---------- Init ---------- */
function initScene(canvas){
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,SC.lowQ?1.5:2));
  renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.fog=new THREE.Fog(0xaad8ff,70,210);scene.background=new THREE.Color();
  camera=new THREE.PerspectiveCamera(38,1,.5,500);
  hemi=new THREE.HemisphereLight(0xffffff,0x6e8a55,.6);scene.add(hemi);
  sun=new THREE.DirectionalLight(0xffffff,2.4);sun.castShadow=true;
  const ms=SC.lowQ?1024:2048;sun.shadow.mapSize.set(ms,ms);const sc=sun.shadow.camera;sc.left=-32;sc.right=32;sc.top=32;sc.bottom=-32;sc.near=1;sc.far=150;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
  scene.add(sun,sun.target);
  skyMesh=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),makeSky());skyMesh.renderOrder=-10;scene.add(skyMesh);
  envScene=new THREE.Scene();envScene.add(new THREE.Mesh(skyMesh.geometry,skyMesh.material));
  const eg=new THREE.Mesh(new THREE.CircleGeometry(250,24),new THREE.MeshBasicMaterial({color:C(0x7ba35a)}));eg.rotation.x=-Math.PI/2;eg.position.y=-1;envScene.add(eg);
  pmrem=new THREE.PMREMGenerator(renderer);
  worldG=new THREE.Group();standG=new THREE.Group();crowdG=new THREE.Group();fxG=new THREE.Group();cloudG=new THREE.Group();
  scene.add(worldG,standG,crowdG,fxG,cloudG);
  lantern=new THREE.PointLight(0xffc27a,0,14,2);lantern.position.set(0,3,1.2);scene.add(lantern);
  bindControls(canvas);resizeScene();window.addEventListener('resize',resizeScene);
  setWeatherFx('sunny');applyTime(.3,true);
}
function resizeScene(){
  const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;
  const mob=w<=700;camera.fov=mob&&h>w?54:38;
  if(SC.shift&&!mob)camera.setViewOffset(w,h,-SC.shift,0,w,h);
  else if(mob)camera.setViewOffset(w,h,0,h*(SC.shift>100?.25:.08),w,h);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
function sceneShift(px){SC.shift=px;resizeScene()}
function placeCam(){
  const sp=Math.sin(cam.pol);
  camera.position.set(cam.tx+cam.r*sp*Math.sin(cam.az),cam.ty+cam.r*Math.cos(cam.pol),cam.tz+cam.r*sp*Math.cos(cam.az));
  camera.lookAt(cam.tx,cam.ty,cam.tz);
}
function bindControls(cv){
  const ptr=new Map();let pinch=0;
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});pinch=0});
  cv.addEventListener('pointermove',e=>{
    const p=ptr.get(e.pointerId);if(!p)return;
    if(ptr.size===1){cam.az-=(e.clientX-p.x)*.006;cam.pol=Math.max(.35,Math.min(1.3,cam.pol-(e.clientY-p.y)*.005))}
    p.x=e.clientX;p.y=e.clientY;
    if(ptr.size===2){const [a,b]=[...ptr.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)cam.r=Math.max(9,Math.min(48,cam.r*pinch/d));pinch=d}
  });
  const up=e=>{ptr.delete(e.pointerId);pinch=0};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();cam.r=Math.max(9,Math.min(48,cam.r*(1+Math.sign(e.deltaY)*.08)))},{passive:false});
}

/* ---------- Wetter & Tageslicht ---------- */
function setWeatherFx(key){
  weatherKey=key;
  for(const c of clouds){cloudG.remove(c);c.material.dispose()}clouds=[];
  if(rainObj){fxG.remove(rainObj);disposeTree(rainObj);rainObj=null}
  if(snowObj){fxG.remove(snowObj);disposeTree(snowObj);snowObj=null}
  if(!setWeatherFx.tex)setWeatherFx.tex=cloudTex();
  const n={sunny:9,hot:4,cloudy:24,rain:30,cold:16}[key],r=rng(11+n);
  for(let i=0;i<n;i++){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:setWeatherFx.tex,transparent:true,depthWrite:false,fog:false,opacity:key==='rain'?.95:key==='cloudy'?.9:.8}));
    const sz=36+r()*50;s.scale.set(sz,sz*.5,1);s.position.set((r()-.5)*260,38+r()*26,-60-r()*120);s.userData.v=.5+r()*.8;cloudG.add(s);clouds.push(s);
  }
  if(key==='rain'){
    const N=900,pos=new Float32Array(N*6);
    for(let i=0;i<N;i++){const x=(Math.random()-.5)*70,y=Math.random()*30,z=(Math.random()-.3)*50;pos.set([x,y,z,x-.1,y-1.1,z],i*6)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    rainObj=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xaacbff,transparent:true,opacity:.55}));rainObj.frustumCulled=false;fxG.add(rainObj);
  }
  if(key==='cold'){
    const N=600,pos=new Float32Array(N*3);
    for(let i=0;i<N;i++)pos.set([(Math.random()-.5)*70,Math.random()*30,(Math.random()-.3)*50],i*3);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    snowObj=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.3}));snowObj.frustumCulled=false;fxG.add(snowObj);
  }
  if(groundMesh)groundMesh.material.color.setScalar(key==='rain'?.72:1);
  flashT=6+Math.random()*6;
  applyTime(timeU,true);
}
function setDayTime(u){if(Math.abs(u-lastApplied)>.0015)applyTime(u)}
const _c1=new THREE.Color(),_c2=new THREE.Color(),_v=new THREE.Vector3();
function applyTime(u,force){
  lastApplied=u;timeU=u;
  const hour=9+9*u,elR=Math.max(.07,1.29*Math.sin(Math.PI*(hour-6)/13)),el=elR*180/Math.PI,az=Math.PI*(hour-6)/13;
  const hx=-Math.cos(az),hz=.2,hl=Math.hypot(hx,hz);
  const dir=_v.set(hx/hl*Math.cos(elR),Math.sin(elR),hz/hl*Math.cos(elR)).clone();
  const warm=smooth(40,12,el),cloudy=weatherKey==='cloudy'||weatherKey==='rain'?.45:1;
  duskF=clamp01(warm*1.1)*(weatherKey==='rain'?.7:1);
  const [t,h]=PAL[weatherKey];
  const top=C(t),hor=C(h);
  top.lerp(C(0x5d6fc2),warm*.55*cloudy);hor.lerp(C(0xffa65c),warm*.85*cloudy);
  skyU.top.value.copy(top);skyU.hor.value.copy(hor);
  skyU.sunDir.value.copy(dir);skyU.sunCol.value.copy(C(0xfff1d0).lerp(C(0xff9a4a),warm));skyU.glow.value=(weatherKey==='rain'?.1:weatherKey==='cloudy'?.4:1);
  sun.color.copy(C(0xfff4e2).lerp(C(0xff9f55),warm*.9));
  sun.intensity=SUNB[weatherKey]*(.45+.55*Math.sin(elR))*(1-.15*warm);
  sun.position.copy(dir.multiplyScalar(60)).add(new THREE.Vector3(0,0,2));sun.target.position.set(0,0,2);
  hemi.color.copy(top.clone().lerp(hor,.5));hemi.groundColor.copy(C(0x6e8a55).lerp(C(0x7a5a45),warm*.4));
  hemi.intensity=HEMB[weatherKey]*(.7+.3*Math.sin(elR));
  scene.fog.color.copy(hor);scene.background.copy(hor);
  renderer.toneMappingExposure=weatherKey==='rain'?.95:1.0;
  const lampOn=clamp01(duskF*1.1+(weatherKey==='rain'?.5:0)-.1);
  lampMat.emissiveIntensity=lampOn*2.2;lantern.intensity=lampOn*3.2;
  for(const c of clouds){c.material.color.copy(weatherKey==='rain'?C(0x6a7480):C(0xffffff)).lerp(C(0xffb88a),warm*.6);}
  if(force||Math.abs(u-envU)>.08||envKey!==weatherKey){envU=u;envKey=weatherKey;if(envRT)envRT.dispose();envRT=pmrem.fromScene(envScene,.02);scene.environment=envRT.texture}
}

/* ---------- Boden-Texturen & Deko ---------- */
function groundTex(hex,rep,speck){
  const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');
  const c=new THREE.Color(hex);x.fillStyle='#'+c.getHexString();x.fillRect(0,0,256,256);
  for(let i=0;i<500;i++){const l=Math.random()<.5;x.fillStyle=l?'rgba(255,255,255,'+(speck*Math.random())+')':'rgba(0,0,0,'+(speck*Math.random()*.8)+')';const r=2+Math.random()*7;x.beginPath();x.arc(Math.random()*256,Math.random()*256,r,0,7);x.fill()}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;
}
function scatter(g,R,n,col,area,geo,sy,exclude){
  const mesh=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({roughness:.8,envMapIntensity:.3}),n),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new THREE.Vector3(),s=new THREE.Vector3();
  for(let i=0;i<n;i++){
    let x,z,k=0;do{x=area[0]+R()*(area[1]-area[0]);z=area[2]+R()*(area[3]-area[2]);k++}while(exclude&&exclude(x,z)&&k<8);
    e.set(0,R()*6.28,(R()-.5)*.3);q.setFromEuler(e);const k2=.7+R()*.7;s.set(k2,k2*sy,k2);p.set(x,0,z);m.compose(p,q,s);mesh.setMatrixAt(i,m);
    mesh.setColorAt(i,C(pickA(col,R)));
  }
  mesh.receiveShadow=true;g.add(mesh);return mesh;
}
function tufts(g,R,cols,n,area,ex){const geo=new THREE.ConeGeometry(.07,.38,5);geo.translate(0,.19,0);return scatter(g,R,n,cols,area,geo,1,ex)}
function flowers(g,R,cols,n,area,ex){const geo=new THREE.SphereGeometry(.08,8,6);geo.translate(0,.2,0);return scatter(g,R,n,cols,area,geo,1,ex)}
const notStand=(x,z)=>Math.abs(x)<7&&z>-3&&z<8;

/* ---------- Welt-Bausteine ---------- */
const sway=[];
function fluffTree(p,x,z,s,leaf,R){
  s=s||1;R=R||Math.random;const t=new THREE.Group();
  const tr=cyl(t,0x7a5230,.2*s,1.8*s,0,0,0);tr.scale.x=.34*s;tr.scale.z=.34*s;
  const cols=[leaf||0x58b85f,0x4aa655,0x6cc56e];
  [[0,2.6,0,1.35],[.8,2.3,.3,1],[-.75,2.35,-.2,1.05],[.1,3.3,.1,.95],[.2,2.2,-.8,.9]].forEach(([a,b,c,r],i)=>sph(t,cols[i%3],r*s,a*s,b*s,c*s));
  t.position.set(x,0,z);p.add(t);sway.push([t,R()*6]);return t;
}
function pineTree(p,x,z,s,R){
  s=s||1;R=R||Math.random;const t=new THREE.Group();cyl(t,0x7a5230,.18*s,1.2*s,0,0,0);
  [[1.5,2.4,.9],[1.2,2,2.2],[.9,1.7,3.3]].forEach(([r,h,y],i)=>cone(t,[0x2f8f55,0x37a05f,0x43b36b][i],r*s,h*s,0,y*s,0));
  t.position.set(x,0,z);p.add(t);sway.push([t,R()*6]);return t;
}
const tree=(p,x,z,s,leaf)=>pineTree(p,x,z,s);
const roundTree=(p,x,z,s,leaf)=>fluffTree(p,x,z,s,leaf);
function bench(p,x,z,rotY,c){const b=new THREE.Group();box(b,c||0x9a6a3a,1.8,.12,.55,0,.5,0);box(b,c||0x9a6a3a,1.8,.5,.09,0,.62,-.25);box(b,0x3d4452,.1,.5,.5,-.8,0,0);box(b,0x3d4452,.1,.5,.5,.8,0,0);b.position.set(x,0,z);b.rotation.y=rotY||0;p.add(b);return b}
function lamp(p,x,z){cyl(p,0x3d4452,.07,3.4,x,0,z);const b=sph(p,lampMat,.26,x,3.55,z,true);b.scale.set(.52,.52,.52)}
function carMesh(p,c,x,z,rotY){const g=new THREE.Group();box(g,c,2.3,.65,1.05,0,.28,0,false,.2);box(g,c,1.3,.55,.95,-.1,.88,0,false,.22);box(g,0x9bd2ff,1.1,.38,.97,-.1,.93,0,true,.15);[[-.7,-.5],[.7,-.5],[-.7,.5],[.7,.5]].forEach(([a,b])=>{const w=cyl(g,0x222831,.26,.2,a,0,b,true);w.rotation.x=Math.PI/2});sph(g,lampMat,.09,1.13,.55,.3,true);sph(g,lampMat,.09,1.13,.55,-.3,true);g.position.set(x,0,z);g.rotation.y=rotY||0;p.add(g);return g}
function house(p,x,z,w,d,h,wall,roof){box(p,wall,w,h,d,x,0,z,false,.25);pyr(p,roof,w*1.22,h*.6,d*1.22,x,h,z);box(p,roof,.7,1.3,.7,x+w*.25,h+.4,z-d*.1,true,.1);box(p,0x7a4a2b,.95,1.7,.12,x,0,z+d/2+.02,true,.06);[-1,1].forEach(s=>{box(p,0xa8d8ff,1,.95,.1,x+s*w*.3,1.5,z+d/2+.02,true,.05);box(p,0xffffff,1.15,.12,.14,x+s*w*.3,1.45,z+d/2+.04,true,.03)})}
function hills(g,R,z,n,cols,hmin,hmax,spread){
  for(let i=0;i<n;i++){const rx=14+R()*22,ry=hmin+R()*(hmax-hmin);const m=ell(g,pickA(cols,R),rx*2,ry*2,rx*1.4,(i/(n-1)-.5)*spread+R()*8,-ry*.25,z-R()*14,true);m.castShadow=false}
}


/* ---------- Rundum-Kulisse: füllt Seiten und Rückseite, damit beim Drehen nichts leer wirkt ---------- */
let _winTex=null;
function winTex(){
  if(_winTex)return _winTex;
  const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');
  x.fillStyle='#ffffff';x.fillRect(0,0,128,256);
  for(let j=0;j<12;j++)for(let i=0;i<5;i++){x.fillStyle=((i*7+j*13)%5===0)?'#ffe9a8':'#9ccbe8';x.fillRect(10+i*23,10+j*20,15,12)}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;return _winTex=t;
}
function tower(g,x,z,w,h,d,col){
  const t=winTex().clone();t.needsUpdate=true;t.repeat.set(Math.max(1,Math.round(w/6)),Math.max(1,Math.round(h/10)));
  const m=new THREE.MeshStandardMaterial({map:t,color:C(col),roughness:.7,envMapIntensity:.4});
  const b=box(g,m,w,h,d,x,0,z,true,.3);b.castShadow=false;
  box(g,0x59606d,w*1.04,.5,d*1.04,x,h,z,true,.1);
}
function bush(g,x,z,s,col){ell(g,col,2.2*s,1.4*s,2.2*s,x,.6*s,z,true);ell(g,col,1.5*s,1.1*s,1.5*s,x+1.1*s,.5*s,z+.4*s,true)}
function rock(g,x,z,s){ell(g,0x9aa0a8,2*s,1.3*s,1.6*s,x,.35*s,z,true)}
function surround(g,R,idx){
  const urban=idx===4||idx===6,beach=idx===3,stadium=idx===5;
  /* Fernhügel rundherum */
  const hc=urban?[0x9fb0c8,0x93a5bf]:beach?[0x8cc596,0x7fb88a]:[0x8cc08a,0x7fb48a,0x9ccf9a];
  for(let i=0;i<16;i++){const th=Math.PI*(-.12+1.24*i/15)+(R()-.5)*.1,rad=150+R()*30,rx=16+R()*20,ry=(urban?8:12)+R()*12;
    const m=ell(g,pickA(hc,R),rx*2,ry*2,rx*1.4,Math.cos(th)*rad,-ry*.25,Math.sin(th)*rad,true);m.castShadow=false}
  /* Straße hinter der Kamera */
  if(urban){box(g,0x4a4f5a,400,.06,7,0,0,20,true,.02);box(g,0xf2f2f2,400,.07,.25,0,0,20,true,.02)}
  const inFront=(x,z)=>z<14&&Math.abs(x)<46;
  const place=(n,fn)=>{let k=0,guard=0;while(k<n&&guard++<n*10){
    const side=R()<.4;const x=side?(R()<.5?-1:1)*(46+R()*46):(R()-.5)*170;const z=side?(beach?-10:-40)+R()*(beach?24:54):(urban?30:16)+R()*(urban?45:55);
    if(inFront(x,z)||(beach&&z<-8&&!side))continue;if(Math.abs(x)>100)continue;fn(x,z);k++}};
  if(urban){
    const cols=[0xb9c4d6,0xc9b8a6,0xa7b8c9,0xd3c2c2,0x9fb2b9,0xcdd3dc];
    for(let i=0;i<22;i++){const x=-95+i*9+R()*3,z=30+R()*38;tower(g,x,z,9+R()*5,12+R()*(idx===6?34:18),9+R()*5,pickA(cols,R))}
    [-1,1].forEach(sd=>{for(let i=0;i<7;i++){const z=-30+i*10+R()*3;tower(g,sd*(54+R()*14),z,9+R()*4,10+R()*(idx===6?28:14),9+R()*4,pickA(cols,R))}});
    for(let i=0;i<14;i++){lamp(g,-60+i*9,16.5);if(R()<.5)carMesh(g,pickA([0xe5484d,0x3b82f6,0xffb020,0xffffff,0x14b8a6],R),-60+R()*120,19+(R()<.5?-1.4:1.4),R()<.5?0:Math.PI)}
    place(18,(x,z)=>roundTree(g,x,z,1+R()*.5));
  }else if(beach){
    const palm=(x,z,s)=>{const p=new THREE.Group();const t=cyl(p,0xa0713f,.22*s,5*s,0,0,0);t.rotation.z=.2;t.position.x=.5*s;for(let i=0;i<8;i++){const l=ell(p,0x3aa85a,.55*s,.14*s,3.6*s,0,0,0);l.position.set(1.1*s+Math.sin(i*.8)*1.4*s,5*s,Math.cos(i*.8)*1.4*s);l.rotation.y=-i*.8+Math.PI/2;l.rotation.x=.45}sph(p,0x8a5a2b,.28*s,1*s,4.8*s,0);p.position.set(x,0,z);g.add(p);sway.push([p,R()*5])};
    place(34,(x,z)=>palm(x,z,.9+R()*.5));
    place(14,(x,z)=>{const u=new THREE.Group();cyl(u,0xeeeeee,.05,2.8,0,0,0);const c=cone(u,pickA([0xe5484d,0x3b82f6,0xffb020,0x4caf50],R),1.9,.8,0,2.45,0);c.scale.y=.8;u.position.set(x,0,z);g.add(u)});
    place(6,(x,z)=>{const h=new THREE.Group();box(h,0xf2e2c0,4,2.6,3.6,0,0,0,false,.2);pyr(h,pickA([0xe5484d,0x3b82f6],R),5,1.8,4.6,0,2.6,0);box(h,0x7a4a2b,.9,1.6,.12,0,0,-1.85,true,.05);h.position.set(x,0,z);h.rotation.y=Math.PI;g.add(h)});
    place(14,(x,z)=>ell(g,0xe6c785,5+R()*4,1.4+R()*1.2,4+R()*3,x,0,z,true));
    place(12,(x,z)=>rock(g,x,z,.8+R()));
    place(18,(x,z)=>bush(g,x,z,.7+R()*.5,0x5fae5c));
  }else{
    const hcols=[0xf2d9c4,0xf7e7a8,0xc9e4f2,0xf4c6c6,0xd9ead3,0xfff1d6],rcols=[0xd9534f,0x8e5a3c,0x4a6fa5,0xb5483a];
    if(!stadium)for(let i=0;i<9;i++){const gp=new THREE.Group();house(gp,0,0,5+R()*2.5,4.5+R()*2,3.4+R()*1.6,pickA(hcols,R),pickA(rcols,R));gp.position.set(-80+i*20+R()*5,0,26+R()*8);gp.rotation.y=Math.PI;g.add(gp)}
    if(stadium){[-1,1].forEach(sd=>{for(let i=0;i<3;i++){const x=sd*(52+i*12),z=-4+i*18;cyl(g,0x59606d,.35,18,x,0,z);box(g,0xfff3c0,4,1.6,.6,x,18,z,true,.1)}});for(let i=0;i<6;i++){tower(g,-70+i*28,50+R()*10,14,8+R()*8,12,pickA([0xcdd3dc,0xd3c2c2,0xb9c4d6],R))}}
    place(idx===2?55:38,(x,z)=>R()<.45?pineTree(g,x,z,1+R()*.7,R):fluffTree(g,x,z,1+R()*.6,pickA([0x58b85f,0x6cc56e,0x4aa655],R),R));
    place(26,(x,z)=>bush(g,x,z,.7+R()*.6,pickA([0x4fa856,0x5fbf62,0x3f9a52],R)));
    place(10,(x,z)=>rock(g,x,z,.8+R()*.8));
    tufts(g,R,GRASS,260,[-90,90,14,75]);flowers(g,R,FLW,80,[-90,90,14,60]);
    if(idx===2||idx===0){const pond=ell(g,0x5ab6e0,16,.12,10,-52,.02,18,true);pond.castShadow=false}
  }
}

function buildWorld(idx){
  clearGroup(worldG);fadeList=null;fadeActive.clear();worldAnims=[];sway.length=0;
  const R=rng(100+idx),g=worldG;
  const L=[0x84cc6a,0x8ed36f,0x74c26a,0xdcb774,0x777d89,0x83c96c,0x6b7280,0x96d176][idx];
  const gt=groundTex(L,idx===3?30:26,idx===4||idx===6?.03:.14);
  groundMesh=box(g,new THREE.MeshStandardMaterial({map:gt,roughness:.95,envMapIntensity:.2}),400,.3,400,0,-.3,-60,true,0);groundMesh.castShadow=false;groundMesh.material.color.setScalar(weatherKey==='rain'?.72:1);
  const pt=groundTex(idx===3?0xd9b878:idx===6?0x8d93a0:0xbfc4cd,24,.12);pt.repeat.set(60,1);
  const sw=box(g,new THREE.MeshStandardMaterial({map:pt,roughness:.9,envMapIntensity:.25}),400,.07,3.8,0,0,10.2,true,.02);
  const f=[buildSuburb,buildPlay,buildPark,buildBeach,buildMall,buildStadium,buildCity,buildFair][idx];
  f(g,R);surround(g,rng(500+idx),idx);
  worldAnims.push((dt,t)=>{for(const [o,p] of sway){o.rotation.z=Math.sin(t*.9+p)*.018;o.rotation.x=Math.cos(t*.7+p)*.012}});
}
const GRASS=[0x6bb85c,0x7cc76a,0x5aa850,0x95d57c],FLW=[0xff6b9d,0xffd23f,0xffffff,0xa855f7,0xff8a3d];
function commonGrass(g,R,n){tufts(g,R,GRASS,n||500,[-40,40,-14,9],notStand);flowers(g,R,FLW,90,[-38,38,-10,8],notStand)}

function buildSuburb(g,R){
  hills(g,R,-95,9,[0x8cc08a,0x7fb48a,0x9ccf9a],14,26,220);hills(g,R,-60,7,[0x78b36d,0x6aa862],7,14,180);
  const cols=[0xf6dcb8,0xdbeaf7,0xf5cfcf,0xd2ecd4,0xfff0b8],roofs=[0xc0603f,0x4f6288,0x8a5232];
  for(let i=-4;i<=4;i++){const x=i*9+(R()-.5)*2;house(g,x,-14-R()*2,6+R()*1.5,5,3.5+R()*1.5,pickA(cols,R),pickA(roofs,R))}
  for(let x=-34;x<=34;x+=2.2){box(g,0xffffff,.16,1,.16,x,0,-8.5,true,.05);if(x<34)box(g,0xffffff,2.1,.12,.08,x+1.1,.6,-8.5,true,.03)}
  for(let i=0;i<10;i++)(i%3?fluffTree:pineTree)(g,-36+i*8+R()*3,-5+R()*-3,.8+R()*.5,undefined,R);
  fluffTree(g,-9,6,1.1);fluffTree(g,11,5.5,1);
  cyl(g,0x555a66,.06,1.1,6,0,8.4);box(g,0x3b82f6,.4,.3,.6,6,1.1,8.4,true,.08);
  carMesh(g,0xc0392b,-18,-5.5,0);commonGrass(g,R);
}
function buildPlay(g,R){
  hills(g,R,-90,8,[0x8cc08a,0x9ccf9a],12,22,220);
  box(g,0xf0dca4,9,.15,9,-10,0,-3,true,.05);box(g,0xf0dca4,5,.15,5,12,0,-8,true,.05);
  const s=new THREE.Group();box(s,0xe5484d,1.4,3,1.4,0,0,0);const ramp=box(s,0xffd23f,1.2,.14,4,0,1.1,-2.4);ramp.rotation.x=.55;ramp.position.set(0,1.6,-2.4);box(s,0x3b82f6,.1,.9,1.5,-.7,3,0,true);box(s,0x3b82f6,.1,.9,1.5,.7,3,0,true);s.position.set(-9,0,-4);g.add(s);
  const sw=new THREE.Group();[-2.2,2.2].forEach(x=>cyl(sw,0x3b82f6,.1,3.6,x,0,0));cyl(sw,0x3b82f6,.1,4.6,0,3.55,0).rotation.z=Math.PI/2;
  const seats=[-1,1].map(x=>{const p=new THREE.Group();p.position.set(x,3.6,0);cyl(p,0x666,.02,2.6,-.3,-2.6,0,true);cyl(p,0x666,.02,2.6,.3,-2.6,0,true);box(p,0xe5484d,.8,.1,.35,0,-2.7,0,true,.04);sw.add(p);return p});
  sw.position.set(12,0,-7);g.add(sw);worldAnims.push((dt,t)=>seats.forEach((p,i)=>p.rotation.x=Math.sin(t*1.6+i*1.3)*.5));
  const wp=new THREE.Group();cone(wp,0x444b57,.5,.9,0,0,0);box(wp,0x4caf50,5,.16,.5,0,.9,0);wp.position.set(0,0,-10);g.add(wp);worldAnims.push((dt,t)=>wp.rotation.z=Math.sin(t*1.2)*.12);
  const cg=new THREE.Group();[[-1.5,-1.5],[1.5,-1.5],[-1.5,1.5],[1.5,1.5]].forEach(([x,z])=>cyl(cg,0xffb020,.1,3,x,0,z));box(cg,0xffb020,3.2,.2,3.2,0,3,0);for(let i=0;i<3;i++)box(cg,0xe5484d,3.2,.1,.1,0,.8+i*.8,1.5,true,.04);cg.position.set(-20,0,-8);g.add(cg);
  for(let i=0;i<7;i++)fluffTree(g,-34+i*11+R()*3,-16-R()*3,1.2+R()*.4,undefined,R);
  bench(g,-2,-7,0);bench(g,18,-3,-.5);
  for(let x=-30;x<=30;x+=1.6)box(g,0xffffff,.1,.9,.1,x,0,-12.5,true,.04);box(g,0xffffff,60,.1,.1,0,.6,-12.5,true,.03);box(g,0xffffff,60,.1,.1,0,.3,-12.5,true,.03);
  for(let i=0;i<6;i++)sph(g,pickA(BRIGHT,R),.5,-26+R()*52,.5,-4+R()*8);
  commonGrass(g,R);
}
function buildPark(g,R){
  hills(g,R,-90,9,[0x7fb888,0x6fa87a,0x8cc596],14,28,220);
  const pond=cyl(g,0x4aa8e8,7.5,.12,11,-.02,-9,true);pond.material=new THREE.MeshStandardMaterial({color:C(0x3f9fe0),roughness:.08,metalness:.1,envMapIntensity:1.4});
  cyl(g,0xc9b785,7.9,.1,11,-.04,-9,true);
  for(let i=0;i<3;i++){const d=new THREE.Group();ell(d,0xffffff,.55,.4,.7,0,.22,0,true);sph(d,0xffffff,.17,0,.5,.3,true);ell(d,0xf0a030,.12,.06,.2,0,.5,.5,true);d.position.set(10+i*1.5,0,-9+i);g.add(d);worldAnims.push((dt,t)=>{d.position.x=10+i*1.5+Math.sin(t*.4+i*2)*3;d.position.z=-9+i+Math.cos(t*.3+i)*2;d.rotation.y=Math.cos(t*.4+i*2)})}
  for(let i=0;i<22;i++){const x=-40+R()*80,z=-7-R()*22;if(Math.hypot(x-11,z+9)<9)continue;(R()<.55?fluffTree:pineTree)(g,x,z,.9+R()*.8,undefined,R)}
  for(let x=-36;x<=36;x+=1.6)box(g,0xe0d2a8,1.4,.06,2.2,x,0,4.5+Math.sin(x*.3)*.8,true,.03);
  bench(g,-8,-3,0);bench(g,2,-3,0);bench(g,-17,-3,0);for(const x of[-14,-4,6,16])lamp(g,x,7);
  commonGrass(g,R,650);
}
function buildBeach(g,R){
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(400,110,90,26),new THREE.MeshStandardMaterial({color:C(0x0f86c4),roughness:.3,metalness:.0,envMapIntensity:.9}));
  sea.rotation.x=-Math.PI/2;sea.position.set(0,.02,-75);sea.receiveShadow=true;g.add(sea);
  const sp=sea.geometry.attributes.position,base=Float32Array.from(sp.array);
  worldAnims.push((dt,t)=>{for(let i=0;i<sp.count;i++){const x=base[i*3],y=base[i*3+1];sp.setZ(i,Math.sin(x*.08+t*.9)*.25+Math.cos(y*.2+t*.7)*.2)}sp.needsUpdate=true;sea.geometry.computeVertexNormals()});
  const foam=box(g,0xffffff,400,.05,2.2,0,.03,-20,true,.02);worldAnims.push((dt,t)=>{foam.position.z=-20+Math.sin(t*.9)*1.3});
  const isle=ell(g,0x7fb888,60,14,24,60,-2,-120,true);ell(g,0x6aa070,30,10,16,70,-1,-124,true);
  const lh=new THREE.Group();cyl(lh,0xffffff,1.1,9,0,0,0);cyl(lh,0xe5484d,1.12,2,0,3,0);cyl(lh,0xe5484d,1.12,2,0,6.5,0);sph(lh,lampMat,.9,0,10.5,0,true);cone(lh,0xe5484d,1.4,1.4,0,11,0);lh.position.set(-70,0,-60);g.add(lh);
  const palm=(x,z,s)=>{const p=new THREE.Group();const t=cyl(p,0xa0713f,.22*s,5*s,0,0,0);t.rotation.z=.2;t.position.x=.5*s;for(let i=0;i<7;i++){const l=ell(p,0x3aa85a,.5*s,.12*s,3.6*s,0,0,0);l.position.set(1.1*s+Math.sin(i*.9)*1.4*s,5*s,Math.cos(i*.9)*1.4*s);l.rotation.y=-i*.9+Math.PI/2;l.rotation.x=.45}sph(p,0x8a5a2b,.28*s,1*s,4.8*s,0);p.position.set(x,0,z);g.add(p);sway.push([p,R()*5])};
  [[-22,-3,1],[-10,-6,1.1],[6,-4,.9],[18,-7,1.2],[28,-2,1],[-30,-8,1.1],[38,-5,1]].forEach(a=>palm(...a));
  [[-14,1],[-5,-1],[9,0],[20,2],[-26,2]].forEach(([x,z],i)=>{const u=new THREE.Group();cyl(u,0xeeeeee,.05,2.8,0,0,0);const c=cone(u,[0xe5484d,0x3b82f6,0xffb020,0x4caf50,0xa855f7][i],1.9,.8,0,2.45,0);c.scale.y=.8;u.position.set(x,0,z);g.add(u);box(g,[0xff6b9d,0x14b8a6,0xffd23f][i%3],1.2,.04,2.2,x+1.4,0,z+1.2,true,.02)});
  const lg=new THREE.Group();box(lg,0xffffff,2.4,2,2.4,0,1.6,0);box(lg,0xe5484d,2.6,.5,2.6,0,3.6,0);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>cyl(lg,0x8b5a2b,.1,1.7,a,0,b));lg.position.set(-36,0,-6);g.add(lg);
  const boat=new THREE.Group();box(boat,0xffffff,4,.8,1.4,0,0,0,false,.3);box(boat,0xe5484d,4,.2,1.45,0,.5,0,true,.08);cyl(boat,0x888888,.06,3.5,0,.8,0);const sail=ell(boat,0xffffff,.1,2.6,1.8,.1,2.2,0,true);boat.position.set(14,.1,-35);g.add(boat);worldAnims.push((dt,t)=>{boat.position.x=14+Math.sin(t*.1)*8;boat.rotation.z=Math.sin(t*.8)*.05});
  const castle=new THREE.Group();cyl(castle,0xeccb87,1.1,.9,0,0,0);cyl(castle,0xeccb87,.5,1.5,0,.9,0);cone(castle,0xe5484d,.55,.6,0,2.4,0);castle.position.set(2,0,3);g.add(castle);
  tufts(g,R,[0xb8c97a,0x9fb86a],120,[-40,40,-12,-4]);flowers(g,R,[0xff6b9d,0xffd23f,0xffffff],40,[-38,38,-12,6],notStand);
}
function buildMall(g,R){
  hills(g,R,-100,6,[0x8cb58f,0x7fa985],10,20,200);
  box(g,0xf3e8d9,50,11,11,0,0,-20,false,.35);box(g,0xdccfba,50,1.2,11.4,0,11,-20,true,.3);
  const glass=new THREE.MeshStandardMaterial({color:C(0x7fc4ee),roughness:.05,metalness:.4,transparent:true,opacity:.8,envMapIntensity:1.6});
  for(let i=-3;i<=3;i++)box(g,glass,5.6,6.5,.2,i*6.4,1.6,-14.4,true,.05);
  box(g,0x3b82f6,50,1.4,.4,0,8.6,-14.3,true,.1);box(g,0xffd23f,10,2.2,.5,0,9.2,-14.2,true,.15);
  box(g,0xe5484d,8,.4,3.2,0,4.2,-12.8,false,.15);[-3.7,3.7].forEach(x=>cyl(g,0x555b66,.1,4.2,x,0,-11.4));
  box(g,0x4b5160,74,.05,10,0,0,-8.5,true,0);for(let x=-32;x<=32;x+=5)box(g,0xffffff,.15,.02,6,x,.06,-8.5,true,0);
  [[-24,0xc0392b],[-14,0x2563eb],[-4,0xf2f2f2],[18,0x14b8a6],[26,0xffb020],[8,0x333b44]].forEach(([x,c],i)=>carMesh(g,c,x,-9.5+(i%2)*2,Math.PI/2));
  for(let x=-30;x<=30;x+=15){box(g,0xa87a4a,2,.9,2,x,0,5.5,false,.25);sph(g,0x58b85f,1.05,x,1.8,5.5)}
  for(const x of[-20,-8,8,20])lamp(g,x,7);
  fluffTree(g,-40,-6,1.4);fluffTree(g,40,-6,1.4);
}
function buildStadium(g,R){
  hills(g,R,-110,7,[0x87b890,0x7aab86],12,24,220);
  const mk=(c,r1,r2,h,y)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,48,1,true),new THREE.MeshStandardMaterial({color:C(c),roughness:.8,side:THREE.DoubleSide,envMapIntensity:.4}));m.position.set(0,y,-34);m.castShadow=true;m.receiveShadow=true;g.add(m)};
  mk(0xdfe2ea,26,23,10,5);mk(0xe5484d,21,16,6,3);
  cyl(g,0x46b052,15,.3,0,0,-34,true);cyl(g,0xffffff,5,.32,0,0,-34,true);cyl(g,0x46b052,4.7,.34,0,0,-34,true);
  for(const [x,z] of[[-24,-14],[24,-14],[-30,-44],[30,-44]]){cyl(g,0x666b75,.25,15,x,0,z);box(g,0xfff6c2,3,1.2,.4,x,15,z+.3,true,.1);sph(g,lampMat,.6,x,15.5,z+.6,true)}
  box(g,0xffd23f,8,3,3,-14,0,3,false,.3);box(g,0x3b82f6,8.4,.5,3.4,-14,3,3,true,.15);
  for(let i=0;i<7;i++){cyl(g,0xffffff,.05,5,-24+i*3,0,-10,true);box(g,pickA([0xe5484d,0x3b82f6,0xffd23f],R),1.6,1,.05,-24+i*3+.8,4,-10,true,.02)}
  for(let x=-30;x<=30;x+=2)box(g,0xffffff,.08,1,.08,x,0,-6.5,true,.03);
  carMesh(g,0x2563eb,24,-4,Math.PI/2);carMesh(g,0xc0392b,30,-3,Math.PI/2);commonGrass(g,R,300);
}
function buildCity(g,R){
  const cv=document.createElement('canvas');cv.width=64;cv.height=128;const x=cv.getContext('2d');x.fillStyle='#cdd6e2';x.fillRect(0,0,64,128);
  for(let r=0;r<8;r++)for(let c=0;c<4;c++){x.fillStyle=R()<.25?'#ffe9a0':'#5a7ea3';x.fillRect(5+c*15,5+r*15,10,9)}
  const baseTex=new THREE.CanvasTexture(cv);baseTex.wrapS=baseTex.wrapT=THREE.RepeatWrapping;baseTex.encoding=THREE.sRGBEncoding;
  const layer=(z0,n,hMin,hMax,spread,tint)=>{for(let i=0;i<n;i++){
    const w=6+R()*5,h=hMin+R()*(hMax-hMin),d=7+R()*3,t=baseTex.clone();t.needsUpdate=true;t.repeat.set(Math.round(w/3),Math.round(h/3.5));
    const m=new THREE.MeshStandardMaterial({map:t,roughness:.6,color:C(tint||pickA([0xffffff,0xf4e6d6,0xdbe7f3],R)),envMapIntensity:.7});
    const x=(i/(n-1)-.5)*spread+(R()-.5)*3;box(g,m,w,h,d,x,0,z0-R()*10,false,.5);if(R()<.4)box(g,0x8993a3,1.2,2.5,1.2,x,h,z0,true,.2)}};
  layer(-24,13,10,34,100);layer(-60,16,22,60,180,0xb9c6d8);layer(-100,18,30,80,260,0xa6b4c9);
  box(g,0x3d414c,400,.06,7,0,0,18,true,0);for(let x=-60;x<=60;x+=6)box(g,0xffffff,2.5,.02,.25,x,.07,18,true,0);
  const cars=[];[[-30,0xc0392b,1],[-10,0xffd23f,1],[14,0x3b82f6,-1],[30,0x4caf50,-1]].forEach(([x,c,dir],i)=>{const m=carMesh(g,c,x,dir>0?16.6:19.4,dir>0?0:Math.PI);cars.push([m,dir,6+i*1.4])});
  worldAnims.push((dt)=>cars.forEach(([m,dir,v])=>{m.position.x+=dir*v*dt;if(m.position.x>48)m.position.x=-48;if(m.position.x<-48)m.position.x=48}));
  for(const x of[-22,-9,9,22])lamp(g,x,7);
  box(g,0x3b82f6,5,.2,2,-14,3.1,5,false,.08);[-16,-12].forEach(x=>cyl(g,0x555b66,.08,3.1,x,0,5));box(g,0xcfd8e3,4.6,2,.1,-14,.9,4.1,true,.04);
  box(g,0xe5484d,.6,1,.6,12,0,7,false,.2);
  for(let i=0;i<4;i++)fluffTree(g,-28+i*18,6.5,.55);
}
function buildFair(g,R){
  hills(g,R,-100,7,[0x8cc08a,0x7fb48a],12,22,220);
  const wheel=new THREE.Group();wheel.position.set(15,9,-16);g.add(wheel);
  const ring=new THREE.Mesh(G_TORUS,M(0xe5484d));ring.scale.set(8,8,8);ring.castShadow=true;wheel.add(ring);
  const ring2=new THREE.Mesh(G_TORUS,M(0xffffff));ring2.scale.set(4,4,4);wheel.add(ring2);
  const gond=[];
  for(let i=0;i<12;i++){const a=i*Math.PI/6;const sp=box(wheel,0xe9e9ef,.12,8,.12,0,-4,0,true,.04);sp.rotation.z=a;
    const gp=new THREE.Group();gp.position.set(Math.sin(a)*8,Math.cos(a)*8,0);box(gp,pickA(BRIGHT,R),1.3,1.1,1.3,0,-1.3,0,false,.3);box(gp,0xeeeeee,.05,.6,.05,0,-.2,0,true,.02);sph(gp,lampMat,.12,0,-.1,.7,true);wheel.add(gp);gond.push(gp)}
  [-1,1].forEach(s=>{const l=box(g,0x666b75,.5,10,.5,15+s*2.4,0,-16,true,.1);l.rotation.z=-s*.3});
  worldAnims.push((dt,t)=>{wheel.rotation.z=-t*.18;gond.forEach(gp=>gp.rotation.z=t*.18)});
  const car=new THREE.Group();car.position.set(-15,0,-10);g.add(car);cyl(car,0xe9e9ef,4.2,.4,0,0,0);
  const spin=new THREE.Group();car.add(spin);cyl(spin,0xffd23f,.4,3.6,0,.4,0);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const h=new THREE.Group();h.position.set(Math.sin(a)*3,0,Math.cos(a)*3);cyl(h,0xcfcfd6,.05,3,0,.5,0,true);ell(h,pickA([0xffffff,0xf4a261,0xe5484d,0x3b82f6],R),.5,.9,1.3,0,1.2,0);sph(h,0xffffff,.3,0,2.3,.55);h.userData.o=i;spin.add(h)}
  cone(car,0xe5484d,5,1.6,0,4,0);cone(car,0xffd23f,1.2,1,0,5.5,0);sph(car,lampMat,.3,0,6.6,0,true);
  worldAnims.push((dt,t)=>{spin.rotation.y=t*.7;spin.children.forEach(h=>{if(h.userData.o!==undefined)h.position.y=Math.sin(t*2+h.userData.o)*.25})});
  [[-30,-6,0xe5484d],[-26,-20,0x3b82f6],[28,-6,0xffb020],[34,-22,0x4caf50]].forEach(([x,z,c])=>{box(g,0xffffff,5,2.2,5,x,0,z,false,.3);cone(g,c,4.1,2.6,x,2.2,z);box(g,c,5.1,.5,.1,x,1.6,z+2.55,true,.04)});
  for(let x=-36;x<=36;x+=1.6)sph(g,lampMat,.14,x,3.5-Math.sin((x+36)/72*Math.PI)*.4+Math.sin(x*1.3)*.1,7.5,true);
  for(const x of[-36,-12,12,36])cyl(g,0x444b57,.1,4.2,x,0,7.5);
  const bl=[];for(let i=0;i<10;i++){const b=new THREE.Group();sph(b,pickA(BRIGHT,R),.55,0,3,0);cyl(b,0xffffff,.01,2,0,.9,0,true);b.position.set(-28+i*6,0,-2-R()*3);g.add(b);bl.push([b,R()*6])}
  worldAnims.push((dt,t)=>bl.forEach(([b,o])=>{b.position.y=Math.sin(t*.8+o)*.4;b.rotation.z=Math.sin(t*.6+o)*.06}));
  box(g,0xfff3c4,4,2.4,3,12,0,2,false,.3);box(g,0xe5484d,4.4,.4,3.4,12,2.4,2,true,.15);
  for(let i=0;i<7;i++)fluffTree(g,-40+i*13,-30-R()*5,1.3,undefined,R);
  commonGrass(g,R,350);
}

/* ---------- Stand ---------- */
function drawSign(){
  if(!signCtx)return;const c=signCtx,w=512,h=160;
  const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#ffe26a');gr.addColorStop(1,'#ffc928');c.fillStyle=gr;c.fillRect(0,0,w,h);
  c.strokeStyle='#8b5a2b';c.lineWidth=12;c.strokeRect(6,6,w-12,h-12);
  c.fillStyle='#2b2d42';c.textAlign='center';c.textBaseline='middle';
  let fs=54;c.font=`bold ${fs}px "Segoe UI",sans-serif`;while(c.measureText(signData.name).width>w-70&&fs>24){fs-=3;c.font=`bold ${fs}px "Segoe UI",sans-serif`}
  c.fillText(signData.name,w/2,56);
  c.font='bold 44px "Segoe UI",sans-serif';c.fillStyle='#c0392b';c.fillText('🍋 Limo  '+signData.price,w/2,116);
  signTex.needsUpdate=true;
}
function setSign(name,price){signData={name:name||'Limo',price:price||''};drawSign()}
function buildStand(S){
  clearGroup(standG);standAnims=[];const g=standG,U=S.upg,F=S.staff;
  const W=U.counter2?7.4:U.counter1?5.2:3.8;
  box(g,0x9a6a3a,W,1.1,1.1,0,0,0,false,.12);box(g,0xcf9b5c,W+.25,.14,1.35,0,1.1,0,false,.06);
  for(const sx of[-1,1])for(const z of[-.5,.5])cyl(g,0x7a5230,.09,3.4,sx*(W/2),0,z);
  const n=Math.round(W/.6);for(let i=0;i<n;i++){const aw=box(g,i%2?0xffffff:0xe5484d,W/n+.01,.12,2.6,-W/2+W/n*(i+.5),3.4,.3,false,.05);aw.rotation.x=.16}
  box(g,0xe5484d,W+.1,.36,.1,0,3.05,1.62,true,.04);
  // Wimpel & Lichter
  const cols=[0xffd23f,0x4caf50,0x3b82f6,0xff6b9d];for(let i=0;i<Math.round(W/.5);i++){const f=cone(g,cols[i%4],.14,.3,-W/2+.3+i*.5,2.7,1.66,true);f.rotation.x=Math.PI;f.position.y=2.9}
  for(let i=0;i<Math.round(W/.7);i++)sph(g,lampMat,.07,-W/2+.35+i*.7,3.02,1.7,true);
  const cv=document.createElement('canvas');cv.width=512;cv.height=160;signCtx=cv.getContext('2d');signTex=new THREE.CanvasTexture(cv);signTex.encoding=THREE.sRGBEncoding;signTex.anisotropy=4;
  signData={name:S.name,price:S.price};drawSign();
  const sw=Math.min(W*.9,5.2);box(g,0x7a5230,sw+.25,1.75,.18,0,3.9,-.2,false,.1);
  const sp=new THREE.Mesh(new THREE.PlaneGeometry(sw,sw*160/512),new THREE.MeshStandardMaterial({map:signTex,roughness:.6,emissive:C(0xffffff),emissiveMap:signTex,emissiveIntensity:.15}));sp.position.set(0,4.77,-.1);g.add(sp);
  if(U.neon){const neon=new THREE.MeshBasicMaterial({color:0xff4fd8});neon.userData.cached=false;[[5.68,sw+.45,.1],[3.88,sw+.45,.1]].forEach(([y,w,h])=>box(g,neon,w,h,.1,0,y,0,true,.04));box(g,neon,.1,1.9,.1,-(sw+.45)/2,3.88,0,true,.04);box(g,neon,.1,1.9,.1,(sw+.45)/2,3.88,0,true,.04)}
  // Theke
  const pit=cyl(g,0xffe066,.23,.55,-W/2+.7,1.24,.1,true);pit.material=new THREE.MeshStandardMaterial({color:C(0xffe066),roughness:.15,transparent:true,opacity:.85,envMapIntensity:1.5});box(g,0xffe066,.1,.3,.1,-W/2+.95,1.52,.1,true,.03);
  for(let i=0;i<3;i++)cyl(g,U.cups?0xf5c542:0xffffff,.13,.32,-W/2+1.6+i*.34,1.24,.2,true);
  box(g,0x333b4a,.55,.4,.45,W/2-.7,1.24,-.1,false,.08);box(g,0x7ee0a0,.4,.2,.05,W/2-.7,1.52,.12,true,.02);
  for(let i=0;i<4;i++)sph(g,0xffe14d,.16,-.4+i*.3,1.4,.3,true);
  const crate=(x,z)=>{box(g,0xb78a52,1,.5,.8,x,0,z,false,.1);for(let i=0;i<5;i++)sph(g,0xffe14d,.18,x-.3+i*.15,.62,z+(i%2)*.1,true)};crate(-W/2-1.2,-.4);crate(-W/2-1.2,-1.4);
  if(U.storage1||U.storage2){const sh=new THREE.Group();for(const y of[.9,1.7,2.5])box(sh,0xa87a4a,2.4,.1,.6,0,y,0,true,.03);box(sh,0x7a5230,.1,2.6,.6,-1.2,0,0,true,.03);box(sh,0x7a5230,.1,2.6,.6,1.2,0,0,true,.03);for(let i=0;i<5;i++){box(sh,pickA(BRIGHT),.4,.4,.4,-.9+i*.45,1,0,true,.08);box(sh,0xffffff,.4,.4,.4,-.9+i*.45,1.8,0,true,.08)}if(U.storage2)for(let i=0;i<5;i++)box(sh,0xffe14d,.4,.4,.4,-.9+i*.45,2.6,0,true,.08);sh.position.set(0,0,-1.6);g.add(sh)}
  if(U.cooler||U.icemaker){const c=U.icemaker?0xb8c4d4:0x3b82f6;box(g,c,1.5,.9,.9,W/2+1.3,0,-.2,false,.15);box(g,0xffffff,1.6,.12,1,W/2+1.3,.9,-.2,true,.05);if(U.icemaker)box(g,0x7ee0ff,.8,.5,.05,W/2+1.3,.2,.3,true,.02)}
  if(U.counter2){[-2.6,2.6].forEach(x=>[-.5,.5].forEach(z=>{const w=cyl(g,0x222831,.45,.2,x,0,z,true);w.rotation.z=Math.PI/2}))}
  if(U.parasol){const p=new THREE.Group();cyl(p,0xeeeeee,.06,2.9,0,0,0);const c=cone(p,0x3b82f6,2,.9,0,2.6,0);c.scale.y=.7;sph(p,0xffffff,.1,0,3.6,0,true);p.position.set(W/2+3,0,3.4);g.add(p);cyl(g,0xa87a4a,.8,.08,W/2+3,.75,3.4);cyl(g,0x666b75,.08,.75,W/2+3,0,3.4)}
  if(U.benches){bench(g,-W/2-3.6,3,.4,0x2f7d5b);bench(g,-W/2-5.6,5.3,.4,0x2f7d5b)}
  if(U.fan){const f=new THREE.Group();box(f,0x555b66,.3,.35,.3,0,0,0,true,.05);cyl(f,0x555b66,.05,.5,0,.35,0);const h=new THREE.Group();h.position.set(0,.95,0);for(let i=0;i<3;i++){const b=ell(h,0xcfd8e3,.16,.85,.04,0,0,0,true);b.rotation.z=i*Math.PI*2/3}f.add(h);f.position.set(W/2-.3,1.24,.3);g.add(f);standAnims.push((dt,t)=>h.rotation.z=t*9)}
  if(U.sound){[-1,1].forEach(s=>{box(g,0x222831,.5,.8,.4,s*(sw/2+.5),3.5,0,true,.08);sph(g,0x666b75,.12,s*(sw/2+.5),3.7,.21,true);sph(g,0x888e99,.17,s*(sw/2+.5),3.35,.21,true)})}
  if(U.organic){const pl=new THREE.Group();cyl(pl,0xc0714a,.3,.4,0,0,0);for(let i=0;i<5;i++)sph(pl,0x3aa85a,.2,Math.cos(i*1.3)*.2,.7+i*.05,Math.sin(i*1.3)*.2,true);pl.position.set(-W/2-.3,0,1.2);g.add(pl)}
  const server=makePerson({body:0xffffff,skin:0xf1c27d,hair:0x6b3f1d,hat:'cap',capc:0xffd23f,scale:1.05,long:true});server.position.set(0,0,-.55);g.add(server);SC.server=server;
  if(U.counter2){const s2=makePerson({body:0xffffff,skin:0xc68642,hair:0x1d1d1d,hat:'cap',capc:0xffd23f,scale:1.05});s2.position.set(-2.2,0,-.55);g.add(s2);const s3=makePerson({body:0xffffff,skin:0xf5d0a9,hair:0xd8a94a,hat:'cap',capc:0xffd23f,scale:1.05});s3.position.set(2.2,0,-.55);g.add(s3)}
  if(F.cashier){const p=makePerson({body:0x3b82f6,skin:0xe0a96d,hair:0x2b1d14,scale:1.05});p.position.set(W/2-1.6,0,-.55);g.add(p)}
  let helper=null;if(F.helper){helper=makePerson({body:0x4caf50,skin:0xf5d0a9,hair:0x8a5a2b,scale:1.05,hat:'cap',capc:0x4caf50});helper.position.set(-W/2+1.2,0,-1.2);g.add(helper)}
  standAnims.push((dt,t)=>{
    animPerson(server,0,0);server.userData.armR.rotation.x=-.5+Math.sin(t*3)*.15*(SC.serving?1:0);server.position.y=Math.abs(Math.sin(t*2.2))*.03;
    if(helper){const m=SC.making?1:0;animPerson(helper,0,0);helper.userData.armL.rotation.x=-.9+Math.sin(t*10)*.4*m;helper.userData.armR.rotation.x=-.9-Math.sin(t*10)*.4*m}
  });
  if(F.clown){const cl=makePerson({body:0xff4fa3,skin:0xffffff,hair:0x59c36a,hat:'clown',scale:1.1,legs:0xffe14d});cl.position.set(-6,0,6);g.add(cl);let tx=-6,tz=6,ph=0,wait=0;
    standAnims.push((dt,t)=>{const dx=tx-cl.position.x,dz=tz-cl.position.z,d=Math.hypot(dx,dz);if(d<.2){wait-=dt;if(wait<=0){tx=-7+Math.random()*14;tz=4.5+Math.random()*3;wait=1.2+Math.random()*2}animPerson(cl,t*8,0);cl.position.y=Math.abs(Math.sin(t*4))*.25}else{cl.position.x+=dx/d*1.6*dt;cl.position.z+=dz/d*1.6*dt;cl.rotation.y=Math.atan2(dx,dz);ph+=dt*8;animPerson(cl,ph,1);cl.position.y=Math.abs(Math.sin(ph))*.12}})}
  if(F.flyer){const fl=makePerson({body:0xf97316,skin:0xe0a96d,hair:0x2b1d14,hat:'cap',capc:0xf97316,scale:1});box(fl.userData.armR,0xffffff,.35,.01,.25,0,-.3,.15,true,0);fl.position.set(-16,0,9);g.add(fl);let dir=1,ph=0;
    standAnims.push((dt)=>{fl.position.x+=dir*1.3*dt;if(fl.position.x>16)dir=-1;if(fl.position.x<-16)dir=1;fl.rotation.y=dir>0?Math.PI/2:-Math.PI/2;ph+=dt*7;animPerson(fl,ph,1);fl.position.y=Math.abs(Math.sin(ph))*.05;fl.userData.armR.rotation.x=-1.3})}
  SC.standW=W;if(lantern)lantern.position.set(0,3,1.4);
}
function standSlot(i,servers){
  if(servers>=2&&i<2&&SC.standW>6)return i===0?[-2.2,1.9]:[2.2,1.9];
  if(i<servers)return [0,1.9];
  return [((i%2)?.3:-.3),2.9+(i-servers)*.95];
}

/* ---------- Kundenfiguren ---------- */
function addCustomerMesh(gk,x,z){const m=personForGroup(gk);m.position.set(x,0,z);crowdG.add(m);return m}
function removeMesh(m){if(!m)return;crowdG.remove(m);disposeTree(m)}

/* ---------- Frame ---------- */

/* ---------- Gebäude/Objekte zwischen Kamera und Bude werden durchsichtig ---------- */
let fadeList=null,fadeActive=new Map(),fadeTick=0;
const _fb=new THREE.Box3(),_fr=new THREE.Ray(),_fv=new THREE.Vector3(),_fd=new THREE.Vector3(),_ft=new THREE.Vector3();
function buildFadeList(){
  fadeList=[];fadeActive.clear();worldG.updateMatrixWorld(true);
  worldG.traverse(o=>{if(!o.isMesh||o===groundMesh||!o.geometry)return;
    _fb.setFromObject(o);_fb.getSize(_fv);
    if(_fv.y>.25&&Math.min(_fv.x,_fv.z)>1.2&&_fv.x<260&&_fv.z<260)fadeList.push({m:o,box:_fb.clone()})});
}
function updateFade(){
  if(!fadeList)buildFadeList();
  _ft.set(cam.tx,cam.ty,cam.tz);_fd.subVectors(_ft,camera.position);const len=_fd.length()*.92;_fd.normalize();_fr.set(camera.position,_fd);
  for(const e of fadeList){
    let hit=false;
    _fb.copy(e.box).expandByScalar(3.2);
    if(_fb.containsPoint(camera.position))hit=true;
    else{const p=_fr.intersectBox(_fb,_fv);if(p&&p.distanceTo(camera.position)<len)hit=true}
    if(hit&&!fadeActive.has(e.m)){
      const orig=e.m.material,cl=orig.clone();cl.transparent=true;cl.depthWrite=false;cl.userData.fade=true;
      e.m.userData.origMat=orig;e.m.material=cl;e.m.castShadow=e.m.userData.cs=e.m.castShadow;fadeActive.set(e.m,{op:1,tgt:.14});
    }
    const st=fadeActive.get(e.m);if(st)st.tgt=hit?.14:1;
  }
}
function stepFade(dt){
  for(const [m,st] of fadeActive){
    st.op+=(st.tgt-st.op)*Math.min(1,dt*9);m.material.opacity=st.op;
    if(st.tgt===1&&st.op>.985){m.material.dispose();m.material=m.userData.origMat;fadeActive.delete(m)}
  }
}
function sceneFrame(dt){
  simT+=dt;
  for(const f of worldAnims)f(dt,simT);for(const f of standAnims)f(dt,simT);
  for(const c of clouds){c.position.x+=c.userData.v*dt;if(c.position.x>140)c.position.x=-140}
  if(rainObj){const a=rainObj.geometry.attributes.position;for(let i=0;i<a.count;i+=2){let y=a.getY(i)-28*dt;if(y<0)y=30;a.setY(i,y);a.setY(i+1,y-1.1)}a.needsUpdate=true}
  if(snowObj){const a=snowObj.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-2.2*dt;if(y<0)y=30;a.setY(i,y);a.setX(i,a.getX(i)+Math.sin(simT+i)*.01)}a.needsUpdate=true}
  if(weatherKey==='rain'){flashT-=dt;if(flashT<=0){flash=.35;flashT=7+Math.random()*9;if(SC.onThunder)setTimeout(SC.onThunder,400+Math.random()*900)}}
  if(flash>0){flash-=dt;const k=Math.max(0,flash)/.35;hemi.intensity=HEMB.rain*(.7+.3*Math.sin(.9))+k*2.6;if(flash<=0)applyTime(timeU,false)}
  for(let i=bubbles.length-1;i>=0;i--){const b=bubbles[i];b.age+=dt;b.s.position.y+=dt*.8;const k=b.age/b.life;b.s.material.opacity=k<.7?1:Math.max(0,1-(k-.7)/.3);if(k>=1){fxG.remove(b.s);b.s.material.dispose();bubbles.splice(i,1)}}
  placeCam();if((fadeTick++&3)===0)updateFade();stepFade(dt);skyMesh.position.copy(camera.position);renderer.render(scene,camera);
}
