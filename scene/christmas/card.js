const cream='#f3ecdb', pine='#103b32', midnight='#101d1b', berry='#af182d', gold='#d9ab62';
const B=()=>f/12;
function label(s,x,y,font,color,align='left'){
  ctx.font=font;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color;ctx.fillText(s,x,y);
}
function tracked(s,x,y,size,space,color,align='left'){
  ctx.font=size+'px Consolas, monospace';ctx.textAlign='left';ctx.fillStyle=color;
  const widths=[...s].map(ch=>ctx.measureText(ch).width);
  let px=x-(align==='center'?(widths.reduce((a,b)=>a+b,0)+(s.length-1)*space)/2:0);
  [...s].forEach((ch,i)=>{ctx.fillText(ch,px,y);px+=widths[i]+space});
}
function line(color,x1,y1,x2,y2,width=.8){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
}
function background(c){rect(c);}
function stitch(x,y,r,col){
  for(let i=0;i<6;i++){
    const a=i*TAU/6,c=Math.cos(a),s=Math.sin(a);
    line(col,x,y,x+r*c,y+r*s,1.2);
    for(const sign of [-1,1]){
      const t=a+sign*.60;
      line(col,x+.63*r*c,y+.63*r*s,x+.63*r*c+.22*r*Math.cos(t),y+.63*r*s+.22*r*Math.sin(t),1);
    }
  }
}
function foil(x,y,size,rot=0){
  local(x,y,rot,size,size,()=>{
    let pts=Array.from({length:10},(_,i)=>{
      const a=i*Math.PI/5-Math.PI/2,r=i%2?.43:1;return [Math.cos(a)*r, Math.sin(a)*r]});
    for(let i=0;i<10;i++){const a=pts[i],c=pts[(i+1)%10];path(['#f8e5aa','#bd8646','#ffeab5','#d69a4a','#e9bb73'][i%5],
      'M0 0L'+a+'L'+c+'Z')}
  });
}
function sprig(x,y,len,ang,col){
  local(x,y,ang,1,1,()=>{
    ctx.strokeStyle=col;ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(len*.53,-2,len,0);ctx.stroke();
    for(let j=1;j<19;j++){
      const p=j/19,b=9.7*Math.sin(Math.PI*p)**.65+.8;
      for(const side of [-1,1]){
        ctx.beginPath();ctx.moveTo(len*p,-1);ctx.quadraticCurveTo(len*p+3,b*side*.58,len*p+7.6,b*side);ctx.stroke();
      }
    }
  })
}
function stamp(x,y,angle){
  local(x,y,angle,1,1,()=>{
    rect(berry,-31,-39,62,78);
    for(let i=-36;i<39;i+=8){dot(cream,-31,i,2.2);dot(cream,31,i,2.2)}
    for(let i=-27;i<29;i+=8){dot(cream,i,-39,2.2);dot(cream,i,39,2.2)}
    ctx.strokeStyle='#f1c5a2';ctx.lineWidth=.7;ctx.strokeRect(-26,-34,52,68);
    tracked('POST',0,-21,5.8,1.8,cream,'center');
    for(let j=0;j<8;j++){
      const h=4+j*1.65,yy=-10+j*3.7;
      path(cream,'M0 '+(yy-5)+' Q'+(-h*.42)+' '+yy+' '+(-h)+' '+(yy+2)+' Q0 '+yy+' '+h+' '+(yy+2)+'Z')
    }
    rect(cream,-.9,10,1.8,4);label('25',0,28,'bold 10px Georgia',cream,'center');
  })
}
const penStrokes=[
  [[-4,57],[12,36],[34,4],[46,-25],[46,-39],[40,-37],[33,-14],[22,27],[13,63],[21,54],[45,7],[57,-12],[56,3],[48,40],[45,57],[53,52],[87,-2],[110,-33],[143,-43]],
  [[69,41],[87,22],[96,13],[94,21],[84,42],[84,49],[92,49],[108,32]],
  [[101,0],[105,-4]],
  [[101,44],[117,18],[128,10],[133,8],[126,17],[124,25],[128,36],[124,45],[113,49],[107,45],[120,42],[139,29]],
  [[131,39],[150,9],[169,-19],[176,-36],[171,-35],[160,-18],[145,16],[136,45],[149,26],[160,16],[165,17],[158,34],[154,44],[158,47],[174,37],[187,24],[202,13]]
];
function wish(x,y,scale,progress,ink){
  local(x,y,-6,scale,scale,()=>{
    let start=0;const weights=[.43,.14,.04,.16,.23];
    penStrokes.forEach((stroke,i)=>{
      const p=clamp((progress-start)/weights[i]);start+=weights[i];
      if(p>0)brush(stroke,i===2?5:7.7,ink,0,p,i*3);
    });
  });
}
function starscape(b,count,intensity){
  for(let j=0;j<count;j++){
    let x=17+rand(j+58)*606,y=18+rand(j+155)*437;
    const a=(.46+.43*Math.sin(b*.94+j*3.11))*intensity;
    alpha(a,()=>{if(j%7===0)star(x,y,3.2,4,j*11,'#f8d69c',.13);else dot('#e3c397',x,y,.45+rand(j)*.75)});
  }
}
function opener(){
  const b=B();background(cream);
  const lift=ease(clamp((b-6.6)/1.4));
  local(0,-118*lift,0,1,1,()=>{
    stamp(527,99+2*Math.cos(b*.8),9);
    for(let j=0;j<3;j++)path('#c3a690','M515 '+(99+j*4)+' Q530 '+(91+j*4)+' 544 '+(97+j*4)+' T576 '+(94+j*4),.57);
    tracked('DECEMBER 25',57,65,8.5,2.5,pine);
    label('Make a',112,119,'italic 33px Georgia',pine);
    wish(117,240,2.01,.13+.87*ease(clamp(b/4.75)),berry);
    alpha(ease(clamp((b-3.75)/1.2)),()=>{label('What fits inside a wish?',320,382,'italic 17px Georgia',pine,'center')});
    sprig(44,431,54,-20,pine);
  });
  if(b>5.35){alpha(ease(clamp((b-5.35)/1.2)),()=>satin(b));}
}
function darkSection(){
  const b=B(),forest=ease(clamp((b-12.7)/3.2));
  background(b<14?'#152523':pine);
  if(b<14){alpha(forest,()=>background(pine));}
  starscape(b,63,.60+.28*forest);
  if(b<15){
    alpha(1-ease(clamp((b-12.1)/1.8)),()=>{
      tracked('PULL',75,232,10,2.8,cream,'center');line('#b19770',54,243,96,243,.65);
      label('here.',520,243,'italic 30px Georgia',cream);
    });
  }
  if(b>12){
    alpha(forest,()=>{
      const pulse=.88+.12*Math.exp(-((b%2)*3));
      foil(320,64,20*pulse,5*Math.sin(b*.61));
      tracked('A LITTLE',80,226,8.4,2.3,cream,'center');
      label('wonder.',507,235,'italic 23px Georgia',cream);
    });
  }
  carousel(b,false);
  satin(b);
  carousel(b,true);
  if(b<12.7){alpha(1-ease(clamp((b-11.8)/.9)),()=>local(320,221,-10+5*Math.cos(b),1,1,()=>{
    const k=ctx.createLinearGradient(-10,0,11,0);k.addColorStop(0,'#7e1027');k.addColorStop(.4,'#ed5846');k.addColorStop(1,'#9b0b26');
    path(k,'M-12 -9Q-2 -13 9 -10L12 9Q5 13 -10 11Z');
  }));}
  if(b>=15.6){
    let reveal=ease(clamp((b-15.6)/.8))*(1-ease(clamp((b-22)/1.2)));
    for(let j=0;j<7;j++){
      let u=.18+j*.117,p=ribbonPose(b,u);
      if(p[2]<-.4)continue;
      alpha(reveal,()=>{line('#c59c67',p[0],p[1]+4,p[0],p[1]+11);dot(j%2?'#e5b877':'#f5dfbe',p[0],p[1]+14,3.4)});
    }
  }
  if(b>21.8){alpha(ease(clamp((b-21.8)/2)),()=>icon('camera',320,230,27+51*ease(clamp((b-22)/2)),-9+7*Math.cos(b)));}
}
function shutter(){
  const b=B();background(midnight);starscape(b,37,.45);
  const travel=ease(clamp((b-24)/2.3));
  local(320,230,0,1+travel*.32,1+travel*.32,()=>{
    local(-320,-230,0,1,1,()=>satin(b,.72));
    icon('camera',0,0,112+15*Math.sin((b-24)*2),-6+4*Math.cos(b));
  });
  alpha(1-ease(clamp((b-26.3)/1)),()=>label('Hold that thought.',320,410,'italic 18px Georgia',cream,'center'));
  const aperture=ease(clamp((b-26.6)/1.4));
  if(aperture>0){
    let r=aperture*451;
    star(320,230,r,r*.81,-12,cream,.47);
  }
}
const images=[null,null,null];
const poses=[
  {x:273,y:243,rot:-6,w:389,h:288,paper:pine,ink:cream,word:'a place.'},
  {x:378,y:230,rot:5.1,w:377,h:291,paper:'#b72838',ink:cream,word:'a moment.'},
  {x:287,y:234,rot:-3.6,w:348,h:304,paper:'#e5d7bd',ink:pine,word:'a face.'}
];
function photoShape(i,maxW,maxH){
  const im=images[i], ratio=im?im.width/im.height:1.35;
  const height=Math.min(maxH,maxW/ratio);
  return [height*ratio,height];
}
function corners(w,h){
  for(const [x,y,s] of [[-w/2,-h/2,1],[w/2,h/2,-1]]){
    local(x,y,0,s,s,()=>{
      path('#89182b','M-2 29L29 -2L17 -2L-2 17Z');
      line('#ea8b76',-.3,22.5,22.5,-.3,1);
    });
  }
}
function printCard(i,x,y,rot,width,height,scale=1,age=8){
  local(x,y,rot,scale,scale,()=>{
    const [pw,ph]=photoShape(i,width,height), w=pw+22,h=ph+24;
    rect('rgba(7,15,11,.19)',-w/2+5,-h/2+8,w,h);rect('#f9efdc',-w/2,-h/2,w,h);
    if(images[i])ctx.drawImage(images[i],-pw/2,-ph/2,pw,ph);
    if(age<1.3)alpha(.72*(1-ease(clamp(age/1.3))),()=>rect('#fff0d3',-pw/2,-ph/2,pw,ph));
    corners(w,h);
    const tail=1-ease(clamp(age/2.2));
    if(tail>.001){
      for(const side of [-1,1]){
        local(side*w/2,side*h/2,side>0?0:180,tail,tail,()=>{
          const y=18*Math.sin(age*3.1);
          path(berry,'M-11 -1C11 9 22 '+(y+15)+' 46 '+y+'S83 -22 112 -9L104 -16Q77 -28 45 '+(y-4)+'Q23 '+(y+9)+' -2 -9Z');
        });
      }
    }
  });
}
function photos(){
  const b=B(),i=Math.min(2,Math.floor((b-28)/8)), age=b-28-i*8;
  const p=poses[i], odd=i===1;
  background(p.paper);
  const entry=1-Math.exp(-age*3.5)*Math.cos(age*4);
  const leave=ease(clamp((age-7.45)/.55));
  // Place type away from the image and keep the print steady once it lands.
  const atX=odd?92:550;
  if(i===2){
    for(let j=0;j<4;j++)sprig(581-j*4,84+j*8,35+j*3,149+j*8,'#778974');
  }else if(i===0)stitch(530,92,16,'#dccaa3');
  else foil(93,97,16,11+Math.sin(b*.52)*5);
  alpha(ease(clamp(age/.9)),()=>{
    tracked('REMEMBER',atX,205,7.6,1.9,p.ink,'center');
    local(atX,246,odd?-6:4,1,1,()=>label(p.word,0,0,'italic '+(odd?'24':'28')+'px Georgia',p.ink,'center'));
    line(p.ink,atX-14,267,atX+14,267,.65);
  });
  printCard(i,p.x+(1-entry)*(odd?310:-310)+leave*(odd?-38:38),p.y+(1-entry)*55-9*leave,p.rot+(1-entry)*(odd?19:-22)+.55*Math.sin(age*.78),p.w,p.h,1+.014*Math.sin(age*.5),age);
}
function contact(){
  let b=B(),p=ease(clamp((b-52)/1.35));background('#e7dac1');
  alpha(p*.87,()=>path(berry,'M-45 282C24 270 54 209 116 206S235 329 304 276S416 159 499 202S586 294 679 253',3));
  for(let i=0;i<3;i++){
    const key=poses[i];
    let x=[130,321,508][i],y=[259,224,253][i],a=[-11,4,12][i];
    if(i===2){
      x=lerp(key.x,x,p);y=lerp(key.y,y,p);a=lerp(key.rot,a,p);
    }else{y+=46*(1-p);}
    let sc=i===2?lerp(1,.52,p):.52*p;
    if(sc>.001)printCard(i,x,y,a,key.w,key.h,sc);
  }
  alpha(p,()=>label('All of it.',320,404,'italic 22px Georgia',pine,'center'));
}
function finale(){
  const b=B(), t=b-56;background(cream);
  stamp(536,86,9);sprig(93,394,86,-14,pine);sprig(125,386,53,-50,pine);dot(berry,142,377,4.4);dot(berry,150,374,3.2);
  tracked('WITH LOVE',67,87,8.2,2.35,pine);
  const merry=ease(clamp(t/1.30)),mas=ease(clamp((t-.89)/1.35));
  alpha(merry,()=>local(318,216-14*(1-merry),-8,1,1,()=>{
    label('Merry',0,0,'italic 100px Georgia',berry,'center');
  }));
  alpha(mas,()=>local(316,294+13*(1-mas),0,1,1,()=>{
    label('Christmas',0,0,'76px Georgia',pine,'center');
  }));
  const flourish=ease(clamp((t-2)/2.5));
  if(flourish>0){brush([[126,323],[205,325],[296,317],[396,312],[487,320],[521,332],[513,335],[486,330]],2.3,berry,0,flourish,2);}
  if(t>1.35)foil(469,166,11*(.88+.12*Math.cos(t*2)),8*Math.sin(t*.67));
}
window.story={count:768,cuts:[[0,opener],[96,darkSection],[288,shutter],[336,photos],[624,contact],[672,finale]]};
