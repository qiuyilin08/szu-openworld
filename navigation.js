// Ground navigation, in world metres. Students keep their independent
// two-metre C simulation. Players need more clearance around low hedges.
const W=800, N=W*W;
const adjacent=[1,-1,W,-W];
const steps=[...adjacent,1+W,1-W,W-1,-1-W];
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const bearing=(a,b)=>Math.atan2(a[0]-b[0],a[1]-b[1]);
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const point=k=>[k%W-319.5,Math.floor(k/W)-399.5];
const index=(x,z)=>Math.floor(x+320)+W*Math.floor(z+400);
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function project(p,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1];
 return Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));
}
export class Planner {
 constructor(field){
  this.cost=new Float32Array(N);
  const cost=this.cost;
  const types=new Float32Array(N);
  // Each node covers four samples from the 0.5 m collision map.
  // Discard buildings, hedge tops, recessed amphitheatres and stairs.
  for(let i=W;i<N-W;i++){
   if(i%W===0||i%W===W-1)continue;
   const start=((i/W|0)*3200+(i%W)*2)*4;
   let sum=0,lo=100,hi=0;
   for(let j=0;j<4;j++){
    const k=start+(j&1)*4+(j>1?6400:0);
    const type=field[k],h=field[k+1],upper=field[k+2];
    if(!type||h>7||upper>7&&upper<36){sum=0;break}
    // Raised unpaved areas in V13 are usually planted lawn.
    sum+=type===2?1:type===3?1.18:h>=6?3.3:1.36;
    lo=Math.min(lo,h);hi=Math.max(hi,h);
   }
   if(sum&&hi-lo<=4)types[i]=sum*.25;
  }
  const todo=new Int32Array(N);
  let end=0;
  const seed=index(111,-47);
  if(!types[seed])throw Error('中央草坪没有可用的地面网格');
  todo[end++]=seed; cost[seed]=types[seed];
  for(let cursor=0;cursor<end;cursor++){
   const i=todo[cursor];
   for(const d of adjacent){
    const n=i+d;
    if(types[n]&&!cost[n]){
     todo[end++]=n;cost[n]=types[n];
    }
   }
  }
  for(let j=0;j<end;j++){
   const i=todo[j];
   if(steps.some(d=>!cost[i+d]))cost[i]+=.62;
  }
  this.g=new Float64Array(N);
  this.parent=new Int32Array(N);
  this.visited=new Uint8Array(N);
 }
 snap(p,max=12){
  const [x,z]=p, i=index(x,z);
  if(this.cost[i])return i;
  let best=-1,min=Infinity;
  for(let r=1;r<=max&&r-1<min;r++){
   for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
    if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;
    const q=i+a+b*W;
    if(!this.cost[q])continue;
    const d=distance(point(q),p);
    if(d<min){best=q;min=d}
   }
  }
  return best;
 }
 stop(p){
  const i=this.snap(p);
  if(i<0)throw Error('站点附近未找到通路');
  return this.cost[index(...p)]?p:point(i);
 }
 clear(a,b,margin=.24){
  const d=distance(a,b);
  if(d<.001)return true;
  const nx=(b[1]-a[1])/d*margin,nz=(a[0]-b[0])/d*margin;
  const n=Math.ceil(d*5);
  for(let k=0;k<=n;k++){
   const [x,z]=mix(a,b,k/n);
   if(!this.cost[index(x,z)]||!this.cost[index(x+nx,z+nz)]||!this.cost[index(x-nx,z-nz)])return false;
  }
  return true;
 }
 // Weighted eight-way A* with no diagonal shortcuts through blocked corners.
 plan(start,goal){
  const {cost,g,parent,visited}=this;
  const from=this.snap(start),to=this.snap(goal);
  if(from<0||to<0)return null;
  const tx=to%W,tz=to/W|0,heap=[];
  function push(i){
   const dx=Math.abs(i%W-tx),dz=Math.abs((i/W|0)-tz);
   const f=g[i]+Math.max(dx,dz)+.41421356*Math.min(dx,dz);
   let j=heap.length;
   while(j>0){
    const p=(j-1)>>1;
    if(heap[p].f<=f)break;
    heap[j]=heap[p];j=p;
   }
   heap[j]={i,f};
  }
  function pop(){
   const root=heap[0].i,last=heap.pop();
   if(heap.length){
    let j=0;
    while(2*j+1<heap.length){
     let k=2*j+1;
     if(k+1<heap.length&&heap[k+1].f<heap[k].f)k++;
     if(heap[k].f>=last.f)break;
     heap[j]=heap[k];j=k;
    }
    heap[j]=last;
   }
   return root;
  }
  g.fill(Infinity);visited.fill(0);g[from]=0;push(from);
  while(heap.length){
   const i=pop();
   if(visited[i])continue;
   visited[i]=1;
   if(i===to)break;
   for(let k=0;k<8;k++){
    const d=steps[k],q=i+d;
    if(visited[q]||!cost[q])continue;
    if(k>3){
     const side=Math.abs(d)===W+1?Math.sign(d):-Math.sign(d);
     if(!cost[i+side]||!cost[q-side])continue;
    }
    const value=g[i]+(cost[i]+cost[q])*(k<4?.5:Math.SQRT1_2);
    if(value+1e-7<g[q]){g[q]=value;parent[q]=i;push(q)}
   }
  }
  if(!visited[to])return null;
  const raw=[];
  for(let i=to;i!==from;i=parent[i])raw.push(point(i));
  raw.push(point(from));raw.reverse();
  if(this.cost[index(...start)])raw[0]=start;
  if(this.cost[index(...goal)])raw[raw.length-1]=goal;
  // Pull long, straight runs taut, keeping the chosen walkway and avoiding
  // geometry near the outside of each bend.
  const nodes=[raw[0]];
  for(let a=0;a<raw.length-1;){
   let b=Math.min(raw.length-1,a+60);
   for(;b>a+1;b--){
    let ok=true;
    for(let j=a+1;j<b;j++){
     const t=project(raw[j],raw[a],raw[b]);
     if(distance(raw[j],mix(raw[a],raw[b],t))>1.28){ok=false;break}
    }
    if(ok&&this.clear(raw[a],raw[b]))break;
   }
   nodes.push(raw[b]);a=b;
  }
  return new Route(nodes);
 }
}

