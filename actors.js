import {ease,angleDelta,WALK,RUN} from './motion.js?v=014-a72ec264b';
import * as T from './three.js?v=014-a72ec264b';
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
function cityBike(){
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
// Each mounted or parked bicycle owns its geometry. Station bikes stay stock.
export function bike(){
 const bike=new T.Group(),base=cityBike();
 bike.add(base);
 let pro;
 bike.equip=id=>{
  if(id===10&&!pro){pro=roadModel();bike.add(pro)}
  base.visible=id!==10;
  if(pro)pro.visible=id===10;
  const active=base.visible?base:pro;
  bike.wheels=active.wheels;bike.pedals=active.pedals;
 };
 bike.equip(9);return bike;
}
function roadModel(){
 const o=new T.Group(),carbon=0x142032,red=0xff4026,hot=0xff9750,alloy=0x849ab4;
 o.wheels=[];o.pedals=[];
 const ring=(p,y,z,r,t,c,x=0)=>{const m=add(p,new T.TorusGeometry(r,t,8,52),c,x,y,z,1,1,1);m.rotation.y=Math.PI/2;return m};
 const beam=(a,b,c,w,h)=>{const m=bar(o,a,b,c,w);m.scale.z=h;return m};
 for(const s of [-1,1]){
  const w=joint(o,0,.335,s*.56);o.wheels.push(w);
  ring(w,0,0,.323,.015,0x10141c);ring(w,0,0,.293,.023,carbon).scale.z=.65;
  ring(w,0,0,.31,.0035,hot);ring(w,0,0,.081,.007,alloy,.04);
  for(let i=0;i<10;i++)box(w,0x536580,0,0,0,.005,.55,.005).rotation.x=i*Math.PI/10;
  for(let i=0;i<3;i++){
   let a=i*Math.PI*2/3;
   for(let j=0;j<4;j++,a+=.051)box(w,j?white:red,0,.292*Math.cos(a),.292*Math.sin(a),.036,.026,.01).rotation.x=a;
  }
  bar(w,[-.057,0,0],[.057,0,0],red,.023);
  const x=.048*s;
  beam([x,.335,-.56],[0,.71,-.414],red,.017,.028);
  beam([x,.335,.56],[0,.705,.163],carbon,.014,.016);
  beam([x,.335,.56],[x,.36,.02],carbon,.013,.024);
  const crank=joint(o,s*.087,.36,.02);
  box(crank,carbon,0,.085,0,.03,.17,.022);
  o.pedals.push([crank,box(crank,carbon,.048*s,.17,0,.12,.027,.085)]);
  // Curved drop bars with brake hoods and coloured tape
  const handle=[[.07,1.12,-.29],[.225,1.12,-.3],[.26,1.15,-.38],[.265,1.09,-.445],[.265,1,-.421],[.265,.985,-.286]];
  const path=new T.CatmullRomCurve3(handle.map(([x,y,z])=>new T.Vector3(s*x,y,z)));
  add(o,new T.TubeGeometry(path,22,.018,8,false),carbon,0,0,0,1,1,1);
  bar(o,[.26*s,1.15,-.38],[.26*s,1.185,-.423],red,.021);
  bar(o,[.265*s,.985,-.32],[.265*s,.985,-.286],red,.019);
 }
 beam([0,.36,.02],[0,.76,-.395],red,.034,.052);
 beam([0,.36,.02],[0,.82,.196],red,.027,.044);
 beam([0,.80,.19],[0,.872,-.36],red,.029,.021);
 beam([0,.71,-.414],[0,.922,-.35],carbon,.034,.048);
 beam([0,.91,-.35],[0,1.12,-.29],carbon,.02,.022);
 bar(o,[-.09,1.12,-.29],[.09,1.12,-.29],carbon,.018);
 bar(o,[0,.81,.19],[0,.947,.254],carbon,.021);
 oval(o,carbon,0,.958,.255,.086,.029,.158);
 for(const s of [-1,1]){
  for(let i=0;i<3;i++){
   const t=i*.07;
   bar(o,[s*.035,.475+t,-.098-t],[s*.035,.53+t,-.154-t],i===2?hot:white,.009);
  }
  bar(o,[.065,.36+s*.091,.02],[.065,.335+s*.042,.56],alloy,.004);
 }
 ring(o,.36,.02,.093,.012,carbon,.065);ring(o,.335,.56,.041,.01,carbon,.065);
 return o;
}
function hairstyles(anchor){
 const groups=Array.from({length:4},()=>joint(anchor,0,0,0));
 const [base,punk,wave,crop]=groups;
 oval(base,hair,0,.85,.009,.177,.173,.166);oval(base,hair,0,.772,.069,.161,.147,.105);
 oval(punk,0x38164d,0,.862,.01,.179,.164,.178);
 for(let i=0;i<17;i++){
  const a=i*2.4,x=Math.cos(a),z=Math.sin(a),r=i<10?.12:.065;
  const p=new T.Vector3(r*x,.915,r*z),tip=new T.Vector3(x*(r+.135)+.065,1.075+(i%4)*.046,z*(r+.103));
  const axis=tip.clone().sub(p);
  const m=add(punk,new T.ConeGeometry(.083,axis.length(),7),[0x942dea,0xf22682,0xe037d6,0x5923ab][i%4],...p.lerp(tip,.5).toArray(),1,1,1);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
 }
 for(const s of [-1,1])oval(punk,0xf53187,s*.157,.801,-.063,.036,.123,.053).rotation.z=s*.28;
 oval(wave,0xc67c27,0,.872,.029,.192,.171,.18);
 for(let i=-4;i<=4;i++){
  const a=i*.48,tint=[0xffc253,0xf4ad41,0xffcf6c][(i+6)%3];
  const path=Array.from({length:11},(_,j)=>{
   const r=j===0?.046:j===1?.102:.158+.015*Math.sin(j*1.5+i*.15);
   const b=a+.105*Math.sin(j*1.21+i*.21);
   const y= .978-j*.051+.02*Math.cos(i);
   return new T.Vector3(Math.sin(b)*r,y,Math.cos(b)*r+.029+.024*Math.cos(j*1.45));
  });
  add(wave,new T.TubeGeometry(new T.CatmullRomCurve3(path),32,.059,9,false),tint,0,0,0,1,1,1);
  for(const end of [path[0],path[10]])oval(wave,tint,...end.toArray(),.059,.063,.059);
 }
 for(const s of [-1,1])oval(wave,0xffce65,s*.084,.917,-.104,.11,.066,.079).rotation.z=-s*.53;
 add(crop,new T.SphereGeometry(1,24,10,0,Math.PI*2,0,1.34),0x27252a,0,.79,-.019,.17,.204,.162);
 oval(crop,0x292631,0,.812,.047,.161,.138,.117);
 return groups;
}
// Wardrobe pieces follow each joint, including shoes and jacket cuffs.
function wardrobe(body,arms,legs){
 const sets=[];
 for(let id=5;id<=8;id++){
  const parts=[],attach=p=>{let g=joint(p,0,0,0);parts.push(g);return g};
  const top=attach(body),school=id===5,dress=id===6,rock=id===7;
  const blue=0x1257c4,ink=0x192134,wine=0xa50f46,metal=0xffce72;
  const cloth=school?white:dress?wine:rock?0x1c1b28:ink;
  const pants=school?0x123886:dress?0x37223a:rock?0x13141e:ink;
  oval(top,cloth,0,.32,0,.255,.346,.17);
  box(top,cloth,0,.25,0,.414,.42,.278);
  oval(top,pants,0,.025,0,.233,.121,.154);
  if(school){
   oval(top,blue,0,.529,0,.266,.132,.179);
   box(top,blue,0,.47,0,.433,.106,.302);
   box(top,blue,0,.262,-.168,.012,.422,.01);
   oval(top,white,-.127,.515,-.153,.033,.033,.013);
   oval(top,blue,-.127,.515,-.165,.021,.021,.008);
   box(top,blue,0,.064,0,.434,.056,.298);
  }else if(dress){
   const skirt=joint(top,0,.147,0);
   add(skirt,new T.CylinderGeometry(.215,.435,.88,32),wine,0,-.43,0,1,1,.89);
   add(skirt,new T.CylinderGeometry(.43,.436,.022,32),metal,0,-.862,0,1,1,.9);
   for(let n=0;n<16;n++){
    const a=n*Math.PI/8;
    bar(skirt,[.211*Math.cos(a),0,.186*Math.sin(a)],[.417*Math.cos(a),-.846,.37*Math.sin(a)],0xc81f52,.016);
   }
   oval(top,metal,0,.169,0,.247,.04,.177);
   for(const s of [-1,1]){
    bar(top,[0,.418,-.171],[s*.116,.571,-.128],metal,.009);
    oval(top,wine,s*.105,.176,.186,.127,.062,.052).rotation.z=s*.21;
   }
   oval(top,metal,0,.411,-.176,.021,.028,.016);
   parts.skirt=skirt;
  }else if(rock){
   box(top,0x393542,0,.096,0,.454,.061,.306);
   box(top,metal,0,.096,-.162,.083,.043,.027);
   for(let i=-3;i<=3;i++)box(top,0xccccdd,i*.054,.096,.156,.018,.018,.015);
   for(const z of [-.175,.175]){
    bar(top,[.059,.48,z],[-.042,.332,z],gold,.023);
    bar(top,[-.042,.332,z*1.07],[.034,.348,z*1.07],gold,.022);
    bar(top,[.034,.348,z],[-.052,.201,z],gold,.021);
   }
  }else{
   box(top,white,0,.453,-.144,.19,.275,.047);
   box(top,0xbc2340,0,.451,-.178,.039,.225,.012);
   box(top,0xbc2340,0,.554,-.18,.044,.045,.012).rotation.z=.785;
   for(const s of [-1,1])box(top,0x35455a,s*.094,.456,-.177,.083,.313,.017).rotation.z=-s*.45;
   box(top,white,-.157,.381,-.166,.074,.018,.015);
   for(const y of [.13,.222,.299])oval(top,0xa2a7b7,0,y,-.168,.012,.012,.01);
  }
  for(let i=0;i<2;i++){
   const s=i?1:-1,[upper,lower]=arms[i],[h,k,f]=legs[i];
   const arm=attach(upper),fore=attach(lower),hip=attach(h),shin=attach(k),foot=attach(f);
   const bare=rock||dress;
   oval(arm,bare?skin:school?blue:ink,0,-.132,0,.092,.207,.093);
   oval(fore,bare?skin:cloth,0,-.134,0,.067,.189,.072);
   oval(fore,skin,0,-.316,0,.059,.074,.067);
   oval(hip,pants,0,-.195,0,.112,.264,.12);
   oval(shin,pants,0,-.185,0,.095,.233,.098);
   box(foot,school?white:dress?wine:0x111220,0,0,-.045,.149,.112,.267);
   box(foot,school?blue:rock?0xf04b3b:0x292333,0,-.047,-.045,.154,.023,.273);
   if(school)for(const z of [-.026,.026]){
    box(arm,white,s*.083,-.132,z,.013,.25,.017);
    box(hip,white,s*.101,-.193,z,.013,.376,.015);
    box(shin,white,s*.088,-.18,z,.01,.36,.015);
   }
   if(rock){
    oval(arm,cloth,0,.012,0,.105,.063,.109);
    for(let j=-1;j<=1;j++)oval(arm,metal,.063*s,.058,j*.046,.016,.02,.016);
    box(hip,0x5c5264,.105*s,-.21,0,.01,.35,.018);
    box(shin,0x424252,0,-.135,-.087,.112,.022,.012);
   }
   if(!school)oval(fore,bare?rock?0x201b2a:metal:white,0,-.256,0,.072,.035,.075);
  }
  sets.push(parts);
 }
 return sets;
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
 const basics=[],stock=p=>{let g=joint(p,0,0,0);basics.push(g);return g};
 const shirt=stock(body);
 oval(shirt,kit?.jersey??white,0,.32,0,.269,.369,.175);box(shirt,kit?.jersey??white,0,.27,0,.437,.47,.286);
 oval(shirt,navy,0,.025,0,.231,.126,.155);
 oval(body,skin,0,.781,-.02,.161,.202,.156);
 const haircuts=hairstyles(body);
 for(let s of [-1,1]){
  oval(body,skin,.157*s,.755,-.017,.029,.052,.03);
  oval(body,hair,.061*s,.759,-.166,.015,.023,.012);
  box(shirt,navy,s*.14,.5,0,.054,.29,.33);
  let arm=joint(body,s*.259,.516,0),fore=joint(arm,0,-.309,0);arms.push([arm,fore]);
  oval(stock(arm),kit?.jersey??white,0,-.133,0,.097,.21,.098);oval(stock(fore),skin,0,-.147,0,.062,.198,.066);
  let hip=joint(body,s*.118,.022,0),knee=joint(hip,0,-.42,0);const foot=joint(knee,0,-.398,0);legs.push([hip,knee,foot]);
  oval(stock(hip),navy,0,-.195,0,.117,.268,.121);oval(stock(knee),0x27415e,0,-.183,0,.092,.221,.091);
  box(stock(foot),white,0,0,-.045,.158,.124,.289);box(stock(foot),mint,0,-.013,.099,.156,.04,.009);
 }
 box(shirt,navy,0,.33,.204,.397,.508,.195);oval(shirt,navy,0,.557,.194,.2,.099,.103);
 box(shirt,0x36546b,0,.218,.312,.343,.205,.065);box(shirt,gold,0,.414,.306,.174,.075,.013);
 box(shirt,white,0,.232,.349,.105,.019,.01);box(shirt,mint,0,.125,.35,.315,.018,.009);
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
 const clothes=kit?[basics]:[basics,...wardrobe(body,arms,legs)];
 root.equip=(cut=0,outfit=4,frame=9)=>{
  haircuts.forEach((o,i)=>o.visible=i===cut);
  clothes.forEach((set,i)=>set.forEach(o=>o.visible=i===outfit-4));
  cycle.equip?.(frame);
 };
 root.equip();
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
  const skirt=clothes[2]?.skirt;
  if(skirt?.visible){
   skirt.scale.y=riding?.37:1;
   skirt.scale.z=riding?.94:1+walk*.48;
   skirt.rotation.x=riding?.52:.12*walk;
  }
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
 const frustum=new T.Frustum(),clip=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),1.85);
 return function(floats,ints,px,pz,dt,height,active=count,solids,camera){
  if(camera){
   camera.updateMatrixWorld();
   frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  }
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
   // Keep poses up to date behind the camera. Only skip the mesh work.
   const floor=height(x,z);
   p.height=ease(p.height,floor,22,dt);
   if((x-px)**2+(z-pz)**2>145**2)continue;
   bounds.center.set(x,p.height+.85,z);
   if(camera&&!frustum.intersectsSphere(bounds))continue;
   ang=p.yaw;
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
  for(const m of batches){
   if(!m.count)continue;
   for(const attr of [m.instanceMatrix,m.instanceColor]){
    attr.clearUpdateRanges();
    attr.addUpdateRange(0,m.count*attr.itemSize);
    attr.needsUpdate=true;
   }
  }
 }
}
