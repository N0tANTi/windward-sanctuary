const flip=t=>floor(t)%2?-1:1
function awake(t){
  bg(R)
  const d=sin(snap(t*2)*1.3)
  at(0,0,.09*d,(1+.4*exp(-5*t))*(1+.12*tap),()=>{
    for(let i=0;i<6;i++)almond(1005-106*i,550-i*66,[K,P,R,K,W,R][i])
    ring(16,0,i=>poly(i%2?Y:W,271,0,328+43*air,7,311+43*air,-10))
    eye(0,0,260,blink(t/1.48+.26),d,B)
  })
}
function title(t,end=false){
  bg(B)
  if(end)t=min(t,7.49)
  at(0,0,-.06,1,()=>{
    ray(D,snap(t*2)*.019,16,.11)
    confetti(t,45)
    for(let j of [-1,1])at(515*j,250*j,.21-PI*.5,.94,()=>{
      checker(-240,-51,9,2,54,K,W)
      star(j*52,0,98+tap*20,Y,9,.46,t*j)
    })
    word(t+.16,end)
    if(end&&t>1.7)at(0,205,.035,out((t-1.7)*3),()=>{
      poly(K,-218,-23,216,-25,210,24,-213,25)
      ctx.fillStyle=W;ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.font='900 25px Arial'
      ctx.fillText('KOLOTO    /    CEDAR SHED',0,2)
    })
  })
}
function conveyor(t){
  bg(Y)
  const a=t<4?-.14:.14
  at(0,0,a,(t<4?1.6:1)*(1-.13*out(t%4)),()=>{
    for(let j=-2;j<=2;j++){
      const dir=flip(j),h=j*236
      const offset=dir*((t*128+snap(t*2)*100)%766)
      box(-1120,h-119,2240,238,[B,P,Y,T,R][2+j])
      for(let i=-5;i<=5;i++){
        let x=383*i+offset
        if(abs(x)>1090)continue
        if((i+j)%2&&t>=4){
          star(x,h,124,K,16,.49,.6*dir*t)
          ball(x,h,66,i%2?B:R,t*4)
        }else eye(x,h+15,157,blink((t-.21*i-.24*j)*.51+.18),dir*.82*cos(snap(t)),i%2?B:R)
        star(x+189,h+32*dir,29+18*tap,W)
      }
    }
  })
}
function squeeze(t,duet=false){
  bg(duet?P:T)
  let twist=t<4?0:PI*.37
  const a=(duet?PI*.48*snap(t/2):twist)-.24+.17*sin(t*2)
  const w=156+116*sin(snap(t*2)*1.23)+22*air
  confetti(t,42)
  at(40*sin(t),0,a,1,()=>{
    for(let j of [-1,1]){
      at(0,j*305,0,1,()=>{
        poly(K,-950,0,-176,-96,138,10,431,-56,940,50,428,28,151,81,-180,-20)
        star(352*j,-35*j,83+41*tap,Y,5,.26,t)
      })
      touch(w*j,0,j<0?0:PI,1.06,j<0?Y:R,j<0?R:B)
    }
    if(duet){
      for(let k=-5;k<=5;k++){
        const r=w*pow(.79,abs(k))
        ellipse(0,k*(63+28*bass),r,91,abs(k)%2?B:K,3)
      }
      eye(0,0,w*.93,blink(t*.75+.27),sin(t*3),T,0,false)
      for(let j of [-1,1])eye(0,j*(202+90*bass),w*.45,blink(t+.62),j,R,0,false)
    }else at(0,0,0,w/152,()=>{
      disk(0,0,152,W,6);pupil(0,0,120,B,1.8*t)
    },pow(152/w,.68))
  })
}
function waitForIt(t){
  if(t<4){
    bg(P)
    const r=snap(t*2)*.25
    at(0,0,0,1+.16*tap,()=>{
      for(let j=9;j>0;j--)star(0,0,91*j,[R,K,Y,P][j%4],6,.67,r+.18*j)
      ball(0,0,102,B,t*4)
    })
  }else{
    bg(K)
    const u=t-4, grow=pow(cl((u-2.25)/1.75),4)
    at(0,0,grow*.9,1+grow*13,()=>{
      // In the near-silent bar the eyelid narrows to a slit.
      const h=1-.91*smooth(u/.8)+.91*smooth((u-2.2)/.74)
      almond(269,139*h+12,P)
      eye(0,0,235,h,.77*sin(u*3)*(1-cl(u/3)),R,0,false)
      for(let j of [-1,1])star(340*j,0,12+9*tap,Y)
    })
  }
}
// Concertina petals. Alternate rings ratchet in opposite directions.
function blossom(t,solo=false){
  bg(B)
  const wide=t<2||t>=4&&t<6.5||solo
  const macro=wide?1:1.84
  const drift=wide?0:217*flip(t/4)
  const spin=.20*t+.085*snap(t*4)
  at(drift,0,-.07,macro*(1+.18*exp(-t*7)),()=>{
    ray(D,-spin*.24,24,.085)
    confetti(t,74)
    for(let j of [-1,1]){
      at(j*467,0,-spin*j,1,()=>{
        star(0,0,113+30*tap,Y,9,.34)
        disk(0,0,38,R);star(0,0,24,K)
      })
    }
    for(let z=0;z<2;z++){
      let n=z?10:18
      ring(n,z?spin:-spin*.62,i=>{
        let d=1+.045*sin(i*2+t*3)+bass*.15+air*.043
        at(0,0,0,d*(.75+.25*out(t*2)),()=>{
          if(!z){
            cut(i%2?T:W,'M120 0 Q240 -84 348 -8 Q301 56 120 0')
            poly(K,193,0,311,-6,245,8)
          }else{
            ellipse(179,0,100,64,i%2?R:P,4)
            ellipse(200,0,48,24,i%2?P:R)
            disk(237,0,12,Y)
            poly(K,112,-4,210,2,123,13)
          }
        },1)
      })
    }
    star(0,0,163+14*tap,Y,22,.82,-spin)
    eye(0,4,129,blink(.4+t*.51),sin(t*2)*.52,T,spin*.06,false)
  })
}
function bite(t,solo=false){
  bg(t<4?Y:T)
  // Opposing serrated jaws bounce separately on the attack and the bass tail.
  const g=113+86*bass+38*air
  const a=t<4?-.17:.2
  const zoom=solo?1:t<2?1:t<4?1.46:t<6?.85:1.24
  at(0,0,a,zoom,()=>{
    box(-1350,-g,2700,g*2,K)
    const dx=snap(t*2)*93
    for(let j of [-1,1]){
      at(0,-g*j,j>0?0:PI,1,()=>{
        box(-1350,-76,2700,78,R)
        const offset=(dx%148)+(j===1?74:0)
        for(let i=-9;i<=8;i++){
          let x=offset+i*148
          poly(W,x+5,-2,x+72,90+9*sin(i),x+142,-2)
          poly(P,x+11,1,x+72,84,x+48,-3)
          at(x+23,-58,0,1,()=>poly(P,-13,3,83,0,12,12))
        }
        checker(-1152+(dx%96),-221,51,2,48,K,t<4?Y:B)
      })
    }
    for(let i=-2;i<=2;i++){
      let x=(i+frac(snap(t)*.48))*490-218
      ball(x,12*sin(x),g*.66,(i-floor(snap(t)*.48))%2?B:T,x*.012)
      star(x+235,0,44+46*tap,Y,5,.26,-t)
    }
  })
}

