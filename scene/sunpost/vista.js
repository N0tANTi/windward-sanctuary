// Original ink-and-wash panorama. All architectural details are drawn in plate
// coordinates, then reflected around the waterline and scrolled at layer depth.
const vista=(()=>{
  const line="#665760", pale="#fff0cc", wall="#ecd6b5", shade="#c5a9a0", copper="#b67960", sea="#69a6a9";
  function seeded(n){return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
  function poly(c,points,fill,stroke=line,width=1){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function oval(c,x,y,rx,ry,fill,stroke=line,width=1){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function box(c,x,y,w,h,col,stroke=line){c.fillStyle=col;c.fillRect(x,y,w,h);if(stroke){c.strokeStyle=stroke;c.lineWidth=.9;c.strokeRect(x,y,w,h)}}
  function path(c,d,fill,stroke=line,w=1){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}}
  function dome(c,x,y,s,col="#769d9f"){
    c.save();c.translate(x,y);c.scale(s,s);
    path(c,"M-48 0 Q-45 -35 -12 -50 Q-4 -54 0 -60 Q3 -54 12 -50 Q44 -35 48 0Z",col);
    path(c,"M2 -55 Q21 -43 22 -2 L33 -1 Q35 -34 2 -55Z","#8bb0a7",null);
    for(const n of [-32,-17,0,17,32])path(c,"M0 -55 Q"+n+" -40 "+n+" -1",null,"#657d82",.85);
    box(c,-51,-3,102,6,"#e8ceaa");box(c,-48,3,96,4,"#ac8676");
    poly(c,[[0,-59],[0,-72]],null,line,1.4);oval(c,0,-66,2,2,"#e4b16f");c.restore();
  }
  function arch(c,x,y,w,h,fill){
    c.save();c.translate(x,y);path(c,`M0 ${h} L0 ${w*.52} Q0 ${w*.15} ${w*.5} 0 Q${w} ${w*.15} ${w} ${w*.52} V${h}Z`,fill);
    c.restore();
  }
  function building(c,x,y,s,style){
    c.save();c.translate(x,y);c.scale(s,s);
    if(style===1){
      // Tall wind observatory, external buttresses and an open brass armillary.
      poly(c,[[-44,0],[-35,-142],[-30,-190],[21,-190],[41,0]],wall);
      poly(c,[[14,0],[13,-183],[22,-191],[40,0]],shade);
      for(let k=0;k<3;k++)box(c,-32-k*2,-150+k*48,62+k*4,5,"#c4a598");
      for(let k=0;k<3;k++)arch(c,-15,-172+k*52,14,27,"#797980");
      poly(c,[[-32,-.2],[-42,-.2],[-36,-95],[-28,-112]],"#e1c2a2");
      box(c,-37,-195,67,9,pale);dome(c,-3,-196,.65);
      box(c,-6,-264,5,29,"#c59873");oval(c,-4,-273,21,21,null,"#ac825c",2);
      c.save();c.translate(-4,-273);c.rotate(-.60);oval(c,0,0,7,23,null,"#927262",1.5);c.restore();
      oval(c,-4,-273,4,4,"#e9bc79");
    }else{
      const width=style===2?150:96;
      box(c,-width*.5,-91,width,91,wall);poly(c,[[width*.32,-91],[width*.5,-91],[width*.5,0],[width*.32,0]],shade);
      for(let i=0;i<Math.floor(width/22)-1;i++)arch(c,-width*.5+12+i*23,-74,12,27,"#83838a");
      for(let i=0;i<Math.floor(width/37);i++)arch(c,-width*.5+11+i*37,-35,21,35,"#a49797");
      box(c,-width*.52,-94,width*1.04,7,pale);box(c,-width*.51,-42,width*1.02,4,"#d3afa0");
      if(style===2){box(c,-48,-142,96,48,"#f0dcbc");for(let n=-2;n<=2;n++)arch(c,n*17-4,-133,8,19,"#85848b");dome(c,0,-145,1.10)}
      else dome(c,0,-97,.78);
      poly(c,[[-width*.47,-5],[-width*.45,-37]],null,"#b59286");
    }
    c.restore();
  }
  function bridge(c,x,y,count,span,h){
    for(let i=0;i<count;i++){
      const a=x+i*span;path(c,`M${a} ${y}h${span}v${h}h-7v-${h*.42}q0 -${h*.34} -${span*.5-7} -${h*.40}q-${span*.5-7} ${h*.06} -${span*.5-7} ${h*.40}v${h*.42}h-7Z`,"#e8cfb1");
      path(c,`M${a+8} ${y+h}v-${h*.42}Q${a+8} ${y+h*.26} ${a+span/2} ${y+h*.18}`,null,"#a88883",1.3);
      for(let j=1;j<=5;j++){
        const f=j/6,dx=(f-.5)*span*.83,yy=y+h*.17+Math.pow(Math.abs(f-.5)*2,1.75)*h*.30;
        poly(c,[[a+span/2+dx,yy],[a+span/2+dx*1.13,yy-5]],null,"#ab8f84",.75);
      }
      box(c,a-1,y-5,span+2,5,pale);
    }
  }
  function bluff(c,x,y,w,h,rng,far=false){
    const top=[],bot=[];let a=0,e=rng()*12;
    while(a<w){const xx=x+a, yy=y+e;top.push([xx,yy],[Math.min(x+w,xx+12),yy-1]);a+=14+rng()*60;e+=(rng()-.48)*12}
    top.push([x+w,y+e+7]);
    for(let n=top.length-1;n>=0;n--)bot.push([top[n][0]+(rng()-.5)*24,top[n][1]+h+rng()*10]);
    const col=far?"#c39d9f":"#c58472";poly(c,top.concat(bot),col,far?"#ab8796":"#997276");
    const rim=top.map(([xx,yy])=>[xx-4,yy+6]);poly(c,top.concat(rim.reverse()),far?"#d0ada9":"#e6a183",null);
    for(let i=1;i<top.length-1;i+=2){
      const [xx,yy]=top[i],depth=h*(.18+rng()*.7);
      poly(c,[[xx,yy+5],[xx+8,yy+depth*.31],[xx+1,yy+depth*.75],[xx+6,yy+depth],[xx-5,yy+depth*.63]],far?"#b79aa3":"#ac7972",null);
      if(!far)poly(c,[[xx+3,yy+12],[xx+6,yy+depth*.3],[xx+1,yy+depth*.6]],null,"#986c6d",.8);
    }
    if(!far)for(let i=0;i<Math.round(w/6);i++){
      const xx=x+8+rng()*(w-25),yy=y+20+rng()*(h-22);
      poly(c,[[xx,yy],[xx+4+rng()*8,yy-1],[xx+12+rng()*13,yy-1]],null,"#ad7c71",.65);
    }
  }
  function bush(c,x,y,s,seed){
    const rng=seeded(seed);c.save();c.translate(x,y);c.scale(s,s);
    for(let i=0;i<9;i++){
      const xx=(rng()-.5)*28,tip=(rng()-.5)*30,h=7+rng()*18;
      poly(c,[[xx,0],[xx+tip*.4,-h*.53],[xx+tip,-h]],null,"#806d80",.9);
      for(let j=1;j<4;j++){const f=j/4;oval(c,xx+tip*f+(j%2?2:-2),-h*f,3.7,2.2,["#a396af","#c6adc4","#d4b7be"][j%3],null)}
    }c.restore();
  }
  function sunGate(c,x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);
    // Inclined meridian rings and a stepped counterweight on the canal bank.
    const cx=5,cy=-148;
    path(c,"M-100 0L-97 -14L-70 -18L-65 -29L-28 -32L-18 -48H21L34 -30L77 -29L79 -18L98 -14L102 0Z","#d1ab93");
    path(c,"M-17 -30L-11 -151L-5 -168L6 -162L17 -30Z","#eee0bd");
    poly(c,[[2,-158],[8,-160],[17,-31],[6,-31]],"#b5988d");
    for(const rad of [91,95])oval(c,cx,cy,rad,rad,null,rad===95?"#916e65":"#e5bc87",rad===95?3:2);
    c.save();c.translate(cx,cy);c.rotate(-.50);
    oval(c,0,0,42,100,null,"#926f63",4);oval(c,0,0,38,98,null,"#f0cd91",2);
    c.rotate(-.73);oval(c,0,0,50,99,null,"#c39878",2.3);c.restore();
    for(let j=0;j<48;j++){const a=j*Math.PI/24,r=j%4?90:86;
      poly(c,[[cx+Math.cos(a)*r,cy+Math.sin(a)*r],[cx+Math.cos(a)*93,cy+Math.sin(a)*93]],null,"#957967",.8)}
    oval(c,cx,cy,15,15,"#dab37d");oval(c,cx-3,cy-4,6,6,"#f8dca6",null);
    c.restore();
  }
  function station(c,x,y,s,sign){
    c.save();c.translate(x,y);c.scale(s*sign,s);
    // Roof lantern, deeply recessed windows and hanging windsocks.
    path(c,"M-76 0V-164L-70 -172H-26L-23 -177H33L37 -170H64V0Z","#f1d8b5");
    poly(c,[[32,-173],[64,-170],[64,0],[45,0]],"#cab0a4");
    for(let j=0;j<3;j++)arch(c,-61+j*27,-145,16,54,"#ab9999");
    arch(c,-60,-73,52,78,"#b6a09c");arch(c,-60,-70,43,77,"#9b9298");
    for(let row=0;row<7;row++){
      const yy=-155+row*22;poly(c,[[37,yy],[63,yy+1]],null,"#b69b91",.65);
      poly(c,[[row%2?48:53,yy],[row%2?48:53,yy+8]],null,"#b69b91",.6);
    }
    box(c,-79,-173,146,6,pale);box(c,-72,-165,137,3,"#c59c89");
    box(c,-31,-223,58,48,wall);for(let n=0;n<4;n++)arch(c,-26+n*13,-217,7,24,"#958f94");
    dome(c,-2,-224,.65);box(c,-84,-85,153,6,"#f2d6a9");
    poly(c,[[65,-153],[100,-153]],null,line,1.5);
    path(c,"M72 -152 Q86 -148 99 -152 L97 -103 L88 -109 L78 -97Z","#bd887c");
    poly(c,[[84,-136],[89,-141],[94,-136],[89,-129]],null,"#f0cb9f",1);
    c.restore();
  }
  function agave(c,x,y,s,n){
    const rng=seeded(n);c.save();c.translate(x,y);c.scale(s,s);
    for(let i=0;i<13;i++){
      const a=-1.38+i*.215+(rng()-.5)*.20,len=(19+rng()*34)*(1.04-.14*Math.abs(a));
      c.save();c.rotate(a);
      const tip=(rng()-.5)*9,wide=4+rng()*3;
      path(c,`M0 0Q${-wide*1.6} ${-len*.45} ${tip} ${-len}Q${wide*2} ${-len*.54} 1 0Z`,
        ["#a894a7","#bfa7b2","#8e879d","#c4a7aa"][i%4],"#786f84",.85);
      poly(c,[[1,-3],[1,-len*.47],[tip,-len+3]],null,"#dbbdbe",.67);c.restore();
    }c.restore();
  }
  const create=(w,h)=>{const v=document.createElement("canvas");v.width=w;v.height=h;return v};
  const W=3650,H=610,far=create(W,H),mid=create(W,H),R=seeded(415);
  for(const [p,distant] of [[far,true],[mid,false]]){
    const c=p.getContext("2d");c.lineJoin="round";c.lineCap="round";
    if(distant){
      for(let x=-80;x<W;x+=165){const w=175+R()*235;bluff(c,x,260+R()*94,w,220,R,true)}
      for(let x=180;x<W;x+=480+R()*270){
        for(let i=0;i<3;i++)building(c,x+i*34,413,.26+R()*.17,i%3);
      }
    }else{
      const banks=[[-95,394,388],[487,365,290],[1036,417,392],[1640,343,287],[2156,408,420],[2876,356,444],[3480,393,205]];
      for(const [x,y,w] of banks){
        bluff(c,x,y,w,557-y,R);bridge(c,x+w-8,y+21,5,52,560-y);
        for(let j=0;j<21;j++)bush(c,x+R()*w,y+3,.36+R()*.52,Math.floor(R()*10000));
      }
      building(c,98,392,.94,2);building(c,188,396,.50,0);station(c,508,368,.93,-1);
      building(c,706,365,.66,1);sunGate(c,1215,418,1.05);building(c,1385,420,.59,0);
      building(c,1707,348,1.06,1);station(c,1842,345,.72,-1);
      building(c,2250,410,.79,0);station(c,2390,410,1.14,1);sunGate(c,3100,356,.81);
    }
  }
  const sky=create(1800,620),sc=sky.getContext("2d");
  const grad=sc.createLinearGradient(0,0,0,570);
  grad.addColorStop(0,"#8299d4");grad.addColorStop(.50,"#b6c3de");grad.addColorStop(1,"#f3d8be");sc.fillStyle=grad;sc.fillRect(0,0,1800,620);
  oval(sc,1025,149,67,67,"#e6d9cf",null);
  sc.save();sc.beginPath();sc.arc(1025,149,66,0,7);sc.clip();
  for(let n=0;n<34;n++){const x=950+R()*147,y=82+R()*133;path(sc,`M${x} ${y}q8 -4 19 -2`,null,"#d6cdd0",1)}
  sc.restore();oval(sc,960,80,10,10,"#e5d7d0",null);
  for(let i=0;i<8;i++){
    const x=R()*1840-100,y=62+R()*225,s=.55+R()*.9;
    sc.save();sc.translate(x,y);sc.scale(s*(.88+R()*.9),s*(.6+R()*.5));
    path(sc,"M0 8 Q20 6 33 1 Q40 -7 59 -6 Q72 -14 91 -10 Q99 -7 104 -9 Q116 -15 129 -9 Q138 -5 140 -2 Q162 -5 180 0 Q194 -1 208 3 L258 5 Q232 9 177 8 L114 11 Q63 13 0 8Z","#efe5d7",null);
    path(sc,"M29 11 Q95 9 166 11 L203 11 Q103 15 29 11Z","#d7d2d7",null);sc.restore();
  }
  function landscape(c,w,h,cam,ground,unit,t){
    const k=h/720,water=ground+.68*unit,base=water-555*k;
    const lay=(p,f,reflection=false)=>{
      const offset=cam*unit*f+225*k;
      c.save();c.translate(-offset,reflection?water:base);c.scale(k,reflection?-k*.43:k);
      if(reflection)c.drawImage(p,0,-555);else c.drawImage(p,0,0);c.restore();
    };
    const skyScale=Math.max(w/1800,h/720);
    c.drawImage(sky,(w-1800*skyScale)*.47,0,1800*skyScale,620*skyScale);
    lay(far,.18);lay(mid,.42);
    const g=c.createLinearGradient(0,water,0,h);g.addColorStop(0,"#98b7ba");g.addColorStop(.45,sea);g.addColorStop(1,"#62909c");
    c.fillStyle=g;c.fillRect(0,water,w,Math.max(0,h-water));
    c.save();c.beginPath();c.rect(0,water,w,h-water);c.clip();c.globalAlpha=.42;lay(mid,.42,true);c.restore();
    const rng=seeded(330);
    for(let j=0;j<125;j++){
      const f=rng(),x=(rng()*(w+140)+Math.sin(t*.65+j)*8-(cam*unit*.29)%(w+140)+w+140)%(w+140)-70,y=water+(h-water)*f;
      poly(c,[[x,y],[x+(4+f*27)*k,y],[x+(10+f*45)*k,y-.8*k]],null,j%3?"#c4ccbd":"#7999a2",(.5+.48*f)*k);
    }
    for(let j=0;j<5;j++){
      const x=w*.30+j*17*k-cam*unit*.07+Math.sin(t*.17)*19*k,y=base+(213+Math.sin(j*1.8+t*.5)*6)*k;
      path(c,`M${x-5*k} ${y}q${3*k} ${-3*k} ${5*k} 0q${3*k} ${-3*k} ${5*k} ${-2*k}`,null,"#777583",.8*k);
    }
  }
  function forebank(c,w,h,cam,u){
    // An intermittent strip along the near shore gives the canal a third depth.
    const k=h/720,shift=cam*u*1.16,step=815*k;
    for(let j=Math.floor((shift-315*k)/step);j<=Math.ceil((w+shift)/step);j++){
      const x=j*step-shift,flip=Math.abs(j)%2?1:-1,rng=seeded(j*821+71);
      c.save();c.translate(x,h+3*k);c.scale(k*flip,k);
      poly(c,[[-158,3],[-142,-4],[-102,-9],[-70,-9],[-56,-17],[-21,-20],[7,-13],[38,-11],[57,-5],[102,2]],"#a58891","#887481",1);
      poly(c,[[-74,-8],[-54,-17],[-21,-19],[-5,-13],[-48,-12]],"#c6a7a3",null);
      agave(c,-32,-13,.73,j+342);agave(c,19,-7,.48,j+837);
      for(let i=0;i<5;i++)bush(c,-80+rng()*129,-3-rng()*5,.52+rng()*.4,Math.floor(rng()*10000));
      c.restore();
    }
  }
  function platform(c,x,y,w,u,seed,kind){
    c.save();c.translate(x,y);c.scale(u/80,u/80);w*=80/u;
    const rng=seeded(seed),h=kind==="ferry"?23:kind==="bridge"?31:134;
    if(kind==="ferry"){
      poly(c,[[-3,0],[w+3,0],[w-7,15],[w-24,26],[18,26]],"#9e7064",line,1.5);
      box(c,-3,-3,w+6,6,"#edc28b");
      for(let a=12;a<w-6;a+=21)box(c,a,7,10,4,"#e2b37d");
      oval(c,w*.5,22,12,5,"#91c4bf",line);c.restore();return;
    }
    c.save();
    const arches=[];
    if(kind==="stone"){
      const count=Math.max(1,Math.floor(w/114)),pitch=w/count,opening=pitch-28;
      const mask=new Path2D();mask.rect(-4,-6,w+8,h+12);
      for(let j=0;j<count;j++){
        const a=j*pitch+14,b=a+opening,mid=(a+b)/2;
        const d=`M${a} ${h+2}V77Q${a} 46 ${mid} 31Q${b} 46 ${b} 77V${h+2}Z`;
        mask.addPath(new Path2D(d));arches.push([a,b,mid]);
      }
      c.clip(mask,"evenodd");
    }
    poly(c,[[0,0],[w,0],[w,h-14],[w-14,h],[12,h],[0,h-7]],kind==="bridge"?"#c18a6f":"#caa98f",line,1.25);
    if(kind==="bridge"){
      for(let xx=7;xx<w-8;xx+=40){poly(c,[[xx,7],[Math.min(w-5,xx+19),25],[Math.min(w-4,xx+36),7]],null,"#785e61",3)}
    }else{
      let sx=-18;
      for(let row=0;row<4;row++){
        const yy=13+row*32;sx=-(row%2?31:7);
        while(sx<w){const ww=36+rng()*39,x0=Math.max(0,sx),x1=Math.min(w,sx+ww);
          if(x1>x0){poly(c,[[x0,yy],[x1,yy+(rng()-.5)*1.2],[x1,yy+30],[x0,yy+30]],["#dbc0a1","#d9b69a","#d3b59b","#e0c3a1","#cfac94"][Math.floor(rng()*5)],"#ad8e81",.85);
          if(ww>44&&rng()<.29)poly(c,[[x0+5,yy+4],[x0+13,yy+5],[x0+17,yy+8]],null,"#b39988",.7)}sx+=ww;
        }
      }
    }
    c.restore();
    for(const [a,b,mid] of arches){
      path(c,`M${a-4} ${h-3}V75Q${a-4} 41 ${mid} 25Q${b+4} 41 ${b+4} 75V${h-3}L${b} ${h-3}V77Q${b} 46 ${mid} 31Q${a} 46 ${a} 77V${h-3}Z`,"#d5b295","#927d78",.9);
      for(const dir of [-1,1]){
        for(let j=0;j<3;j++){const f=.25+j*.22,xx=mid+dir*(b-mid)*f,yy=31+Math.pow(f,1.55)*36;
          poly(c,[[xx,yy-3],[xx+dir*3,yy-9]],null,"#9f8277",.85)}
      }
    }
    box(c,-2,0,w+4,8,kind==="bridge"?"#ecd2a6":"#f6dfb1");box(c,-1,8,w+2,4,"#b79883");
    for(let xx=18;xx<w;xx+=33+rng()*36)poly(c,[[xx,0],[xx-3,4],[xx-2,7]],null,"#ae927e",.9);
    if(kind==="stone"){
      for(const frac of [.16,.53,.84])if(w>130)bush(c,w*frac,0,.34+rng()*.27,seed+Math.floor(frac*100));
      if(w>300)agave(c,w*.74,0,.41,seed*61);
    }
    c.restore();
  }
  return {landscape,forebank,platform,poly,oval,box,path,bush};
})();
