import * as T from './three.js?v=014-a72ec264b';

const tau=2*Math.PI, ink='#432a27', cream='#fffaf1', butter='#ffedbd', blue='#91b6ce';
const names=['吉伊','小八','乌萨奇'];
function canvas(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const pen=c.getContext('2d');draw(pen);
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 return texture;
}
// The front is +Z. The seam runs down the back. Each ring has its own
// width and depth so the cheeks can flow into the narrower belly.
function sculpt(profile,n=40){
 const points=[],uv=[],faces=[];
 for(let j=0;j<profile.length;j++){
  const [y,x,z,offset=0]=profile[j];
  for(let i=0;i<=n;i++){
   const a=(i/n-.5)*tau;
   points.push(Math.sin(a)*x+offset,y,Math.cos(a)*z);
   uv.push(i/n,y/1.2);
   if(i<n&&j){
    const k=j*(n+1)+i;
    faces.push(k-n-1,k-n,k,k-n,k+1,k);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(faces);g.computeVertexNormals();
 const normal=g.attributes.normal;
 for(let i=0;i<normal.count;i+=n+1){
  const v=new T.Vector3().fromBufferAttribute(normal,i).add(new T.Vector3().fromBufferAttribute(normal,i+n)).normalize();
  normal.setXYZ(i,...v);normal.setXYZ(i+n,...v);
 }
 return g;
}
function pattern(id){
 return canvas(1536,768,p=>{
  p.fillStyle=id===2?butter:cream;p.fillRect(0,0,1536,768);
  p.translate(768,768);p.scale(1536/tau,-640);
  p.lineCap=p.lineJoin='round';p.strokeStyle=ink;
  function arc(x,y,w,h,color){
   p.fillStyle=color;p.beginPath();p.ellipse(x,y,w,h,0,0,tau);p.fill();
  }
  function line(points,w){
   p.lineWidth=w;p.beginPath();p.moveTo(...points[0]);
   for(const a of points.slice(1)) a.length===2?p.lineTo(...a):p.quadraticCurveTo(...a);
   p.stroke();
  }
  if(id===1){
   p.fillStyle=blue;p.beginPath();p.moveTo(-3.15,1.2);p.lineTo(-3.15,.68);
   p.bezierCurveTo(-1.5,.83,-.49,.838,0,1.038);
   p.bezierCurveTo(.49,.838,1.5,.83,3.15,.68);
   p.lineTo(3.15,1.2);p.fill();p.lineWidth=.027;p.stroke();
  }
  for(const s of [-1,1]){
   const x=.327*s,y=.735;
   arc(.614*s,.633,.187,.048,'#ffbdc6');
   for(let k=-1;k<=1;k++){
    const a=.614*s+.089*k;
    line([[a-.02,.61],[a+.022,.657]],.024);
   }
   arc(x,y,.146,.058,ink);
   arc(x-.013,.755,.064,.019,'#fffef4');
   arc(x+.011,.71,.056,.011,'#fff6e9');
   if(id===2)line([[.128*s,.953],[.45*s,.954,.58*s,.795]],.016);
   else line([[s*.287,.838],[s*(id===1?.313:.36),.842]],.018);
   line([[0,.614],[s*.056,.562,s*.131,.605]],.019);
  }
  arc(0,.635,.044,.014,ink);
  line([[0,.63],[0,.609]],.018);
  if(id===2)line([[.011,.596],[.099,.57,-.015,.538]],.015);
  else arc(0,.54,.04,.009,ink);
 });
}
const hull=new T.MeshBasicMaterial({side:T.BackSide,color:ink});
const sphere=new T.BufferGeometry().copy(new T.SphereGeometry(1,20,14));
function part(group,geometry,paint,x,y,z,scale,edge=.012){
 const mat=new T.MeshLambertMaterial({color:paint.isTexture?0xffffff:paint,map:paint.isTexture?paint:null});
 const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);m.scale.set(...scale);group.add(m);
 if(edge){
  const shell=geometry.clone(),a=shell.attributes.position,n=shell.attributes.normal;
  for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)+edge*n.getX(i)/scale[0],a.getY(i)+edge*n.getY(i)/scale[1],a.getZ(i)+edge*n.getZ(i)/scale[2]);
  const outline=new T.Mesh(shell,hull);outline.name='outline';m.add(outline);
 }
 return m;
}
export function figure(id){
 const root=new T.Group();root.name=names[id];
 const torso=new T.Group();root.add(torso);
 const coat=id===2?butter:cream;
 const body=sculpt([[.102,.001,.001],[.107,.18,.13],[.13,.278,.196],[.17,.318,.234],
  [.255,.33,.262],[.41,.341,.277],[.45,.349,.287],[.484,.406,.316],[.54,.467,.357],
  [.607,.501,.392],[.684,.514,.413],[.763,.508,.409],[.843,.482,.388],[.916,.439,.355],
  [.987,.372,.303],[1.047,.287,.234],[1.084,.182,.155],[1.104,.088,.078],[1.109,.001,.001]],56);
 part(torso,body,pattern(id),0,0,0,[1,1,1],.014);
 const ears=[],arms=[],feet=[];
 for(const s of [-1,1]){
  let ear;
  if(id===0)ear=part(torso,sphere,cream,s*.255,1.066,0,[.066,.094,.073]);
  if(id===1){
   const tri=sculpt([[0,.132,.105],[.09,.12,.11],[.21,.076,.074],[.292,.038,.041],[.312,.024,.027],[.32,.001,.001]],24);
   ear=part(torso,tri,blue,s*.254,.885,0,[1,1,1]);
  }
  if(id===2){
   ear=part(torso,sphere,butter,s*.096,1.25,0,[.082,.276,.077]);
   part(ear,sphere,'#ffabb7',0,.036,.48,[.63,.81,.57],0);
  }
  ear.rotation.z=-s*[.16,.23,.118][id];ear.userData.angle=ear.rotation.z;ears.push(ear);
  const arm=new T.Group();arm.position.set(.351*s,.426,.037);torso.add(arm);
  part(arm,sphere,coat,0,-.068,.015,[.052,.11,.065],.009);arms.push(arm);
  feet.push(part(root,sphere,coat,s*.253,.095,.035,[.055,.094,.073],.009));
 }
 const tail=part(torso,sphere,id===1?blue:coat,0,.225,-.267,id===1?[.053,.135,.063]:[.076,.073,.068],.01);
 tail.rotation.x=-.6;
 return {root,animate(t,phase,walk,hello){
  const beat=Math.sin(phase);
  torso.position.y=.007*Math.sin(t*3)+Math.abs(beat)*.042*walk+.016*hello;
  torso.rotation.z=beat*.045*walk+hello*.063;
  tail.rotation.z=.33*Math.sin(6*t);
  for(let i=0;i<2;i++){
   const s=i?1:-1;
   ears[i].rotation.z=ears[i].userData.angle+Math.sin(t*5+i)*.035+walk*.065*beat;
   arms[i].position.x=s*(.351+(i===0?.068*hello:0));
   arms[i].rotation.x=beat*s*.45*walk;
   arms[i].rotation.z=s*(.103+(i===0?hello*(1.72+.32*Math.sin(t*12)):0));
   feet[i].position.z=.035+beat*s*.094*walk;
   feet[i].position.y=.095+Math.max(0,s*Math.cos(phase))*.073*walk;
  }
 }};
}

