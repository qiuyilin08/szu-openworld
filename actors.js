import {ease,angleDelta,WALK,RUN} from './motion.js';
import * as T from './three.js';
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,9),cyl=new T.CylinderGeometry(1,1,1,9),cache=new Map();
function add(o,geo,c,x,y,z,w,h,d){
 if(!cache.has(c)) cache.set(c,new T.MeshLambertMaterial({color:c}));
 let m=new T.Mesh(geo,cache.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;o.add(m);return m;
}
const box=(o,...a)=>add(o,cube,...a),oval=(o,...a)=>add(o,ball,...a);
function bar(o,a,b,c,r=.026){
 let u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u);
 let m=add(o,cyl,c,...u.lerp(v,.5).toArray(),r,d.length(),r);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m
}
const navy=0x192d46, white=0xfffcf0,skin=0xd89970,hair=0x271c20,gold=0xffad39,mint=0x38c5a5;
export function bike(){
 let o=new T.Group();o.wheels=[];
 for(let s of [-1,1]){
  let w=new T.Group();w.position.set(0,.335,s*.56);o.add(w);o.wheels.push(w);
  for(let [r,t,c] of [[.31,.032,navy],[.272,.014,white]])add(w,new T.TorusGeometry(r,t,6,28),c,0,0,0,1,1,1).rotation.y=Math.PI/2;
  for(let i=0;i<8;i++)box(w,0xbbc6ca,0,0,0,.009,.54,.009).rotation.x=i*Math.PI/8;
  for(let j of [-1,1])bar(o,[.045*j,.335,.56*s],[0,.8,s*.32],gold);
 }
 for(let [a,b] of [[[0,.8,-.32],[0,.36,.02]],[[0,.36,.02],[0,.8,.32]],[[0,.36,.02],[0,.33,.56]],[[0,.8,.32],[0,.94,.29]],[[0,.63,.26],[0,.69,-.36]]])bar(o,a,b,gold,.041)
 box(o,navy,0,.95,.275,.17,.067,.23);bar(o,[0,.79,-.32],[0,1.15,-.25],navy);bar(o,[-.32,1.15,-.25],[.32,1.15,-.25],navy);
 box(o,navy,0,.86,-.59,.37,.19,.29);box(o,gold,0,.9,-.738,.3,.064,.012);
 o.pedals=[];
 for(const side of [-1,1]){
  const crank=joint(o,side*.087,.36,.02);
  box(crank,navy,0,.085,0,.027,.17,.024);
  const pedal=box(crank,navy,side*.048,.17,0,.118,.032,.105);
  o.pedals.push([crank,pedal]);
 }
 return o
}
function joint(parent,x,y,z){let o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
// A small soft contact patch tracks feet every frame, independent of the
// slower, cached building shadows.
const pad=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
function contact(){
 const map=document.createElement('canvas');map.width=map.height=64;
 const ctx=map.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'rgba(0,0,0,.52)');g.addColorStop(.55,'rgba(0,0,0,.22)');g.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(map),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
}
export function player(kit=null){
 const root=new T.Group(),rig=joint(root,0,0,0),body=joint(rig,0,.85,0),legs=[],arms=[];
 oval(body,kit?.jersey??white,0,.32,0,.269,.369,.175);box(body,kit?.jersey??white,0,.27,0,.437,.47,.286);
 oval(body,navy,0,.025,0,.231,.126,.155);
 oval(body,skin,0,.781,-.02,.161,.202,.156);
 oval(body,hair,0,.85,.009,.177,.173,.166);oval(body,hair,0,.772,.069,.161,.147,.105);
 for(let s of [-1,1]){
  oval(body,skin,.157*s,.755,-.017,.029,.052,.03);
  oval(body,hair,.061*s,.759,-.156,.015,.023,.012);
  box(body,navy,s*.14,.5,0,.054,.29,.33);
  let arm=joint(body,s*.259,.516,0),fore=joint(arm,0,-.309,0);arms.push([arm,fore]);
  oval(arm,kit?.jersey??white,0,-.133,0,.097,.21,.098);oval(fore,skin,0,-.147,0,.062,.198,.066);
  let hip=joint(body,s*.118,.022,0),knee=joint(hip,0,-.42,0);const foot=joint(knee,0,-.398,0);legs.push([hip,knee,foot]);
  oval(hip,navy,0,-.195,0,.117,.268,.121);oval(knee,0x27415e,0,-.183,0,.092,.221,.091);
  box(foot,white,0,0,-.045,.158,.124,.289);box(foot,mint,0,-.013,.099,.156,.04,.009);
 }
 box(body,navy,0,.33,.204,.397,.508,.195);oval(body,navy,0,.557,.194,.2,.099,.103);
 box(body,0x36546b,0,.218,.312,.343,.205,.065);box(body,gold,0,.414,.306,.174,.075,.013);
 box(body,white,0,.232,.349,.105,.019,.01);box(body,mint,0,.125,.35,.315,.018,.009);
 if(!kit){
  const cargo=joint(body,0,.327,.333);cargo.visible=false;root.cargo=cargo;
  box(cargo,0xffab22,0,0,0,.55,.49,.425);
  box(cargo,navy,0,.172,0,.567,.036,.438);
  box(cargo,0xffc442,0,.227,0,.568,.084,.44);
  box(cargo,navy,0,-.214,0,.561,.06,.435);
  box(cargo,white,0,-.149,.215,.502,.024,.01);
  // Takeaway bag emblem on the insulated box.
  box(cargo,navy,0,-.011,.216,.202,.135,.015);
  for(const side of [-1,1])box(cargo,navy,.042*side,.078,.216,.019,.065,.015);
  box(cargo,navy,0,.111,.216,.104,.019,.015);
  box(cargo,white,0,-.013,.226,.106,.021,.01);
 }
 const cycle=kit?new T.Group():bike();cycle.position.z=-.23;rig.add(cycle);
 if(kit){
  cycle.wheels=[];cycle.pedals=[];
  // The same articulated avatar is used for free roaming and the sports event.
  root.joints={rig,body,legs,arms};
  oval(body,kit.jersey,0,.895,0,.194,.12,.182);
  oval(body,kit.jersey,0,.87,-.16,.18,.026,.122);
  box(body,kit.trim,0,.425,-.16,.426,.065,.03);
  box(body,kit.trim,0,.23,.35,.33,.062,.026);
  for(const [arm] of arms)oval(arm,kit.trim,0,-.22,0,.102,.046,.1);
 }
 rig.traverse(o=>o.castShadow=false);
 const patch=new T.Mesh(pad,contact());root.add(patch);
 let gait=0,crank=0,spin=0,idle=0,blend=0,airMix=0,run=0,bank=0,previousHeading=0;
 const mix=T.MathUtils.lerp, clamp=(x)=>Math.max(0,Math.min(1,x));
 // Solve a two-link chain in the sagittal plane. Feet are targeted at the
 // pedal surface or the pavement. Arms bend in the opposite direction.
 function reach(a,b,L,M,down,front,sign,lean){
  const r=Math.min(L+M-.0001,Math.max(Math.abs(L-M)+.0001,Math.hypot(down,front)));
  const bend=Math.acos((r*r-L*L-M*M)/(2*L*M))*sign;
  a.rotation.x=Math.atan2(front,down)-Math.atan2(M*Math.sin(bend),L+M*Math.cos(bend))-lean;
  b.rotation.x=bend;
 }
 root.animate=(dt,m,riding,air,ground)=>{
  patch.position.set(0,ground-root.position.y+.025,riding?-.23:0);
  patch.scale.set(riding?.69:.97,1,riding?2.23:1.12);
  patch.material.opacity=.89/(1+Math.max(0,root.position.y-ground)*2);
  const v=m.speed;
  idle+=dt;
  run=ease(run,clamp((v-WALK)/(RUN-WALK)),12,dt);
  blend=ease(blend,clamp(v/WALK),19,dt);
  airMix=ease(airMix,air?1:0,19,dt);
  const stride=1.43+1.31*run;
  if(!riding&&!air)gait=(gait+m.distance/stride)%1;
  if(riding){
   spin=(spin-m.wheelTravel/.335)%(2*Math.PI);
   if(m.pedalling)crank=(crank+m.wheelTravel*1.23/(1+.005*m.speed*m.speed)+m.direction*dt*.83*m.effort)%(2*Math.PI);
  }
  cycle.visible=riding;
  for(const w of cycle.wheels){w.rotation.order='YXZ';w.rotation.x=spin}
  if(!kit)cycle.wheels[0].rotation.y=m.steer;
  const turnRate=angleDelta(m.heading,previousHeading)/Math.max(dt,.01);
  previousHeading=m.heading;
  bank=ease(bank,riding?0:Math.max(-.145,Math.min(.145,turnRate*run*.052)),10,dt);
  rig.rotation.z=riding?m.bank:bank;
  rig.rotation.x=riding&&air?m.pitch:ease(rig.rotation.x,riding?(m.tilt||0):0,12,dt);
  const walk=blend*(1-airMix),sway=Math.sin(gait*2*Math.PI);
  const bob=walk*(.038+.04*run)*sway*sway;
  const lean=riding?-.30-.022*m.acceleration-.22*m.lift:-.045*walk-.165*run-.015*m.acceleration*walk;
  body.position.set(riding?.012*Math.cos(crank):.023*sway*walk,
    riding?1.047-.23*m.lift:.849+.004*Math.sin(idle*2.7)-.039*walk+bob-.045*airMix,
    riding?.051:0);
  body.rotation.x=lean;
  body.rotation.y=riding?0:Math.cos(gait*2*Math.PI)*walk*.088;
  for(let i=0;i<2;i++){
   const phase=(gait+i*.5)%1, [hip,knee,foot]=legs[i], [arm,fore]=arms[i];
   const a=crank+i*Math.PI;
   if(!kit){
    const [lever,pedal]=cycle.pedals[i];
    lever.rotation.x=-a;pedal.rotation.x=a;
   }
   let ankleY,ankleZ;
   if(riding){
    ankleY=.36+.17*Math.cos(a)+.078;
    ankleZ=cycle.position.z+.02-.17*Math.sin(a)+.054;
    reach(arm,fore,.309,.312,body.position.y+.516*Math.cos(lean)-1.15,
      body.position.z+.516*Math.sin(lean)+.48,1,lean);
   }else{
    const contact=.5-.14*run;
    const swing=Math.max(0,(phase-contact)/(1-contact));
    const lift=Math.sin(Math.PI*swing);
    const travel=phase<contact?phase*2/contact-1:Math.cos(Math.PI*swing);
    ankleY=.065+lift*(.125+.18*run)*walk+.17*airMix;
    ankleZ=walk*travel*(.333+.104*run)+(i?-.33:.23)*airMix;
    arm.rotation.x=walk*(.35+.34*run)*Math.cos(phase*2*Math.PI)-.11-.24*run-airMix*.39;
    fore.rotation.x=.21+.2*walk+.67*run+.34*airMix;
   }
   reach(hip,knee,.42,.398,body.position.y+.022-ankleY,body.position.z-ankleZ,-1,lean);
   foot.rotation.x=-hip.rotation.x-knee.rotation.x-lean+(riding?.085*Math.sin(a):0);
  }
 };return root
}
// Batch students by geometry, with independent strides and bicycle wheels.
export function crowd(scene,count){
 const shapes=[cube,ball,new T.TorusGeometry(.31,.028,5,14),pad];
 const batches=shapes.map(g=>{let m=new T.InstancedMesh(g,g===pad?contact():new T.MeshLambertMaterial({color:0xffffff}),count*(g===cube?22:g===ball?18:2));m.frustumCulled=false;scene.add(m);return m});
 const o=new T.Object3D(),color=new T.Color(),yAxis=new T.Vector3(0,1,0);
 function part(i,c,x,y,z,w,h,d,rot=0){
  const m=batches[i],j=m.count++;o.position.set(x,y,z);o.scale.set(w,h,d);o.quaternion.setFromAxisAngle(yAxis,ang);o.rotateX(rot);if(i===2)o.rotateY(Math.PI/2);
  o.updateMatrix();m.setMatrixAt(j,o.matrix);m.setColorAt(j,color.setHex(c))
 }
 let ang=0;
 const poses=Array.from({length:count},(_,n)=>({x:NaN,z:NaN,yaw:n,phase:2*n,amount:0,height:0}));
 // Local coordinates for each student use +Z as the direction of travel.
 return function(floats,ints,px,pz,dt,height,active=count,solids){
  for(let m of batches)m.count=0;
  for(let n=0;n<active;n++){
   let j=n*13, x=solids[n*6],z=solids[n*6+1];
   const p=poses[n],ride=ints[j+8],d=Math.hypot(x-p.x,z-p.z);
   if(!(d<2)){p.amount=0;p.yaw=n;p.height=height(x,z)}
   else if(dt>0){
    if(d>.00001||ride)p.yaw+=angleDelta(ride?Math.atan2(solids[6*n+3],solids[6*n+4]):Math.atan2(x-p.x,z-p.z),p.yaw)*(1-Math.exp(-dt*10));
    p.amount=ease(p.amount,Math.min(1,d/dt),13,dt);
    p.phase+=d*(ride?1.52:4.65);
   }
   p.x=x;p.z=z;
   if((x-px)**2+(z-pz)**2>145**2)continue;
   ang=p.yaw;
   const floor=height(x,z);
   p.height=ease(p.height,floor,22,dt);
   let y=p.height,s=Math.sin(ang),c=Math.cos(ang);
   const shirt=[0x6897ad,0xd26b57,0xe9dfc3,0x379b84,0x8469ae,0x425274][n%6];
   const draw=(i,col,side,h,f,w,a,b,rot=0)=>part(i,col,x+side*c+f*s,y+h,z-side*s+f*c,w,a,b,rot);
   draw(3,white,0,floor-y+.03,0,.86,1,ride?2.2:1.04);
   if(ride){
    for(let r of [-1,1])draw(2,navy,0,.335,r*.54,1,1,1);
    const tube=(h1,f1,h2,f2,col=gold)=>{
     draw(0,col,0,(h1+h2)/2,(f1+f2)/2,.056,Math.hypot(h2-h1,f2-f1),.056,Math.atan2(f2-f1,h2-h1));
    };
    tube(.335,-.54,.36,.04);tube(.335,-.54,.82,-.18);tube(.36,.04,.94,-.22);
    tube(.36,.04,.79,.38);tube(.74,-.12,.78,.38);
    tube(.335,.54,.79,.38);tube(.79,.38,1.16,.31,navy);
    draw(0,navy,0,1.16,.31,.55,.045,.05);
    draw(0,navy,0,.94,-.2,.19,.065,.22);
   }
   const swing=Math.sin(p.phase)*p.amount;
   const base=ride?1.008:.822-.058*swing*swing,offset=ride?-.17:0;
   const lean=ride?.28:0,torso=offset+(ride?.086:0);
   draw(1,shirt,0,base+.315,torso,.256,.364,.178,lean);
   draw(1,shirt,0,base+.492,torso+(ride?.047:0),.28,.16,.165,lean);
   draw(1,navy,0,base+.025,offset,.223,.133,.15);
   draw(1,skin,0,base+.632,offset+(ride?.168:0),.084,.095,.092);
   for(let r of [-1,1])draw(1,hair,r*.058,base+.738,offset+(ride?.322:.145),.014,.021,.016);
   draw(1,skin,0,base+.755,offset+(ride?.18:0),.154,.19,.159);
   draw(1,hair,0,base+.835,offset+(ride?.16:-.02),.17,.144,.172);
   draw(0,navy,0,base+.32,offset-(ride?.12:.19),.32,.4,.157,ride?.28:0);
   for(let r of [-1,1]){
    // Keep the planted shoe on the path and the rider's feet on the crank.
    const front=ride?.17+r*.149*Math.sin(p.phase):r*swing*.291;
    const down=base-(ride?.433+r*.149*Math.cos(p.phase):.057+.13*p.amount*Math.max(0,r*Math.cos(p.phase)));
    const bend=Math.acos(T.MathUtils.clamp((down*down+front*front-.39**2-.38**2)/(2*.39*.38),-1,1));
    const knee=Math.atan2(front,down)+Math.atan2(.38*Math.sin(bend),.39+.38*Math.cos(bend));
    const shin=knee-bend;
    const kY=base-.39*Math.cos(knee),kF=offset+.39*Math.sin(knee);
    draw(1,navy,r*.115,(kY+base)/2,(kF+offset)/2,.111,.248,.119,-knee);
    draw(1,0x354861,r*.115,kY-.19*Math.cos(shin),kF+.19*Math.sin(shin),.089,.247,.097,-shin);
    draw(0,white,r*.12,kY-.38*Math.cos(shin),kF+.38*Math.sin(shin)+.04,.14,.108,.246);
    const arm=ride?.76:-.10-r*swing*.39;
    const shoulder=offset+(ride?.135:0),fore=arm+(ride?.59:.29);
    draw(1,shirt,r*.25,base+.50-.14*Math.cos(arm),shoulder+.14*Math.sin(arm),.09,.205,.093,-arm);
    draw(1,skin,r*.25,base+.5-.29*Math.cos(arm)-.146*Math.cos(fore),shoulder+.29*Math.sin(arm)+.146*Math.sin(fore),.065,.185,.067,-fore);
   }
  }
  for(let m of batches){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
}
