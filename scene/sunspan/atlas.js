// Pen drawings are cached at print resolution; the camera moves the plates
// independently. Moving machinery and the courier are inked on top each frame.
let g;
const TAU = Math.PI*2;
const ink = '#695466', lightInk = '#a38383', cream = '#fff0ce';
const stone = '#f5dab9', shade = '#c3908b', gold = '#c38b46', teal = '#37626c';
function seed(n) {
  return () => { n = (Math.imul(n,1664525)+1013904223)>>>0; return n/4294967296; };
}
function path(points, fill, edge, width=.85, close=true) {
  if (!points.length) return;
  g.beginPath(); g.moveTo(...points[0]);
  for (let i=1;i<points.length;i++) g.lineTo(...points[i]);
  if (close) g.closePath();
  paint(fill,edge,width);
}
function paint(fill,edge,width=.85) {
  if(fill){g.fillStyle=fill;g.fill();}
  if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke();}
}
function line(points, color=ink, w=.85) {path(points,null,color,w,false);}
function rect(x,y,w,h,c) {g.fillStyle=c;g.fillRect(x,y,w,h);}
function ellipse(x,y,rx,ry,fill,edge,w=.85) {
  if(rx<=0 || ry<=0) return;
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);paint(fill,edge,w);
}
function local(x,y,s,fn) {
  g.save();g.translate(x,y);g.scale(s,s);fn();g.restore();
}
function rngLines(x,y,w,h,n,rand,color) {
  for(let i=0;i<n;i++) {
    const a=x+rand()*w,b=y+rand()*h,k=1+rand()*5;
    line([[a,b],[a+k,b-k*.46]],color,.62);
  }
}
function cloud(x,y,k,num,warm) {
  local(x,y,k,()=>{
    const r=seed(num);
    g.beginPath();g.moveTo(-117,5);
    g.bezierCurveTo(-96,4,-98,-1,-83,0);g.bezierCurveTo(-72,0,-72,-8,-57,-7);
    g.bezierCurveTo(-58,-22,-43,-27,-31,-21);g.bezierCurveTo(-24,-28,-26,-39,-9,-39);
    g.bezierCurveTo(-4,-59,20,-55,25,-41);g.bezierCurveTo(43,-43,37,-29,52,-30);
    g.bezierCurveTo(62,-29,59,-19,69,-17);g.bezierCurveTo(82,-24,89,-14,87,-10);
    g.bezierCurveTo(102,-11,99,-2,126,-2);g.bezierCurveTo(103,3,93,3,66,3);
    g.bezierCurveTo(20,5,-10,7,-38,5);g.bezierCurveTo(-57,8,-90,4,-117,5);
    paint(warm?'#ffe3b3':'#fff0dc',warm?'#cc9fa9':'#c6b2c7',.8);
    path([[-115,5],[-67,-1],[-48,-7],[-33,-5],[-20,-14],[0,-16],[11,-28],[20,-27],[15,-21],[21,-15],[8,-10],[30,-12],[48,-7],[70,-10],[81,-6],[113,-2],[78,2],[-44,5]],warm?'#e9b7ae':'#e5d3d5');
    for(let i=0;i<15;i++) {
      const a=-60+r()*131,b=-r()*9+3;
      line([[a,b],[a+5+r()*19,b-.8]],'#cbb9c7',.75);
    }
    line([[-42,-16],[-37,-19],[-33,-18]],'#d9c7cf');
    line([[-12,-34],[-8,-39],[-3,-40]],'#e4d0d2');
  });
}
function highCloud(x,y,k,variant,warm) {
  local(x,y,k,()=>{
    g.save();g.scale(variant===1?-1:1,1);
    g.beginPath();g.moveTo(-91,4);g.bezierCurveTo(-76,3,-72,-2,-54,-1);
    g.bezierCurveTo(-39,0,-43,-13,-29,-14);g.bezierCurveTo(-28,-20,-22,-22,-16,-20);
    g.bezierCurveTo(-25,-40,-3,-45,3,-38);g.bezierCurveTo(-1,-55,15,-60,26,-49);
    g.bezierCurveTo(32,-46,33,-36,28,-32);g.bezierCurveTo(39,-35,48,-23,43,-14);
    g.bezierCurveTo(51,-18,60,-13,61,-8);g.bezierCurveTo(74,-10,78,-2,94,-1);
    g.bezierCurveTo(74,2,30,5,18,3);g.bezierCurveTo(-8,7,-49,2,-91,4);
    paint(warm?'#ffe9bd':'#fff2df',warm?'#d1a9ac':'#c8bdce',.68);
    g.beginPath();g.moveTo(-76,3);g.bezierCurveTo(-54,1,-44,1,-33,-8);
    g.bezierCurveTo(-20,-4,-9,-15,-10,-21);g.bezierCurveTo(-4,-17,5,-21,7,-26);
    g.bezierCurveTo(4,-18,17,-15,10,-11);g.bezierCurveTo(26,-13,24,-19,37,-21);
    g.bezierCurveTo(24,-11,40,-10,36,-6);g.bezierCurveTo(52,-8,59,0,84,-1);
    g.bezierCurveTo(60,3,28,4,18,3);g.bezierCurveTo(-8,7,-49,2,-76,3);paint(warm?'#e5b4ad':'#e2d2d7');
    for(const [a,b,c,d,e,f] of [[3,-40,5,-47,11,-48],[-16,-20,-9,-26,-4,-23],[16,-25,23,-23,19,-17],[-40,-8,-35,-12,-31,-12]]){
      g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(c,d,e,f);paint(null,'#dbccd3',.74);
    }
    g.restore();
  });
}
function moon() {
  // A pale neighbouring world with dry seas and a thin illuminated rim.
  g.save();g.translate(-918,-53);g.beginPath();g.arc(995,130,73,0,TAU);g.clip();
  ellipse(995,130,73,73,'#d1c3e6');
  const r=seed(728);
  for(let i=0;i<82;i++) {
    const a=920+r()*145,b=52+r()*145,len=2+r()*23;
    path([[a,b],[a+len*.2,b-2],[a+len*.8,b-4],[a+len,b-3],[a+len*.5,b+1],[a,b+2]],i%3?'#c9bde2':'#dbcae7');
  }
  g.beginPath();g.arc(995,130,73,-2.75,.35);paint(null,'#ebd7e8',1.5);
  g.restore();
}
function cloudBank(warm=false) {
  [[64,129,.59],[309,175,.40],[887,202,.39],[1434,91,.56],[1630,195,.6],[792,242,.18]]
    .forEach(([x,y,k],i)=>cloud(x,y,k,66+i*17,warm));
  highCloud(617,113,1.01,0,warm);highCloud(1166,164,.75,1,warm);highCloud(180,218,.22,1,warm);
}
function highWisps() {
  for(const [x,y,k] of [[258,78,.69],[782,154,.54],[1065,89,.4],[1517,203,.8]]){
    local(x,y,k,()=>{
      path([[-56,1],[-31,0],[-18,-3],[-6,-3],[6,-8],[20,-7],[32,-11],[48,-11],
        [37,-9],[29,-6],[13,-5],[4,-3],[-14,-1],[-23,1]],'#eae1e5');
      line([[-65,4],[-43,3],[-36,4],[-16,1]],'#dfd7e2',1);
    });
  }
}
function mesa(x,y,w,h,r,palette) {
  const summitWidth=.03+r()*.40, shoulder=.12+r()*.29, topY=y-h;
  const pts=[[x-w*.11,y],[x+w*.10,y-h*.22],[x+w*.19,y-h*.29],[x+w*shoulder,y-h*.8],
    [x+w*(shoulder+.025),y-h*.84],[x+w*(shoulder+.055),topY],
    [x+w*(shoulder+.055+summitWidth),topY+h*.04],[x+w*(shoulder+.085+summitWidth),y-h*.81],
    [x+w*.75,y-h*.77],[x+w*.80,y-h*.35],[x+w*.89,y-h*.26],[x+w*1.12,y]];
  path(pts,palette[0],palette[2],.78);
  path([pts[6],pts[7],pts[8],pts[9],pts[10],pts[11],[x+w*.59,y],[x+w*.68,y-h*.40],[x+w*.61,y-h*.72]],palette[1]);
  g.save();path(pts);g.clip();
  for(let i=0;i<21;i++) {
    const a=x+w*(.34+r()*.3),b=y-h*(.18+r()*.65),j=r()*7;
    line([[a,b],[a+j,b-3],[a+j+2,b-3-r()*7]],palette[2],.55);
  }
  for(let i=0;i<11;i++){
    const a=x+w*r()*.64,b=y-h*(.13+r()*.81),span=w*(.14+r()*.48);
    line([[a,b],[a+span*.28,b-1],[a+span*.36,b+.8],[a+span,b+.3]],palette[2],.49);
  }
  g.restore();
}
function distant() {
  const r=seed(292);
  path([[0,328],[50,318],[108,323],[163,309],[220,316],[290,295],[352,310],[420,303],[494,315],[590,301],[680,323],[799,311],[914,325],[1095,299],[1198,312],[1420,290],[1860,314],[2050,302],[2050,720],[0,720]],'#e5c0cd');
  for(let x=-65,i=0;x<2100;i++,x+=64+r()*93) mesa(x,363+r()*17,88+r()*197,18+r()*77,r,['#dfb5c6','#c9a1bd','#c09bb5']);
  rect(0,367,2120,360,'#f0cec5');
  for(let i=0;i<900;i++) {
    const x=r()*2120, y=364+r()*84, w=.8+r()*5,h=.5+r()*4;
    rect(x,y-h,w,h,'#dbc0c3'); if(i%7===0) line([[x+w*.5,y-h-3],[x+w*.5,y-h]],'#c3a6b0',.6);
  }
  for(let i=0;i<92;i++) {
    const a=r()*2120,b=379+r()*94;
    line([[a,b],[a+22,b+1],[a+27+r()*74,b]],'#e0babc',.68);
  }
}
function niche(x,y,w,h,fill,edge=ink) {
  const spring=y-h+w/2;
  g.beginPath();g.moveTo(x-w/2,y);g.lineTo(x-w/2,spring);
  g.arc(x,spring,w/2,Math.PI,TAU);g.lineTo(x+w/2,y);g.closePath();paint(fill,edge,.8);
}
function spire(x,y,h,c='#eee0ce',edge='#b299a5') {
  const w=h*.16;
  path([[x-w,y],[x-w*.68,y-h*.64],[x-w*.44,y-h*.69],[x,y-h],[x+w*.38,y-h*.69],[x+w*.75,y-h*.64],[x+w,y]],c,edge,.73);
  line([[x,y-h],[x+w*.08,y-h*.66],[x+w*.33,y]],edge,.6);
}
function observatory(x,y,k,num) {
  local(x,y,k,()=>{
    const r=seed(num), ed='#ad929e', pale='#f4dabe', sh='#d4afac';
    // A city sits in the bowl of an antique radio observatory.
    g.beginPath();g.moveTo(-49,0);g.bezierCurveTo(-28,-30,-13,-66,-12,-96);
    g.bezierCurveTo(-12,-111,-35,-123,-58,-128);g.lineTo(55,-127);
    g.bezierCurveTo(24,-116,14,-110,14,-98);g.bezierCurveTo(15,-64,40,-14,54,0);g.closePath();paint(pale,ed);
    for(let i=0;i<7;i++) {
      const q=(i-3)/3;
      g.beginPath();g.moveTo(q*45,0);g.bezierCurveTo(q*28,-34,q*7,-84,q*14,-106);
      g.quadraticCurveTo(q*22,-120,q*54,-130);paint(null,ed,.75);
    }
    g.beginPath();g.moveTo(-110,-146);g.quadraticCurveTo(-66,-108,0,-111);g.quadraticCurveTo(64,-111,110,-146);g.closePath();paint(sh,ed);
    for(let i=0;i<45;i++){
      const a=-102+i*4.6, t=a/110;line([[a,-146],[a*.72,-117-23*t*t]],ed,.62);
    }
    ellipse(0,-146,111,13,pale,ed,1);
    for(let i=0;i<89;i++){
      const a=r()*191-95,b=-145+r()*5,h=1+r()*9,w=1+r()*5;
      rect(a,b-h,w,h,'#f7e4cd');line([[a,b],[a,b-h],[a+w,b-h],[a+w,b]],ed,.5);
      if(i%5===0) spire(a,b-h,4+r()*13,pale,ed);
    }
    spire(-3,-150,56,pale,ed);spire(17,-148,26,pale,ed);spire(-39,-148,20,pale,ed);
    g.beginPath();g.ellipse(0,-144,107,11,0,0,Math.PI);paint(null,ed,1.2);
  });
}
function arcade(x,y,count,size,color,edge,foundation=10) {
  const width=count*38*size, end=x+width;
  path([[x-3,y-1],[end+3,y-1],[end+3,y+foundation],[x-3,y+foundation]],color,edge,.7);
  path([[end+3,y-1],[end+12*size,y-7*size],[end+12*size,y+foundation-6*size],[end+3,y+foundation]],'#c29b96',edge,.7);
  for(let i=0;i<count;i++){
    const cx=x+(i+.5)*38*size, spring=y-23*size;
    g.beginPath();g.moveTo(cx-13*size,y);g.lineTo(cx-13*size,spring);
    g.arc(cx,spring,13*size,Math.PI,TAU);g.lineTo(cx+13*size,y);
    g.lineTo(cx+10*size,y);g.lineTo(cx+10*size,spring);
    g.arc(cx-2*size,spring,12*size,0,Math.PI,true);g.lineTo(cx-14*size,y);
    g.closePath();paint('#b99698');
  }
  g.beginPath();g.moveTo(x,y-53*size);g.lineTo(x+count*38*size,y-53*size);
  g.lineTo(x+count*38*size,y);
  for (let i=count-1;i>=0;i--) {
    const cx=x+(i+.5)*38*size;
    g.lineTo(cx+13*size,y);g.lineTo(cx+13*size,y-23*size);
    g.arc(cx,y-23*size,13*size,0,Math.PI,true);g.lineTo(cx-13*size,y);
  }
  g.lineTo(x,y);g.closePath();paint(color,edge,.75);
  line([[x,y-48*size],[x+count*38*size,y-48*size]],edge,.7);
  for(let i=0;i<=count;i++){
    const cx=x+i*38*size,half=(i===0 || i===count)?3:6;
    const dx=(i===0?3:i===count?-3:0)*size;
    rect(cx+dx+(half-3)*size,y-23*size,3*size,23*size,'#c5a19a');
    rect(cx+dx-(half+1)*size,y-2.5*size,(half+1)*2*size,3*size,'#f6dabb');
    if(i<count){
      const mid=cx+19*size;
      for(const a of [-2.4,-1.57,-.74]){
        line([[mid+13*size*Math.cos(a),y-23*size+13*size*Math.sin(a)],
              [mid+17*size*Math.cos(a),y-23*size+17*size*Math.sin(a)]],edge,.55);
      }
      line([[mid,y+4*size],[mid-1,y+foundation]],edge,.6);
    }
  }
  line([[x-3,y+2*size],[end+3,y+2*size]],'#fae3c3',1.45*size);
}
function middle() {
  const r=seed(244);
  for(let i=0;i<12;i++){
    const x=-100+i*232+r()*55, w=110+r()*180;
    mesa(x,488+r()*52,w,47+r()*79,r,['#e5ada8','#d49ca4','#bf929b']);
  }
  for(const [x,y,k,id] of [[278,382,.75,11],[1350,365,.53,43],[2020,387,.90,71]]){
    const w=58*k;
    path([[x-w,y-1],[x+w,y-1],[x+w+3,y+14],[x+w+15,y+20],[x+w+10,y+28],
      [x+w+38,442],[x+w+58,455],[x-w-50,455],[x-w-20,y+29],[x-w-7,y+20]],'#dfb1a8','#c49aa3',.7);
    path([[x+w*.42,y+2],[x+w,y-1],[x+w+3,y+14],[x+w+15,y+20],[x+w+10,y+28],
      [x+w+38,442],[x+w+58,455],[x+w*.62,455],[x+w*.50,y+39],[x+w*.66,y+22]],'#c99ca0');
    line([[x-w-3,y+5],[x+w+2,y+5]],'#ecc9b7',1.6);
    const grit=seed(id);
    for(let j=0;j<22;j++){
      const xx=x-w+grit()*w*1.55,yy=y+8+grit()*34;
      line([[xx,yy],[xx+4,yy-.47],[xx+7+grit()*13,yy-.5]],'#c89ea0',.62);
    }
    observatory(x,y,k,id);
  }
  arcade(310,400,18,.72,'#eed0b9','#c3a0a1',52);
  arcade(1440,402,15,.79,'#e8c6b3','#c3a0a1',51);
  solarArchive(541,445,.96);
  for (let i=0;i<19;i++){
    const x=i*136+r()*75,y=390+r()*28;
    if(i%4===0){
      path([[x-9,y-1],[x+9,y-1],[x+12,449],[x-12,449]],'#e4bdb2','#c29da5',.7);
      spire(x,y,42+r()*29,'#ecd0b9','#bf98a1');
    }
  }
  // The broad floor of the canyon recedes into a rose-coloured salt lake.
  path([[0,447],[174,423],[282,434],[481,419],[624,450],[815,418],[985,437],[1180,421],[1402,452],[1630,423],[1990,447],[2360,423],[2700,450],[2700,720],[0,720]],'#e9b3af','#cf9eab');
  for(let i=0;i<320;i++){
    const x=r()*2700,y=454+r()*214,w=4+r()*74;
    line([[x,y],[x+w*.47,y-1.1],[x+w,y-.2]],i%4?'#dfaaaa':'#f0c2b8',.7);
  }
  for(let i=0;i<17;i++){
    const x=i*145+r()*40,y=542+r()*130;
    mesa(x,y,42+r()*89,15+r()*54,r,['#e6afa4','#d39ba0','#c89aa0']);
  }
  // A ribbon of evaporating brine leads the eye into the depth of the cut.
  for(const off of [-460,410,1590]){
    local(off,0,1,()=>{
      g.beginPath();g.moveTo(320,451);
      g.bezierCurveTo(78,475,492,479,339,501);g.bezierCurveTo(281,515,85,514,76,536);
      g.bezierCurveTo(64,557,252,569,211,596);g.bezierCurveTo(183,615,69,646,-84,670);
      g.lineTo(-140,710);g.bezierCurveTo(51,682,263,628,262,599);
      g.bezierCurveTo(260,559,110,554,113,538);g.bezierCurveTo(117,516,316,521,358,504);
      g.bezierCurveTo(515,478,133,469,320,451);paint('#d7c9bb','#d1aeac',.8);
    });
  }
}
function makePlate(w,h,fn,k=1.5) {
  const c=document.createElement('canvas');c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);
  const old=g;g=c.getContext('2d');g.scale(k,k);g.lineJoin='round';g.lineCap='round';
  fn();g=old;return {c,w,h};
}
function showPlate(plate,x,y=0) {
  g.drawImage(plate.c,x,y,plate.w,plate.h);
}
