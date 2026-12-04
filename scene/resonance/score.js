// Camera-space coordinates in design pixels, z toward the observer.
// Every transform is a function of an absolute frame number.
function sculpture(f,put){
 const tau=Math.PI*2
 const hit=(start,duration=3)=>Math.exp(-(f-start)/duration)
 if(f<216){
   let t=f-144,alter=f>=192
   let roll=-.5+.55*Math.sin(t*.058)
   let accent=Math.exp(-(t%12)*.44)
   const size=alter?162+87*hit(192):183+145*hit(144)
   put(alter?4:1,0,0,0,0,size+14*accent,.49*Math.sin(t*.16),.39+t*.054,t*.031,-t*.07)
   for(let i=0;i<7;i++){
     let birth=144+i*4
     if(f<birth)continue
     let a=tau*i/7-t*.05-1.4-.68*hit(birth,6)+(alter?1.1-1.1*hit(192,4):0)
     let radius=390+134*hit(birth,1.75)
     const x=radius*Math.cos(a),y=.52*radius*Math.sin(a)
     const z=119*Math.sin(a)
     const w=[65,51,81,31,66,42,62][i]*(1+.19*accent)
     put([3,0,5,0,2,7,6][i],[1,0,3,alter?2:1,0,1,alter?2:0][i],
          x*Math.cos(roll)+y*Math.sin(roll),-x*Math.sin(roll)+y*Math.cos(roll),z,w,
          .36+t*.052,a+.77,t*.08+i,t*.1)
   }
 }else if(f<240){
   const i=Math.floor((f-216)/6),t=(f-216)%6
   const type=[6,5,3,2][i],mat=[0,1,0,0][i]
   put(type,mat,0,0,0,[345,318,282,338][i]+55*Math.exp(-t*.86),
       [.51,.67,.38,.21][i]+.06*t,[.01,-.31,.49,-.37][i]+.084*t,.28-.08*t,t*.11)
 }else if(f<264){
   let t=f-240,k=t/24
   for(let i of [-1,1]){
     const x=i*(300-160*k*k*(3-2*k))
     put(7,0,x,0,0,175,.42,k*i*1.877,-i*t*.037,0)
     put(0,i===-1?1:2,x,0,0,58+7*Math.exp(-(t%6)),0,t*.055,0,0)
   }
 }else if(f<288){
   const t=f-264
   const hits=[264,268,275,279,283]
   const i=hits.findLastIndex(v=>f>=v)
   const pulse=hit(hits[i],1.62)
   put(i%2?4:1,i%2?2:0,0,0,0,282+84*pulse,.16+.075*t,.98-.106*t,i*.774,-t*.25)
 }else{
   const t=f-288
   put(3,0,0,0,0,31+192*hit(288,4),.46-t*.032,t*.13,.44+t*.08,0)
 }
}
