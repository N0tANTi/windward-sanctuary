// Arc-length sampling makes the scripted foot plants deterministic when seeking or recording.
const routeHz=120, storyOffset=4.21
const walkStride=.89, gallopStride=2.32
const pawLayout=[[-.137,true],[.137,true],[-.165,false],[.165,false]]
let routeSamples

function ringJumpAt(s){
 const hit=STORY.hits.reduce((best,next)=>abs(s-next)<abs(s-best)?next:best,STORY.hits[0])
 const start=hit-.38,end=hit+.34,flight=clamp((s-start)/(end-start))
 const coil=sin(PI*clamp((s-start+.24)/.27))**2
 const land=sin(PI*clamp((s-end+.04)/.27))**2
 const height=.78*4*flight*(1-flight)
 const stretch=sin(TAU*flight)*.86
 return {hit,flight,height,stretch,coil,land}
}
function buildRoute(){
 const table=[]
 let cycle=0,last=null,progress=0
 for(let i=0;i<=Math.ceil((storyOffset+STORY.dive+.5)*routeHz);i++){
   const t=i/routeHz,p=script(t)
   const sprint=ease(STORY.go,STORY.go+.62,t-storyOffset)
   if(last){
     const distance=hypot(p.x-last.x,p.z-last.z)+.25*abs(atan2(sin(p.dir-last.dir),cos(p.dir-last.dir)))
     cycle+=distance/mix(walkStride,gallopStride,sprint)
     if(sprint>0)progress+=distance
   }
   const blend=ease(0,2.0,progress)
   const phases=[.04,mix(.52,.17,blend),mix(.78,.64,blend),mix(.28,.51,blend)]
   table.push({p,cycle,phases:phases.map(offset=>cycle+offset)})
   last=p
 }
 for(let i=0;i<table.length;i++){
   const lo=max(0,i-5),hi=min(table.length-1,i+5),a=table[lo].p,b=table[hi].p
   table[i].speed=hypot(a.x-b.x,a.z-b.z)*routeHz/(hi-lo)
 }
 return table
}
function sampleRoute(t){
 routeSamples??=buildRoute()
 const index=clamp(t*routeHz,0,routeSamples.length-1)
 const i=Math.floor(index),u=index-i
 const a=routeSamples[i],b=routeSamples[min(i+1,routeSamples.length-1)]
 return {cycle:mix(a.cycle,b.cycle,u),speed:mix(a.speed,b.speed,u),phases:a.phases.map((v,j)=>mix(v,b.phases[j],u))}
}
// The paws stand on individual treads. The torso follows the mean height of
// its two supports, with a continuous transition across the lip of each step.
function scriptPoseGround(x,z,dir){
 const at=f=>{
   const pos=add([x,0,z],polar(f,dir))
   const spacing=.125,ix=Math.floor(pos[0]/spacing),iz=Math.floor(pos[2]/spacing)
   const height=(i,j)=>floorY((ix+i)*spacing,(iz+j)*spacing)
   const u=ease(0,1,pos[0]/spacing-ix),v=ease(0,1,pos[2]/spacing-iz)
   return mix(mix(height(0,0),height(1,0),u),mix(height(0,1),height(1,1),u),v)
 }
 const pad=f=>(at(f-.19)+2*at(f-.095)+3*at(f)+2*at(f+.095)+at(f+.19))/9
 const rear=pad(-.49),front=pad(.47)
 return u=>mix(rear,front,u)
}
function toeAnchor(p,leg){
 const [side,front]=pawLayout[leg]
 const stagger=leg%2?.037:-.037
 const foot=add([p.x,0,p.z],rot([side,0,(front?.50:-.53)+stagger],p.dir))
 foot[1]=floorY(foot[0],foot[2])+.043
 return foot
}
function plantAtPhase(leg,target){
 let lo=0,hi=routeSamples.length-1
 while(lo<hi){
   const m=(lo+hi)>>1
   if(routeSamples[m].phases[leg]<target)lo=m+1;else hi=m
 }
 const prev=routeSamples[max(0,lo-1)],next=routeSamples[lo]
 const u=clamp((target-prev.phases[leg])/max(.00001,next.phases[leg]-prev.phases[leg]))
 return toeAnchor(script((max(0,lo-1)+u)/routeHz),leg)
}
function travelPaw(leg,phase,run){
 const stride=Math.floor(phase),fraction=phase-stride,stance=mix(.64,.43,run)
 const start=plantAtPhase(leg,stride+stance*.5)
 if(fraction<=stance)return start
 const end=plantAtPhase(leg,stride+1+stance*.5)
 const u=(fraction-stance)/(1-stance)
 const p=lerp(start,end,ease(0,1,u))
 // Lift early enough to clear the next stair, then reach and roll down onto the pad.
 const lift=sin(PI*u)**1.5*(1.17-.37*u)
 p[1]+=lift*mix(.15,.29,run)
 return p
}
function ringFlight(hit,leg){
 const front=pawLayout[leg][1],lead=leg%2*.033
 return [hit-(front?.42:.30)+lead,hit+(front?.25:.36)+lead]
}
let lapContacts
function measureContacts(leg){
 const contact=(on,off)=>({on,off,point:toeAnchor(script((on+off)*.5+storyOffset),leg)})
 const start=STORY.go-.69,finish=STORY.go+STORY.lap+.36
 const first=contact(start,start+.10+.057*(leg%2))
 first.point=toeAnchor(script(start+storyOffset),leg)
 const track=[first]
 const phaseAt=s=>sampleRoute(s+storyOffset).cycle
 function approach(next){
   const prev=track.at(-1),left=(prev.on+prev.off)*.5,right=(next.on+next.off)*.5
   const p0=phaseAt(left),p1=phaseAt(right),steps=max(1,Math.round(p1-p0))
   const times=[left]
   for(let i=1;i<steps;i++){
     const target=mix(p0,p1,i/steps)
     let lo=left,hi=right
     for(let k=0;k<17;k++){
       const mid=(lo+hi)*.5
       if(phaseAt(mid)<target)lo=mid;else hi=mid
     }
     times.push((lo+hi)*.5)
   }
   times.push(right)
   for(let i=1;i<steps;i++){
     const mid=times[i],length=min(.218,.44*(mid-times[i-1]),.44*(times[i+1]-mid))
     if(mid-length*.5>prev.off+.045 && mid+length*.5<next.on-.045)
       track.push(contact(mid-length*.5,mid+length*.5))
   }
   track.push(next)
 }
 // Separate pivot steps before the sprint. The feet must turn on the stairs
 // before the animal can load the outside leg and leave the approach path.
 const pivotOffset=(leg%2)*.07+(leg>=2?.095:0)
 approach(contact(STORY.go-.48+pivotOffset,STORY.go-.34+pivotOffset))
 approach(contact(STORY.go+.015+pivotOffset,STORY.go+.15+pivotOffset))
 for(const hit of STORY.hits){
   const [launch,land]=ringFlight(hit,leg)
   const push=contact(launch-.15,launch)
   push.flight=true
   approach(push)
   track.push(contact(land,land+.15))
 }
 const last=contact(finish-.17-.04*(leg%2),finish)
 last.point=toeAnchor(script(finish+storyOffset),leg)
 approach(last)
 return track
}
function lapPaw(s,leg){
 lapContacts??=pawLayout.map((_,j)=>measureContacts(j))
 const track=lapContacts[leg]
 if(s<track[0].on || s>track.at(-1).off)return null
 const i=track.findIndex(c=>s<=c.off),next=track[i]
 if(s>=next.on || i===0)return next.point
 const prev=track[i-1],u=(s-prev.off)/(next.on-prev.off)
 if(!prev.flight){
   const foot=lerp(prev.point,next.point,ease(0,1,u))
   const step=hypot(...sub(next.point,prev.point))
   foot[1]+=sin(PI*u)**1.5*clamp(step*.23,.075,.29)*(1.17-.37*u)
   return foot
 }
 const [side,front]=pawLayout[leg],pose=script(s+storyOffset)
 const fold=front?-.39*sin(PI*u)+.20*ease(.54,.89,u):-.30*sin(TAU*u)+.19*sin(PI*u)
 let air=add([pose.x,0,pose.z],rot([side,0,(front?.50:-.53)+fold],pose.dir))
 air=lerp(prev.point,air,ease(0,.25,u))
 air=lerp(air,next.point,ease(.78,1,u))
 air[1]=mix(prev.point[1],next.point[1],ease(0,1,u))+4*u*(1-u)*(front?.78:.84)
   +sin(PI*u)**2*(front?.23:.32)*(1.18-.38*u)
 return air
}
function lapLegPhase(s,leg){
 const track=lapContacts?.[leg]
 if(!track||s<track[0].on||s>track.at(-1).off)return null
 const i=track.findIndex(c=>s<=c.off),next=track[i]
 if(s>=next.on||i===0)return .43*clamp((s-next.on)/(next.off-next.on))
 const prev=track[i-1]
 return .43+.57*(s-prev.off)/(next.on-prev.off)
}
function scriptedPaw(t,leg,act,cycle){
 const s=t-storyOffset,obstacleFoot=lapPaw(s,leg)
 if(obstacleFoot)return obstacleFoot
 let foot=travelPaw(leg,cycle.phases[leg],act.run)
 // Settle into a neutral stance at long pauses without leaving a paw hanging in midair.
 const atRest=ease(3.73,4.33,t)*(1-ease(STORY.go-.69,STORY.go-.08,s))+
   ease(STORY.go+STORY.lap-.15,STORY.go+STORY.lap+.36,s)*(1-ease(STORY.crouch+.1,STORY.jump,s))
 foot=lerp(foot,toeAnchor(script(t),leg),clamp(atRest))
 if(leg===1 && s>STORY.look-.18 && s<STORY.bow+.16){
   const reach=ease(STORY.look-.18,STORY.look+.54,s)*(1-ease(STORY.bow-.36,STORY.bow+.16,s))
   foot=add(foot,rot([.015*reach,.174*reach,.119*reach],script(t).dir))
 }
 return foot
}
