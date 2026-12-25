import {createShop} from './shop.js?v=014-a72ec264b';
import {createWallet} from './wallet.js?v=014-a72ec264b';
import {visitors} from './visitors.js?v=014-a72ec264b';
import {audio} from './audio.js?v=014-a72ec264b';
import {mobile,touchControls} from './touch.js?v=014-a72ec264b';
import {createArena} from './arena.js?v=014-a72ec264b';
import {Planner,bearing,distance} from './navigation.js?v=014-a72ec264b';
import {makeTrail} from './trail.js?v=014-a72ec264b';
import {terrain} from './ground.js?v=014-a72ec264b';
import {Motion, RUN, LIMIT, angleDelta, ease} from './motion.js?v=014-a72ec264b';
const motion=new Motion();
import * as T from './three.js?v=014-a72ec264b';
import {GLTFLoader} from './GLTFLoader.js?v=014-a72ec264b';
import {player,bike,crowd} from './actors.js?v=014-a72ec264b';
const $=id=>document.getElementById(id), places=[['中央草坪',111,-47,'致理楼与致艺楼之间的步行绿地'],['致理楼 C',68,-8,'玻璃幕墙与二层公共平台'],['致艺楼',31,-94,'方孔立面与设计教学区'],['致知楼',-14,146,'广场南侧教学区'],['沧海餐厅',164,-154,'就餐高峰 11:30 – 13:00'],['南区公寓 · 南院',312,-170,'U 形宿舍与环形休憩庭园'],['南区公寓 · 北院',298,-296,'宿舍内院及商业步廊'],['致新门',417,-278,'校园东北入口'],['桑田广场',-8,16,'广场与跨街步行桥'],['致工楼',-18,208,'南侧教学组团']];
const dlg=$('dlg'),mini=$('mini'),img=new Image();img.src='./map.png';
const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.08,1150);
const renderer=new T.WebGLRenderer({antialias:!mobile,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(mobile?1.25:1.45,window.devicePixelRatio));document.body.appendChild(renderer.domElement);
const view=renderer.domElement;
if(mobile)document.documentElement.classList.add('handheld');
let arena=null,launching=false;
async function challenge(){
 if(launching||!planner||dlg.open)return;
 if(arena?.active){arena.leave();return}
 if(locked())document.exitPointerLock();
 keys.clear();drag=assist=align=false;
 launching=true;
 try{
  if(!arena)arena=await createArena(renderer,await bytes('arena.wasm'),campus);
  pad.clear();keys.clear();arena.enter();
 }catch(error){
  console.error(error);msg('彩趣赛加载失败 · '+error.message);
 }finally{launching=false}
}
$('challenge').onclick=challenge;
function resize(){
 const w=mobile?document.documentElement.clientWidth:innerWidth;
 const h=mobile?document.documentElement.clientHeight:innerHeight;
 renderer.setSize(w,h,!mobile);cam.aspect=w/h;cam.updateProjectionMatrix();
}
onresize=resize;resize();
scene.fog=new T.FogExp2(0xd8e9ee,.0033);
const sky=new T.Mesh(new T.SphereGeometry(860,32,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(0x418dd5)},base:{value:new T.Color(0xe5f4fa)}},vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v; uniform vec3 top,base; void main(){gl_FragColor=vec4(mix(base,top,pow(max(normalize(v).y,0.),.52)),1.);\n#include <colorspace_fragment>\n}'}));scene.add(sky);
const sun=new T.DirectionalLight(0xffebcb,2.35),hemi=new T.HemisphereLight(0xeaf7ff,0xb3afaa,1.84);
scene.add(hemi,sun,sun.target);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?768:1536);Object.assign(sun.shadow.camera,{left:-49,right:49,top:49,bottom:-49,near:1,far:260});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.067;sun.shadow.bias=-.00023;
const archive={"campus.glb": ["campus-54b51febb5.bin", 10303142, 61833208], "surface.bin": ["surface-70c630c0f4.bin", 157176, 10240000], "nav.bin": ["nav-550ebe9bb1.bin", 8849, 160000]};
const downloadBytes=Object.values(archive).reduce((sum,item)=>sum+item[1],0);
let received=0;
function bootInfo(text){
 const status=$('loading');
 if(status)status.textContent=text;
}
async function bytes(file){
 const spec=archive[file];
 const response=await fetch('./'+(spec?spec[0]:file+'?v=014-a72ec264b'));
 if(!response.ok)throw Error(file+' 下载失败 ('+response.status+')');
 if(!spec)return response.arrayBuffer();
 if(!window.DecompressionStream)throw Error('请换用新版 Chrome、Edge、Firefox 或 Safari 打开');
 const reader=response.body.getReader(),buf=new Uint8Array(spec[1]);
 let n=0;
 for(;;){
  const {value,done}=await reader.read();
  if(done)break;
  if(n+value.length>buf.length)throw Error('资源大小异常，请刷新页面');
  buf.set(value,n);
  n+=value.length;received+=value.length;
  const ratio=Math.floor(100*received/downloadBytes);
  $('loadProgress').value=ratio;
  bootInfo(ratio===100?'正在构建校园场景…':'正在载入沧海校区 · '+ratio+'%');
 }
 if(n!==spec[1])throw Error('资源下载中断，请刷新页面');
 const stream=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
 const data=await new Response(stream).arrayBuffer();
 if(data.byteLength!==spec[2])throw Error('资源解压失败，请刷新页面');
 return data;
}
const xyz=i=>[i%400*2-319,(i/400|0)*2-399],dist=(a,b,x,z)=>Math.hypot(a-x,b-z);
let c,field,campus,students,studentsDraw,solids,words,density,population,now=470,rate=1,automatic=true,riding=false,target=-1,heat=false,panel='',alertTimer;
let visitorsAI,planner,trail,floor,surface,route=null,assist=false,align=false;
let lastPlan=-10,plannedFrom=null,stall=0,best=0,stalledOnce=false;
const here=()=>[pos.x,pos.z];
let yaw=-.83,pitch=.115,zoom=6.5,speed=0,vy=0,ground=0,air=false,nearest=0,nearDist=0;
const hero=player(),pos=hero.position,keys=new Set(),racks=[],stations=[],obstacles=[],cameraRay=new T.Raycaster();
scene.add(hero);
function msg(t){$('msg').textContent=t;clearTimeout(alertTimer);alertTimer=setTimeout(()=>$('msg').textContent='',3400)}
function choose(y){return Math.max(0,Math.min(1,y))}
function daylight(){
 const q=choose(Math.sin((now-357)*Math.PI/770)*2.3),warm=1-choose(Math.abs(now-1050)/95);
 sun.intensity=q*2.3;hemi.intensity=.48+1.64*q;
 sun.color.set(0xffeedb).lerp(new T.Color(0xff9955),warm*.7);
 scene.fog.color.set(0x162940).lerp(new T.Color(0xd5e7f3),q);
 sky.material.uniforms.top.value.set(0x0c1837).lerp(new T.Color(0x378ddb),q);sky.material.uniforms.base.value.copy(scene.fog.color);
 sun.target.position.copy(pos);sun.position.set(pos.x-65*Math.cos((now-360)*.004),pos.y+70+q*40,pos.z-53);
 renderer.shadowMap.needsUpdate=true
}
// One personal bicycle, independent of the simulated station fleet.
const parked=bike();parked.visible=false;scene.add(parked);
function parkBike(){
 const s=Math.sin(heading),co=Math.cos(heading);
 parked.position.set(pos.x,ground,pos.z);
 for(const side of [.81,-.81,1.1,-1.1]){
  const x=pos.x+side*co,z=pos.z-side*s,h=surface(x,z,ground);
  if(h===null||Math.abs(h-ground)>.32)continue;
  if(![-.56,.56].every(t=>surface(x+t*s,z+t*co,h)!==null))continue;
  if(!c.bodyClear(x,z,h,-s,-co,1,x+2,z+2))continue;
  parked.position.set(x,h,z);break;
 }
 parked.rotation.set(0,heading,-.07,'YXZ');
 parked.userData.parked=parked.visible=true;riding=false;speed=0;motion.reset(pos.x,pos.z,heading);
 audio.play('park');
}
function teleport(i){
 const hadOrder=c.deliveryPhase();
 if(hadOrder)endDelivery('已退出配送',false);
 if(inside)leaveRoom();
 if(riding)parkBike();
 let [x,z]=stations[i];ground=floor(x,z);pos.set(x,ground,z);vy=speed=0;air=false;pitch=.222;zoom=6.25;
 lookTime=contactTime=-10;
 yaw=[-.91,2.64,2.41,-2.85,0,-1.22,-1.12,1.85,.6,3][i];
 heading=yaw;motion.reset(x,z,heading);updateNear();assist=align=false;if(target>=0)navigate(target);daylight()
 if(hadOrder)msg('已快速移动 · 未送订单已取消')
}
function updateNear(){
 nearDist=1e5;
 for(let i=0;i<stations.length;i++){let d=dist(pos.x,pos.z,...stations[i]);if(d<nearDist){nearest=i;nearDist=d}}
}
function transfer(){
 assist=false;align=false;updateNear();
 if(inside)return msg('请先离开教室');
 if(air)return msg(riding?'落地后可停车':'落地后可用车');
 if(riding){parkBike();msg('已停好 · 下次用车会自动来到身边');return}
 parked.userData.parked=parked.visible=false;riding=true;heading=yaw;speed=0;motion.reset(pos.x,pos.z,heading);
 audio.play('bike');
 msg(mobile?'按住右侧加速 · 摇杆转向或下拉刹车':'W 骑行 · Shift 冲刺 · S 刹停后倒车 · 空格兔跳')
}
// The C module owns the current order and earnings. Navigation owns only
// the displayed leg, so parking or remounting won't reset an order.
let previousTarget=-1;
let wallet,shop;
const delivery=$('delivery');
function deliveryHUD(){
 const phase=c.deliveryPhase();
 delivery.hidden=inside||(!riding&&!phase);
 delivery.setAttribute('aria-pressed',String(!!phase));
 $('deliveryText').textContent=phase?'退出配送':'送外卖';
 hero.cargo.visible=!!phase;
 $('endRoute').hidden=!!phase;
 $('fee').hidden=!phase;
 $('fee').textContent=phase?(phase===1?c.deliverySize()+' 单':(c.deliveryDone()+1)+'/'+c.deliverySize())+' · ¥'+(phase===1?c.deliveryTotal():c.deliveryFee()):'';
 $('fee').title='查看配送顺序和已送订单';
 delivery.title=(phase?'退出配送':'选择外卖订单')+' · 已送 '+c.deliveryCount()+' 单 · 累计 ¥'+c.deliveryIncome();
}
function endDelivery(note,restore=true){
 const resume=restore?previousTarget:-1;
 previousTarget=-1;
 c.deliveryCancel();
 navigate(resume);
 deliveryHUD();
 msg(note);
}
function batchList(){
 const phase=c.deliveryPhase(),done=phase?c.deliveryDone():0;
 let last=4,html='<li class="start"><b>取</b>沧海餐厅<small>统一取餐</small></li>';
 for(let i=0;i<c.deliverySize();i++){
  const stop=c.deliveryAt(i);
  const status=i<done?'已送达':phase===2&&i===done?'下一站':Math.round(c.legCm(last,stop)/100)+' m';
  html+='<li class="'+(i<done?'paid':phase===2&&i===done?'next':'')+'"><b>'+(i+1)+'</b>'+places[stop][0]+'<small>'+status+'</small></li>';
  last=stop;
 }
 return html;
}
function ordersPanel(){
 const active=!!c.deliveryPhase();
 const options=places.map((_,i)=>i).filter(i=>c.deliveryPrice(i)>0);
 let mask=0;
 if(!active){
  const pool=options.slice();
  for(let i=0;i<3;i++)mask|=1<<pool.splice(Math.floor(Math.random()*pool.length),1)[0];
 }
 const cards=options.map(i=>'<button data-stop="'+i+'">'+places[i][0].replace('南区公寓 · ','公寓')+'<small>¥'+c.deliveryPrice(i)+'</small></button>').join('');
 const picker=active?'':'<section><div class="batchHead"><select id="budget" aria-label="从餐厅出发，限程内收入最高"><option value="0">手动选单</option><option value="300">300 米内赚最多</option><option value="600">600 米内赚最多</option><option value="1000">1000 米内赚最多</option></select><button id="allOrders">全选</button></div><div id="orderChoices">'+cards+'</div></section>';
 dialog(active?'本趟配送':'外卖接单','<div id="batch" class="'+(active?'current':'')+'">'+picker+
  '<section><div class="batchHead">取餐后最短路线<small id="length"></small></div><ol id="itinerary"></ol></section></div>'+
  '<div id="batchBar"><b id="amount" aria-live="polite"></b><button class="primary" id="acceptBatch"></button></div>','batch');
 const accept=$('acceptBatch');
 function draw(){
  const n=active?c.deliverySize():c.deliveryPlan(mask);
  if(!active){
   for(const btn of $('orderChoices').children)btn.setAttribute('aria-pressed',String(!!(mask&(1<<Number(btn.dataset.stop)))));
   $('allOrders').textContent=n===options.length?'清空':'全选';
  }
  $('length').textContent=n?'约 '+Math.round(c.deliveryLength()/100)+' 米':'';
  $('itinerary').innerHTML=n?batchList():$('budget')?.value>0?'距离太短，请提高上限':'选好订单后自动规划路线';
  $('amount').textContent=active?'已送 '+c.deliveryDone()+'/'+n+' 单 · 已得 ¥'+c.deliveryPaid():n+' 单 · 预计 ¥'+c.deliveryTotal();
  accept.textContent=active?'继续配送':'接单出发';
  accept.disabled=!n;
 }
 if(!active){
  const budget=$('budget');
  let manual=mask;
  budget.onchange=()=>{
   mask=+budget.value?c.deliveryRecommend(+budget.value*100):manual;
   draw();
  };
  function edit(next){budget.value='0';manual=mask=next;draw()}
  $('orderChoices').onclick=e=>{
   const btn=e.target.closest('[data-stop]');
   if(btn)edit(mask^(1<<Number(btn.dataset.stop)))
  };
  $('allOrders').onclick=()=>edit(c.deliverySize()===options.length?0:options.reduce((m,i)=>m|(1<<i),0));
 }
 accept.onclick=()=>{
  if(active){dlg.close();return}
  if(!riding||!c.deliveryAccept())return;
  dlg.close();previousTarget=target;deliveryHUD();
  if(!deliveryArrival()){
   navigate(c.deliveryStop());
   if(c.deliveryPhase())msg('已接 '+c.deliverySize()+' 单 · 到沧海餐厅统一取餐');
  }
 };
 draw();
}
function toggleDelivery(){
 if(inside||dlg.open||arena?.active||!c)return;
 if(c.deliveryPhase())return endDelivery('已退出 · 本趟已得 ¥'+c.deliveryPaid());
 if(riding)ordersPanel();
}
$('fee').onclick=()=>{if(c.deliveryPhase())ordersPanel()};
function deliveryArrival(){
 const stop=c.deliveryStop();
 if(stop<0||inside)return false;
 const fee=c.deliveryFee();
 const event=c.deliveryArrive(stop,distance(here(),stations[stop]),+(!air&&ground<1.6),Math.floor(Date.now()/60000));
 if(event<0){endDelivery('余额已达上限，无法结算');return true}
 if(event>=2)wallet.deposit();
 if(!event)return false;
 audio.play('ready');
 if(event===2){
  endDelivery('已送 '+c.deliveryDone()+' 单 +¥'+c.deliveryPaid()+' · 累计 ¥'+c.deliveryIncome());
 }else{
  const keepWalking=assist;
  deliveryHUD();
  navigate(c.deliveryStop());
  if(keepWalking&&route&&!riding&&ground<1.6){assist=true;align=false;routeCard()}
  if(c.deliveryPhase())msg((event===1?'已取餐':'送达 +¥'+fee)+' · 下一站 '+places[c.deliveryStop()][0]);
 }
 return true;
}

delivery.onclick=()=>{toggleDelivery();if(!dlg.open){delivery.blur();view.focus()}};


function navigate(i){
 if(c.deliveryPhase()&&i!==c.deliveryStop()){
  previousTarget=-1;c.deliveryCancel();deliveryHUD();
 }

 clearTimeout(alertTimer);$('msg').textContent='';
 assist=align=false;stalledOnce=false;
 target=i;route=null;
 $('route').hidden=i<0;
 if(i<0){trail.set(null);return}
 if(planRoute()){
  align=!riding;
  pitch=Math.max(pitch,.355);
  updateRoute(0);routeCard();
 }
}
function planRoute(){
 lastPlan=clock;stall=best=0;
 plannedFrom=here();route=planner.plan(plannedFrom,stations[target]);
 if(!route||route.total<.01){
  if(c.deliveryPhase()){
   // No path from this patch of terrain. Keep the C order and clear stale arrows.
   route=null;assist=align=false;trail.set(null);routeCard();
   return false;
  }
  const note=distance(here(),stations[target])<3?'已到达 · '+places[target][0]:'请先回到地面步道再导航';
  navigate(-1);msg(note);return false;
 }
 trail.set(route);
 return true;
}
function toggleAssist(){
 if(inside){msg('请按 E 离开教室再导航');return}
 if(assist){assist=false;routeCard();return}
 if(!route){if(c.deliveryPhase())msg('订单已保留 · 请回到地面步道');else openMap();return}
 if(riding||air||ground>1.6){msg('跟走仅限地面步行，骑车时请沿箭头行驶');return}
 if(!planRoute())return;
 assist=true;align=false;stalledOnce=false;lookTime=-10;
 pitch=Math.max(.355,pitch);
 routeCard();
}
function updateRoute(dt){
 if(inside||target<0)return;
 const p=here();
 if(c.deliveryPhase()&&deliveryArrival())return;
 if(!route){
  // Retry only after movement, without running A* every frame.
  if(!c.deliveryPhase()||ground>=1.6||air||clock-lastPlan<.5||distance(plannedFrom,p)<.35)return;
  if(!planRoute())return;
  routeCard();
 }
 route.update(p);
 if(!c.deliveryPhase()&&distance(p,stations[target])<3&&ground<1.6){
  const dest=places[target][0];navigate(-1);audio.play('ready');msg('已到达 · '+dest);return;
 }
 if(ground>1.6){assist=false;return}
 if(clock-lastPlan>.6 && distance(plannedFrom,p)>1.4 && (route.offset>2.7||route.progress<.1&&route.offset>1.45)){
  if(!planRoute())return;
  route.update(p);
 }
 if(!assist)return;
 if(route.progress>best+.12){best=route.progress;stall=0;stalledOnce=false}
 else stall+=dt;
 if(stall>1.6){
  if(stalledOnce){assist=false;msg(mobile?'前方受阻，请绕开后点自动跟走':'前方受阻，请用 WASD 绕开后按 G 继续');return}
  stalledOnce=true;planRoute();
 }
}
function routeCard(){
 if(inside||target<0)return;
 const waiting=!route;
 const [instruction,angle,slow]=waiting?['请回到地面步道',0,false]:
   route.instruction(here(),yaw,riding&&motion.direction>0?speed:0);
 $('route').classList.toggle('slow',!!slow&&ground<1.6);
 $('direction').style.visibility=waiting?'hidden':'';
 $('direction').style.transform='rotate('+(-angle)+'rad)';
 $('turn').textContent=ground>1.6?'请先下到地面':instruction;
 const phase=c.deliveryPhase();
 $('destination').textContent=(phase===1?'取餐 · ':phase===2?'送餐 · ':'')+places[target][0]+' · '+(waiting?'订单已保留':Math.ceil(route.total-route.progress+route.offset)+' 米');
 $('follow').hidden=riding||waiting;
 $('follow').classList.toggle('on',assist);
 $('follow').textContent=(mobile?'':'G  ')+(assist?'停止跟走':'自动跟走');
}
$('follow').onclick=()=>{toggleAssist();view.focus()};
$('endRoute').onclick=()=>{navigate(-1);view.focus()};
function tryMove(x,z,angle,dir=1){
 if(inside){
  if(Math.abs(x)>5.5||Math.abs(z)>6.3||Math.abs(z)<3.2&&Math.abs(x)>1&&Math.abs(x)<4.9)return false;
  pos.x=x;pos.z=z;return true
 }
 let h=surface(x,z,ground);
 if(h==null)return false;
 if(!c.bodyClear(x,z,air?pos.y:h,-Math.sin(angle),-Math.cos(angle),+riding,pos.x,pos.z))return false;
 if(riding){
  if(!c.bikeStep(ground,h))return false;
  let rise=0;
  // Check the leading tyre in either direction, including during hops.
  const a=Math.sin(angle),b=Math.cos(angle);
  for(const side of [-.145,.145]){
   const lead=dir>0 ? .79 : -.38;
   const next=surface(x-lead*a+side*b,z-lead*b-side*a,h);
   if(next==null||!c.bikeStep(h,next))return false;
   rise+=dir*(next-h)*.5;
  }
  motion.tilt=T.MathUtils.clamp(rise*.48,-.18,.18);
 }
 pos.x=x;pos.z=z;ground=h;return true
}
let inside=false,back,room,heading=0,clock=0,camRange=5,shadowTime=-1;
let lookTime=-10,contactTime=-10;
function move(dt){
 const stick=pad.power>0;
 const pedal=stick?(riding&&Math.abs(pad.f)<.16?0:pad.f):Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
 const boost=riding&&pad.boost&&pedal>=0&&!keys.has('KeyS')&&!pad.stop;
 const forward=boost?1:pedal;
 const turn=stick?-pad.s:Number(keys.has('KeyA'))-Number(keys.has('KeyD'));
 if((forward||turn)&&!riding)assist=align=false;
 if(route&&!riding&&(assist||align)&&!drag&&!pad.looking&&clock-lookTime>.75){
  const aim=bearing(here(),route.at(route.progress+(assist?3.25:3.8)));
  const delta=angleDelta(aim,yaw);
  yaw+=delta*(1-Math.exp(-dt*6.8));
  if(Math.abs(delta)<.012)align=false;
 }
 const guide=assist&&route?route.follow(here(),speed,RUN):null;
 motion.advance(dt,{ride:riding,forward:guide?1:forward,turn,yaw:guide?.angle??yaw,air,
   run:keys.has('ShiftLeft')||keys.has('ShiftRight')||pad.power>.72,
   limit:guide?.limit??(stick?Math.min(RUN,pad.power*2.15+Math.max(0,pad.power-.72)*10.4):RUN),
   sprint:boost||(stick?pad.sprint:keys.has('ShiftLeft')||keys.has('ShiftRight')),
   brake:keys.has('KeyW')&&keys.has('KeyS'),stop:keys.has('KeyX')||pad.stop},tryMove);
 speed=motion.speed;heading=motion.heading;
 if(riding){
  if(motion.blocked)contactTime=clock;
  if(!drag&&!pad.looking&&(clock-lookTime>.85||turn)){
   yaw+=angleDelta(heading,yaw)*(1-Math.exp(-dt*(turn?7:4)));
  }
 }
 if(riding){
  air=motion.hopTicks>0;
  pos.y=ground+motion.lift;
  if(motion.landed)audio.play('land');
 }else if(air){
  pos.y+=vy*dt-8.5*dt*dt;vy-=17*dt;
  if(pos.y<=ground){audio.play('land');pos.y=ground;air=false;vy=0}
 }else pos.y=ease(pos.y,ground,18,dt);
 if(!air)audio.travel(motion.distance,speed,riding,riding&&motion.braking);
 hero.rotation.y=heading;hero.animate(dt,motion,riding,air,ground);
 const nextFov=57+(riding?speed*.9:Math.max(0,speed-1.55)*1.46);
 if(Math.abs(cam.fov-nextFov)>.005){
  cam.fov=ease(cam.fov,nextFov,4.5,dt);cam.updateProjectionMatrix();
 }
 // Leave a clear view of the arrows by framing slightly ahead of the player.
 const aimLead=inside?0:(route?1.18:.23)+speed*.12;
 cameraLead=ease(cameraLead,aimLead,5,dt);
 let focus=new T.Vector3(pos.x-Math.sin(yaw)*cameraLead,pos.y+1.32,pos.z-Math.cos(yaw)*cameraLead),dir=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
 let length=zoom+cameraLead*.64+(riding?.62+speed*.09:0);
 if(inside)length=Math.min(2.8,length);cameraRay.set(focus,dir);cameraRay.far=length+.15;
 const hits=cameraRay.intersectObjects(inside?room.children:obstacles,false);
 if(hits.length)length=Math.max(.58,hits[0].distance-.25);
 camRange=length<camRange?length:T.MathUtils.damp(camRange,length,8,dt);
 cam.position.copy(focus).addScaledVector(dir,camRange);cam.position.y=Math.max(cam.position.y,inside?.45:floor(cam.position.x,cam.position.z)+.3);
 cam.lookAt(focus);sky.position.copy(cam.position);hero.visible=camRange>1;
 if(clock-shadowTime>.5){daylight();shadowTime=clock}
}
let drag=false,travel=0,cameraLead=0;
const locked=()=>document.pointerLockElement===view;
function capture(){
 if(locked())return;
 try{
  const request=view.requestPointerLock();
  request?.catch(()=>msg('当前浏览器未启用鼠标锁定，按住拖动也能环顾'));
 }catch{msg('按住鼠标拖动即可环顾')}
}
document.addEventListener('pointerlockchange',()=>{
 if(arena?.active)return;
 drag=false;travel=0;
 if(locked())msg('移动鼠标环顾 · Esc 释放鼠标');
 else keys.clear();
});
view.onpointerdown=e=>{
 if(e.pointerType!=='mouse')return;
 if(arena?.active){arena.down(e);return}
 if(e.button!==0||locked())return;
 drag=true;travel=0;view.setPointerCapture(e.pointerId)
};
view.onpointerup=e=>{
 if(e.pointerType!=='mouse'||!drag)return;
 drag=false;lookTime=clock;
 if(travel<4&&e.button===0)capture();
};
view.onlostpointercapture=()=>{drag=false};
document.addEventListener('mousemove',e=>{
 if(e.sourceCapabilities?.firesTouchEvents)return;
 if(arena?.active){
  if(locked()||e.buttons)arena.pointer(e.movementX,e.movementY);
  return;
 }
 if((drag||locked())&&!dlg.open&&(e.movementX||e.movementY)){
  travel+=Math.hypot(e.movementX,e.movementY);
  align=false;lookTime=clock;
  const k=locked()?.0029:.005;
  yaw-=e.movementX*k;
  pitch=T.MathUtils.clamp(pitch+e.movementY*k*.82,-.13,1.17);
 }
});
view.onwheel=e=>arena?.active?arena.wheel(e.deltaY):zoom=T.MathUtils.clamp(zoom+e.deltaY*.006,2.25,12);
onblur=()=>{keys.clear();drag=false;assist=align=false};
function keyUp(e){if(arena?.active)arena.key(e,false);keys.delete(e.code)}
function keyDown(e){
 if(arena?.active){
  if(!e.ctrlKey&&!e.altKey){
   if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
   arena.key(e,true);
  }
  return;
 }
 if(launching)return;
 if(e.code==='KeyK'&&shop&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
  if(!dlg.open)shop.open();else if(panel==='shop')dlg.close();
  return;
 }
 if(e.code==='KeyL'&&wallet&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
  if(!dlg.open)wallet.open();else if(panel==='wallet')dlg.close();
  return;
 }
 if(!dlg.open&&e.code==='KeyB'&&!e.repeat&&!e.ctrlKey&&!e.altKey){challenge();return}
 if(dlg.open&&panel==='batch'&&e.code==='KeyJ'&&!e.repeat&&!e.ctrlKey&&!e.altKey){$('acceptBatch').click();return}
 if(dlg.open&&e.code==='KeyM'&&panel==='map'&&document.activeElement!==$('search')&&!e.repeat){dlg.close();return}
 if(dlg.open||e.ctrlKey||e.altKey||!planner)return;
 if(e.code==='Space')e.preventDefault();
 if(e.repeat)return;keys.add(e.code);
 if(['KeyW','KeyA','KeyS','KeyD','Space','Escape'].includes(e.code)){assist=align=false}
 if(e.code==='Space'&&!air){
  if(riding){if(!motion.hop())return}
  else vy=6.3;
  air=true;audio.play('jump');
 }
 if(e.code==='KeyG')toggleAssist();
 if(e.code==='KeyV'){
  zoom=zoom<5?6.25:zoom<8?9:4.05;
  msg(zoom<5?'近距离视角':zoom<8?'标准视角':'远距离视角');
 }
 if(e.code==='KeyF')transfer();
 if(e.code==='KeyJ')toggleDelivery();
 if(e.code==='KeyM')openMap();
 if(e.code==='KeyP')openSim();
 if(e.code==='KeyE'){if(inside)leaveRoom();else if(nearDist<12)info(nearest);else msg('前往地图中的站点查看信息')}
 if(e.code==='KeyR'){
  if(!inside)updateNear();
  teleport(nearest)
 }
 if(e.code==='KeyH')help();
};
onkeyup=keyUp;onkeydown=keyDown;
const pad=touchControls(view,code=>{
 const event={code,preventDefault(){}};
 keyDown(event);
 if(code!=='Space'||!arena?.active)keyUp(event);
},(dx,dy)=>{
 const sensitivity=2.85/Math.max(360,Math.min(innerWidth,innerHeight));
 if(arena?.active){arena.pointer(dx*sensitivity/.0028,dy*sensitivity/.0035);return}
 align=false;lookTime=clock;
 yaw-=dx*sensitivity;
 pitch=T.MathUtils.clamp(pitch+dy*sensitivity*.72,-.13,1.17);
},()=>arena?.active?arena:null);
function drawMap(el,big){
 if(!el)return;
 const ctx=el.getContext('2d'),w=el.width,scale=big?w/800:w/(riding?123:96);
 const X=x=>big?(x+320)*scale:(x-pos.x)*scale+w/2,Z=z=>big?(z+400)*scale:(z-pos.z)*scale+w/2;
 ctx.fillStyle='#102737';ctx.fillRect(0,0,w,w);
 ctx.save();
 if(!big){ctx.translate(w/2,w/2);ctx.rotate(yaw);ctx.translate(-w/2,-w/2)}
 ctx.drawImage(img,X(-320),Z(-400),800*scale,800*scale);
 function circle(x,z,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(X(x),Z(z),r,0,Math.PI*2);ctx.fill()}
 if(route){
  const [x,z]=route.at(route.progress);
  ctx.beginPath();ctx.moveTo(X(pos.x),Z(pos.z));ctx.lineTo(X(x),Z(z));
  for(let i=1;i<route.nodes.length;i++){
   if(route.s[i]<=route.progress)continue;
   const [u,v]=route.nodes[i];ctx.lineTo(X(u),Z(v));
  }
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.strokeStyle='#0a3946';ctx.lineWidth=big?9:13;ctx.stroke();
  ctx.strokeStyle='#50ffcf';ctx.lineWidth=big?5:7;ctx.stroke()
 }
 for(let i=0;i<population;i++){
  const x=big&&heat?students[i*13]:solids[i*6],z=big&&heat?students[i*13+1]:solids[i*6+1];
  if(!big&&(x-pos.x)**2+(z-pos.z)**2>(w*.5/scale+2)**2)continue;
  if(big&&heat){let d=density[words[i*13+9]];circle(x,z,10+2*d,d>3?'#ff4e3988':d>1?'#ffa22a66':'#58ffb929')}
  else circle(x,z,big?2.4:3.2,'#e7eeffb3')
 }
 stations.forEach(([x,z],i)=>{
  circle(x,z,big?11:9,'#0c2439');circle(x,z,big?7:6,i===target?'#ffbe4b':'#69fcd3');
  if(big){
   ctx.font='bold 17px Microsoft YaHei';ctx.lineWidth=5;ctx.strokeStyle='#142c3c';ctx.fillStyle='white';
   let label=places[i][0]+' '+c.bikes(i),l=X(x)+13,top=Z(z)-9;
   if(l+ctx.measureText(label).width>w)l=X(x)-ctx.measureText(label).width-14;
   ctx.strokeText(label,l,top);ctx.fillText(label,l,top)
  }
 });
 if(parked.visible)circle(parked.position.x,parked.position.z,big?5:3,'#ff9c43');
 ctx.save();ctx.translate(X(pos.x),Z(pos.z));ctx.rotate(riding?-heading:-yaw);ctx.fillStyle='#ffbc53';ctx.strokeStyle='#163042';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(12,12);ctx.lineTo(0,7);ctx.lineTo(-12,12);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
 ctx.restore();
 ctx.font='bold 21px Arial';ctx.fillStyle='#fff';
 const north=big?0:yaw;
 ctx.strokeStyle='#163042';ctx.lineWidth=5;
 const nx=w/2-7+Math.sin(north)*(w/2-21),nz=w/2+7-Math.cos(north)*(w/2-21);
 ctx.strokeText('N',nx,nz);ctx.fillText('N',nx,nz)
}
function dialog(t,html,id){
 if(locked())document.exitPointerLock();
 pad.clear();keys.clear();assist=align=drag=false;panel=id;$('title').textContent=t;$('body').innerHTML=html;if(!dlg.open)dlg.showModal()
}
$('close').onclick=()=>dlg.close();dlg.onclose=()=>{panel='';view.focus()};dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
function openMap(){
 if(inside)leaveRoom();
 updateNear();let pick=target>=0?target:nearest===0?4:0;
 dialog('沧海校区 · 导航','<div class="layout"><canvas id=big width=840 height=840></canvas><div class=list><div class=tiny>DESTINATIONS / 10</div><input placeholder="搜索楼名或站点" id=search><select id=dest size=6></select><p id=desc></p><button class=primary id=go>开始导航</button><button id=fast>快速到达</button><button id=cancel>取消路线</button><button id=heat>人流热区</button><small>数字为模拟车队库存 · 点击地图选最近站点<br>选择目的地后跟随地面箭头。按 G 可自动跟走，二层连桥需手动探索。</small></div></div>','map');
 const dest=$('dest');
 function fill(s=''){dest.innerHTML=places.map(([n],i)=>n.toLowerCase().includes(s.toLowerCase())?'<option value="'+i+'">'+n+'</option>':'').join('');dest.value=pick;if(dest.selectedIndex<0)dest.selectedIndex=0;select()}
 function select(){pick=+dest.value;$('desc').textContent=dest.options.length?places[pick][3]+' · '+c.bikes(pick)+' 辆可借':'未找到站点';$('go').disabled=$('fast').disabled=!dest.options.length}
 if(mobile){dest.size=1;$('big').nextElementSibling.querySelector('small').textContent='轻点地图选站点，沿地面箭头前进。'}
 $('search').oninput=e=>fill(e.target.value.trim());dest.onchange=select;fill();
 $('big').onclick=e=>{let r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*800-320,z=(e.clientY-r.top)/r.height*800-400;
 pick=stations.map(([a,b],i)=>[dist(a,b,x,z),i]).sort((a,b)=>a[0]-b[0])[0][1];$('search').value='';fill()};
 $('go').onclick=()=>{lookTime=-10;navigate(pick);dlg.close()};
 $('search').onkeydown=dest.onkeydown=e=>{if(e.key==='Enter'&&!$('go').disabled){e.preventDefault();$('go').click()}};$('fast').onclick=()=>{dlg.close();teleport(pick)};
 $('cancel').onclick=()=>{navigate(-1);dlg.close()};$('heat').onclick=()=>{heat=!heat;$('heat').classList.toggle('on',heat)};
 $('heat').classList.toggle('on',heat);drawMap($('big'),true)
}
function help(){
 if(mobile){
  dialog('触控操作','<p>左侧摇杆轻推走路，推到底奔跑。滑动画面转视角，点「视角」切换距离。横屏可以看到更宽的场景。</p><p>点右上角的余额进入钱包和商城。点「用车」随时骑行，点「停车」就地放下。按住右侧油门加速，左手控制方向。也可上推摇杆骑行，拖出外圈冲刺。满体力冲刺 10 秒，耗尽冷却 5 秒。松开全部油门滑行。下拉先刹停再倒车，点「兔跳」短暂腾空，按住「急刹」可只刹车。上车后点顶部「送外卖」选单，统一取餐后按箭头逐站配送。点导航金额查看清单。停车后仍可步行送餐。快速移动或更换导航会取消未送订单。点「地图」选目的地，可以跟随箭头或点「自动跟走」。</p><p>彩趣赛中，点底部道具切换。左侧「射击」可按住连发，右手滑动瞄准。右侧「连发」也可以边按边拖动。彩色弹按住蓄力，松开投掷。</p><button class=primary id=homePad>返回附近站点</button><p>室外会随机遇见吉伊、小八和乌萨奇。走近一点，它们会向你挥手。</p><small>非官方单人模拟 · 进度仅保留到页面刷新</small>','help');
  $('homePad').onclick=()=>{dlg.close();keyDown({code:'KeyR'});keyUp({code:'KeyR'})};
  return;
 }
 dialog('探索沧海','<p>单击场景后移动鼠标环顾，Esc 释放。也可按住拖动。V 切换远近，滚轮微调。WASD 行走，Shift 奔跑，空格跳跃。按 R 回到附近站点。</p><p>按 K 打开商城，按 L 查看钱包与配送记录。按 F 用车或随地停车。走远后按 F 可再次叫车。W 骑行最高 25 km/h，W + Shift 加速冲刺至 45 km/h。满体力冲刺 10 秒，耗尽冷却 5 秒。松开 Shift 激活恢复，松开 W 滑行。A / D 转向，按住 S 先制动再倒车，倒车最高 10 km/h。空格兔跳，X 急刹。停车时也可以用 A / D 调头。骑行时拖动鼠标可环顾，松开后视角会跟回车后。按 R 会停车并回到最近站点。</p><p>上车后按 J 或点「送外卖」选择 1 至 9 单，再按 J 确认。到餐厅统一取餐，按最短顺序逐站送达。点导航金额查看清单。配送时按 J 退出，已送收入保留。停车后可步行送餐。快速移动或更换导航会取消未送订单。</p><p>M 打开地图选目的地，跟随地面箭头。G 开启或停止自动跟走，按住 Shift 加速。WASD 或跳跃随时接管。P 调整学生人数和查看仿真，E 查看附近建筑信息。按 Esc 关闭面板。</p><p>按 B 进入独立的校园彩趣赛。1 玩具拳套、2 泡棉武士刀、3 玩具 AK-47、4 彩色玩具手榴弹。左键或 F 使用。彩弹按住连发，右键瞄准，R 补充。投掷时按住蓄力后松开。只标记穿队服的参赛者，60 秒后退场。P 暂停，T 重开，B 返回校园。</p><small>非官方单人游戏 · V13 校园外景。示例教室与课表均为虚构，所有人流和单车均为模拟数据。</small>','help')
}
function enterRoom(i){
 if(c.deliveryPhase()){dlg.close();msg('请送达或退出配送后再进入教室');return}
 if(riding){msg('请先停车');return}
 if(!room){
  room=new T.Group();scene.add(room);
  function block(x,y,z,a,b,d,color){
   const o=new T.Mesh(new T.BoxGeometry(a,b,d),new T.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.25}));
   o.position.set(x,y,z);room.add(o);return o
  }
  block(0,-.1,0,12,.2,14,0xc8b89f);block(0,4.25,0,12,.12,14,0xdce7e9);
  for(const r of [-1,1]){
   block(0,2.1,r*7,12,4.2,.15,0xf4f0df);block(r*6,2.1,0,.15,4.2,14,0xd7dfdd);
   for(let j=0;j<4;j++){
    const z=j*1.72-2.6;
    block(r*3,1,z,3.65,.11,.77,0xd29153);block(r*3,.52,z,3.45,.94,.1,0x667581);
    for(let k=0;k<3;k++){
     let x=r*(1.77+k*1.2);block(x,.46,z+.65,.72,.14,.54,0x317885);block(x,.7,z+.87,.72,.72,.08,0x317885);block(x,.22,z+.63,.45,.43,.3,0x354356)
    }
    block(r*3,4.08,z*1.8,3.28,.07,.32,0xffffff);
    block(-5.89,2.38,z*1.86,.08,2.35,2.88,0xa2d2ed)
   }
  }
  block(0,2.15,-6.84,8,2.4,.12,0x17483e);block(-1.2,.58,-5.18,2.8,1.16,.95,0xbe8c5b);
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
  const g=canvas.getContext('2d');g.fillStyle='#d9faea';g.font='bold 52px Microsoft YaHei';g.fillText('C 程序设计     /     校园仿真',96,105);g.font='32px Consolas';g.fillText('for (int i = 0; i < 100; ++i)  update(student[i]);',95,180);
  const label=new T.Mesh(new T.PlaneGeometry(7.8,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true}));label.position.set(0,2.1,-6.75);room.add(label)
 }
 $('route').style.display=$('radar').style.display='none';msg('示例教室 · 非实景');inside=true;back=[pos.clone(),yaw,heading,pitch,ground];campus.visible=false;
 racks.forEach(o=>o.visible=false);parked.visible=false;room.visible=true;pos.set(0,0,4);heading=yaw=ground=vy=speed=0;air=false;motion.reset(pos.x,pos.z,0);pitch=.12;dlg.close()
}
function leaveRoom(){
 $('route').style.display=$('radar').style.display='';inside=false;room.visible=false;parked.visible=!!parked.userData.parked;campus.visible=true;$('route').hidden=!route;
 pos.copy(back[0]);[,yaw,heading,pitch,ground]=back;speed=vy=0;air=false;motion.reset(pos.x,pos.z,heading);daylight()
}
function info(i){
 dialog(places[i][0],'<p>'+places[i][3]+'</p><p>模拟车队库存 '+c.bikes(i)+' 辆 · 附近 '+nearCount(i)+' 位模拟学生</p><button id=map2>查看校园地图</button>','info');$('map2').onclick=openMap;
 if([1,2,3,9].includes(i)){let b=document.createElement('button');b.className='primary';b.textContent='进入示例教室（非实景）';b.onclick=()=>enterRoom(i);$('body').append(b)}
}
function nearCount(i){
 let k=0;for(let j=0;j<population;j++)if(dist(students[j*13],students[j*13+1],...stations[i])<32)k++;return k
}
function stats(){
 let bikes=0,walking=0,count=0,peak=0,hot=0;
 for(let j=0;j<population;j++){let p=j*13; bikes+=words[p+8];if(!words[p+8]&&(students[p+2]||students[p+3]))walking++;let cell=words[p+9];if(density[cell]>peak){peak=density[cell];hot=cell}}
 $('stats').innerHTML=[['步行中',walking],['骑行中',bikes],['累计借车',c.trips()],['累计调拨',c.moved()]].map(([s,n])=>'<div><b>'+n+'</b><small>'+s+'</small></div>').join('');
 $('rows').innerHTML=places.map(([s],i)=>{let n=c.bikes(i);count+=n;return '<div>'+s+'　'+n+' 辆 <span class=meter style="width:'+Math.min(n*3,200)+'px"></span>　'+nearCount(i)+' 人</div>'}).join('');
 let [x,z]=xyz(hot),idx=stations.map(([a,b],i)=>[dist(x,z,a,b),i]).sort((a,b)=>a[0]-b[0])[0][1];
 $('status').textContent='模拟时钟 '+timeStr()+' · 站点 '+count+' 辆 · 在途 '+bikes+' 辆 · 自用车单独计算'+(population?' · 最密集格 '+peak+' 人，靠近'+places[idx][0]:' · 当前无人')
}
function openSim(){
 if(inside)leaveRoom();
 dialog('校园仿真 · '+population+' 名学生','<div class=peopleEdit><label for=people>学生人数</label><input type=range id=peopleRange aria-label="调整学生人数" min=0 max='+c.capacity()+' value='+population+'><input type=number id=people min=0 max='+c.capacity()+' value='+population+'><button id=applyPeople class=primary>应用</button></div><small>演示数据 · 1× 时学生按正常速度活动，4× 同时加快学生和课表，不改变玩家速度。</small><div id=stats class=stats></div><p id=status></p><div id=presets></div><div id=rows></div><button id=policy></button><button id=send>执行一次调度</button><button id=showHeat>查看人流热区</button><p id=decision></p><small>时间预设重放场景并重置库存。自动模式每 10 分钟比较未来 30 分钟的需求与库存，单次最多调拨 8 辆。调拨即时生效，暂未模拟运输车辆。</small>','sim');
 const people=$('people'),range=$('peopleRange');
 range.oninput=()=>people.value=range.value;
 people.oninput=()=>range.value=people.value;
 $('applyPeople').onclick=()=>{
  if(people.value===''||!people.validity.valid){$('decision').textContent='请输入 0 至 '+c.capacity()+' 之间的整数';return}
  population=c.resizePeople(+people.value);
  $('title').textContent='校园仿真 · '+population+' 名学生';
  $('decision').textContent='已应用，保留当前时钟和其余学生行程';
  stats();
 };
 people.onkeydown=e=>{if(e.key==='Enter')$('applyPeople').click()};
 for(const [name,t] of [['早课',470],['午餐',703],['放学',1024],['夜间',1160]]){
  let b=document.createElement('button');b.textContent=name;b.onclick=()=>{now=t;acc=0;c.reset(t);daylight();stats();$('decision').textContent='场景已切换到'+name};$('presets').append(b)
 }
 for(const r of [0,1,4]){let b=document.createElement('button');b.textContent=r?r+'×':'暂停';b.classList.toggle('on',rate===r);b.onclick=()=>{rate=r;openSim()};$('presets').append(b)}
 $('policy').textContent=automatic?'自动调度 · 开':'自动调度 · 关';
 $('policy').onclick=()=>{automatic=!automatic;c.strategy(+automatic);openSim()};
 $('send').onclick=()=>{let k=c.dispatch();$('decision').textContent=k?places[Math.floor(k/10000)][0]+' → '+places[Math.floor(k/100)%100][0]+'　已调拨 '+k%100+' 辆':'目前无需调拨';stats()};
 $('showHeat').onclick=()=>{heat=true;openMap()};stats()
}
$('map').onclick=mini.onclick=openMap;$('help').onclick=help;$('sim').onclick=openSim;
function timeStr(){return [Math.floor(now/60),Math.floor(now%60)].map(n=>('0'+n).slice(-2)).join(':')}
const footGuide=$('guide').innerHTML;
const dial=$('throttle');
let guideRide=false,lastDial='';
function throttleHUD(){
 if(!mobile)dial.hidden=!riding;
 if(!riding)return;
 const ticks=c.bikeCooldown(),pct=Math.ceil(c.bikeEnergy()/12);
 const readout=ticks?(Math.ceil(ticks/12)/10).toFixed(1)+'s':pct+'%';
 const pushing=motion.state==='冲刺'&&!ticks;
 const key=readout+':'+pushing+':'+pct;
 if(key===lastDial)return;
 lastDial=key;
 dial.style.setProperty('--sweep',(pct*2.8)+'deg');
 dial.classList.toggle('cooling',!!ticks);
 dial.classList.toggle('pushing',pushing);
 dial.querySelector('strong').textContent=readout;
 dial.lastElementChild.textContent=ticks?'冷却':pushing?'冲刺':mobile?'加速':'SHIFT';
}
function speedometer(){
 throttleHUD();
 if(guideRide!==riding){
  guideRide=riding;deliveryHUD();
  $('guide').innerHTML=riding?'<kbd>W</kbd>骑行 <kbd>Shift</kbd>冲刺 <kbd>A D</kbd>转向 <kbd>S</kbd>刹车 / 倒车 <kbd>空格</kbd>兔跳 <kbd>X</kbd>急刹 <kbd>F</kbd>停车':footGuide;
 }
 const mode=riding?'骑行 · '+(clock-contactTime<.18&&speed<.08?'受阻':motion.state):motion.state;
 const value=(riding&&motion.direction<0&&speed>.014?'−':'')+(speed*3.6).toFixed(1);
 if($('km').textContent!==value)$('km').textContent=value;
 if($('mode').textContent!==mode)$('mode').textContent=mode;
 $('speed').classList.toggle('brake',riding&&motion.braking);
 $('progress').style.transform='scaleX('+Math.min(1,speed/(riding?LIMIT:RUN))+')';
}
function hud(){
 if(inside){$('loc').textContent='示例教室';$('hint').textContent='E　离开教室';$('clock').textContent=timeStr();return}
 updateNear();routeCard();drawMap(mini,false);
 if(panel==='map')drawMap($('big'),true);if(panel==='sim')stats();
 $('loc').textContent=nearDist<50?places[nearest][0]:'沧海校区';
 $('clock').textContent=timeStr();$('phase').textContent=(!rate?'已暂停':now<600?'早课时段':now<690?'上午课间':now<800?'午餐时段':now<1010?'下午课程':now<1100?'放学时段':'校园夜间')+' · '+rate+'×';

 $('hint').textContent=nearDist<12?'F　'+(riding?'就地停车':'用车')+'　 /　 E　站点信息':'';
 if(riding&&clock-contactTime<.6&&speed<.1)$('hint').textContent='前方受阻，按 A / D 调头　 /　 F 停车';
 racks.forEach((o,i)=>o.visible=c.bikes(i)>0)
}
let last=0,acc=0,hudTime=0;

