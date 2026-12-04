function foyer(t){
  // Offset the columns in opposite directions as the central tile expands.
  bg(W)
  const size=514+42*bass+88*smooth(t-4.1)
  for(let j of [-1,1]){
    const x=j<0?-697:size/2
    const off=(t*92+clockStep(t*2)*63)*j
    clip(x,-440,697-size/2,880,()=>{
      for(let i=-5;i<6;i++){
        const h=i*351+off-176
        if(abs(h)>765)continue
        const id=(i+2*j+72)%6
        clip(x,h,503,351,()=>{
          box(x,h,503,352,[V,Y,D,M,A,K][id])
          if(id===4||id===2)striation(x+242,h+130,227,id===4?W:K,t)
          if(id===0||id===5){
            oval(x+244,h+180,124,124,id?W:K,0,1.8)
            marble(x+244+123*cos(t*2),h+180+122*sin(t*2),44,2)
            at(x+242,h+180,t,1,()=>box(-59,-59,118,118,id?grad(0,-60,0,60,M,Y):W))
          }
          if(id===1)glow(x,h+351,565,P)
          if(id===3){grid(x,h,500,351,49,W+'53');marble(x+260,h,246,0)}
        })
      }
    })
  }
  box(-size/2,0,size,730,D)
  clip(-size/2,0,size,720,()=>striation(0,402,243,K,t))
  at(0,29*cos(t*1.12),0,size/520,()=>{
    box(-260,-260,520,520,grad(0,-260,0,260,R,M,P))
    glow(49,90,247,W,.54)
    at(0,-3,-.18+.21*sin(t),.93,()=>{
      tuningFork(t,false,.81*sin(t*1.5))
      oval(0,-74,224,95,W,-.21,1.4)
      glass(0,-111+37*sin(t*PI),58+10*air,.59)
    })
    at(0,39,-.08,.86,()=>word(.12+t*.4,K))
    arrow(-221,203,79+tap*39,PI/2)
    oval(215,218,14,7,W,0,1.5)
  })
}
function strike(t){
  bg(X)
  glow(0,0,425,D)
  const z=.53+.93*exp(-3*t)+1.55*pow(cl(t-1),5)
  at(0,0,.22*cos(t*PI*.5),z,()=>{
    tuningFork(1,true)
    const y=-105+87*pow(cl(t/1.9),3)
    glow(0,y,132,Y,.76)
    marble(0,y,44,2,t)
    oval(0,y,141,36,P,-.26,1.4)
  })
}
function room(t){
  bg(A)
  at(0,0,.044*sin(t),1+.022*bass,()=>{
    // A geometric progression of portal frames gives a continuous dolly.
    const run=.84*t+.19*clockStep(t*4)
    const o=[122*sin(t*1.19),78*cos(t*1.32)]
    for(let s=0;s<4;s++){
      const a=s*PI/2
      const right=s%2?510:804, edge=s%2?804:510
      at(o[0],o[1],a,1,()=>{
        for(let i=-1;i<7;i++){
          let m=pow(.682,i-frac(run)),n=m*.682
          for(let k=0;k<5;k++){
            const x=(k/2.5-1)*right,y=x+.4*right
            const r=rand((i+floor(run))*38+k+s*9)
            const c=r<.36?'#ffe197':r<.61?'#ffc822':r<.87?'#f3bc27':V
            poly(c,x*m,edge*m,y*m,edge*m,y*n,edge*n,x*n,edge*n);stroke(c,1)
          }
        }
      })
    }
    box(o[0]-185,o[1]-185,370,370,grad(0,-163,0,187,P,M,R))
    glow(o[0],o[1],392,Y,.52)
    const zoom=t<4?1.26:1.68
    at(24*sin(t*2.1),-7+21*sin(t*PI),-.32*cos(t*1.54),zoom,()=>{
      tuningFork(t,true,t*.83)
      at(0,3,.06*t,1,()=>loop(t,316))
      let y=-62-49*bounce(t)
      const radius=(105+10*air)*(1+4*pow(cl((t-7.4)*1.7),3))
      glass(0,y,radius,.05)
      spray(frac(t),0,31,224,W)
      for(let j of [-1,1]){
        const x=j*(213+45*sin(2.2*t))
        at(x,50*j*cos(t),t*2,1,()=>box(-22,-22,44,44,j===1?W:R))
      }
    })
  })
}
function harp(t){
  light(t+1)
  const p=t<2?2*t:t<2.75?4+(t-2)/.75:5+(t-2.75)/.75
  const u=frac(p),y=-117*bounce(p),x=318*cos(t*PI*.9)
  const a=-.082*sin(t*1.57)
  at(0,0,a,1,()=>{
    for(let j of [-1,1]){
      let h=38+22*bass
      oval(0,(419+h)*j,746,419,grad(-460,300*j,479,65*j,M,P,W))
      ctx.save();ctx.clip();glow(-x,156*j,365,Y);glow(x,217*j,412,R,.77);ctx.restore()
    }
    box(-252,-251,504,502,grad(-212,253,181,-253,R+'b0',P+'57',W+'9d'))
    glow(x,y,478,Y,.9)
    for(let j of [-1,1]){
      ctx.lineCap='round'
      wire(K,18,440*j,-28,440*j,154)
      ctx.beginPath();ctx.moveTo(440*j,137)
      ctx.bezierCurveTo(443*j,490,0,389,0,725)
      stroke(K,3)
    }
    for(let k=0;k<9;k++){
      const level=k*12
      let i=u-k*.032
      const amp=51*sin(i*20)*exp(-max(i,0)*5.7)*cl(i*50)
      wire(k?D:K,k?1.15:2.7,-438,level,x,level+amp,438,level)
    }
    spray(u,x,0,142,K,9)
    marble(x-26,y-129,14,1)
    glass(x,y-55,55,.47)
  })
}
function hill(t){
  light(t);glow(100,-83,576,Y)
  const angle=.34*flip(t/2)
  at(0,96,angle,1,()=>{
    box(-1420,0,2840,923,grad(0,0,0,322,K,X))
    const u=t*2,p=frac(u),hop=bounce(u)
    glow(0,42,321,D)
    for(let j=0;j<4;j++){
      let s=(420-j*340-340*p)*Math.sign(angle)
      wire(D,1.3,s,0,s+43,280)
    }
    arc(89*flip(t/2),-18,151,PI,2*PI,1.7,K)
    const x=-161*flip(t/2)
    marble(x,-201-55*bounce(t),199,floor(t)%2?0:4,t)
    glass(95*flip(t/2),-74-155*hop,74,.43)
    marble(303*flip(t/2),-25-60*bounce(u+.31),25,1)
    spray(p,95*flip(t/2),-6,128,W)
  })
}
function draw(){
  mini=false
  if(b<6)foyer(b)
  else if(b<8)strike(b-6)
  else if(b<16)room(b-8)
  else if(b<20)harp(b-16)
  else if(b<24)hill(b-20)
  else if(b<32)pillars(b-24)
  else if(b<36)stillLife(b-32)
  else if(b<40)nocturne(b-36)
  else if(b<48)keys(b-40)
  else if(b<56)mobile(b-48)
  else if(b<64)gates(b-56)
  else if(b<68)variations(b-64)
  else if(b<72)spiral(b-68)
  else coda(b-72)
}

