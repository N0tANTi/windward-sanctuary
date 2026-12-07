// Arc-length sampling makes the scripted foot plants deterministic when seeking or recording.
const routeHz=120, storyOffset=4.21
const walkStride=1.12, gallopStride=2.12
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
 return table
}
function sampleRoute(t){
 routeSamples??=buildRoute()
 const index=clamp(t*routeHz,0,routeSamples.length-1)
 const i=Math.floor(index),u=index-i
 const a=routeSamples[i],b=routeSamples[min(i+1,routeSamples.length-1)]
 return {cycle:mix(a.cycle,b.cycle,u),phases:a.phases.map((v,j)=>mix(v,b.phases[j],u))}
}
function toeAnchor(p,leg){
 const [side,front]=pawLayout[leg]
 const foot=add([p.x,0,p.z],rot([side,0,front?.55:-.53],p.dir))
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
 const stride=Math.floor(phase),fraction=phase-stride,stance=mix(.63,.44,run)
 const start=plantAtPhase(leg,stride+stance*.5)
 if(fraction<=stance)return start
 const end=plantAtPhase(leg,stride+1+stance*.5)
 const u=(fraction-stance)/(1-stance)
 const p=lerp(start,end,ease(0,1,u))
 p[1]+=sin(PI*u)**1.65*mix(.19,.33,run)
 return p
}
function ringFlight(hit,leg){
 const front=pawLayout[leg][1],lead=leg%2*.033
 return [hit-(front?.42:.30)+lead,hit+(front?.25:.36)+lead]
}
function scriptedPaw(t,leg,act,cycle){
 let foot=travelPaw(leg,cycle.phases[leg],act.run)
 // Settle into a neutral stance at long pauses without leaving a paw hanging in midair.
 const s=t-storyOffset,atRest=ease(3.73,4.33,t)*(1-ease(STORY.go-.70,STORY.go-.08,s))+
   ease(STORY.go+STORY.lap-.15,STORY.go+STORY.lap+.47,s)*(1-ease(STORY.crouch+.1,STORY.jump,s))
 const front=pawLayout[leg][1]
 foot=lerp(foot,toeAnchor(script(t),leg),clamp(atRest))
 const [launch,land]=ringFlight(act.jump.hit,leg)
 if(s>launch-.13 && s<land+.12){
   const u=clamp((s-launch)/(land-launch))
   const from=toeAnchor(script(launch+storyOffset),leg),to=toeAnchor(script(land+storyOffset),leg)
   const airborne=lerp(from,to,ease(0,1,u))
   airborne[1]+=4*u*(1-u)*(front?1.03:1.17)
   foot=lerp(foot,airborne,ease(launch-.13,launch,s)*(1-ease(land,land+.12,s)))
 }
 return foot
}
