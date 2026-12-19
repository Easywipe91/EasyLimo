'use strict';
/* ===== Ton: alles live per WebAudio erzeugt (keine Dateien) ===== */
const AU={ctx:null,sfxOn:true,musOn:true,mute:false,mode:'plan',amb:{loc:0,weather:'sunny',on:false},layers:{},noise:null,step:0,nextT:0,timer:null,birdT:null};
try{const s=JSON.parse(localStorage.getItem('limo3d_audio')||'{}');if(s.sfx===false)AU.sfxOn=false;if(s.mus===false)AU.musOn=false}catch(e){}
function auSave(){try{localStorage.setItem('limo3d_audio',JSON.stringify({sfx:AU.sfxOn,mus:AU.musOn}))}catch(e){}}

function auStart(){
  if(AU.ctx){if(AU.ctx.state==='suspended')AU.ctx.resume().catch(()=>{});return}
  try{
    const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
    const c=AU.ctx=new Ctx();
    AU.master=c.createGain();AU.master.gain.value=.9;AU.master.connect(c.destination);
    AU.sfxG=c.createGain();AU.sfxG.gain.value=AU.sfxOn?1:0;AU.sfxG.connect(AU.master);
    AU.ambG=c.createGain();AU.ambG.gain.value=AU.sfxOn?1:0;AU.ambG.connect(AU.master);
    AU.musG=c.createGain();AU.musG.gain.value=AU.musOn?.5:0;AU.musG.connect(AU.master);
    const len=c.sampleRate*14,b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);let l=0;
    for(let i=0;i<len;i++){const w=Math.random()*2-1;l=(l+.02*w)/1.02;d[i]=(w*.5+l*3)*.5}
    const xf=c.sampleRate*2;/* Loop-Naht weich überblenden, damit kein Pulsieren hörbar ist */
    for(let i=0;i<xf;i++){const a=i/xf;d[i]=d[i]*a+d[len-xf+i]*(1-a)}
    AU.noise=b;
    mkLayer('wind',c.createBiquadFilter(),f=>{f.type='lowpass';f.frequency.value=260;return 0});
    mkLayer('rain',c.createBiquadFilter(),f=>{f.type='highpass';f.frequency.value=1500;return 0});
    mkLayer('crowd',c.createBiquadFilter(),f=>{f.type='bandpass';f.frequency.value=520;f.Q.value=.7;return 0});
    mkLayer('waves',c.createBiquadFilter(),f=>{f.type='lowpass';f.frequency.value=700;return 1});
    mkLayer('traffic',c.createBiquadFilter(),f=>{f.type='lowpass';f.frequency.value=160;return 0});
    auAmbient();auMusicMode(AU.mode);
    AU.timer=setInterval(auSched,90);
  }catch(e){AU.ctx=null}
}
function mkLayer(name,filter,setup){
  const c=AU.ctx,src=c.createBufferSource();src.buffer=AU.noise;src.loop=true;
  const lfo=setup(filter),g=c.createGain();g.gain.value=0;src.connect(filter);filter.connect(g);g.connect(AU.ambG);src.start();
  let l=null;if(lfo){l=c.createOscillator();l.frequency.value=.07;const lg=c.createGain();lg.gain.value=.02;l.connect(lg);lg.connect(g.gain);l.start()}
  AU.layers[name]={g,filter};
}
function auSetSfx(on){AU.sfxOn=on;auSave();if(AU.ctx){AU.sfxG.gain.setTargetAtTime(on?1:0,AU.ctx.currentTime,.05);AU.ambG.gain.setTargetAtTime(on?1:0,AU.ctx.currentTime,.05)}}
function auSetMusic(on){AU.musOn=on;auSave();if(AU.ctx)AU.musG.gain.setTargetAtTime(on?.5:0,AU.ctx.currentTime,.2)}

/* Umgebung je Standort/Wetter */
const LOC_AMB={0:{wind:.2},1:{wind:.15,crowd:.25},2:{wind:.25,crowd:.1},3:{waves:.7,crowd:.2},4:{crowd:.4},5:{crowd:.6},6:{traffic:.35,crowd:.4},7:{crowd:.55}};
function auAmbient(o){
  if(o)Object.assign(AU.amb,o);if(!AU.ctx)return;
  const t=AU.ctx.currentTime,L=Object.assign({wind:0,rain:0,crowd:0,waves:0,traffic:0},LOC_AMB[AU.amb.loc]||{}),w=AU.amb.weather;
  if(w==='rain'){L.rain=.7;L.wind+=.2;L.crowd*=.4}if(w==='cold')L.wind+=.25;if(w==='hot'||w==='sunny')L.wind*=.25;
  const k=AU.amb.on?.07:.025;
  for(const n in AU.layers)AU.layers[n].g.gain.setTargetAtTime((L[n]||0)*k*(n==='rain'?1.4:1),t,.6);
  clearTimeout(AU.birdT);
  if(AU.amb.on&&(w==='sunny'||w==='hot'||w==='cloudy')&&[0,1,2,3].includes(AU.amb.loc))birdLoop();
}
function birdLoop(){
  AU.birdT=setTimeout(()=>{if(AU.ctx&&AU.sfxOn&&!AU.mute)chirp();birdLoop()},1800+Math.random()*4200);
}
function chirp(){
  const c=AU.ctx,t=c.currentTime,n=2+Math.floor(Math.random()*3),f0=2400+Math.random()*1800;
  for(let i=0;i<n;i++){const o=c.createOscillator(),g=c.createGain(),s=t+i*.09;o.type='sine';o.frequency.setValueAtTime(f0+Math.random()*500,s);o.frequency.exponentialRampToValueAtTime(f0*1.4,s+.06);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.025,s+.01);g.gain.exponentialRampToValueAtTime(.0005,s+.08);o.connect(g);g.connect(AU.ambG);o.start(s);o.stop(s+.1)}
}

