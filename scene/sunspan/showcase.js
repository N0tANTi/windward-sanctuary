// Each branch supplies ordinary controls. The checkpoint, current detent and
// water crossing are consequences of those controls in the fixed-step level.
function showcaseInput(s) {
  const right={axis:1},left={axis:-1},n=s.tick;
  if(n<90 || s.finish>=0)return {};
  if(n<116)return right;
  if(n===116)return {axis:1,jump:true};
  if(n<121)return {axis:1,space:true};
  if(n<187)return left;
  if(n===187)return {axis:-1,jump:true,up:true};
  if(n<193)return {axis:-1,up:true};
  if(!s.gateOn)return replayInput(s);
  if(s.time-s.gateAt<3.65)return {};
  if(s.detent===1 && s.time-s.lastUse<1.95)return {};
  if(s.aligned && s.time-s.alignedAt<3.1)return {};
  if(s.aligned && !s.falls){
    if(s.x>=1923 || s.splashAt>=0)return {};
    return {axis:1,jump:s.grounded && s.x>=1881};
  }
  if(s.falls && s.time-s.splashAt<3.0)return {};
  return replayInput(s);
}

// Give the two reversals and the short water impact room on screen. Derive
// the edit from recorded game events so a change in gait cannot desync foley.
function makeShowcaseEdit(){
  const run=freshLevel();
  while(run.finish<0 && run.time<60)tickLevel(run,showcaseInput(run));
  const jumps=run.events.filter(e=>e.kind==='jump'),lands=run.events.filter(e=>e.kind==='land');
  const splash=run.events.find(e=>e.kind==='splash');
  if(!splash || lands.length<2 || run.finish<0)throw Error('Incomplete showcase replay');
  const cuts=[
    {from:jumps[0].t-.12,to:lands[1].t+.08,speed:2/3,label:'⅔×'},
    {from:splash.t-.52,to:splash.t+.88,speed:.5,label:'½×'}
  ];
  function filmTime(gameTime){
    return cuts.reduce((t,c)=>t+limit(gameTime-c.from,0,c.to-c.from)*(1/c.speed-1),gameTime);
  }
  function gameTime(time){
    let extra=0;
    for(const c of cuts){
      if(time<c.from+extra)break;
      const travel=c.to-c.from,age=time-c.from-extra;
      if(age<travel/c.speed)return c.from+age*c.speed;
      extra+=travel*(1/c.speed-1);
    }
    return time-extra;
  }
  return {filmTime,gameTime,cuts,duration:Math.ceil(filmTime(run.finish+2.6))};
}

function showcaseBeat(s) {
  if(s.time<1.25)return '';
  if(s.time<4.45)return '空中折返';
  if(s.finish>=0)return '抵达日塔';
  if(s.splashAt>=0 && s.time-s.splashAt<3.0){
    if(s.time-s.splashAt<.8)return '落水';
    return '回到镜轮 · 石阶已升起';
  }
  if(s.detent===1)return '转镜 · 寻找光路';
  if(s.aligned && s.stairs<1)return '光束对齐 · 石阶升起';
  if(s.aligned && !s.falls && s.x>1730)return '跃入盐湾';
  if(s.aligned && s.y<500 && s.x<lens.right+80)return '连续跃阶';
  if(s.gateOn && s.time-s.gateAt<3.65)return '升闸伸桥';
  return '';
}

// Frame the small motion at the bank, then open up to show the entire span.
// Crop the finished field so the ink, reflection and spray stay registered.
function frameShowcase(s) {
  const window=(t,a,b)=>smooth((t-a)/.75)*(1-smooth((t-b)/.85));
  const drill=window(s.time,.55,4.4);
  const water=s.aligned?smooth((s.time-s.alignedAt-2.8)/.95)*
    (s.splashAt<0?1:1-smooth((s.time-s.splashAt-1.25)/1.4)):0;
  const scale=1+.63*drill+.43*water;
  if(scale<=1.0001)return;
  const w=1280/scale,h=720/scale,ppm=screenCanvas.width/1280;
  const x=limit((s.x-s.camera)*drill+440*(1-drill)-w*.39,0,1280-w);
  const y=limit(500-h*.59,0,720-h);
  g.drawImage(screenCanvas,x*ppm,y*ppm,w*ppm,h*ppm,0,0,1280,720);
}

