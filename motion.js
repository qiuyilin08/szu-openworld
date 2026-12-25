// Metres, seconds and radians. The player faces local -Z.
import {World, Body, Box, Vec3} from './cannon-es.js?v=014-a72ec264b';

export const WALK = 1.52, RUN = 5.05, CRUISE = 25/3.6, REVERSE = 10/3.6, LIMIT = 45/3.6, STEP = 1/120;
export const ease = (a,b,k,dt) => a+(b-a)*(-Math.expm1(-k*dt));
export const angleDelta = (to,from) => Math.atan2(Math.sin(to-from),Math.cos(to-from));
const clamp = (n,lo,hi) => Math.min(hi,Math.max(lo,n));
const wheelBase = 1.12, up = new Vec3(0,1,0);

// The baked campus has overlapping walkable decks. game.js selects the
// current deck and checks tyre clearance. Cannon integrates the planar body.
export class Motion {
  constructor(){
    this.world = new World({gravity:new Vec3(0,0,0)});
    this.body = new Body({mass:82, shape:new Box(new Vec3(.24,.52,.74)),
      fixedRotation:true, linearDamping:0, allowSleep:false});
    this.world.addBody(this.body);
    this.force = new Vec3();
    this.reset(0,0,0);
  }
  reset(x,z,heading){
    this.heading=heading;
    this.x=x; this.z=z;
    this.body.position.set(x,0,z);
    this.body.velocity.setZero();
    this.body.force.setZero();
    this.body.quaternion.setFromAxisAngle(up,heading);
    this.vx=this.vz=this.speed=this.effort=this.steer=this.bank=0;
    this.distance=this.pending=this.acceleration=0;
    this.pedalling=this.blocked=this.contact=this.braking=false;
    this.direction=1;
    this.changeDelay=this.hopTicks=this.lift=this.pitch=this.recovery=this.tilt=0;
    this.state='静止';
  }
  advance(seconds,control,accept){
    this.pending+=seconds;
    this.distance=this.wheelTravel=0;
    this.blocked=this.landed=false;
    while(this.pending+1e-10>=STEP){
      const x=this.x, z=this.z, before=this.speed;
      if(control.ride)this.ride(control,accept);
      else {this.walk(control,accept);this.rider?.staminaStep(0)}
      const travel=Math.hypot(this.x-x,this.z-z);
      this.distance+=travel;
      this.wheelTravel+=this.direction*travel;
      this.acceleration=ease(this.acceleration,clamp((this.speed-before)/STEP,-5,3),9,STEP);
      this.pending-=STEP;
    }
  }
  walk(input,accept){
    const {forward,turn,yaw,run,air}=input;
    const top=Math.min(run?RUN:WALK,input.limit??RUN), active=!!(forward||turn);
    const angle=yaw+Math.atan2(turn,forward);
    const target=active?top:0;
    // Limit the length of the velocity change so diagonals and reversals
    // get the same acceleration budget as straight-line walking.
    const dx=-Math.sin(angle)*target-this.vx, dz=-Math.cos(angle)*target-this.vz;
    const reversing=this.vx*dx+this.vz*dz<0;
    const accel=air?(active?3.8:.9):!active?15:reversing?14.5:run?9:7.8;
    const k=Math.min(1,accel*STEP/(Math.hypot(dx,dz)||1e-9));
    this.vx+=k*dx; this.vz+=k*dz;
    const x=this.x+this.vx*STEP, z=this.z+this.vz*STEP;
    if(accept(x,z,this.heading)){
      this.x=x; this.z=z;
    }else{
      if(this.vx&&accept(x,this.z,this.heading))this.x=x;
      else this.vx=0;
      if(this.vz&&accept(this.x,z,this.heading))this.z=z;
      else this.vz=0;
    }
    this.speed=Math.hypot(this.vx,this.vz);
    if(active){
      const delta=angleDelta(angle,this.heading);
      this.heading+=clamp(delta*(1-Math.exp(-19*STEP)),-11*STEP,11*STEP);
    }
    this.state=air?'腾空':this.speed<.05?'站立':this.speed>2.15?'奔跑':'步行';
  }
  hop(){
    if(this.hopTicks||this.recovery>0)return false;
    this.hopTicks=48; // 0.4 s at the fixed 120 Hz physics step
    return true;
  }
  ride(input,accept){
    const v=this.speed,{body}=this;
    const flying=this.hopTicks>0;
    if(flying){
      const t=1-(--this.hopTicks)/48;
      this.lift=4*.32*t*(1-t);
      this.pitch=.13*Math.sin(2*Math.PI*t);
      if(!this.hopTicks){this.landed=true;this.recovery=.16;this.pitch=0}
    }else this.recovery=Math.max(0,this.recovery-STEP);

    // Speed stays non-negative for the camera and HUD. The drive direction
    // only changes at rest, so reversing never snaps the heading or velocity.
    const request=Math.sign(input.forward);
    if(!request||request===this.direction)this.changeDelay=0;
    if(!flying&&request&&v===0&&!input.stop&&!input.brake){
      if(this.changeDelay>0)this.changeDelay=Math.max(0,this.changeDelay-STEP);
      else this.direction=request;
    }
    const dir=this.direction,opposing=request!==0&&request!==dir;
    const braking=!flying&&(input.stop||input.brake||opposing);
    if(opposing&&v>0&&!flying)this.changeDelay=.16;
    const sprint=dir>0&&input.sprint&&request>0&&!braking&&!this.rider?.bikeCooldown();
    const cap=dir<0?REVERSE:sprint?LIMIT:CRUISE;
    this.braking=!!braking;
    this.pedalling=!!request&&!braking&&!flying&&v<=cap;
    this.effort=ease(this.effort,this.pedalling?Math.min(1,Math.abs(input.forward)):0,
      this.pedalling?(sprint?3.35:2.8):11,STEP);

    const maxSteer=Math.min(.56,Math.atan((4.1+1.9*v/LIMIT)*wheelBase/(v*v+.4)));
    this.steer=ease(this.steer,input.turn*maxSteer,9,STEP);
    const omega=dir*v*Math.tan(this.steer)/wheelBase;
    const shuffle=v<.18&&(!request||this.contact)?input.turn*(1-v/.18)*1.25:0;
    if(!flying)this.heading+=(omega+shuffle)*STEP;
    this.bank=ease(this.bank,clamp(Math.atan(dir*v*omega/9.81)*.8,-.32,.32),7,STEP);
    const fx=-dir*Math.sin(this.heading),fz=-dir*Math.cos(this.heading);
    if(this.contact&&this.pedalling&&v===0&&!accept(this.x,this.z,this.heading,dir)){
      this.blocked=true;this.rider?.staminaStep(0);
      this.state='受阻';this.pedalling=false;this.effort=0;
      return;
    }

    const ratio=v/cap;
    const resistance=.57+.011*v*v;
    const drive=dir<0?1.89-.52*ratio*ratio:sprint?
      2.78+.78*Math.min(1,v/4)-.62*ratio*ratio:
      2.25+.28*Math.min(1,v/3)-.97*ratio*ratio;
    const thrust=this.pedalling?this.effort*drive*(dir>0?(this.rider?.bikePower()??1):1):0;
    const corner=Math.abs(input.turn)**2*Math.max(0,v-5)*.57;
    const brake=input.stop?5.65:braking?3.05:0;
    // On releasing Shift, coast smoothly down to cruise instead of clamping.
    const net=flying?0:thrust-resistance-brake-corner;
    body.velocity.set(fx*v,0,fz*v);
    body.quaternion.setFromAxisAngle(up,this.heading);
    this.force.set(fx,0,fz);
    this.force.scale(body.mass*clamp(net,-v/STEP,Math.max(0,cap-v)/STEP),this.force);
    body.applyForce(this.force);
    this.world.step(STEP);
    this.speed=clamp(body.velocity.x*fx+body.velocity.z*fz,0,Math.max(cap,v));
    if(this.speed<1e-6)this.speed=0;
    const {x,z}=body.position;
    if(this.speed>0&&!accept(x,z,this.heading,dir)){
      body.position.set(this.x,0,this.z);
      body.velocity.setZero();
      this.speed=this.effort=0;
      this.blocked=this.contact=true;
      this.pedalling=false;
    }else{
      if(this.speed>.22)this.contact=false;
      this.x=x;this.z=z;
    }
    this.rider?.staminaStep(+(sprint&&this.pedalling));
    this.state=this.hopTicks?'兔跳':this.blocked?'受阻':braking&&v>.02?(input.stop?'急刹':'制动'):
      dir<0&&this.speed>.02?'倒车':sprint?'冲刺':this.pedalling?(v<1?'起步':v>cap-.12?'巡航':'加速'):
      this.speed>.02?'滑行':'停车';
  }
}

