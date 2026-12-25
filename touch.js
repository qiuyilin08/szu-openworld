// One pointer per control. The stick and the view can be dragged independently.
export const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const byId=id=>document.getElementById(id);
const icons={
 jump:'M12 21V4M5 11l7-7 7 7M4 21h16',
 bike:'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M23 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 16l4-8 4 8H5M13 16l4-8M19 16l-3-12h-3M7 8h10M6 5h4',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 7.5v.5',
 brake:'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0M10 9v6M14 9v6',
 cam:'M3 7h5l2-3h4l2 3h5v12H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 aim:'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0M12 1v6m0 10v6M1 12h6m10 0h6',
 use:'M12 2l2.8 6.8 7.2 1-5.4 5 1.4 7.2-6-3.6L6 22l1.4-7.2-5.4-5 7.2-1z',
 load:'M20 10a8 8 0 1 0-1.3 7M20 4v6h-6',
};
export function touchControls(view,act,look,match){
 const state={f:0,s:0,power:0,boost:false,sprint:false,looking:false,stop:false,clear(){},refresh(){}};
 if(!mobile)return state;
 const body=document.body;
 body.classList.add('touch');
 const pad=document.createElement('div');pad.id='touchPad';
 pad.innerHTML='<div id="stick" role="group" aria-label="移动摇杆"><div id="thumb"></div></div>';
 body.append(pad);
 const boost=byId('throttle');
 pad.append(boost);
 function button(id,icon,text){
  const btn=document.createElement('button');btn.id=id;
  btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[icon]+'"/></svg><span>'+text+'</span>';
  pad.append(btn);return btn;
 }
 const jump=button('padJump','jump','跳跃'),bike=button('padBike','bike','用车');
 const info=button('padInfo','info','站点'),camera=button('padView','cam','视角');
 const brake=button('padBrake','brake','急刹'),fire=button('padFire','use','使用');
 const leftFire=button('padFireLeft','aim','射击');
 leftFire.setAttribute('aria-label','左手射击');
 const firing=el=>el===fire||el===leftFire;
 const aim=button('padAim','aim','瞄准'),fill=button('padFill','load','补弹');
 const pause=document.createElement('button');pause.id='pauseMatch';pause.textContent='暂停';
 byId('matchTools').prepend(pause);pause.onclick=()=>act('KeyP');
 const stick=byId('stick'),thumb=byId('thumb');
 const pressed=new Map();
 function axis(x,y){
  const r=stick.getBoundingClientRect(),dx=x-r.left-r.width/2,dy=y-r.top-r.height/2;
  const d=Math.hypot(dx,dy),range=r.width*.354,unit=Math.min(d/range,1);
  const force=Math.max(0,(unit-.105)/.895);
  state.power=force;
  state.sprint=dy< -r.width*(state.sprint ? .48 : .54);
  state.s=force*dx/(d||1);state.f=-force*dy/(d||1);
  thumb.style.transform='translate('+dx*unit*range/(d||1)+'px,'+dy*unit*range/(d||1)+'px)';
  stick.classList.toggle('sprint',pad.classList.contains('riding')?state.sprint:force>.72);
 }
 function release(id,cancel){
  const p=pressed.get(id);if(!p)return;
  pressed.delete(id);
  const el=p.el;el.classList.remove('down');
  if(el===stick){
   state.sprint=false;state.f=state.s=state.power=0;thumb.style.transform='';stick.classList.remove('sprint');
  }
  if(firing(el)&&![...pressed.values()].some(other=>firing(other.el)))match()?.use(false,cancel);
  if(el===brake)state.stop=false;
  if(el===boost)state.boost=false;
  if(el===view||el===fire)state.looking=Array.from(pressed.values()).some(o=>o.el===view||o.el===fire);
  if(el.hasPointerCapture(id))el.releasePointerCapture(id);
 }
 state.clear=()=>{for(const id of [...pressed.keys()])release(id,true)};
 for(const el of [view,stick,fire,leftFire,brake,jump,boost]){
  el.addEventListener('pointerdown',e=>{
   if(el===view&&e.pointerType==='mouse')return;
   if(byId('dlg').open||byId('load')||match()?.paused)return;
   e.preventDefault();
   if([...pressed.values()].some(o=>o.el===el))return;
   el.setPointerCapture(e.pointerId);el.classList.add('down');
   pressed.set(e.pointerId,{el,x:e.clientX,y:e.clientY});
   if(el===stick)axis(e.clientX,e.clientY);
   if(el===view||el===fire)state.looking=true;
   if(firing(el)&&![...pressed.values()].some(other=>other.el!==el&&firing(other.el)))match()?.use(true);
   if(el===brake)state.stop=true;
   if(el===boost)state.boost=true;
   if(el===jump)act('Space');
  });
  el.addEventListener('pointermove',e=>{
   const p=pressed.get(e.pointerId);if(!p)return;
   if(el===stick)axis(e.clientX,e.clientY);
   if(el===view||el===fire){
    look(e.clientX-p.x,e.clientY-p.y);
    p.x=e.clientX;p.y=e.clientY;
   }
  });
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(evt,e=>release(e.pointerId,evt!=='pointerup'));
 }
 for(const [element,code] of [[bike,'KeyF'],[camera,'KeyV'],[info,'KeyE'],[fill,'KeyR']])element.onclick=()=>act(code);
 aim.onclick=()=>match()?.toggleAim();
 window.addEventListener('blur',state.clear);
 window.addEventListener('resize',state.clear);
 document.addEventListener('visibilitychange',state.clear);
 document.addEventListener('contextmenu',e=>{if(e.target===view||pad.contains(e.target))e.preventDefault()});
 const label=(btn,name)=>{if(btn.lastElementChild.textContent!==name)btn.lastElementChild.textContent=name};
 let last='',previous=0;
 state.refresh=(riding,inside,near)=>{
  const arena=match(),id=arena?.tool||0,paused=!!arena?.paused;
  const key=[riding,inside,near,id,paused,arena?.aiming].join(',');
  if(last===key)return;
  last=key;
  pad.hidden=paused;
  if(paused||Boolean(id)!==Boolean(previous))state.clear();
  else if(previous!==id)for(const [pointer,p] of pressed)if(firing(p.el))release(pointer,true);
  previous=id;
  leftFire.hidden=id!==3;
  pause.textContent=paused?'继续':'暂停';
  bike.hidden=!!arena||inside;
  camera.hidden=!!arena;info.hidden=!!arena||(!inside&&!near);
  pad.classList.toggle('riding',riding&&!arena);
  brake.hidden=boost.hidden=!!arena||!riding;
  if(boost.hidden)for(const [pointer,p] of pressed)if(p.el===boost||p.el===brake)release(pointer,true);
  label(jump,riding&&!arena?'兔跳':'跳跃');
  fire.hidden=!arena;fill.hidden=aim.hidden=id!==3;
  aim.classList.toggle('down',!!arena?.aiming);
  label(bike,riding?'停车':'用车');label(info,inside?'离开':'站点');
  label(fire,['使用','出拳','挥动','连发','投掷'][id]);
 };
 for(const [id,label] of Object.entries({map:'地图',sim:'仿真',challenge:'彩趣赛',again:'重开',exitArena:'返回',resumeArena:'继续',endRoute:'结束'}))byId(id).textContent=label;
 state.refresh(false,false,false);
 return state;
}