/* Effekte */
function tone(f,t0,dur,type,vol,dest,slide){
  const c=AU.ctx,o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+dur);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.008);g.gain.exponentialRampToValueAtTime(.0004,t0+dur);o.connect(g);g.connect(dest||AU.sfxG);o.start(t0);o.stop(t0+dur+.05);
}
function burst(t0,dur,freq,vol,type,q){
  const c=AU.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=AU.noise;f.type=type||'lowpass';f.frequency.value=freq;if(q)f.Q.value=q;
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.03);g.gain.exponentialRampToValueAtTime(.0004,t0+dur);s.connect(f);f.connect(g);g.connect(AU.sfxG);s.start(t0,Math.random()*1.5);s.stop(t0+dur+.05);
}
let lastCoin=0;
function sfx(n){
  if(!AU.ctx||!AU.sfxOn||AU.mute)return;const c=AU.ctx,t=c.currentTime;
  switch(n){
    case 'coin':{if(t-lastCoin<.06)return;lastCoin=t;const f=1040+Math.random()*180;tone(f,t,.14,'sine',.11);tone(f*1.5,t+.07,.22,'sine',.1);tone(f*3,t+.07,.1,'triangle',.02);break}
    case 'sad':tone(300,t,.25,'triangle',.07,null,170);break;
    case 'pour':burst(t,.7,1100,.07,'bandpass',1.2);break;
    case 'click':tone(720,t,.05,'square',.025);break;
    case 'buy':tone(660,t,.1,'triangle',.1);tone(880,t+.08,.1,'triangle',.1);tone(1320,t+.16,.25,'triangle',.1);break;
    case 'bell':[523,659,784,1047].forEach((f,i)=>tone(f,t+i*.11,.7,'sine',.09));break;
    case 'end':[392,523,659,784].forEach((f,i)=>{tone(f,t+i*.14,.5,'triangle',.1);tone(f/2,t+i*.14,.5,'sine',.06)});tone(1047,t+.6,1,'triangle',.1);break;
    case 'alarm':tone(520,t,.18,'square',.04);tone(390,t+.2,.3,'square',.04);break;
    case 'thunder':burst(t,2.6,170,.5,'lowpass');break;
    case 'miles':[784,988,1175,1568].forEach((f,i)=>tone(f,t+i*.09,.5,'triangle',.1));break;
    case 'whoosh':burst(t,.25,900,.05,'bandpass',.8);break;
  }
}

/* Musik: heitere Marimba-Akkorde */
const CH=[[0,4,7],[-3,0,4],[-7,-3,0],[-5,-1,2]]; // C, Am, F, G (relativ zu C)
const PENT=[0,2,4,7,9,12,14,16];
const mf=s=>261.63*Math.pow(2,s/12);
function auMusicMode(m){AU.mode=m}
function auSched(){
  if(!AU.ctx||!AU.musOn||AU.ctx.state!=='running')return;
  const c=AU.ctx,bpm=AU.mode==='day'?112:92,sp=60/bpm/2;
  if(AU.nextT<c.currentTime-.2)AU.nextT=c.currentTime+.05;
  while(AU.nextT<c.currentTime+.35){
    const st=AU.step++,bar=Math.floor(st/8)%8,ch=CH[Math.floor(bar/2)%4],i=st%8,t=AU.nextT;
    const arp=[0,1,2,1,0,2,1,2][i],note=ch[arp]+(i%2?12:0);
    mallet(mf(note+12),t,.5,.09);
    if(i===0||i===4)tone(mf(ch[0]-12),t,.5,'sine',.13,AU.musG);
    if(i===0)pad(ch,t,sp*8);
    if((AU.mode==='day'&&Math.random()<.5)||(AU.mode!=='day'&&Math.random()<.22)){const m=PENT[Math.floor(Math.random()*PENT.length)]+ (ch[0]>-4?0:-0);mallet(mf(m+12+ (Math.random()<.3?12:0)),t+sp*.5,.7,.07)}
    AU.nextT+=sp;
  }
}
function mallet(f,t,d,v){tone(f,t,d,'sine',v,AU.musG);tone(f*4,t,.12,'sine',v*.25,AU.musG)}
function pad(ch,t,d){const c=AU.ctx;ch.forEach(n=>{const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.value=mf(n);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.6);g.gain.linearRampToValueAtTime(0,t+d);o.connect(g);g.connect(AU.musG);o.start(t);o.stop(t+d+.1)})}