// Keep the standard model's printed faces, seen from the cat's side of the
// desk. The source centres are on the original 612 × 354 cover and key poses.
const bongoKeys=[
  {code:'KeyA',id:'left',src:[480,285],dst:[525,270]},
  {code:'KeyS',id:'down',src:[458,281],dst:[479,261]},
  {code:'KeyD',id:'right',src:[435,276],dst:[433,252]},
  {code:'KeyW',id:'up',src:[458,299],dst:[462,295]},
  {code:'KeyE',id:'use',src:[435,295],dst:[416,286]},
  {code:'Space',id:'space',src:[418,242],dst:[357,238]}
];
const bongoImages=Object.fromEntries(['cover',...bongoKeys.map(k=>k.code)]
  .map(name=>[name,document.getElementById('bongo-'+name)]));
let bongoSkin;
function keyFace(key,held){
  const wide=key.id==='space',width=wide?100:20,h=13;
  // Transform the source key into its own front-facing coordinates; put it
  // back onto the desk at the enlarged six-key spacing.
  const shearX=-.62,shearY=.19,det=1-shearX*shearY;
  g.save();g.translate(...key.dst);g.transform(1,shearY,shearX,1,0,0);
  g.scale(wide?.84:1.82,1.8);
  g.beginPath();g.roundRect(-width/2,-h/2,width,h,1.8);
  paint(held?'#b6eff0':'#fff','#151515',wide?1.85:1.55);
  g.beginPath();g.rect(-width*.40,-h*.43,width*.80,h*.86);g.clip();
  g.transform(1/det,-shearY/det,-shearX/det,1/det,0,0);
  g.translate(-key.src[0],-key.src[1]);
  // Multiply keeps the ink from the original artwork on a depressed key.
  g.globalCompositeOperation='multiply';g.drawImage(bongoImages.cover,0,0);g.restore();
}
function prepareBongo(){
  const base=makePlate(612,354,()=>{
    g.drawImage(bongoImages.cover,0,0);
    // Replace the board below the front edge of the desk with white paper.
    path([[278,208],[612,267],[612,354],[176,354],[209,292]],'#fff');
    for(const k of bongoKeys)keyFace(k,false);
  },1.5);
  const paws=bongoKeys.map(key=>{
    const plate=document.createElement('canvas');plate.width=612;plate.height=354;
    const ctx=plate.getContext('2d');ctx.drawImage(bongoImages[key.code],0,0);
    // The key-specific upstream PNG includes a cyan contact patch. Its cap
    // is now in a different position, so keep the paw ink and skin only.
    const pixels=ctx.getImageData(0,0,612,354),v=pixels.data;
    for(let i=0;i<v.length;i+=4)if(v[i+1]-v[i]>12 && v[i+2]-v[i]>12)v[i+3]=0;
    ctx.putImageData(pixels,0,0);return plate;
  });
  return {base,paws};
}
function drawKeyboard(s,caption) {
  if(!bongoSkin){
    if(!Object.values(bongoImages).every(im=>im.complete && im.naturalWidth))return;
    bongoSkin=prepareBongo();
  }
  g.save();g.translate(0,720-354*.49);g.scale(.49,.49);
  showPlate(bongoSkin.base,0,0);
  const c=s.controls;
  let hand=-1;
  for(const [i,key] of bongoKeys.entries()){
    const stamp=c[key.id+'At'],since=stamp===undefined?Infinity:s.time-stamp;
    if(!c[key.id] && since>=.16)continue;
    keyFace(key,true);
    if(hand<0 || since<.16)hand=i;
  }
  if(hand>=0){
    // Lift the resting paw off the face, retaining the original desk edge.
    path([[380,124],[448,124],[466,149],[475,202],[474,234.7],[380,218]],'#fff');
    const key=bongoKeys[hand],wrist=195;
    const dx=key.dst[0]-key.src[0]+(key.id==='space'?30:0);
    const rise=(key.dst[1]-wrist)/(key.src[1]-wrist);
    const tilt=dx/(key.src[1]-wrist);
    g.transform(1,0,tilt,rise,-wrist*tilt,wrist*(1-rise));
    g.drawImage(bongoSkin.paws[hand],0,0);
  }
  g.restore();
  if(!caption)return;
  g.save();g.font='bold 14px "Microsoft YaHei",sans-serif';
  const width=g.measureText(caption).width+20;
  g.beginPath();g.roundRect(309,668,width,24,6);paint('#344950eb','#e5cda6',1);
  g.textAlign='left';g.textBaseline='middle';g.fillStyle='#fff0cf';g.fillText(caption,319,680);
  g.restore();
}
