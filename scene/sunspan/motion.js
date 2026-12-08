// Foot positions live in level space. Only the swing foot travels while the
// supporting sole rolls from heel to toe around the point it actually touched.
const strideLength = 104, supportPart = .385;
const mixValue = (a,b,u) => a+(b-a)*u;
function cubic(a,b,c,d,t) {
  const v=1-t;
  return a*v*v*v+3*b*v*v*t+3*c*v*t*t+d*t*t*t;
}
function freshMotion(x) {
  const feet=[7,-10].map(offset=>({x:x+offset,y:0,roll:0,mode:'rest',lifted:false}));
  return {feet,phase:0,face:1,speed:0,lean:0,lastVx:0,cloth:0,fallWind:0,
    airborne:false,airAge:0,lead:0,landAt:-4,impact:0,grip:0,work:'',side:1,workEnd:-1};
}
function wheelRotation(s,mechanism) {
  return mechanism===gate?s.lift*Math.PI*3.5:s.angle*Math.PI*.75;
}
function startCranking(s,work) {
  const m=s.motion, wheelX=work==='gate'?gate.wheel:lens.wheel;
  m.work=work;
  m.side=Math.abs(wheelX-s.x)<1?s.dir:Math.sign(wheelX-s.x);
  m.workEnd=s.time+(work==='gate'?2.7:.88);
}
function crankApproach(s) {
  const m=s.motion,station=m.work==='gate'?gate:lens;
  const error=station.wheel-m.side*16-s.x;
  return Math.abs(error)<.25?0:limit(error*12,-97,97);
}
function swingFoot(f,s,u,face) {
  if(f.mode!=='swing'){
    f.mode='swing';f.startU=u;
    f.startX=(f.x-s.x)*face;f.startY=f.y;f.startRoll=f.roll;
  }
  const q=limit((u-f.startU)/Math.max(.01,1-f.startU),0,1);
  let x;
  if(q<.36) x=cubic(f.startX,f.startX-6,-28,-21,q/.36);
  else if(q<.84) x=cubic(-21,-9,17,23,(q-.36)/.48);
  else x=cubic(23,25,23,20,(q-.84)/.16);
  f.x=s.x+x*face;
  f.y=q<.43?cubic(f.startY,f.startY-2,-23,-24,q/.43):cubic(-24,-25,-3,0,(q-.43)/.57);
  f.roll=q<.27?mixValue(f.startRoll,1.04,smooth(q/.27)):mixValue(1.04,-.29,smooth((q-.27)/.62));
}
function settleFeet(s) {
  const {feet}=s.motion;
  // Bring the already lifted boot home before collecting the other one.
  const order=feet[1].mode==='settle'||feet[1].y<feet[0].y ? [1,0]:[0,1];
  let stepping=false;
  for(const i of order){
    const f=feet[i], dest=s.x+s.dir*(i===0?8:-10);
    if(f.mode!=='settle'){
      if(stepping || (Math.abs(f.x-dest)<6 && f.y>-.5)){
        f.mode='rest';f.roll*=.68;f.y=Math.min(0,f.y+2);continue;
      }
      f.mode='settle';f.startX=f.x;f.startY=f.y;f.startRoll=f.roll;f.startTime=s.time;
    }
    const u=limit((s.time-f.startTime)/.21,0,1);
    f.x=mixValue(f.startX,dest,smooth(u));
    f.y=f.startY*(1-smooth(u))-Math.sin(Math.PI*u)*4;
    f.roll=mixValue(f.startRoll,0,smooth(u));
    stepping=true;
    if(u===1) f.mode='rest';
  }
}
function flyingFeet(s,dx) {
  const m=s.motion;
  if(!m.airborne) {
    m.airAge=0;
    m.lead=(m.feet[0].x-m.feet[1].x)*s.dir>0?0:1;
    for(const f of m.feet){
      f.fromX=(f.x-s.x+dx)*s.dir;f.fromY=f.y;f.fromRoll=f.roll;f.mode='air';
    }
  }
  m.airAge+=1/tickRate;
  const depart=smooth(m.airAge/.14), tuck=smooth((s.vy+390)/340), descend=smooth((s.vy+15)/275);
  const futureX=s.x+s.vx*.09;
  const floor=surfaces(s).find(([a,b,y])=>futureX>=a-3 && futureX<=b+3 && y>=s.y-2);
  const reach=floor && s.vy>0 ? smooth(1-(floor[2]-s.y)/42):0;
  for(const [i,f] of m.feet.entries()){
    const front=i===m.lead;
    const x=front?9+9*tuck+5*descend:-22+11*tuck-6*descend;
    const y=front?(-10-13*tuck+11*descend)*(1-reach): -2-19*tuck+8*descend;
    const roll=front?.20-.46*descend:.86-.46*tuck+.12*descend;
    f.x=s.x+s.dir*mixValue(f.fromX,x,depart);
    f.y=mixValue(f.fromY,y,depart);f.roll=mixValue(f.fromRoll,roll,depart);
  }
}
// Use the endpoints of the sole drawn by drawLeg. Its outline first touches
// the last pixel above the tread before the ankle finishes moving. Allow the
// half-width of the ink stroke plus its antialiased edge at export resolution.
function footContacts(s,walking){
  if(!s.grounded)return;
  const spans=surfaces(s);
  for(const [i,f] of s.motion.feet.entries()){
    if(f.y < -2)f.lifted=true;
    if(!f.lifted)continue;
    const sole=bootGeometry(s,i), cs=Math.cos(sole.roll),sn=Math.sin(sole.roll);
    for(const end of [-8,2]){
      const x=f.x+s.dir*end*cs,y=s.y+sole.y+end*sn;
      if(!spans.some(([a,b,h])=>x>=a && x<=b && Math.abs(h-y)<=.84))continue;
      if(walking && !s.motion.airborne){
        const weight=.48+.52*limit(Math.abs(s.vx)/140,0,1);
        s.events.push({t:s.time,kind:'step',surface:surfaceAt(x),foot:i,weight});
      }
      f.lifted=false;
      break;
    }
  }
}
function animateMotion(s,dx,impactSpeed) {
  const m=s.motion, speed=Math.abs(s.vx)/188;
  const starting=Math.abs(m.lastVx)<6;
  const accel=limit((s.vx-m.lastVx)*s.dir/15,-1,1);
  m.lastVx=s.vx;
  m.speed+=(speed-m.speed)*.18;
  m.lean+=(speed*.17+accel*.18-m.lean)*.21;
  m.cloth+=(speed-m.cloth)*.078;
  m.fallWind+=((s.grounded?0:limit(s.vy/400,-1,1))-m.fallWind)*.095;
  const working=m.work && s.time<m.workEnd;
  const wheelX=m.work==='gate'?gate.wheel:lens.wheel;
  const canGrip=working && Math.abs(wheelX-s.x-m.side*16)<5 && s.grounded;
  m.grip+=((canGrip?1:0)-m.grip)*(canGrip?.27:.19);
  if(!s.grounded) flyingFeet(s,dx);
  else {
    if(m.airborne) {
      for(const f of m.feet)f.lifted=false;
      m.landAt=s.time;m.impact=limit(impactSpeed/330,.25,1.25);
      m.phase=m.lead===0?0:.5;
      m.feet[m.lead].mode='support';m.feet[m.lead].y=0;
    } else m.phase=(m.phase+Math.abs(dx)/strideLength)%1;
    if(Math.abs(s.vx)<6) settleFeet(s);
    else {
      // Start a fresh swing at takeoff from rest or a reversal. Resuming a
      // near-finished cycle would squeeze an entire leg swing into two frames.
      if(!m.airborne && (starting || m.face!==s.dir)){
        m.phase=(m.feet[0].x-m.feet[1].x)*s.dir>0?0:.5;
        for(const f of m.feet) f.mode='rest';
      }
      for(const [i,f] of m.feet.entries()){
        const u=(m.phase+i*.5)%1;
        if(u>=supportPart){swingFoot(f,s,u,s.dir);continue;}
        if(f.mode==='swing' && !m.airborne && Math.abs(s.vx)>110)addPuff(s,'step',f.x,s.y);
        f.mode='support';f.y=0;
        const support=u/supportPart;
        f.roll=-.29*(1-smooth(support/.27))+.75*smooth((support-.51)/.49);
      }
    }
  }
  // A boot can also touch while the courier collects their stance at a wheel
  // or after stopping. Consume that contact without playing a walking sample.
  footContacts(s,Math.abs(dx)>=6/tickRate && !working && s.finish<0);
  m.face=s.dir;m.airborne=!s.grounded;
}