function draw(){
  if(b<4)awake(b)
  else if(b<8)title(b-4)
  else if(b<16)conveyor(b-8)
  else if(b<24)squeeze(b-16)
  else if(b<32)waitForIt(b-24)
  else if(b<40)blossom(b-32)
  else if(b<48)bite(b-40)
  else if(b<56)flight(b-48)
  else if(b<64)snakes(b-56)
  else if(b<72)squeeze(b-64,true)
  else if(b<80)stairs(b-72)
  else if(b<88)tiles(b-80)
  else if(b<96)tunnel(b-88)
  else if(b<104)returnEye(b-96)
  else title(b-104,true)
  // Let an element of the incoming shot cross the seam in advance.
  if(b>39.4&&b<40){
    const u=smooth((b-39.4)/.66)
    for(const j of [-1,1])at(0,0,-.17+(j<0?PI:0),1,()=>{
      const y=-585+450*u
      box(-1100,y-650,2200,650,Y)
      box(-1100,y-76,2200,76,R)
      checker(-1152,y-221,51,2,48,K,Y)
      for(let i=-8;i<8;i++){
        let x=i*148+(j===1?74:0)
        poly(W,x+5,y,x+72,y+90,x+142,y)
        poly(P,x+11,y,x+72,y+84,x+48,y)
      }
    })
  }
  if(b>55.32&&b<56)
    swimmer(-1380+1270*smooth((b-55.32)/.68),0,b-56,1.2)
  if(b>71.28&&b<72){
    const u=smooth((b-71.28)/.72)
    ball(35*u,34*u-204*sin(u*PI),114*out(u*4),R,U*u)
  }
}

