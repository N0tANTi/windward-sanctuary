// Three additive channels on black, in a 960 x 720 design space.
function makeType(){
  const c=document.createElement('canvas')
  c.width=2880;c.height=2160
  const d=c.getContext('2d',{willReadFrequently:true})
  d.fillRect(0,0,c.width,c.height)
  d.globalCompositeOperation='lighter'
  d.scale(3,3)
  d.translate(480,360)
  function glyph(s,x,width,height,color,font,slant,embolden){
    d.font=font
    const m=d.measureText(s)
    d.save()
    d.translate(x,0)
    d.transform(1,0,slant,1,0,0)
    d.scale(width/(m.actualBoundingBoxRight+m.actualBoundingBoxLeft),
            height/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
    const X=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2
    const Y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
    d.fillStyle=d.strokeStyle=color
    d.lineWidth=embolden;d.lineJoin='bevel'
    d.strokeText(s,X,Y);d.fillText(s,X,Y)
    d.restore()
  }
  for(let i=0;i<2;i++){
    glyph('失序'[i],i?173:-173,319,313,'red','bold 400px "Microsoft YaHei", sans-serif',-.12,13)
    glyph('相位'[i],i?262:-262,249,302,'lime','400px "SimSun", serif',-.14,3)
  }
  // Bespoke cut lettering. Equal slopes and clipped terminals on both glyphs.
  function cut(pts){d.fill(new Path2D('M'+pts+'Z'))}
  d.save();d.transform(3.53,0,-.385,2.92,-348,-146)
  d.fillStyle='blue'
  cut('22 2H40V63H22');cut('62 2H80V63H62')
  cut('5 19H99L95 34H5')
  cut('1 52H100L96 68H1')
  cut('20 72H45L25 98H0')
  cut('56 72H80L101 98H76')
  d.translate(107,0)
  cut('10 2H26V88L17 98H2L0 84H10')
  cut('0 18H32V33H0')
  cut('0 53L32 40V55L0 69')
  cut('35 3H100L96 17H50V66L41 98H24L35 63')
  cut('54 22H97L94 33H54')
  cut('47 39H101L97 51H47')
  cut('53 48H67V80L76 77V91L52 99')
  cut('68 50H81L83 63L91 54H103L88 73L103 98H86L73 74')
  d.restore()
  return c
}
// Use a spatially sorted pool so each speck has a permanent landing position.
function targets(c,N){
  const w=c.width,scale=w/960
  const rgba=c.getContext('2d').getImageData(0,0,w,c.height).data
  const dest=new Float32Array(N*4)
  for(const channel of [0,2]){
    const pts=[]
    for(let x=0;x<w;x+=4)for(let y=0;y<c.height;y+=4){
      if(rgba[(y*w+x)*4+channel]>180)pts.push([x/scale-480,360-y/scale])
    }
    for(let i=0;i<N;i++)dest.set(pts[Math.floor(i*pts.length/N)],4*i+channel)
  }
  return dest
}