// A timetable minute lasts four simulation seconds. Keep physical travel
// in seconds, including for the students. Only P deliberately changes rate.
const simStep=1/60;
document.addEventListener('visibilitychange',()=>{last=0;keys.clear();assist=false});
function frame(ts){
 const dt=last?Math.min(arena?.active ? .25:.1,Math.max(0,(ts-last)/1000)):0;
 last=ts;clock+=dt;
 pad.refresh(riding,inside,nearDist<12);
 if(arena?.active){arena.render(dt,pad);requestAnimationFrame(frame);return}
 if(!dlg.open)move(dt);else if(clock-shadowTime>.8){daylight();shadowTime=clock}
 acc+=dt*rate;
 let elapsed=0;
 while(acc+1e-10>=simStep){
  c.tick(simStep,Math.floor(now),inside||ground>1.8?1e5:pos.x,pos.z);
  acc-=simStep;elapsed+=simStep;now=(now+simStep/4)%1440;
 }
 // Collision and rendering use the same resolved world-space centres.
 for(let n=0;n<population;n++)solids[n*6+2]=floor(students[n*13],students[n*13+1]);
 c.arrange(elapsed,inside?1e5:pos.x,pos.z,air?pos.y:ground,-Math.sin(heading),-Math.cos(heading),+riding);
 for(let n=0;n<population;n++)solids[n*6+2]=floor(solids[n*6],solids[n*6+1]);
 studentsDraw(students,words,inside?1e5:pos.x,pos.z,elapsed,floor,population,solids,cam);
 visitorsAI.update(dlg.open||!rate?0:dt,pos,yaw,ground,population,inside);
 speedometer();
 if(!dlg.open)updateRoute(dt);
 trail.update(route,clock,!inside&&ground<1.6);
 if(clock>hudTime){hud();hudTime=clock+.1}
 renderer.render(scene,cam);requestAnimationFrame(frame)
}
async function init(){
 view.tabIndex=-1;view.style.outline='none';const [wasm,nav,raw,gltf]=await Promise.all([bytes('campus.wasm'),bytes('nav.bin'),bytes('surface.bin'),bytes('campus.glb').then(buffer=>new GLTFLoader().parseAsync(buffer,''))]);
 c=(await WebAssembly.instantiate(wasm)).instance.exports;motion.rider=c;field=new Uint8Array(raw);
 ({floor,surface}=terrain(field));planner=new Planner(field);trail=makeTrail(scene,floor);
 new Uint8Array(c.memory.buffer,c.grid(),160000).set(new Uint8Array(nav));
 solids=new Float32Array(c.memory.buffer,c.bodiesPtr(),6*c.capacity());
 visitorsAI=visitors(scene,cam,surface,solids,parked);
 population=c.count();studentsDraw=crowd(scene,c.capacity());
 students=new Float32Array(c.memory.buffer,c.students(),13*c.capacity());words=new Int32Array(c.memory.buffer,c.students(),13*c.capacity());density=new Uint8Array(c.memory.buffer,c.density(),160000);
 places.forEach(([name,x,z],i)=>{
  c.place(i,x,z);let [a,b]=planner.stop(xyz(c.anchor(i)));stations.push([a,b]);
  let rack=bike();let k=i===0?c.snap(a+3,b-1):c.snap(a+3,b+2);let [u,v]=xyz(k);
  rack.position.set(u,floor(u,v),v);rack.rotation.y=1.09;racks.push(rack);scene.add(rack);
 });
 campus=gltf.scene;scene.add(campus);campus.updateMatrixWorld(true);
 const colors={Sage:0x93b875,Porcelain:0xf4f3e8,Ground:0xadbfc3,'草坪':0x7ba951,'灰模 · 凹窗':0x67899e,'幕墙 · 灰蓝':0x407392,'深灰端墙':0x49525d,'陶砖':0xc29978,'沥青':0x53606a,'绿篱':0x4e8235,'树冠0':0x337453,'树冠1':0x55924c,'树冠2':0x679e5c,'树冠3':0x7eab49};
 let mats=new Map();
 campus.traverse(o=>{
  if(!o.isMesh)return;
  let old=o.material;if(!mats.has(old)){
   let color=colors[old.name]||old.color,glass=old.name==='夹层栏板';
   mats.set(old,new T.MeshLambertMaterial({color,side:T.DoubleSide,transparent:glass,opacity:glass?.38:1,depthWrite:!glass,emissive:old.name==='灯带'?0xffcc75:0}))
  }
  o.material=mats.get(old);o.receiveShadow=true;o.castShadow=!o.material.transparent;
  o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox();
  if(o.geometry.boundingBox.max.y>1.3&&!o.material.transparent)obstacles.push(o)
 });
 shop=createShop(c,dialog,hero,parked,()=>wallet);
 wallet=createWallet(c,places,dialog,mobile,shop.apply,shop.open);
 c.reset(now);teleport(0);heading=yaw;move(0);hud();renderer.render(scene,cam);
 $('load').remove();msg(mobile?'左侧摇杆移动 · 滑动画面环顾':'单击环顾 · WASD 移动 · F 用车 · B 彩趣赛 · H 帮助');requestAnimationFrame(frame);

}
init().catch(window.bootFailed);

