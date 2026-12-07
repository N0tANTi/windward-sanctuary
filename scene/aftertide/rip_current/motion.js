// Forty beats. Stage positions are in metres, with the sea at y = 0.
const TAU=2*Math.PI
const sat=x=>Math.max(0,Math.min(1,x))
const lerp=(a,b,k)=>a+(b-a)*k
const blend=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k))
const ease=(start,end,t)=>{let x=sat((t-start)/(end-start));return x*x*(3-2*x)}
const kick=(b,at,decay=5)=>b>=at?Math.exp(-decay*(b-at)):0
const spring=(b,at,decay=3)=>b>=at?Math.sin((b-at)*10)*Math.exp(-decay*(b-at)):0
const center=[0,1.94,0]
const gate=i=>[.59*Math.sin(i*.91),1.92+.29*Math.sin(.9*i),-.1-1.86*i]
const touch=[
  [-1.56,.15,1.17],[-.12,.15,-.22],[1.46,.15,-1.55],[2.75,.15,-2.49]
]
const hits=[22,24,26,28]
function path(z){
  const i=Math.max(0,Math.min(7,z))
  let a=Math.floor(i)
  return blend(gate(a),gate(Math.min(7,a+1)),i-a)
}
function whirl(b){
  const x=ease(0,3.7,b)
  return .2*b+4.4*x+2.6*ease(2.8,4.2,b)+TAU*ease(34,38.6,b)
}
function wheel(i,b){
  let pos=center.slice(),rot=[.12,-.28,.035],size=1
  if(b<20){
    const release=ease(3.4+i*.22,6.1+i*.23,b)
    const fan=ease(5.,7.8,b)*(1-ease(8.8,12.,b))
    const flight=ease(7.8+i*.13,12.4+i*.13,b)
    pos=blend(pos,gate(i),flight)
    pos[0]+=fan*(i-3.5)*.38
    pos[1]+=fan*.37*Math.sin(i*.69)+spring(b,4+i*.26)*.14
    pos[2]+=fan*(i-3.5)*.17
    rot[0]+=.23*Math.sin(b*.8)*release+release*(.41+i*.37)*Math.sin(b*.59+i*.39)*(1-flight)
    rot[1]+=(i%2?1:-1)*Math.PI*(ease(4.2+i*.24,6.9+i*.24,b)+ease(8+i*.18,10.4+i*.18,b))
    rot[1]+=.58*Math.sin(i*.8+b*.52)*release
    rot[2]+=whirl(b)*(.54+i*.044)+fan*(i-3.5)*.16
    size=lerp(1,(.96+.04*Math.sin(i*1.4))/(.245+i*.123),flight)
    const passed=12.16+i*.89
    size*=1+.18*spring(b,passed,3.4)
    rot[1]+=.56*spring(b,passed,2.5)
  }else{
    const recovered=ease(28.3+i*.18,32.4+i*.13,b)
    const close=ease(34.25+i*.23,36.55+i*.18,b)
    const radius=(1-close)*(.93+.14*i)
    const angle=i*.7+b*.85
    pos=[radius*Math.cos(angle),lerp(-1.65,1.43+i*.155,recovered),radius*.78*Math.sin(angle)]
    pos[1]=lerp(pos[1],center[1],close)+.105*spring(b,36.5+i*.16)
    rot=[lerp(Math.PI*.50+.33*Math.sin(angle),.12,close),
         lerp(.54*Math.cos(angle),-.28,close),whirl(b)+i*(1-close)*.74]
    size=lerp(1.28,1,close)
  }
  return {pos,rot,size}
}
function marble(b){
  if(b<12){
    const lift=ease(4,6.5,b)*(1-ease(9.9,12,b))
    const a=b*1.26
    return [1.45*lift*Math.sin(a),1.94+lift*.93*Math.cos(a),.14+lift*(.75+.6*Math.cos(a))]
  }
  if(b<20){
    const d=(b-12.16)/.89,pt=path(d)
    pt[2]=-.1-1.86*d
    return pt
  }
  if(b<22){
    const u=(b-20)/2
    return [-2.4+.84*u,.15+2.92*(1-u*u),1.98-.81*u]
  }
  if(b<28){
    const i=Math.floor((b-22)/2),u=(b-hits[i])/2
    const p=blend(touch[i],touch[i+1],u)
    p[1]+=4*u*(1-u)*[1.44,1.03,.67][i]
    return p
  }
  return blend(touch[3],center,ease(28,33,b))
}
function camera(b){
  if(b<12){
    const fan=ease(4.6,7.7,b)
    const wide=ease(1.5,4.4,b)
    const launch=ease(9.2,12,b)
    let eye=blend([.28,2.06,2.41],[1.13,2.67,5.46],wide)
    eye=blend(eye,[-1.9,3.0,4.7],fan)
    eye=blend(eye,[0,2.07,2.55],launch)
    return [eye,blend([.04,1.91,0.],[.02,1.92,-.65],launch),.029*Math.sin(b*.6)+.09*fan,38+5*wide+9*launch]
  }
  if(b<20){
    const bead=marble(b),rise=ease(12,13.4,b),end=ease(17.7,19.9,b)
    const rail=path((b-12.16)/.89-1.)
    let eye=[rail[0]*.72,rail[1]+.12+.15*Math.sin(b*1.1),bead[2]+2.49-.31*rise]
    let target=[bead[0]*.84,bead[1],bead[2]-.83]
    return [eye,target,.205*Math.sin((b-12)*1.01)*rise+.44*end,54+5*end]
  }
  if(b<28.5){
    const follow=marble(b),u=ease(20,26.8,b)
    let jolt=0
    for(const hit of hits)jolt+=spring(b,hit,4)
    const travel=ease(21.3,27.8,b)
    let eye=blend([.30,1.62,5.08],[3.26,2.04,3.61],travel)
    eye[1]+=.10*jolt
    const lookHeight=b<22?.55+.63*follow[1]:.61+.16*follow[1]
    return [eye,[follow[0]*.79,lookHeight,follow[2]*.69],
            -.074*(1-u)+.026*jolt,42-3.2*jolt]
  }
  const orbit=ease(28.5,35.8,b),angle=-.84+orbit*2.18
  const distance=lerp(5.28,4.53,orbit)+.46*ease(36,39,b)
  let eye=[distance*Math.sin(angle),2.23+1.46*Math.sin(orbit*Math.PI),distance*Math.cos(angle)]
  let target=[0,lerp(.65,1.83,ease(28.5,33,b)),0]
  let last=ease(35.1,37.5,b)
  eye=blend(eye,[.85,2.32,5.35],last)
  target=blend(target,[-.66,1.67,0],last)
  return [eye,target,.09*Math.sin(orbit*TAU)*(1-last),41]
}
