/* =====================================================================
   Limo-Imperium 3D – Grafik-Ausbau
   Blätterkronen, Grashalme, Oberflächen, Wasser & Pfützen mit Spiegelung,
   Figuren mit Gelenken, Nachbearbeitung, Qualitätsstufen
   ===================================================================== */
const GFX={q:'high',mode:'auto',mob:Math.min(innerWidth,innerHeight)<700,frames:0,acc:0,onAuto:null};
const GFX_N={high:'Hoch',mid:'Mittel',low:'Niedrig'};
try{const s=localStorage.getItem('limo3d_gfx');if(s==='high'||s==='mid'||s==='low')GFX.mode=s}catch(e){}
GFX.q=GFX.mode==='auto'?(GFX.mob?'mid':'high'):GFX.mode;
const GQ={high:{grass:26000,px:9e6,pr:2,sh:2048},mid:{grass:11000,px:3.4e6,pr:1.5,sh:2048},low:{grass:3500,px:1.6e6,pr:1.25,sh:1024}};
const gq=()=>GQ[GFX.q];

/* ---------- Gemeinsame Shader-Werte ---------- */
const _blk=(()=>{const t=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1,THREE.RGBAFormat);t.needsUpdate=true;return t})();
const GU={uT:{value:0},uWet:{value:0},uHas:{value:0},uRef:{value:_blk},uRM:{value:new THREE.Matrix4()},uSky:{value:new THREE.Color(.7,.8,.9)},uStand:{value:2}};
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
uniform float uT,uWet,uHas;uniform sampler2D uRef;uniform mat4 uRM;uniform vec3 uSky;
vec3 mirror(vec2 xz,vec2 off){vec4 r=uRM*vec4(xz.x,.05,xz.y,1.);return mix(uSky,texture2D(uRef,clamp(r.xy/r.w+off,.002,.998)).rgb,uHas);}
vec2 rainRings(vec2 p){vec2 s=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?1.6:2.3)+float(k)*7.3,i=floor(q),f=fract(q)-.5;float r=h21(i+float(k)*3.1),t=fract(uT*(.7+r*.5)+r*7.);vec2 o=(vec2(h21(i+2.7),h21(i+9.1))-.5)*.4;float d=length(f-o);s+=normalize(f-o+1e-4)*sin((d-t*.5)*38.)*smoothstep(.09,0.,abs(d-t*.5))*(1.-t);}return s;}
`;
function patch(m,color,key,o){
  o=o||{};
  m.onBeforeCompile=s=>{
    for(const k in GU)if(k!=='uStand')s.uniforms[k]=GU[k];if(o.u)Object.assign(s.uniforms,o.u);
    s.vertexShader='varying vec3 vWP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWP=(modelMatrix*wq).xyz;');
    let f='varying vec3 vWP;\n'+NOISE+(o.head||'')+'\n'+s.fragmentShader;
    f=f.replace('#include <color_fragment>','#include <color_fragment>\nvec3 gN=normalize(cross(dFdx(vWP),dFdy(vWP)));float upN=smoothstep(.75,.97,abs(gN.y));float pud=0.;vec2 rr=vec2(0.);\n'+color+
      (o.noWet?'':`\nif(uWet>.01){float gr=upN*step(vWP.y,.2);pud=gr*uWet*smoothstep(${o.pud||'.53,.6'},vn(vWP.xz*.23+3.)*.68+vn(vWP.xz*.9)*.32);diffuseColor.rgb*=mix(1.,.74,uWet*max(gr,upN*.6));if(pud>.01){rr=rainRings(vWP.xz)*uWet;diffuseColor.rgb*=mix(1.,.45,pud);}}`));
    if(!o.noWet)f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.42,uWet*upN*.7);roughnessFactor=mix(roughnessFactor,.12,pud);')
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(pud>.01){vec3 vd=normalize(cameraPosition-vWP);float fr=.22+.6*pow(1.-max(vd.y,0.),2.2);gl_FragColor.rgb=mix(gl_FragColor.rgb,mirror(vWP.xz,rr*.012)+(rr.x+rr.y)*.07,pud*fr);}');
    if(o.frag)f=o.frag(f);
    s.fragmentShader=f;
  };m.customProgramCacheKey=()=>key;return m;
}
const COLF={
  wood:'float g1=vn(vec2((vWP.x+vWP.z)*1.3,vWP.y*16.));float g2=vn(vec2((vWP.x+vWP.z)*4.,vWP.y*55.));if(upN>.5){g1=vn(vec2(vWP.x*1.3,vWP.z*14.));g2=vn(vec2(vWP.x*4.,vWP.z*50.));}diffuseColor.rgb*=.74+.36*g1+.16*g2;',
  soft:'float n1=vn(vWP.xz*3.+vWP.y*2.7)*.6+vn(vWP.xy*9.+vWP.z*7.)*.4;diffuseColor.rgb*=.92+.15*n1;',
  leafc:'float l1=vn(vWP.xz*1.4+vWP.y);diffuseColor.rgb*=mix(vec3(.8,.87,.72),vec3(1.18,1.12,.92),l1);',
  roof:'float ry=vWP.y*3.4;float rw=floor(ry);float rx=(vWP.x+vWP.z)*1.5+mod(rw,2.)*.5;float rh=h21(vec2(rw,floor(rx)));float ed=smoothstep(0.,.16,fract(ry))*smoothstep(0.,.07,fract(rx))*smoothstep(0.,.07,1.-fract(rx));diffuseColor.rgb*=(.84+.26*rh)*mix(.62,1.,ed);',
  wall:'float wy=fract(vWP.y*2.6);diffuseColor.rgb*=(.95+.08*vn(vWP.xz*2.+vWP.y*3.))*mix(.86,1.,smoothstep(0.,.1,wy));',
  ground:'float b1=vn(vWP.xz*.11),b2=vn(vWP.xz*.5+9.);float b3=vn(vWP.xz*vec2(9.,6.));diffuseColor.rgb*=mix(vec3(.74,.84,.62),vec3(1.02,1.,.8),b1*.65+b2*.35)*(.82+.24*b3);',
  sand:'float b1=vn(vWP.xz*.13);float rp=sin(vWP.z*7.+vn(vWP.xz*.6)*7.+vWP.x*.6);diffuseColor.rgb*=(.92+.1*b1+.035*rp+.06*vn(vWP.xz*14.));',
  path:'diffuseColor.rgb*=.86+.16*vn(vWP.xz*1.1)+.1*vn(vWP.xz*13.);'
};
const _M0=M,_hs={};
M=function(c,r,me){
  const m=_M0(c,r,me);if(m.userData.gx)return m;m.userData.gx=1;new THREE.Color(c).getHSL(_hs);const h=_hs.h,sa=_hs.s,l=_hs.l;
  const k=h>.04&&h<.115&&sa>.22&&sa<.62&&l>.2&&l<.66?'wood':h>.22&&h<.42&&sa>.2?'leafc':'soft';return patch(m,COLF[k],k);
};
const texMat={};
function surfM(c,k){const id=k+c;if(texMat[id])return texMat[id];const m=new THREE.MeshStandardMaterial({color:C(c),roughness:.8,envMapIntensity:.35});m.userData.cached=true;return texMat[id]=patch(m,COLF[k],k)}
const roofM=c=>surfM(c,'roof'),wallM=c=>surfM(c,'wall');
const groundMat=(m,k)=>patch(m,COLF[k],'g'+k,{pud:k==='ground'?'.6,.68':k==='sand'?'.66,.74':'.5,.57'});

/* ---------- Geometrien zusammenfügen (mit Vertexfarben) ---------- */
const _wc=new THREE.Color(1,1,1);
function mergeGeo(parts){ // [geo,Color|null,Matrix4]
  let nv=0,ni=0;for(const p of parts){nv+=p[0].attributes.position.count;ni+=p[0].index?p[0].index.count:p[0].attributes.position.count}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),K=new Float32Array(nv*3),U=new Float32Array(nv*2),I=new Uint32Array(ni),v=new THREE.Vector3(),nm=new THREE.Matrix3();let o=0,io=0;
  for(const [g,c0,m] of parts){const c=c0||_wc,pa=g.attributes.position,na=g.attributes.normal,ca=g.attributes.color,n=pa.count;nm.getNormalMatrix(m);
    for(let i=0;i<n;i++){const j=(o+i)*3;v.fromBufferAttribute(pa,i).applyMatrix4(m);P[j]=v.x;P[j+1]=v.y;P[j+2]=v.z;v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();N[j]=v.x;N[j+1]=v.y;N[j+2]=v.z;
      if(ca){K[j]=c.r*ca.getX(i);K[j+1]=c.g*ca.getY(i);K[j+2]=c.b*ca.getZ(i)}else{K[j]=c.r;K[j+1]=c.g;K[j+2]=c.b}}
    if(g.index){const a=g.index.array;for(let i=0;i<a.length;i++)I[io+i]=a[i]+o;io+=a.length}else{for(let i=0;i<n;i++)I[io+i]=o+i;io+=n}o+=n}
  const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(P,3));r.setAttribute('normal',new THREE.BufferAttribute(N,3));r.setAttribute('color',new THREE.BufferAttribute(K,3));r.setAttribute('uv',new THREE.BufferAttribute(U,2));r.setIndex(new THREE.BufferAttribute(I,1));return r;
}
const _to=new THREE.Object3D();
function mtx(sx,sy,sz,x,y,z,rx,ry,rz){_to.position.set(x,y,z);_to.scale.set(sx,sy,sz);_to.rotation.set(rx||0,ry||0,rz||0);_to.updateMatrix();return _to.matrix.clone()}

/* ---------- Laub ---------- */
function leafBall(nL,seg,big){
  const R=rng(77+nL),P=[],N=[],U=[],I=[],s=new THREE.SphereGeometry(nL?.44:.5,seg,Math.round(seg*.75));
  if(!nL){const a=s.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=1+.07*Math.sin(x*17+y*9)*Math.cos(z*15-y*11);a.setXYZ(i,x*k,y*k,z*k)}s.computeVertexNormals()}
  P.push(...s.attributes.position.array);N.push(...s.attributes.normal.array);U.push(...s.attributes.uv.array);I.push(...s.index.array);
  const n=new THREE.Vector3(),t=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),d=new THREE.Vector3();
  for(let i=0;i<nL;i++){
    const y=1-2*(i+.5)/nL,a=i*2.39996,r=Math.sqrt(1-y*y);n.set(Math.cos(a)*r,y,Math.sin(a)*r);
    t.set(R()-.5,R()-.5,R()-.5).cross(n).normalize();b.crossVectors(n,t);d.copy(t).multiplyScalar(.8).addScaledVector(n,.25+R()*.5).normalize();
    const L=(.13+R()*.07)*big,W=(.045+R()*.025)*big;c.copy(n).multiplyScalar(.42+R()*.05);const o=P.length/3;
    for(const [k,w] of[[0,0],[.45,W],[.45,-W],[1,0]]){P.push(c.x+d.x*L*k+b.x*w,c.y+d.y*L*k+b.y*w,c.z+d.z*L*k+b.z*w);const m=n.clone().addScaledVector(d,.25).normalize();N.push(m.x,m.y,m.z);U.push(0,0)}
    I.push(o,o+1,o+2,o+1,o+3,o+2,o,o+2,o+1,o+1,o+2,o+3);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return mkShared(g);
}
const BALL={full:leafBall(400,14,1),light:leafBall(180,9,1.3),low:leafBall(0,12,1)};
const ball1=()=>GFX.q==='high'?BALL.full:GFX.q==='mid'?BALL.light:BALL.low;
const ballFar=()=>GFX.q==='high'?BALL.light:BALL.low;
const crownC={};
function crownGeo(lod,v){ // ganze Baumkrone als ein Netz, 4 Formen
  const id=lod+v;if(crownC[id])return crownC[id];const R=rng(900+v),b=BALL[lod];
  const T=[[0,2.6,0,1.35,1],[.85,2.3,.35,1,.9],[-.8,2.35,-.2,1.05,.94],[.1,3.4,.1,1,1.12],[.2,2.2,-.85,.9,.84],[-.2,2.2,.8,.85,.92]];
  return crownC[id]=mkShared(mergeGeo(T.map(([x,y,z,r,k])=>{const q=.9+R()*.22;return [b,new THREE.Color(k*1.02,k,k*.93),mtx(r*2.1*q,r*1.95*q,r*2.1*q,x+(R()-.5)*.25,y+(R()-.5)*.2,z+(R()-.5)*.25,R()*3,R()*6,0)]})));
}
const pineC={};
function pineGeo(det){
  if(pineC[det])return pineC[det];const P=[],N=[],K=[],U=[],I=[],S=det?26:14,R=rng(5);
  const T=det?[[1.55,1.7,.75],[1.35,1.55,1.5],[1.12,1.45,2.25],[.88,1.35,3],[.6,1.35,3.75]]:[[1.5,2.4,.9],[1.2,2,2.2],[.9,1.7,3.3]];
  T.forEach(([r,h,y],ti)=>{const o=P.length/3,of=R()*6;
    for(let ring=0;ring<3;ring++)for(let i=0;i<=S;i++){const a=(i%S)/S*Math.PI*2+of,j=i%2,rr=ring===0?0:ring===1?r*.55*(j?1.05:.9):r*(j?1.05:.74),yy=ring===0?y+h:ring===1?y+h*.42:y+(j?-.16:.12);P.push(Math.cos(a)*rr,yy,Math.sin(a)*rr);const l=Math.hypot(1,.55);N.push(Math.cos(a)/l,.55/l,Math.sin(a)/l);const k=ring===2&&j?1.3:ring===0?.95:.8+ti*.05;K.push(k*.98,k,k*.9);U.push(0,0)}
    const w=S+1;for(let q=0;q<2;q++)for(let i=0;i<S;i++){const a=o+q*w+i;I.push(a,a+1,a+w,a+1,a+w+1,a+w)}
    const c=P.length/3;P.push(0,y+.25,0);N.push(0,-1,0);K.push(.45,.5,.45);U.push(0,0);for(let i=0;i<S;i++)I.push(c,o+2*w+i,o+2*w+i+1)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return pineC[det]=mkShared(g);
}
let _jc=null;function jagCone(){if(_jc)return _jc;const S=16,P=[0,.5,0],N=[0,1,0],U=[0,0],I=[];for(let i=0;i<S;i++){const a=i/S*Math.PI*2,j=i%2,r=j?.54:.38;P.push(Math.cos(a)*r,j?-.5:-.4,Math.sin(a)*r);N.push(Math.cos(a)*.88,.47,Math.sin(a)*.88);U.push(0,0);I.push(0,1+(i+1)%S,1+i)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return _jc=mkShared(g)}
const leafMats={};
function leafM(c){if(leafMats[c])return leafMats[c];const m=new THREE.MeshStandardMaterial({color:C(c),vertexColors:true,roughness:.72,envMapIntensity:.4});m.userData.cached=true;return leafMats[c]=patch(m,COLF.leafc,'leafv')}
const nearLod=(x,z)=>GFX.q==='low'?'low':GFX.q==='high'&&Math.abs(x)<32&&z>-26&&z<26?'full':'light';
fluffTree=function(p,x,z,s,leaf,R){
  s=s||1;R=R||Math.random;const t=new THREE.Group();cylLo(t,0x7a5230,.2*s,2*s,0,0,0,false);add(t,G_CONE,0x7a5230,.75*s,.6*s,.75*s,0,.28*s,0,true);
  for(const [a,b] of[[.5,.3],[-.5,-.1],[.1,-.5]])rod(t,0x7a5230,[0,1.2*s,0],[a*s,2.1*s,b*s],.08*s);
  const m=add(t,crownGeo(nearLod(x,z),Math.floor(R()*4)),leafM(leaf||0x58b85f),s,s,s,0,0,0);m.rotation.y=R()*6;
  t.position.set(x,0,z);p.add(t);if(nearSway(x,z)){sway.push([t,R()*6]);t.userData.dyn=true}return t;
};
pineTree=function(p,x,z,s,R){
  s=s||1;R=R||Math.random;const t=new THREE.Group();cylLo(t,0x6b4628,.18*s,1.4*s,0,0,0,false);
  const m=add(t,pineGeo(nearLod(x,z)==='full'?1:0),leafM(pickA([0x2f8f55,0x37985a,0x2c8450],R)),s,s,s,0,0,0);m.rotation.y=R()*6;
  t.position.set(x,0,z);p.add(t);if(nearSway(x,z)){sway.push([t,R()*6]);t.userData.dyn=true}return t;
};
bushL=function(p,x,z,s,R){const c=pickA([0x4fa856,0x5fbf62,0x3f9a52,0x6cc56e],R),b=ball1();add(p,b,c,2.3*s,1.6*s,2.1*s,x,.6*s,z).rotation.y=R()*6;add(p,b,c,1.6*s,1.3*s,1.6*s,x+.9*s,.5*s,z+.3*s).rotation.y=R()*6;for(let i=0;i<7;i++)dot(p,pickA([0xffffff,0xff9ac2,0xffd23f],R),.07,x+(R()-.5)*2*s,.6*s+R()*.7*s,z+.5*s+R()*.4*s);blockC(x,z,1.2*s)};
patches=function(){};

/* ---------- Wiese mit Halmen im Wind ---------- */
let PONDS=[];
const inPond=(x,z,k)=>PONDS.some(p=>((x-p[0])/(p[2]*k))**2+((z-p[1])/(p[3]*k))**2<1);
const grassFree=(x,z)=>!(z>7.9&&z<12.5)&&!inPond(x,z,1.13)&&!PAVED.some(q=>x>q[0]&&x<q[2]&&z>q[1]&&z<q[3])&&!PSEG.some(q=>segDist(x,z,q[0],q[1])<q[2]);
let grassGeo=null,grassMat=null;
const _lawn0=lawn;
lawn=function(g,R,n,area,cols){
  _lawn0(g,R,n*.45,area,cols);
  if(!grassGeo){
    const r=rng(31),P=[],N=[],K=[],I=[];for(let b=0;b<6;b++){const a=b*1.05+r(),q=.05+r()*.12,cx=Math.cos(a)*q,cz=Math.sin(a)*q,h=.17+r()*.15,w=.028,tx=-Math.sin(a)*w,tz=Math.cos(a)*w,o=P.length/3,le=.1+r()*.08;
      P.push(cx-tx,0,cz-tz,cx+tx,0,cz+tz,cx+Math.cos(a)*le,h,cz+Math.sin(a)*le);for(let k=0;k<3;k++)N.push(Math.cos(a)*.2,1,Math.sin(a)*.2);K.push(.62,.72,.55,.62,.72,.55,1.22,1.18,.95);I.push(o,o+1,o+2,o,o+2,o+1)}
    grassGeo=new THREE.BufferGeometry();grassGeo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));grassGeo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));grassGeo.setAttribute('color',new THREE.Float32BufferAttribute(K,3));grassGeo.setIndex(I);mkShared(grassGeo);
    grassMat=new THREE.MeshStandardMaterial({roughness:.9,envMapIntensity:.2,vertexColors:true});grassMat.userData.cached=true;
    grassMat.onBeforeCompile=s=>{s.uniforms.uT=GU.uT;s.uniforms.uStand=GU.uStand;s.vertexShader='uniform float uT,uStand;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 ip=instanceMatrix[3].xyz;float wv=sin(uT*1.6+ip.x*.35+ip.z*.25)+.5*sin(uT*3.1+ip.x);transformed.x+=wv*.15*position.y;
      transformed.y*=mix(.4,1.,smoothstep(.6,3.2,abs(ip.x)+max(0.,.5-ip.z)*3.));if(abs(ip.x)<uStand&&ip.z>-3.2&&ip.z<.9)transformed*=0.;`)};
  }
  const cnt=gq().grass,im=new THREE.InstancedMesh(grassGeo,grassMat,cnt),o=new THREE.Object3D(),c=new THREE.Color(),big=GFX.q==='low'?1.8:GFX.q==='mid'?1.3:1;let k=0,gu=0;
  while(k<cnt&&gu++<cnt*4){const x=(R()+R()-1)*38,z=1+(R()+R()-1)*30;if(!grassFree(x,z))continue;
    o.position.set(x,0,z);o.rotation.y=R()*6;const s=(.7+R()*.7);o.scale.set(s*big,s,s*big);o.updateMatrix();im.setMatrixAt(k,o.matrix);const v=Math.sin(x*.4+z*.2)*.5+Math.sin(z*.55-x*.15)*.5;c.setHSL(.27+v*.02+R()*.015,.5,.4+v*.04+R()*.05).convertSRGBToLinear();im.setColorAt(k,c);k++}
  im.count=k;im.receiveShadow=true;im.frustumCulled=false;im.userData.noFade=true;g.add(im);
};

