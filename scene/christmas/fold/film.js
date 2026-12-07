const images=[null,null,null];
const beats=()=>f/12;
const INK='#212328',MILK='#f1ebde',BLUE='#263e99',SEA='#cae0d9',RUST='#d33b2b';
function desk(color,gutter=false){
  rect(color);
  if(gutter){
    segments('#c3bbaa',[[20,17],[44,17]],.75);segments('#c3bbaa',[[22,16],[22,34]],.75);
    segments('#c3bbaa',[[594,463],[619,463],[619,445]],.75);
  }
}
function titleSmall(s,x,y,color){spaced(ctx,s,x,y,8,1.35,color)}
function foldShot(){
  const b=beats();desk('#d8d5c9',true);
  const pull=gate(b,.4,3.9), flip=gate(b,3.35,5.15), form=gate(b,5.04,10.65);
  const posX=lerp(317,295,gate(b,5,10)),posY=lerp(235,278,gate(b,5,10));
  const size=lerp(2.02,1.53,pull)-.16*form;
  softShadow(posX+13,338+49*pull,203-60*form,18-8*form,.29);
  const tilt=-.061+.077*pull;
  if(b<5.1){
    const cos=Math.cos(Math.PI*flip);
    local(posX,posY-19*Math.sin(Math.PI*flip),tilt*180/Math.PI,1,1,()=>{
      ctx.transform(cos,Math.sin(flip*Math.PI)*-.12,.03*Math.sin(flip*Math.PI),1,0,0);
      if(cos<0)ctx.scale(-1,1);
      ctx.shadowColor='rgba(34,24,25,.29)';ctx.shadowBlur=9;ctx.shadowOffsetY=4;
      ctx.drawImage(sheet(cos>=0?'front':'back'),-145.5*size,-101*size,291*size,202*size);
      ctx.shadowColor='transparent';
      // A dog-ear lifts ahead of the first fold.
      if(cos>.15){
        const ear=(8+24*gate(b,1,3.5))*(1-flip),ex=145.5*size,ey=-101*size;
        flatPoly('#b9aa90',[[ex-ear,ey],[ex,ey],[ex,ey+ear]]);
        flatPoly('#d54a37',[[ex-ear,ey],[ex-ear*.84,ey+ear*.81],[ex,ey+ear]]);
      }
    });
  }else{
    const life=gate(b,9.6,11.7);
    deer({x:posX,y:posY-Math.sin(life*Math.PI)*9,sc:size,fold:form,
      yaw:-.13*Math.sin(form*Math.PI)-.08*form,rot:tilt*(1-form),nod:.115*Math.sin(life*5),ear:-.09*Math.sin(life*7)});
    if(b>8.9&&b<10.8){
      const a=Math.sin(Math.PI*gate(b,8.9,10.8));
      alpha(a*.68,()=>{for(let j=0;j<3;j++)segments(INK,[[414+j*10,84+j*2],[424+j*12,70+j*5]],1.1)});
    }
  }
  if(b>10.7)alpha(gate(b,10.7,11.15),()=>sceneText('Oh.',467,258,'italic 27px Georgia',INK));
}
function gallop(){
  const b=beats(),age=b-12;desk(BLUE);
  const ink='#efdfb7';
  // Letters are the floor. Each drops after the hoof passes it.
  const speed=91,xDeer=258+20*Math.sin(age*.75);
  ctx.font='900 93px Arial Black, Arial';ctx.textAlign='center';
  const letters='DO NOT FOLD. ';
  for(let j=-2;j<29;j++){
    const ch=letters[(j%letters.length+letters.length)%letters.length],x=67+j*58-age*speed;
    if(x< -100||x>735||ch===' ')continue;
    const since=(xDeer-46-x)/speed;
    const drop=since>0?Math.min(1.5,since):0;
    const kick=drop>0?Math.sin(drop*5)*Math.exp(-drop*2.5):0;
    local(x,374+drop*drop*90-Math.max(0,kick)*18,drop*(j%2?39:-44),1,1,()=>sceneText(ch,0,0,'900 94px Arial Black, Arial',ink,'center'));
  }
  titleSmall('EXPRESS MAIL',32,42,'#e9dbba');
  const phase=age*Math.PI*1.26;
  for(let j=0;j<4;j++){
    const at=age-j*.72,travel=((at%2.4)+2.4)%2.4;
    alpha(.5*(1-travel/2.4),()=>{const x=222-travel*95;segments('#e69175',[[x,310+j%2*11],[x+4,305+j%2*11]],2.4)});
  }
  const leap=Math.max(0,Math.sin(phase))**1.7;
  softShadow(xDeer-8,310,102-23*leap,6,.24);
  deer({x:xDeer,y:238-37*leap,sc:.91,stride:.97,gait:phase,yaw:-.18+.13*Math.cos(age*.8),
    nod:.1*Math.cos(phase)-.1,ear:.06*Math.cos(phase+.7),rot:.067*Math.cos(phase)});
  // The warning's red full stop rolls off the baseline ahead of the animal.
  const dx=497+18*Math.sin(age*2);
  dot('#f07757',dx,304-21*Math.abs(Math.sin(phase+.36)),8.6);
  if(age>4.9){
    const stampIn=gate(age,4.9,5.45),stampOut=gate(age,6.25,7);
    local(451,143-270*(1-stampIn)-245*stampOut,-15,1,1,()=>{
      ctx.strokeStyle='#f4cdac';ctx.lineWidth=2.7;ctx.strokeRect(-104,-25,208,50);
      sceneText('FRAGILE',0,15,'bold 39px Arial', '#f4cdac','center');
    });
  }
}
function inspector(){
  const b=beats(),age=b-19;desk('#f0e4cf');
  const z=gate(b,21.68,23.95);
  ctx.save();ctx.translate(459,219);ctx.scale(1+z*6.3,1+z*6.3);ctx.translate(-459,-219);
  sceneText('HOLD',31,126,'900 97px Arial Black, Arial',INK);
  sceneText('STILL.',34,201,'italic 86px Georgia',INK);
  const pose={x:223,y:421,sc:2.31,yaw:-.095,nod:.03*Math.cos(age*2.3),ear:.065*Math.sin(age*2.4),
    blink:Math.max(0,1-Math.abs(age-1.66)*6)};
  deer(pose);
  const cx=444,cy=228,rr=44+4*Math.sin(age*1.5);
  for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]])segments('#ab3229',[[cx+sx*(rr-8),cy+sy*rr],[cx+sx*rr,cy+sy*rr],[cx+sx*rr,cy+sy*(rr-8)]],1.25);
  ctx.restore();
  if(b>23.50){
    alpha(gate(b,23.5,23.98),()=>rect(MILK));
  }
}
function aperturePhoto(i){
  const im=images[i],aspect=im?im.width/im.height:1.4,maxW=[475,449,457][i],maxH=[310,297,302][i];
  const h=Math.min(maxH,maxW/aspect);return {w:h*aspect,h,im};
}
function foldCorner(x,y,w,h,size,phase){
  const right=x+w/2,bottom=y+h/2,s=size;
  if(s<=1)return;
  ctx.save();ctx.shadowColor='rgba(37,17,18,.35)';ctx.shadowBlur=7;ctx.shadowOffsetX=-4;ctx.shadowOffsetY=-1;
  flatPoly('#c53831',[[right,bottom-s],[right-s*(1.02+.06*phase),bottom-s*.89],[right-s,bottom]]);ctx.restore();
  flatPoly('#f28768',[[right,bottom-s],[right-s*1.02,bottom-s*.89],[right-s*.72,bottom-s*.94]]);
  for(let j=1;j<=4;j++)segments('#d9654e',[[right-.18*s-j*.13*s,bottom-s*.96+j*.02*s],[right-j*.16*s,bottom-.86*s+j*.14*s]],.75);
}
function photoScene(){
  const b=beats(),i=Math.min(2,Math.floor((b-24)/6)),t=b-24-6*i;
  const bg=[MILK,'#d64534','#273940'][i],ink=[INK,'#f9dfb8','#e7debf'][i];
  desk(bg);
  const {w,h,im}=aperturePhoto(i);
  const cx=[315,312,305][i]+(1-gate(t,0,.69))*(i===1?46:-32),cy=239;
  const rot=[-2.2,2.6,-1.2][i]+(1-gate(t,0,.85))*(i%2?5:-5);
  titleSmall(['BY AIR MAIL','IN TRANSIT','SPECIAL DELIVERY'][i],34,44,ink);
  sceneText(['I','II','III'][i],601,46,'italic 19px Georgia',ink,'right');
  local(cx,cy,rot,1,1,()=>{
    const border=11,outerW=w+border*2,outerH=h+border*2;
    ctx.save();ctx.shadowColor='rgba(30,19,18,.30)';ctx.shadowBlur=12;ctx.shadowOffsetY=6;
    rect('#fcf4e4',-outerW/2,-outerH/2,outerW,outerH);ctx.restore();
    if(im)ctx.drawImage(im,-w/2,-h/2,w,h);
    const sx=Math.min(1,w/325,h/205);
    if(i===0){
      ctx.save();ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.clip();
      const p=gate(t,.35,5.25), dx=lerp(-w*.46,w*.46,p),dy=h*.30;
      for(let j=0;j<3;j++){
        const len=p*w*.72;
        segments('#e6e8d6',[[dx-len,dy+10+j*2],[dx-32*sx,dy+4+j*2],[dx,dy+1+j*2]],.7);
      }
      const leap=Math.sin(Math.PI*gate(t,2.1,3.65));
      deer({x:dx,y:dy-27*sx-leap*24*sx,sc:.31*sx,gait:t*2.5,stride:.62,rot:-.12*leap,yaw:.1,nod:-.09});
      ctx.restore();
    }else if(i===1){
      const peek=Math.sin(Math.PI*gate(t,.65,5.4));
      const sc=.48*sx,side=w*.5-106*sx;
      const flap=51*sx+49*sx*peek;
      ctx.save();ctx.beginPath();ctx.rect(-w/2,-h/2,w+border,h+border);ctx.clip();
      deer({x:side,y:h*.5+77*sx-142*sx*peek,sc,gait:t*2.2,stride:.2,yaw:-.15,nod:.14*Math.sin(t*2),ear:-.13*peek});
      ctx.restore();
      foldCorner(0,0,outerW,outerH,flap,peek);
    }else{
      const peek=gate(t,.65,2)*(1-gate(t,3.45,5.35));
      // The muzzle enters the actual photograph from outside the exposure.
      ctx.save();ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.clip();
      const sc=(.67+.08*peek)*sx;
      deer({x:-w/2-131*sc+peek*90*sx,y:h*.22+52*sc,sc,yaw:-.14,nod:-.16+.09*Math.sin(t*2.5),ear:.18*peek});
      ctx.restore();
    }
    if(i!==1)foldCorner(0,0,outerW,outerH,(8+59*gate(t,5.15,6))*sx,1);
  });
  const marks=['01 / 03','02 / 03','03 / 03'];
  spaced(ctx,marks[i],34,448,8,1.2,ink);
  sceneText(['on thin ice.','no deer here.','one more guest.'][i],603,450,'italic 18px Georgia',ink,'right');
  if(i===2&&t>4.86){
    const turn=gate(t,4.86,6),edge=740-980*turn;
    ctx.save();ctx.beginPath();ctx.moveTo(edge,0);ctx.lineTo(840,0);ctx.lineTo(840,H);ctx.lineTo(edge+145,H);ctx.closePath();ctx.clip();
    afterPost();ctx.restore();
    const width=29*Math.sin(Math.PI*turn);
    flatPoly('#b53832',[[edge,0],[edge+width,0],[edge+145+width,H],[edge+145,H]]);
    segments('#f3b69a',[[edge+width,0],[edge+145+width,H]],1.4);
  }
}
function perforation(w,h,step){
  const p=new Path2D();p.rect(-w/2,-h/2,w,h);
  const hole=(x,y)=>{p.moveTo(x+step*.23,y);p.arc(x,y,step*.23,0,Math.PI*2)};
  for(let x=-w/2+step/2;x<w/2;x+=step){hole(x,-h/2);hole(x,h/2)}
  for(let y=-h/2+step/2;y<h/2;y+=step){hole(-w/2,y);hole(w/2,y)}
  return p;
}
function stampArt(b){
  const w=204,h=234,outline=perforation(w,h,14);
  ctx.save();ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.clip();
  ctx.fillStyle='#fff0cc';ctx.fill(outline,'evenodd');ctx.clip(outline,'evenodd');
  rect(BLUE,-w/2+9,-h/2+9,w-18,h-18);
  ctx.lineWidth=.8;ctx.strokeStyle='#ebd69e';ctx.strokeRect(-w/2+14,-h/2+14,w-28,h-28);
  sceneText('25',-79,-57,'italic 38px Georgia','#f4d99a');
  spaced(ctx,'NORTH POLE',-77,88,8.2,2.4,'#f5e0b4');
  sceneText('★',71,-72,'16px Georgia','#f5e0b4','center');
  const settle=gate(b,43.0,46.2);
  if(b<50.62)deer({x:lerp(-156,-11,settle),y:22-27*Math.sin(settle*Math.PI),sc:.63,yaw:-.05,
    stride:(1-settle)*.96,gait:(b-42)*3,nod:-.08+.075*Math.sin(b*2),ear:.07*Math.sin(b*2.5)});
  ctx.restore();
}
function afterPost(){
  const b=beats(),zoom=gate(b,46.2,49.8);
  desk('#e7dfcb');
  const envelopeX=319,envelopeY=247;
  const endW=558,endH=346;
  const finalStamp=[525,141],finalSize=.548;
  const scale=lerp(1.75,finalSize,zoom);
  const x=lerp(319,finalStamp[0],zoom),y=lerp(230,finalStamp[1],zoom);
  ctx.save();ctx.translate(x,y);ctx.scale(scale/finalSize,scale/finalSize);ctx.translate(-finalStamp[0],-finalStamp[1]);
  softShadow(envelopeX+3,envelopeY+endH*.49,endW*.54,16,.27);
  rect(MILK,envelopeX-endW/2,envelopeY-endH/2,endW,endH);
  for(let i=0;i<23;i++){
    const xx=51+i*24;
    flatPoly(i%2?BLUE:RUST,[[xx,79],[xx+10,79],[xx+17,85],[xx+7,85]]);
    flatPoly(i%2?BLUE:RUST,[[xx,409],[xx+10,409],[xx+17,415],[xx+7,415]]);
  }
  spaced(ctx,'VIA AIR MAIL',72,125,9,1.5,BLUE);
  sceneText('Merry',92,244,'italic 66px Georgia',INK);
  sceneText('Christmas.',90,298,'bold 57px Georgia',INK);
  segments('#afaa9e',[[93,318],[361,318]],.75);
  sceneText('With love,',94,343,'italic 17px Georgia',INK);
  ctx.restore();
  local(x,y,-4+4*zoom,scale,scale,()=>stampArt(b));
  if(b>49.7){
    const hit=gate(b,49.7,50.15), recoil=.05*Math.sin((b-50.15)*13)*Math.exp(-Math.max(0,b-50.15)*6);
    alpha(hit,()=>local(462,197,-13,1+(1-hit)*.9+recoil,1+(1-hit)*.9+recoil,()=>{
      postCircle(ctx,0,0,46,'#303c48','FOLDED WITH LOVE',0);
      for(let j=0;j<4;j++){ctx.beginPath();ctx.strokeStyle='#343f49';ctx.lineWidth=1.15;ctx.moveTo(43,-12+j*6);ctx.bezierCurveTo(62,-21+j*6,74,-3+j*6,95,-13+j*6);ctx.stroke()}
    }));
  }
  if(b>=50.62){
    const hop=(from,to,x1,y1,x2,y2,height)=>{
      const t=clamp((b-from)/(to-from));
      return [lerp(x1,x2,t),lerp(y1,y2,t)-4*height*t*(1-t)];
    };
    const [dx,dy]=b<52.28?hop(50.62,52.28,519,153,399,278,66):hop(52.28,54.12,399,278,228,339,70);
    const fold=1-gate(b,54.05,55.13),run=gate(b,50.62,51.0)*(1-gate(b,53.9,54.3));
    if(b>52.28){
      local(399,304,-16,1,1,()=>{dot('#a84336',-2,0,1.7,3.6,-.30);dot('#a84336',2,0,1.7,3.6,.30)});
    }
    const size=.345-.105*gate(b,53.8,55.0);
    if(fold>.001){
      deer({x:dx,y:dy,sc:size,fold,yaw:-.05+3.19*gate(b,50.62,51.35)*(1-gate(b,53.98,55.12)),
        rot:.10*Math.sin((b-50.62)*4.1)*run,gait:(b-50.62)*4.1,stride:run,ear:-.08*run});
    }else{
      local(dx,dy,0,size,size,()=>{
        ctx.drawImage(sheet('back'),-145.5,-101,291,202);
        segments('#a42c2f',[[-145,-100],[0,24],[145,-100]],3);
      });
    }
  }
}
window.story={count:672,photoFrames:[315,385,457],saveName:'DO-NOT-FOLD.html',cuts:[
  [0,foldShot],[144,gallop],[228,inspector],[288,photoScene],[504,afterPost]]};