function moth(t,swap=false){
  const flutter=abs(cos(PI*t*1.48+air*.45))
  for(const j of [-1,1]){
    at(0,0,0,j*(.26+.74*flutter),()=>{
      const a=swap?T:R
      cut(a,'M6 41 C23 -104 260 -315 354 -231 Q291 -166 313 -131 Q268 -111 275 -63 Q210 -13 105 20 C331 5 175 160 245 242 Q47 174 6 41')
      cut(K,'M20 25 Q185 -217 305 -208 L227 -74Z')
      cut(Y,'M23 6 Q60 -108 229 -201 Q293 -218 242 -125 Q221 -51 23 6')
      eye(157,-96,91,blink(.31+t*.45),.22,swap?R:B,-.66,false)
      for(let i=0;i<6;i++)disk(303-i*12,-188+i*23,6+i*.78,W)
      cut(P,'M20 26 Q261 -28 195 171 Q142 170 20 26')
      cut(K,'M91 42 C219 12 174 109 200 148 Q127 126 91 42')
      star(149,78,36,Y,5,.42,t*.4)
      for(let i=0;i<3;i++)poly(W,28,24,114-i*10,65+i*18,93-i*9,63+i*14)
    },1+.15*(1-flutter))
    at(0,0,0,j,()=>{
      cut(Y,'M2 -34 Q15 -107 43 -136 Q19 -98 11 -29')
      disk(45,-135,9,Y)
    },1)
  }
  ellipse(0,29,18,89,K)
  for(let i=0;i<6;i++)ellipse(0,-12+i*20,15-i*.83,6,T)
  disk(0,-46,27,W);disk(0,-47,16,K);disk(-6,-51,4,W)
}
function flight(t,solo=false){
  bg(K)
  for(let i=0;i<38;i++){
    const x=1400*rand(i)-700,y=850*frac(rand(i*7)+t*.23)-425
    if(i%3)star(x,y,9+rand(i)*35+tap*22,colors[i%5],4,.20,t*.41)
    else at(x,y,.09,1,()=>poly(D,-14,-115,1,82,14,-128))
  }
  const z=solo?1:t<2.25?1.12:t<4?2.2:t<6.5?.69:1.43
  at(77*sin(t*1.8),-27*cos(t*PI),.27*sin(t*1.45),z*(1+bass*.08),()=>{
    for(let i=0;i<6;i++)at(587*cos(i*PI/3),438*sin(i*PI/3)+51*sin(i+t*4),
      .23+.16*cos(t+i),.56,()=>moth(t+.29*i,true))
    at(0,23,0,1,()=>moth(t))
  })
}
function swimmer(x,y,t,s){
  at(x,y,0,s,()=>{
    const y0=x=>sin(.0075*x+3.8*t)*119
    const head=233+200*sin(t*1.86)+49*tap
    for(let j=59;j>=0;j--){
      const x=head-j*22
      disk(x,y0(x),94+sin(j*.38-t)*13,[K,K,P,P,R,R,Y,Y][j%8])
    }
    const slope=Math.atan(.89*cos(.0075*head+3.8*t))
    at(head,y0(head),slope,1,()=>{
      const l=120+128*air
      poly(R,0,1,l+72,-49,l,-2,l+80,15,l,14,0,16)
      ellipse(5,-11,138,114,T,5)
      eye(-24,-17,89,blink(t*.5+.25),.38,Y,.04)
      disk(107,-16,9,K)
      poly(K,138,13,43,40,132,32)
      poly(W,102,25,93,72,122,20)
    })
  })
}
function snakes(t,solo=false){
  bg(B)
  for(let i=0;i<5;i++)specks(i*360-694,-213*flip(i),2.2,D)
  confetti(t,25)
  if(t<3.75||solo)swimmer(-110,0,t,1.2)
  else for(let j of [-1,1])at(0,-j*178,-.09,j,()=>swimmer(10,0,t+j,.94),.81)
}
function stairs(t,solo=false){
  bg(P)
  let q=snap(t*2)*.5
  at(0,20,0,t<4||solo?1:-1,()=>{
    const p=t%1, h=4*p*(1-p)
    // Camera tracks one riser per quarter. The pupil lands at each integer beat.
    for(let k=0;k<3;k++){
      const back=k<2
      const w=back?126:251,z=w*.46
      const phase=back?frac(t*.66):p
      const cy=k===0?-322:k===1?-139:151
      for(let i=8;i>=-8;i--){
        const x=(i-phase)*w-w*.5, y=(i-phase)*z+cy
        const ix=i+floor(back?t*.66:t)+30
        box(x,y,w+1,1650,k===0?R:k===1?B:ix%2?Y:T)
        poly(k===2?K:k===0?'#c82836':D,x+w,y,x+w+z,y-.69*z,x+w+z,y+z*.31,x+w,y+z)
        poly(k===2?W:k===0?Y:T,x,y,x+w,y,x+w+z,y-.69*z,x+z,y-.69*z)
        if(!back){
          const dist=abs(i-p)
          if(dist<.55)ellipse(x+.63*w,y-z*.34,91*(1-h*.63),19,K)
          poly(K,x,y,x+24,y+5,x+21,y+1000,x,y+1000)
          star(x+w*.55,y+116,50,ix%2?R:B,5,.43,q*.65)
        }
      }
    }
    const squash=1+.21*exp(-min(p,1-p)*20)-.09*sin(p*U)
    const radius=114
    at(35,110-radius/squash-222*h,0,squash,()=>ball(0,0,radius,R,t*PI),1/squash)
    for(let j of [-1,1])at(j*(155+104*h),66-94*h,j*-.6,j,()=>{
      star(0,0,54*(1-h),Y,6,.34)
    },1)
  },1)
}