/* ---------- Wasser ---------- */
let WATERS=0;
function waterMat(kind,cx,cz,rx,rz){
  WATERS++;if(kind==='pond')PONDS.push([cx,cz,rx,rz]);
  const sea=kind==='sea';const m=new THREE.MeshStandardMaterial({color:C(sea?0x1489c4:kind==='pond'?0x2f93bf:0x4fb4e0),roughness:.12,metalness:0,envMapIntensity:.7});
  const el={value:new THREE.Vector4(cx||0,cz||0,rx||1,rz||1)};
  return patch(m,(sea?`float dp=smoothstep(-19.,-52.,vWP.z);diffuseColor.rgb=mix(vec3(.16,.62,.62),mix(vec3(.02,.27,.46),vec3(.015,.13,.34),smoothstep(-50.,-110.,vWP.z)),dp);
     float sw=vWP.z+vn(vec2(vWP.x*.22,uT*.25))*3.+sin(uT*.8)*1.1;foam=smoothstep(.55,.95,vn(vWP.xz*vec2(.9,1.6)+vec2(uT*.1,uT*.3))+smoothstep(-24.,-19.5,sw)*.9)*smoothstep(-31.,-20.,sw);
     foam=max(foam,smoothstep(.8,.93,vn(vWP.xz*vec2(.35,1.1)+vec2(uT*.2,-uT*.5)))*.35*smoothstep(-90.,-30.,vWP.z));`
    :`float e=length((vWP.xz-uEl.xy)/uEl.zw);diffuseColor.rgb*=mix(1.5,.75,smoothstep(1.,.35,e));foam=smoothstep(.93,.99,e+vn(vWP.xz*2.5+uT*.3)*.05)*.45;`)+'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.98,1.),foam);','water'+(sea?1:0),
   {noWet:true,head:'float foam=0.;vec3 wn=vec3(0.,1.,0.);uniform vec4 uEl;float wh(vec2 p){return vn(p*1.3+vec2(uT*.45,uT*.2))*.55+vn(p*2.9-vec2(uT*.35,-uT*.5))*.3+vn(p*6.+uT*.7)*.15;}',u:{uEl:el},
    frag:f=>f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {float e=.06,h0=wh(vWP.xz);vec2 d=vec2(wh(vWP.xz+vec2(e,0.))-h0,wh(vWP.xz+vec2(0.,e))-h0)/e*${sea?'.32':'.13'};if(uWet>.01)d+=rainRings(vWP.xz)*.25*uWet;wn=normalize(vec3(-d.x,1.,-d.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`)
     .replace('#include <dithering_fragment>',`#include <dithering_fragment>
      {vec3 vd=normalize(cameraPosition-vWP);float nv=max(dot(vd,wn),0.);float fr=(.1+.8*pow(1.-nv,2.3))*(1.-foam*.8);gl_FragColor.rgb=mix(gl_FragColor.rgb,mirror(vWP.xz,wn.xz*vec2(.09,.12)*smoothstep(75.,18.,distance(cameraPosition,vWP))),clamp(fr,0.,${sea?'.55':'.8'}));
      float sp=vn(vWP.xz*6.+vec2(uT*1.3,-uT));gl_FragColor.rgb+=smoothstep(.8,.98,sp)*(1.-uWet)*.22*smoothstep(70.,25.,distance(cameraPosition,vWP))*vn(vWP.xz*.6+uT*.2);}`)});
}

/* ---------- Fenster mit Innenleben ---------- */
function windowFx(m,step){return patch(m,`float wx=(abs(gN.x)>.6?vWP.z:vWP.x);vec2 gp=vec2(wx/${step},vWP.y/${step});vec2 gf=fract(gp);float bar=1.-smoothstep(.02,.045,min(min(gf.x,1.-gf.x),min(gf.y,1.-gf.y)));
  float sh=smoothstep(.55,.7,vn(vec2(wx*1.7,vWP.y*.9+3.)))*.5+.35*vn(vec2(wx*4.,vWP.y*5.));float gl=smoothstep(.42,.5,fract((wx+vWP.y*.8)*.16))*smoothstep(.72,.6,fract((wx+vWP.y*.8)*.16));
  winK=(1.-sh*.8)*(1.-bar*.85);diffuseColor.rgb=mix(diffuseColor.rgb*(.4+.45*(1.-sh)),vec3(.92,.97,1.),gl*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.91,.86),bar);`,'win'+step,{noWet:true,head:'float winK=1.;',frag:f=>f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=winK*.62;')})}
windowFx(winMat,'1.05');

/* ---------- Palmen ---------- */
let _palm=null;
function palmCrown(){
  if(_palm)return _palm;const P=[],N=[],K=[],U=[],I=[],R=rng(12),v=new THREE.Vector3();
  const tri=(a,b,c,n,k)=>{const o=P.length/3;for(const q of[a,b,c]){P.push(...q);N.push(...n);K.push(k,k,k*.9);U.push(0,0)}I.push(o,o+1,o+2,o,o+2,o+1)};
  for(let f=0;f<11;f++){const a=f/11*6.283+R()*.25,ca=Math.cos(a),sa=Math.sin(a),lift=.5+R()*.35,len=2.9+R()*.5,S=13;let pr=null;
    const at=t=>{const r=t*len;return [ca*r,lift*Math.sin(t*2.2)*1.1-t*t*1.75,sa*r]};
    for(let i=0;i<=S;i++){const t=i/S,p=at(t),q=at(Math.min(1,t+.12)),k=.78+t*.4+(R()-.5)*.1;
      if(pr)tri(pr,p,[p[0],p[1]-.07,p[2]],[0,1,0],.9);
      if(i>0)for(const s of[-1,1]){const w=(.28+.85*Math.sin(Math.PI*Math.min(1,t*.9+.12)))*(1-t*.35),fx=ca*(.42)*w-sa*s*w,fz=sa*.42*w+ca*s*w,e=[p[0]+fx,p[1]-w*.38,p[2]+fz],b=[p[0]+(q[0]-p[0])*1.5,p[1]+(q[1]-p[1])*1.5,p[2]+(q[2]-p[2])*1.5];tri(p,b,e,[-sa*s*.35,.92,ca*s*.35],k)}
      pr=p}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return _palm=mkShared(g);
}

/* ---------- Spiegelung (Wasser & Pfützen) ---------- */
const RF={rt:null,cam:new THREE.PerspectiveCamera(),bias:new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n:0};
function renderMirror(){
  const need=GFX.q==='high'&&(WATERS>0||GU.uWet.value>.05);
  if(!need){GU.uHas.value=0;GU.uRef.value=_blk;return}
  if((RF.n++&1)&&GU.uHas.value)return;
  if(!RF.rt){RF.rt=new THREE.WebGLRenderTarget(768,480,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});RF.rt.texture.encoding=THREE.sRGBEncoding}
  const h=.05,v=RF.cam,p=camera.position;v.position.set(p.x,2*h-p.y,p.z);const up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);v.up.set(up.x,-up.y,up.z);v.lookAt(cam.tx,2*h-cam.ty,cam.tz);v.updateMatrixWorld();v.matrixWorldInverse.copy(v.matrixWorld).invert();v.projectionMatrix.copy(camera.projectionMatrix);
  GU.uRM.value.copy(RF.bias).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
  const pl=new THREE.Plane(new THREE.Vector3(0,1,0),-h-.02).applyMatrix4(v.matrixWorldInverse),cp=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=v.projectionMatrix.elements,q=new THREE.Vector4((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
  cp.multiplyScalar(2/cp.dot(q));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
  GU.uHas.value=0;GU.uRef.value=_blk;const hid=[];worldG.children.forEach(o=>{if(o.isInstancedMesh&&o.material===grassMat&&o.visible){o.visible=false;hid.push(o)}});if(rainObj){rainObj.visible=false;hid.push(rainObj)}
  const sh=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(RF.rt);renderer.render(scene,v);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=sh;hid.forEach(o=>o.visible=true);
  GU.uHas.value=1;GU.uRef.value=RF.rt.texture;
}

/* ---------- Regentropfen auf dem Boden ---------- */
let splash=null;const _so=new THREE.Object3D();
function splashTick(dt){
  if(weatherKey!=='rain'){if(splash)splash.visible=false;return}
  if(!splash){const g=new THREE.RingGeometry(.09,.13,10);g.rotateX(-Math.PI/2);splash=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:0xdcebff,transparent:true,opacity:.5,depthWrite:false}),180);splash.frustumCulled=false;splash.d=[];for(let i=0;i<180;i++)splash.d.push([0,0,Math.random()]);scene.add(splash)}
  splash.visible=true;splash.d.forEach((d,i)=>{d[2]+=dt*2.6;if(d[2]>1){d[2]=Math.random()*.2;d[0]=(Math.random()-.5)*36;d[1]=-9+Math.random()*24}const s=.3+d[2]*1.5;_so.position.set(d[0],.1+(1-d[2])*.05,d[1]);_so.scale.set(s*(1-d[2]*.2),1,s);_so.updateMatrix();splash.setMatrixAt(i,_so.matrix)});splash.instanceMatrix.needsUpdate=true;
}

/* =====================================================================
   Figuren: Knie, Ellenbogen, Gesichter, Frisuren, Kleidung
   ===================================================================== */
const PG={s:new THREE.SphereGeometry(.5,14,10),S:new THREE.SphereGeometry(.5,24,18),c:new THREE.CylinderGeometry(.5,.5,1,12),k:new THREE.CylinderGeometry(.42,.5,1,12),n:new THREE.ConeGeometry(.5,1,14),b:rbox(1,1,1,.12),
  t:new THREE.TorusGeometry(.5,.05,6,20),smile:new THREE.TorusGeometry(.5,.09,6,14,Math.PI),
  body:new THREE.LatheGeometry([[0,.5],[.19,.5],[.222,.56],[.215,.68],[.198,.82],[.19,.93],[.165,1.02],[.095,1.09],[0,1.1]].map(a=>new THREE.Vector2(a[0],a[1])),18),
  skirt:new THREE.LatheGeometry([[.3,.33],[.31,.36],[.255,.55],[.205,.76],[.19,.93]].map(a=>new THREE.Vector2(a[0],a[1])),20)};
const personMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.66,envMapIntensity:.45});personMat.userData.cached=true;
personMat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{float rm=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*(rm*.45+.05)*vec3(1.1,1.,.88);}')};
const eyeMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.12,envMapIntensity:.9});eyeMat.userData.cached=true;
const PEOPLE=new Set();let TEAM=null;
class PB{constructor(){this.p=[]}
  a(g,c,sx,sy,sz,x,y,z,rx,ry,rz){this.p.push([PG[g],C(c),mtx(sx,sy,sz,x,y,z,rx,ry,rz)]);return this}
  mesh(parent,mat,sh){const m=new THREE.Mesh(mergeGeo(this.p),mat||personMat);m.castShadow=sh!==false;m.receiveShadow=true;parent.add(m);return m}}
const shade=(c,k)=>{const q=new THREE.Color(c);q.multiplyScalar(k);q.r=Math.min(1,q.r);q.g=Math.min(1,q.g);q.b=Math.min(1,q.b);return q.getHex()};
makePerson=function(o){
  const g=new THREE.Group(),s=o.scale||1,hs=o.head||1,skin=o.skin||0xf1c27d,sd=shade(skin,.86),body=o.body==null?0xffffff:o.body,legs=o.legs||0x3d4a6b,shoe=o.shoe||pickA([0x3a2f2c,0xffffff,0xc0392b,0x2f3e55]);
  const wear=o.wear||(o.apron?'tee':pickA(['tee','tee','stripe','shirt','hoodie'])),longS=wear==='hoodie'||wear==='shirt',shorts=!!o.shorts,dress=wear==='dress',hair=o.hair===undefined?0x3b2a20:o.hair,hc=hair;
  const U=g.userData,up=new THREE.Group();g.add(up);U.upper=up;
  // Beine mit Knie
  const leg=x=>{const p=new THREE.Group();p.position.set(x,.46,0);new PB().a('c',dress?skin:legs,.165,.22,.17,0,-.1,0).a('s',dress?skin:legs,.16,.14,.16,0,-.2,0).mesh(p);const k=new THREE.Group();k.position.y=-.2;p.add(k);
    const c=shorts||dress?skin:legs,b=new PB().a('k',c,.145,.18,.15,0,-.09,0,Math.PI);b.a('s',shoe,.17,.13,.29,0,-.205,.055).a('s',0xf4f1ea,.175,.05,.3,0,-.238,.055);if(shorts||dress)b.a('c',0xffffff,.13,.05,.135,0,-.15,0);else b.a('t',shade(c,.8),.16,.16,.3,0,-.155,0,Math.PI/2);b.mesh(k);g.add(p);return [p,k]};
  [U.legL,U.kneeL]=leg(-.1);[U.legR,U.kneeR]=leg(.1);
  // Arme mit Ellenbogen
  const arm=x=>{const p=new THREE.Group();p.position.set(x,1,0);new PB().a('s',body,.15,.16,.16,0,-.01,0).a('c',body,.136,.13,.14,0,-.07,0).a('s',longS?body:skin,.104,.12,.104,0,-.15,0).mesh(p);const f=new THREE.Group();f.position.y=-.165;p.add(f);
    const b=new PB().a('k',longS?body:skin,.1,.15,.1,0,-.07,0,Math.PI).a('s',skin,.125,.14,.1,0,-.18,.005).a('s',skin,.045,.08,.05,x>0?-.045:.045,-.165,.045,0,0,x>0?-.5:.5);if(longS)b.a('c',shade(body,.85),.115,.035,.115,0,-.13,0);b.mesh(f);
    const a0=p.add.bind(p);p.add=function(c){c.position.y+=.165;f.add(c);return p};p.userData.raw=a0;up.add(p);return [p,f]};
  [U.armL,U.elbL]=arm(-.25);[U.armR,U.elbR]=arm(.25);
  // Oberkörper
  const B=new PB();if(!dress)B.a('s',legs,.43,.24,.36,0,.52,0);B.a('body',body,1,1,.82,0,0,0).a('c',skin,.15,.14,.15,0,1.1,0);
  if(dress){B.a('skirt',body,1,1,.95,0,0,0).a('t',shade(body,1.25),.42,.36,.5,0,.78,0,Math.PI/2);for(let i=0;i<7;i++){const a=i/7*6.28;B.a('s',0xffffff,.045,.045,.03,Math.cos(a)*.275,.47+(i%2)*.12,Math.sin(a)*.255)}}
  if(wear==='stripe')for(const [y,r] of[[.62,.445],[.74,.425],[.86,.4]])B.a('t',0xffffff,r,r*.83,.75,0,y,0,Math.PI/2);
  if(wear==='shirt'){for(let i=0;i<4;i++)B.a('s',0xffffff,.028,.028,.02,0,.64+i*.1,.176-i*.006);for(const q of[-1,1])B.a('b',shade(body,1.25),.12,.05,.05,q*.055,1.05,.09,.5,0,q*-.5)}
  if(wear==='hoodie')B.a('s',shade(body,.88),.3,.16,.1,0,.67,.15).a('s',shade(body,.9),.36,.2,.24,0,1.03,-.1).a('c',0xffffff,.014,.13,.014,-.05,.96,.155).a('c',0xffffff,.014,.13,.014,.05,.96,.155);
  if(wear==='overall'){B.a('b',legs,.27,.25,.06,0,.8,.145).a('s',legs,.45,.26,.38,0,.6,0);for(const q of[-1,1])B.a('b',legs,.055,.3,.04,q*.11,.96,.1,-.45).a('s',0xffd23f,.045,.045,.03,q*.1,.89,.185)}
  if(o.apron){B.a('b',o.apron,.33,.44,.04,0,.72,.175).a('b',shade(o.apron,1.2),.2,.1,.03,0,.66,.2).a('t',o.apron,.43,.36,.6,0,.72,0,Math.PI/2).a('s',0xffd23f,.09,.07,.03,0,.85,.2)}
  if(o.pack)B.a('b',o.pack,.32,.38,.2,0,.84,-.24).a('b',shade(o.pack,.8),.22,.15,.08,0,.75,-.35).a('b',o.pack,.05,.32,.03,-.12,.9,.155).a('b',o.pack,.05,.32,.03,.12,.9,.155);
  if(o.camera)B.a('b',0x2b2d36,.16,.1,.08,0,.76,.21).a('c',0x4a4f5c,.07,.05,.07,0,.76,.27,Math.PI/2);
  if(o.scarf)B.a('t',o.scarf,.27,.25,1.6,0,1.06,.01,Math.PI/2).a('b',o.scarf,.08,.26,.04,.09,.92,.18).a('b',0xffffff,.082,.05,.042,.09,.87,.182);
  B.mesh(up);
  // Kopf
  const hd=new THREE.Group();hd.position.set(0,1.12,0);up.add(hd);U.head=hd;const y=.265*hs,H=new PB(),e=hs;
  H.a('S',skin,.52*e,.52*e,.49*e,0,y,0).a('s',skin,.36*e,.22*e,.34*e,0,y-.14*e,.045*e);for(const q of[-1,1])H.a('s',skin,.07*e,.12*e,.09*e,q*.262*e,y-.01*e,0).a('s',0xff8d84,.1*e,.055*e,.03*e,q*.155*e,y-.075*e,.195*e,0,q*.6,0);
  H.a('s',sd,.07*e,.06*e,.07*e,0,y-.03*e,.252*e);
  if(Math.random()<.45)H.a('s',0x7a2430,.13*e,.075*e,.04*e,0,y-.125*e,.218*e,-.2).a('s',0xffffff,.1*e,.025*e,.03*e,0,y-.105*e,.234*e,-.2);else H.a('smile',0x8a3a3a,.12*e,.1*e,.14*e,0,y-.095*e,.226*e,.15,0,Math.PI);
  const br=hc==null?0x4a3a30:shade(hc,.8),mood=(Math.random()-.5)*.2;for(const q of[-1,1])H.a('s',br,.105*e,.026*e,.03*e,q*.098*e,y+.135*e,.212*e,0,q*.35,q*(-.12+mood));
  if(o.glass)for(const q of[-1,1])H.a('t',0x3a2f2c,.155*e,.155*e,.18*e,q*.098*e,y+.03*e,.255*e,0,q*.25,0);
  if(o.beard&&hc!=null)H.a('s',hc,.38*e,.26*e,.26*e,0,y-.17*e,.085*e).a('s',hc,.17*e,.05*e,.06*e,0,y-.07*e,.245*e);
  const cov=o.hat&&o.hat!=='band'&&o.hat!=='visor'&&o.hat!=='clown';
  if(hc!=null){const st=o.style||(o.long?pickA(['long','pony','bun','bob']):pickA(['short','short','tuft','curly'])),h2=shade(hc,1.15);
    if(st==='sides')H.a('s',hc,.55*e,.22*e,.4*e,0,y-.01*e,-.08*e);
    else{H.a('S',hc,.565*e,.46*e,.53*e,0,y+.075*e,-.035*e);if(!cov)H.a('s',h2,.4*e,.16*e,.2*e,-.05*e,y+.215*e,.12*e,.35,.2,.2).a('s',hc,.24*e,.14*e,.16*e,.14*e,y+.19*e,.14*e,.3,-.4,-.4)}
    if(st==='long')H.a('s',hc,.52*e,.62*e,.26*e,0,y-.12*e,-.15*e).a('s',hc,.12*e,.42*e,.18*e,-.24*e,y-.1*e,-.02*e).a('s',hc,.12*e,.42*e,.18*e,.24*e,y-.1*e,-.02*e);
    if(st==='bob')H.a('s',hc,.6*e,.36*e,.42*e,0,y-.03*e,-.085*e);
    if(st==='pony')H.a('s',hc,.17*e,.17*e,.16*e,0,y+.1*e,-.3*e).a('s',h2,.15*e,.42*e,.15*e,0,y-.1*e,-.35*e,.25).a('t',0xff7ab8,.11*e,.11*e,.6*e,0,y+.09*e,-.28*e,.3);
    if(st==='bun'&&!cov)H.a('s',h2,.23*e,.21*e,.23*e,0,y+.3*e,-.1*e);
    if(st==='tuft'&&!cov)for(let i=0;i<5;i++)H.a('n',i%2?hc:h2,.12*e,.2*e,.12*e,(i-2)*.075*e,y+.29*e-Math.abs(i-2)*.022*e,.05*e,.5,0,-(i-2)*.25);
    if(st==='curly')for(let i=0;i<13;i++){const a=i*2.4,r=Math.sqrt(i/13)*.23*e;if(!cov||r>.17*e)H.a('s',i%2?hc:h2,.19*e,.18*e,.19*e,Math.cos(a)*r,y+.255*e-r*r*2.6/e,Math.sin(a)*r-.05*e)}}
  const top=y+.2*e,cc=o.capc||0x3b82f6;
  if(o.hat==='straw')H.a('c',0xe8cf7a,.74*e,.025,.72*e,0,top,0,-.06).a('s',0xefd98a,.42*e,.34*e,.42*e,0,top+.03*e,0).a('c',0xc0392b,.43*e,.055*e,.43*e,0,top+.03*e,0);
  else if(o.hat==='cap')H.a('S',cc,.58*e,.4*e,.55*e,0,y+.14*e,-.02*e).a('s',cc,.4*e,.045*e,.36*e,0,y+.145*e,.25*e,.14).a('s',shade(cc,.8),.05*e,.03*e,.05*e,0,y+.345*e,-.02*e).a('s',0xffffff,.12*e,.1*e,.03*e,0,y+.215*e,.235*e,-.45);
  else if(o.hat==='band')H.a('t',0xe5484d,.55*e,.53*e,1.4*e,0,y+.13*e,-.01*e,Math.PI/2-.08);
  else if(o.hat==='clown')H.a('n',0xff4fa3,.36*e,.46*e,.36*e,0,top+.24*e,0).a('s',0xffe14d,.13,.13,.13,0,top+.5*e,0).a('s',0xe5484d,.14*e,.14*e,.14*e,0,y-.03*e,.27*e).a('s',0x59c36a,.26*e,.26*e,.26*e,-.27*e,y+.06*e,-.03).a('s',0x59c36a,.26*e,.26*e,.26*e,.27*e,y+.06*e,-.03);
  else if(o.hat==='visor')H.a('t',0xffffff,.56*e,.54*e,1.3*e,0,y+.14*e,-.01*e,Math.PI/2-.08).a('s',0xffffff,.4*e,.04*e,.34*e,0,y+.15*e,.25*e,.12);
  H.mesh(hd);
  // Augen (blinzeln)
  const ey=new THREE.Group();ey.position.set(0,y+.03*e,0);hd.add(ey);U.eyes=ey;const E=new PB(),ir=o.iris||pickA([0x5a3a20,0x3f6fb0,0x3f8a5a,0x4a2f1c]);
  for(const q of[-1,1])E.a('s',0xffffff,.128*e,.145*e,.07*e,q*.098*e,0,.21*e,0,q*.3,0).a('s',ir,.1*e,.115*e,.036*e,q*.093*e,-.004,.24*e,0,q*.22,0).a('s',0x120c0a,.066*e,.078*e,.028*e,q*.092*e,-.003,.25*e,0,q*.2,0).a('s',0xffffff,.027*e,.03*e,.014*e,q*.09*e+.018*e,.024*e,.262*e).a('s',0xffffff,.013*e,.014*e,.01*e,q*.09*e-.015*e,-.022*e,.263*e);
  E.mesh(ey,eyeMat,false);
  const b=new THREE.Mesh(G_CIRC,blobMat);b.scale.set(.75,1,.7);b.position.y=.03;b.renderOrder=1;g.add(b);
  g.scale.setScalar(s);U.o=Math.random()*20;U.k=0;U.mv=0;U.ph=0;PEOPLE.add(g);return g;
};
animPerson=function(g,ph,mv){const u=g.userData;u.k+=(mv-u.k)*.18;u.ph=ph;const k=u.k,a=Math.sin(ph)*.62*k;u.legL.rotation.x=a;u.legR.rotation.x=-a;u.armL.rotation.x=-a*.85;u.armR.rotation.x=a*.85};
function peopleTick(t){
  for(const g of PEOPLE){const u=g.userData;if(!g.parent){if((u.gone=(u.gone||0)+1)>200)PEOPLE.delete(g);continue}u.gone=0;if(!g.visible)continue;
    const k=u.k,ph=u.ph,sit=u.legL.rotation.x<-.9;
    u.kneeL.rotation.x=sit?1.35:.05+Math.max(0,-Math.cos(ph))*.95*k;u.kneeR.rotation.x=u.legR.rotation.x<-.9?1.35:.05+Math.max(0,Math.cos(ph))*.95*k;
    const el=(r)=>Math.abs(r)>1.5?-.25:-.22-.5*k-(r<-.3?.45:0);u.elbL.rotation.x=el(u.armL.rotation.x);u.elbR.rotation.x=el(u.armR.rotation.x);
    u.upper.rotation.y=Math.sin(ph)*.1*k;u.upper.rotation.z=k>.05?Math.cos(ph)*.035*k:Math.sin(t*.7+u.o)*.018;u.upper.rotation.x=.05*k;u.upper.position.y=(Math.abs(Math.cos(ph))*.03-.015)*k;u.upper.scale.y=1+Math.sin(t*1.9+u.o)*.008*(1-k);
    u.head.rotation.y=(1-k*.7)*(Math.sin(t*.37+u.o)*.3+Math.sin(t*.9+u.o*2)*.12);u.head.rotation.x=Math.sin(t*.53+u.o)*.06;u.head.rotation.z=Math.sin(t*.41+u.o*1.7)*.05;
    const bl=(t+u.o)%3.7;u.eyes.scale.y=bl<.13?.12:1;}
}
personForGroup=function(gk){
  const r=Math.random,o={skin:pickA(SKIN),hair:pickA(HAIR),body:pickA(BRIGHT),legs:pickA([0x3d5a8b,0x4b5563,0x7a5c40,0x2f3e46,0xb8a37a]),long:r()<.5};
  if(o.long&&r()<.4)o.wear='dress';o.beard=!o.long&&r()<.25;o.glass=r()<.14;
  switch(gk){
    case 'kid':o.scale=.68;o.head=1.32;o.beard=false;o.legs=pickA([0x3b6fb8,0x4c9a50,0xe07b2e]);if(o.wear!=='dress'){o.wear=pickA(['overall','stripe','tee']);o.shorts=o.wear!=='overall'}if(r()<.35){o.hat='cap';o.capc=pickA(BRIGHT)}break;
    case 'teen':o.scale=.94;o.head=1.12;o.beard=false;if(o.wear!=='dress')o.wear=pickA(['hoodie','hoodie','tee','stripe']);if(r()<.4)o.pack=pickA(BRIGHT);if(r()<.35){o.hat='cap';o.capc=pickA(BRIGHT)}break;
    case 'senior':o.scale=.95;o.hair=pickA([0xe8e6e2,0xcfcdc8]);o.body=pickA([0x8a9a5b,0x9d7a7a,0x6b7a99,0xb08968]);o.glass=r()<.6;if(o.long)o.style=pickA(['bun','curly','bob']);else{o.style=pickA(['sides','short']);o.wear='shirt';o.beard=r()<.45}if(r()<.35)o.hat='straw';break;
    case 'sport':o.scale=1.03;o.body=pickA([0xe5484d,0x3b82f6,0x14b8a6]);o.legs=0x27303f;o.shorts=true;o.wear='tee';o.style=o.long?'pony':'short';o.hat=r()<.5?'band':'visor';break;
    case 'tourist':o.scale=1;o.body=pickA([0xff6b9d,0xffb020,0x2dd4bf,0xf472b6]);o.legs=0xc8b48a;o.shorts=true;if(o.wear==='dress')o.shorts=false;else o.wear='shirt';o.hat='straw';o.camera=true;if(r()<.5)o.pack=pickA([0x7a5c40,0x4a6a8a]);break;
    default:o.scale=1;if(r()<.12){o.hat='cap';o.capc=pickA(BRIGHT)}
  }
  if(TEAM){o.body=TEAM;o.wear='stripe';o.scarf=TEAM}
  return makePerson(o);
};

/* =====================================================================
   Licht, Nachbearbeitung, Qualität
   ===================================================================== */
const _at0=applyTime;
applyTime=function(u,f){_at0(u,f);const w=duskF,rn=weatherKey==='rain',cl=weatherKey==='cloudy'||weatherKey==='cold';
  sun.intensity*=.88;hemi.intensity*=rn?1.25:cl?1.3:1.6;hemi.color.lerp(C(0xfff0dc),.45);hemi.groundColor.lerp(C(0xc9a27a),.35);if(rn){hemi.color.lerp(C(0x9db8d8),.55);hemi.groundColor.lerp(C(0x7d8a99),.5);sun.color.lerp(C(0xb8cbe0),.7)}renderer.toneMappingExposure*=rn?.76:cl?.88:.8+.12*w;
  GU.uSky.value.copy(skyU.hor.value).lerp(skyU.top.value,.35).multiplyScalar(.8).convertLinearToSRGB()};
const PP={ok:true,ms:true};
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
function ppInit(){
  PP.scene=new THREE.Scene();PP.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);PP.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));PP.q.frustumCulled=false;PP.scene.add(PP.q);
  const V2=()=>({value:new THREE.Vector2()}),mk=(fs,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 v;\n'+fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
  const DEP='uniform highp sampler2D tD;uniform float n,f;float lin(vec2 u){float d=texture2D(tD,u).x*2.-1.;return 2.*n*f/(f+n-d*(f-n));}';
  PP.ao=mk(DEP+`uniform vec2 px,tf;vec3 vp(vec2 u){u=(floor(u/px+.25)+.5)*px;float z=lin(u);return vec3((u*2.-1.)*tf*z,-z);}
   float rn(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
   void main(){vec3 p=vp(v);if(p.z<-90.){gl_FragColor=vec4(1.);return;}vec3 dx1=vp(v+vec2(px.x,0.))-p,dx2=p-vp(v-vec2(px.x,0.)),dy1=vp(v+vec2(0.,px.y))-p,dy2=p-vp(v-vec2(0.,px.y));
   vec3 N=normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2,abs(dy1.z)<abs(dy2.z)?dy1:dy2));float rad=.95/(-p.z*tf.y)*.5,o=0.,a0=rn(gl_FragCoord.xy)*6.283;
   for(int i=0;i<16;i++){float k=(float(i)+.5)/16.,a=a0+float(i)*2.39996;vec2 u=v+vec2(cos(a)*tf.y/tf.x,sin(a))*rad*k;vec3 d=vp(u)-p;float l=length(d);o+=max(0.,dot(d,N)/max(l,.001)-.15)*smoothstep(1.3,.3,l);}
   gl_FragColor=vec4(vec3(clamp(1.-o/16.*2.3,0.,1.)),1.);}`,{tD:{value:null},n:{value:.5},f:{value:500},px:V2(),tf:V2()});
  PP.bl=mk('uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/8.);vec3 c=texture2D(t,v+d*float(i)).rgb;if(th>0.)c*=smoothstep(th,1.,max(c.r,max(c.g,c.b))-.25*min(c.r,min(c.g,c.b))+.12);s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}',{t:{value:null},d:V2(),th:{value:0}});
  PP.fin=mk(DEP+`uniform sampler2D t,tA,tB,tS;uniform vec2 px;uniform float foc,warm,hq;
   void main(){vec3 c=texture2D(t,v).rgb;
   if(hq>.5){float z=lin(v),ao=0.,w=0.;for(int x=-1;x<=2;x++)for(int y=-1;y<=2;y++){vec2 u=v+(vec2(x,y)-.5)*px*2.;float k=exp(-abs(lin(u)-z)*3.);ao+=texture2D(tA,u).x*k;w+=k;}ao/=max(w,.001);
    float coc=smoothstep(0.,1.,(abs(z-foc)-foc*.55)/(foc*2.4));c=mix(c,texture2D(tS,v).rgb,coc*.8);c*=mix(mix(vec3(.42,.34,.42),vec3(1.),ao),vec3(1.),coc*.6);}
   vec3 b=texture2D(tB,v).rgb;c=1.-(1.-c)*(1.-b*(.26+.3*warm));
   float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.1);c=mix(c,c*c*(3.-2.*c),.28);c+=mix(vec3(.022,.008,.035),vec3(.03,.018,-.02),smoothstep(0.,.8,l));
   c*=1.-.2*smoothstep(.45,1.05,length((v-.5)*vec2(1.15,1.2))*1.2);gl_FragColor=vec4(c,1.);}`,{tD:{value:null},n:{value:.5},f:{value:500},t:{value:null},tA:{value:_blk},tB:{value:null},tS:{value:_blk},px:V2(),foc:{value:24},warm:{value:0},hq:{value:1}});
}
function ppSize(w,h){
  const hq=GFX.q==='high';if(PP.w===w&&PP.h===h&&PP.hq===hq)return;for(const k of['main','rA','b1','b2','s1','s2'])if(PP[k]){PP[k].dispose();PP[k]=null}
  PP.w=w;PP.h=h;PP.hq=hq;const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter},T=(k)=>new THREE.WebGLRenderTarget(Math.max(1,Math.floor(w/k)),Math.max(1,Math.floor(h/k)),o);
  PP.main=PP.ms&&renderer.capabilities.isWebGL2?new THREE.WebGLMultisampleRenderTarget(w,h,o):new THREE.WebGLRenderTarget(w,h,o);PP.main.samples=4;PP.main.texture.encoding=THREE.sRGBEncoding;PP.main.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
  PP.b1=T(4);PP.b2=T(4);if(hq){PP.rA=T(2);PP.s1=T(2);PP.s2=T(2)}
}
function ppass(m,rt){PP.q.material=m;renderer.setRenderTarget(rt);renderer.render(PP.scene,PP.cam)}
const _ds=new THREE.Vector2();
function ppRender(){
  if(!PP.scene)ppInit();renderer.getDrawingBufferSize(_ds);const w=_ds.x,h=_ds.y;ppSize(w,h);const hq=PP.hq,sh=renderer.shadowMap.autoUpdate,T=PP.main.texture,D=PP.main.depthTexture;
  T.encoding=THREE.sRGBEncoding;renderer.setRenderTarget(PP.main);
  if(PP.chk!==PP.main){PP.chk=PP.main;const gl=renderer.getContext();if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){if(PP.ms){PP.ms=false;PP.w=0;ppSize(w,h);renderer.setRenderTarget(null);renderer.render(scene,camera);return}throw new Error('fbo')}}
  renderer.render(scene,camera);renderer.shadowMap.autoUpdate=false;T.encoding=THREE.LinearEncoding;
  const F=PP.fin.uniforms,B=PP.bl.uniforms;
  if(hq){const ty=Math.tan(camera.fov*Math.PI/360),u=PP.ao.uniforms;u.tD.value=D;u.px.value.set(1/w,1/h);u.tf.value.set(ty*camera.aspect,ty);ppass(PP.ao,PP.rA);B.th.value=0;B.t.value=T;B.d.value.set(1.35/900*h/w,0);ppass(PP.bl,PP.s1);B.t.value=PP.s1.texture;B.d.value.set(0,1.35/900);ppass(PP.bl,PP.s2)}
  B.t.value=T;B.th.value=.86;B.d.value.set(4/w,0);ppass(PP.bl,PP.b1);B.th.value=0;B.t.value=PP.b1.texture;B.d.value.set(0,5/h);ppass(PP.bl,PP.b2);B.t.value=PP.b2.texture;B.d.value.set(10/w,0);ppass(PP.bl,PP.b1);B.t.value=PP.b1.texture;B.d.value.set(0,10/h);ppass(PP.bl,PP.b2);
  F.tD.value=D;F.t.value=T;F.tA.value=hq?PP.rA.texture:_blk;F.tB.value=PP.b2.texture;F.tS.value=hq?PP.s2.texture:_blk;F.px.value.set(1/w,1/h);F.foc.value=cam.r;F.warm.value=duskF;F.hq.value=hq?1:0;ppass(PP.fin,null);renderer.shadowMap.autoUpdate=sh;
}
function gfxPixelRatio(){const q=gq(),w=innerWidth,h=innerHeight;return Math.min(window.devicePixelRatio||1,q.pr,Math.max(.6,Math.sqrt(q.px/(w*h))))}
function gfxRender(dt){
  GU.uT.value=simT;const wt=weatherKey==='rain'?1:0;GU.uWet.value+=(wt-GU.uWet.value)*Math.min(1,dt*(GFX.snap?1e3:.8));GFX.snap=false;GU.uStand.value=(SC.standW||2)/2+.1;
  peopleTick(simT);splashTick(dt);
  if(GFX.q==='low'||!PP.ok){GU.uHas.value=0;GU.uRef.value=_blk;renderer.setRenderTarget(null);renderer.render(scene,camera)}
  else{try{renderMirror();ppRender()}catch(e){PP.ok=false;renderer.setRenderTarget(null);console.warn('Grafik-Effekte aus:',e&&e.message)}}
}
function setGfx(mode,auto){
  if(!auto){GFX.mode=mode;try{localStorage.setItem('limo3d_gfx',mode)}catch(e){}}
  const q=mode==='auto'?(GFX.mob?'mid':'high'):mode;GFX.frames=GFX.acc=0;if(q===GFX.q)return;GFX.q=q;PP.ok=true;
  const ms=gq().sh;if(sun.shadow.mapSize.x!==ms){sun.shadow.mapSize.set(ms,ms);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
  resizeScene();buildWorld(GFX.loc||0);applyTime(timeU,true);
}
/* Automatik: läuft es ruckelig, eine Stufe herunter */
function gfxAuto(rdt){
  if(GFX.mode!=='auto'||GFX.q==='low'||document.hidden||rdt>=.1&&GFX.frames<90)return;
  if(++GFX.frames<90)return;GFX.acc+=rdt;const n=GFX.frames-90;if(n<120)return;const fps=n/GFX.acc;GFX.frames=GFX.acc=0;
  if(fps<(GFX.mob?23:38)){const q=GFX.q==='high'?'mid':'low';setGfx(q,true);if(GFX.onAuto)GFX.onAuto(q)}
}
