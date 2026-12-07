// Fox surfaces share the same profile at every heading. Markings sit directly on that skin.
function foxProfile(rows,u){
 let i=0
 while(i<rows.length-2 && u>rows[i+1][0])i++
 const a=rows[i],b=rows[i+1],left=rows[max(0,i-1)],right=rows[min(i+2,rows.length-1)]
 const step=b[0]-a[0],v=clamp((u-a[0])/step),v2=v*v,v3=v*v2
 return a.slice(1).map((value,j)=>{
   const k=j+1,change=(b[k]-value)/step
   const tangent=slope=>Math.sign(change)*clamp(Math.sign(change)*slope,0,2.5*abs(change))*step
   const m=tangent((b[k]-left[k])/(b[0]-left[0])),n=tangent((right[k]-value)/(right[0]-a[0]))
   return (2*v3-3*v2+1)*value+(v3-2*v2+v)*m+(-2*v3+3*v2)*b[k]+(v3-v2)*n
 })
}
const peltMix=(a,b,u)=>lerp(color(a),color(b),clamp(u))
const dotFox=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// Smooth normals follow both the changing cross-section and the flexed spine.
function foxSkin(rows,omitFace,orientation=0){
 const n=rows[0].length
 for(let i=0;i<rows.length;i++){
   const row=rows[i],center=mul(row.reduce((v,r)=>add(v,r.p),[0,0,0]),1/n)
   for(let j=0;j<n;j++){
     const around=sub(row[(j+1)%n].p,row[(j+n-1)%n].p)
     const along=sub(rows[min(i+1,rows.length-1)][j].p,rows[max(0,i-1)][j].p)
     let normal=unit(cross(around,along))
     const facing=orientation||dotFox(normal,sub(row[j].p,center))
     if(facing<0)normal=mul(normal,-1)
     row[j].n=row[j].seamNormal??normal
   }
 }
 function emit(v,i,j){vert(v.p,v.c,v.n,1+i/(rows.length-1),j/n)}
 for(let i=1;i<rows.length;i++)for(let j=0;j<n;j++){
   if(omitFace && omitFace(i-1,j))continue
   const k=(j+1)%n,a=rows[i-1][j],b=rows[i][j],c=rows[i][k],d=rows[i-1][k]
   emit(a,i-1,j);emit(b,i,j);emit(c,i,j+1);emit(a,i-1,j);emit(c,i,j+1);emit(d,i-1,j+1)
 }
}
// Low, leaf-shaped overlaps with a full root and a few loose hairs at the tip.
// The largest locks shape the cheek even at the film's wide angle.
function foxLock(transform,start,end,width,thick,normal,inPlane,base,tip){
 const widths=[.06,.73,1,.84,.53,.20,.015]
 foxSkin(widths.map((w,i)=>{
   const u=i/(widths.length-1),line=lerp(start,end,u)
   const center=add(line,mul(normal,thick*.53*sin(PI*u)))
   return seq(12,(_,v)=>{
     const th=v*TAU
     const p=add(center,add(mul(inPlane,width*w*cos(th)),mul(normal,thick*w*sin(th))))
     return {p:transform(...p),c:peltMix(base,tip,ease(.12,.89,u)*.79+.14*max(0,sin(th)))}
   })
 }))
}
const faceProfile=[
 [-.242,.008,-.002,.013],[-.214,.12,-.095,.12],[-.155,.204,-.152,.197],
 [-.070,.238,-.158,.222],[.018,.23,-.157,.202],[.099,.196,-.148,.167],
 [.168,.148,-.129,.117],[.232,.109,-.109,.065],[.310,.073,-.090,.016],
 [.366,.041,-.073,-.013],[.381,.009,-.054,-.035]
]
function cheekPoint(z,theta,s,offset=0){
 const [w,low,high]=foxProfile(faceProfile,z)
 return [s*(w+offset)*cos(theta),(low+high)*.5+((high-low)*.5+offset)*sin(theta),z]
}
function foxFace(H,t,listen,back,run,flight,blink,gaze){
 const apply=p=>H(...p)
 const ivory=0xfffae6,coal=0x403034
 const faceAt=(s,z,theta,offset)=>apply(cheekPoint(z,theta,s,offset))
 foxSkin(seq(28,(_,u)=>{
   const z=mix(-.242,.381,u*28/27)
   return seq(32,(_,v)=>{
     const th=v*TAU,y=sin(th)
     const crown=ease(.01,.89,y)*(1-.63*ease(.1,.28,z))
     let c=peltMix(ivory,0xdcbfa1,crown*.9)
     const mask=ease(-.09,.19,z)*(1-ease(.19,.33,z))*ease(-.36,-.02,y)*(1-ease(.35,.67,y))
     c=peltMix(c,0xbf9b83,mask*.69)
     return {p:faceAt(1,z,th,0),c}
   })
 }))
 // Almond lids wrap the two sides of the tapering skull. Iris, lid and highlight
 // use the same curved surface so that they also read from the three-quarter view.
 for(const s of [-1,1]){
   for(let i=0;i<3;i++){
     const h=.005-.050*i
     foxLock(H,[s*.145,h+.043,.135-.021*i],[s*(.255-.021*i),h-.011-.034*i,-.182+.041*i],
       .067-.005*i,.031,[s,.08,0],[0,1,0],i===1?0xf4dfc4:0xecd8be,0xfff4de)
   }
   const eye=(u,v,off)=>{
     const z=.126+.078*u
     const theta=.36+.11*u+1.12*v*(1-.956*blink)
     return faceAt(s,z,theta,off)
   }
   function ribbon(point,from,to,shade,segments=14){
     let last
     for(let i=0;i<=segments;i++){
       const u=mix(-1,1,i/segments),pair=[point(u,from(u)),point(u,to(u))]
       if(last){tri(last[0],pair[0],pair[1],shade);tri(last[0],pair[1],last[1],shade)}
       last=pair
     }
   }
   const arch=u=>max(0,1-u*u)**.81
   ribbon((u,v)=>eye(u,v,.003),u=>-.23*arch(u),u=>.26*arch(u),coal)
   ribbon((u,v)=>eye(u*.91,v,.005),u=>-.179*arch(u),u=>.174*arch(u),0xdfbd8e)
   const pupilOffset=.028+.15*gaze
   ribbon((u,v)=>eye(u*.64+pupilOffset*.5,v,.007),u=>-.171*arch(u),u=>.171*arch(u),0x96633d)
   ribbon((u,v)=>eye(u*.52+pupilOffset*.5,v,.0085),u=>-.152*arch(u),u=>-.025*arch(u),0xd8a457)
   ribbon((u,v)=>eye(u*.29+pupilOffset,v,.010),u=>-.139*arch(u),u=>.163*arch(u),0x392b2c,12)
   const glint=eye(pupilOffset+.14,.086,.012)
   if(blink<.8)ball(glint,.012,.012*(1-blink),.012,0xfffae6,0,10,6)
   ribbon((u,v)=>eye(u,v,.0038),u=>.255*arch(u),u=>.32*arch(u),0x9a7964)
   // A soft ochre tear line and the whisker follicles follow the muzzle.
   ribbon((u,v)=>faceAt(s,.163+.085*(u+1)/2,-.08-.17*u+v,.002),
     u=>-.048*arch(u),u=>.052*arch(u),0xe0be9b,10)
   const mouth=(z,h)=>faceAt(s,z,h,.003)
   sweep([mouth(.226,-.59),mouth(.265,-.60),mouth(.318,-.51),mouth(.356,-.40)],
     [.0008,.0034,.0038,.001],0x97775f,6)
   for(let i=0;i<3;i++){
     const root=cheekPoint(.252+.025*i,-.26+.1*(i%2),s,.002)
     ball(apply(root),.0038,.003,.004,0xaa8b76,0,6,4)
     const tip=[root[0]+s*(.125-.014*i),root[1]-.008-.012*i,root[2]-.11+.012*i]
     sweep([apply(root),apply(lerp(root,tip,.56)),apply(tip)],[.0017,.0012,.0004],0xd9c8b3,5)
   }
   // A cupped ear, coloured on the inside of the bowl and tipped on the back.
   const twitch=.16*sin(PI*listen)**2+.045*sin(t*2.3+.8*s)
   const opening=.27+.33*back-.60*run-.25*flight+s*twitch
   foxSkin(seq(14,(i)=>{
     const u=i/13
     const [w,depth]=foxProfile([[0,.115,.066],[.17,.122,.061],[.50,.087,.045],[.83,.041,.024],[1,.004,.004]],u)
     return seq(28,(_,v)=>{
       const theta=TAU*v,inner=sin(theta),edge=cos(theta),earX=edge*w
       const centerX=s*(.122+.108*u+.028*run*u)
       const front=inner*depth-.047*ease(.22,.86,inner)*sin(PI*u)**.80
       const px=centerX+s*(earX*cos(opening)+front*sin(opening))
       const pz=-.095-.071*u-.083*run*u+front*cos(opening)-earX*sin(opening)
       const py=.112+(.311-.064*run)*u+.007*sin(PI*u)
       let c=peltMix(0xe7d5b9,0xb89781,.65*ease(.2,.92,u)*(1-ease(-.1,.5,inner)))
       const bowl=ease(.28,.69,inner)*ease(.05,.26,u)*(1-ease(.75,.96,u))
       c=peltMix(c,peltMix(0xad7778,0xe6ae98,u*.82+abs(edge)*.22),bowl)
       c=peltMix(c,0x735d58,.83*ease(.71,.96,u))
       return {p:H(px,py,pz),c}
     })
   }))
 }
 // The nose leather curves down into a small chin instead of ending in a sphere.
 foxSkin(seq(8,(i)=>{
   const u=i/7,[w,low,high]=foxProfile([[0,.04,-.078,-.014],[.33,.052,-.081,-.008],[.77,.038,-.070,-.017],[1,.004,-.047,-.037]],u)
   return seq(16,(_,v)=>({p:H(w*cos(v*TAU),mix(low,high,.5+.5*sin(v*TAU)),.335+.054*u),
     c:peltMix(0x332c32,0x614d4d,.43*max(0,sin(v*TAU)))}))
 }))
 // A small vermilion leaf follows the slope of the brow.
 for(const s of [-1,1]){
   let last
   for(let i=0;i<=10;i++){
     const u=i/10,z=mix(.045,.151,u),w=.09*sin(PI*u)**1.12
     const pair=[faceAt(s,z,PI/2,.004),faceAt(s,z,PI/2-w,.004)]
     if(last){tri(last[0],pair[0],pair[1],0xb86751);tri(last[0],pair[1],last[1],0xb86751)}
     last=pair
   }
 }
}
