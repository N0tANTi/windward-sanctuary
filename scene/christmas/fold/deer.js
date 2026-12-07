const vMix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
const gate=(v,a,b)=>ease(clamp((v-a)/(b-a)));
function rotated(x,y,angle){const c=Math.cos(angle),s=Math.sin(angle);return [c*x-s*y,s*x+c*y]}
function pivot(p,x,y,a){const q=rotated(p[0]-x,p[1]-y,a);return [q[0]+x,q[1]+y,p[2]]}
function deerMesh(gait, stride, nod, ear){
  const triangles=[];
  function tri(a,b,c,tone=.1,mat='ink'){triangles.push({v:[a,b,c],tone,mat})}
  function band(a,b,w1,w2,shade,mat='ink'){
    const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
    const widen=(p,w)=>[p[0]+nx*w,p[1]+ny*w,p[2]];
    const x=widen(a,w1),y=widen(b,w2),u=widen(a,-w1),v=widen(b,-w2);
    tri(x,u,y,shade,mat);tri(u,v,y,shade+.13,mat);
  }
  function fan(outline,mid,shade,mat='ink'){
    for(let i=0;i<outline.length;i++)tri(outline[i],outline[(i+1)%outline.length],mid,shade+[.02,.18,.04,.26,.11,.20,.0,.17][i%8],mat)
  }
  const head=p=>pivot(p,51,-27,nod), crown=p=>head(pivot(p,86,-84,ear));
  // Legs hinge independently at shoulder/hip, knee and fetlock.
  for(const near of [false,true])for(const fore of [false,true]){
    const z=near?14:-14,sign=fore?1:-1;
    const phase=gait+(near?0:2.74)+(fore?0:1.28);
    const stance=(near?.095:-.16)*(fore?1:-1);
    const thigh=(fore?-.20:.40)+stance+(fore?.70:.64)*stride*Math.sin(phase);
    const shin=(fore?.12:-.54)+stride*(fore?.78:-.81)*Math.max(0,Math.cos(phase));
    const hip=[fore?45:-57,fore?2:5,z];
    const joint=(p,len,axis)=>[p[0]+len*Math.sin(axis),p[1]+len*Math.cos(axis),z];
    const knee=joint(hip,39,thigh),fetlock=joint(knee,37,thigh+shin),toe=joint(fetlock,17,thigh+shin*.32-sign*.13);
    const shade=near?.14:.45;
    band(hip,knee,fore?11:15,5.1,shade);band(knee,fetlock,5.5,2.9,shade+.05);
    band(fetlock,toe,3.3,2.5,shade+.12);
    tri([toe[0]-2.8,toe[1]-4,z],[toe[0]+2.5,toe[1]-5,z],[toe[0]+8,toe[1]+2,z],.67,'hoof');
  }
  // The body's ridge, keel and belly are separate planes, like a mountain fold.
  const flank=[[-85,-18],[-71,-34],[-27,-35],[21,-32],[50,-36],[65,-18],[46,8],[15,22],[-42,19],[-70,13]];
  for(const side of [-1,1]){
    const edge=flank.map(([x,y])=>[x,y,side*(y<-25?6:12)]);
    fan(edge,[-18,-5,side*25],side===1?.06:.28);
  }
  for(let i=0;i<flank.length;i++){
    const next=(i+1)%flank.length,a=flank[i],b=flank[next];
    const z=(p)=>p[1]<-25?6:12;
    tri([...a,z(a)],[...b,z(b)],[...a,-z(a)],.20);tri([...b,z(b)],[...b,-z(b)],[...a,-z(a)],.13)
  }
  tri([-70,-22,0],[-100,-43,2],[-84,-6,5],.14);
  tri([-70,-22,0],[-100,-43,2],[-86,-28,10],.03,'bone');
  const neck=[head([39,-27,4]),head([70,-86,4]),head([87,-82,4]),head([90,-61,7]),[59,-8,12],[38,7,14]];
  fan(neck,head([66,-40,19]),.07);
  const outline=[[65,-88],[81,-99],[97,-92],[101,-83],[129,-76],[132,-69],[117,-61],[101,-64],[91,-60],[78,-71]];
  fan(outline.map(([x,y])=>head([x,y,13])),head([95,-78,22]),.02);
  for(const side of [-1,1]){
    const z=side*11;
    const tips=side===1?[[78,-91],[44,-107],[63,-87]]:[[78,-90],[65,-122],[85,-101]];
    const pp=tips.map(([x,y])=>crown([x,y,z]));
    tri(...pp,side===1?.22:.40);tri(pp[0],pp[1],crown([72,-97,z+1]),.02,'bone');
    const ant=(x,y)=>crown([x+(side===1?-2:10),y+(side===1?0:2),z]);
    const mat=side===1?'antler':'ink',k=side===1?.04:.27;
    const stem=[[85,-94],[74,-112],[50,-127],[34,-147],[31,-163]];
    for(let i=0;i<stem.length-1;i++)band(ant(...stem[i]),ant(...stem[i+1]),4.2-i*.7,3.5-i*.88,k,mat);
    for(const [x,y,x2,y2,x3,y3,width] of [[70,-115,77,-135,74,-146,3.6],[52,-126,53,-145,47,-156,3.4],[43,-137,26,-141,15,-154,3],[34,-149,19,-159,16,-174,2.4]]){
      band(ant(x,y),ant(x2,y2),width,width*.52,k+.02,mat);band(ant(x2,y2),ant(x3,y3),width*.62,.22,k,mat);
    }
  }
  const tailY=5*Math.sin(gait+.3)*stride;
  tri([56,-50,17],[61,-58,19],[3,-41+tailY,16],.06,'blue');
  tri([56,-50,17],[3,-41+tailY,16],[-12,-49+tailY,14],.24,'blue');
  tri([51,-48,19],[60,-59,19],[74,-51,19],.06,'blue');
  tri([51,-48,19],[74,-51,19],[68,-45,19],.13,'blue');
  return {triangles,eye:head([96,-83,23]),nose:head([131,-72,18])};
}
function projectPoint(p,o){
  const c=Math.cos(o.yaw),s=Math.sin(o.yaw),x=p[0]*c+p[2]*s,z=-p[0]*s+p[2]*c;
  const pitch=o.pitch??-.12,yy=p[1]*Math.cos(pitch)-z*Math.sin(pitch),zz=p[1]*Math.sin(pitch)+z*Math.cos(pitch);
  const inv=850/(850-zz);
  const [sx,sy]=rotated(x*inv,yy*inv,o.rot??0);
  return [o.x+sx*o.sc,o.y+sy*o.sc,zz];
}
function faceUV(i,total){
  const pairs=Math.ceil(total/2),idx=i>>1,columns=9,row=Math.floor(idx/columns),rows=Math.ceil(pairs/columns);
  const n=Math.min(columns,pairs-columns*row),u=(idx%columns)/n,y=row/rows,w=1/n,h=1/rows;
  return i%2?[[u+w,y],[u+w,y+h],[u,y+h]]:[[u,y],[u+w,y],[u,y+h]];
}
// Sum the projected lengths of intact paper panels around five creases.
// Neighbouring facets use the same function at their shared corners.
function concertina(u,v,amount){
  const panels=6,width=291/panels;
  const angle=gate(amount,0,.56)*1.13;
  let x=0,z=0;
  for(let j=0;j<panels;j++){
    const length=width*clamp(u*panels-j),a=(j%2?1:-1)*angle;
    x+=length*Math.cos(a);z+=length*Math.sin(a);
  }
  const y=(v-.5)*202;
  return [x-145.5*Math.cos(angle),y+z*.36,z+.20*y*Math.sin(angle)];
}
function printFacet(img,uv,pts,tone,material,folded){
  const [a,b,c]=pts, pix=uv.map(([u,v])=>[u*img.width,v*img.height]);
  const [s,t,r]=pix,sx=t[0]-s[0],sy=t[1]-s[1],rx=r[0]-s[0],ry=r[1]-s[1],det=sx*ry-sy*rx;
  const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1];
  if(Math.abs(bx*cy-by*cx)<.03)return;
  const xx=(bx*ry-cx*sy)/det,xy=(cx*sx-bx*rx)/det,yx=(by*ry-cy*sy)/det,yy=(cy*sx-by*rx)/det;
  ctx.save();ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();
  ctx.save();ctx.clip();ctx.transform(xx,yx,xy,yy,a[0]-xx*s[0]-xy*s[1],a[1]-yx*s[0]-yy*s[1]);ctx.drawImage(img,0,0);ctx.restore();
  const solids={antler:'#e7a551',bone:'#f7d9ab',hoof:'#33303a',blue:'#284a85'};
  if(solids[material]){ctx.fillStyle=solids[material];ctx.globalAlpha*=folded;ctx.fill();ctx.globalAlpha/=Math.max(.0001,folded)}
  ctx.fillStyle='rgba(62,13,23,'+(tone*folded)+')';ctx.fill();
  ctx.strokeStyle='rgba(129,45,40,'+(.07+.16*folded)+')';ctx.lineWidth=.48;ctx.lineJoin='round';ctx.stroke();ctx.restore();
}
function deer(opts){
  const o={fold:1,yaw:-.08,stride:0,gait:0,nod:0,ear:0,blink:0,...opts};
  const {triangles,eye,nose}=deerMesh(o.gait,o.stride,o.nod,o.ear);
  const count=triangles.length,img=sheet('back'),faces=[];
  triangles.forEach((face,i)=>{
    const uv=faceUV(i,count);
    const mapped=face.v.map((end,k)=>{
      if(o.fold>=1)return projectPoint(end,o);
      const [u,v]=uv[k],begin=concertina(u,v,o.fold);
      const localFold=gate(o.fold,.26+.13*u+.026*v,.84+.13*u+.026*v);
      const p=vMix(begin,end,localFold);
      const jump=Math.sin(Math.PI*localFold);
      p[2]+=jump*(41*Math.sin(Math.PI*u)+13*Math.cos(Math.PI*4*v));
      p[1]-=jump*(17+13*Math.sin(2*Math.PI*v));
      return projectPoint(p,o);
    });
    const depth=mapped.reduce((sum,p)=>sum+p[2],0)/3;
    const ridge=(Math.floor((uv[0][0]+uv[1][0]+uv[2][0])*2)%2 ? .48 : .04);
    const shade=lerp(ridge,face.tone,gate(o.fold,.4,.82));
    faces.push({uv,mapped,depth,tone:shade,mat:face.mat});
  });
  faces.sort((a,b)=>a.depth-b.depth);
  for(const facet of faces)printFacet(img,facet.uv,facet.mapped,facet.tone,facet.mat,o.fold);
  if(o.fold>.64){
    const k=gate(o.fold,.64,.96),e=projectPoint(eye,o),n=projectPoint(nose,o);
    alpha(k,()=>{
      dot('#ffe6b6',e[0],e[1],3.6*o.sc,(.6+2.9*(1-o.blink))*o.sc);
      dot(blackInk,e[0]+.65*o.sc,e[1],1.8*o.sc,(.36+1.45*(1-o.blink))*o.sc);
      dot('#992335',n[0],n[1]+.5*o.sc,5.5*o.sc,4.4*o.sc);
      dot('#ff7660',n[0]-.8*o.sc,n[1]-.9*o.sc,4.1*o.sc,3.2*o.sc);
      dot('#ffe2bb',n[0]-1.65*o.sc,n[1]-1.9*o.sc,1.2*o.sc);
    });
  }
}
