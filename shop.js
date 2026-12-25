import * as T from './three.js?v=014-a72ec264b';
import {player,bike} from './actors.js?v=014-a72ec264b';
const tabs=['发型','服装','单车'];
const items=[
 ['自然短发','#352a31'],['杀马特','#fb3697','#8329e5'],['金发大波浪','#ffda70','#df8e27'],['寸头','#363643'],
 ['日常背包','#fff8ed','#243653'],['深圳校服','#ffffff','#1864da'],['晚会连衣裙','#b51146','#ffcf79'],['摇滚背心 · 皮裤','#292738','#ff5735'],['正装西服','#192437','#b82e44'],
 ['校园单车','#ffb53a','#192e45'],['烈焰 · 专业公路车','#ff492d','#17202f']
];
const starts=[0,4,9,11];
function studio(){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 const canvas=renderer.domElement;
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));
 const model=player(),cycle=bike();
 model.animate(0,{speed:0,heading:0,steer:0,distance:0,acceleration:0},false,false,0);
 const key=new T.DirectionalLight(0xfff7ea,2.05),rim=new T.DirectionalLight(0xb1deff,2.4);
 key.position.set(-3,5,-4);rim.position.set(3,3,2);
 scene.add(model,cycle,new T.HemisphereLight(0xfffcf9,0xc3dbff,1.8),key,rim);
 const stage=document.createElement('div');stage.id='displayStand';
 stage.append(canvas);
 let slot=0,angle=0,held;
 function render(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  renderer.setSize(w,h,false);
  const ratio=w/h,half=Math.max([.59,1.18,.84][slot],[.55,.63,1.12][slot]/ratio);
  const y=[1.55,.98,.79][slot];
  Object.assign(camera,{left:-half*ratio,right:half*ratio,top:half,bottom:-half});
  camera.position.set(4*Math.sin(angle),y+(slot===2?.64:.32),-4*Math.cos(angle));
  camera.lookAt(0,y,0);camera.updateProjectionMatrix();
  renderer.render(scene,camera);
 }
 new ResizeObserver(render).observe(stage);
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);held=[e.pointerId,e.clientX,angle]};
 canvas.onpointermove=e=>{if(held?.[0]===e.pointerId){angle=held[2]+(e.clientX-held[1])*.016;render()}};
 canvas.onlostpointercapture=()=>held=null;
 return {stage,show(next,gear,reset){
  slot=next;
  stage.parentElement.classList.toggle('portraitCut',slot===0);
  if(reset)angle=slot===2?1.3:.35;
  model.visible=slot!==2;cycle.visible=!model.visible;
  model.equip(...gear);cycle.equip(gear[2]);render();
 }};
}
export function createShop(c,dialog,hero,parked,getWallet){
 const current=()=>tabs.map((_,i)=>c.shopWorn(i));
 const apply=()=>{hero.equip(...current());parked.equip(c.shopWorn(2))};
 let display,slot=0,selected;
 function open(){
  display??=studio();
  dialog('校园商城','<div id="store"><div id="showroom"><div id="viewName"></div><small>↔ 拖动旋转</small></div>'+
   '<div id="catalog"><nav>'+tabs.map((t,i)=>'<button data-tab="'+i+'">'+t+'</button>').join('')+
   '</nav><div id="wares"></div><p id="offer" role="status"></p><footer><button id="funds"></button><button id="wear"></button></footer></div></div>','shop');
  const el=id=>document.getElementById(id);
  el('showroom').append(display.stage);
  el('funds').onclick=getWallet().open;
  el('catalog').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>select(+b.dataset.tab));
  el('wares').onclick=e=>{
   const row=e.target.closest('[data-item]');
   if(row){selected=+row.dataset.item;draw()}
  };
  function select(i){slot=i;selected=c.shopWorn(i);draw(true)}
  function draw(reset=false,note=''){
   const gear=current(),mask=c.shopItems(),price=c.shopPrice(selected),balance=c.walletBalance();
   const owned=id=>!!(mask&(1<<id)),active=id=>gear[slot]===id;
   el('catalog').querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.tab===slot));
   let rows='';
   for(let i=starts[slot];i<starts[slot+1];i++){
    const [name,a,b=a]=items[i];
    rows+='<button data-item="'+i+'" aria-pressed="'+(selected===i)+'"><i style="background:linear-gradient(130deg,'+a+' 60%,'+b+' 60%)"></i><span>'+name+'</span><b>'+
      (active(i)?'✓ 已装备':owned(i)?slot===2?'可使用':'可穿戴':'¥'+c.shopPrice(i))+'</b></button>';
   }
   el('wares').innerHTML=rows;
   el('viewName').textContent=items[selected][0];
   el('funds').textContent='余额 ¥'+balance;
   const btn=el('wear'),short=owned(selected)?0:price-balance;
   btn.disabled=active(selected)||short>0;
   btn.textContent=active(selected)?'已装备':short>0?'还差 ¥'+short:owned(selected)?slot===2?'使用':'穿戴':'购买并装备  ¥'+price;
   el('offer').textContent=getWallet().failure?'本地存档不可用，暂时无法换装。':note||(selected===10?'前进驱动力 +20%  ·  冲刺冷却 3 秒':selected===9?'标准驱动力  ·  冲刺冷却 5 秒':short>0?'送外卖赚取游戏币后即可购买。':'一次解锁，永久拥有，随时免费换装。');
   if(getWallet().failure)btn.disabled=true;
   const preview=gear.slice();preview[slot]=selected;
   display.show(slot,preview,reset);
  }
  el('wear').onclick=()=>{
   const bought=!(c.shopItems()&(1<<selected));
   if(getWallet().use(selected))draw(false,(bought?'已购买并装备':'已装备')+' · '+items[selected][0]);
   else draw(false,'未能装备，请检查余额和存档。');
  };
  select(slot);
 }
 return {apply,open};
}
