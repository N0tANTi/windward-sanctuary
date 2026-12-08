function medallion(x,y,r,face,edge,teeth=24) {
  ellipse(x,y,r,r,face,edge,1.15);ellipse(x,y,r*.86,r*.86,null,edge,.65);
  ellipse(x,y,r*.47,r*.47,null,edge,.74);
  for(let i=0;i<teeth;i++){
    const a=i*TAU/teeth,cs=Math.cos(a),sn=Math.sin(a),inner=i%3===0?.52:.73;
    line([[x+r*inner*cs,y+r*inner*sn],[x+r*.85*cs,y+r*.85*sn]],edge,i%3===0?.95:.6);
  }
}
function blocks(x,y,w,h,r,ed) {
  for(let j=15;j<h;j+=24+r()*10) {
    const start=r()*16;
    line([[x+start,y+j],[x+w*.45,y+j+.7],[x+w-4,y+j-.2]],ed,.57);
    const a=x+5+r()*(w-10);
    line([[a,y+j],[a+.4,y+Math.min(j+15+r()*10,h)]],ed,.55);
  }
}
function tower(x,base,w,h,num) {
  const r=seed(num), y=base-h, a=x-w/2,b=x+w/2;
  path([[a,base],[a,y],[b,y],[b,base]],stone,ink);
  path([[b,y],[b+16,y-9],[b+16,base-9],[b,base]],shade,ink);
  path([[a-3,y],[a+13,y-9],[b+19,y-9],[b+3,y]],cream,ink);
  rect(a+2,y+3,w-4,5,'#e6bf9e');
  line([[a,y+9],[b,y+9],[b+16,y]],lightInk);
  blocks(a,y+12,w,h-14,r,'#bfa0a0');rngLines(a+3,y+14,w-5,h-15,75,r,'#c0a3a0');
  niche(x,base-3,w*.47,h*.68,'#eac4a6',lightInk);
  line([[x-w*.235+3,base-5],[x-w*.235+3,base-h*.65+9]],'#fff1d4',1.35);
  [0,1,2].forEach(i=>line([[a+3+i*2,base-5],[a+3+i*2,y+13]],'#b89b99',.49));
  medallion(x,y+25,7,cream,lightInk,12);
  line([[x,y-5],[x,y-38]],ink,1.6);
  ellipse(x,y-22,w*.22,3,null,gold,1.35);ellipse(x,y-22,2.4,7,gold,ink,.74);
}
function rock(x,y,s,r,colors=['#edab91','#ca827c','#ffcbab']) {
  local(x,y,s,()=>{
    const h=15+r()*11;
    path([[-28,-1],[-23,-h*.57],[-10,-h],[8,-h*.93],[21,-h*.47],[27,-2],[13,3],[-9,3]],colors[0],lightInk);
    path([[-23,-h*.57],[-10,-h],[8,-h*.93],[1,-h*.48],[-8,-h*.38]],colors[2]);
    path([[1,-h*.48],[8,-h*.93],[21,-h*.47],[27,-2],[13,3],[8,-h*.35]],colors[1]);
    line([[-20,0],[-16,-4],[-16,-8],[-9,-h*.48],[-7,-h*.76]],'#9f777c',.69);
    rngLines(-12,-9,18,7,6,r,'#ae7b79');
  });
}
function brush(x,y,s,num) {
  const r=seed(num);
  local(x,y,s,()=>{
    // Stems remain visible through the violet needle clusters.
    for(let i=0;i<44;i++) {
      const a=(r()-.5)*2.9, l=8+r()*29, tipX=Math.sin(a)*l, tipY=-Math.cos(a)*l*.86;
      const bx=(r()-.5)*22;
      line([[bx,0],[bx+tipX*.29,tipY*.46],[bx+tipX,tipY]],'#876877',.8);
      for(let j=2;j<=6;j++) {
        const u=j/6, xx=bx+tipX*u, yy=tipY*u, wing=(1-u)*3+1;
        path([[xx-wing*1.8,yy-2.2],[xx,yy-1],[xx+wing,yy-4],[xx+.6,yy+1.1]],
          ['#9673a4','#ab86b1','#be96bc','#80698d'][Math.floor(r()*4)]);
      }
    }
  });
}
function bluff(a,b,y,num) {
  const r=seed(num);
  const outline=[[a+7,y+11],[b-7,y+11],[b+4,y+28],[b-10,y+70],[b+5,y+112],[b-22,y+164],[b-6,745],[a+12,745],[a+18,y+164],[a-6,y+98],[a+9,y+53]];
  g.save();path(outline,'#dd967e',ink,1);g.clip();
  for(let x=a-12;x<b+60;){
    const w=21+r()*89,dy=r()*37, shift=r()*32-14;
    path([[x,y+13],[x+w,y+13],[x+w*.85,y+56+dy],[x+w+shift,y+102],[x+w*.70,y+172],[x+w*.99,748],[x+shift,748],[x+w*.14,y+145],[x-w*.06,y+95],[x+w*.12,y+53]],
      ['#eaa188','#e59b85','#d88b78','#c67f74','#efaa91'][Math.floor(r()*5)],'#bb807a',.65);
    line([[x+w*.2,y+24],[x+w*.21,y+52],[x+w*.13,y+66],[x+w*.15,y+86]],'#f1b39a',1.3);
    x+=w;
  }
  for(let i=0;i<(b-a)/7;i++){
    const x=a+r()*(b-a),yy=y+30+r()*240,sz=4+r()*20;
    line([[x,yy],[x+3,yy+sz*.24],[x+2,yy+sz*.40],[x+7,yy+sz]],'#af7b7c',.65);
    if(i%3===0) line([[x+2,yy+sz*.4],[x-3,yy+sz*.45],[x-6,yy+sz*.6]],'#af7b7c',.56);
  }
  for(let i=0;i<38;i++) {
    const x=a+r()*(b-a),yy=y+40+r()*200,w=9+r()*83;
    line([[x,yy],[x+w*.31,yy-2],[x+w*.59,yy-1],[x+w,yy-4]],'#be847d',.65);
  }
  rngLines(a,y+19,b-a,229,(b-a)*.57,r,'#b67f7b');
  const undercut=g.createLinearGradient(0,y+20,0,y+47);
  undercut.addColorStop(0,'#855d7061');undercut.addColorStop(.4,'#95656f29');
  undercut.addColorStop(1,'#95656f00');rect(a-5,y+20,b-a+12,27,undercut);
  g.restore();
  path([[a,y+3],[b,y+3],[b,y+18],[b-8,y+22],[a+4,y+21]],'#d8b098',ink);
  for(let x=a+8;x<b-3;x+=27+r()*32) line([[x,y+6],[x-1,y+19]],lightInk);
  path([[a,y+5],[a+34,y-21],[b+32,y-21],[b,y+5]],'#ffdfb8',ink,1.15);
  const tiles=[[a,y+5],[a+34,y-21],[b+32,y-21],[b,y+5]];
  g.save();path(tiles);g.clip();
  for(let x=a+12;x<b+32;x+=44+r()*50) {
    line([[x,y+8],[x+9,y-1],[x+7,y-3],[x+24,y-17],[x+25,y-21]],'#b39690',.7);
  }
  line([[a+10,y-2],[b+14,y-2]],'#d4b69f',.75);
  rngLines(a,y-19,b-a+33,24,(b-a)/4,r,'#c7a68f');g.restore();
  line([[a+1,y+4],[b,y+4]],'#fff1cf',1.6);
}
function hatchArc(x,y,ri,ro,a0,a1,c,edge) {
  g.beginPath();g.arc(x,y,ro,a0,a1);g.arc(x,y,ri,a1,a0,true);
  g.closePath();paint(c,edge,.85);
}
function portal(x,base,k) {
  local(x,base,k,()=>{
    const r=seed(921),w=76,roof=-215,edge='#977d80';
    // Two faces of a triumphal arch, pierced all the way through.
    function facade(dx,dy,body) {
      g.save();g.translate(dx,dy);
      g.beginPath();g.moveTo(-w,0);g.lineTo(-w,roof);g.lineTo(w,roof);g.lineTo(w,0);
      g.lineTo(42,0);g.lineTo(42,-84);g.arc(0,-84,42,0,Math.PI,true);
      g.lineTo(-42,0);g.closePath();paint(body,edge,1.15);g.restore();
    }
    const limestone=g.createLinearGradient(-w,-174,w,-42);
    limestone.addColorStop(0,'#fff0ce');limestone.addColorStop(.55,'#f3d8b6');limestone.addColorStop(1,'#ddbaa9');
    facade(20,-12,'#bb9495');facade(0,0,limestone);
    path([[w,roof],[w+20,roof-12],[w+20,-12],[w,0]],'#c99f98',edge);
    path([[-w-4,roof],[-w+16,roof-12],[w+23,roof-12],[w+4,roof]],cream,edge);
    path([[-w,roof+1],[w,roof+1],[w,roof+9],[-w+4,roof+5]],'#b8988869');
    // The thickness of the sunlit arch casts a wedge inside its passage.
    path([[-42,0],[-42,-85],[-39,-99],[-32,-112],[-20,-122],[-10,-124],
      [-23,-111],[-31,-92],[-31,-7]],'#ad8c90',edge,.6);
    line([[-42,0],[-42,-83],[-40,-95]],'#fff1d0',1.7);
    for(const side of [-1,1]){
      const cx=side*60;
      blocks(cx-12,roof+7,24,202,r,'#c4a4a1');
      niche(cx,-12,14,67,'#c39e98',edge);niche(cx,-124,10,43,'#667583',edge);
      line([[cx-12,roof+9],[cx-12,-1]],'#fff0d5',1.6);
      for(let j=0;j<4;j++) rect(cx-15,roof+5+j*3,30,1,'#bd9f99');
      spire(cx,roof-3,28,'#f5d9ba',edge);
    }
    medallion(0,-171,27,'#f4d8b5',edge,36);
    for(const side of [-1,1]){
      const x=side*59;
      niche(x,-176,17,27,'#e0ba9e',edge);
      medallion(x,-191,4.3,'#f9dfbb',edge,10);
      path([[x-15,-107],[x,-115],[x+15,-107],[x,-109]],'#d1ac93',edge,.6);
      line([[x-11,-83],[x,-89],[x+11,-83]],'#be9e90',.7);
      for(let j=0;j<3;j++) {
        const y=-8+j*3;
        path([[x-16,y],[x+16,y],[x+17,y+2],[x-17,y+2]],j%2?'#eccfb6':'#fde4c3',edge,.55);
      }
      for(const xx of [-10,10]) {
        line([[x+xx,-176],[x+xx,-208]],'#fce8c7',1.6);
        line([[x+xx+1.3,-176],[x+xx+1.3,-208]],'#b9988e',.5);
      }
    }
    path([[-38,-212],[-38,-188],[-34,-184],[-34,-210],[35,-210],[35,-184],[39,-188],[39,-212]],'#dab99e',edge,.6);
    for(let i=0;i<16;i++){
      hatchArc(0,-84,42,50,Math.PI+i*Math.PI/16,Math.PI+(i+1)*Math.PI/16,i%2?'#eed2b5':'#fae3c4',edge);
    }
    rngLines(-38,-208,76,43,61,r,'#c4a9a1');
  });
}
function solarArchive(x,y,k) {
  local(x,y,k,()=>{
    const edge='#9f848d',pale='#f5d6b8',lit='#fae2c5',shadow='#d4a6a0',r=seed(5671);
    path([[-157,-12],[78,-12],[101,-26],[101,26],[-157,26]],'#d5aa9e',edge);
    path([[-157,-12],[77,-12],[77,-7],[-157,-7]],lit,edge,.7);
    // The archive is built against a round drum. Its stair, loggia and giant
    // sun chart share a single vanishing direction to the right.
    path([[-139,-11],[-139,-106],[-80,-136],[-56,-151],[-29,-189],[-13,-199],[39,-202],[62,-186],[73,-157],[74,-33],[44,-16]],pale,edge);
    path([[39,-202],[71,-215],[91,-197],[102,-171],[103,-46],[74,-32],[73,-157],[62,-186]],shadow,edge);
    for(let i=0;i<8;i++){
      const a=74+i*3.9;
      line([[a,-39-i*1.7],[a,-158-i*1.5],[a-10,-185-i*1.4]],'#b49296',.63);
    }
    for(let i=0;i<5;i++){
      const q=i*3.0;
      line([[-139,-105+q],[-80,-134+q],[-54,-150+q],[-30,-184+q]],'#bc9b99',.64);
    }
    medallion(11,-147,42,'#efd0af',edge,54);
    hatchArc(11,-147,38,39.7,-2.9,1.0,'#c2a19a',edge);
    ellipse(11,-147,5,5,lit,edge);
    path([[11,-184],[13,-150],[27,-130],[10,-146],[7,-148]],'#ad8d84',edge,.6);
    for(let i=0;i<6;i++){
      const xx=-112+i*30;
      niche(xx,-71,5.6,12,i%2?'#ad9495':'#988a93',edge);
    }
    path([[-151,-48],[-151,-63],[49,-63],[77,-78],[83,-76],[56,-57],[56,-48]],lit,edge);
    path([[-151,-48],[56,-48],[56,-55],[-151,-55]],'#c7a3a0',edge,.6);
    for(let i=0;i<11;i++) {
      const xx=-145+i*19;
      path([[xx,-48],[xx+5,-48],[xx+5,-14],[xx+6,-11],[xx-2,-11],[xx,-14]],pale,edge,.65);
    }
    niche(20,-8,26,45,'#687882',edge);
    line([[20,-48],[20,-7]],'#d5b093',1);
    for(let j=0;j<7;j++){
      const xx=-89-j*7,yy=-12+j*2;
      path([[xx,yy],[40+j*4,yy],[52+j*4,yy-5],[54+j*4,yy-4],[42+j*4,yy+2],[xx,yy+2]],lit,edge,.65);
    }
    spire(-61,-144,30,pale,edge);spire(52,-192,19,pale,edge);
    rngLines(-126,-103,98,37,33,r,'#cbaba0');
    rngLines(-29,-97,90,23,32,r,'#cbaba0');
    // Long awnings keep shutters along the loggia in shade.
    for(let i=0;i<2;i++) {
      const a=-124+i*58;
      path([[a,-63],[a+39,-63],[a+30,-54],[a-9,-54]],'#b97469',edge,.7);
      for(let j=1;j<7;j++) line([[a+j*5,-62],[a+j*5-7,-54]],'#e1a489',.68);
    }
  });
}
function windTower(x,y,k){
  local(x,y,k,()=>{
    const r=seed(871);
    path([[-61,0],[-40,-91],[-39,-152],[37,-152],[37,-92],[57,0]],'#f0d4b8','#aa8d93');
    for(let i=-2;i<=2;i++){
      line([[i*23,0],[i*16,-89],[i*15,-148]],'#bc9c9f',1.0);
      niche(i*14,-57,5,64,'#a99aa6','#a698a0');
    }
    ellipse(0,-148,77,11,'#cdaea6','#a58d96');
    path([[-78,-155],[-65,-144],[-31,-139],[33,-139],[72,-148],[80,-157]],'#e2bfa9','#a58d96');
    ellipse(0,-156,80,10,'#f4ddbc','#a58d96');
    for(let i=0;i<30;i++){
      const q=-72+i*5;line([[q,-156],[q*.89,-148+4*(q/80)**2]],'#c5a39e',.62);
    }
    for(let i=-3;i<=3;i++) {
      rect(i*12-1.8,-199,3.6,41,'#d1b2a3');line([[i*12-2,-200],[i*12-2,-158]],'#9f8c96');
    }
    g.beginPath();g.moveTo(-56,-196);g.bezierCurveTo(-38,-209,-9,-205,0,-226);
    g.bezierCurveTo(12,-205,34,-210,57,-196);g.quadraticCurveTo(0,-187,-56,-196);paint('#f4dabb','#ab8d93');
    line([[0,-222],[0,-239]],'#a98a92');rngLines(-28,-49,54,43,45,r,'#c3a0a0');
  });
}
const bankPlants=[];
function stoneFoot(a,b,y,bottom){
  // Put the back face on the paving and carry the front face into the bank.
  path([[a-6,y+2],[a+5,y-5],[b+12,y-5],[b+3,y+2]],'#f6dbb6',ink);
  path([[a-6,y+2],[b+3,y+2],[b+3,bottom],[a-6,bottom]],'#d6ab91',lightInk);
  path([[b+3,y+2],[b+12,y-5],[b+12,bottom-7],[b+3,bottom]],'#b08380',lightInk);
  line([[a-5,y+4],[b+2,y+4]],'#fae4bd',1.4);
  for(let yy=y+5,row=0;yy<bottom;yy+=19,row++){
    const base=Math.min(yy+19,bottom);
    for(let x=a+7+(row%2)*15;x<b;x+=32)line([[x,yy],[x-.8,base]],'#b18d87',.7);
    if(base<bottom)line([[a-5,base],[b+3,base],[b+11,base-6]],'#b38d83',.68);
  }
}
function stonePigment(){
  // Dry speckles cluster in patches over the masonry, with bare areas between.
  // Composite onto this plate once so details stay fixed as the camera moves.
  const r=seed(9041);
  g.save();g.globalCompositeOperation='source-atop';
  for(let i=0;i<6700;i++){
    const x=r()*3310,y=100+r()*510,spread=3+r()*12;
    const color=i%3===0?'#fff1ca36':'#995f741d';
    for(let j=0;j<4;j++){
      const xx=x+(r()-.5)*spread,yy=y+(r()-.5)*spread*.6;
      rect(xx,yy,.45+r()*1.8,.42+r()*.73,color);
    }
  }
  const wet=g.createLinearGradient(0,548,0,574);
  wet.addColorStop(0,'#6e676f00');wet.addColorStop(.65,'#8b6e7433');wet.addColorStop(1,'#597a7b56');
  rect(0,548,3310,26,wet);
  g.restore();
}
function landscape() {
  bluff(-155,gate.left,500,52);bluff(gate.right,lens.left,500,91);
  bluff(lens.right,3270,435,168);
  for(const [x,y,k] of [[-15,477,1.63],[1392,476,1.09],[2920,420,1.38]]){
    stoneFoot(x-59*k,x+57*k,y,y+9);
    windTower(x,y,k);
  }
  arcade(-162,478,8,1.23,'#efd1b5',lightInk,10);
  arcade(1170,474,12,1.12,'#edccb1',lightInk,14);
  for(const [x,y,k] of [[2423,421,1.47],[2663,418,1.12]]){
    for(const side of [-1,1]){
      const a=x+(side<0?-77:42)*k,b=a+35*k;
      path([[a,y+3],[b,y+3],[b+43*k,y+12],[a+25*k,y+11]],'#835e7040');
      stoneFoot(a,b,y-1,y+4);
    }
    portal(x,y,k);
  }
  for(const [x,id] of [[727,721],[1118,422]]){
    stoneFoot(x-23,x+23,489,waterLevel+13);
    tower(x,489,42,221,id);
  }
  stoneFoot(2174,2204,419,waterLevel+14);
  const r=seed(812);
  for(const [a,b,y] of [[-60,535,500],[1160,1560,500],[2260,2440,435],[2700,3180,435]]){
    for(let x=a;x<b;x+=69+r()*95){
      bankPlants.push({x:x+16,y:y-15,k:.46+r()*.33,seed:Math.floor(r()*1e5)});
      rock(x-9,y-15,.3+r()*.51,r);
    }
  }
  stonePigment();
}
