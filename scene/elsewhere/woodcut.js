// Transparent intaglio plates. Nothing is sampled from a photograph or an external file.
function layout(g,n){
  type(g,n)
  // In the margins, print the code for the route the train is following.
  g.fillStyle='#000';g.fillRect(0,0,1024,n)
  g.textAlign='left';g.fillStyle='#fff';g.font='bold 23px "Courier New"'
  const route=carriages.toString().split('\n')
  for(let i=0;i<64;i++)g.fillText(route[i],5,25+32*i,998)
  g.textAlign='center'
  g.fillStyle='#000'
  g.fillRect(1024,1620,1024,428)
  g.fillStyle='#fff';g.font='italic 250px "Times New Roman"'
  g.fillText('elsewhere',1536,1900,934)
}
function engraving(){
  const board=document.createElement('canvas')
  board.width=board.height=2048
  const g=board.getContext('2d')
  const {cos,sin,PI}=Math
  function shape(c,d){g.fillStyle=c;g.fill(new Path2D(d))}
  function line(c,w,x,y,z,h){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(z,h);g.stroke()
  }
  function frame(x,y,fn){
    g.save()
    g.translate(1024*x,1024*y)
    g.beginPath();g.rect(0,0,1024,1024);g.clip()
    fn();g.restore()
  }
  frame(0,0,()=>{
    const points=[], strokes=[]
    function twig(x,y,len,a,r,depth){
      if(!depth){
        if(roll()>.23)points.push([x,y,roll()*29+8])
        return
      }
      for(let i=0;i<3;i++){
        a+=roll()*.38-.19
        let z=x+cos(a)*len/3,h=y+sin(a)*len/3
        strokes.push(['#272721',r,x,y,z,h])
        strokes.push([roll()<.41?'#918369':'#e0c9a0',.66+r*.13,x-r*.4,y,z-r*.4,h])
        x=z;y=h;r*=.94
        if(i===1&&depth>2&&roll()<.51)
          twig(x,y,len*.66,a+1.25*(roll()<.5?-1:1),r*.51,depth-2)
      }
      for(let j of [-1,1])twig(x,y,len*(.64+roll()*.29),a+j*(.17+roll()*.49),r*.78,depth-1)
    }
    g.lineCap='round'
    twig(428,1060,239,-1.376,42,10)
    let left=0,right=1024,top=0
    for(let [,,x,y] of strokes){
      left=Math.min(left,x-79);right=Math.max(right,x+79);top=Math.min(top,y-79)
    }
    g.scale(1024/(right-left),1024/(1024-top))
    g.translate(-left,-top)
    for(const v of strokes)line(...v)
    const pal=['#182221','#212627','#28342b','#4e5641','#777950','#c79c50','#f4daa2']
    for(let [x,y,r] of points){
      let v=roll()*3
      g.fillStyle=pal[Math.floor(v)]
      g.beginPath();g.ellipse(x,y,r*.74,r*.51,0,0,PI*2);g.fill()
      for(let j=0;j<70;j++){
        const d=r*Math.sqrt(roll()),a=roll()*2*PI
        let u=x+d*cos(a),w=y+d*.78*sin(a)
        const k=Math.floor(Math.min(6,Math.max(0,v+roll()**3*4-sin(a))))
        line(pal[k],roll()*3+.5,u,w,u+roll()*8-4,w+roll()*5-3)
      }
    }
  })
  frame(1,0,()=>{
    const pal=['#18251f','#273526','#465039','#676a43','#999055','#151919']
    function leaf(x,y,a,s){
      g.save();g.translate(x,y);g.rotate(a);g.scale(s,s)
      shape(pal[Math.floor(roll()*4)],'M0 0 Q65 -80 202 -8 Q112 70 0 0')
      shape(pal[Math.floor(roll()*6)],'M0 0 Q73 14 202 -8 Q112 70 0 0')
      shape('#e1c38a','M0 0 Q109 9 184 -6 Q91 12 0 4')
      for(let j=0;j<9;j++)line('#d4be876d',1,j*15,2,j*15+32,roll()*37-18)
      g.restore()
    }
    function stem(x,y,m,n,j){
      line('#322820',13,x,y,m,n)
      line('#bd8957',6,x+4,y,m+3,n)
      const a=Math.atan2(n-y,m-x)
      for(let k=0;k<j;k++){
        const t=roll(),ang=a+(k%2?1:-1)*(.44+1.43*roll())
        leaf(x*(1-t)+m*t,y*(1-t)+n*t,ang,roll()*.54+.5)
      }
    }
    stem(928,-60,624,151,10);stem(624,151,430,297,5)
    stem(624,151,717,328,4);stem(430,297,278,444,6)
    stem(278,444,85,719,7);stem(430,297,532,593,6)
    stem(717,328,904,691,9)
  })
  frame(1,1,()=>{
    g.translate(492,90);g.scale(2.75,2.75)
    const k='#161820'
    // Turned head, coat, trouser legs and shoes. The hems move in the shader.
    shape(k,'M-8 31 L-11 24 Q-18 16 -12 6 Q-11 -3 3 -2 Q17 -1 13 11 L17 18 14 19 12 26 6 27 8 35 -10 42Z')
    shape(k,'M-9 27 L12 30 17 36 32 47 Q35 50 36 74 L40 112 30 147 29 173 -37 175 -29 126 -38 121 -42 101 -36 62 Q-34 44 -25 42 L-15 37Z')
    shape(k,'M-28 156 L29 160 25 224 20 292 Q42 300 34 305 L5 305 3 292 1 212 -3 200 -7 247 -7 294 Q-5 304 -12 305 L-26 306 -24 293 -28 221Z')
    shape('#343138','M-28 48 L-39 101 -32 119 -33 91ZM17 95 L27 168 24 151ZM-20 187 L-19 283 -24 252Z')
    shape('#967c61','M-35 74 L-33 51 -22 42 -31 54Z M-11 22 Q-18 0 -2 0 Q-16 4 -11 22')
  })
  frame(0,1,()=>{
    // A wooded residential ridge, built up from individual apartment windows.
    for(let i=0;i<21;i++){
      const x=roll()*1024,y=645+Math.sin(x*.009)*124+roll()*93
      const w=44+roll()*79,h=60+roll()**2*288
      g.fillStyle=['#d7ccb5','#e8dfd2','#9daab4'][i%3]
      g.fillRect(x,y-h,w,h+133)
      g.fillStyle='#4b4745';g.fillRect(x+w,y-h+3,w*.3,h+132)
      for(let a=3;a<w-7;a+=11)for(let z=10;z<h+108;z+=13){
        g.fillStyle=roll()>.48?'#455462':'#998970'
        g.fillRect(x+a,y-h+z,8,9)
      }
    }
    g.fillStyle='#232d2d';g.fillRect(0,814,1024,215)
    for(let i=0;i<8;i++)g.drawImage(board,0,0,1024,1024,i*163-154,516+61*cos(i),355,450)
  })
  return board
}
