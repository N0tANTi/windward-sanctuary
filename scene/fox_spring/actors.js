function guardian(){
 // Geometry in a local frame; translated, turned and clipped at the water by the renderer.
 kind=JADE
 const teal=0x457065,light=0x7b956f,gold=0xd1b861,dark=0x203e42
 ball([0,.08,0],1.21,.871,.945,teal,0,18,9)
 for(const s of [-1,1]){
   const q=(x,y,z)=>[x*s,y,z]
   ball(q(.44,.047,.796),.416,.284,.159,dark,s*.3,10,5,.14*s)
   kind=JADE
   // Chiselled brow, cheek plates and curling stone whiskers.
   sweep([q(.032,.134,1.04),q(.365,.332,.957),q(.83,.366,.69),q(1.09,.59,.43)],
     [.113,.171,.155,.019],light)
   for(let j=0;j<4;j++)
    sweep([q(.81,.34-j*.22,.28),q(1.13,.29-j*.202,.35),q(1.44-j*.081,.53-j*.316,.17)],
    [.25,.16,.004],j%2?teal:light)
   const curl=[q(.18,-.155,1),q(.415,-.328,1),q(.734,-.303,.884),q(.864,-.13,.788),q(.775,-.049,.847),q(.667,-.102,.906)]
   sweep(curl,[.076,.134,.138,.101,.071,.024],0x759880)
   sweep([q(.23,-.24,.87),q(.43,-.55,.77),q(.275,-.872,.535)],[.17,.195,.009],teal)
   sweep([q(.72,.48,0),q(1.11,.7,.06),q(1.20,1.09,.06),q(1.096,1.38,.064)],[.214,.187,.149,0],light)
   kind=BRASS;ball(q(1.116,-.38,.311),.081,.151,.083,gold)
   // A spiral inlay winds over the curved temple stone.
   const temple=[]
   for(let j=0;j<=30;j++){
     const v=j/30,ang=v*TAU*1.12,ry=.22*(1-v*.8)
     const y=.02+ry*sin(ang),z=-.35+ry*1.4*cos(ang)
     const x=1.218*sqrt(max(.001,1-((y-.08)/.871)**2-(z/.945)**2))
     temple.push(q(x+.008,y,z))
   }
   sweep(temple,temple.map((_,i)=>.006+.014*sin(PI*i/30)),0xad9760,6,Y)
   const seam=[q(.17,.33,1.02),q(.38,.425,.969),q(.62,.448,.872),q(.83,.46,.767),q(.99,.54,.61)]
   sweep(seam,[.006,.016,.019,.014,.004],0xbfa762,7)
   for(let j=0;j<3;j++){
     const p=q(.33+j*.17,.434+j*.018,.97-j*.077)
     sweep([p,shift(p,s*.031,.055,-.012),shift(p,s*.13,.083,-.047)],[.005,.015,.002],0xd3bd7e,6)
   }
   kind=JADE
 }
 sweep([[0,.23,.938],[0,-.094,1.123],[0,-.539,1.109]],[[.135,.142],[.224,.172],.011],light,8,X)
 sweep([[0,-.393,.45],[0,-.7,.557],[0,-1.014,.51]],[.381,.287,.007],light)
 kind=BRASS;ball([0,.427,.961],.102,.182,.087,gold,0,6,4)
 kind=JADE
 for(let j=0;j<10;j++){
   const a=j*TAU/10
   sweep([polar(.75,a,.53),polar(.926,a,.8),polar(.99,a,1.036)],[.23,.175,.003],j%2?light:teal,6)
 }
}
function lotus(origin,t,u){
 kind=LOTUS
 for(let k=0;k<3;k++)for(let j=0;j<8;j++){
   const a=TAU*j/8+k*.42+.049*sin(t)
   const reach=(.93-k*.225)*(.34+.65*u)
   const tipHeight=1.25+k*.178+.29*(1-u)+.035*sin(a*4+t)
   const petal=(v,across)=>{
     const width=(.22-.039*k)*sin(PI*v)**.72
     const point=add(origin,polar(mix(.07,reach,v),a,.78+(tipHeight-.78)*v**1.55))
     return add(point,polar(across*width,a+PI/2,abs(across)*.057*sin(PI*v)))
   }
   const rootColor=color(k===0?0xb45d91:k===1?0xdb819a:0xf4ae73)
   const tipColor=color(j%3?0xffe5dd:0xf5e7f5)
   for(let row=0;row<6;row++)for(let col=-2;col<2;col++){
     const v=row/6,z=(row+1)/6,x=col/2,y=(col+1)/2
     const pigment=(f,q)=>lerp(rootColor,tipColor,clamp(.09+.84*f+.10*abs(q)+.055*cos(q*9)*sin(PI*f)))
     const A=petal(v,x),B=petal(v,y),C=petal(z,y),D=petal(z,x)
     tri(A,B,C,pigment(v,x),pigment(v,y),pigment(z,y));tri(A,C,D,pigment(v,x),pigment(z,y),pigment(z,x))
   }
 }
 kind=GLOW
 for(let j=0;j<17;j++){
   const a=j*2.399,r=.03+.17*sqrt(j/17)*u
   const stamen=add(origin,polar(r,a,1.29+.24*u+.028*sin(j+t)))
   rod(add(origin,polar(.03,a,1.05)),stamen,.012,.009,0xe5ac5d,5)
   ball(stamen,.022,.038,.022,0xffe8a0,0,7,4)
 }
}
function effects(t,s,center){
 kind=BRASS
 for(let i=0;i<7;i++){
   const a=i*2.1+.29*sin(i*7)+t*.075,p=polar(2.18-.199*sin(i*71),a,waterY+.015+.007*sin(i+t))
   rod(p,shift(p,0,.026,0),.14,.14,i%2?0xb4a143:0xdbb940,14)
 }
 for(const [k,p] of lamps.entries()){
   kind=FLAME
   const base=shift(p,0,.79,0)
   for(let j=0;j<4;j++){
     const a=t*5+k+TAU*j/3,b=add(base,polar(j?.127:0,a))
     const h=(j?.36:.64)*(1+.15*sin(2*a))*(1-.86*dim(s))
     sweep([b,shift(b,0,h*.26,0),add(b,polar(.063,a,h*.62)),add(b,polar(.094,a-1,h))],
     [.07,j?.089:.16,j?.04:.083,.001],0,7,null,[0xffa135,0xfff29d,0xffcf59,0xff6b45])
   }
 }
 if(s>1.5){
   // The crown closes around the offering, then opens wider than before.
   const open=s<STORY.give-1?ease(2.42,3.53,s):s<STORY.bloom?mix(1,.1,ease(STORY.give-1,STORY.give-.1,s)):mix(.1,1.28,ease(STORY.bloom,STORY.bloom+1.6,s))
   // Thin curling filaments grow out of the glowing crown.
   kind=GLOW
   if(open>.02)for(let j=0;j<9;j++){
     const a=j*TAU/9+t*.59,h=open*(.71+.32*sin(t*3.71+j))
     const pts=seq(8,(_,u)=>add(center,polar(.41+.17*sin(a+u*7.1),a+u*.87,1.12+u*h)))
     sweep(pts,seq(8,(_,u)=>(1-u)*.042*open),j%3===0?0x88febd:j%3===1?0xff71bc:0xffdb82,4)
   }
   lotus(shift(center,0,-.3*(1-open),0),t,open)
 }
 kind=FLAME
 for(let i=0;i<105;i++){
   const a=i*17.36+t*.2,k=(i*.137+t*.41)%1
   const p=i<30?add(lamps[i%2],polar(.171,a+k,1+k*1.03)):
    i<61?add(center,polar(.57+.49*k,a,1.07+1.53*k)):polar(3+i%6+.31*sin(a),a*.19,2+1.36*sin(a*3.1))
   if(i>=30 && i<61 && s<2.68)continue
   const w=(i<30?.016:.024)*sin(k*PI)
   ball(p,w,w*(i<61?1.94:1),w,i%3?0xffe99a:0xc1fff2,0,4,2)
 }
}
