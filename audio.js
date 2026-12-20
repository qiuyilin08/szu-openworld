// Synthesised Web Audio effects. One shared mixer, unlocked by a user gesture.
let ctx,bus,noise,muted=false;
const preference='szu.soundOff';
try{muted=localStorage.getItem(preference)==='1'}catch{}
function volume(){
 if(!bus)return;
 const t=ctx.currentTime;
 bus.gain.cancelScheduledValues(t);
 bus.gain.setTargetAtTime(muted||document.hidden?0:.68,t,.008);
}
function enable(){
 if(muted)return;
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   bus=ctx.createGain();bus.connect(ctx.destination);volume();
   noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
   const data=noise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
 }catch{}
}
for(const event of ['pointerdown','touchend','keydown'])window.addEventListener(event,enable,{capture:true,passive:true});
document.addEventListener('visibilitychange',volume);
function voice(type,start,end,duration,level,delay=0,attack=.004){
 if(muted||document.hidden||!bus||!noise)return;
 const t=ctx.currentTime+delay,g=ctx.createGain(),hiss=type==='noise';
 const src=hiss?ctx.createBufferSource():ctx.createOscillator();
 let hz;
 if(hiss){
  src.buffer=noise;
  const filter=ctx.createBiquadFilter();
  filter.type='bandpass';filter.Q.value=.86;hz=filter.frequency;
  src.connect(filter).connect(g);
 }else{
  src.type=type;hz=src.frequency;src.connect(g);
 }
 hz.setValueAtTime(start,t);hz.exponentialRampToValueAtTime(end,t+duration);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+attack);
 g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 g.connect(bus);
 if(hiss)src.start(t,Math.random()*.35);else src.start(t);
 src.stop(t+duration+.01);
}
const note=(f,d=.22,v=.07,t=0)=>voice('sine',f,f,d,v,t);
const hiss=(...p)=>voice('noise',...p);
function play(event,n=0){
 if(muted||!bus||document.hidden)return;
 const j=.94+Math.random()*.12;
 switch(event){
 case 'step':
  voice('sine',155*j,62,.105,.072+n*.028);
  hiss(730*j,260,.11,.20+n*.08);hiss(2450,1160,.066,.055,.023);break;
 case 'jump':hiss(400,1300,.17,.11);voice('sine',180,350,.14,.033);break;
 case 'land':voice('sine',176,49,.20,.14);hiss(1250,220,.21,.36);break;
 case 'bike':note(1175,.44,.083);note(1760,.31,.036);note(1568,.41,.073,.085);break;
 case 'park':hiss(1300,340,.11,.25);voice('triangle',375,120,.13,.09,.065);break;
 case 'brake':hiss(2700,490,.31,.25);voice('sine',730,290,.21,.026,.025);break;
 case 'wheel':hiss(2600*j,1050,.041,.049);hiss(540,390,.16,.06+n*.06);break;
 case 'switch':hiss(2200,700,.08,.14);note(600,.087,.03,.04);break;
 case 'load':hiss(2200,350,.15,.25);hiss(750,1800,.11,.18,.14);break;
 case 'ready':note(990,.11,.055);note(1320,.15,.04,.053);break;
 case 'use':
  if(n===1){hiss(500,260,.16,.26);voice('sine',230,67,.13,.10)}
  if(n===2)hiss(470,3150,.30,.25,0,.077);
  if(n===3){voice('triangle',510*j,86,.115,.136);hiss(3400,650,.086,.19);voice('sine',260,125,.09,.044,.035)}
  if(n===4){hiss(1500,350,.27,.2);voice('sine',285,660,.28,.053)}
  break;
 case 'hit':note(785+55*n,.15,.069);note(1175+55*n,.19,.049,.065);break;
 case 'splash':
  hiss(600,3300,.44,.34,0,.041);
  for(let i=0;i<7;i++)voice('sine',210+67*i,550+102*i,.13,.064,i*.042);break;
 case 'finish':[523,659,784,1047].forEach((f,i)=>note(f,.38,.074,i*.094));break;
 }
}
let stride=0,braking=false;
function travel(distance,speed,ride,brake){
 if(brake&&speed>.48&&!braking)play('brake');
 braking=brake;
 if(speed<.08){stride=0;return}
 stride+=distance;
 const interval=ride?.46:Math.min(1.36,.69+.18*Math.max(0,speed-1.45));
 if(stride>=interval){stride%=interval;play(ride?'wheel':'step',Math.min(speed/5,1))}
}
const buttons=[];
function sync(){
 for(const btn of buttons){
  btn.title=muted?'开启音效':'静音';
  btn.setAttribute('aria-label',btn.title);
  btn.setAttribute('aria-pressed',String(!muted));
  btn.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-5v16l-5-5H3Z"/><path d="'+(muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14')+'"/></svg>';
 }
}
for(const id of ['tools','matchTools']){
 const btn=document.createElement('button');btn.className='soundSwitch';
 btn.onclick=()=>{
  muted=!muted;
  try{localStorage.setItem(preference,muted?'1':'0')}catch{}
  enable();volume();sync();
  if(!muted)play('ready');
  btn.blur();
 };
 document.getElementById(id).append(btn);buttons.push(btn);
}
sync();
export const audio={play,travel};