function pillars(t){
  bg(V)
  const squeeze=out(t*2)
  let count=t<2?3:t<6?5:7
  const w=1280/mix(1,count,squeeze)
  const shift=t<2?0:t<6?1:3
  for(let i=-4;i<=4;i++){
    const a=(i+shift+35)%7
    const step=t*2-.23*i
    const h=438+71*sin(t*PI*.5+i)
    const dir=flip(i)
    at(w*i,0,0,w/288,()=>{
      clip(-145,-1000,290,2000,()=>{
        bg([grad(0,-338,17,332,A,W,M),D,M,V,grad(0,-345,0,392,Y,P),A,K][a])
        if(a===2)grid(-145,-790,292,1580,47,W+'4d')
        if(a===5)striation(0,0,277,W,t)
        const k=[0,3,5,4,0,3,2][a]
        const c=[W,W,K,R,W,Y,M][a]
        const head=h-232+31*bounce(step)
        box(-98,head,196,1200,c);disc(0,head,98,c)
        if(a===2||a===1||a===3){
          clip(-98,head,196,710,()=>striation(0,head+112,191,[W,V,D,P][a],t))
        }
        const ang=clockStep(step)*PI/2*dir
        let half=80, radius=(abs(cos(ang))+abs(sin(ang)))*half
        let y=head-98-radius-58*bounce(step)-(hit%count===abs(i)?38*tap:0)
        at(0,y,ang,1,()=>{
          box(-half,-half,2*half,2*half,grad(-half,0,half,0,c,a===2?D:c))
          poly(a===2?D:K,-half,-half,half,-half,half,-half+36*abs(sin(ang)))
          if(a===1||a===3)clip(-half,-half,2*half,2*half,()=>striation(0,0,91,a===1?V:P,.4*t))
        })
        y-=radius+82+62*bounce(step)
        if(!i)glass(0,y,82,.48)
        else marble(0,y,82,k,t*1.6)
        marble(0,y-128-42*bounce(step),43,(k+3)%6)
        if(a%2===0){
          ctx.beginPath()
          for(let j=0;j<90;j++){
            const v=j*7
            ctx.lineTo(108*cos(v*.018+ang),v-49)
          }
          stroke(a===4?K:W,2.5)
        }
      })
    })
  }
}
function nocturne(t){
  // Short negative-space counterphrase before the keyboard fills the frame.
  bg(X)
  const a=clockStep(t*2)*PI*.25
  const z=t<2?.78:1.55
  at(0,0,-.11,z*(1+.06*tap),()=>{
    glow(0,0,542,D,.89)
    const y=79-162*bounce(t)
    for(let k=3;k>=0;k--)at(0,0,a-k*.12,1+.24*k,()=>{
      if(k)wire(k===1?V:D,1.3,-148,148,-148,-148,148,-148,148,148,-148,148)
      else {
        glow(0,0,302,Y)
        box(-148,-148,296,296,grad(0,-144,0,147,Y,W,P))
        poly(D,-129,131,118,-80,91,110)
      }
    })
    loop(t,361,P);glass(0,y,92,.06)
    spray(frac(t),0,138,222,W)
  })
}
function mobile(t){
  bg(W)
  const turn=.4*sin(t*1.72)
  // Suspended arms hinge independently at their own pivot points.
  const z=t<2?.91:t<4?1.68:t<6?1.1:1
  at((t>=2&&t<4?276:0),-17,0,z,()=>{
    glow(-206,-65,539,P,.92);glow(175,50,530,Y)
    box(-412,-194,824,389,grad(-328,-202,392,176,P,Y,R+'a0'))
    glow(0,184,339,M,.73)
    wire(K,2.5,0,-692,0,-149)
    at(0,-149,turn*.63,1,()=>{
      wire(K,5,-329,0,329,0)
      disc(0,0,13,K);disc(0,0,5,W)
      for(let d of [-1,1]){
        at(313*d,0,-turn+sin(t*2.53+d)*.18,1,()=>{
          wire(K,2,0,0,0,144)
          at(0,139,turn*d,1,()=>{
            if(d<0){
              poly(grad(-127,0,0,162,W,Y),-128,0,128,0,0,108)
              glass(0,96,92,.36)
              oval(0,87,184,53,K,-.28,1.5)
              marble(140*sin(t*2),87+37*cos(t*2),15,4)
            }else{
              const v=38*bounce(t*2)
              disc(0,35+v,63,W)
              arc(0,0,101,PI,PI*2,49,K)
              box(-125,-6,250,11,D)
              wire(K,2,0,90,0,224)
              at(0,222,t,1,()=>box(-25,-25,50,50,K))
            }
            disc(0,0,9,K)
          })
        })
      }
      at(0,0,-turn*1.3,1,()=>{
        wire(K,2,0,0,0,173)
        at(0,243,PI*.42*sin(t*1.39),.46,()=>tuningFork(t,true,t*2))
        marble(0,386,31,0,t)
      })
    })
    for(let i=0;i<8;i++)disc(316+i*13,-225,hit%8===i?4:2,K)
    arrow(-444,191,149,PI/2,K)
  })
}
function gates(t){
  light(t*.34)
  const turn=.58+.29*sin(t*.82)
  table(turn,.21+.14*sin(t*.89))
  const s=t<3.75?1.56:1.17
  at(0,169,0,s,()=>{
    const travel=.54*t+.23*clockStep(t*2)
    for(let i=-6;i<=6;i++){
      let x=(i-frac(travel))*472
      const id=(floor(travel)+i+24)%4
      const entry=exp(-pow(x/334,2))
      // A marble brushes a row of vanes. Light travels across the folding faces.
      const a=-.47-2.72*entry
      block(x,154,171,30,338,342,id+5,a)
      const face=dot(cam,[cos(a),sin(a),0])>0?1:-1
      const center=[x+16*face*cos(a),154+16*face*sin(a),171]
      const h=proj([-sin(a),cos(a),0])
      faces.push([dot(cam,center)+1,()=>{
        ctx.save()
        ctx.transform(h[0],h[1],0,-ce,...proj(center))
        disc(0,0,92,id===3?Y:K)
        disc(7,5,86,grad(-80,-57,47,79,...[[Y,M],[K,D],[W,Y],[M,P]][id]))
        ctx.restore()
      }])
      roll(x+217,235,67+172*entry,64,id===2?1:4)
    }
    for(let i=1;i<=4;i++){
      const p=[-160*i,-136,142+92*sin(t*PI-.47*i)]
      roll(...p,47/i,i%2?1:2)
    }
    const p=[34,-135,112+131*bounce(t)]
    roll(...p,109,6)
    flush()
    spray(frac(travel),...proj(p),236,W,16)
  })
}

