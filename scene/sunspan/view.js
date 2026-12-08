const screenCanvas=document.querySelector('canvas');
const screenContext=screenCanvas.getContext('2d',{alpha:false,willReadFrequently:location.hash==='#capture'});
const skyLayer=makePlate(1610,720,sky);
const clouds=makePlate(1800,265,cloudBank);
const wisps=makePlate(1800,231,highWisps);
const farLayer=makePlate(1900,720,distant);
const middleLayer=makePlate(2510,720,()=>{middle();farInlet();});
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
function shadow(s){
  const floor=surfaces(s).filter(([a,b,y])=>s.x>=a && s.x<=b && y>=s.y-2)
    .sort((a,b)=>a[2]-b[2])[0];
  if(!floor)return;
  const k=limit(1-(floor[2]-s.y)/215,.18,1),x=s.x,y=floor[2];
  g.save();g.globalAlpha=.22*k;
  path([[x-5,y],[x+7,y],[x+30*k+6,y-6],[x+35*k,y-10],[x+28*k,y-11],[x+19*k,y-7]],'#6a5d73');
  g.restore();
}
function swifts(x,y,k,t) {
  for(let i=0;i<7;i++){
    const dx=(i*37)%109,dy=Math.sin(i*9.6+t*.47)*7-i*1.4;
    const flap=Math.sin(t*3.3+i*.7)*2.5;
    const a=x+dx*k,b=y+dy*k;
    line([[a-4*k,b-flap*k],[a-2*k,b-.6*k],[a,b+.7*k],[a+1*k,b-.3*k],[a+4*k,b+(-1-flap)*k]],'#82788c',.88);
  }
}
function field(s) {
  const cam=s.camera;
  showPlate(skyLayer,-cam*.078);
  driftingPlate(clouds,cam*.105+s.time*2.8);
  driftingPlate(wisps,cam*.065+s.time*1.1);
  showPlate(farLayer,-cam*.235);
  airship(474-cam*.30+s.time*1.85,195,.49,s.time);
  showPlate(middleLayer,-cam*.45);
  inletRipples(cam,s.time);
  swifts(797-cam*.51-s.time*2,237,.80,s.time);
  swifts(1490-cam*.55-s.time*2.6,191,.68,s.time+1.2);
  showPlate(stoneLayer,-cam);
  cloudShade(stoneLayer,cam,s.time);
  grassInWind(bankGrasses,cam,s.time);
  g.save();g.translate(-cam,0);
  // The arrival standard and the bridge pennant lean in the prevailing wind.
  for(const [x,y,h,k] of [[343,364,51,.81],[1157,336,63,.84],[2476,237,77,1.03],[2689,280,59,.88]]){
    line([[x-4*k,y-10*k],[x-4*k,(x>2200?421:482)]],ink,1.15);
    ellipse(x-4*k,y-12*k,1.9,2.6,gold,ink);banner(x,y,h,s.time,k);
  }
  shoreBirds(s);
  if(cam<gate.right+90){
    canopy(s);
    wheel(gate.wheel,498,1.01,wheelRotation(s,gate));
  }
  if(cam+1280>lens.wheel-530){
    optical(s);wheel(lens.wheel,498,1,wheelRotation(s,lens));
  }
  lantern(summit+45,435,s);
  shadow(s);courier(s);
  // Fine windborne seeds travel across the plate at different depths.
  for(let i=0;i<32;i++){
    const x=(i*131.71+s.time*(9+i%6))%3330;
    if(x<cam-4 || x>cam+1284) continue;
    const y=461+Math.sin(i*2.61+s.time*.7)*18+(i%7)*2;
    line([[x,y],[x+1.5,y-.6]],'#fff3d8',1.22);
  }
  g.restore();
  estuary(s);
  showPlate(frontLayer,-cam*1.18);
  grassInWind(frontGrasses,cam*1.18,s.time);
}
function filmTitles(s) {
  const a=smooth(s.time/.45)*(1-smooth((s.time-1.65)/.72));
  if(a>.001){
    g.save();g.globalAlpha=a;g.textAlign='left';
    g.fillStyle='#38455e';g.font='42px SimSun, "Songti SC", serif';g.fillText('巡 日 桥',78,94);
    g.font='13px Georgia, serif';g.fillText('S   U   N   S   P   A   N',80,121);
    g.restore();
  }
}
function render(s,film=false){
  g=screenContext;
  g.setTransform(screenCanvas.width/1280,0,0,screenCanvas.height/720,0,0);
  g.lineJoin='round';g.lineCap='round';
  field(s);rect(0,0,1280,720,grain);
  if(film) filmTitles(s);
}
