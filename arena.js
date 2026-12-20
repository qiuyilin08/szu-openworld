import * as T from './three.js';
import {court,lights,runner,paintToy,colours,equipment} from './neon.js';

const $=id=>document.getElementById(id);
const names=['','玩具拳套','玩具武士刀 · 泡棉','玩具 AK-47 · 彩弹','彩色玩具手榴弹'];
const actions=['','近身出拳','泡棉横扫','按住连发 · 右键瞄准 · R 补弹','按住蓄力 · 松开投掷'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const put=(id,value)=>{const n=$(id);if(n.textContent!==String(value))n.textContent=value};
function sound(){
 let ctx;
 function enable(){
  try{ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}
 }
 function play(start,end,len,vol=.062,type='sine'){
  if(ctx?.state!=='running')return;
  const t=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(start,t);
  osc.frequency.exponentialRampToValueAtTime(end,t+len);
  gain.gain.setValueAtTime(vol,t);gain.gain.exponentialRampToValueAtTime(.0001,t+len);
  osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+len);
 }
 return {enable,play};
}
export async function createArena(renderer,buffer,campus){
 const a=(await WebAssembly.instantiate(buffer)).instance.exports;
 const view=renderer.domElement,world=new T.Scene(),layer=new T.Scene();
 const eye=new T.PerspectiveCamera(70,1,.035,210),handCam=new T.PerspectiveCamera(68,1,.035,6);
 layer.add(handCam);lights(layer);court(world,campus);
 const animate=equipment(handCam),tones=sound();
 const mem=(at,len)=>new Float32Array(a.memory.buffer,at,len);
 const origin=mem(a.origin(),3),team=mem(a.players(),8*32),path=mem(a.trajectory(),49*3),burst=mem(a.splash(),3);
 function circle(r,w,c){
  const m=new T.Mesh(new T.RingGeometry(r-w,r,52),new T.MeshBasicMaterial({color:c,side:T.DoubleSide,transparent:true,depthWrite:false}));
  m.rotation.x=-Math.PI/2;world.add(m);return m;
 }
 const roster=Array.from({length:32},(_,i)=>{
  const root=new T.Group();world.add(root);
  return {root,tick:runner(root,i)};
 });
 const paint=new T.Mesh(new T.SphereGeometry(1,14,10),new T.MeshBasicMaterial({color:colours[3]}));
 const from=new T.Vector3(),to=new T.Vector3();
 let paintAt=-10,previousScore=0;
 world.add(paint);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(path,3));
 const arc=new T.Line(geometry,new T.LineDashedMaterial({color:0xffed72,dashSize:.36,gapSize:.16}));
 arc.frustumCulled=false;world.add(arc);
 const zone=circle(4.15,.09,0xffed72),cross=circle(.49,.16,0xffffff),wave=circle(1,.09,0xffb75c);
 const pellet=paintToy(world);pellet.scale.setScalar(1.25);
 const sparks=new T.InstancedMesh(new T.BoxGeometry(.095,.16,.1),new T.MeshBasicMaterial({color:0xffffff}),36);
 for(let i=0;i<36;i++)sparks.setColorAt(i,new T.Color(colours[i%4+1]));
 sparks.frustumCulled=false;world.add(sparks);
 const mat=new T.Matrix4();
 const held=new Set(),dir=new T.Vector3(),icons=[...document.querySelectorAll('#loadout button')];
 let pending=0,active=false,paused=false,aiming=false,trigger=false,charging=false,ads=0,yaw=0,pitch=-.04,elapsed=0;
 let serial=0,hits=0,blasts=0,attackAt=-10,hitAt=-10,burstAt=-10,startAt=0,started=false,charge=0;
 const locked=()=>document.pointerLockElement===view;
 function clear(){
  held.clear();pending=0;aiming=trigger=charging=false;charge=0;
 }
 function begin(){
  clear();a.start(+$('squad').value);yaw=0;pitch=-.04;
  serial=hits=blasts=elapsed=ads=0;attackAt=hitAt=burstAt=-10;
  paused=false;started=true;paintAt=-10;previousScore=0;
  $('arenaPause').hidden=true;
  $('result').hidden=true;
  setTool(3);
 }
 function setTool(id){
  a.choose(id);pending=0;aiming=trigger=charging=false;charge=0;attackAt=-10;
  icons.forEach((b,i)=>b.classList.toggle('chosen',i===id-1));
  put('weaponName',names[id]);put('actionLabel',actions[id]);
  tones.play(410,640,.064,.032);
 }
 function pause(value){
  paused=value;clear();
  if(value&&locked())document.exitPointerLock();
  $('arenaPause').hidden=!paused;
 }
 function enter(){
  active=true;document.body.classList.add('inArena');$('arena').hidden=false;
  tones.enable();if(!started)begin();else pause(false);
  view.focus();
 }
 function leave(){
  active=false;clear();
  if(locked())document.exitPointerLock();
  document.body.classList.remove('inArena');$('arena').hidden=true;view.focus();
 }
 function pointer(dx,dy){
  if(!active||paused)return;
  const k=ads>.5 ? .0013 : .0028;
  yaw-=dx*k;pitch=clamp(pitch-dy*k,-1.3,1.12);
 }
 function aim(){
  dir.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
 }
 function press(){
  if(paused||!a.remaining())return;
  tones.enable();aim();
  if(a.selected()===4){
   if(!charging&&!a.waiting()){charging=true;startAt=elapsed;charge=0}
  }else{trigger=true;pending=a.play(dir.x,dir.y,dir.z)?0:.12}
 }
 function release(){
  if(charging){
   aim();a.toss(-Math.sin(yaw),-Math.cos(yaw),charge);
  }
  charging=trigger=false;charge=0;
 }
 function key(e,down){
  const code=e.code;
  if(!down){held.delete(code);if(code==='KeyF'&&!held.has('Mouse0'))release();return}
  if(e.repeat)return;
  if(code==='Escape'){
   clear();
   if(locked())document.exitPointerLock();
   return;
  }
  if(code==='KeyB'){leave();return}
  if(code==='KeyP'){pause(!paused);return}
  if(code==='KeyT'){begin();return}
  if(paused)return;
  held.add(code);
  if(/^Digit[1-4]$/.test(code))setTool(+code.at(-1));
  if(code==='KeyR'&&a.selected()===3&&a.paint()<12){a.refill();tones.play(245,64,.17)}
  if(code==='KeyF')press();
 }
 function down(e){
  if(paused||!a.remaining())return;
  if(e.button===0){
   if(!locked())try{view.requestPointerLock()?.catch(()=>{})}catch{}
   held.add("Mouse0");press();
  }else if(e.button===2)aiming=true;
 }
 window.addEventListener('pointerup',e=>{
  if(!active||e.pointerType!=='mouse')return;
  if(e.button===0){held.delete('Mouse0');if(!held.has('KeyF'))release()}
  if(e.button===2)aiming=false;
 });
 view.addEventListener('contextmenu',e=>{if(active)e.preventDefault()});
 document.addEventListener('pointerlockchange',()=>{if(active&&!locked())clear()});
 window.addEventListener('blur',()=>{if(active)pause(true)});
 $('exitArena').onclick=leave;$('resumeArena').onclick=()=>{pause(false);view.focus()};
 $('again').onclick=()=>{begin();view.focus()};
 $('squad').onchange=()=>{begin();view.focus()};
 icons.forEach((b,i)=>b.onclick=()=>{setTool(i+1);view.focus()});
 function render(dt,pad){
  if(paused)dt=0;
  elapsed+=dt;
  const k=code=>Number(held.has(code));
  yaw+=(k('ArrowLeft')-k('ArrowRight'))*dt*1.86;
  pitch=clamp(pitch+(k('ArrowUp')-k('ArrowDown'))*dt*1.2,-1.3,1.12);
  aim();
  const f=pad.power?pad.f:k('KeyW')-k('KeyS'),s=pad.power?pad.s:k('KeyD')-k('KeyA');
  const dx=-Math.sin(yaw)*f+Math.cos(yaw)*s,dz=-Math.cos(yaw)*f-Math.sin(yaw)*s;
  for(let rest=dt;rest>.000001;rest-=1/60){
   a.advance(Math.min(rest,1/60),dx,dz,k('ShiftLeft')||k('ShiftRight')||pad.power>.72,k('Space'));
   held.delete('Space');
   if(trigger||pending>0){
    if(a.play(dir.x,dir.y,dir.z))pending=0;
    else pending-=Math.min(rest,1/60);
   }
  }
  if(a.actions()!==serial){
   serial=a.actions();attackAt=elapsed;
   if(a.selected()===3){
    tones.play(735,169,.13,.071,'triangle');
    paintAt=elapsed;
    from.set(origin[0],origin[1]+1.48,origin[2]).addScaledVector(dir,1);
    to.copy(from).addScaledVector(dir,15);
    from.x+=.12*Math.cos(yaw)*(1-ads);from.z-=.12*Math.sin(yaw)*(1-ads);from.y-=.13;
    const index=a.last()*8;
    if(index>=0)to.set(team[index],1.18,team[index+1]);
   }
   else tones.play(a.selected()===2?820:160,72,.21,.055,'triangle');
  }
  if(a.marked()!==hits){hits=a.marked();hitAt=elapsed;
   put('bonus','+ '+(a.score()-previousScore));previousScore=a.score();
   tones.play(870,1630,.125,.052)}
  if(a.splashesMade()!==blasts){blasts=a.splashesMade();burstAt=elapsed;tones.play(196,920,.39,.092,'triangle')}
  const id=a.selected(),flash=elapsed-hitAt<.18;
  ads+=((aiming&&id===3?1:0)-ads)*(1-Math.exp(-13*dt));
  eye.aspect=handCam.aspect=view.clientWidth/view.clientHeight;
  const narrow=Math.min(1,Math.max(0,(1-eye.aspect)/.56));
  eye.fov=70+13*narrow-25*ads;
  handCam.fov=68+narrow*39;eye.updateProjectionMatrix();handCam.updateProjectionMatrix();
  eye.position.fromArray(origin);eye.position.y+=1.48;eye.rotation.set(pitch,yaw,0,'YXZ');
  const focus=a.pick(dir.x,dir.y,dir.z);
  let closestAngle=Math.PI;
  for(let i=0;i<roster.length;i++){
   const person=roster[i];
   person.root.visible=i<a.count();
   if(!person.root.visible)continue;
   person.tick(team,dt,elapsed,i===focus);
   if(!team[i*8+6]){
    const angle=Math.atan2(origin[0]-team[i*8],origin[2]-team[i*8+1])-yaw;
    const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
    if(Math.abs(delta)<Math.abs(closestAngle))closestAngle=delta;
   }
  }
  const halfFov=Math.atan(Math.tan(eye.fov*Math.PI/360)*eye.aspect);
  const cue=$('turnCue');
  cue.hidden=paused||!a.remaining()||Math.abs(closestAngle)<halfFov;
  if(!cue.hidden)put('turnCue',closestAngle<0?'队员在右侧  ›':'‹  队员在左侧');
  $('reticle').classList.toggle('focus',focus>=0);
  const agePaint=elapsed-paintAt;
  paint.visible=agePaint<.17;
  if(paint.visible){
   paint.position.lerpVectors(from,to,agePaint/.17);
   paint.scale.setScalar(.075+.115*(agePaint/.17));
  }
  if(charging)charge=Math.min(1,elapsed-startAt);
  const show=id===4&&a.preview(-Math.sin(yaw),-Math.cos(yaw),charge);
  arc.visible=zone.visible=cross.visible=!!show;
  if(show){
   geometry.attributes.position.needsUpdate=true;
   arc.computeLineDistances();
   zone.position.set(path[144],.042,path[146]);cross.position.copy(zone.position);
   zone.material.opacity=.68+.26*Math.sin(elapsed*5);
  }
  const flight=a.progress();
  pellet.visible=flight>=0;
  if(pellet.visible){
   pellet.rotation.set(flight*9,0,flight*11);
   const p=flight*48,i=Math.min(47,Math.floor(p)),j=i*3;
   pellet.position.set(...[0,1,2].map(k=>path[j+k]+(p-i)*(path[j+3+k]-path[j+k])));
  }
  const age=elapsed-burstAt;
  wave.visible=sparks.visible=age<.65;
  if(wave.visible){
   wave.position.set(burst[0],.06,burst[2]);wave.scale.setScalar(4.15*(1-(1-age/.65)**3));
   wave.material.opacity=1-age/.65;
   for(let i=0;i<36;i++){
    const radius=age*(3+i%7),u=i*2.4;
    mat.makeRotationZ(i+age*8);
    mat.setPosition(burst[0]+radius*Math.cos(u),.18+Math.sin(age/.65*Math.PI)*(1+.54*(i%6)),burst[2]+radius*Math.sin(u));
    sparks.setMatrixAt(i,mat);
   }
   sparks.instanceMatrix.needsUpdate=true;
  }
  animate(id,elapsed,attackAt,ads,a.filling(),charge,Math.min(1,Math.abs(f)+Math.abs(s)),a.waiting(),serial);
  put('runnersLeft',a.remaining()+' / '+a.count());put('points',a.score().toString().padStart(5,'0'));
  put('gameTime',Math.floor(a.clockTime()/60)+':'+String(Math.floor(a.clockTime()%60)).padStart(2,'0'));
  put('chain',a.streak()>1?a.streak()+' 连击':'');
  put('readout',id===3?(a.filling()?'补弹中':a.paint()+' / 12'):id===4?(a.waiting()?a.waiting().toFixed(1)+' s':charging?Math.floor(charge*100)+'%':'就绪'):'∞');
  $('reticle').classList.toggle('impact',flash);
  $('bonus').style.opacity=clamp(1.5-(elapsed-hitAt)*2,0,1);
  $('bonus').style.transform='translateY('+Math.max(-27,-(elapsed-hitAt)*32)+'px)';
  $('reticle').style.setProperty('--gap',(ads>.65?5:9)+(id===3?Math.max(0,1-(elapsed-attackAt)*9)*8:0)+'px');
  if(a.remaining()===0&&$('result').hidden){
   clear();
   if(locked())document.exitPointerLock();
   $('result').hidden=false;put('summary',a.score()+' 分　·　最高 '+a.record()+' 连击　·　再来一局请点重开');
  }
  renderer.autoClear=false;renderer.clear();renderer.render(world,eye);renderer.clearDepth();renderer.render(layer,handCam);renderer.autoClear=true;
 }
 return {get active(){return active},get paused(){return paused},get tool(){return a.selected()},get aiming(){return aiming},
  toggleAim(){if(!paused&&a.selected()===3)aiming=!aiming},
  use(held,cancel){if(cancel){charging=trigger=false;pending=charge=0}else if(held)press();else release()},
  enter,leave,key,pointer,down,render,wheel:d=>!paused&&setTool((a.selected()+Math.sign(d)+3)%4+1)};
}


