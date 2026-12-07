/* Cut six dendrites from tapered, pointed prisms. Sample their actual faces for the snow. */
function cutSnowCrystal(cols,rows) {
  const faces=[], areas=[];
  let total=0,seed=19721225;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function triangle(a,b,c){
    const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
    const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const area=Math.hypot(...cross);
    if(area<1e-7)return;
    const normal=cross.map(x=>x/area);
    faces.push({a,b,c,normal});total+=area;areas.push(total);
  }
  function prism(x,y,angle,length,width,height){
    const dx=Math.cos(angle),dy=Math.sin(angle);
    const point=(along,side,z)=>[x+along*dx-side*dy,y+along*dy+side*dx,z];
    const ridge=(along,w,h)=>[point(along,w,0),point(along,w*.23,h),point(along,-w*.44,h*.83),
      point(along,-w,0),point(along,-w*.21,-h*.65),point(along,w*.56,-h*.46)];
    const base=ridge(0,width*.68,height*.74),mid=ridge(length*.39,width,height),neck=ridge(length*.86,width*.64,height*.72);
    for(let i=0;i<6;i++){
      const j=(i+1)%6;
      for(const [a,b] of [[base,mid],[mid,neck]]){triangle(a[i],b[i],b[j]);triangle(a[i],b[j],a[j]);}
      triangle(neck[i],point(length,0,height*.10),neck[j]);
    }
  }
  for(let arm=0;arm<6;arm++){
    const a=arm*Math.PI/3,dx=Math.cos(a),dy=Math.sin(a);
    prism(0,0,a,1.03,.058,.088);
    for(const [root,len,w] of [[.22,.31,.050],[.40,.39,.047],[.60,.29,.036],[.77,.17,.027]]){
      for(const s of [-1,1]){
        const v=a+s*1.037;
        prism(dx*root,dy*root,v,len,w,w*1.15);
        for(const u of [.45,.68]){
          prism(dx*root+Math.cos(v)*len*u,dy*root+Math.sin(v)*len*u,a,len*(1-u)*.72,w*.41,w*.55);
        }
      }
    }
  }
  const branchArea=total,heartStart=faces.length;
  for(let i=0;i<6;i++){
    const a=(i+.5)*Math.PI/3,b=a+Math.PI/3;
    const p=[.22*Math.cos(a),.22*Math.sin(a),.038],q=[.22*Math.cos(b),.22*Math.sin(b),.038];
    triangle(p,q,[.018,-.014,.159]);triangle(q,p,[0,0,-.098]);
  }
  const metal=[];
  faces.forEach(({a,b,c,normal})=>[a,b,c].forEach(p=>metal.push(...p,...normal)));
  const dust=new Float32Array(cols*rows*8);
  // Each sixth of the print peels off one physical dendrite; nearby grains follow the same curl.
  for(let i=0;i<cols*rows;i++){
    const u=(i%cols+.5)/cols,v=(Math.floor(i/cols)+.5)/rows;
    const branch=Math.floor(v*6),along=(u+.16*random())/1.16;
    const pick=(branch+along)*branchArea/6;
    let low=0,high=faces.length-1;
    while(low<high){const mid=(low+high)>>1;if(areas[mid]<pick)low=mid+1;else high=mid;}
    const {a,b,c,normal}=faces[low],r=Math.sqrt(random()),s=random();
    const p=a.map((x,j)=>x*(1-r)+b[j]*r*(1-s)+c[j]*r*s);
    if(random()<.035){
      const heart=faces[heartStart+Math.floor(random()*(faces.length-heartStart))];
      dust.set([...heart.a.map((x,j)=>x*(1-r)+heart.b[j]*r*(1-s)+heart.c[j]*r*s),...heart.normal,random(),random()],i*8);
    }else dust.set([...p,...normal,random(),random()],i*8);
  }
  return {metal:new Float32Array(metal),dust};
}
