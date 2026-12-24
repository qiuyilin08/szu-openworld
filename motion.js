// Metres, seconds and radians. The player faces local -Z.
import {World, Body, Box, Vec3} from './cannon-es.js';

export const WALK = 1.52, RUN = 5.05, LIMIT = 12.5, STEP = 1/120;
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
    this.pedalling=this.blocked=this.contact=false;
    this.state='静止';
  }
  advance(seconds,control,accept){
    this.pending+=seconds;
    this.distance=0;
    this.blocked=false;
    while(this.pending+1e-10>=STEP){
      const x=this.x, z=this.z, before=this.speed;
      if(control.ride)this.ride(control,accept);
      else this.walk(control,accept);
      this.distance+=Math.hypot(this.x-x,this.z-z);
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
  ride(input,accept){
    const v=this.speed, {body}=this;
    const braking=input.stop||input.brake;
    this.pedalling=input.forward>0&&!braking;
    this.effort=ease(this.effort,this.pedalling?Math.min(1,input.forward):0,this.pedalling?3.1:10,STEP);

    // Single-track steering. At speed the fork angle is limited by comfortable
    // lateral acceleration. A stationary rider can shuffle the bike around.
    const maxSteer=Math.min(.56,Math.atan((4.1+1.9*v/LIMIT)*wheelBase/(v*v+.4)));
    this.steer=ease(this.steer,input.turn*maxSteer,9,STEP);
    const omega=v*Math.tan(this.steer)/wheelBase;
    const shuffle=v<.18&&(!this.pedalling||this.contact) ? input.turn*(1-v/.18)*1.25 : 0;
    this.heading+=(omega+shuffle)*STEP;
    this.bank=ease(this.bank,clamp(Math.atan(v*omega/9.81)*.8,-.32,.32),7,STEP);
    const fx=-Math.sin(this.heading), fz=-Math.cos(this.heading);
    if(this.contact && this.pedalling && v===0){
      // Recheck the front tyre before applying drive. Steer at a walking
      // pivot until the wheel has cleared the obstacle.
      if(!accept(this.x,this.z,this.heading)){
        this.blocked=true;
        this.state='受阻';
        this.pedalling=false;
        this.effort=0;
        return;
      }

    }

    // Tyre no-slip constraint projects the previous speed onto the steered
    // direction. Pedal force builds gradually and fades near cruising speed.
    // Smooth launch, then progressively taper drive as drag rises.
    // At speed, tight steering trades some forward speed for control.
    const ratio=v/LIMIT;
    const resistance=.57+.011*v*v;
    const drive=2.54+.66*Math.min(1,v/4)-.53*ratio*ratio;
    const thrust=this.pedalling?this.effort*drive:0;
    const corner=Math.abs(input.turn)**2*Math.max(0,v-5)*.57;
    const brake=input.stop?5.65:input.brake?3.05:0;
    const net=thrust-resistance-brake-corner;
    body.velocity.set(fx*v,0,fz*v);
    body.quaternion.setFromAxisAngle(up,this.heading);
    this.force.set(fx,0,fz);
    this.force.scale(body.mass*clamp(net,-v/STEP,(LIMIT-v)/STEP),this.force);
    body.applyForce(this.force);
    this.world.step(STEP);
    this.speed=clamp(body.velocity.x*fx+body.velocity.z*fz,0,LIMIT);
    if(this.speed<1e-6)this.speed=0;
    const {x,z}=body.position;
    if(this.speed>0&&!accept(x,z,this.heading)){
      body.position.set(this.x,0,this.z);
      body.velocity.setZero();
      this.speed=this.effort=0;
      this.blocked=this.contact=true;
      this.pedalling=false;
    }else{
      if(this.speed>.22)this.contact=false;
      this.x=x;this.z=z;
    }
    this.state=this.blocked?'受阻':braking&&v>.02?(input.stop?'急刹':'制动'):
      this.pedalling?(v<1?'起步':v>LIMIT-.12?'巡航':'加速'):this.speed>.02?'滑行':'停车';
  }
}



