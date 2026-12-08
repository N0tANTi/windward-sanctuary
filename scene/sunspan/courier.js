// Two-link chains keep knees and elbows articulated when the sole or hand is fixed.
function hinge(a,b,upper,lower,direction) {
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.max(.01,Math.hypot(dx,dy));
  const reach=limit(length,Math.abs(upper-lower)+.001,upper+lower);
  const along=(reach*reach+upper*upper-lower*lower)/(2*reach);
  const bend=direction*Math.sqrt(Math.max(0,upper*upper-along*along));
  return [a[0]+(dx*along+dy*bend)/length,a[1]+(dy*along-dx*bend)/length];
}
function bodyPoint(p,x,y){
  const cs=Math.cos(p.lean),sn=Math.sin(p.lean);
  return [p.hipX+x*cs-(y+33)*sn,p.hipY+x*sn+(y+33)*cs];
}
function courierPose(s) {
  const m=s.motion, speed=m.speed, a=m.phase*TAU;
  const sinceLand=s.time-m.landAt;
  const compression=m.impact*smooth(sinceLand/.069)*(1-smooth((sinceLand-.069)/.18));
  const breath=Math.sin(s.time*2.65), gait=m.airborne?0:speed;
  // The pelvis yields just after impact, the head rides over the weight change.
  const crank=wheelRotation(s,m.work==='gate'?gate:lens);
  const grip=m.grip, sin=Math.sin(crank), cos=Math.cos(crank);
  const look=s.finish<0?0:smooth((s.time-s.finish-.15)/.52);
  const standing=(1-speed)*(1-grip)*(m.airborne?1-smooth(m.airAge/.14):1);
  const hipX=.8*Math.sin(a)*gait+grip*(2+2*cos)-standing*1.7;
  const hipY=-34.6-6.8*standing+breath*(1-speed)*.48+3.15*Math.cos(2*a-1.48)*gait+
    7.6*compression+grip*(2.8+3.7*sin);
  const lean=m.lean+(m.airborne?.07:0)+.036*Math.cos(2*a)*gait+
    .12*compression+grip*(.23+.10*cos)-look*.045;
  return {hipX,hipY,lean,compression,breath,look,grip,a,crank};
}
function bootGeometry(s,i){
  const f=s.motion.feet[i],x=(f.x-s.x)*s.dir,roll=f.roll;
  const cs=Math.cos(roll),sn=Math.sin(roll);
  // The rear edge bears weight on a heel strike; the toe takes over at push-off.
  const y=f.y-Math.max(-8*sn,2*sn);
  return {x,y,roll,ankle:[x-4*cs+5*sn,y-4*sn-5*cs]};
}
// Cut cloth in coordinates along a bone. The shaded side stays on the cloth
// as the joint bends and the cuffs remain perpendicular to the limb.
function sleevePanel(a,b,start,full,hem,cloth,shade,edge) {
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.max(.01,Math.hypot(dx,dy));
  const pt=(u,w)=>[a[0]+dx*u-dy*w/length,a[1]+dy*u+dx*w/length];
  g.beginPath();g.moveTo(...pt(-.06,-start));g.quadraticCurveTo(...pt(.32,-full*1.2),...pt(.73,-full));
  g.lineTo(...pt(1,-hem));g.quadraticCurveTo(...pt(1.08,0),...pt(.96,hem));
  g.lineTo(...pt(.72,full*.87));g.quadraticCurveTo(...pt(.28,full),...pt(-.06,start));
  g.closePath();paint(cloth,edge,.9);
  path([pt(.08,start*.7),pt(.34,full*.77),pt(.70,full*.79),pt(.94,hem),pt(.98,0),pt(.68,full*.23)],shade);
  line([pt(.67,-full*.78),pt(.83,-hem*.6),pt(.91,-hem*.2)],edge,.55);
}
function drawLeg(s,p,i) {
  const far=i===1, foot=bootGeometry(s,i);
  const hip=[p.hipX+(far?-2.8:1.4),p.hipY+.7],ankle=foot.ankle;
  const knee=hinge(hip,ankle,19,18.7,1);
  const trouser=far?'#bdaca2':'#f1dbb8',boot=far?'#34414f':'#344e58';
  line([hip,knee,ankle],ink,far?7.5:8.2);
  line([hip,knee,ankle],trouser,far?5.8:6.3);
  const cuff=[mixValue(hip[0],knee[0],.81),mixValue(hip[1],knee[1],.81)];
  sleevePanel(hip,cuff,3.7,far?5.4:6.1,3.8,far?'#58505a':'#806658',far?'#45434f':'#614d4c','#574b50');
  line([[mixValue(ankle[0],knee[0],.47),mixValue(ankle[1],knee[1],.47)],ankle],boot,6.4);
  const gaiter=[mixValue(ankle[0],knee[0],.57),mixValue(ankle[1],knee[1],.57)];
  sleevePanel(gaiter,ankle,3.2,3.6,2.8,boot,far?'#313a47':'#2d4450','#49505a');
  if(!far)line([[knee[0]-2,knee[1]+.3],[knee[0]+1,knee[1]+1.5]],'#b59b8e',.86);
  g.save();g.translate(foot.x,foot.y);g.rotate(foot.roll);
  path([[-8,-1],[-8,-5],[-5,-7],[-2,-5],[-1,-3],[3,-2],[4,-1],[2,0],[-8,0]],boot,ink,.85);
  line([[-7,-.7],[1,-.7]],far?'#6a7074':'#aa9989',1);g.restore();
}
function armPose(s,p,far) {
  const m=s.motion,side=far?-1:1;
  const shoulder=bodyPoint(p,far?2:-1,-52);
  const swing=side*Math.sin(p.a-.82);
  let hand=[shoulder[0]+3+15*swing*m.speed-side*2.7*(1-m.speed),
    shoulder[1]+23-11*m.speed-9*Math.max(0,swing)*m.speed];
  if(m.airborne){
    const lift=smooth((s.vy+385)/385),down=smooth(s.vy/280);
    const leading=(m.lead===0)!==far, forward=leading?-1:1;
    const k=smooth(m.airAge/.13);
    hand=[mixValue(hand[0],shoulder[0]+forward*(16-8*down)+3*down,k),
      mixValue(hand[1],shoulder[1]+(leading?14:-2)-9*lift+8*down,k)];
  }
  if(p.grip>.0001) {
    const mech=m.work==='gate'?gate:lens, scale=mech===gate?1.01:1;
    const angle=p.crank+(far?Math.PI:0),rad=(far?12:12.8)*scale;
    const x=(mech.wheel+rad*Math.cos(angle)-s.x)*s.dir;
    const y=498-38*scale+rad*Math.sin(angle)-s.y;
    hand=[mixValue(hand[0],x,p.grip),mixValue(hand[1],y,p.grip)];
  }
  if(!far && p.look){
    const salute=p.look*(1-smooth((s.time-s.finish-2.0)/.8));
    const brow=bodyPoint(p,10,-65);
    hand=[mixValue(hand[0],brow[0],salute),mixValue(hand[1],brow[1],salute)];
  }
  return {shoulder,hand,elbow:hinge(shoulder,hand,13.5,14,-1)};
}
function drawArm(s,p,far,l) {
  const {shoulder,elbow,hand}=armPose(s,p,far);
  line([shoulder,elbow,hand],ink,far?6.3:7.1);
  line([shoulder,elbow,hand],far?'#b97043':'#ee914c',far?4.8:5.5);
  sleevePanel(shoulder,elbow,3.2,far?3.4:4.1,2.9,far?'#bf6e42':'#ee8b40',
    far?'#975f47':'#cd6b39','#805847');
  line([[mixValue(elbow[0],hand[0],.74),mixValue(elbow[1],hand[1],.74)],hand],
    far?'#645550':'#5f5050',5.7);
  if(!far){
    const cuff=[mixValue(elbow[0],hand[0],.8),mixValue(elbow[1],hand[1],.8)];
    sleevePanel(elbow,cuff,2.6,3.3,2.5,'#cc7547','#9a6046','#76564b');
    const cap=bodyPoint(p,-1,-51.5);
    g.beginPath();g.moveTo(cap[0]-4.8,cap[1]+1.6);
    g.quadraticCurveTo(cap[0]-4,cap[1]-6,cap[0]+1,cap[1]-5.4);
    g.quadraticCurveTo(cap[0]+5.5,cap[1]-4.6,cap[0]+5,cap[1]+.8);
    g.quadraticCurveTo(cap[0]+.5,cap[1]+3.6,cap[0]-4.8,cap[1]+1.6);
    paint(skyColor(0xe99e62,0xf9b564,0xffbe72,l),'#8e604c',.85);
    line([[cap[0]-2.7,cap[1]],[cap[0]+.4,cap[1]+.8],[cap[0]+2.4,cap[1]]],'#ffe1a5',1);
  }
}
function scarf(s,p){
  const m=s.motion,left=[],right=[];
  for(let i=0;i<=10;i++){
    const u=i/10,flutter=Math.sin(s.time*6.8-6*u)*2.4+Math.sin(s.time*4.3-3.2*u)*1.7;
    const x=-6-(22+17*m.cloth)*u;
    const breeze=windAt(s.x,s.time);
    const y=-55+(16-13*m.cloth-13*m.fallWind-5*breeze)*u*u+(flutter+p.compression*4)*u;
    left.push([x,y]);right.push([x-1.8*u,y+(1-u)*3.4+.8]);
  }
  path(left.concat(right.reverse()),'#bd4939',ink,.85);
  line(left.slice(2,8),'#f1a36d',.75);
}
// The high collar is pinned at the throat. The free corner trails farther
// during a run, lifts on the descent and settles in a different phase to the scarf.
function stormCape(s,p,l) {
  const m=s.motion,wind=windAt(s.x,s.time);
  const swing=Math.sin(s.time*4.8-.4)*1.2+Math.sin(p.a-.8)*m.speed*2.3;
  const x=-19-9*m.cloth-4*wind, y=-31-9*m.cloth-10*m.fallWind+swing;
  g.beginPath();g.moveTo(5,-55);g.quadraticCurveTo(-6,-63,-14,-53);
  g.bezierCurveTo(-19,-47,x+6,y-3,x,y);g.quadraticCurveTo(x+5,y+3,x+9,y+2);
  g.lineTo(-11,-37);g.quadraticCurveTo(-2,-44,5,-49);g.closePath();paint('#925146',ink,1.05);
  g.beginPath();g.moveTo(5,-55);g.quadraticCurveTo(-3,-62,-12,-55);
  g.quadraticCurveTo(-17,-47,x,y);g.quadraticCurveTo(x+5,y-1,x+10,y-5);
  g.quadraticCurveTo(-10,-39,-5,-46);g.quadraticCurveTo(1,-49,5,-50);g.closePath();
  paint(skyColor(0xd78c53,0xe8a04b,0xf2a158,l),'#845845',.95);
  g.save();g.globalAlpha=.22+.63*l.sun;
  g.beginPath();g.moveTo(-13,-52);g.quadraticCurveTo(-8,-59,-2,-56.8);
  paint(null,'#ffe4a6',1.6);g.restore();
  g.beginPath();g.moveTo(-4,-54);g.quadraticCurveTo(-11,-52,x+5,y-4);
  g.quadraticCurveTo(-13,-47,-12,-53);g.closePath();paint('#b77446');
  g.beginPath();g.moveTo(x+3,y-2.7);g.quadraticCurveTo(x+11,y-6,-11,-44);
  paint(null,'#ffe0a2',1.45);
}
function courier(s,p,l) {
  const m=s.motion;
  g.save();g.translate(s.x,s.y);g.scale(s.dir,1);
  drawLeg(s,p,1);drawArm(s,p,true,l);drawLeg(s,p,0);
  g.save();g.translate(p.hipX,p.hipY);g.rotate(p.lean);g.translate(0,33);
  scarf(s,p);
  const hem=-13-m.speed*5-2*Math.sin(p.a);
  path([[-8,-41],[2,-37],[1,-29],[-5,-27],[hem,-29],[-12,-34]],'#ce6639','#765048',.95);
  path([[-8,-38],[-6,-30],[hem,-29],[-10,-32]],'#a95a3b');
  g.beginPath();g.moveTo(-6,-55);g.quadraticCurveTo(1,-59,6,-54);
  g.quadraticCurveTo(10,-51,9,-47);g.quadraticCurveTo(8,-40,12,-35);
  g.quadraticCurveTo(9,-29,3,-29);g.lineTo(0,-32);g.lineTo(-7,-30);
  g.quadraticCurveTo(-12,-37,-9,-44);g.closePath();
  paint(skyColor(0xd77546,0xef8844,0xf78d49,l),ink,1.35);
  path([[-8,-51],[-6,-43],[-8,-36],[1,-34],[-7,-33],[-10,-38]],'#be5b42');
  path([[-7,-35],[8,-37],[8,-33],[-5,-31]],'#625456',ink,.7);
  path([[-10,-54],[-5,-60],[4,-59],[7,-55],[2,-52],[-6,-51]],'#f5a34e',ink,.9);
  line([[0,-52],[5,-38]],'#f6be78',1);
  // The blanket swings below its upper strap after the body takes weight.
  g.save();g.translate(-9,-51);
  g.rotate(.08*Math.sin(p.a*2-.9)*m.speed+.10*m.fallWind+.12*p.compression);
  g.translate(9,51);
  path([[-9,-52],[-13,-52],[-15,-48],[-14,-38],[-10,-35],[-6,-38],[-7,-49]],'#778a83',ink,1);
  ellipse(-12,-49,3.1,4,'#bac2a2',ink,.65);
  line([[-13,-41],[-8,-42]],'#d5b58a',1.4);
  g.restore();
  const bagSwing=.12*Math.sin(p.a-.9)*m.speed+.15*m.fallWind-.11*p.compression;
  g.save();g.translate(-4,-52);g.rotate(bagSwing);
  path([[-1,-1],[1,-2],[12,16],[10,18]],'#56585a');
  g.beginPath();g.moveTo(4,15);g.lineTo(14,13);g.lineTo(15.5,21);
  g.quadraticCurveTo(12,24,6,23);g.closePath();paint('#886446',ink,.95);
  path([[4,15],[14,13],[15,16],[10,19],[5,18]],'#d4a16a','#765c50',.75);
  rect(9.5,17,.95,2.4,'#f8d79c');g.restore();
  stormCape(s,p,l);

  g.save();g.translate(2,-63);
  g.rotate(-p.lean*.58+.045*Math.sin(p.a)*m.speed-.31*p.look+.12*p.grip*Math.sin(p.crank));
  g.beginPath();g.moveTo(-9.4,2.8);g.bezierCurveTo(-12.5,-5.8,-7.8,-12.9,.5,-12.2);
  g.bezierCurveTo(7.5,-12.8,9.2,-7.5,10.8,-4.8);g.lineTo(13.4,-4);
  g.lineTo(10.1,2.2);g.lineTo(5,7.7);g.lineTo(.5,8.4);g.lineTo(-7,6.7);
  g.closePath();paint('#fff0ce','#5f5260',1.15);
  path([[-9,-2],[-7,-7],[-6,-2],[-4,2],[2,6],[0,8],[-6,6]],'#cfbda7');
  path([[-6,-6],[-2,-10],[4,-9],[6,-7],[1,-7],[-5,-2]],'#fff9df');
  g.beginPath();g.moveTo(-3,-3.4);g.quadraticCurveTo(4,-5.8,12.6,-4.4);
  g.quadraticCurveTo(11.4,.6,7,3.8);g.quadraticCurveTo(1,6.4,-2.5,2.6);
  g.closePath();paint('#293f50','#4c4c58',.85);
  path([[-2.6,-3],[3,-4.2],[11.4,-4],[8.4,-1.6],[3,-1.7],[-2.5,.7]],
    skyColor(0x8699b3,0x93bec4,0xe2b591,l));
  line([[-4,-4],[-.5,-5.6],[6,-6.3],[13.8,-5.1]],'#67575a',1.4);
  line([[s.dir>0?-5:3,-7.1],[s.dir>0?-2:6,-8.3]],'#fff6d1',.8+l.sun*.6);
  path([[1,5],[7,4],[5,8],[1,9],[-4,5]],'#e5c5a3',ink,.7);
  ellipse(-5,1,3.4,4,'#d3b899',ink,.8);ellipse(-5,1,1.6,2,'#887b78');
  line([[-7,5],[-3,7]],'#b29488',.8);

  g.restore();g.restore();
  drawArm(s,p,false,l);
  g.restore();
}
function airship(x,y,k,t) {
  local(x,y+Math.sin(t*.45)*2.1,k,()=>{
    const ed='#877783';
    g.beginPath();g.moveTo(-58,-4);g.bezierCurveTo(-44,-10,-31,-25,-3,-25);
    g.bezierCurveTo(20,-25,38,-12,57,-8);g.bezierCurveTo(32,-5,19,2,-7,2);
    g.bezierCurveTo(-29,2,-43,-4,-58,-4);paint('#f6d6ab',ed,.95);
    for(let i=-3;i<4;i++){
      const h=1-Math.abs(i/4)*.65,x=i*12;
      g.beginPath();g.moveTo(x,-6-18*h);g.quadraticCurveTo(x-4,-12,x-1,-1-3*Math.abs(i));
      paint(null,ed,.72);
    }
    line([[-55,-5],[-13,-8],[21,-10],[54,-8]],ed,.7);
    path([[-53,-4],[-65,-14],[-64,-4],[-70,0],[-55,-2]],'#dba999',ed,.8);
    for(const a of [-32,27]) line([[a,-3],[a*.46,13]],ed,.75);
    path([[-24,12],[19,11],[30,7],[20,17],[-5,20],[-18,17]],'#ab7975',ed,.8);
    rect(-5,10,11,2,'#f4d5af');
    line([[13,17],[11,27],[5,30]],ed,.6);
  });
}
const frontPlants=[];
function foreground() {
  const r=seed(724);
  for(const [x,y,k] of [[-34,713,2.75],[420,748,1.2],[1480,759,2.0],[2760,740,2.4],[3560,731,1.8]]) {
    local(x,y,k,()=>{
      path([[-95,30],[-84,-14],[-52,-21],[-33,-38],[-3,-40],[29,-19],[63,-16],[82,10],[125,26]],'#b06d69','#8c626b');
      path([[-3,-40],[29,-19],[63,-16],[82,10],[125,26],[35,28],[12,-14]],'#8d585f');
      rock(-29,-18,1.2,r,['#d48f7b','#a66869','#e9b196']);rock(6,-26,.8,r,['#d48f7b','#a66869','#e9b196']);
      frontPlants.push({x:x+33*k,y:y-13*k,k:.86*k,seed:820+x},
        {x:x-47*k,y:y-20*k,k:1.02*k,seed:770+x});
    });
  }
}