function tiles(t){
  const motifs=[blossom,stairs,snakes,flight,bite,squeeze,awake]
  // The onset counter advances one tile at a time, not the entire picture.
  const n=hit-cues[Math.ceil(80*90/7)][3]
  const split=t<4?2:3
  const rows=t<4?2:1
  const w=1280/split,h=720/rows
  bg(K)
  for(let i=0;i<rows*split;i++){
    const k=(2*i+max(0,floor((n-i+3)/4)))%motifs.length
    const x=w*((i%split)+.5)-640,y=h*(floor(i/split)+.5)-360
    at(x,y,0,1,()=>{
      ctx.beginPath();ctx.rect(-w/2+4,-h/2+4,w-8,h-8);ctx.clip()
      // Track the head inside the tall, narrow strip.
      let offset=k===2&&split===3?110-1.2*(233+200*sin((t+i)*1.86)):0
      at(offset,0,0,h/720,()=>motifs[k](t+i,true))
    })
  }
}
function tunnel(t){
  // Logarithmic depth. Each leaf moves continuously through the camera plane.
  bg(K)
  const d=t+.65*snap(t*2)+.04*bass
  let head=floor(d)
  for(let j=head-2;j<=head+9;j++){
    const z=pow(1.58,d-j)
    const c=[R,P,K,W,B,T,Y,K][(j+80)%8]
    const a=j*.13+t*.46
    const v=(j+80)%4
    at(sin(a)*83,cos(a*.79)*57,a,z,()=>{
      if(v===0){
        star(0,0,750,c,11,.77)
        ring(11,0,()=>poly(K,469,0,661,15,517,27))
      }
      if(v===1){
        disk(0,0,648,c,6)
        ring(20,-t*.16,i=>ellipse(540,0,91,50,i%2?W:R))
      }
      if(v===2){
        almond(992,489,c,4)
        for(let j of [-1,1])star(j*737,0,90,Y,4,.25)
      }
      if(v===3){
        disk(0,0,645,c,5)
        ray(c===W?K:B,0,22,.069,640)
      }
    })
  }
  const a=(d+6)*.13+t*.46
  eye(sin(a)*83,cos(a*.79)*57,88*(1+.17*tap+2.6*pow(cl(t-7),3)),
    blink(t*.51+.45),0,B,.12*sin(t),false)
}
function returnEye(t){
  bg(R)
  const z=1+.75*exp(-5*t)+.04*bass
  at(0,0,-.06,z,()=>{
    const r=1-smooth((t-5.2)/2.8)
    const h=t>6?1-smooth((t-7)*1.4):blink(t*.5+.27)
    for(let i=5;i>0;i--){
      const size=286+i*161+14*sin(t*4-i)+tap*25
      almond(size,(size*.6)*(r*.8+.2),[K,R,W,P,K,Y][i],4)
    }
    if(t<5.8)for(let j of [-1,1])star(j*317,12,51+tap*19,Y,4,.21,t*j)
    eye(0,0,259,h,.93*sin(snap(t)*2.3)*r,B)
  })
}
