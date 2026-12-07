const {sin,cos,sqrt,abs,hypot,atan2,min,max,PI,exp}=Math, TAU=2*PI
let seed=10233
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const rr=(a,b)=>a+(b-a)*rand(), pick=a=>a[Math.floor(rand()*a.length)]
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,k)=>a+(b-a)*k
const ease=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k], unit=a=>mul(a,1/(hypot(...a)||1)), lerp=(a,b,k)=>add(a,mul(sub(b,a),k))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const Y=[0,1,0],X=[1,0,0],Z=[0,0,1]
const polar=(r,a,y=0)=>[r*sin(a),y,r*cos(a)], rot=(v,a)=>[cos(a)*v[0]+sin(a)*v[2],v[1],cos(a)*v[2]-sin(a)*v[0]]
const shift=(p,x,y,z)=>add(p,[x,y,z])
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i,i/n))
const colorCache=new Map()
function color(c){
 if(typeof c!=='number')return c
 if(!colorCache.has(c))colorCache.set(c,[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255])
 return colorCache.get(c)
}
// Story beats in seconds after the awakening (omen): question, decision, offering, trial, answer, gift, departure.
const STORY={ask:4.48,look:7.4,ember:8.4,bow:9.8,offer:10.6,give:12.0,trial:12.4,go:14.0,lap:5.4,bloom:19.9,petal:20.9,gift:22.3,vanish:24.4,crouch:26.3,jump:27.3,dive:28.3,title:29.8,end:32.3}
// The extended forepaws break the surface before the chest lands.
STORY.waterTouch=mix(STORY.jump,STORY.dive,.786)
// Progress of the fox's lap of the stone ring, and the moments it clears each water ring.
function lapU(s){
 const u=clamp((s-STORY.go)/STORY.lap), ramp=.115
 if(u<ramp)return u*u/(2*ramp*(1-ramp))
 if(u>1-ramp)return 1-(1-u)**2/(2*ramp*(1-ramp))
 return (u-ramp/2)/(1-ramp)
}
// Rings sit a quarter, a little over half and nearly all the way round, so no leap hides behind the guardian.
STORY.rings=[.25,.58,.92]
STORY.hits=STORY.rings.map(k=>{
 let start=STORY.go,end=start+STORY.lap
 for(let i=0;i<25;i++){const mid=(start+end)/2;if(lapU(mid)<k)start=mid;else end=mid}
 return (start+end)/2
})
// Interleaved triangle soup. Material IDs are shared with paint.js.
const STONE=0,PLANT=1,GRASS=2,BARK=3,WATER=4,FUR=5,GLOW=6,BRASS=7,JADE=8,FLAME=9,EARTH=10,BLOSSOM=11,LEAF=12,SPRAY=13
const WATER_SHEET=14
const LOTUS=15
let screenRoot=null
let kind=STONE, data=new Float32Array(200000), count=0
function vert(p,c,n,along=0,around=0){
 if(count+12>data.length){let d=new Float32Array(data.length*2);d.set(data);data=d}
 data.set(p,count);data.set(n,count+3);data.set(color(c),count+6);data[count+9]=kind
 data[count+10]=screenRoot?.[0]??along;data[count+11]=screenRoot?.[2]??around;count+=12
}
function tri(a,b,c,tint,co2=tint,co3=tint){
 const n=unit(cross(sub(b,a),sub(c,a)))
 vert(a,tint,n);vert(b,co2,n);vert(c,co3,n)
}
function bridge(a,b,c,d=c){
 for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   tri(a[i],b[i],b[j],c,d,d); tri(a[i],b[j],a[j],c,d,c)
 }
}
function cap(r,c){
 const p=mul(r.reduce(add),1/r.length)
 for(let i=0;i<r.length;i++)tri(p,r[i],r[(i+1)%r.length],c)
}
// Keep the broad planes of the rocks. Interpolate normals along the animal's pelt to
// let one continuous band of light travel across its shoulder, face and brush.
function roundedBridge(a,b,na,nb,ca,cb){
 for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   vert(a[i],ca,na[i]);vert(b[i],cb,nb[i]);vert(b[j],cb,nb[j])
   vert(a[i],ca,na[i]);vert(b[j],cb,nb[j]);vert(a[j],ca,na[j])
 }
}
function ring(p,u,v,w,h,n){return seq(n,(_,t)=>add(p,add(mul(u,w*cos(TAU*t)),mul(v,h*sin(TAU*t)))))}
// Parallel transport keeps curved limbs and tails from twisting.
function sweep(pts,radii,c,n=7,axis=null,colors=null){
 let prev,previousNormals
 for(let i=0;i<pts.length;i++){
   const t=unit(sub(pts[min(i+1,pts.length-1)],pts[max(0,i-1)]))
   const b=unit(cross(t,axis|| (abs(t[0])<.85?X:Y)))
   axis=unit(cross(b,t))
   const size=radii[i],cur=ring(pts[i],axis,b,size[0]??size,size[1]??size,n)
   let normals
   if(kind===FUR){
     const next=min(i+1,pts.length-1),last=max(0,i-1)
     const radius=k=>Number(radii[k][0]??radii[k])
     const slope=clamp((radius(next)-radius(last))/max(.008,hypot(...sub(pts[next],pts[last]))),-2,2)
     normals=seq(n,(_,u)=>unit(add(add(mul(axis,cos(TAU*u)/max(.002,Number(size[0]??size))),mul(b,sin(TAU*u)/max(.002,Number(size[1]??size)))),mul(t,-slope/max(.002,radius(i))))))
   }
   if(prev && normals)roundedBridge(prev,cur,previousNormals,normals,colors?colors[i-1]:c,colors?colors[i]:c)
   else if(prev)bridge(prev,cur,colors?colors[i-1]:c,colors?colors[i]:c)
   else cap(cur,colors?colors[i]:c)
   prev=cur;previousNormals=normals
 }
 cap(prev,colors?colors.at(-1):c)
}
const rod=(p,q,r,s,c,n=7)=>sweep([p,q],[r,s],c,n)
function ball(p,w,h,l,c,a=0,n=10,m=6,tilt=0){
 let prev,normals
 const u=rot([cos(tilt),sin(tilt),0],a), v=rot([-sin(tilt),cos(tilt),0],a)
 for(let j=0;j<=m;j++){
   const f=PI*j/m, cur=ring(add(p,mul(v,h*cos(f))),u,polar(1,a),w*sin(f),l*sin(f),n)
   if(kind===FUR){
     const next=seq(n,(_,t)=>unit(add(mul(v,cos(f)/max(.001,h)),add(mul(u,sin(f)*cos(TAU*t)/max(.001,w)),mul(polar(1,a),sin(f)*sin(TAU*t)/max(.001,l))))))
     if(prev)roundedBridge(prev,cur,normals,next,c,c)
     normals=next
   }else if(prev)bridge(prev,cur,c)
   prev=cur
 }
}
function leaf(p,q,w,c,lift=.14,angle=0){
 const s=sub(q,p),side=mul(rot(unit(cross(Y,s)),angle),w)
 const mid=add(lerp(p,q,.46),[0,lift*hypot(...s),0])
 const ridge=shift(mid,0,.28*w,0)
 for(const sign of [1,-1]){
   const edge=add(mid,mul(side,sign))
   tri(p,edge,ridge,c);tri(edge,q,ridge,c)
 }
}
