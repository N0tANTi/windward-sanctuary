const pathAngle=.44, waterY=.72, endR=3.23
const lamps=[polar(2.98,-1.02,.78), polar(2.98,2.12,.78)]
const posts=[-2.17,3.05,1.04].map(a=>polar(2.92,a,.78))
const stone=[0xcbb477,0xd7bc77,0xb49c63,0xbfa469,0xd2b779]
const old=[0x898758,0xa39b69,0x8b8867,0x88865c,0xaca16c,0x99956b]
// Autumn palette; the shader turns it to spring as the wave from the spring passes.
const greens=[0xb89a3a,0xa88a34,0xc9a84a,0x9a8a3a,0xb0a040,0x8f7a30]
const forest=[0xc8553a,0xd9773f,0xe0a040,0xb8472f,0xd4a23a,0xa8642f,0x8a9a3a]
const litter=[0xc8553a,0xd9773f,0xe0a040,0xb8472f,0xd4a23a,0x9a5a2a]
const petals=[[0xfff1f5,0xf48fb0],[0xffd3e0,0xee6f9c],[0xffffff,0xf7a8c2],[0xffb7cd,0xe85f92]]
// A five-petal flower facing along n: rounded, notched petals that cup upward and a gold heart.
// The shader hides it until the spring wave arrives.
function flower(p,n,size,pal){
 kind=BLOSSOM
 const u=unit(cross(n,abs(n[1])<.9?Y:X)),v=cross(n,u),mid=lerp(color(pal[1]),color(pal[0]),.55)
 for(let j=0;j<5;j++){
   const a=j*TAU/5+.5*rand(),d=add(mul(u,cos(a)),mul(v,sin(a))),w=cross(n,d)
   const at=(along,across,lift)=>add(p,add(add(mul(d,size*along),mul(w,size*across)),mul(n,size*lift)))
   const m1=at(.52,.37,.1),m2=at(.52,-.37,.1),t1=at(.95,.2,.3),t2=at(.95,-.2,.3),notch=at(.8,0,.27)
   tri(p,m1,m2,pal[1],mid,mid);tri(m1,t1,notch,mid,pal[0],pal[0]);tri(m1,notch,m2,mid,pal[0],pal[0]);tri(m2,notch,t2,mid,pal[0],pal[0])
 }
 const c=add(p,mul(n,size*.14))
 tri(c,add(c,mul(u,size*.17)),add(c,mul(v,size*.17)),0xffd86b,0xfff0a8,0xfff0a8)
 tri(c,add(c,mul(v,-size*.17)),add(c,mul(u,-size*.17)),0xffd86b,0xfff0a8,0xfff0a8)
}
function floorY(x,z){
 const r=hypot(x,z),p=rot([x,0,z],-pathAngle)
 if(abs(p[0])<.87 && p[2]>3.14)
   return clamp(.79-.095*Math.floor((p[2]-3.14)/.316),.035,.79)
 return r<=3.4?.78:r<4.2?.48:r<5.15?.22:.025
}
// Each outline is chamfered both horizontally and vertically.
function slab(poly,bot,top,c,bevel=.045){
 const mid=mul(poly.reduce(add),1/poly.length)
 const cut=[]
 for(let i=0;i<poly.length;i++){
   for(const j of [-1,1])cut.push(lerp(poly[i],poly[(i+j+poly.length)%poly.length],rr(.026,.122)))
 }
 const rim=cut.map(q=>[q[0],top-bevel*rr(.45,1.75),q[2]])
 const low=cut.map(q=>[q[0],bot,q[2]])
 const face=cut.map(q=>add([q[0],top+rr(-.15,.15)*bevel,q[2]],mul(unit(sub(mid,q)),bevel*rr(.4,1.5))))
 bridge(low,rim,mul(color(c),.69),c);bridge(rim,face,c);cap(face,c)
}
function block(x,z,w,l,a,bot,top,c,b){
 const poly=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>add([x,0,z],rot([w*i/2,0,l*j/2],a)))
 slab(poly,bot,top,c,b)
}
function rocks(p,w,l,h,c,n=6){
 const a=rr(0,TAU),d=[rr(-.25,.25)*w,0,rr(-.25,.25)*l]
 const poly=seq(n,(_,t)=>[w*sin(TAU*t+a)*rr(.85,1.14),0,l*cos(TAU*t+a)*rr(.85,1.1)])
 const lo=poly.map(q=>add(p,q)),rim=poly.map(q=>add(add(p,d),shift(mul(q,rr(.78,1.06)),0,h*rr(.58,.92),0)))
 const top=rim.map(q=>{q=lerp(p,q,rr(.54,.91));q[1]=p[1]+h*rr(.9,1);return q})
 bridge(lo,rim,mul(color(c),.61),c);bridge(rim,top,c);cap(top,c)
}
function column(p,r,h){
 const col=pick(old)
 rod(p,shift(p,0,.12,0),r*1.2,r*1.15,col,10)
 let m=Math.ceil(h/.64)
 for(let i=0;i<m;i++)rod(shift(p,0,i*h/m,0),shift(p,rr(-.03,.03),(i+1)*h/m-.011,0),r,r*.99,col,10)
 if(h>1.5){
   rod(shift(p,0,h-.15,0),shift(p,0,h+.05,0),r*1.02,r*1.29,col,10)
   block(p[0],p[2],r*2.6,r*2.6,.37,h,h+.24,col)
 }
}
function ivy(p,a,len){
 kind=PLANT
 let last=p
 for(let k=0;k<len;k++){
   const q=add(last,rot([.08*sin(.72*k),-.13,.009],a))
   rod(last,q,.018,.017,0x516332,4)
   leaf(q,add(q,rot([.19*(k%2?1:-1),-.22,.13],a)),.12,pick(greens))
   last=q
 }
 kind=STONE
}
function architecture(){
 kind=EARTH;cap(ring([0,0,0],X,Z,32,32,40),0x7d6a44)
 kind=STONE
 for(const [inner,outer,y,n,pal] of [[2.50,2.7,.79,23,stone],[2.7,3.4,.78,19,stone],[3.4,4.2,.48,23,old],[4.2,5.15,.22,26,stone]]){
   const knots=seq(n,(_,t)=>TAU*(t+rr(-.18,.18)/n))
   for(let i=0;i<n;i++){
     const a=knots[i]+.002,b=(knots[i+1]??knots[0]+TAU)-.002
     slab([polar(inner,a),polar(inner,(a+b)*.5),polar(inner,b),polar(outer,b),polar(outer,(a+b)*.5),polar(outer,a)],-.08,y+rr(-.013,.01),pick(pal),.029)
   }
 }
 // Solid treads bridge the three terraces.
 for(let i=0;i<8;i++){
   const r=3.14+.316*(i+.5),y=.797-i*.095,s=rr(-.36,.36)
   for(const [u,v] of [[-.875,s],[s,.875]]){
     const [x,,z]=rot([(u+v)/2,0,r],pathAngle)
     block(x,z,v-u-.012,.323,pathAngle,0,y,pick(i<2?stone:old),.02)
   }
 }
 for(const k of [-1,1])for(const r of [3.35,4.68]){
   const [x,,z]=rot([.9*k,0,r],pathAngle)
   block(x,z,.19,.25,pathAngle,0,1.1-(r-3.35)*.35,pick(old))
 }
 for(let i=0;i<13;i++){
   const [x,,z]=polar(5.97+.57*i,pathAngle+.024*sin(i*.8))
   block(x,z,rr(.8,1.57),rr(.42,.57),rr(.24,.68),-.065,.05,pick(stone))
 }
 for(const p of posts){
   block(p[0],p[2],.43,.44,atan2(p[0],p[2]),.77,1.24,pick(old))
   ball(shift(p,0,.5,0),.239,.18,.24,0xb9a661)
 }
 for(const p of lamps){
   kind=BRASS
   sweep([0,.09,.53,.62,.75,.79].map(y=>shift(p,0,y,0)),[.25,.22,.18,.30,.4,.4],0,14,X,[0x483735,0x54453b,0x52372c,0x7e3320,0xc05431,0xffab4d])
   rod(shift(p,0,.785,0),shift(p,0,.8,0),.34,.34,0xf07336,14)
 }
 kind=STONE
 ;[-.19,-1.23,-2.21,3.10,2.38,1.85,1.02].forEach((a,i)=>{
   const p=polar(5.53,a)
   screenRoot=p
   column(p,.29,[.84,1.22,1.43,.98,.89,2.31,1.35][i])
 })
 screenRoot=null
 // Broken outer enclosure and overgrown gate.
 for(let i=0;i<37;i++){
   const a=TAU*i/37
   if(abs(a-pathAngle)<.24 || abs(a-3.12)<.21)continue
   const r=rr(7.25,8.4),p=polar(r,a),h=rr(2.25,6.4)
   screenRoot=p
   rocks(p,rr(.86,1.6),rr(.84,1.5),h,pick(old))
   if(i%3)ivy(polar(r-1,a,h*.91),a+PI,Math.floor(rr(7,19)))
 }
 screenRoot=[0,0,-7.5]
 block(0,-7.98,3.25,.76,.02,0,4.6,0x535642)
 for(const k of [-1,1]){
   for(let i=0;i<4;i++)block(k*1.57,-7.2,.67,1,.03,i,i+.99,pick(old))
   ivy([k*1.24,4.23,-6.59],0,13)
 }
 block(0,-7.24,4.3,1.2,.02,4,4.7,pick(old))
 screenRoot=null
 for(let i=0;i<460;i++){
   const p=polar(rr(5.8,18),rr(0,TAU))
   if(onPath(p,1.25))continue
   const s=rr(.12,.74)
   rocks(p,s,s*rr(.7,1.3),s*rr(.6,2.7),pick(old))
 }
 kind=WATER;cap(ring([0,waterY,0],X,Z,2.525,2.525,96),0x51829c)
}
function onPath(p,w){
 const v=rot(p,-pathAngle)
 return abs(v[0])<w && v[2]>3
}
function crown(p,s,pal,n=0){
 kind=PLANT
 const c=pick(pal)
 ball(p,s*.86,s*.58,s*.84,c,rr(0,6),7,4)
 for(let j=0;j<46;j++){
   const a=rr(0,TAU),f=rr(-.52,1.53),q=add(p,polar(s*.72*cos(f),a,s*.53*sin(f)))
   leaf(q,add(q,polar(s*rr(.25,.61),a+rr(-1,1),s*rr(-.24,.33))),s*rr(.1,.23),rand()<.62?c:pick(pal),.09)
 }
 // Blossom clusters sit on the sunlit top and sides of the crown.
 if(n){
   const pal2=pick(petals)
   for(let j=0;j<n;j++){
     const a=rr(0,TAU),f=rr(.05,1.5),d=polar(cos(f),a,sin(f))
     const q=add(p,[d[0]*s*.8,d[1]*s*.56,d[2]*s*.8])
     for(let k=0;k<2;k++){
       const o=add(q,[rr(-1,1)*s*.16,rr(-.4,1)*s*.1,rr(-1,1)*s*.16])
       flower(o,unit(add(d,[rr(-.5,.5),rr(0,.5),rr(-.5,.5)])),s*rr(.14,.25),rand()<.7?pal2:pick(petals))
     }
   }
 }
}
function forestMesh(){
 for(let i=0;i<75;i++){
   let a=TAU*i/75,r=rr(10,21)
   if(i===0){a=1.23;r=11.35}
   if(i===1){a=-1.13;r=10.8}
   const p=polar(r,a),w=rr(.42,1.0),h=rr(6,13)
   const q=shift(p,rr(-1,1),h*.46,rr(-1,1)),t=shift(p,rr(-2,2),h,rr(-2,2))
   screenRoot=p
   kind=BARK
   sweep([p,lerp(p,q,.36),q,t],[w*1.66,w,w*.8,w*.47],0x634332,9)
   for(let j=0;j<5;j++){
     const d=TAU*j/5
     sweep([lerp(p,q,.44),add(p,polar(w*1.23,d,.31)),add(p,polar(w*2.9,d))],[.29,.42,.04],0x603f32,6)
     const b=add(q,polar(rr(1.5,3.5),d,rr(1.5,3.5)))
     rod(q,b,.28,.08,0x49342b)
     crown(b,rr(1,1.93),forest,9);kind=BARK
   }
 }
 screenRoot=null
 for(let i=0;i<460;i++){
   const p=polar(rr(6.36,17.8),rr(0,TAU)),s=rr(.36,1.03)
   if(onPath(p,1.35))continue
   crown(shift(p,0,s*rr(.45,1.12),0),s,forest,4)
 }
 // Fern pinnae and ground rosettes break up the shrub silhouettes.
 for(let i=0;i<156;i++){
   const p=polar(rr(5.65,11),rr(0,TAU),.05)
   if(onPath(p,1.05))continue
   for(let j=0;j<9;j++){
     const a=j*2.399+i,s=rr(.4,.98),c=pick(greens)
     const at=t=>add(p,polar(s*t,a,s*(1.72*t-1.38*t*t)))
     if(i%3)leaf(p,at(1),s*.13,c,.4)
     else for(let k=0;k<10;k++){
       const q=at(k/10),w=s*.19*sin(PI*(k+1)/11)
       leaf(q,at((k+1)/10),.014,c)
       for(const e of [-1,1])leaf(q,add(q,polar(w,a+e*1.03,.03)),w*.19,c)
     }
   }
 }
 kind=GRASS
 for(let i=0;i<4600;i++){
   const p=polar(rr(5.05,12),rr(0,TAU))
   if(onPath(p,.87))continue
   const h=rr(.14,.51),c=pick(greens)
   for(let j=0;j<9;j++){
     const a=rr(0,TAU),q=add(p,polar(rr(0,.2),a)),w=polar(rr(.023,.045),a+1.5)
     tri(sub(q,w),add(q,w),add(q,polar(.075,a,h*rr(.51,1.2))),0x5a4626,0x6e5630,c)
   }
 }
 // Fallen leaves lie on the grass, the path and the terraces.
 kind=LEAF
 for(let i=0;i<620;i++){
   const p=polar(rr(2.8,12),rr(0,TAU))
   if(hypot(p[0],p[2])<2.8)continue
   p[1]=floorY(p[0],p[2])+.012
   const a=rr(0,TAU),s=rr(.07,.13)
   leaf(p,add(p,polar(s*1.7,a,.004)),s*.62,pick(litter),.02)
 }
 // Wildflowers open with the spring.
 for(let i=0;i<340;i++){
   const p=polar(rr(5.25,12),rr(0,TAU),.03)
   if(onPath(p,.95))continue
   const s=rr(.07,.13),pal=pick([[0xffffff,0xffd86b],[0xffe27a,0xff9a3c],[0xffa6c9,0xffe27a],[0xc9a6ff,0xfff0a8],[0xff8fb4,0xfff0a8]])
   for(let j=0;j<3;j++)flower(add(p,polar(s*.6,j*2.1+i,.02)),unit([rr(-.3,.3),1,rr(-.3,.3)]),s,pal)
 }
}
