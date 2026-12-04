// Paint the foliage underprint, glyph atlas and stochastic grain at load time.
let seed=65101
const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function pageTexture(n,draw){
  const el=document.createElement('canvas')
  el.width=el.height=n
  const g=el.getContext('2d',{alpha:false})
  draw(g,n)
  return el
}
function leaves(g,n){
  g.fillStyle='#111712';g.fillRect(0,0,n,n)
  const greens=['#102519','#183926','#225033','#35643c','#51815b','#848445','#135848']
  function leaf(len){
    const breadth=len*(.21+.09*roll()),arc=len*.16
    const mid=t=>arc*Math.sin(Math.PI*t*.8)
    const width=t=>breadth*Math.sin(Math.PI*t)**.81
    const bg=Math.floor(roll()*4)
    for(const d of [-1,1]){
      g.beginPath()
      for(let i=0;i<=40;i++)g.lineTo(len*i/40,mid(i/40))
      for(let i=40;i>=0;i--)
        g.lineTo(len*(i+.61*(i%2))/40,mid(i/40)+width(i/40)*d*(1.-.14*(i%2)+.08*roll()))
      g.fillStyle=greens[d<0?bg:bg+2];g.fill()
      for(let i=0;i<16;i++){
        const v=roll()*.75,t=v+.22
        g.beginPath()
        g.moveTo(v*len,mid(v))
        g.lineTo(t*len,mid(t)+d*width(t)*.78)
        g.lineTo((v+.05)*len,mid(v+.05))
        g.fillStyle=roll()<.55?'#101b1959':'#97974c49';g.fill()
      }
    }
  }
  for(let i=0;i<151;i++){
    g.save()
    g.translate(roll()*n,roll()*n);g.rotate(roll()*6.28)
    const s=.28+roll()*1.19
    g.scale(s,s);g.globalAlpha=i<88?.53:1
    for(let j=0;j<6;j++){
      g.rotate(.24*roll()-.09)
      g.fillStyle=i%4===0?'#bc9648':'#34532b'
      g.fillRect(0,0,78,6-j*.65)
      g.translate(77,0);g.save()
      g.rotate((.47+.57*roll())*(j%2?1:-1))
      leaf(68+roll()*108);g.restore()
    }
    g.restore()
  }
}
function type(g,n){
  g.fillStyle='#fff'
  g.font='bold 24px "Courier New"'
  const text=[
    '/* wildtype */','', 'struct Petal {','    vec3 point;', '    float vein;', '    int layer;', '};','',
    ...get('rose.vert').textContent.split('\n').slice(7).map(s=>s.replaceAll('  ','   ')),
    '', '/* press to paper */', ...get('petal.frag').textContent.split('\n').slice(6)
  ]
  g.save();g.beginPath();g.rect(0,0,1024,n);g.clip()
  for(let i=0;i<64;i++)g.fillText(text[i%text.length],4,25+i*32)
  g.restore()
  for(let i=0;i<48;i++){
    let s=''
    for(let k=0;k<24;k++)s+=Math.floor(roll()*256).toString(16).padStart(2,'0').toUpperCase()+' '
    g.fillText(s,1025,25+i*32)
  }
  g.font='bold 58px "Courier New"';g.textAlign='center'
  const chars=' .,:+r1fZ$8W#@%&'
  for(let i=0;i<16;i++)g.fillText(chars[i],1056+i*64,1585)
  g.font='italic 290px "Times New Roman"'
  g.fillText('wildtype',1536,1900,938)
}
function grain(g,n){
  const data=g.createImageData(n,n)
  for(let i=0;i<data.data.length;i++)
    data.data[i]=i%4===3?255:255*roll()
  g.putImageData(data,0,0)
}