export class Route {
 constructor(nodes){
  this.nodes=nodes;
  this.s=[0];this.turns=[];
  for(let i=1;i<nodes.length;i++){
   this.s.push(this.s[i-1]+distance(nodes[i-1],nodes[i]));
  }
  this.total=this.s.at(-1);
  this.progress=0;this.offset=0;
  for(let i=1;i<nodes.length-1;i++){
   const s=this.s[i],p=nodes[i];
   const angle=wrap(bearing(p,this.at(s+5))-bearing(this.at(s-5),p));
   if(Math.abs(angle)>.52 && (!this.turns.length||s-this.turns.at(-1).s>4))
    this.turns.push({s,angle});
  }
 }
 at(s){
  if(s<=0)return this.nodes[0];
  if(s>=this.total)return this.nodes.at(-1);
  let a=0,b=this.s.length-1;
  while(b-a>1){
   const m=(a+b)>>1;
   if(this.s[m]<=s)a=m;else b=m;
  }
  return mix(this.nodes[a],this.nodes[b],(s-this.s[a])/(this.s[b]-this.s[a]));
 }
 update(p){
  let closest=Infinity,along=0;
  for(let i=1;i<this.nodes.length;i++){
   const a=this.nodes[i-1],b=this.nodes[i],t=project(p,a,b);
   const d=distance(p,mix(a,b,t));
   if(d<closest){closest=d;along=this.s[i-1]+t*(this.s[i]-this.s[i-1])}
  }
  this.progress=along;this.offset=closest;
  return this.total-along;
 }
 instruction(p,yaw,rideSpeed=0){
  const s=this.progress;
  const heading=bearing(p,this.at(s+3.5));
  const delta=wrap(heading-yaw);
  const turn=this.turns.find(t=>t.s>s+1.7);
  // Leave at least three seconds of notice on a sprint. This is advisory:
  // no automatic braking or change of the player's steering.
  const fast=rideSpeed>5;
  if(Math.abs(delta)>2.36)return [fast?'减速调头':'调头',delta,fast];
  if(Math.abs(delta)>.75)return [delta>0?(rideSpeed?'向左转':'向左走'):(rideSpeed?'向右转':'向右走'),delta];
  if(turn&&turn.s-s<Math.max(22,3.2*rideSpeed)){
   const remaining=turn.s-s, left=turn.angle>0;
   const sharp=Math.abs(turn.angle)>1;
   const slow=fast&&sharp&&remaining<=rideSpeed*.9+Math.max(0,rideSpeed**2-16)/(2*3.62);
   return [(slow?'减速 · ':'')+Math.round(remaining)+' 米后'+(left?'左转':'右转'),left?Math.PI/2:-Math.PI/2,slow];
  }
  if(fast&&this.total-s<Math.max(14,rideSpeed*1.2+rideSpeed**2/(2*3.62)))
   return ['即将到达 · 减速',delta,true];
  return [this.total-s<14?'即将到达':'沿箭头前进',delta];
 }
 // A short lookahead and a turn speed limit keep walking assistance on path.
 follow(p,speed,run){
  const s=this.progress;
  let limit=Math.min(run,Math.sqrt(1.6**2+13*Math.max(0,this.total-s-3.25)));
  for(let i=1;i<this.nodes.length-1;i++){
   const remaining=this.s[i]-s;
   if(remaining<-.5)continue;
   if(remaining>4)break;
   const turn=Math.abs(wrap(bearing(this.nodes[i],this.nodes[i+1])-bearing(this.nodes[i-1],this.nodes[i])));
   if(turn>.26)limit=Math.min(limit,Math.sqrt((turn>.7?1.45:2.5)**2+14*Math.max(0,remaining-.7)));
  }
  const aim=this.at(s+Math.min(1.75,.65+.2*Math.min(speed,limit)));
  return {angle:bearing(p,aim),limit};
 }
}

