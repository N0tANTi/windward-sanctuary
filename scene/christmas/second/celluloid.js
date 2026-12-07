const negativeCache=[];
function negative(index){
  const im=images[index];
  if(negativeCache[index]?.im===im)return negativeCache[index].tex;
  const tex=document.createElement('canvas');tex.width=696;tex.height=432;
  const d=tex.getContext('2d'),w=tex.width,h=tex.height;
  d.fillStyle='#251a1d';d.fillRect(0,0,w,h);
  d.fillStyle='#784938';d.fillRect(0,5,w,2);d.fillRect(0,h-7,w,2);
  d.fillStyle='#e25932';d.fillRect(0,11,w,1.7);
  if(im){
    const sc=Math.min((w-28)/im.width,(h-102)/im.height),iw=im.width*sc,ih=im.height*sc;
    d.fillStyle='#100f12';d.fillRect(10,49,w-20,h-98);d.drawImage(im,(w-iw)/2,(h-ih)/2,iw,ih);
  }
  d.font='bold 11px Consolas';d.fillStyle='#e3b07d';
  d.fillText('DEC  24',15,45);d.fillText('59'+['A','B','C'][index],w-75,45);
  d.font='bold 10px Consolas';d.fillText('25  ►',23,h-34);
  d.globalCompositeOperation='destination-out';
  for(let x=17;x<w;x+=53){
    for(let y of [17,h-30]){d.beginPath();d.roundRect(x,y,18,12,2.1);d.fill()}
  }
  negativeCache[index]={im,tex};return tex;
}
function stripPoint(s,v,o){
  const k=s-o.focus,theta=k*1.15+o.twist;
  const bend=Math.tanh(k*1.3);
  const twist=bend*(.67+.26*Math.cos(theta))+o.spin*Math.exp(-k*k*.52);
  let x=k*382;
  let y=42*Math.sin(k*1.35+o.phase*.37)-31*Math.sin(o.phase*.37)+v*118*Math.cos(twist)*o.width;
  let z=-65*k*k+35*Math.sin(k*1.7)+v*118*Math.sin(twist)*o.width;
  if(o.wrap>0){
    const q=Math.max(0,Math.abs(k)-.48),sign=Math.sign(k),a=Math.min(q,2.2)*1.6;
    const fold=o.wrap*ramp(q,0,.64);
    x=lerp(x,sign*(183+Math.sin(a)*153+Math.max(0,q-1.8)*198),fold);
    y=lerp(y,56*Math.sin(a*1.6)*sign+v*114*Math.cos(a*.79)+96*q*q,fold);
    z=lerp(z,153*(1-Math.cos(a))+v*114*Math.sin(a*.79)*sign,fold);
  }
  const depth=790/(790-z);
  const xx=x*depth,yy=y*depth;
  let a=o.roll;
  let X=o.x+o.scale*(xx*Math.cos(a)-yy*Math.sin(a)),Y=o.y+o.scale*(xx*Math.sin(a)+yy*Math.cos(a));
  if(o.grip){
    const spread=ramp(o.grip.x-X,-2,170);
    Y=lerp(o.grip.y,Y,spread);
  }
  if(o.coil>0){
    const q=(s+3.5)/9,r=6+148*Math.pow(Math.max(0,q),.93),phi=TAU*(q*4.4)-o.phase*.32;
    const depthZ=Math.sin(phi)*r;
    const px=320+(r*Math.cos(phi)+v*3.5*Math.cos(phi))*630/(630-depthZ);
    const py=224+(-141+q*272+v*(6+16*q))*630/(630-depthZ);
    // Interpolate projected material points; the perforations track the turn.
    X=lerp(X,px,o.coil);Y=lerp(Y,py,o.coil);z=lerp(z,depthZ,o.coil);
  }
  return [X,Y,z];
}
function filmStrip(o){
  const panels=[];
  for(let cell=-3;cell<=5;cell++){
    const tex=negative((cell%3+3)%3),n=24;
    for(let j=0;j<n;j++){
      const s=cell-.5+j/n,t=cell-.5+(j+1)/n;
      const a=stripPoint(s,-1,o),b=stripPoint(t,-1,o),c=stripPoint(t,1,o),d=stripPoint(s,1,o);
      if(Math.max(a[0],b[0],c[0],d[0])<0||Math.min(a[0],b[0],c[0],d[0])>W)continue;
      panels.push({a,b,c,d,z:(a[2]+c[2])/2,j,n,tex});
    }
  }
  panels.sort((a,b)=>a.z-b.z);
  for(const {a,b,c,d,j,n,tex} of panels){
    // Average the two cross-sections to avoid a step at an angled perforation.
    const dx=((b[0]+c[0])-(a[0]+d[0]))*.5,dy=((b[1]+c[1])-(a[1]+d[1]))*.5;
    const vx=d[0]-a[0],vy=d[1]-a[1],sx=j*tex.width/n,sw=tex.width/n;
    if(Math.abs(dx*vy-dy*vx)<.08)continue;
    ctx.save();ctx.transform(dx/(sw||1),dy/(sw||1),vx/tex.height,vy/tex.height,a[0],a[1]);
    ctx.drawImage(tex,sx,0,sw,tex.height,-.3,0,sw+.62,tex.height);ctx.restore();
    const shine=Math.min(.59,Math.abs(d[0]-a[0])/(Math.abs(vy)+35)*.27+Math.max(0,(b[1]-a[1])*.014));
    ctx.strokeStyle='rgba(255,203,146,'+(.31+shine)+')';ctx.lineWidth=o.coil>.7?1.1:.65;
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
    ctx.strokeStyle='rgba(179,64,41,.54)';ctx.beginPath();ctx.moveTo(d[0],d[1]);ctx.lineTo(c[0],c[1]);ctx.stroke();
  }
}
