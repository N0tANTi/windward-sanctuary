// Elevation silhouettes. Project the same stone, brass and fan shapes onto
// the paving and onto the courier's vertical plane as they walk through them.
function pierSilhouette(width,height){
  const face=new Path2D();
  face.rect(-width/2,-height,width,height);
  return face;
}
function archSilhouette(k){
  const arch=new Path2D();
  arch.moveTo(-76*k,0);arch.lineTo(-76*k,-215*k);arch.lineTo(76*k,-215*k);arch.lineTo(76*k,0);
  arch.lineTo(42*k,0);arch.lineTo(42*k,-84*k);arch.arc(0,-84*k,42*k,0,Math.PI,true);
  arch.lineTo(-42*k,0);arch.closePath();
  return arch;
}
const sunFanFace=new Path2D();
sunFanFace.arc(0,0,172,Math.PI,2*Math.PI);sunFanFace.closePath();
const mirrorFrame=new Path2D();
mirrorFrame.arc(0,-132,54,0,TAU);mirrorFrame.arc(0,-132,50,0,TAU,true);
mirrorFrame.rect(-5,-132,10,88);mirrorFrame.rect(-14,-44,28,44);
const shadowCasters=[
  [727,489,pierSilhouette(42,221)],[1118,489,pierSilhouette(42,221)],
  [1392,476,pierSilhouette(85,160)],[1709,480,mirrorFrame],
  [2187,420,pierSilhouette(31,125)],[2423,421,archSilhouette(1.47)],
  [2663,418,archSilhouette(1.12)],[926,490,sunFanFace]
];
function sunlightProjection(l){return [.39+.24*l.late,.18-.025*l.late];}
function castSunShadows(s,l,receiver,lane=0){
  const [shear,depth]=sunlightProjection(l);
  g.save();
  if(receiver==='floor'){
    // Clip to the actual tread or bridge length at this tick; leave the cuts open.
    g.beginPath();
    for(const [a,b,y] of surfaces(s)){
      const bevel=a===gate.left || a>=lens.left && b<=lens.right?9:21;
      g.moveTo(a,y+3);g.lineTo(b,y+3);g.lineTo(b+bevel,y-bevel);
      g.lineTo(a+bevel,y-bevel);g.closePath();
    }
    g.clip();
  }
  const subject=receiver==='courier';
  g.fillStyle=subject?'#3e4662':'#615169';
  g.globalAlpha=subject?.29+.21*l.sun:.14+.24*l.sun;
  for(const [cx,base,shape] of shadowCasters){
    if(subject?Math.abs(cx-s.x)>360:cx<s.camera-360 || cx>s.camera+1520)continue;
    const lift=shape===sunFanFace?4-164*smooth(s.lift):0;
    g.save();
    if(subject){
      const height=(lane-base)/depth;
      if(height<0){g.restore();continue;}
      g.translate(cx+height*shear,lane+height+lift);
    }else{
      g.transform(1,0,-shear,-depth,cx,base);g.translate(0,lift);
    }
    g.fill(shape);g.restore();
  }
  g.restore();
}

const figureCanvas=document.createElement('canvas');
const figureWidth=160,figureHeight=126,figureScale=1.5;
figureCanvas.width=figureWidth*figureScale;figureCanvas.height=figureHeight*figureScale;
const figureContext=figureCanvas.getContext('2d');
function litCourier(s,p,l){
  const scene=g, left=s.x-figureWidth/2, top=s.y-106;
  g=figureContext;g.setTransform(1,0,0,1,0,0);
  g.clearRect(0,0,figureCanvas.width,figureCanvas.height);
  g.setTransform(figureScale,0,0,figureScale,-left*figureScale,-top*figureScale);
  g.lineJoin='round';g.lineCap='round';courier(s,p,l);
  g.save();g.globalCompositeOperation='source-atop';
  // Warm sky on upward planes, cooler water bounced into coat and boots.
  const bounce=g.createLinearGradient(0,s.y-77,0,s.y);
  bounce.addColorStop(0,'#ffe1a414');bounce.addColorStop(.42,'#f8cf8f00');
  bounce.addColorStop(1,'#74acca3b');rect(left,top,figureWidth,figureHeight,bounce);
  const tread=steps.find(([a,b])=>s.x>=a && s.x<=b);
  const lane=tread?tread[2]+132*(1-smooth(s.stairs*1.6-steps.indexOf(tread)*.3)):
    (s.x>=lens.right?435:500);
  castSunShadows(s,l,'courier',lane);
  g.restore();g=scene;g.drawImage(figureCanvas,left,top,figureWidth,figureHeight);
}

function nearParapet(cam){
  // These low stones sit at the front edge of the path and cover a passing
  // boot for a few frames. The openings and the sightline to the wheels stay clear.
  for(const [x,y,len] of [[286,504,46],[1473,504,57],[2292,439,40],[2508,439,48]]){
    if(x+len<cam || x>cam+1285)continue;
    const top=y-11;
    path([[x,y],[x+len,y],[x+len+14,y+2],[x+8,y+2.5]],'#70597053');
    path([[x,top],[x+8,top-5],[x+len+8,top-5],[x+len,top]],'#f6ddba',lightInk,.65);
    path([[x,top],[x+len,top],[x+len,y+1],[x,y+1]],'#d3aa96',lightInk,.7);
    path([[x+len,top],[x+len+8,top-5],[x+len+8,y-4],[x+len,y+1]],'#ae8b88',lightInk,.7);
    line([[x+2,top+.8],[x+len-1,top+.8]],'#fff0c9',1.1);
    line([[x+len*.54,top+1],[x+len*.54-1,y]],'#b3948d',.65);
  }
}
