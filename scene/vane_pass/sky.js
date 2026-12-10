import * as T from 'three';
import {seeded} from './ink.js';
import {weather,cloudProjection} from './weather.js';

function cloudMap(){
  const canvas=document.createElement('canvas');canvas.width=4096;canvas.height=768;
  const ctx=canvas.getContext('2d'),r=seeded(1687);
  for(let i=0;i<115;i++){
    const x=r()*4096,y=405+r()*269,w=17+r()**1.8*131,h=w*(.08+r()*.105);
    for(const shift of [-4096,0,4096]){
      ctx.save();ctx.translate(x+shift,y);ctx.scale(w,h);
      ctx.fillStyle=i%4?'#fff0cf':'#f6dfc0';ctx.beginPath();
      ctx.moveTo(-.6,0);ctx.bezierCurveTo(-.55,-.21,-.49,-.30,-.42,-.23);
      ctx.bezierCurveTo(-.40,-.67,-.28,-.82,-.20,-.57);
      ctx.bezierCurveTo(-.16,-1.12,.01,-1.10,.068,-.62);
      ctx.bezierCurveTo(.14,-.91,.27,-.83,.30,-.43);
      ctx.bezierCurveTo(.40,-.61,.46,-.38,.48,-.23);
      ctx.lineTo(.70,-.05);ctx.lineTo(.88,.02);ctx.lineTo(.22,.14);
      ctx.lineTo(.06,.08);ctx.lineTo(-.80,.13);ctx.closePath();ctx.fill();
      ctx.fillStyle='#e4c9af';ctx.fillRect(-.37,.03,.84,.065);
      ctx.restore();
    }
  }
  const tex=new T.CanvasTexture(canvas);tex.wrapS=T.RepeatWrapping;return tex;
}
// Paint a panoramic cloud bank from overlapping volumes. The front surface
// supplies the light and the shaded belly, including at the joins of lobes.
function cloudBanks(){
  const canvas=document.createElement('canvas');canvas.width=4096;canvas.height=640;
  const sky=canvas.getContext('2d'),rand=seeded(27374);
  const fronts=[[.015,465,73],[.125,256,41],[.234,612,131],[.391,393,54],
    [.49,340,88],[.565,204,37],[.68,573,116],[.798,247,54],[.925,574,99]];
  for(const [az,width,height] of fronts){
    const w=width,h=height+34,base=h-13,peak=.32+.36*rand();
    const cloud=document.createElement('canvas');cloud.width=w;cloud.height=h;
    const brush=cloud.getContext('2d'),plate=brush.createImageData(w,h);
    const depth=new Float32Array(w*h);depth.fill(-1000);
    function lobe(x,y,rx,ry,z,thick){
      for(let row=Math.max(0,Math.floor(y-ry));row<Math.min(h,Math.ceil(y+ry));row++){
        const dy=(row-y)/ry,span=Math.sqrt(Math.max(0,1-dy*dy));
        for(let col=Math.max(0,Math.floor(x-rx*span));col<Math.min(w,Math.ceil(x+rx*span));col++){
          const dx=(col-x)/rx,front=z+thick*Math.sqrt(Math.max(0,1-dx*dx-dy*dy));
          const j=row*w+col,old=depth[j],join=Math.max(0,1-Math.abs(front-old)/4);
          depth[j]=Math.max(front,old)+join*join;
        }
      }
    }
    for(let k=0;k<33;k++){
      const u=(k+.35+.30*rand())/34;
      const rise=Math.sin(Math.PI*u)**.67*(.19+.78*Math.exp(-((u-peak)**2)/.044));
      const ry=height*rise*(.33+rand()*.15),rx=(15+w*.042)*(1.2-.45*u)*(.75+.54*rand());
      lobe(u*w,base-height*rise+ry+rand()*7,rx,ry,7+rand()*8,rx*.80);
      lobe(u*w,base-height*rise*.32,rx*1.30,Math.max(7,height*rise*.37),13+rand()*9,rx*.88);
      if(k%2===1)lobe((u+.016)*w,base-height*rise*.56,rx*.68,ry*.66,21+rand()*5,rx*.62);
    }
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x,z=depth[i],u=x/w;
      const hem=base-5*Math.sin(Math.PI*u)**2+2.3*Math.sin(6.8*u+az)+1.6*Math.sin(22*u+az);
      if(z<-900||y>hem)continue;
      const dx=(Math.max(z-4,depth[i+1])-Math.max(z-4,depth[i-1]))*.5;
      const dy=(Math.max(z-4,depth[i+w])-Math.max(z-4,depth[i-w]))*.5;
      const sun=(.43*dx+.72*dy+.51)/Math.hypot(dx,dy,1);
      const belly=Math.min(1,Math.max(0,(hem-y)/(height*.51)));
      const light=Math.min(1,Math.max(0,.28+.48*sun+.24*belly));
      const tone=.44*light+.56*Math.floor(light*5.999)/5;
      const value=Math.min(255,62+185*tone+9*belly),j=i*4;
      plate.data[j]=plate.data[j+1]=plate.data[j+2]=value;
      plate.data[j+3]=Math.min(255,255*Math.min(1,hem-y)*Math.min(1,x/7,(w-1-x)/7));
    }
    brush.putImageData(plate,0,0);
    const left=Math.round(az*4096-w*.5),top=Math.round(537+rand()*34-base);
    for(const shift of [-4096,0,4096])sky.drawImage(cloud,left+shift,top);
  }
  const tex=new T.CanvasTexture(canvas);tex.wrapS=T.RepeatWrapping;return tex;
}
function lightningMap(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=1024;
  const ctx=canvas.getContext('2d'),rand=seeded(89016),strokes=[];
  // Fixed forks share their first vertex with the channel that feeds them.
  function channel(x,y,anchors,width){
    const points=[[x,y]];
    for(const [endX,endY] of anchors){
      const startX=x,startY=y,steps=Math.max(2,Math.round(Math.hypot(endX-x,endY-y)/16));
      for(let i=1;i<=steps;i++){
        const f=i/steps;
        x=startX+(endX-startX)*f+(rand()-.5)*16*Math.sin(Math.PI*f);
        y=startY+(endY-startY)*f+(rand()-.5)*6*Math.sin(Math.PI*f);
        points.push([x,y]);
      }
    }
    strokes.push({points,width});return points;
  }
  const spine=channel(332,24,[[305,139],[225,286],[253,337],[181,478],[201,528],
    [155,618],[200,674],[171,794],[202,838],[156,1013]],6.8);
  function fork(f,anchors,width){const p=spine[Math.round(f*(spine.length-1))];return channel(...p,anchors,width);}
  const east=fork(.20,[[325,321],[341,374],[383,401],[410,487]],3.7);
  fork(.43,[[154,514],[97,531],[65,598],[35,621]],3.);
  fork(.61,[[255,718],[287,791],[330,834]],2.3);
  channel(...east[Math.floor(east.length*.5)],[[405,389],[449,427]],1.9);
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const [thickness,colour] of [[6.5,'rgba(134,164,255,.14)'],[2.8,'rgba(183,207,255,.55)'],[1,'#f3faff']]){
    ctx.strokeStyle=colour;
    for(const {points,width} of strokes){
      for(let i=1;i<points.length;i++){
        ctx.lineWidth=width*thickness*(1-.54*i/points.length);
        ctx.beginPath();ctx.moveTo(...points[i-1]);ctx.lineTo(...points[i]);ctx.stroke();
      }
    }
  }
  return new T.CanvasTexture(canvas);
}
export function sky(){
  const mat=new T.ShaderMaterial({depthWrite:false,depthTest:false,side:T.BackSide,
    uniforms:{...weather,clouds:{value:cloudMap()},banks:{value:cloudBanks()},bolt:{value:lightningMap()}},
    vertexShader:`varying vec3 dir;void main(){dir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader:`varying vec3 dir;uniform sampler2D clouds,banks,bolt;
    ${cloudProjection}
    float hash(vec2 p){return fract(sin(dot(p,vec2(45.7,121.2)))*4375.54);}
    float noise(vec2 a){vec2 p=floor(a),f=fract(a);f=f*f*(3.-2.*f);
      return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);}
    void main(){
      vec3 d=normalize(dir);float h=max(d.y,0.);
      vec3 c=mix(vec3(1.,.823,.59),vec3(.49,.745,.76),smoothstep(-.04,.30,d.y));
      c=mix(c,vec3(.18,.48,.62),smoothstep(.14,.84,h));
      vec3 rainSky=mix(vec3(.60,.66,.72),vec3(.18,.28,.42),smoothstep(-.045,.57,d.y));
      c=mix(c,rainSky,smoothstep(.18,.93,cover)*.88);
      vec3 amberSky=mix(vec3(1.,.765,.48),vec3(.31,.52,.68),smoothstep(-.03,.49,d.y));
      c=mix(c,amberSky,clearing*.80);
      float dist=distance(d,lightVector);
      c+=vec3(.20,.10,.012)*exp(-dist*5.);
      c=mix(c,vec3(1.,.947,.77),1.-smoothstep(.052,.053,dist));
      vec2 uv=vec2(.5+atan(d.x,-d.z)/6.283185,.14+asin(d.y)*1.12);
      // A pale banded moon over the brine sea; its rings pass behind the
      // upper hemisphere and in front of the lower one.
      vec2 m=vec2(atan(d.x,-d.z)+.53,asin(d.y)-.25);
      vec2 tilt=mat2(.957,.29,-.29,.957)*m;
      float ring=length(vec2(tilt.x,tilt.y*4.2));
      float belt=smoothstep(.151,.155,ring)*(1.-smoothstep(.216,.220,ring));
      belt*=mix(.48,1.,smoothstep(.10,.44,fract(ring*169.)));
      vec3 pale=vec3(.99,.829,.624);
      c=mix(c,pale,belt*.65);
      vec2 sphere=m/.122;float rr=dot(sphere,sphere);
      if(rr<1.){
        vec3 normal=vec3(sphere,sqrt(max(0.,1.-rr)));
        float light=dot(normal,normalize(vec3(-.7,.32,.6)));
        vec3 moon=mix(vec3(.58,.64,.66),vec3(.99,.85,.66),smoothstep(-.22,.21,light));
        float bands=noise(vec2(sphere.x*.8,sphere.y*9.+.6*sin(sphere.x*2.)));
        moon*=.91+.10*bands;
        c=mix(c,moon,.80*(1.-smoothstep(.977,1.,rr)));
      }
      if(tilt.y<0.)c=mix(c,pale,belt*.76);
      vec4 cl=texture2D(clouds,uv-vec2(.00042*weatherTime,0.));
      c=mix(c,cl.rgb,cl.a*smoothstep(.0,.045,h)*(.86-.60*cover));
      vec2 skyPos=vec2(atan(d.x,-d.z),asin(d.y));
      float sw=exp(-pow((skyPos.x+.80)/.73,2.));
      float bank=.025+sw*(.12+.155*noise(skyPos*vec2(4.,9.))+.061*noise(skyPos*vec2(14.,17.)));
      float storm=(1.-smoothstep(bank-.002,bank+.003,skyPos.y))*sw;
      float curls=noise(skyPos*vec2(9.,13.))+.36*noise(skyPos*29.);
      vec3 sand=mix(vec3(.76,.54,.45),vec3(.96,.747,.52),smoothstep(.52,.55,curls+.5*skyPos.y));
      sand=mix(sand,vec3(1.,.86,.62),smoothstep(bank-.033,bank-.008,skyPos.y));
      c=mix(c,sand,storm*.7*(1.-cover*.8));
      float az=skyPos.x/6.283185+.5;
      vec2 bankUV=vec2(az-.00049*weatherTime,.14+skyPos.y*.98-.025*cover);
      vec4 bankInk=texture2D(banks,bankUV);
      vec3 bottom=mix(vec3(.65,.68,.74),vec3(.25,.35,.48),cover);
      vec3 silver=mix(vec3(1.,.935,.78),vec3(.79,.85,.88),cover)-rain*vec3(.10,.087,.066);
      bottom=mix(bottom,vec3(.55,.46,.54),clearing*.78);
      silver=mix(silver,vec3(1.,.82,.59),clearing*.93);
      vec3 tower=mix(bottom,silver,smoothstep(.28,.98,bankInk.r));
      c=mix(c,tower,bankInk.a*smoothstep(-.055,.035,d.y)*(.66+.30*cover));
      // Virga below the cloud line leans downwind in the distance.
      float curtain=noise(vec2(az*43.+d.y*1.8-weatherTime*.075,3.))
        +.21*noise(vec2(az*173.+d.y*9.-weatherTime*.24,8.));
      float veil=smoothstep(.48,.86,curtain)*(1.-smoothstep(.025,.20,d.y))*smoothstep(-.12,-.025,d.y);
      c=mix(c,vec3(.46,.57,.65),veil*cover*cover*.72);
      float height=220.-cameraPosition.y;
      vec2 deckPoint=cameraPosition.xz+d.xz*height/max(.085,d.y),deckUV=cloudUV(deckPoint);
      float mass=texture2D(cloudField,deckUV).r,edge=cloudEdge();
      float lod=max(.003,fwidth(mass)),sheet=smoothstep(edge-lod,edge+.016+lod,mass);
      vec3 onDeck=vec3(deckPoint.x,220.,deckPoint.y);
      float opening=0.,lining=0.;
      if(rift>.001){
        float across=seamOffset(onDeck);
        float edges=texture2D(cloudField,deckUV*4.7).g;
        float slit=abs(deckPoint.x-562.+across*.62+18.*(edges-.5));
        float ends=1.-smoothstep(15.,53.,abs(across));
        opening=ends*(1.-smoothstep(4.,16.,slit));
        lining=ends*(1.-smoothstep(2.,23.,abs(slit-15.)))*(.28+.72*edges);
      }
      sheet*=1.-max(clearing*sunSlits(deckPoint),rift*opening);
      vec4 cloudSample=texture2D(cloudField,deckUV+vec2(-.022,.014));
      float sunward=cloudSample.r;
      float relief=.17+.26*smoothstep(-.023,.115,mass-sunward)+.25*(1.-smoothstep(.03,.23,mass-edge));
      relief+=.12*cloudSample.b+.10*smoothstep(.0,.06,mass-sunward)*(1.-smoothstep(.016,.075,mass-edge));
      vec3 mantle=mix(bottom*.85,silver,relief);
      c=mix(c,mantle,sheet*smoothstep(.05,.28,d.y)*(.52+.47*cover));
      c=mix(c,vec3(1.,.86,.64),rift*lining*.71);
      c=mix(c,vec3(1.,.96,.81),rift*opening*.92);
      if(strikeAge>-.05 && strikeAge<.70){
        vec2 normal=vec2(.64,-.7684),across=vec2(.7684,.64);
        float toward=dot(d.xz,normal);
        if(toward>.45){
          vec2 base=vec2(460.,-1116.);
          float reach=dot(base-cameraPosition.xz,normal)/toward;
          vec3 p=cameraPosition+reach*d;
          vec2 uvBolt=vec2(.5+dot(p.xz-base,across)/276.,(p.y+40.)/450.);
          vec2 nearCloud=(uvBolt-vec2(.58,.84))*vec2(1.25,2.5);
          c=mix(c,vec3(.81,.86,1.),cloudFlash()*(.07+(.36+.30*sheet)*exp(-dot(nearCloud,nearCloud)*2.3)));
          if(all(greaterThan(uvBolt,vec2(0.)))&&all(lessThan(uvBolt,vec2(1.)))){
            vec4 arc=texture2D(bolt,uvBolt);
            float tip=smoothstep(1.-uvBolt.y,1.-uvBolt.y+.045,strikeAge/.055);
            float fade=1.-smoothstep(.14,.63,strikeAge);
            c=mix(c,arc.rgb,arc.a*tip*fade*(1.-smoothstep(.933,.989,uvBolt.y)));
          }
        }
      }
      if(clearing>.001)c=mix(c,vec3(1.,.83,.56),.37*sunlitMist(cameraPosition,d,
        min(350.,height/max(.06,d.y))));
      if(rift>.001){
        float underCloud=smoothstep(474.,558.,deckPoint.x+.62*seamOffset(onDeck));
        c=mix(c,vec3(1.,.89,.64),underCloud*.77*ribbonMist(cameraPosition,d,350.));
      }
      float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5;
      gl_FragColor=vec4(c+.004*grain,1.);
    }`});
  const mesh=new T.Mesh(new T.SphereGeometry(1,48,32),mat);mesh.frustumCulled=false;mesh.renderOrder=-100;return mesh;
}
