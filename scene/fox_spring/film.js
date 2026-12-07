// Camera blocking for the 16:9 film. Positions use the same world units as the playable scene.
const filmSurface = document.createElement('canvas')
const filmInk = filmSurface.getContext('2d', {alpha:false})
const filmDuration = 39
const awakening = 4.21

function filmCamera(t, foxPose) {
  const foxPoint = [foxPose.x, 1.55, foxPose.z]
  const pair = [0.40, 1.79, 1.38]
  if (t < 4.48) {
    const approach = ease(0, 4.48, t)
    return {angle: -.63 + .09*approach, tilt:.55, span:9.65+.6*approach,
      focus:lerp(foxPoint, pair, .16 + .21*approach)}
  }
  if (t < 11.85) {
    const rise = ease(5.35, 8.5, t)
    return {angle:-.43+.12*rise, tilt:.66-.16*rise, span:15.8-2.1*rise,
      focus:[.25,1.25+.53*rise,.62]}
  }
  if (t < 18.35) {
    const offer = ease(14.0, 17.2, t)
    const turn=ease(11.85,12.91,t)*(1-offer)
    return {angle:-.70-.27*offer-.035*turn, tilt:.34+.16*offer, span:7.9+3.9*offer-.46*turn,
      focus:lerp(lerp(foxPoint,pair,.18),pair,offer)}
  }
  if (t < 23.95) {
    // Hold the complete circuit for the first hoop, then catch the second
    // in profile against the water so the hind push and forepaw catch are visible.
    if(t>=20.49 && t<22.08){
      const lead=polar(RING,pathAngle+TAU*S.rings[1],1.59),rise=ease(20.49,21.7,t)
      return {angle:-2.09+.13*rise,tilt:.36,span:7.75,focus:lerp(foxPoint,lead,.22)}
    }
    const progress = ease(18.35,23.95,t)
    // A high angle keeps all three landings and their positions on the lap legible.
    return {angle:-.80+.17*progress, tilt:.84, span:15.75,
      focus:lerp([0,1.40,0],foxPoint,.23)}
  }
  if (t < 29.04) {
    const settle=ease(24.2,28.1,t)
    return {angle:-1.08+.08*settle,tilt:.45,span:11.8-2.75*settle,
      focus:lerp(pair,foxPoint,.18+.06*settle)}
  }
  if (t < 33.5) {
    const leap=ease(31.5,32.9,t)
    return {angle:-1.41,tilt:.38+.15*leap,span:10.2+.9*leap,
      focus:lerp([.65,1.67,1.57],[0,1.35,.52],leap)}
  }
  // Put the surviving light to the right, leaving shaded foliage for the title.
  const settle=ease(33.5,37.6,t)
  const angle=-.51+.04*settle
  return {angle,tilt:.63,span:13.6+2.0*settle,
    focus:add([0,1.02,.22],mul(rot(X,angle),-2.97-.38*settle))}
}

// Project each source through the same shot used for the picture. Distance and stereo
// placement therefore change with the camera even when a character stands still.
function filmSoundPosition(time, point){
  const shot=filmCamera(time,script(time)),offset=sub(point,shot.focus)
  const right=rot(X,shot.angle),eye=polar(cos(shot.tilt),shot.angle,sin(shot.tilt))
  const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0)
  return {pan:clamp(1.75*dot(offset,right)/shot.span,-.86,.86),
    near:clamp(.72+.078*dot(offset,eye)-.025*(shot.span-10),.37,1)}
}

function filmFoley(){
  const feet=[],airborne=[false,false,false,false],last=[-1,-1,-1,-1]
  for(let i=0;i<(awakening+S.jump)*routeHz;i++){
    const t=i/routeHz,s=t-awakening,pose=script(t)
    const route=sampleRoute(t),act=acting(s)
    for(let j=0;j<4;j++){
      const foot=scriptedPaw(t,j,act,route)
      const clearance=foot[1]-floorY(foot[0],foot[2])-.043
      if(clearance>.082)airborne[j]=true
      if(airborne[j] && clearance<.010 && t-last[j]>.13){
        const landing=S.hits.some(hit=>abs(ringFlight(hit,j)[1]-s)<.11)
        feet.push({at:t,leg:j,landing,run:act.run,...filmSoundPosition(t,foot)})
        last[j]=t;airborne[j]=false
      }
    }
  }
  const rings=S.hits.map((s,i)=>{
    const point=polar(RING,pathAngle+TAU*S.rings[i],1.46)
    return {at:s+awakening,...filmSoundPosition(s+awakening,point)}
  })
  const impact=awakening+S.dive
  return {feet,rings,entry:{at:impact,...filmSoundPosition(impact,polar(.5,pathAngle,waterY))}}
}

function writeFilmTitles(time, s) {
  const g=filmInk,w=filmSurface.width,h=filmSurface.height
  g.save()
  g.scale(w/1920,h/1080)
  const line=LINES.find(([start,end])=>s>=start-.04 && s<=end+.24)
  if (line) {
    const opacity=ease(line[0]-.04,line[0]+.18,s)*(1-ease(line[1],line[1]+.24,s))
    g.globalAlpha=opacity
    const shade=g.createLinearGradient(0,810,0,1080)
    shade.addColorStop(0,'rgba(11,25,24,0)')
    shade.addColorStop(1,'rgba(11,25,24,.84)')
    g.fillStyle=shade
    g.fillRect(0,810,1920,270)
    g.textAlign='center'
    g.font='bold 43px "KaiTi","STKaiti",serif'
    g.shadowColor='#17211e';g.shadowBlur=5
    g.fillStyle='#fff5de'
    g.fillText(line[3],960,1003)
  }
  if(time>34.25){
    const show=ease(34.25,35.15,time)
    const shade=g.createLinearGradient(0,0,1230,0)
    shade.addColorStop(0,'rgba(12,27,27,.94)')
    shade.addColorStop(.50,'rgba(13,31,31,.79)')
    shade.addColorStop(1,'rgba(13,31,31,0)')
    g.globalAlpha=show;g.fillStyle=shade;g.fillRect(0,0,1230,1080)
    g.textAlign='left'
    g.fillStyle='#fff0ce';g.font='94px "KaiTi","STKaiti",serif'
    Array.from('狐与灵泉').forEach((ch,i)=>g.fillText(ch,154+i*105,530+(1-show)*9))
    const credit=ease(34.82,35.64,time)
    g.globalAlpha=credit
    g.fillStyle='#ba9f6c';g.fillRect(162,582,55,2)
    g.font='bold 43px Georgia,serif';g.fillStyle='#f4e9cd'
    g.fillText('MiniMax M4',161,654)
    g.font='32px "Microsoft YaHei",sans-serif';g.fillStyle='#e3d8bf'
    g.fillText('剧情与动作迭代',161,708)
  }
  g.globalAlpha=1
  const black=.98*ease(38.15,38.96,time)
  if(black){g.fillStyle='rgba(7,15,16,'+black+')';g.fillRect(0,0,1920,1080)}
  g.restore()
}

function filmFrame(time) {
  const s=time-awakening, pose=script(time), shot=filmCamera(time,pose)
  render({t:time,s,state:pose,angle:shot.angle,pitch:shot.tilt,span:shot.span,focus:shot.focus,act:acting(s)})
  if(filmSurface.width!==canvas.width || filmSurface.height!==canvas.height){
    filmSurface.width=canvas.width;filmSurface.height=canvas.height
  }
  filmInk.drawImage(canvas,0,0)
  writeFilmTitles(time,s)
  return filmSurface.toDataURL('image/jpeg',.95).split(',')[1]
}
