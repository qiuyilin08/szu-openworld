import * as T from './three.js?v=014-a72ec264b';
import {mergeGeometries} from './BufferGeometryUtils.js?v=014-a72ec264b';
import {player} from './actors.js?v=014-a72ec264b';
const black=0x172649,slate=0x3155b1,ice=0xe9fbfd,cyan=0x42ffdd,pink=0xff479b,orange=0xff8525,blue=0x26b5ef,yellow=0xffdf42;
export const colours=[ice,yellow,pink,cyan,0xae83ff];
const cache=new Map(),cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,18,13);
function mesh(o,g,c,x=0,y=0,z=0,lit=false){
 const key=c+(lit?'!':'');
 if(!cache.has(key))cache.set(key,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.58,metalness:.23}));
 const m=new T.Mesh(g,cache.get(key));m.position.set(x,y,z);o.add(m);return m;
}
const box=(o,c,x,y,z,w,h,d,lit)=>{const m=mesh(o,cube,c,x,y,z,lit);m.scale.set(w,h,d);return m};
const orb=(o,c,x,y,z,w,h,d,lit)=>{const m=mesh(o,sphere,c,x,y,z,lit);m.scale.set(w,h,d);return m};
const hoop=(o,c,x,y,z,r,t,lit=true)=>mesh(o,new T.TorusGeometry(r,t,6,56),c,x,y,z,lit);
const group=(o,x=0,y=0,z=0)=>{const g=new T.Group();o.add(g);g.position.set(x,y,z);return g};
function batch(o){
 const byMat=new Map();
 for(const m of o.children){
  if(!m.isMesh)continue;
  m.updateMatrix();
  if(!byMat.has(m.material))byMat.set(m.material,[]);
  byMat.get(m.material).push(m.geometry.clone().applyMatrix4(m.matrix));
 }
 for(const m of [...o.children])if(m.isMesh)o.remove(m);
 for(const [mat,items] of byMat)o.add(new T.Mesh(mergeGeometries(items),mat));
}
export function lights(scene){
 scene.add(new T.HemisphereLight(0xe8f7ff,0xcfc4b9,1.85));
 const sun=new T.DirectionalLight(0xffe1c5,2.25);sun.position.set(7,14,9);scene.add(sun);
 const rim=new T.DirectionalLight(0x70edff,.72);rim.position.set(-10,5,-10);scene.add(rim);
}
function sign(o,text,x,y,z,yaw=0){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
 const g=canvas.getContext('2d');g.fillStyle='#122237';g.fillRect(0,0,1024,256);
 g.fillStyle='#64ffe4';g.fillRect(30,34,14,188);g.fillRect(980,34,14,188);
 g.fillStyle='#ebfbff';g.font='italic 900 132px Arial';g.textAlign='center';g.fillText(text,512,172);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(7,1.75),new T.MeshBasicMaterial({map}));
 m.rotation.y=yaw;m.position.set(x,y,z);o.add(m);
}
export function court(scene,campus){
 lights(scene);
 // Share the campus meshes and materials. The match has its own coordinate
 // space and its own roster, with no traffic or pedestrian simulation.
 const backdrop=group(scene),grounds=campus.clone(true);
 grounds.visible=true;grounds.position.set(-105.48,-1.2,54.1);
 backdrop.rotation.y=.91;backdrop.add(grounds);
 const ramp=document.createElement('canvas');ramp.width=4;ramp.height=256;
 const paint=ramp.getContext('2d'),gradient=paint.createLinearGradient(0,0,0,256);
 gradient.addColorStop(0,'#56a3ee');gradient.addColorStop(.58,'#c7ecff');gradient.addColorStop(1,'#ebfafa');
 paint.fillStyle=gradient;paint.fillRect(0,0,4,256);
 scene.background=new T.CanvasTexture(ramp);scene.background.colorSpace=T.SRGBColorSpace;
 scene.fog=new T.FogExp2(0xb6def3,.009);
 const stage=group(scene);
 box(stage,0x117579,0,-.22,-4,24,.44,30);
 for(let x=-11;x<=11;x+=2){
  box(stage,Math.abs(x)%4===1?0x258c92:0x288f97,x,-.038,-4,2,.08,29.9);
 }
 for(const [r,c] of [[5.65,ice],[5.43,cyan],[1.94,ice]]){
  hoop(stage,c,0,.012,-4,r,.036).rotation.x=Math.PI/2;
 }
 const palette=[pink,yellow,cyan,0x9d7dff,orange];
 for(const side of [-1,1]){
  box(stage,ice,side*11.44,.012,-4,.09,.015,28.8,true);
  box(stage,ice,0,.014,-4+14.4*side,22.95,.016,.09,true);
  box(stage,side>0?0x2bb7a6:0x426ecb,0,.009,-4+12.92*side,22.8,.01,2.8);
  for(let z=-18;z<=10;z++){
   box(stage,z%4?ice:yellow,side*11.14,.024,z,.1,.01,.42,true).rotation.y=-.55*side;
  }
  for(let i=0;i<=6;i++){
   const x=side*12.22,z=11-i*5;
   box(stage,black,x,1.21,z,.062,3.9,.062);
   box(stage,slate,x,.32,z,.52,.63,.52);
   box(stage,ice,x,.59,z,.54,.077,.54,true);
   if(i%3===0)for(let k=0;k<3;k++){
    const px=x+(k-1)*.44,py=3.6+(k%2)*.56;
    orb(stage,palette[(i+k)%5],px,py,z,.37,.47,.37);
    box(stage,ice,(px+x)*.5,py-.55,z,.012,1.03,.012).rotation.z=(1-k)*.41;
   }
   if(!i)continue;
   box(stage,ice,x,3.1,z+2.5,.019,.02,5);
   for(let j=0;j<8;j++){
    const flag=mesh(stage,new T.ConeGeometry(.216,.35,3),palette[(i+j)%5],x,2.93,z+.35+j*.61,true);
    flag.rotation.z=Math.PI;flag.rotation.y=.48;
   }
  }
 }
 box(stage,ice,0,.012,-4,22.8,.016,.08,true);
 for(const side of [-1,1]){
  box(stage,slate,side*4,1.84,-19.3,.64,4.4,.65);
  box(stage,orange,side*4,3.83,-19.3,.67,.26,.67);
  box(stage,cyan,side*4,1.36,-18.97,.1,2.4,.05,true);
 }
 box(stage,black,0,4.13,-19.3,8.65,1.87,.61);
 box(stage,yellow,0,5.04,-19.3,8.67,.12,.64,true);
 batch(stage);
 sign(scene,'COLOR TAG',0,4.13,-18.985);
}
export function runner(scene,i){
 const root=player({jersey:[0xff7717,0xff9a21,0xff6739][i%3],trim:0xffef93});
 const {arms,legs,body}=root.joints;
 scene.add(root);
 const label=document.createElement('canvas');label.width=128;label.height=80;
 const ctx=label.getContext('2d');
 ctx.fillStyle='#fff6de';ctx.fillRect(0,0,128,80);
 ctx.fillStyle='#15345e';ctx.textAlign='center';ctx.font='italic 900 70px Arial';
 ctx.fillText(String(i+1).padStart(2,'0'),62,64);
 const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
 const bib=new T.Mesh(new T.PlaneGeometry(.241,.15),new T.MeshBasicMaterial({map}));
 body.add(bib);bib.rotation.y=Math.PI;bib.position.set(0,.315,-.181);
 const point=group(root,0,2.14,0);
 mesh(point,new T.OctahedronGeometry(.086),yellow,0,0,0,true);
 const patch=group(root,0,.043,0);
 const paint=new T.MeshBasicMaterial();
 for(let k=0;k<9;k++){
  const r=k===0?0:.55+.16*(k%2),t=k*2.399,size=k===0?.65:.29-.046*(k%4);
  orb(patch,cyan,r*Math.sin(t),.002*k,r*Math.cos(t),size,.018,size,true).material=paint;
 }
 // A matching paint sticker follows the jersey throughout the tumble.
 const sticker=orb(body,cyan,0,.32,-.18,.174,.17,.05,true);sticker.material=paint;
 const ring=hoop(root,yellow,0,.045,0,.54,.029);ring.rotation.x=Math.PI/2;
 const pop=group(root,0,1.1,0);
 for(let k=0;k<9;k++){
  const a=k*Math.PI*2/9;
  box(pop,[cyan,yellow,pink][k%3],Math.sin(a),Math.cos(a),0,.09,.22,.09,true).rotation.z=-a;
 }
 let heading=Math.PI;
 return function(r,dt,time,focus){
  const j=8*i,x=r[j],z=r[j+1],vx=r[j+2],vz=r[j+3],wait=r[j+4],tint=r[j+6];
  root.visible=!tint||wait>0;
  if(!root.visible)return;
  root.scale.setScalar(tint?Math.min(1,wait*1.6):1);
  root.position.set(x,0,z);
  const speed=Math.hypot(vx,vz);
  if(!tint){
   const target=speed?Math.atan2(-vx,-vz):Math.PI;
   heading+=Math.atan2(Math.sin(target-heading),Math.cos(target-heading))*(1-Math.exp(-dt*9));
  }
  root.rotation.y=heading;
  root.animate(dt,{speed,distance:speed*dt,heading,acceleration:0},false,false,0);
  point.visible=ring.visible=!tint;
  point.position.y=2.11+.064*Math.sin(3*time+i);point.rotation.y=time*2;
  point.scale.setScalar(focus?1.55:1);
  ring.scale.setScalar(focus?1.2:1);
  patch.visible=sticker.visible=!!tint;bib.visible=!tint;pop.visible=r[j+5]>0;
  body.rotation.z=0;arms[0][0].rotation.z=arms[1][0].rotation.z=0;
  if(!tint)return;
  paint.color.setHex(colours[tint]);
  const u=Math.min(1,(60-wait)/.55),fall=u*u*(3-2*u);
  body.rotation.z=fall*1.5;body.position.y=.85-.49*fall;
  for(let k=0;k<2;k++){
   const [arm,fore]=arms[k],[hip,knee,shoe]=legs[k];
   arm.rotation.x=fall*(k?1.15:1.53);fore.rotation.x=fall*.56;
   arm.rotation.z=(k?.52:-.18)*fall;
   hip.rotation.x=fall*(k?.54:1.1);knee.rotation.x=-fall*(k?.88:1.32);
   shoe.rotation.x=-hip.rotation.x-knee.rotation.x;
  }
  patch.scale.setScalar(.25+.78*fall);
  pop.scale.setScalar((.24+.8*(1-r[j+5]/.68))*Math.min(1,r[j+5]*5));pop.rotation.z=time*1.4;
 };
}
export function paintToy(parent){
 const g=group(parent);
 orb(g,pink,0,0,0,.154,.165,.154);
 for(const k of [-1,0,1])hoop(g,k?yellow:cyan,0,k*.066,0,k?.142:.157,.016).rotation.x=Math.PI/2;
 box(g,slate,0,.164,0,.125,.086,.112);
 hoop(g,orange,.018,.245,.005,.064,.018,false);
 return g;
}
function glove(parent,s){
 const hand=group(parent);
 box(hand,black,0,-.035,.16,.161,.17,.42).rotation.x=.19;
 box(hand,slate,0,.03,.073,.17,.129,.21);
 box(hand,cyan,0,.087,.14,.174,.024,.048,true);
 box(hand,black,0,.03,-.092,.174,.162,.186);
 for(let i=0;i<4;i++)box(hand,blue,(i-1.5)*.044,.068,-.153,.039,.093,.082);
 box(hand,slate,-s*.081,.014,-.086,.068,.087,.12).rotation.y=s*.4;
 batch(hand);return hand;
}
export function equipment(cam){
 const hands=group(cam);
 function mitt(side){
  const g=group(hands);
  box(g,slate,0,-.035,.15,.19,.165,.42).rotation.x=.19;
  box(g,cyan,0,.024,.039,.234,.192,.117,true);
  orb(g,orange,0,.044,-.124,.17,.163,.186);
  orb(g,yellow,-side*.126,.002,-.066,.083,.091,.117);
  box(g,ice,0,.205,-.12,.148,.023,.1);
  box(g,blue,0,.219,-.12,.087,.012,.051);
  return g;
 }
 const left=mitt(-1),right=mitt(1);
 const blade=group(cam),gun=group(cam),grenade=group(cam);
 left.scale.setScalar(.76);right.scale.setScalar(.76);gun.scale.setScalar(.78);
 grenade.scale.setScalar(.74);blade.scale.setScalar(.87);
 const handle=glove(blade,1);handle.rotation.x=.84;
 box(blade,black,0,.01,-.096,.059,.45,.063);
 for(let i=0;i<8;i++)box(blade,cyan,0,-.19+i*.05,-.096,.062,.009,.065,true).rotation.z=.35;
 box(blade,orange,0,.234,-.095,.214,.036,.147);
 const shape=new T.Shape();shape.moveTo(-.044,0);shape.lineTo(.044,0);shape.lineTo(.056,.97);
 shape.quadraticCurveTo(.053,1.108,-.042,1.045);shape.lineTo(-.045,1.01);shape.closePath();
 mesh(blade,new T.ExtrudeGeometry(shape,{depth:.04,bevelThickness:.008,bevelSize:.01,bevelSegments:2}),pink,0,.25,-.091);
 box(blade,cyan,-.034,.75,-.046,.018,1,.026,true);
 box(blade,slate,.02,.75,-.047,.032,.995,.022);
 // Chunky, non-functional arcade model with a luminous energy cell.
 const back=glove(gun,1);back.position.set(.03,-.13,.065);
 const front=glove(gun,-1);front.position.set(-.06,-.103,-.43);front.rotation.y=-.5;
 box(gun,blue,0,0,0,.18,.194,.68);
 box(gun,orange,0,.006,.306,.193,.204,.079);
 box(gun,ice,0,.028,.349,.113,.054,.012);
 for(let i=0;i<3;i++)box(gun,slate,.032*(i-1),.028,.356,.014,.033,.006);
 box(gun,blue,0,.092,-.015,.162,.066,.65);
 for(let s of [-1,1]){
  box(gun,orange,s*.09,0,.01,.025,.12,.44);
  box(gun,cyan,s*.105,.02,.046,.012,.021,.26,true);
  box(gun,black,s*.058,.15,.04,.03,.08,.08);
 }
 box(gun,black,0,.182,-.55,.022,.086,.046);
 box(gun,cyan,0,.191,-.526,.016,.025,.011,true);
 box(gun,black,0,.038,-.51,.14,.14,.38);
 box(gun,orange,0,-.015,-.51,.174,.126,.39);
 for(let i=0;i<5;i++)box(gun,black,0,.106,-.38-.061*i,.145,.03,.025);
 for(let i=0;i<4;i++)box(gun,i===2?cyan:yellow,0,-.128-.061*i,-.18-.014*i*i,.131,.067,.19,i===2).rotation.x=.12*i;
 box(gun,slate,0,.02,-.83,.078,.085,.37);
 box(gun,orange,0,.02,-.985,.118,.114,.152);
 box(gun,cyan,0,.02,-1.04,.122,.118,.026,true);
 for(let i=0;i<3;i++)box(gun,ice,-.086,.108,-.142+i*.076,.023,.021,.037,true);
 const flash=orb(gun,cyan,0,.02,-1.15,.118,.118,.25,true);
 const hand=glove(grenade,1);hand.position.y=-.06;
 const toy=paintToy(grenade);toy.position.set(0,.089,-.115);
 let prev=0,draw=0;
 return function(id,t,attack,ads,reload,charge,walk,cool,serial){
  if(id!==prev){prev=id;draw=t}
  const dt=t-attack;
  const lift=-.18*Math.max(0,1-(t-draw)*5);
  const narrow=Math.min(1,Math.max(0,(1-cam.aspect)/.56));
  const y=lift+Math.sin(9*t)*.013*walk+Math.sin(t*2)*.004-.086*narrow*(1-ads);
  hands.visible=id===1;blade.visible=id===2;gun.visible=id===3;grenade.visible=id===4;
  toy.visible=dt<.085||cool<.25;
  const swing=Math.sin(Math.PI*Math.min(1,dt/(id===2?.44:.32)));
  const kick=Math.exp(-dt*21);
  for(const s of [-1,1]){
   const g=s===1?right:left,punch=(serial%2?1:-1)===s?swing:0;
   g.position.set(s*(.34-.24*punch-.154*narrow),y-.251+.18*punch,-.58-.31*punch);
   g.rotation.y=s*.23;g.rotation.z=.48*punch*s;
  }
  blade.position.set((.36-.62*swing)*(1-.41*narrow),y-.23+.16*swing,-.72-.17*swing);
  blade.rotation.set(-.59-.69*swing,.22,-.19+1.37*swing);
  const dip=Math.sin(Math.PI*reload/1.15);
  gun.position.set((.313-.098*narrow)*(1-ads),y-.255+.04*ads-.21*dip,-.746+.06*kick);
  gun.rotation.set(.024+.065*kick-.21*dip,(.27-.09*narrow)*(1-ads),-.76*dip);
  flash.visible=dt<.075;
  grenade.position.set(.37-.19*narrow-.085*charge,y-.29+.05*charge+.125*swing-.52*Math.min(cool,.25),-.565+.065*charge-.38*swing);
  grenade.rotation.x=swing*.92;
 };
}

