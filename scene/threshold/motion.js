// All parameters use seconds or frame numbers. Positive z is toward the eye.
function objects(f,beat,put){
 const [kick,snare,lead]=beat
 const tail=(n,s=3)=>Math.exp(-Math.max(0,f-n)/s)
 const angle=.044*f,p=Math.sin(angle)
 const orbs=(n,r,w,t)=>{
   for(let i=0;i<n;i++){
     let a=t+6.283*i/n+.19*Math.sin(i)
     put(6,0,w*(1.31+.59*Math.sin(i*8.3)),[0,0,0],
           [r*Math.cos(a),r*Math.sin(a)*.73,.46*Math.sin(a*2)])
   }
 }
 if(f<48||(f>=288&&f<366)||f>=720){
   put(0,0,1,[0,0,0])
 }else if(f<96){
   let t=f-48
   const sign=f>=66&&f<84?-1:1
   put(6,0,.24+.14*kick,[0,0,0],[sign*.31*Math.sin(t*.13),0,0])
   orbs(4,.56+.23*kick,.036,-.094*t)
 }else if(f<144){
   let t=f-96
   put(1,0,.94+.24*tail(96)+.08*snare,
      [angle*.62,p,t*.05+.62-.86*snare])
   orbs(10,1.21+.31*kick,.045,t*.041)
 }else if(f<192){
   let t=f-144
   put(4,0,1.03+.16*tail(144),[.31+t*.012,.61,1.4+.55*p-.23*snare])
 }else if(f<216){
   let t=f-192
   put(2,0,.65+.16*tail(192),[.91,.09*t-.42,angle],[.88,0,0])
 }else if(f<240){
   let B=f<225?0:f<231?1:2
   put([2,4,3][B],B===1?1:0,1.48+.25*snare,[angle*.6,1.13,angle])
 }else if(f<264){
   let t=f-240
   put(3,0,.91+.35*tail(240),[.45-.037*t,-.73+.041*t,.087*t],[-.79,0,0])
 }else if(f<288){
   let i=f<273?0:f<282?1:2
   put([3,1,4][i],i===1?1:0,1.37+.24*kick,[.63,angle,1.15])
 }else if(f>=390&&f<480){
   let t=f-390
   let size= .78+.24*tail(390,4)+.052*lead
   if(f<450){
     size+=f<432?.36*(1-tail(426,3)):.36+.24*kick
     put(f<432?2:7,0,size,[.31+t*.031,.57+t*.019,t*.049])
     orbs(14,1.27+.21*kick,.025,t*.013)
   }else{
     let i=f<462?0:f<474?1:2
     put([7,2,3][i],i===1?2:0,[1.97,.87,1.6][i],
        [.6,angle*.61,angle*1.29],[i===0?-.42:0,0,0])
   }
 }else if(f>=480&&f<576){
   let i=[480,498,516,528,546,561].findLastIndex(x=>f>=x)
   let mode=[4,3,7,2,4,7][i]
   let w=[1.23,1.16,1.54,.77,1.06,1.35][i]
   put(mode,i===3?1:i===4?2:0,w+.15*lead,[.36+.47*p,angle,1.21+.78*p])
   orbs(6,1.4,.055,-angle*.52)
 }else if(f>=576&&f<624){
   put(5,0,1,[0,0,0])
 }
}