function badge(id){
 const map=canvas(256,96,p=>{
  p.beginPath();p.roundRect(5,5,246,86,43);p.fillStyle='#182e3feb';p.fill();
  p.strokeStyle=['#ffc1cd','#97d5ff','#ffda84'][id];p.lineWidth=5;p.stroke();
  p.fillStyle='white';p.font='600 52px "Microsoft YaHei",sans-serif';
  p.textAlign='center';p.textBaseline='middle';p.fillText(names[id],128,51);
 });
 return new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));
}
const shade=canvas(64,64,p=>{
 const g=p.createRadialGradient(32,32,2,32,32,32);
 g.addColorStop(0,'#36182855');g.addColorStop(1,'#36182800');p.fillStyle=g;p.fillRect(0,0,64,64);
});
function guest(id){
 const model=figure(id),label=badge(id),root=model.root;
 const shadow=new T.Mesh(new T.PlaneGeometry(1.32,.94),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;root.add(shadow,label);
 label.position.y=id===2?1.77:1.45;root.visible=false;
 return {...model,label,id,phase:0,clock:0,cooldown:0,life:0,turn:0,move:0,hello:0};
}


const random=(a,b)=>a+Math.random()*(b-a);
const probe=new T.Vector3();
const offsets=[[0,0],[.42,0],[-.42,0],[0,.42],[0,-.42]];
export function visitors(scene,cam,surface,solids,parked){
 const guests=names.map((_,i)=>guest(i));
 for(const g of guests)scene.add(g.root);
 const first=Math.floor(Math.random()*3);
 for(const g of guests)g.cooldown=((g.id-first+3)%3)*random(3,5);
 let initial=true;
 function clear(g,x,z,h,count){
  for(const [dx,dz] of offsets){
   const floor=surface(x+dx,z+dz,h);
   if(floor===null||Math.abs(floor-h)>.19)return false;
  }
  for(const other of guests)if(other!==g&&other.root.visible){
   const p=other.root.position;
   if(Math.abs(p.y-h)<1.5&&(p.x-x)**2+(p.z-z)**2<2.25)return false;
  }
  const bike=parked.position;
  if(parked.visible&&Math.abs(bike.y-h)<1.5&&(bike.x-x)**2+(bike.z-z)**2<1.7)return false;
  for(let j=0;j<count*6;j+=6){
   if(Math.abs(solids[j+2]-h)<1.5&&(solids[j]-x)**2+(solids[j+1]-z)**2<(solids[j+5]?1.9:.83))return false;
  }
  return true;
 }
 function spawn(g,pos,yaw,h,count){
  for(let k=0;k<30;k++){
   const side=Math.random()<.5?1:-1;
   const a=yaw+(initial&&k<12?side*random(.38,.66):random(-2.55,2.55));
   const r=initial?random(3.5,5.3):random(6,15);
   const x=pos.x-r*Math.sin(a),z=pos.z-r*Math.cos(a),y=surface(x,z,h);
   if(y===null||Math.abs(y-h)>.35||!clear(g,x,z,y,count))continue;
   g.root.position.set(x,y,z);g.root.rotation.y=a;g.root.visible=true;
   g.close=false;g.turn=initial?2:0;g.life=random(34,64);g.hello=initial?2.6:0;
   g.move=0;g.clock=0;g.angle=a;initial=false;
   return;
  }
  g.cooldown=1;
 }
 function update(dt,pos,yaw,h,count,inside){
  if(!inside&&!dt)return;
  for(const g of guests){
   const obj=g.root,p=obj.position;
   if(inside){obj.visible=false;g.cooldown=1+g.id*2;continue}
   if(!obj.visible){
    g.cooldown-=dt;
    if(g.cooldown<=0)spawn(g,pos,yaw,h,count);
    if(!obj.visible)continue;
   }
   const x=pos.x-p.x,z=pos.z-p.z,d=Math.hypot(x,z);
   g.life-=dt;g.turn-=dt;g.clock+=dt;
   // Recycle off-screen visitors, never remove one being watched up close.
   if(d>38||g.life<0&&d>5){
    probe.copy(p);probe.y+=.65;probe.project(cam);
    if(d>65||probe.z>1||Math.abs(probe.x)>1.32||Math.abs(probe.y)>1.35){
     obj.visible=false;g.cooldown=random(1,5);continue;
    }
   }
   const near=d<4.2&&Math.abs(h-p.y)<1.4;
   if(near&&!g.close)g.hello=2.5;
   g.close=near;g.hello=Math.max(0,g.hello-dt);
   if(g.turn<=0){
    g.angle=random(-Math.PI,Math.PI);g.turn=random(1.6,4);
    g.move=Math.random()<.23?0:random(.52,.91);
   }
   let speed=near||g.hello>0?0:g.move;
   const desired=(near||g.hello>0?Math.atan2(x,z):g.angle)-obj.rotation.y;
   obj.rotation.y+=Math.atan2(Math.sin(desired),Math.cos(desired))*(1-Math.exp(-dt*6));
   const push=Math.abs(h-p.y)<1.4&&d<1.18?Math.min(2.8,8*(1.18-d))/Math.max(d,.01):0;
   const u=p.x+dt*(speed*Math.sin(obj.rotation.y)-push*x),v=p.z+dt*(speed*Math.cos(obj.rotation.y)-push*z);
   const y=surface(u,v,p.y);
   if(y!==null&&(speed||push)&&clear(g,u,v,p.y,count)){
    p.set(u,y,v);g.phase+=dt*speed*10;
   }else if(speed){g.turn=0;speed=0}
   const zoom=Math.max(.76,Math.min(1.52,cam.position.distanceTo(p)*.117));
   g.label.visible=d<10&&Math.abs(h-p.y)<1.6;
   g.label.scale.set(zoom,.375*zoom,1);
   const size=Math.min(1,g.clock*4);obj.scale.setScalar(size*size*(3-2*size));
   g.animate(g.clock,g.phase,speed*1.1,Math.min(1,g.hello*4));
  }
 }
 return {guests,update};
}


