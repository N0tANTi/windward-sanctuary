// All shapes follow the same ordered length of cloth. Its two selvages roll
// around the tangent, so the underside is visible when the ribbon turns.
const satinCount = 210;
const satinKnots = [
  [-1.35,.77,-.12],[-.88,.61,-.08],[-.67,.27,.16],[-.34,.19,.15],[0,0,.10],
  [-.50,-.48,-.04],[-.98,-.56,-.12],[-.97,-.21,-.18],[-.57,.06,-.1],[0,0,-.02],
  [.49,-.46,-.10],[.90,-.61,-.11],[.98,-.26,-.18],[.59,-.01,-.09],[0,0,.11],
  [.29,.22,.21],[.56,.63,.13],[.91,.81,-.05],[1.18,.57,-.11]];
function smoothPath(knots, u) {
  const pos=Math.min(.999999,Math.max(0,u))*(knots.length-1);
  const i=Math.floor(pos), t=pos-i;
  const [a,b,c,d]=[-1,0,1,2].map(k=>knots[Math.min(knots.length-1,Math.max(0,i+k))]);
  return b.map((v,k)=>.5*(2*v+(c[k]-a[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t*t+(3*v-a[k]-3*c[k]+d[k])*t*t*t));
}
function mixPoint(a,b,k){return a.map((v,i)=>lerp(v,b[i],k));}
function ribbonPose(b,u){
  const w=2*Math.PI*u, tug=Math.exp(-Math.max(0,b-8)*.88)*Math.sin((b-8)*4.4);
  const p=smoothPath(satinKnots,u);
  const stroke=[-80+820*u,316+40*Math.sin(w-.9)+12*Math.sin(w*2.4+b*.44),.1*Math.sin(w),5.5,.15+Math.sin(w*2+b*.39)*.49];
  const bow=[320+p[0]*(177+5*Math.cos(b*.9))+7*Math.sin(w+b*.75),220+p[1]*(145+5*Math.sin(b*.61)) + tug*10*Math.sin(w),
    p[2],14+2.5*Math.sin(w*1.5), .35 + 1.72*Math.sin(w*3.2+.38)+.30*Math.sin(b*.7+w)];
  const turn=u*TAU*3.92 + b*.36, radius=7+132*Math.pow(u,.92);
  const tree=[320+radius*Math.sin(turn),78+u*276+10*u*Math.cos(turn),
    -Math.cos(turn),7+6.5*u,.09+.87*Math.cos(turn)-.14*u];
  const loop=[320+169*Math.cos(w+b*.07),236+111*Math.sin(w+b*.07)+9*Math.sin(w*3+b*.33),
    .5*Math.sin(w),8,.35+1.17*Math.cos(w*1.7+b*.34)];
  if(b<11.9) return mixPoint(stroke,bow,ease(clamp((b-6.4)/2.1)));
  if(b<21.8) return mixPoint(bow,tree,ease(clamp((b-12.3)/3.7)));
  return mixPoint(tree,loop,ease(clamp((b-21.9)/2.5)));
}
function satin(b, scale=1){
  const pts=[];
  for(let i=0;i<=satinCount;i++)pts.push(ribbonPose(b,i/satinCount));
  const rims=pts.map((p,i)=>{
    const a=pts[Math.max(0,i-1)],c=pts[Math.min(satinCount,i+1)];
    const dx=c[0]-a[0],dy=c[1]-a[1],len=Math.hypot(dx,dy)||1;
    const roll=p[4], width=p[3]*(.13+.87*Math.abs(Math.cos(roll)))*scale;
    return {x:p[0],y:p[1],z:p[2],nx:-dy/len*width,ny:dx/len*width,
      light:.50+.36*Math.sin(roll*2.3+dx/len*.95)+.12*Math.cos(i*.037+b*.45),face:Math.cos(roll)>=0};
  });
  // Sorting short strips also resolves front/back occlusion on the spiral tree.
  const spans=rims.slice(0,-1).map((a,i)=>({a,c:rims[i+1],i})).sort((v,w)=>(v.a.z+v.c.z)-(w.a.z+w.c.z));
  const edges=[-1,-.86,-.62,-.18,.48,.82,1];
  const light=[.78,.16,.25,.39,.21,.66];
  for(const {a,c,i} of spans){
    for(let s=0;s<light.length;s++){
      const shine=clamp((a.light*.74+light[s]*.53)*(a.face?1:.72));
      const r=Math.round(85+162*shine), g=Math.round(4+52*shine**2),bl=Math.round(19+43*shine**1.8);
      ctx.fillStyle='rgb('+r+','+g+','+bl+')';
      const lo=edges[s],hi=edges[s+1], slip=.28;
      const dx=c.x-a.x,dy=c.y-a.y,mag=Math.hypot(dx,dy)||1;
      const px=dx/mag*slip,py=dy/mag*slip;
      ctx.beginPath();ctx.moveTo(a.x+lo*a.nx-px,a.y+lo*a.ny-py);
      ctx.lineTo(c.x+lo*c.nx+px,c.y+lo*c.ny+py);ctx.lineTo(c.x+hi*c.nx+px,c.y+hi*c.ny+py);
      ctx.lineTo(a.x+hi*a.nx-px,a.y+hi*a.ny-py);ctx.closePath();ctx.fill();
    }
    if(i%3===0 && a.light>.35) {
      ctx.strokeStyle='rgba(255,191,149,.48)';ctx.lineWidth=.55;
      ctx.beginPath();ctx.moveTo(a.x-.91*a.nx,a.y-.91*a.ny);ctx.lineTo(c.x-.91*c.nx,c.y-.91*c.ny);ctx.stroke();
    }
  }
}
