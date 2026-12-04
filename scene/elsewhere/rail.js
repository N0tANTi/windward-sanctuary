// Project rolling stock, sleepers and rails on two continuous viaducts.
const rail=document.createElement('canvas')
rail.width=1600;rail.height=1000
const steel=rail.getContext('2d')
function carriages(b,away){
  const g=steel
  g.save()
  g.translate(away?800:0,0)
  g.beginPath();g.rect(0,0,800,1000);g.clip()
  const t=b-(away?24:16),shift=Math.sin(t*.52)
  const curve=d=>away?.51+.36/d+13/d/d:.805-18.5/d+199/d/d
  const sky=away?.586:.234+.017*shift
  const eye=away?6.95:12.95
  const lateral=away?-.3:-.39
  const screen=(x,d,z,a=curve(d))=>[
    800*(a+(.93*x+lateral*z-.74*shift)/d),
    800*(sky+(eye+.07*x-(away?.87:.76)*z)/d)]
  function line(c,w,pts,solid=false){
    g.beginPath()
    for(let [x,y] of pts)g.lineTo(x,y)
    if(solid){g.closePath();g.fillStyle=c;g.fill()}
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke()}
  }
  function stripe(x0,x1,z,c){
    const pts=[]
    for(let i=13;i<400;i+=3)pts.push(screen(x0,2940/i,z))
    for(let i=398;i>=13;i-=3)pts.push(screen(x1,2940/i,z))
    line(c,0,pts,true)
  }
  const lanes=away?[-3.45,0,3.45]:[-1.66,1.66], edge=lanes.at(-1)+1.69
  stripe(-edge-.37,edge+.48,-.4,'#172029')
  stripe(-edge,edge,0,away?'#dfc0a6':'#725b49')
  const offset=away?(t*3.3%1)*.46:t*.07
  for(let x of lanes){
    for(let i=0;i<169;i++){
      const d=7.46+i*.46-offset
      line(away?'#865e59':'#443731',Math.max(1,94/d),[screen(x-.99,d,0),screen(x+.99,d,0)])
    }
    for(let t of [-.62,.62]){
      stripe(x+t-.065,x+t+.065,.04,'#232129')
      stripe(x+t-.027,x+t,.07,'#c7b9a4')
    }
  }
  stripe(-edge-.23,-edge,.13,'#e5dbba')
  stripe(edge,edge+.18,.14,'#b9aba1')
  // A rigid coach interpolates along the chord, not along the curved track.
  function car(d,lane,cab,reverse,k){
    const size=away?13.8:8.7
    if(d+size<7.53||d>177)return
    const origin=Math.max(7.05,d)
    const lo=curve(origin)*origin,hi=curve(d+size)*(d+size)
    const xyz=(x,y,z)=>{
      const at=Math.max(7.06,d+y)
      const xm=lo+(hi-lo)*(at-origin)/(d+size-origin)
      return screen(x+lane,at,z,xm/at)
    }
    function panel(c,...pts){
      line(c,.4,pts.map(p=>xyz(...p)),true)
    }
    function top(c,x,y,w,h,z){
      panel(c,[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z])
    }
    const side=xyz(0,0,2.5)[0]>xyz(0,size,2.5)[0]?-1:1
    const shell=away?'#aa392e':'#ebe7ce',glass='#152026',bronze='#b99059'
    function wall(c,y,h,z,a){
      let x=side*1.167
      panel(c,[x,y,z],[x,y+h,z],[x,y+h,z+a],[x,y,z+a])
    }
    const local=flowing&&reverse
    let front=cab&&!away?2.84:0
    wall('#1d1b23',front,size-front,.16,1.6)
    wall(away||local?'#f6bc4c':'#1a3f74',front,size-front,.52,1.92)
    wall(away||local?'#cf3926':'#bcbcad',front,size-front,.8,1.55)
    wall(glass,front,size-front,1.24,.067)
    for(let y=front+.27;y<size-.53;y+=.87)
      wall(y%3>2?'#363841':glass,y,.708,1.4,.635)
    panel(away?'#9c8873':'#d3cec1',[side*1.17,front,2.27],[side*1.17,size,2.27],
          [side*.99,size,2.54],[side*.99,front,2.54])
    top(local?'#b33d2b':away?'#80999f':'#f7efd4',-.994,front,1.988,size-front,2.54)
    top(away?'#516978':'#bab8a4',-.98,front,.102,size-front,2.55)
    top('#977763',.96,front,.038,size-front,2.55)
    for(let j=0;j<2;j++){
      let u=front+(size-front)*(.16+.54*j)
      top('#766c5f',-.545,u,1.09,1.32,2.55)
      top(away?'#adabab':'#e5d9bb',-.499,u+.045,.96,1.28,2.59)
      for(let v=1;v<6;v++)top(glass,-.295,u+v*.162,.59,.049,2.6)
    }
    if(!cab && k%3===2){
      for(let s of [-1,1])line('#322d2d',Math.max(1,30/d),[
        xyz(s*.47,3.7,2.6),xyz(s*.47,5.6,3.14),xyz(s*.47,4.2,3.56)])
      line(glass,Math.max(1,39/d),[xyz(-.85,4.2,3.56),xyz(.85,4.2,3.56)])
    }
    if(!front){
      panel(cab?shell:glass,[-1.15,0,.43],[1.15,0,.43],[1.15,0,2.26],
        [.94,0,2.55],[-.94,0,2.55],[-1.15,0,2.26])
      if(!cab)return
      panel(glass,[-.97,0,1.31],[.97,0,1.31],[.92,0,2.12],[-.92,0,2.12])
      panel('#ffd88a',[-1.13,0,.87],[1.13,0,.87],[1.13,0,1.04],[-1.13,0,1.04])
      for(let s of [-1,1])line('#fb6339',37/d,[xyz(s*.89,0,.73),xyz(s*.67,0,.73)])
      return
    }
    // Rounded express nose made of successive cross sections.
    const sections=[[2.84,1.176,2.54],[2.36,1.14,2.42],[1.78,1.1,2.09],
                    [.77,1.,1.61],[.29,.82,1.37],[.07,.42,1.24],[0,0,1.23]]
    for(let i=0;i<sections.length-1;i++){
      const [u,w,h]=sections[i],[v,z,m]=sections[i+1]
      const band=(a,l,c)=>panel(c,[a*w,u,h],[l*w,u,h],[l*z,v,m],[a*z,v,m])
      for(let s of [-1,1]){
        panel('#182744',[s*w,u,.39],[s*z,v,.39],[s*z,v,m],[s*w,u,h])
        panel(s<0?'#cbc8b2':'#ebe1bf',[s*w,u,.81],[s*z,v,.81],[s*z,v,m],[s*w,u,h])
      }
      band(-1,1,local?'#c5442c':'#fcf4da')
      if(i===1){
        band(-.94,.94,glass)
        band(-.02,.04,'#cdbb9c');band(-.72,-.59,'#597384')
      }
      if(i===3){
        for(let s of [-1,1]){
          band(.83*s,.43*s,glass)
          line(reverse?'#b63021':'#f5ce69',Math.max(1,71/d),[xyz(.56*s,.45,1.48),xyz(.68*s,.45,1.48)])
        }
      }
    }
  }
  const a=[]
  for(let i=0;i<13;i++){
    if(flowing){
      if(i<4)a.push([27-4.4*t-.35*t*t+i*8.88,1.66,i===0,false,i])
      if(i<7)a.push([5.7+5.6*t+.36*t*t+i*8.88,-1.66,i===0,true,i])
    }else if(away)a.push([t*5.97-5+i*14,3.45,i===0,true,i])
    else{
      a.push([26.2-2.74*t-.09*t*t+i*8.88,1.66,i===0,false,i])
      a.push([4.18+4.58*t+i*8.88,-1.66,i===0,true,i])
    }
  }
  a.sort((x,y)=>y[0]-x[0])
  for(let args of a)car(...args)
  g.restore()
}
function trains(b){
  steel.clearRect(0,0,1600,1000)
  if(flowing||b<25)carriages(b,false)
  if(!flowing&&b>23)carriages(b,true)
}
