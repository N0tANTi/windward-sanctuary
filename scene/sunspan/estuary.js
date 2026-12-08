// Positive wind bends the plants to screen left. Its crests arrive at the
// standards, the reeds and the near water at slightly different times.
function windAt(x,t) {
  return .57+.31*Math.sin(t*1.15+x*.008)+.12*Math.sin(t*2.3+x*.017);
}
function driftingPlate(plate,offset) {
  const left=-((offset%plate.w+plate.w)%plate.w);
  showPlate(plate,left);
  if(left+plate.w<1280) showPlate(plate,left+plate.w);
}
function grassSprites(plants) {
  return plants.map(p=>({...p,plate:makePlate(112,56,()=>brush(55,49,1,p.seed))}));
}
function grassInWind(plants,cam,t) {
  for(const {x,y,k,plate} of plants){
    const sx=x-cam;
    if(sx < -110 || sx > 1390) continue;
    const wind=windAt(x,t);
    g.save();g.translate(sx,y);g.scale(k,k);
    g.transform(1,0,.28*wind+.044*Math.sin(t*4+x),1-.035*wind,0,0);
    showPlate(plate,-55,-49);g.restore();
  }
}
const shadeCanvas=document.createElement('canvas');
shadeCanvas.width=480;shadeCanvas.height=216;
const shadeContext=shadeCanvas.getContext('2d');
function cloudShade(stone,cam,t,l) {
  // The shape of the cached stonework masks the moving penumbra; open arches
  // and the sky retain their own light. Work below display resolution here.
  const c=shadeContext,w=shadeCanvas.width,h=shadeCanvas.height;
  c.setTransform(w/1280,0,0,h/576,0,0);
  c.clearRect(0,0,1280,576);
  const sunlight=c.createLinearGradient(l.x-150,210,l.x+790,520);
  sunlight.addColorStop(0,'#ffdf9f');sunlight.addColorStop(.55,'#ffe0a9a0');
  sunlight.addColorStop(1,'#e8b49c20');
  c.globalAlpha=.06+l.sun*(.13+.15*l.late);
  c.fillStyle=sunlight;c.fillRect(0,0,1280,576);
  c.globalAlpha=(1-l.sun)*.13;c.fillStyle='#777ba0';c.fillRect(0,0,1280,576);
  c.globalAlpha=1;
  const shift=((t*16+cam*.81)%1150+1150)%1150;
  for(let x=-shift-140;x<1500;x+=1150) {
    c.save();c.translate(x,382);c.transform(1,-.18,.38,1,0,0);c.scale(1,.57);
    const wash=c.createRadialGradient(0,0,26,0,0,360);
    wash.addColorStop(0,'#594d7849');wash.addColorStop(.48,'#67507933');
    wash.addColorStop(1,'#78608a00');c.fillStyle=wash;c.fillRect(-360,-360,720,720);
    c.restore();
  }
  c.globalCompositeOperation='destination-in';
  c.drawImage(stone.c,-cam,0,stone.w,stone.h);
  c.globalCompositeOperation='source-over';
  g.drawImage(shadeCanvas,0,0,1280,576);
}
function heron(x,y,k,elapsed,t,variant) {
  const flight=Math.max(0,elapsed),launch=smooth(flight/.52);
  const travel=flight*55-15*(1-Math.exp(-flight*3.6));
  const beat=flight*(flight<1?9:5.6)+(flight>=1?3.4:0);
  const glide=smooth((flight-1.5)/.8)*(.5+.5*Math.sin(flight*1.48));
  const wing=Math.sin(beat)*(1-.83*glide);
  const landY=y-65*(1-Math.exp(-flight*.69))-launch*(20*Math.sin(flight*.51)+3.5*Math.cos(beat));
  g.save();g.translate(x-travel,landY);g.scale(-k,k);
  // The two long legs trail out on takeoff. On the bank their toes straddle the rock.
  const crouch=Math.sin(Math.PI*smooth(flight/.36))*(flight>0?1:0);
  g.translate(0,3*crouch);
  const edge='#847a81',feather='#fff1d7',shadow='#cbbbc4';
  for(const foot of [-2.8,2]){
    const hip=[foot,-13],hock=[foot-1-8*launch,-6-4*launch-2*crouch];
    const toe=[foot+1-22*launch,-13*launch-3*crouch];
    line([hip,hock,toe,[toe[0]+3-5*launch,toe[1]+.5]],'#997d70',.9);
  }
  const wingTip=-20+wing*19;
  if(launch>.01){
    path([[1,-16],[-7,-18],[-13,wingTip-5],[-23,wingTip-8],[-18,wingTip+.5],[-8,-12]],
      shadow,edge,.68);
  }
  g.beginPath();g.moveTo(-14,-13);g.quadraticCurveTo(-8,-19,0,-19);
  g.quadraticCurveTo(8,-19,8,-16);g.quadraticCurveTo(4,-8,-6,-11);g.closePath();paint(feather,edge,.85);
  const look=Math.sin(t*.95+variant)*1.4;
  g.beginPath();g.moveTo(2,-16);g.bezierCurveTo(15,-19,1+launch*4,-29+launch*5,11+launch*6,-29+launch*7+look);
  paint(null,edge,3.7);paint(null,feather,2.7);
  const hx=11+launch*6,hy=-29+launch*7+look;
  ellipse(hx,hy,3.1,1.8,feather,edge,.68);
  path([[hx+2,hy-.6],[hx+10,hy+.2],[hx+2,hy+1]],'#c59a60',edge,.48);
  ellipse(hx+1,hy-.3,.57,.57,'#4e515e');
  const a=mixValue(-15,-17+wing*21,launch),b=mixValue(-12,-16+wing*15,launch);
  g.beginPath();g.moveTo(3,-16);g.quadraticCurveTo(-3,a-3,-13,a);
  g.lineTo(-26*launch-11*(1-launch),b);g.lineTo(-16,b+2);g.lineTo(-18,b+3);
  g.quadraticCurveTo(-8,-10,2,-14);g.closePath();paint('#f3e3cf',edge,.75);
  line([[0,-15],[-7,a+.8],[-12,b+1]],'#c2b3b4',.63);
  g.restore();
}
function shoreBirds(s) {
  for(const [x,y,k,at,delay] of [[gate.right+64,486,.86,s.gateAt,.20],
    [gate.right+109,485,.66,s.gateAt,.84],[lens.right+81,422,.81,s.alignedAt,.55]]){
    const elapsed=at<0?-1:s.time-at-delay;
    const sx=x-Math.max(0,elapsed)*55-s.camera;
    if(sx<-65 || sx>1360) continue;
    heron(x,y,k,elapsed,s.time,x*.1);
  }
}

