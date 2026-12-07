const images=[null,null,null];
const IVORY='#eeeae1',NIGHT='#111315',CHERRY='#e43637',SILVER='#b9b6a9';
const secBeat=()=>f/10;
const ramp=(x,a,b)=>ease(clamp((x-a)/(b-a)));
function interp(t,keys){
  let i=0;while(i+1<keys.length&&t>=keys[i+1][0])i++;
  const a=keys[i],b=keys[i+1];if(!b)return a.slice(1);
  const k=ramp(t,a[0],b[0]);return a.slice(1).map((v,j)=>lerp(v,b[j+1],k));
}
function textAt(str,x,y,font,col,align='left'){
  ctx.font=font;ctx.fillStyle=col;ctx.textAlign=align;ctx.fillText(str,x,y);
}
function fineLine(x1,y1,x2,y2,color,width=1){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
}
function arc(x,y,r,a,b,col,weight=1,ratio=1,rot=0){
  const p=new Path2D();p.ellipse(x,y,r,r*ratio,rot,a,b);path(col,p,weight);
}
function dateCode(x,y,code,color){
  textAt(code,x,y,'10px Consolas, monospace',color);
}
function needle(x,y,a,span,weight=2){
  local(x,y,a*180/Math.PI,1,1,()=>{
    const p=new Path2D();
    p.moveTo(-span*.19,-weight*.44);p.lineTo(span*.83,-weight);
    p.lineTo(span,0);p.lineTo(span*.83,weight*.68);p.lineTo(-span*.19,weight*.44);p.closePath();path(CHERRY,p);
    fineLine(-span*.08,-weight*.3,span*.82,-weight*.5,'#ffbd86',.55);
  });
}
function strike(b,events,decay){
  let k=0;
  for(const at of events){if(at>b)break;k=Math.max(k,Math.exp(-(b-at)*decay))}
  return k;
}
function lightLeaks(b,strength){
  if(strength<.001)return;
  alpha(strength,()=>{
    local(24+Math.sin(b)*140,310,16,1,1,()=>wash(0,0,90,326,'#fbb270','#c44835aa','#a3293600'));
    local(624,127,-18,1,1,()=>wash(0,0,47,235,'#d36b49','#92384380','#71374000'));
  });
}
const WaitInk=[
  [[-16,27],[-2,18],[23,-26],[39,-51],[50,-54],[49,-36],[31,19],[20,53],[27,49],[56,-10],[70,-32],[66,-3],[58,35],[61,46],[82,17],[116,-36],[147,-63]],
  [[111,5],[101,-2],[89,4],[77,21],[77,31],[86,33],[101,20],[113,0],[106,18],[105,26],[112,29],[128,16]],
  [[129,3],[121,17],[119,25],[124,28],[140,17]],[[135,-15],[139,-20]],
  [[142,25],[147,8],[166,-36],[171,-45],[163,-17],[151,15],[151,22],[160,22],[186,8],[208,-5]],
  [[139,-1],[158,-7],[180,-10]]
];
function opener(){
  const b=secBeat();rect(IVORY);
  const punch=1+.11*(1-ramp(b,.10,.8)),zoom=ramp(b,2.9,4);
  local(309-43*zoom,246-9*zoom,-7-7*zoom,punch*(1+zoom*1.2),punch*(1+zoom*1.2),()=>{
    local(-181,8,0,1.87,1.87,()=>{
      const len=[.36,.21,.11,.045,.20,.075];let start=0;
      for(let i=0;i<len.length;i++){
        const t=clamp((.15+.85*ramp(b,-.1,2.02)-start)/len[i]);start+=len[i];
        if(t>0)brush(WaitInk[i],i===3?4.2:7.5,NIGHT,0,t,7+i);
      }
    });
    if(b>1.55){
      const d=ramp(b,1.55,2.4);
      dot(CHERRY,190,16,6.5*d);
      needle(190,16,lerp(-.07,-1.65,zoom),10+129*zoom,2.7);
    }
  });
  alpha(1-zoom,()=>{
    dateCode(34,44,'DEC / 24',NIGHT);
    if(b>1.4)textAt('Midnight can wait.',320,389,'italic 17px Georgia',NIGHT,'center');
  });
}
function dialPose(b){
  const [x,y,r,rx,ry,rz,needleAngle,burst,sink]=interp(b,[
    [4,410,278,392,.78,-.71,.61,1.68,0,0],[4.9,349,242,206,.26,-.25,.18,.12,0,0],
    [6.5,313,237,173,-.14,.10,-.10,-.13,0,0],[7.7,307,227,171,-.24,.27,-.15,-.095,0,0],
    [8.5,301,213,210,-.54,.43,.14,1.47,.14,.05],[9.3,280,218,223,-.83,.57,.16,2.91,.49,.21],
    [11.1,337,240,171,-1.22,.37,-.23,4.72,.82,.65],[11.9,326,231,161,-.89,-.11,.12,5.86,1,.91],
    [12.1,228,254,226,-.56,-.71,.46,6.18,.91,.68],[13.4,210,246,158,-1.14,-.63,.34,7.36,.61,.49],
    [14.05,471,247,204,.66,.54,-.58,8.91,.94,.86],[15.50,454,239,169,.90,.19,-.35,10.61,.58,.44],
    [16.04,301,232,235,.10,-.37,1.37,11.43,1,.94],[17.8,315,241,164,-.53,.27,1.79,13.36,.78,.89],
    [19.12,321,232,185,-.97,.25,2.38,15.52,.95,.98],[20.0,344,218,238,-1.37,.37,2.98,16.47,1,1]]);
  return {x,y,r,rx,ry,rz,needle:needleAngle,burst,sink,phase:(b-4)*.81,hour:-.15,minute:-.085,launch:ramp(b,17.7,20)};
}
function dialEdit(){
  const b=secBeat(),darkShot=b>=13.95&&b<15.9;
  const bg=darkShot?'#0b1014':b>=15.9?'#d9d7c7':IVORY;rect(bg);
  const scale=ramp(b,7.5,11.4),o=dialPose(b);
  o.r*=1+.045*strike(b,window.drumHits.kick,6);
  o.rz+=.030*strike(b,window.drumHits.snare,7);
  if(!darkShot){
    local(o.x+14,lerp(397,335,scale),-8,1,1,()=>wash(0,0,142,23,'#7b74664a','#89857322','#89857300'));
  }else glow(455,244,211,153,'#2d4148');
  if(b>=9){
    const col=darkShot?'#b1a98e6a':'#8d8f7e80';
    for(let j=0;j<6;j++){
      const p=b*1.11+j*.51;
      arc(o.x,o.y,147+j*4,p,p+.40+.13*j,col,.6+j*.06,.30+Math.sin(b+j)*.04,-.4+j*.14);
    }
  }
  clockwork(o);
  if(b<8.3){
    alpha(ramp(b,4.4,5.8)*(1-ramp(b,7.6,8.3)),()=>{dateCode(33,437,'23:59:59',NIGHT);textAt('December 24',603,437,'italic 13px Georgia',NIGHT,'right')});
  }else if(b>=12&&b<17.9){
    const word=b<13.95?'just':b<15.9?'one':'more.';
    const x=b<13.95?495:b<15.9?107:459,y=b<15.9?250:134,age=b-(b<13.95?12:b<15.9?13.95:15.9);
    local(x+19*(1-ramp(age,0,.24)),y,0,1,1,()=>{
      if(!darkShot){ctx.shadowColor=IVORY;ctx.shadowBlur=5}
      textAt(word,0,0,'italic bold '+(word==='more.'?51:60)+'px Georgia',darkShot?IVORY:NIGHT,'center');
    });
  }
  if(b>17.9){
    const v=ramp(b,18.1,19.98);
    for(let j=0;j<9;j++){
      const theta=-.55+j*.015+v*.41,len=230+150*v;
      alpha((.14+.035*(j%3))*v,()=>needle(291+j,216+j*.8,theta,len,1.3));
    }
  }
  if(b>19.12){
    // Match the projected 3D needle to the filmed tip before the hand enters.
    const k=ramp(b,19.12,20),a=o.needle;
    function project(px,py){
      let x=px*Math.cos(a)+py*Math.sin(a)+o.launch*.40,y=-px*Math.sin(a)+py*Math.cos(a),z=.111+.42*o.burst+o.launch*1.02;
      [x,y]=[x*Math.cos(o.rz)-y*Math.sin(o.rz),x*Math.sin(o.rz)+y*Math.cos(o.rz)];
      [y,z]=[y*Math.cos(o.rx)-z*Math.sin(o.rx),y*Math.sin(o.rx)+z*Math.cos(o.rx)];
      [x,z]=[x*Math.cos(o.ry)-z*Math.sin(o.ry),x*Math.sin(o.ry)+z*Math.cos(o.ry)];
      return [o.x+x*o.r*4.2/(4.2-z),o.y-y*o.r*4.2/(4.2-z)];
    }
    const tip=project(0,.848),base=project(0,0),angle=Math.atan2(tip[1]-base[1],tip[0]-base[0]);
    const angleDiff=Math.atan2(Math.sin(-1.85-angle),Math.cos(-1.85-angle));
    const angle2=angle+k*angleDiff,len=lerp(Math.hypot(tip[0]-base[0],tip[1]-base[1]),248,k);
    alpha(k,()=>rect('#0b1013'));
    needle(lerp(tip[0],240,k)-Math.cos(angle2)*len,lerp(tip[1],152,k)-Math.sin(angle2)*len,angle2,len,2.4);
  }
}
function catchPose(b){
  const [x,y,scale,roll,open]=interp(b,[
    [20,598,423,1.05,24,91],[20.7,421,279,1.08,7,73],[21.62,339,221,1.17,-7,55],
    [22.45,315,212,1.19,-13,22],[23,309,211,1.19,-14,0],[24,309,211,1.19,-14,0],
    [24.8,330,209,1.15,-12,0],[26,420,203,1.04,-6,0],[27.5,608,169,.99,2,0],[28.5,797,148,.9,8,18]]);
  return {x,y,size:scale,roll,open};
}
function filmBase(b){
  const [focus,roll,sp,sc,tw]=interp(b,[
    [24,-.93,.15,.6,.77,.2],[28,-.14,-.20,-.43,1.1,-.4],[29.35,0,-.035,.04,1.14,-.2],
    [32.5,.03,-.045,.065,1.16,-.11],[33.4,.15,-.17,-.75,1.23,-.25],[34.7,1.10,.15,.69,1.12,.25],
    [35.7,1.0,.032,.025,1.17,.12],[38.5,1.0,.044,.06,1.17,.06],[39.4,1.13,.16,-.85,1.29,.62],
    [40.56,2.1,-.12,.64,1.12,.1],[41.65,2.0,-.025,.02,1.19,-.08],[45.24,2.02,.026,-.02,1.19,.13],
    [46.6,1.66,.26,1.07,.87,.7],[48.3,1.12,-.27,-.62,.69,-.43],[50.9,.4,-.5,.44,.54,-.4],[53.6,0,0,0,.36,0]]);
  return {x:320,y:232,focus,roll,spin:sp,scale:sc,twist:tw,width:1,phase:b*.52,
    wrap:ramp(b,39,41)*(1-ramp(b,45.4,47.2)),coil:ramp(b,47.9,53.6)};
}
function grab(){
  const b=secBeat(),held=Math.min(b,23),o=catchPose(b);
  rect('#0b1013');
  local(515,333,-30,1,1,()=>wash(0,0,251,131,'#3b222a','#201820','#10111600'));
  const smear=1-ramp(held,20.2,22.85);
  for(let j=0;j<14;j++){
    const a=held*.46+j*.23,r=45+12*j;
    alpha(smear*.48,()=>arc(296,213,r,a,a+.38+.029*j,j%3?'#a59881':'#d9413e',.55+j%3,.78,-.38));
  }
  if(b<24){
    const t=ramp(held,20,22.85),tipX=lerp(240,309,t),tipY=lerp(152,211,t),ang=lerp(-1.85,-.11,t);
    const span=lerp(248,189,t);
    needle(tipX-Math.cos(ang)*span,tipY-Math.sin(ang)*span,ang,span,2.65);
    if(b>=23){
      textAt('hold.',95,292,'italic 21px Georgia','#d5cdb8');
      dot('#ffe7a2',309,211,2.5);
    }
  }else{
    const lift=ramp(b,24,28.2),s=filmBase(b);
    s.width=.013+.987*lift;s.y=lerp(210,232,lift);s.x=lerp(246,320,lift);s.grip=o;
    s.roll=lerp(-.11,s.roll,lift);
    ctx.save();ctx.beginPath();ctx.rect(0,0,Math.min(W,o.x+2),H);ctx.clip();filmStrip(s);ctx.restore();
    if(lift<.86)needle(o.x-128,lerp(221,o.y+4,lift),-.10,129,2.25*(1-lift)+.15);
  }
  pinchHand(o);
}
function contactFilm(){
  const b=secBeat(),o=filmBase(b);rect(NIGHT);
  const fold=ramp(b,46,53);
  local(306,248,-8,1,1,()=>wash(0,0,391,248,'#292c2a','#151a1c','#10121400'));
  lightLeaks(b,(.30*ramp(b,32.6,33.5)*(1-ramp(b,34.7,35.8))+.38*ramp(b,38.5,39.4)*(1-ramp(b,40.5,41.5))+.23*ramp(b,45,46.4)*(1-fold)));
  const project=ramp(b,33.58,34.74)*(1-ramp(b,38.34,39.52));
  if(project>.0001){
    const im=images[1], lampX=85,lampY=455;
    // A second exposure leaves the strip and lands on the wall of the room.
    const width=lerp(276,560,project),height=lerp(177,359,project),cy=lerp(234,207,project);
    const scale=im?Math.min(width/im.width,height/im.height):1;
    const w=im?im.width*scale:width,h=im?im.height*scale:height;
    alpha(project,()=>{
      const beam=ctx.createLinearGradient(lampX,lampY,319,100);
      beam.addColorStop(0,'rgba(234,203,148,.44)');beam.addColorStop(.32,'rgba(196,195,162,.13)');beam.addColorStop(1,'rgba(162,173,160,.02)');
      path(beam,'M'+lampX+' '+lampY+'L'+(320-w/2)+' '+(cy-h/2)+'L'+(320+w/2)+' '+(cy+h/2)+'Z');
      if(im)ctx.drawImage(im,320-w/2,cy-h/2,w,h);
      const pass=ramp(b,33.9,35.35);
      if(pass>0&&pass<1){
        const y=cy-h/2+h*pass;ctx.save();ctx.beginPath();ctx.rect(320-w/2,y,w,cy+h/2-y);ctx.clip();
        ctx.fillStyle='#a68c61';ctx.globalCompositeOperation='difference';ctx.fillRect(320-w/2,cy-h/2,w,h);ctx.restore();
        fineLine(320-w/2,y,320+w/2,y,'#fbedc9',1.8);
      }
      for(let j=0;j<37;j++){
        const u=rand(j+505),q=(rand(j+302)+b*.043)%1;
        const x=lerp(lampX,320-w/2+u*w,q),y=lerp(lampY,cy+h*.40-h*.63*u,q);
        alpha(.40*(1-q),()=>dot('#fff2c7',x,y,.45+.55*rand(j)));
      }
    });
    o.y+=214*project;o.scale*=1-.56*project;o.roll-=.16*project;
  }
  if(b>46&&b<53)o.roll+=.053*strike(b,window.drumHits.snare,6)*(1-o.coil);
  filmStrip(o);
  if(b<46.8){
    const nr=b<34?'A':b<40?'B':'C';
    dateCode(32,439,'59 / '+nr,'#d4cbbb');
    if(b<33)textAt('one second, exposed.',604,439,'italic 13px Georgia','#d4cbbb','right');
  }
  if(o.coil>.33){
    const a=ramp(o.coil,.33,.94);
    alpha(a,()=>{
      for(let j=0;j<48;j++){
        const x=26+rand(271+j)*590,y=(rand(22+j)*412+b*(2+j%3))%415;
        dot(j%4?'#8b8e83':'#ecd7a5',x,y,.33+rand(157+j)*.65);
      }
      const pulse=.8+.2*Math.cos(b*2);
      for(const [start,end,trailing] of [[50.15,53.64,.72],[51.52,55.1,.45]]){
        const travel=clamp((b-start)/(end-start));
        if(travel<=0||travel>=1)continue;
        const pos=5.45-8.9*travel;
        let prev=stripPoint(pos,-1,o);
        glow(prev[0],prev[1],8,8,'#c86c3f');
        for(let j=1;j<=25;j++){
          const next=stripPoint(Math.min(5.49,pos+trailing*j/25),-1,o);
          fineLine(prev[0],prev[1],next[0],next[1],'rgba(255,202,138,'+((1-j/26)*.91)+')',1.5-j/40);
          prev=next;
        }
      }
      glow(320,80,23*pulse,23*pulse,'#a55532');
      star(320,80,6*pulse,12*pulse,b*1.7,'#ffe6a6',.14);
    });
  }
}
function lastSecond(){
  const b=secBeat(),open=ramp(b,56,57.65),drop=ramp(b,60,61.18);
  if(open<1){
    contactFilm();const r=490*open;
    ctx.save();ctx.beginPath();ctx.arc(320,80,r,0,TAU);ctx.clip();
  }
  rect(IVORY);
  const display=(num,offset)=>{
    textAt(num,312,319+offset,'italic 254px Georgia',NIGHT,'center');
  };
  ctx.save();ctx.beginPath();ctx.rect(61,99,519,228);ctx.clip();
  display('60',-242*drop);if(drop>0)display('00',242*(1-drop));ctx.restore();
  if(open<1)ctx.restore();
  if(open>.93){
    textAt(b<60?'23:59:':'00:00:',158,305,'18px Consolas, monospace',NIGHT,'right');
    dot(CHERRY,603,45,4);
    textAt(b<60?'One second for us.':'Merry Christmas.',320,395,'italic 23px Georgia',NIGHT,'center');
    if(b>=60)alpha(ramp(b,60.5,61.8),()=>{fineLine(278,411,362,411,CHERRY,1.3);});
  }
}
window.story={count:640,photoFrames:[304,364,430],saveName:'ONE-MORE-SECOND.html',cuts:[
  [0,opener],[40,dialEdit],[200,grab],[286,contactFilm],[560,lastSecond]]};
