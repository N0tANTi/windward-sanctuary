// Coordinates on the paper, before the camera and print passes.
const K='#171423',W='#fff5d9',R='#fe4233',Y='#ffcb20',P='#ff99c3',
      B='#283fe6',T='#36cba3',D='#182588',L='#d7f546'
const colors=[R,P,B,Y,T,K,W]
const {PI,sin,cos,abs,min,max,floor,exp,pow,sqrt}=Math, U=PI*2
let b,air,bass,tap,hit
const frac=x=>x-floor(x),cl=x=>max(0,min(1,x)),out=x=>1-pow(1-cl(x),3)
const mix=(a,v,x)=>a+(v-a)*x, smooth=x=>cl(x)**2*(3-2*cl(x))
const rand=i=>frac(sin(212.19+i*3.7821)*4993.73)
const snap=x=>floor(x)+out(frac(x)*1.75)
function at(x,y,r,s,fn,sy=s){
  ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(s,sy);fn();ctx.restore()
}
function paper(c,w=0){
  if(w){
    ctx.shadowColor='rgba(24,8,36,.48)'
    ctx.shadowOffsetX=w*sheet.width/1800;ctx.shadowOffsetY=w*sheet.width/1280
  }
  ctx.fillStyle=c;ctx.fill()
  ctx.shadowColor='transparent'
}
function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function bg(c){box(-1450,-950,2900,1900,c)}
function ellipse(x,y,w,h,c,l=0,r=0){
  ctx.beginPath();ctx.ellipse(x,y,abs(w),abs(h),r,0,U);paper(c,l)
}
const disk=(x,y,w,c,l)=>ellipse(x,y,w,w,c,l)
function poly(c,...p){
  ctx.beginPath()
  for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])
  ctx.closePath();paper(c)
}
const paths=new Map()
function cut(c,d){
  if(!paths.has(d))paths.set(d,new Path2D(d))
  ctx.fillStyle=c;ctx.fill(paths.get(d),'evenodd')
}
function ring(n,a,fn){
  for(let i=0;i<n;i++)at(0,0,U*i/n+a,1,()=>fn(i))
}
function star(x,y,w,c,n=4,inn=.2,r=0){
  ctx.beginPath()
  for(let i=0;i<n*2;i++){
    let a=r+i*PI/n, k=w*(i%2?inn:1)
    ctx.lineTo(x+k*cos(a),y+k*sin(a))
  }
  paper(c,1.8)
}
function ray(c,a,n=22,wide=.052,r=1550){
  ring(n,a,()=>poly(c,0,0,r,-wide*r,r,wide*r))
}
function confetti(t,n=32){
  for(let i=0;i<n;i++){
    const a=rand(i)*U,d=frac(rand(i+3)+t*(.16+rand(i+43)*.16))
    at(900*d*cos(a),560*d*sin(a),a+t*(rand(i+6)-.5),sin(PI*d)*(1+air*.44),()=>{
      const c=colors[i%7]
      if(i%4===0)star(0,0,36,c)
      if(i%4===1)poly(c,-26,-8,22,-7,15,9,-30,6)
      if(i%4===2)disk(0,0,9,c)
      if(i%4===3)cut(c,'M-40 0L7 -23 -1 1 34 -4 -10 24 -7 -4Z')
    })
  }
}
function checker(x,y,n,m,s,c,g){
  box(x,y,n*s,m*s,c)
  for(let j=0;j<m;j++)for(let i=j%2;i<n;i+=2)box(x+i*s,y+j*s,s+.2,s+.2,g)
}
function specks(x,y,z,c){
  at(x,y,-.3,z,()=>{
    for(let i=-2;i<=2;i++)for(let j=-3;j<=3;j++)disk(i*14,j*14,5.7-i,c)
  })
}
function almond(r,h,c,l=0){
  ctx.beginPath();ctx.moveTo(-r,0)
  ctx.bezierCurveTo(-r*.32,-h*1.48,r*.45,-h*1.2,r,0)
  ctx.bezierCurveTo(r*.4,h*1.25,-r*.32,h*1.38,-r,0)
  ctx.closePath();paper(c,l)
}
function pupil(x,y,r,c,spin=b*.8){
  at(x,y,0,r/100,()=>{
    disk(0,0,100,K)
    disk(-1,-1,96,c)
    ring(30,spin,i=>poly(i%2?K:W,87,-1,91,3,59,2))
    disk(1,-1,64+bass*9,K)
    star(-26,-23,26+tap*13,W,4,.23,spin*.4)
    disk(22,22,7,W)
  })
}
function eye(x,y,r,open,look,c=B,rot=0,lashes=true){
  at(x,y,rot,r/200,()=>{
    const h=113*open
    if(lashes)for(let i=-3;i<=3;i++){
      at(i*43,-h*(1-pow(i/4.5,2)),i*.21,1,()=>{
        poly(K,-8,14,-10,-58+abs(i)*5,13,-55+abs(i)*4,8,14)
      })
    }
    almond(208,h+14,K,5)
    if(open>.008){
      almond(200,h,W)
      ctx.save();ctx.clip()
      pupil(look*92,sin(b*1.84)*7,103,c)
      ctx.restore()
    }
  })
}
function blink(t){
  const u=frac(t)
  return smooth(min(1,u*10,(1-u)*17))
}
function ball(x,y,r,c,ang=0){
  disk(x,y,r,W,6);pupil(x+r*.19*cos(ang),y+r*.19*sin(ang),r*.78,c)
}
// A single index finger with a lacquered nail and two creases.
function touch(x,y,ang,s,c,n){
  at(x,y,ang,s,()=>{
    cut(c,'M-800 -87 L-282 -82 Q-256 -100 -223 -78 L-72 -75 C27 -72 25 49 -58 69 L-317 81 -800 111Z')
    cut(n,'M-139 -58 Q-150 -42 -142 25 Q-128 45 -58 38 Q-11 36 -20 -23 Q-22 -53 -62 -57Z')
    cut(W,'M-126 -39 L-48 -37 -119 -27Z')
    cut(K,'M-247 -61 Q-269 -11 -244 39 Q-258 -6 -247 -61 M-222 -44 Q-238 -20 -225 21Z')
    at(-351,4,-.05,1,()=>checker(-55,-103,3,6,34,K,Y))
  })
}
const glyph=[
  'M-76 -122 L9 -125 Q94 -127 84 -52 Q82 -22 42 -10 C113 0 104 116 23 120 L-79 125Z M-17 -76 L-20 -32 Q46 -25 21 -69Z M-19 21 L-19 74 Q40 79 29 42 Q19 14 -19 21Z',
  'M-71 -120 L2 -126 -7 60 78 56 71 126 -76 118Z',
  'M-36 -33 L32 -37 37 119 -39 126Z',
  'M-90 124 L-83 -119 -35 -125 31 3 20 -126 89 -119 83 119 31 123 -27 9 -20 125Z',
  'M-83 -120 L-13 -124 -18 -22 36 -124 105 -110 42 -8 105 110 33 128 -17 24 -16 123 -87 122Z'
]
function word(t,end=false){
  const pos=[-366,-177,-24,143,347]
  for(let i=0;i<5;i++){
    const u=t-i*(end?.25:.32)
    if(u<0)continue
    const k=exp(-5*u)*cos(9*u),a=end?cl(1-t/6):1
    at(pos[i],(i%2?1:-1)*300*k+a*14*sin(i*3+t*2),
      [-.11,.056,-.05,.08,-.07][i]+k*.63,1+.06*a*tap,()=>{
        at(9,12,0,1,()=>cut(K,glyph[i]))
        cut([Y,P,T,W,R][i],glyph[i])
      })
  }
  // The hero eye drops into place above the i.
  let land=smooth((t-.16)/1.36)
  const r=mix(257,77,land)
  const h=end&&t>6?blink(.5+.5*(t-6)):blink(t*.69+.4)
  eye(-24*land,-96*land-79*sin(PI*land),r,h,
    .5*sin(4*t)*(end?cl(7.6-t):1),land<.8?B:T,-.04,true)
}
