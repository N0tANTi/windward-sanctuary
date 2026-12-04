// Orthographic tabletop. Geometry and directional shadows share the same projection.
let ca,sa,ce,se,cam,faces
function table(turn,tilt){
  ca=cos(turn);sa=sin(turn);ce=cos(tilt);se=sin(tilt)
  cam=[sa*ce,-ca*ce,se];faces=[]
}
const dot=(a,v)=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2]
const proj=([x,y,z])=>[ca*x+sa*y,se*(sa*x-ca*y)-ce*z]
function surface(points,c){
  const d=points.reduce((s,p)=>s+dot(cam,p)/points.length,0)
  const v=points.flatMap(proj)
  faces.push([d,()=>{
    let ink=Array.isArray(c)?grad(v[0],v[1],v[4],v[5],...c):c
    poly(ink,...v);stroke(ink,.64)
  }])
}
function shadow(points){
  // Project a convex mesh to the plane z = 0 and find its silhouette.
  const pts=points.map(([x,y,z])=>proj([x+z*.91,y-z*.84,0])).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  const chain=p=>{
    const hull=[]
    for(let c of p){
      while(hull.length>1){
        const a=hull.at(-2),b=hull.at(-1)
        if((b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0]))break
        hull.pop()
      }
      hull.push(c)
    }
    return hull
  }
  poly(grad(-245,60,256,390,K,K,D),...chain(pts).flat(),...chain(pts.reverse()).flat())
}
const blocks=[
 [[W,Y],[P,M],[R,K]],[[W,P],[M,R],[D,K]],[[V,D],[D,K],K],
 [[W,W],[Y,J],[J,M]],[[Y,A],[R,M],[K,D]],
 [[W,W],[Y,P],[Y,W,P]],[[W,J],[K,D],[P,M,R]],
 [[W,A],[D,K],[Y,J,R]],[[P,W],[M,D],[D,K,K]]
]
function block(x,y,z,w,h,l,type,a=0,lean=0){
  function rot(i,j,k){
    const r=i*cos(lean)+k*sin(lean)
    return [r*cos(a)-j*sin(a),r*sin(a)+j*cos(a),k*cos(lean)-i*sin(lean)]
  }
  const pts=Array.from({length:8},(_,i)=>{
    const p=rot((i&1?w:-w)/2,(i&2?h:-h)/2,(i&4?l:-l)/2)
    return [p[0]+x,p[1]+y,p[2]+z]
  })
  shadow(pts)
  const colors=blocks[type]
  const set=(ids,c)=>surface(ids.map(i=>pts[i]),c)
  set(dot(cam,rot(0,0,1))>0?[6,7,5,4]:[2,3,1,0],colors[0])
  set(dot(cam,rot(0,1,0))>0?[6,7,3,2]:[4,5,1,0],colors[1])
  set(dot(cam,rot(1,0,0))>0?[5,7,3,1]:[4,6,2,0],colors[2])
}
function roll(x,y,z,r,k){
  let ring=[]
  for(let i=0;i<42;i++){
    const a=i*U/42,u=r*cos(a)*1.59,v=r*sin(a)
    ring.push([x+.737*u+.68*v,y-.68*u+.737*v,z])
  }
  shadow(ring)
  let p=[x,y,z]
  faces.push([dot(cam,p),()=>k===6?glass(...proj(p),r):marble(...proj(p),r,k)])
}
function flush(){
  faces.sort((a,v)=>a[0]-v[0])
  for(let [,op] of faces)op()
}
function keys(t){
  const z=t<4?1.35:1.
  bg(grad(-450,-350,500,325,P,J,Y))
  glow(-423,117,744,M)
  const tip=smooth((t-3.6)/.45)
  table(mix(-.24,.38,tip)+.095*sin(t),mix(.57,.78,tip))
  at(0,118,0,z,()=>{
    const tr=t*2
    for(let j of [1,0]){
      const p=tr+j*.5, y=j?192:-115
      for(let i=-10;i<=10;i++){
        const x=(i-frac(p))*121
        const n=i+floor(p)+20
        let bend=exp(-abs(i-frac(p))*2.9)
        const h=134-(j?24:71)*bend
        block(x,y,h/2,108,261,h,j?(n%3===0?3:2):[3,1,3,0,4,3][n%6])
        if(bend>.49){
          const q=proj([x,y,h])
          faces.push([dot(cam,[x,y,h])+2,()=>oval(...q,60,60*se,W,0,2)])
        }
      }
      const r=j?41:59
      roll(0,y,134-(j?24:71)+r+(j?130:209)*bounce(p),r,j?2:6)
    }
    flush()
    const [x,y]=proj([0,-115,68])
    spray(frac(tr),x,y,204,W)
  })
}
function stillLife(t){
  light(t)
  const s=1+.052*tap+1.45*exp(-5*t)
  at(0,0,0,s,()=>{
    clip(-271,-271,542,542,()=>{
      bg(grad(110,-260,-104,260,W,Y,J,W))
      glow(200*cos(t),163*sin(t),402,P)
      table(-.48+.94*sin(t*.85),.47)
      at(-8,91,0,1,()=>{
        let a=clockStep(t*2)*PI/4
        block(-96,10,85*(abs(cos(a))+abs(sin(a))),169,144,169,3,-.34,a)
        roll(113,-25,75+174*bounce(t),74,6)
        roll(-50,180,31+63*bounce(t*2+.5),31,1)
        flush()
      })
    })
    arrow(295,-246,85+tap*41,PI*1.25)
    at(-296,254,0,1,()=>oval(0,0,13,4,W,.3*t,1.3))
  })
}
