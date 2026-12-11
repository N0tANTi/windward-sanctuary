import * as T from 'three';
import {Batch,prism,tapered} from './shapes.js';
import {surface,rgb,noiseGL} from './material.js';
import {ride,sea,smooth,seed,clamp} from './course.js';
import {splashBursts} from './breakers.js';
const {sin,cos,PI}=Math;
function segment(b,a,c,r,s,color){b.put(tapered(a,c,r,s),0,0,0,1,1,1,color);}
function groupAt(g,x,y,z){const n=new T.Group();g.add(n);n.position.set(x,y,z);return n;}
function batchAt(parent,b,mat){const m=b.mesh(mat);parent.add(m);return m;}
function loft(stations,n,colorAt){
  const v=[],colors=[],idx=[];
  for(let i=0;i<stations.length;i++){
    const [x,cy,ry,rz]=stations[i];
    for(let j=0;j<n;j++){const a=2*PI*j/n;
      v.push(x,cy+ry*cos(a),rz*sin(a));const c=rgb(colorAt(x,cos(a),sin(a)));colors.push(c.r,c.g,c.b);}
  }
  for(let i=0;i<stations.length-1;i++)for(let j=0;j<n;j++){
    const a=i*n+j,b=i*n+(j+1)%n;idx.push(a,b,a+n,b,b+n,a+n);
  }
  const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
function fins(points,thickness,col,b){
  const v=points.map(p=>new T.Vector3(...p)),n=new T.Vector3().crossVectors(v[1].clone().sub(v[0]),v[2].clone().sub(v[0])).normalize();
  const verts=[];const center=v.reduce((s,a)=>s.add(a),new T.Vector3()).multiplyScalar(1/v.length);
  for(let j=0;j<v.length;j++){
    const a=v[j],c=v[(j+1)%v.length];for(const sign of [-1,1]){
      const apex=center.clone().addScaledVector(n,thickness*sign);
      for(const k of (sign>0?[a,c,apex]:[c,a,apex]))verts.push(k.x,k.y,k.z);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();
  b.put(g,0,0,0,1,1,1,col);
}
function dolphinMesh(){
  const b=new Batch();
  const body=loft([[-1.92,.06,.035,.035],[-1.59,.038,.105,.125],[-1.21,.06,.14,.16],[-.85,.09,.225,.245],[-.42,.115,.326,.314],[.03,.12,.397,.35],[.43,.11,.404,.337],[.79,.11,.325,.265],[1.025,.089,.203,.201],[1.12,.012,.116,.157],[1.44,-.018,.081,.117],[1.61,-.013,.046,.061],[1.67,.002,.008,.007]],48,
    (x,y)=>y>-.10+.13*sin(x*2.2)?(y>.74?0x254e88:0x24568b):y>-.29+.13*sin(x*2.2)?0x71a1b1:0xf7e8c3);
  b.parts.push(body.toNonIndexed());
  fins([[-.70,.36,0],[-.45,.54,0],[-.45,.98,0],[-.28,.88,0],[.01,.55,0],[.18,.46,0]],.068,0x205b89,b);
  for(const s of [-1,1]){
    fins([[-1.47,.09,s*.05],[-1.74,.085,s*.38],[-2.09,.12,s*.79],[-2.04,.05,s*.44],[-1.90,.015,s*.05]],.05,0x286890,b);
    fins([[.54,-.02,s*.26],[.36,-.11,s*.52],[-.10,-.37,s*.72],[.01,-.34,s*.44],[.25,-.14,s*.27]],.045,0x2c6886,b);
    b.ball(.89,.13,s*.243,.047,.049,.017,0x122e40);
    b.ball(.902,.145,s*.258,.014,.014,.006,0xf2fbeb);
    segment(b,[1.045,-.012,s*.171],[1.37,-.045,s*.115],.011,.008,0x244b66);
    segment(b,[1.37,-.045,s*.115],[1.59,-.035,s*.064],.008,.006,0x244b66);
  }
  b.ball(.62,.463,0,.048,.008,.027,0x305975);
  return b.mesh(surface('skin',`float tail=smoothstep(.2,1.95,-p.x);float phase=3.9*uTime+modelMatrix[3].z*.7;
  p.y+=tail*.32*sin(phase+p.x*1.25);n.x+=tail*.27*cos(phase+p.x*1.25);`));
}
const pods=[
  // start, end, longitudinal offset, lateral offset, period, phase, airborne height, length factor
  [2.85,10.0,1.8,-3.5,3.9,.03,3.55,.91],
  [3.35,10.15,.8,-5.3,3.58,.19,2.9,.88],
  [5.15,10.8,-2.85,6.0,3.82,.53,1.83,1.13],
  [6.05,10.6,1.15,-1.75,3.14,.14,2.80,.83],
  [10.2,15.85,1.4,-3.3,3.83,.41,3.82,1.04],
  [10.55,16.8,-2.35,5.65,3.78,.04,1.81,1.17],
  [11.45,16.0,4.1,-6.5,3.97,.25,3.50,.85],
];
function podPose(t,params){
  const [start,end,lead,lane,period,phase,amp]=params,age=t-start,r=ride(t);
  const arc=(age/period+phase)*2*PI;
  const pass=2.7*Math.sin(age*.98+phase*2.1-.9)+.81*age;
  const x=r.x+lead+.88*sin(arc-.7)+pass-2.1;
  const z=r.z*.35+lane+.57*sin(age*.93+phase*7);
  const gate=smooth(start,start+.68,t)*(1-smooth(end-.77,end,t));
  const y=sea(x,z,t)*.62-3.35+(2.6+amp*sin(arc))*gate;
  return {x,y,z};
}
function breachFoam(scene){
  const marks=[];
  for(const spec of pods){
    let previous=-1;
    for(let i=Math.floor(spec[0]*60);i<=Math.ceil(spec[1]*60);i++){
      const t=i/60,p=podPose(t,spec),clear=p.y-sea(p.x,p.z,t);
      if(i>Math.floor(spec[0]*60)&&clear*previous<0){
        const time=t-Math.abs(clear/(clear-previous))/60,a=podPose(time,spec);
        const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{age:{value:0}},
          vertexShader:`varying vec2 U;void main(){U=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader:`varying vec2 U;uniform float age;`+noiseGL+`
          void main(){float r=length(U);float fleck=noise2(19.*U+vec2(age*.95,0.));
          float edge=abs(r-.60-.14*noise2(U*6.));
          float a=(1.-smoothstep(.015,.11,edge))*smoothstep(.24,.68,fleck)*(1.-age);
          gl_FragColor=vec4(.86,.994,.89,.84*a);}`});
        const ring=new T.Mesh(new T.PlaneGeometry(1,1,12,12),mat);ring.geometry.rotateX(-Math.PI/2);
        ring.renderOrder=2;ring.frustumCulled=false;scene.add(ring);
        marks.push({time,x:a.x,z:a.z,ring,base:ring.geometry.attributes.position.array.slice()});
      }
      previous=clear;
    }
  }
  const bursts=splashBursts(scene,marks);
  return (t,pixels)=>{bursts(t,pixels);for(const {time,x,z,ring,base} of marks){
    const age=(t-time)/.91;ring.visible=age>=0&&age<1;if(!ring.visible)continue;
    const pos=ring.geometry.attributes.position;ring.material.uniforms.age.value=age;
    for(let i=0;i<pos.count;i++){
      const px=x+base[3*i]*(1.6+age*2.8),pz=z+base[3*i+2]*(.83+age*1.85);
      pos.setXYZ(i,px,sea(px,pz,t)+.048,pz);
    }
    pos.needsUpdate=true;
  }};
}
export function companions(scene,effects){
  const breach=breachFoam(effects),template=dolphinMesh();const pod=pods.map((v,i)=>{
    const g=template.clone();g.scale.setScalar(v[7]);scene.add(g);return g;});
  const birds=[];const rng=seed(968);
  const feather=new Batch();fins([[0,0,0],[-.39,.02,.26],[-.17,.12,.62],[-.64,.08,1.13],[-.22,.01,1.0],[.08,-.04,.38]],.014,0xece7cc,feather);
  const wing=feather.mesh(surface('plain'));
  const torso=new Batch();torso.ball(-.12,0,0,.38,.074,.09,0x676d65);
  const birdBody=torso.mesh(surface('plain'));
  for(let i=0;i<75;i++){
    const g=new T.Group(),left=wing.clone(),right=wing.clone();right.scale.z=-1;g.add(left,right,birdBody.clone());scene.add(g);
    const cluster=i%3,phase=rng()*Math.PI*2,spread=2.+7.*rng();
    birds.push({g,left,right,k:phase,x:[39,66,98][cluster]+spread*Math.cos(phase),y:[15,17,20][cluster]+2.8*Math.sin(phase)+1.7*rng(),z:-24-rng()*12+spread*Math.sin(phase)});
    g.scale.setScalar(.39+rng()*.32);
  }
  return (t,pixels)=>{
    breach(t,pixels);
    pod.forEach((fish,i)=>{const v=pods[i];fish.visible=t>=v[0]&&t<=v[1];if(!fish.visible)return;
      const a=podPose(t,v),before=podPose(t-.025,v),after=podPose(t+.025,v);
      fish.position.set(a.x,a.y,a.z);fish.rotation.set(.15*sin(t*2+i),-Math.atan2(after.z-before.z,after.x-before.x),Math.atan2(after.y-before.y,after.x-before.x)*.88,'YZX');
    });
    birds.forEach(({g,left,right,k,x,y,z})=>{g.position.set(x+1.2*t+2.4*cos(k+t*.48),y+1.1*sin(k+t*.67),z+3*sin(t*.46+k));
      g.rotation.y=-Math.atan2(1.38*cos(t*.46+k),1.2-1.15*sin(k+t*.48));
      g.rotation.z=.19*cos(k+t*.67);right.rotation.x=.53*sin(t*6.4+k);left.rotation.x=-right.rotation.x;});
  };
}
export function courier(scene){
  const root=new T.Group();scene.add(root);const mat=surface('rider'),board=new Batch();
  const skate=groupAt(root,0,0,0);
  const hull=loft([[-1.19,.074,.01,.035],[-1.04,.042,.053,.18],[-.66,.009,.065,.25],[.15,0,.066,.28],[.86,.054,.060,.20],[1.19,.156,.048,.084],[1.34,.205,.009,.012]],24,(x,y,z)=>y>.31?(Math.abs(z)<.60?0x305f69:0xf0cd7d):0x163f53);
  const deck=new T.Mesh(hull,mat);skate.add(deck);
  board.box(-.96,.09,0,.32,.073,.23,0x78f9ea);
  board.box(.42,.062,.01,.73,.023,.075,0xe4a34c);
  const blue=0x203d4e,navy=0x253f51,cloth=0x477c82,ochre=0xe3a655,shoe=0x223c4a;
  const legs=[];
  for(const [s,ankle] of [[1,[.47,.18,.14]],[-1,[-.48,.17,-.1]]]){
    const shank=new Batch(),thigh=new Batch(),joint=new Batch();
    segment(shank,[0,0,0],[0,1,0],.098,.145,blue);
    segment(shank,[0,.29,0],[0,.46,0],.123,.132,0xc79961);
    segment(thigh,[0,0,0],[0,1,0],.148,.17,navy);
    joint.ball(0,0,0,.144,.137,.132,0x365867);
    const boot=new Batch();boot.ball(.06,-.018,0,.221,.121,.127,shoe);boot.box(.065,-.078,0,.36,.04,.21,ochre);
    legs.push({s,stance:new T.Vector3(...ankle),boot:batchAt(root,boot,mat),
      shank:batchAt(root,shank,mat),thigh:batchAt(root,thigh,mat),joint:batchAt(root,joint,mat)});
  }
  batchAt(skate,board,mat);
  const upper=groupAt(root,-.065,.70,0),body=new Batch();
  body.ball(.08,.26,0,.244,.35,.217,cloth,0,0,-.36);
  body.box(-.048,.073,0,.42,.11,.41,0x57483b,0,0,-.08);
  body.ball(.24,.50,0,.21,.15,.21,ochre);
  body.ball(.32,.68,0,.19,.226,.18,0xb57c56,0,0,-.28);
  // A cream ceramic helmet with a copper crest and a dark wraparound visor.
  body.ball(.285,.786,0,.255,.197,.224,0xece2bc,0,0,-.09);
  body.ball(.37,.746,0,.228,.078,.219,0x294c5e,0,0,-.12);
  body.ball(.42,.763,.19,.094,.037,.027,0x8acaac,0,.22,-.1);
  body.ball(.244,.929,0,.149,.084,.045,0xc17e45,0,0,-.28);
  for(const s of [-1,1]){
    body.ball(.231,.751,.206*s,.093,.073,.023,0x365761,0,0,-.19);
    body.ball(.232,.755,.226*s,.051,.047,.012,0xd5ae6a);
    body.ball(.237,.757,.237*s,.023,.021,.009,0x508c91);
    fins([[.12,.51,s*.13],[.18,.45,s*.24],[-.03,.23,s*.27],[-.34,.11,s*.19],[-.21,.37,s*.19]],.03,0x336871,body);
    segment(body,[-.32,.134,s*.186],[-.04,.244,s*.263],.019,.014,ochre);
  }
  body.ball(.074,.802,0,.065,.118,.146,0x3c6670,0,0,-.22);
  body.box(-.15,.35,0,.245,.38,.34,0x284854,0,0,-.28);
  body.box(-.277,.35,0,.058,.27,.22,0x9ba88d,0,0,-.28);
  for(const s of [-1,1])body.box(-.302,.35,.065*s,.037,.24,.023,0xc59c60,0,0,-.28);
  segment(body,[-.14,.45,-.24],[-.14,.45,.24],.080,.080,0x70543e);
  for(const s of [-1,1])segment(body,[-.14,.45,s*.11],[-.14,.45,s*.145],.085,.085,0xd5b482);
  const arms=[-1,1].map(s=>{
    const sleeve=new Batch(),cuff=new Batch(),hand=new Batch();
    segment(sleeve,[0,0,0],[0,1,0],.105,.094,cloth);
    segment(cuff,[0,0,0],[0,1,0],.087,.058,blue);hand.ball(0,0,0,.082,.068,.073,0xaf8059);
    return {s,shoulder:new T.Vector3(.10,.42,s*.185),sleeve:batchAt(upper,sleeve,mat),
      forearm:batchAt(upper,cuff,mat),hand:batchAt(upper,hand,mat)};
  });
  batchAt(upper,body,mat);
  const scarf=new Batch();scarf.put(prism([[.03,.05],[-.2,.13],[-.49,.06],[-.79,.18],[-1.02,.09],[-.85,.04],[-.95,-.06],[-.55,-.015],[-.31,-.09],[-.08,-.035]],.049),0,0,0,1,1,1,0xdf874e);
  const streamer=batchAt(upper,scarf,surface('rider',`p.z+=smoothstep(.05,.98,-p.x)*.17*sin(uTime*10.+p.x*6.);p.y+=smoothstep(0.,1.,-p.x)*.083*cos(uTime*8.+p.x*4.);`));streamer.position.set(.01,.49,-.04);
  const up=new T.Vector3(0,1,0),axis=new T.Vector3(),hip=new T.Vector3(),knee=new T.Vector3();
  const foot=new T.Vector3(),elbow=new T.Vector3(),wrist=new T.Vector3(),deckAxis=new T.Vector3(0,0,1);
  const legAxis=new T.Vector3(),bendDirection=new T.Vector3();
  function poseBone(mesh,a,b){
    axis.copy(b).sub(a);mesh.position.copy(a);mesh.scale.y=axis.length();
    mesh.quaternion.setFromUnitVectors(up,axis.normalize());
  }
  const update=t=>{
    const r=ride(t),u=r.u,tuck=smooth(.09,.37,u)*(1-smooth(.61,.89,u));
    const release=smooth(.08,.27,u)*(1-smooth(.67,.89,u));
    const pop=Math.exp(-(((u-.13)/.12)**2))*r.airborne,reach=smooth(.56,.76,u)*(1-smooth(.88,1,u));
    const twist=r.second?2*PI*smooth(.12,.83,u):.42*tuck;
    root.position.set(r.x,r.y,r.z);root.rotation.set(r.roll,r.heading,r.pitch,'YZX');
    skate.position.set(-.13*release,-(.27+(r.second?.15:0))*release,.11*release);
    skate.rotation.set(.60*release*sin(2*PI*u),twist,.60*pop-.30*reach,'YZX');
    const recovery=Math.sin(PI*clamp(u/.28))*r.airborne;
    const ground=1-r.airborne,inside=r.lead*ground,follow=r.trail*ground;
    const height=.69+.13*recovery+.10*tuck+.086*r.reachWater-.195*r.settle-.145*r.turnLoad-.14*r.preload+.016*cos(t*3.1);
    upper.position.set(-.065-.12*r.preload-.155*r.settle+.10*r.after+.12*pop+.055*tuck,height,.24*inside);
    upper.rotation.set(-.70*r.roll+.05*follow+.16*tuck,.18-.22*inside-.08*follow-.71*pop+.62*tuck-.28*reach,
      -.30-.10*r.turnLoad-.12*r.settle-.42*r.pitch*ground-.14*r.preload+.10*r.reachWater+.37*pop+.22*tuck,'YZX');
    streamer.rotation.x=.33*follow+.16*reach;
    for(const arm of arms){
      const s=arm.s,front=s<0?1:0;
      elbow.copy(arm.shoulder).add(axis.set(front?.23:-.23,-.19+.28*pop-.09*tuck,s*(.15+.13*r.airborne)));
      wrist.copy(elbow).add(axis.set(front?.22:-.21,.05+.24*pop-.24*tuck+.13*reach,s*(.13+.15*reach)));
      elbow.x-=.11*r.preload;wrist.x-=.16*r.preload;
      elbow.z+=s*(.10*r.settle+.13*r.turnLoad);elbow.y-=s*.13*inside;
      wrist.y-=s*.16*follow+.12*r.settle-.085*r.reachWater;
      wrist.z+=s*(.17*r.reachWater+.18*r.settle+.13*r.turnLoad)-.08*follow;
      wrist.x+=.14*r.after-.14*r.settle;
      poseBone(arm.sleeve,arm.shoulder,elbow);poseBone(arm.forearm,elbow,wrist);arm.hand.position.copy(wrist);
    }
    for(const leg of legs){
      const front=leg.s>0?1:0,contact=1-release;
      foot.copy(leg.stance);
      foot.x+=release*(front?-.20:.19)+front*.15*reach;
      foot.y+=tuck*(front?.37:.44)+.10*pop;
      foot.z+=leg.s*.105*tuck;
      // Follow the deck during the pop and catch; keep each boot with the body through the turn.
      foot.applyAxisAngle(deckAxis,skate.rotation.z*contact);
      foot.addScaledVector(skate.position,contact);
      leg.boot.position.copy(foot);leg.boot.rotation.set(.16*leg.s*tuck,.19*tuck,skate.rotation.z*contact+.26*tuck);
      hip.set(0,0,leg.s*.11).applyQuaternion(upper.quaternion).add(upper.position);
      legAxis.subVectors(hip,foot);const length=legAxis.length();legAxis.multiplyScalar(1/length);
      const shin=.43,thigh=leg.s>0?.51:.46;
      const along=(shin*shin-thigh*thigh+length*length)/(2*length);
      const bend=Math.sqrt(Math.max(.0,shin*shin-along*along));
      // The trailing knee needs an upward pole as the hips pass its ankle in a deep carve.
      bendDirection.set(front?.90:.38,front?.45:1.0,leg.s*(front?.51:.70)+.22*inside);
      bendDirection.addScaledVector(legAxis,-bendDirection.dot(legAxis)).normalize();
      knee.copy(foot).addScaledVector(legAxis,along).addScaledVector(bendDirection,bend);
      leg.joint.position.copy(knee);poseBone(leg.shank,foot,knee);poseBone(leg.thigh,knee,hip);
    }
    root.scale.setScalar(.94);
  };
  update.clearance=()=>{
    skate.updateMatrix();const inv=skate.matrix.clone().invert();
    return legs.map(l=>l.boot.position.clone().applyMatrix4(inv).y-l.stance.y);
  };
  update.contactPose=t=>{
    const railHeights=[-1,1].map(side=>{
      const p=skate.localToWorld(new T.Vector3(.15,0,side*.28));
      return p.y-sea(p.x,p.z,t);
    });
    return {hip:upper.position.y,railHeights,kneeHeight:Math.min(...legs.map(l=>l.joint.position.y))};
  };
  return update;
}
