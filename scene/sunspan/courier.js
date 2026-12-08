function courier(s) {
  const speed=Math.min(1,Math.abs(s.vx)/155),run=s.stride,air=!s.grounded;
  const working=s.time-s.lastUse<.75, idle=Math.sin(s.time*2.7);
  const bob=air?0:Math.cos(run*2)*1.35*speed+s.landing*3+idle*.40*(1-speed);
  const phase=air?-.85:run;
  g.save();g.translate(s.x,s.y);g.scale(s.dir,1);
  function leg(p,far) {
    const hip=[far?-2:2,-33+bob],swing=Math.sin(p);
    const fx=air?(far?-13:13):swing*14*speed+(far?-5:4)*(1-speed);
    const fy=air?(far?-12:-9):-Math.max(0,Math.cos(p))*9*speed;
    const dx=fx-hip[0],dy=fy-hip[1]-3,d=Math.hypot(dx,dy);
    const bend=Math.sqrt(Math.max(0,18.1**2-(d/2)**2));
    const kx=(hip[0]+fx)/2+bend*dy/d,ky=(hip[1]+fy-3)/2-bend*dx/d;
    line([hip,[kx,ky],[fx,fy-4]],ink,far?7.7:8.3);
    line([hip,[kx,ky],[fx,fy-4]],far?'#aaa1a0':'#f0d7b4',far?5.8:6.4);
    line([[fx*.7+kx*.3,fy*.7+ky*.3-2],[fx,fy-2]],far?'#424b59':'#405866',6.5);
    path([[fx-3.5,fy-5],[fx+2,fy-5],[fx+4,fy-2.2],[fx+8.2,fy-1.8],[fx+8.2,fy],[fx-3.5,fy]],'#394557',ink);
    if(!far) line([[kx-2,ky],[kx+2.2,ky-.6]],'#ae8d84',1);
  }
  leg(phase+Math.PI,true);
  leg(phase,false);
  g.translate(0,bob);
  const lean=air?.11:speed*.075;
  g.rotate(lean);
  const flap=3*Math.sin(s.time*8.2)+speed*3.5;
  path([[-4,-54],[-13,-54],[-21-speed*4,-49+flap*.4],[-29-speed*5,-52+flap],
    [-37-speed*4,-48+flap],[-29,-48+flap*.6],[-31,-44+flap],[-21,-45+flap*.4],[-11,-48],[-4,-51]],'#be4939',ink,.9);
  path([[-8,-53],[-15,-51],[-22,-48+flap*.4],[-30,-50+flap]],null,'#f7ac6c',.8,false);
  path([[-4,-57],[4,-56],[8,-52],[10,-39],[6,-32],[-7,-32],[-10,-38],[-9,-48]],'#eb813f',ink,1.4);
  path([[-8,-51],[-6,-43],[-8,-36],[1,-34],[-7,-33],[-10,-38]],'#be5b42');
  path([[-7,-35],[8,-37],[8,-33],[-5,-31]],'#625456',ink,.7);
  path([[-10,-54],[-5,-60],[4,-59],[7,-55],[2,-52],[-6,-51]],'#f5a34e',ink,.9);
  line([[0,-52],[5,-38]],'#f6be78',1);
  // Rolled blanket and field pouch follow the torso.
  path([[-9,-52],[-13,-52],[-15,-48],[-14,-38],[-10,-35],[-6,-38],[-7,-49]],'#778a83',ink,1);
  ellipse(-12,-49,3.1,4,'#bac2a2',ink,.65);
  line([[-13,-41],[-8,-42]],'#d5b58a',1.4);
  path([[-7,-52],[-4,-54],[5,-37],[2,-36]],'#5b5c5d');
  path([[-1,-39],[6,-41],[8,-35],[1,-33]],'#ba855d',ink,.85);
  let elbow=[3-Math.sin(phase)*6*speed,-44-Math.sin(phase)*1.5*speed];
  let hand=[5-Math.sin(phase)*13*speed,-36-Math.max(0,-Math.sin(phase))*9*speed];
  if(working){elbow=[10,-46]; hand=[17,-46+Math.sin((s.time-s.lastUse)*11)*4];}
  if(air){elbow=[-2,-48];hand=[10,-51];}
  line([[-1,-52],elbow,hand],ink,7);line([[-1,-52],elbow,hand],'#ee914c',5.4);
  line([[hand[0]*.8+elbow[0]*.2,hand[1]*.8+elbow[1]*.2],hand],'#655554',5.5);
  line([[-3,-50],[.7,-50]],'#ffe1a5',2.2);
  // The pilot's helmet has a separate visor, brow, ear cup and neck guard.
  g.translate(2,-63);
  path([[-8,3],[-9,-2],[-7,-8],[-3,-11],[3,-11],[8,-7],[10,-3],[10,2],
    [6,7],[2,8],[-5,7]],'#fff0ce',ink,1.25);
  path([[-6,-6],[-2,-10],[4,-9],[6,-7],[1,-7],[-5,-2]],'#fff9df');
  path([[0,-3],[9,-4],[11,-2],[9,2],[5,5],[1,4],[-1,1]],'#374753',ink,.8);
  line([[3,-2],[8,-2]],'#c5dbcf',1.1);
  path([[1,5],[7,4],[5,8],[1,9],[-4,5]],'#e5c5a3',ink,.7);
  ellipse(-5,1,3.4,4,'#d3b899',ink,.8);ellipse(-5,1,1.6,2,'#887b78');
  line([[-7,5],[-3,7]],'#b29488',.8);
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
function foreground() {
  const r=seed(724);
  for(const [x,y,k] of [[-34,713,2.75],[420,748,1.2],[1480,759,2.0],[2760,740,2.4],[3560,731,1.8]]) {
    local(x,y,k,()=>{
      path([[-95,30],[-84,-14],[-52,-21],[-33,-38],[-3,-40],[29,-19],[63,-16],[82,10],[125,26]],'#c58076','#a8797a');
      rock(-29,-18,1.2,r);rock(6,-26,.8,r);brush(33,-13,.86,820+x);
      brush(-47,-20,1.02,770+x);
    });
  }
}