const mirrorDepth=.39;
const reflection=document.createElement('canvas');
reflection.width=1056;reflection.height=360;
const reflectContext=reflection.getContext('2d',{alpha:false});
// A far inlet and near reflecting water meet in the open cuts between bluffs.
function farInlet() {
  const coast=[];
  for(let x=-8;x<=2504;x+=8){
    coast.push([x,459+9*Math.sin(x*.010)+4*Math.sin(x*.038)+2*Math.sin(x*.073)]);
  }
  g.save();path([...coast,[2504,720],[-8,720]]);g.clip();
  const water=g.createLinearGradient(0,443,0,595);
  water.addColorStop(0,'#e6d1b7');water.addColorStop(.34,'#c6d5be');
  water.addColorStop(.68,'#b0cdc0');water.addColorStop(1,'#a7c8be');
  rect(0,438,2508,282,water);
  const r=seed(4223);
  for(let i=0;i<450;i++){
    const x=r()*2500,y=457+r()**1.4*143,len=4+r()**2*78;
    line([[x,y],[x+len*.48,y-.4],[x+len,y+.1]],i%4===0?'#a3c1b2':'#e4ddc4',.6+r()*.85);
  }
  // Banks of crystallised salt curl into the shallows on the opposite shore.
  for(let i=0;i<15;i++){
    const x=i*182+r()*72,y=459+r()*20,w=34+r()*93;
    g.beginPath();g.moveTo(x-w,y+3);g.quadraticCurveTo(x-w*.6,y+1,x-w*.41,y-3);
    g.quadraticCurveTo(x-w*.23,y-7,x+w*.03,y-5);g.quadraticCurveTo(x+w*.5,y-10,x+w,y-7);
    g.quadraticCurveTo(x+w*.55,y-4,x+w*.21,y-2);g.quadraticCurveTo(x-w*.30,y+5,x-w,y+3);
    paint('#e5c0a8','#eee2c3',1.8);
  }
  g.restore();
  line(coast,'#f4dfbf',1.5);
}
function isInCut(x){
  return (x>gate.left&&x<gate.right)||(x>lens.left&&x<lens.right);
}
function inletRipples(cam,t) {
  for(let j=0;j<70;j++){
    const wave=t*(.55+j%4*.12)+j*2.31;
    const x=((j*123.71-cam*.45-t*(1.9+j%3))%1510+1510)%1510-70;
    const y=478+(j*19.37)%84+Math.sin(wave)*.7;
    const w=(8+(j*17)%43)*(.7+.30*Math.sin(wave));
    line([[x,y],[x+w*.53,y-.43],[x+w,y]],j%3?'#efead0ab':'#88b5aa80',.82);
  }
}
function shoreY(x,t) {
  return waterLevel+2.5*Math.sin(x*.017)+.9*Math.sin(x*.066)+.7*Math.sin(t*1.45+x*.1);
}
const glints=(()=>{
  const r=seed(8127);
  return Array.from({length:370},()=>({x:r()*1800,y:541+r()*186,
    length:3+r()**2*54,phase:r()*TAU,rate:.45+r()*.74,bright:r()>.49}));
})();
function tideRing(x,y,age,k) {
  if(age<0 || age>3.2) return;
  const u=age/3.2,rx=(4+115*(1-(1-u)**2))*k;
  g.save();g.globalAlpha=(1-u)**1.5*smooth(age/.13)*.82;
  g.beginPath();g.ellipse(x,y,rx,rx*.12,0,.12,2.6);paint(null,'#fff0c9',1.55);
  g.beginPath();g.ellipse(x,y,rx*.85,rx*.105,0,3.5,6);paint(null,'#eff1cc',1);
  g.restore();
}
const spray=(()=>{
  const r=seed(895);
  return Array.from({length:21},()=>({vx:(r()-.5)*161,vy:43+86*r(),delay:.035+r()*.09,
    radius:.7+r()*1.25}));
})();
function splash(s) {
  if(s.splashAt<0)return;
  const age=s.time-s.splashAt,x=s.splashX-s.camera;
  tideRing(x,waterLevel+5,age,1.05);
  tideRing(x,waterLevel+5,age-.23,.72);
  // Two sheets of brine lift away from the boots, curl and collapse back
  // into the first spreading ring.
  if(age<.53){
    const rise=Math.sin(Math.PI*smooth(age/.53)),spread=7+age*54;
    g.save();g.globalAlpha=(.65+.35*rise)*(1-smooth((age-.35)/.18));
    for(const side of [-1,1]){
      g.save();g.translate(x,waterLevel+4);g.scale(side,1);
      const h=rise*(side>0?33:19);
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(spread*.5,-2,spread*.89,-h*.73);
      g.quadraticCurveTo(spread*1.2,-h*1.25,spread*1.55,-h*.87);
      g.quadraticCurveTo(spread*1.16,-h*.84,spread*1.09,-h*.40);
      g.quadraticCurveTo(spread*.96,1,spread*1.46,2);g.quadraticCurveTo(spread*.4,5,0,0);
      paint('#dce8cb','#86b6b2',.85);
      g.beginPath();g.moveTo(spread*.72,-h*.39);g.quadraticCurveTo(spread*1.16,-h*1.19,spread*1.49,-h*.86);
      paint(null,'#fff3d3',1.9);g.restore();
    }
    g.restore();
  }
  if(age>.72)return;
  for(const drop of spray){
    const flight=age-drop.delay;
    if(flight<0)continue;
    const y=waterLevel+1-drop.vy*flight+153*flight*flight;
    if(y>waterLevel+4)continue;
    const radius=drop.radius*(1-.7*age/.72);
    ellipse(x+drop.vx*(flight+.10),y,radius,radius*(1.15+.7*Math.abs(1-3*flight)),
      '#fff1cc','#a9c7b8',.48);
  }
}
function saltShelf(x,y,k,t) {
  local(x,y,k,()=>{
    const wave=Math.sin(t*1.2+x)*1.5;
    g.transform(1,Math.sin(x*.052)*.04,0,1,0,0);
    g.beginPath();g.moveTo(-76,8);g.bezierCurveTo(-44,15,-17,6,1,8);
    g.quadraticCurveTo(22,8,40,4);g.quadraticCurveTo(68,5,81,0);
    g.quadraticCurveTo(44,8,29,6);g.quadraticCurveTo(9,12,-9,10);
    g.quadraticCurveTo(-47,17,-76,8);paint('#629e9a62');
    g.beginPath();g.moveTo(-79,5);g.bezierCurveTo(-68,0,-43,5,-34,-1);
    g.bezierCurveTo(-22,-6,-6,-2,6,-8);g.bezierCurveTo(20,-13,34,-7,48,-8);
    g.quadraticCurveTo(64,-7,77,-2);g.lineTo(83,-1);g.quadraticCurveTo(64,3,38,1);
    g.bezierCurveTo(14,1,13,8,-11,6);g.bezierCurveTo(-32,5,-50,12,-79,5);
    paint('#e7bb9d','#b59890',.78);
    path([[-76,5],[-50,6],[-32,3],[-17,2],[-12,.5],[-20,4],[-51,8]],'#d4ac96');
    g.beginPath();g.moveTo(-76,5);g.bezierCurveTo(-52,10,-30,4,-12,4);
    g.bezierCurveTo(12,7,15,-2,38,-1);g.quadraticCurveTo(65,2,78,-2);paint(null,'#fff0cb',3.5);
    line([[-63,8+wave],[-42,9+wave],[-31,7+wave],[-18,7+wave]],'#eef0cf',1.3);
    line([[-12,0],[0,-1],[6,-4],[19,-4]],'#cba38f',.74);
    for(let j=0;j<6;j++){
      const a=-41+j*14,b=1.5-j*.9;
      line([[a,b],[a+3,b-1.3],[a+6,b-1.2],[a+9,b-2.2]],j%2?'#f4d7b7':'#d7af94',.7);
    }
  });
}
const sunFlecks=(()=>{
  const random=seed(2109);
  return Array.from({length:147},()=>({depth:random(),side:random()+random()-1,
    phase:random()*TAU,rate:.95+random()*1.15,length:2+random()*11}));
})();
function reflectedSun(l,t) {
  const imageY=waterLevel+(waterLevel-l.y)*mirrorDepth;
  g.save();
  for(const f of sunFlecks){
    const y=imageY-32+f.depth*48,phase=t*f.rate+f.phase;
    if(y>722)continue;
    const x=l.x+f.side*(31+145*f.depth)+Math.sin(phase*.71)*6;
    const crest=.5+.5*Math.cos(phase);
    g.globalAlpha=(.12+.60*l.sun)*crest*(1-.62*Math.abs(f.side));
    const len=f.length*(.4+f.depth)*(.6+crest);
    line([[x-len,y],[x,y-.5],[x+len,y]],'#fff2bd',.8+f.depth);
  }
  g.restore();
}
function estuary(s,l) {
  const t=s.time,cam=s.camera;
  // Copy only the dry scene. A flipped snapshot prevents read-after-write
  // feedback and keeps the player's reflection in sync with a manual jump.
  const srcScale=screenCanvas.height/720;
  reflectContext.setTransform(1,0,0,-1,0,reflection.height);
  reflectContext.drawImage(screenCanvas,0,85*srcScale,screenCanvas.width,525*srcScale,
    0,0,reflection.width,reflection.height);
  const bank=[];
  for(let x=-8;x<=1288;x+=8) bank.push([x,shoreY(x+cam,t)]);
  g.save();path([...bank,[1288,724],[-8,724]]);g.clip();
  const water=g.createLinearGradient(0,537,0,720);
  water.addColorStop(0,skyColor(0xb1c9c6,0xbfd9c0,0xeacba9,l));
  water.addColorStop(.46,skyColor(0x8db9bf,0x82c5bd,0xbab7ad,l));
  water.addColorStop(1,skyColor(0x799fb7,0x73b6bd,0x9697b3,l));
  rect(0,535,1280,190,water);
  const stretch=reflection.height/525;
  for(let y=552;y<720;){
    const depth=(y-552)/168, h=2.1+depth*2.4;
    const wave=Math.sin(y*.23+t*1.85)+.6*Math.sin(y*.53-t*2.4)+.37*Math.sin(y*.097+t);
    const offset=wave*(1.8+depth*5);
    const sy=(610-waterLevel+(y-waterLevel)/mirrorDepth+wave*2.1)*stretch;
    if(sy>=0) {
      g.globalAlpha=(.43+.034*Math.sin(y*.24+t*1.85))*smooth((y-551)/13);
      g.drawImage(reflection,0,sy,reflection.width,h*stretch/mirrorDepth,offset,y,1280,h+.35);
    }
    y+=h;
  }
  g.globalAlpha=1;
  // Broad, broken crests travel past the fine capillary ripples.
  for(let i=0;i<27;i++){
    const v=(i*39.41)%142,y=575+v+.95*Math.sin(t*1.25+i);
    const x=((i*153.75-cam-t*(4+v*.027))%1490+1490)%1490-100;
    const length=(28+(i*47)%86)*(.79+.21*Math.sin(t*.9+i));
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+length*.25,y-2.1,x+length*.53,y-.7);
    g.quadraticCurveTo(x+length*.73,y+.9,x+length,y-.43);
    g.quadraticCurveTo(x+length*.72,y+2.1,x+length*.48,y+.9);
    g.quadraticCurveTo(x+length*.24,y-.7,x,y);paint(i%3?'#f7e9c483':'#81b7ab88');
  }
  for(const fleck of glints){
    const d=(fleck.y-535)/193,phase=t*fleck.rate+fleck.phase;
    const x=((fleck.x-cam-t*(3+d*5))%1800+1800)%1800-120;
    if(x>1285)continue;
    const y=fleck.y+Math.sin(phase)*1.4,len=fleck.length*(.35+d)*(.65+.35*Math.sin(phase));
    g.globalAlpha=.25+.49*(.5+.5*Math.sin(phase));
    line([[x,y],[x+len*.38,y-.65],[x+len*.73,y+.12],[x+len,y-.35]],
      fleck.bright?'#fcf0cd':'#5f9f9d',.75+d*.9);
  }
  g.globalAlpha=1;
  reflectedSun(l,t);
  for(const [x,y,k] of [[85,646,.69],[392,701,1.2],[855,570,.39],[1042,672,1.05],
    [1476,628,.75],[1840,695,1.3],[2170,585,.45],[2524,651,.92],[2966,697,1.13]]){
    if(x-cam>-115 && x-cam<1395) saltShelf(x-cam,y,k,t);
  }
  if(s.gateOn){
    for(const x of [gate.left,gate.right]) for(const lag of [.1,1.3,2.65])
      tideRing(x-cam,579,t-s.gateAt-lag,.84);
  }
  if(s.aligned){
    for(const [i,[a,b]] of steps.entries()){
      tideRing((a+b)/2-cam,562+i*4,t-s.alignedAt-.18-i*.30,.71);
    }
  }
  if(s.impactAt>=0)tideRing(s.impactX-cam,waterLevel+7,t-s.impactAt-.08,.55);
  g.restore();
  splash(s);
  let contact=[];
  for(const point of bank){
    if(!isInCut(point[0]+cam)) contact.push(point);
    else if(contact.length){line(contact,'#f8e4bcbe',1.5);contact=[];}
  }
  if(contact.length)line(contact,'#f8e4bcbe',1.5);
  // Feather the horizon seam inside open water cuts so the far inlet blends into the foreground water.
  for(const [a,b] of [[gate.left,gate.right],[lens.left,lens.right]]){
    const x0=a-cam,x1=b-cam;
    if(x1<0 || x0>1280) continue;
    const seam=g.createLinearGradient(0,waterLevel-18,0,waterLevel+16);
    seam.addColorStop(0,'#c6dad000');seam.addColorStop(.52,skyColor(0xb8d0c7,0xc7ddc4,0xe8d0b1,l)+'88');
    seam.addColorStop(1,'#b8d0c700');
    rect(Math.max(0,x0),waterLevel-18,Math.min(1280,x1)-Math.max(0,x0),34,seam);
  }
}
