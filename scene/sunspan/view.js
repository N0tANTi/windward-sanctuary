const screenCanvas=document.querySelector('canvas');
const screenContext=screenCanvas.getContext('2d',{alpha:false,willReadFrequently:location.hash==='#capture'||location.hash==='#showcase'});
const moonLayer=makePlate(154,154,moon);
const clouds=makePlate(1800,265,cloudBank);
const amberClouds=makePlate(1800,265,()=>cloudBank(true));
const wisps=makePlate(1800,231,highWisps);
const farLayer=makePlate(1900,720,distant);
const middleLayer=makePlate(2510,720,()=>{
  middle();farInlet();
  g.save();g.globalCompositeOperation='source-atop';
  const air=g.createLinearGradient(0,215,0,540);
  air.addColorStop(0,'#c2c6e127');air.addColorStop(.65,'#ebd0c340');air.addColorStop(1,'#d1dacf16');
  rect(0,200,2510,380,air);g.restore();
});
const stoneLayer=makePlate(3310,720,landscape);
const frontLayer=makePlate(3690,720,foreground);
const bankGrasses=grassSprites(bankPlants), frontGrasses=grassSprites(frontPlants);
function paper(){
  const c=document.createElement('canvas');c.width=188;c.height=188;
  const ctx=c.getContext('2d'),data=ctx.createImageData(c.width,c.height),r=seed(17);
  for(let i=0;i<data.data.length;i+=4){
    const v=r()>.48?255:37;
    data.data[i]=v;data.data[i+1]=v;data.data[i+2]=v;data.data[i+3]=Math.floor(r()*8);
  }
  ctx.putImageData(data,0,0);return screenContext.createPattern(c,'repeat');
}
const grain=paper();
function shadow(s,p,l){
  const [shear,dy]=sunlightProjection(l),feet=[bootGeometry(s,0),bootGeometry(s,1)];
  // Project onto each tread separately so the gap stays empty on takeoff.
  for(const [a,b,y] of surfaces(s)){
    const height=y-s.y;
    if(height < -2 || height>170 || s.x+shear*(height+82)+32<a || s.x-36>b)continue;
    g.save();g.beginPath();g.rect(a,y-20,b-a,25);g.clip();
    for(const f of feet){
      const sole=s.y+f.y;
      if(Math.abs(sole-y)<2.7)
        ellipse(s.x+f.x*s.dir-2*s.dir,y-.6,6.8,1.3,'#4d435653');
    }
    g.globalAlpha=(.17+.20*l.sun)*(1-.0032*height);
    const project=([x,h])=>[s.x+x*s.dir+shear*(height-h),y+dy*(height-h)*.24-.7];
    const hip=project([p.hipX,p.hipY]),neck=project(bodyPoint(p,0,-55));
    // Stroke a single path so overlapping limbs do not darken at the joints.
    g.beginPath();
    for(const f of feet){
      const knee=hinge([p.hipX,p.hipY],f.ankle,19,18.7,1);
      g.moveTo(...project([f.x,f.y]));g.lineTo(...project(knee));g.lineTo(...hip);
    }
    g.lineTo(...neck);g.lineTo(...project(bodyPoint(p,2,-66)));
    g.strokeStyle='#5f5269';g.lineWidth=4.2;g.stroke();
    g.restore();
  }
}
function swifts(x,y,k,t) {
  for(let i=0;i<7;i++){
    const dx=(i*37)%109,dy=Math.sin(i*9.6+t*.47)*7-i*1.4;
    const flap=Math.sin(t*3.3+i*.7)*2.5;
    const a=x+dx*k,b=y+dy*k;
    line([[a-4*k,b-flap*k],[a-2*k,b-.6*k],[a,b+.7*k],[a+1*k,b-.3*k],[a+4*k,b+(-1-flap)*k]],'#82788c',.88);
  }
}
function drawPuffs(s) {
  for(const p of s.puffs){
    const age=s.time-p.t, maxAge=p.kind==='step'?.34:.52;
    if(age<0 || age>maxAge) continue;
    const u=age/maxAge, count=p.kind==='land'?5:p.kind==='jump'?4:2;
    for(let i=0;i<count;i++){
      const spread=p.kind==='land'?(i-(count-1)/2)*13:(p.kind==='jump'?(i-1.5)*9:-p.dir*(4+i*7));
      const px=p.x+spread*(.35+.85*u)-p.dir*u*(p.kind==='step'?10:4);
      const py=p.y-2-(p.kind==='land'?10:7)*Math.sin(Math.PI*Math.min(1,u*1.15))-(i%2)*3*u;
      const r=(p.kind==='land'?5.2:p.kind==='jump'?4.2:3.0)*(.45+.75*u)*(1-u*.35);
      g.save();g.globalAlpha=(1-u)**1.4*(p.kind==='step'?.32:.52);
      ellipse(px,py,r*1.35,r*.78,'#f7e2c2');
      g.restore();
    }
  }
}
function drawRespawn(s) {
  const age=s.time-s.returnAt;
  if(age<0 || age>.58) return;
  const u=age/.58, fade=(1-u)**1.4, x=s.returnX, y=500;
  g.save();
  const glow=g.createRadialGradient(x,y-36,4,x,y-36,56+u*28);
  glow.addColorStop(0,'#fff8d6d8');glow.addColorStop(.45,'#ffe6a566');glow.addColorStop(1,'#ffe6a500');
  g.globalAlpha=fade*.85;ellipse(x,y-36,84,84,glow);
  g.globalAlpha=fade*.72;
  ellipse(x,y-36,14+u*36,28+u*32,null,'#fff2c2',1.6*(1-u*.5));
  for(let i=0;i<10;i++){
    const ang=i*TAU/10+u*1.4;
    const dist=(1-u*.65)*(16+(i%3)*9);
    const mx=x+Math.cos(ang)*dist, my=y-36+Math.sin(ang)*dist*1.4-u*22;
    g.globalAlpha=fade*.9;
    ellipse(mx,my,1.7,1.7,'#fff9d6');
  }
  g.restore();
}
function field(s) {
  const cam=s.camera,l=daylight(s),p=courierPose(s);
  drawSky(s,l,moonLayer);
  const drift=cam*.105+s.time*2.8;
  if(l.late<1) driftingPlate(clouds,drift);
  if(l.late>0){
    g.save();g.globalAlpha=l.late;driftingPlate(amberClouds,drift);g.restore();
  }
  driftingPlate(wisps,cam*.065+s.time*1.1);
  showPlate(farLayer,-cam*.235);
  ridgeHaze(l);
  airship(474-cam*.30+s.time*1.85,195,.49,s.time);
  showPlate(middleLayer,-cam*.45);
  inletRipples(cam,s.time);
  swifts(797-cam*.51-s.time*2,237,.80,s.time);
  swifts(1490-cam*.55-s.time*2.6,191,.68,s.time+1.2);
  sunColumns(l);
  showPlate(stoneLayer,-cam);
  cloudShade(stoneLayer,cam,s.time,l);
  grassInWind(bankGrasses,cam,s.time);
  g.save();g.translate(-cam,0);
  // The arrival standard and the bridge pennant lean in the prevailing wind.
  for(const [x,y,h,k] of [[343,364,51,.81],[1157,336,63,.84],[2476,237,77,1.03],[2689,280,59,.88]]){
    line([[x-4*k,y-10*k],[x-4*k,(x>2200?421:482)]],ink,1.15);
    ellipse(x-4*k,y-12*k,1.9,2.6,gold,ink);banner(x,y,h,s.time,k);
  }
  shoreBirds(s);
  const nearGate=!s.gateOn?smooth(1-Math.abs(s.x-gate.wheel)/145):0;
  const nearLens=!s.aligned?smooth(1-Math.abs(s.x-lens.wheel)/145):0;
  if(cam<gate.right+90){
    canopy(s,l);
    wheel(gate.wheel,498,1.01,wheelRotation(s,gate),nearGate,s.time);
  }
  if(cam+1280>lens.wheel-530){
    optical(s);wheel(lens.wheel,498,1,wheelRotation(s,lens),nearLens,s.time);
  }
  lantern(summit+45,435,s);
  castSunShadows(s,l,'floor');
  shadow(s,p,l);drawPuffs(s);litCourier(s,p,l);drawRespawn(s);
  nearParapet(cam);
  // Fine windborne seeds travel across the plate at different depths.
  for(let i=0;i<32;i++){
    const x=(i*131.71+s.time*(9+i%6))%3330;
    if(x<cam-4 || x>cam+1284) continue;
    const y=461+Math.sin(i*2.61+s.time*.7)*18+(i%7)*2;
    line([[x,y],[x+1.5,y-.6]],'#fff3d8',1.22);
  }
  g.restore();
  estuary(s,l);
  showPlate(frontLayer,-cam*1.18);
  grassInWind(frontGrasses,cam*1.18,s.time);
  if(s.finish>=0){
    const warm=smooth((s.time-s.finish)/1.35);
    const bx=summit+45-cam, by=337;
    const wash=g.createRadialGradient(bx,by,20,bx,by,780);
    wash.addColorStop(0,'#fff3c442');wash.addColorStop(.5,'#ffdfa21c');wash.addColorStop(1,'#ffdfa200');
    g.save();g.globalAlpha=warm;rect(0,0,1280,720,wash);g.restore();
  }
}
function filmTitles(s) {
  g.save();g.textAlign='left';g.textBaseline='alphabetic';
  g.shadowColor='#222840ab';g.shadowBlur=2;g.shadowOffsetY=.8;
  g.fillStyle='#fff3d9';g.globalAlpha=.88;
  g.font='600 15px "Microsoft YaHei", sans-serif';g.fillText('阿提（ANTi）',35,39);
  const opacity=(.65+.35*smooth(s.time/.35))*(1-smooth((s.time-2)/.8));
  if(opacity>.001){
    g.globalAlpha=opacity;
    g.font='bold 44px SimSun, "Songti SC", serif';g.fillText('巡 日 桥',32,92);
    g.shadowColor='#2b2f4ab8';g.shadowBlur=3;g.shadowOffsetY=1;g.fillStyle='#f8e8c8';
    g.font='bold 13px Georgia, serif';g.fillText('S  U  N  S  P  A  N',36,114);
  }
  g.restore();
}
function render(s,showKeys=false){
  g=screenContext;
  g.setTransform(screenCanvas.width/1280,0,0,screenCanvas.height/720,0,0);
  g.lineJoin='round';g.lineCap='round';
  field(s);rect(0,0,1280,720,grain);
  filmTitles(s);
  if(showKeys)drawKeyboard(s.controls);
}