function variations(t){
  const clips=[mobile,room,harp,pillars,gates,stillLife,foyer,hill,keys]
  const zoom=mix(1,.35,smooth(t/.86))
  const a=cl((t-3)/.91)
  // Pull away from the gate until the moving galleries appear beside it.
  const s=zoom+.024*air+.69*a**3
  at(-28*cos(t)*smooth(t*2),0,0,s,()=>{
    for(let i=0;i<9;i++){
      const x=i%3-1,y=floor(i/3)-1
      mini=i!==4
      const ix=i===4?(t<1.5?4:t<2.5?5:8):(i+floor(t*.9+.22*i))%9
      at(x*1279,y*719,0,1,()=>clip(-641,-361,1282,722,()=>{
        clips[ix](i===4&&t<1.5?8+t:(t+i*.84)%3+1)
      }))
    }
  })
  mini=false
}
function spiral(t){
  bg(M)
  const s=t*1.51+.15*clockStep(t*4)
  const a=-.74*clockStep(t)+.21*t
  at(0,0,a,1,()=>{
    for(let i=-1;i<10;i++){
      const r=679*pow(.71,i-frac(s))
      const id=(i+floor(s)+12)%6
      at(0,0,.31*(i-frac(s)),r/310,()=>{
        const u=grad(-290,234,290,-192,...[[R,P],[W,Y],[K,D],[M,J],[V,W],[Y,R]][id])
        if(id%2===0)box(-311,-311,622,622,u)
        else disc(0,0,315,u)
        for(const j of [-1,1]){
          if(id%2===0)marble(250*j,249,32,1)
          else arc(0,0,281,t+PI*(j-1)*.5,t+PI*(j-1)*.5+1.7,2,id===1?K:W)
        }
      })
    }
    glass(0,0,123+18*air+745*pow(cl((t-3.35)/.65),3))
  })
}
function coda(t){
  bg('#070817')
  const s=.74+3*exp(-3.2*t)
  const a=1-smooth(t/4)
  at(0,-66+.5*a,0,s,()=>{
    glow(19,31,386,D,.67)
    glow(-71,-23,223,M,.54)
    glow(76,-87,200,A,.69)
    const angle=sin(t*.52)*.11-.45
    at(0,-9,angle,.79,()=>{
      tuningFork(t,true,.57+.32*cos(t*.61))
      glow(0,58,139,V,.45)
      marble(0,-98,86,1)
      arc(0,-98,89,PI/3,PI*1.3,3,Y)
      glass(0,-98,92,.082)
    })
    at(0,-16,-.19,1,()=>loop(t*.16+1.24,232,W))
    spray(t*.6,0,0,348,V,28)
  })
  at(0,153,0,.79,()=>word((t-1.1)*.31,W))
  ctx.save()
  ctx.globalAlpha=smooth((t-4)*.89)
  ctx.fillStyle=P;ctx.font='500 14px Arial';ctx.textAlign='center'
  ctx.letterSpacing='4px'
  ctx.fillText('KOLOTO   /   CEDAR SHED',0,263)
  ctx.restore()
}
