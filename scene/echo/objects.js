const K='#101026',D='#363684',M='#fd5381',R='#f24636',Y='#f8ff55',
  A='#ffd453',J='#ffce98',P='#f7bfd8',V='#e5c5ff',W='#f7f4ec',H='#ffffff',X='#080917'
const {PI,min,max,sin,cos,abs,floor,exp,hypot,pow}=Math,U=PI*2
let b,bass,air,tap,hit,mini=false
const frac=x=>x-floor(x),cl=t=>max(0,min(1,t)),mix=(x,y,t)=>x+(y-x)*t
const smooth=x=>cl(x)**2*(3-2*cl(x)),out=x=>1-pow(1-cl(x),4)
const clockStep=t=>floor(t)+out(frac(t)*1.48),flip=t=>floor(t)%2?-1:1
const rand=t=>frac(sin(t*239.17+93.19)*12479.123),bounce=t=>4*frac(t)*(1-frac(t))
function at(x,y,r,s,fn,h=s){
  ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(s,h);fn();ctx.restore()
}
function path(p,close){
  ctx.beginPath()
  for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])
  if(close)ctx.closePath()
}
function paintWith(c){ctx.fillStyle=c;ctx.fill()}
function stroke(c,w){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()}
function poly(c,...p){path(p,true);paintWith(c)}
function wire(c,w,...p){path(p,false);stroke(c,w)}
function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function bg(c){box(-1300,-950,2600,1900,c)}
function oval(x,y,w,h,c,r=0,thick=0){
  ctx.beginPath();ctx.ellipse(x,y,abs(w),abs(h),r,0,U)
  if(thick)stroke(c,thick);else paintWith(c)
}
const disc=(x,y,r,c)=>oval(x,y,r,r,c)
function clip(x,y,w,h,fn){
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();fn();ctx.restore()
}
function stops(g,colors){
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g
}
function grad(x,y,a,b,...c){return stops(ctx.createLinearGradient(x,y,a,b),c)}
function glow(x,y,r,c,alpha=1){
  if(r<=0)return
  const a=ctx.globalAlpha
  ctx.globalAlpha*=cl(alpha)
  disc(x,y,r,stops(ctx.createRadialGradient(x,y,0,x,y,r),[c,c+'96',c+'27',c+'00']))
  ctx.globalAlpha=a
}
function light(t){
  bg(grad(-570,90,470,-80,M,J,P,W))
  glow(252*sin(t*.84),201*cos(t*.59),664,Y)
  glow(501*cos(t*.54),302*sin(t*.64),538,R,.72)
  glow(-232,242*sin(t*.59),400,H,.89)
}
function glass(x,y,r,amount=.22){
  if(mini){marble(x,y,r,0);return}
  const m=ctx.getTransform(),k=1280/sheet.width
  sphere=[(x*m.a+y*m.c+m.e)*k-640,(x*m.b+y*m.d+m.f)*k-360,
    r*hypot(m.a,m.b)*k,amount]
}
const gems=[[M,M,P,W],[K,K,D,V],[A,Y,Y,W],[W,W,P,M],[R,R,J,Y],[D,K,K,D]]
function marble(x,y,r,type=0,a=0){
  if(r<=.1)return
  const c=gems[type]
  at(x,y,a,r,()=>{
    let g=ctx.createRadialGradient(.28,.34,.10,0,0,1.19)
    ;[0,.36,.81,1].forEach((u,i)=>g.addColorStop(u,c[i]))
    disc(0,0,1,g)
    ctx.save();ctx.clip()
    glow(-.55,-.55,1.35,type===1?D:W,type===1?.55:.45)
    glow(.36,.89,.97,[Y,V,J,Y,P,K][type],.43)
    ctx.restore()
  })
}
function arc(x,y,r,a,e,w,c){
  ctx.beginPath();ctx.arc(x,y,abs(r),a,e);stroke(c,w)
}
function arrow(x,y,len,r,c=W){
  at(x,y,r,1,()=>{
    wire(c,1.6,-len,0,0,0,-13,-11)
    wire(c,1.6,0,0,-13,11)
  })
}
function grid(x,y,w,h,s,c){
  for(let i=0;i<w;i+=s)wire(c,1,x+i,y,x+i,y+h)
  for(let i=0;i<h;i+=s)wire(c,1,x,y+i,x+w,y+i)
}
function striation(x,y,r,c,t){
  at(x,y,-.55,r/200,()=>{
    for(let i=-12;i<12;i++){
      const k=i*28+63*rand(i)+8*sin(t+i)
      ctx.beginPath()
      for(let j=-16;j<=16;j++){
        let x=j*31
        ctx.lineTo(x,k+19*sin(j*.38+i*.05+t*.34)+25*sin(j*.11+k*.023))
      }
      stroke(c,1+rand(i)*4)
    }
  })
}
function spray(t,x,y,k,c,n=15){
  if(t<0||t>=1)return
  for(let i=0;i<n;i++){
    let a=rand(i)*U,r=k*out(t)*(.25+.81*rand(i+25)),s=(1-t)*(2+4*rand(i+43))
    disc(x+r*cos(a),y+r*sin(a)+t*t*k*.25,s,i%5?c:Y)
  }
}
function loop(t,r,c=W){
  at(0,0,.12*sin(t),1,()=>{
    oval(0,0,r,.26*r,c,0,1.65)
    for(let i=0;i<3;i++){
      const a=t*1.9+i*.13
      disc(r*cos(a),.26*r*sin(a),11/(i+1),i===0?Y:K)
    }
  })
}
function tuningFork(t,ink,ang=0){
  const d=tap*7*sin(t*33),h=22*sin(ang)
  const g=ink?grad(0,-198,35,220,D,K,K,D,K):grad(-74,-200,69,205,W,W,Y,J,R)
  const side=ink?grad(0,-175,0,190,K,D,V,K):grad(0,-185,0,198,M,R,K,D)
  for(let k=0;k<=12;k++)at(h*k/12,-k*.67,0,.48+.52*abs(cos(ang)),()=>{
    let c=k===12?g:side
    box(-14,63,28,132,c)
    ctx.beginPath()
    ctx.moveTo(-101-d,-180);ctx.lineTo(-101,-12)
    ctx.bezierCurveTo(-102,119,102,119,101,-12);ctx.lineTo(101+d,-180)
    stroke(c,29)
    box(-42,182,84,24,c)
  },1)
}
// Continuous pen line, sampled once to animate by arc length.
const pen=document.createElementNS('http://www.w3.org/2000/svg','path')
pen.setAttribute('d','M-249 59 C-163 27 -103 -23 -134 -24 C-165 -25 -202 81 -118 42 L-95 23 M-47 -4 C-43 -49 -109 2 -89 41 C-81 78 -5 -7 32 -89 C69 -171 6 -124 -22 55 C2 17 31 -31 41 -21 C54 -8 11 50 44 43 C64 39 85 -6 112 -17 C77 -14 61 62 95 43 C125 27 130 -17 109 -18 C92 -17 112 29 202 -14 L245 -36')
const total=pen.getTotalLength()
const hand=Array.from({length:401},(_,i)=>pen.getPointAtLength(total*i/400))
function word(u,c){
  ctx.lineCap='round'
  for(let i=1;i<=floor(400*cl(u));i++){
    const p=hand[i-1],q=hand[i]
    if(hypot(p.x-q.x,p.y-q.y)>14)continue
    wire(c,2.55+cl((q.y-p.y)*.22)*4.5,p.x,p.y,q.x,q.y)
  }
  ctx.lineCap='butt'
}
