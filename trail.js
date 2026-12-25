import * as T from './three.js?v=014-a72ec264b';

// UV.y is arc length in metres. The pattern stays anchored to the street
// while the player moves, only the light pulse and the visible range change.
export function makeTrail(scene,floor){
 const material=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
  uniforms:{progress:{value:0},seconds:{value:0},lengthM:{value:1}},
  vertexShader:`
   varying vec2 road;
   void main(){
    road=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform float progress,seconds,lengthM;
   varying vec2 road;
   float edge(float x,float bound){
    float aa=max(fwidth(x)*.7,.009);
    return 1.-smoothstep(bound-aa,bound+aa,x);
   }
   void main(){
    float s=road.y, ahead=s-progress, x=abs(road.x);
    float fade=smoothstep(.22,1.85,ahead)*(1.-smoothstep(36.,63.,ahead))*smoothstep(0.,1.,lengthM-s);
    if(fade<.01)discard;
    float pulse=.5+.5*cos(s*1.35-seconds*4.7);
    float dy=abs(mod(s+x*1.2+.35,3.05)-1.525);
    float arrow=edge(dy,.26)*edge(x,.59);
    float outline=edge(dy,.345)*edge(x,.655);
    float stripe=edge(x,.078);
    float halo=edge(x,.125);
    float bed=edge(x,.635);
    vec3 night=vec3(.018,.20,.235);
    vec3 mint=vec3(.12,1.,.81);
    vec3 col=mix(night,mint,stripe);
    col=mix(col,night,outline);
    col=mix(col,mix(mint,vec3(.94,1.,.98),.38+.62*pulse),arrow);
    float alpha=max(max(halo*.84,bed*.19),outline);
    gl_FragColor=vec4(col,alpha*fade);
   }`
 });
 const ribbon=new T.Mesh(new T.BufferGeometry(),material);
 ribbon.visible=false;ribbon.renderOrder=2;scene.add(ribbon);
 const marker=new T.Group();
 marker.visible=false;scene.add(marker);
 const amber=new T.MeshBasicMaterial({color:0xffba4a,side:T.DoubleSide});
 const ivory=new T.MeshBasicMaterial({color:0xfff9d7,side:T.DoubleSide});
 const ring=new T.Mesh(new T.RingGeometry(1.66,1.83,64),amber);
 ring.rotation.x=-Math.PI/2;marker.add(ring);
 const pulse=new T.Mesh(new T.RingGeometry(.94,1,64),ivory);
 pulse.rotation.x=-Math.PI/2;marker.add(pulse);
 const diamond=new T.Mesh(new T.OctahedronGeometry(.54),amber);
 diamond.scale.y=1.45;marker.add(diamond);
 const inset=new T.Mesh(new T.OctahedronGeometry(.57),new T.MeshBasicMaterial({color:0xfff5ce,wireframe:true}));
 diamond.add(inset);
 function set(route){
  ribbon.geometry.dispose();
  ribbon.geometry=new T.BufferGeometry();
  ribbon.visible=marker.visible=!!route;
  if(!route)return;
  const pts=[],uv=[],indices=[];
  const rows=Math.ceil(route.total/.30);
  for(let i=0;i<=rows;i++){
   const s=route.total*i/rows,[x,z]=route.at(s);
   const a=route.at(s-.73),b=route.at(s+.73);
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const dx=-Math.sin(angle),dz=Math.cos(angle);
   for(let j=-2;j<=2;j++){
    const w=j*.36,u=x+w*dx,v=z+w*dz;
    const y=Math.min(floor(x,z)+.11,floor(u,v))+.055;
    pts.push(u,y,v);uv.push(w,s);
    if(i&&j>-2){
     const k=i*5+j+2;
     indices.push(k-6,k-1,k,k-6,k,k-5);
    }
   }
  }
  ribbon.geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  ribbon.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  ribbon.geometry.setIndex(indices);
  const [x,z]=route.nodes.at(-1);
  marker.position.set(x,floor(x,z)+.085,z);
  material.uniforms.lengthM.value=route.total;
  material.uniforms.progress.value=0;
 }
 function update(route,clock,visible){
  ribbon.visible=marker.visible=visible&&!!route;
  if(!ribbon.visible)return;
  material.uniforms.progress.value=route.progress;
  material.uniforms.seconds.value=clock;
  diamond.position.y=2.85+.18*Math.sin(clock*3);
  diamond.rotation.y=clock;
  pulse.scale.setScalar(1.18+.32*Math.sin(3*clock));
 }
 return {set,update};
}
