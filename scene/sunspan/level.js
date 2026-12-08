// Positions are measured in illustration pixels. Y grows down from the sky.
const VIEW = { width: 1280, height: 720 };
const gate = { wheel: 624, left: 736, right: 1116, floor: 500 };
const lens = { wheel: 1670, left: 1792, right: 2196, floor: 500 };
const steps = [[1792, 1914, 500], [1956, 2058, 466], [2102, 2196, 435]];
const summit = 2580;
const waterLevel = 568;
const tickRate = 60;
const limit = (v, low, high) => Math.max(low, Math.min(high, v));
function smooth(x) { x = limit(x, 0, 1); return x*x*(3-2*x); }
function freshLevel() {
  return {x: 155, y: 500, vx: 0, vy: 0, dir: 1, grounded: true, grace: 5,
    gateOn: false, gateAt: -1, lift: 0, detent: 0, angle: 0, aligned: false, alignedAt: -1, stairs: 0,
    time: 0, tick: 0, checkpoint: 155, falls: 0, finish: -1,
    lastUse: -2, impactAt: -1, impactX: 0, impactStep: -1, splashAt: -1, splashX: 0,
    returnAt: -10, returnX: 155, puffs: [],
    camera: 0, events: [], motion:freshMotion(155),
    controls:{left:false,right:false,up:false,down:false,space:false,use:false}};
}
function surfaces(s) {
  const spans = [[-150,gate.left,500],[gate.right,lens.left,500],[lens.right,3300,435]];
  if (s.lift > 0) spans.push([gate.left, gate.left+(gate.right-gate.left)*smooth(s.lift),500]);
  if (s.stairs > 0) {
    for (const [i,[a,b,y]] of steps.entries()) {
      const up = smooth(s.stairs*1.6-i*.3);
      if (up > .01) spans.push([a,b,y+132*(1-up)]);
    }
  }
  return spans;
}
function station(s) {
  if (!s.grounded || s.finish >= 0) return '';
  if (Math.abs(s.x-gate.wheel)<64 && !s.gateOn) return 'gate';
  if (Math.abs(s.x-lens.wheel)<64 && !s.aligned) return 'lens';
  return '';
}
function surfaceAt(x) {
  if (x > gate.left && x < gate.right) return 'bridge';
  if (x > lens.left && x < lens.right) return 'slab';
  return 'stone';
}
function emit(s, kind, surface) {
  s.events.push(surface ? {t:s.time, kind, surface} : {t:s.time, kind});
}
function addPuff(s, kind, x=s.x, y=s.y) {
  s.puffs.push({t:s.time, x, y, dir:s.dir, kind});
  if(s.puffs.length>10) s.puffs.shift();
}
function tickLevel(s, input) {
  const dt = 1/tickRate;
  s.time = ++s.tick/tickRate;
  const c=s.controls;
  c.left=input.left ?? input.axis<0;c.right=input.right ?? input.axis>0;
  c.up=Boolean(input.up);c.down=Boolean(input.down);
  c.space=input.space ?? Boolean(input.jump && !input.up);
  c.use=Boolean(input.use || input.useHeld);
  const use = station(s);
  if (input.use && use && s.time-s.lastUse > .36) {
    s.lastUse = s.time;
    startCranking(s,use);
    if (use === 'gate') {
      s.gateOn = true; s.gateAt=s.time; s.checkpoint = gate.wheel; emit(s,'ratchet');
    } else {
      s.detent++; emit(s,'turn');
      if (s.detent === 2) { s.aligned = true; s.alignedAt=s.time; s.checkpoint = lens.wheel; emit(s,'align'); }
    }
  }
  const lastLift = s.lift;
  if (s.gateOn) s.lift = Math.min(1, s.lift + dt/2.65);
  if (lastLift < 1 && s.lift === 1) emit(s,'lock');
  s.angle += (s.detent-s.angle)*.11;
  if (s.aligned) s.stairs = Math.min(1, s.stairs+dt/2.0);
  const axis = s.finish < 0 ? input.axis || 0 : 0;
  if(input.jump || (axis && s.time-s.lastUse>.43)) s.motion.workEnd=-1;
  const cranking=s.time<s.motion.workEnd;
  const target = cranking?crankApproach(s):axis*188;
  s.vx += limit(target-s.vx,-(axis?830:1350)*dt,(axis?830:1350)*dt);
  if(cranking) s.dir=s.motion.side;
  else if(Math.abs(s.vx)>1) s.dir=Math.sign(s.vx);
  if (input.jump && s.grace>0 && s.finish<0) {
    s.vy = -412; s.grace = 0; s.grounded = false; emit(s,'jump');
    addPuff(s,'jump');
  }
  const oldY = s.y,oldX=s.x;
  const wasGrounded = s.grounded;
  s.x = limit(s.x+s.vx*dt,30,3020);
  s.vy = Math.min(820,s.vy+1060*dt);
  const impactSpeed=s.vy;
  s.y += s.vy*dt;
  s.grounded = false;
  for (const [a,b,y] of surfaces(s)) {
    if (s.x+3>=a && s.x-3<=b && oldY<=y+2.3 && s.y>=y && s.vy>=0) {
      s.y=y; s.vy=0; s.grounded=true;
      break;
    }
  }
  s.grace = s.grounded ? 5 : Math.max(0,s.grace-1);
  if (s.grounded && !wasGrounded) {
    emit(s,'land',surfaceAt(s.x));
    addPuff(s,'land');
    const treadIdx=steps.findIndex(([a,b])=>s.x>=a-3 && s.x<=b+3);
    if(treadIdx>=0) {
      const tread=steps[treadIdx];
      s.impactAt=s.time;s.impactX=(tread[0]+tread[1])/2;s.impactStep=treadIdx;
    }
  }
  if(!s.grounded && oldY<=waterLevel && s.y>waterLevel){
    s.splashAt=s.time;s.splashX=s.x;emit(s,'splash');
  }
  if (s.y>826) {
    s.x=s.checkpoint; s.y=500; s.vx=s.vy=0; s.grounded=true; s.falls++; emit(s,'return');
    s.returnAt=s.time; s.returnX=s.x;
    s.motion=freshMotion(s.x);
  } else animateMotion(s,s.x-oldX,impactSpeed);
  while(s.puffs.length && s.time-s.puffs[0].t>.62) s.puffs.shift();
  if (s.x>=summit && s.aligned && s.lift===1 && s.finish<0) {
    s.finish=s.time; emit(s,'home');
  }
  // Subtle cinematic framing bias during major mechanism beats and the tower arrival.
  let lookBias = 37*s.dir;
  if (s.gateOn && s.lift<1 && Math.abs(s.x-gate.wheel)<120) lookBias += 68;
  else if (s.detent>0 && s.stairs<1 && Math.abs(s.x-lens.wheel)<130) lookBias += 98;
  else if (s.finish>=0) lookBias += 38*smooth((s.time-s.finish)/1.1);
  const aim = limit(s.x-442 + lookBias,0,1900);
  s.camera += (aim-s.camera)*(1-Math.exp(-4.0*dt));
}
// A replay supplies the same four buttons as the keyboard. Obstacles and gravity
// decide where the courier actually lands, including during film export.
function replayInput(s) {
  const right={axis:1};
  if (s.time<2.3 || s.finish>=0) return {};
  if (!s.gateOn && s.x>=gate.wheel-30) return Math.abs(s.vx)<1 ? {use:true} : {};
  if (s.gateOn && s.lift<1) return {};
  if (s.x>=lens.wheel-30 && !s.aligned) {
    return Math.abs(s.vx)<1 && s.time-s.lastUse>1.25 ? {use:true} : {};
  }
  if (s.aligned && s.stairs<1) return {};
  if (s.grounded && ((s.x>=1892 && s.x<1922) || (s.x>=2036 && s.x<2067))) {
    return {axis:1,jump:true};
  }
  return right;
}
