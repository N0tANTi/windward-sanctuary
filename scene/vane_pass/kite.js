import * as T from 'three';
import {Plate,V,mix} from './ink.js';
import {joints,bendPoint} from './wingbeat.js';

const dark='#36323a',teal='#256366',cloth='#ffe2a4',brass='#e6a347',leather='#a95638';
const tau=Math.PI*2;
function ellipsoid(p,centre,radius,tint,n=12,m=7) {
  const rings=[];
  for(let j=0;j<=m;j++){
    const a=-Math.PI*.5+j*Math.PI/m;
    rings.push(Array.from({length:n},(_,i)=>{
      const b=tau*i/n;
      return V(centre.x+Math.cos(a)*Math.cos(b)*radius.x,centre.y+Math.sin(a)*radius.y,
        centre.z+Math.cos(a)*Math.sin(b)*radius.z);
    }));
    if(j)p.connect(rings[j-1],rings[j],tint);
  }
  return rings;
}
function wing(p,side) {
  // Rib coordinates are tailored like cloth gores, with a scallop between each spar.
  const station=[[.28,-1.02,1.23,.14],[.99,-1.45,1.36,.34],[1.85,-1.54,1.29,.43],
    [2.68,-1.33,1.04,.43],[3.45,-1.01,.88,.36],[4.18,-.50,.83,.17],[4.73,.16,.68,-.03],[4.99,.49,.56,-.15]];
  const point=(i,f,b,upper=true)=>{
    const a=station[i],c=station[i+1];
    const s=mix(a[0],c[0],f),lead=mix(a[1],c[1],f);
    const back=mix(a[2],c[2],f)-.16*Math.sin(Math.PI*f);
    return V(s*side,mix(a[3],c[3],f)+Math.sin(Math.PI*b)*(.16-.019*i)
      +(upper?.035:-.07),mix(lead,back,b));
  };
  for(let i=0;i<station.length-1;i++){
    const stops=[0,.075,.16,.50,.84,1];
    for(let j=0;j<stops.length-1;j++)for(const [f,g] of [[0,.5],[.5,1]]){
      const b=stops[j],d=stops[j+1];
      const col=j===0?dark:i===4?(j===1?brass:dark):i>=5?(j>2?'#ba5332':'#f3813c'):
        (j===4?'#ca9766':side<0&&i<2?'#cd643d':(i+j)%4===0?'#f6d39a':cloth);
      p.quad(point(i,f,b),point(i,g,b),point(i,g,d),point(i,f,d),col);
    }
    const edge=point(i,0,0),tip=point(i,1,0);
    p.quad(edge,tip,point(i,1,0,false),point(i,0,0,false),dark);
    p.stroke(stops.map(b=>point(i,0,b)),dark);
    p.line(edge,tip,dark);
    p.stroke([point(i,0,1),point(i,.5,1),point(i,1,1)],dark);
    const under=point(i,0,.58);under.y-=.07;
    if(i===1||i===4)p.beam(V(side*.29,-.34,.24),under,.032,dark,4);
  }
  // Painted navigation marks, raised above the camber of the linen.
  const mark=(i,f,b)=>point(i,f,b).add(V(0,.016,0));
  for(const f of [.20,.44,.68]){
    p.quad(mark(3,f,.31),mark(3,f+.078,.34),mark(3,f+.14,.65),mark(3,f+.066,.65),teal);
  }
  // Compass diamond printed on the two inboard linen panels.
  for(let j=0;j<4;j++){
    const a=j*Math.PI/2,b=(j+1)*Math.PI/2;
    const at=(angle,rad)=>mark(2,.48+.37*Math.cos(angle)*rad,.53+.19*Math.sin(angle)*rad);
    p.quad(at(a,1),at(b,1),at(b,.64),at(a,.64),teal);
  }
  for(const j of [1,3]){
    const pos=point(j,0,.65);
    p.beam(V(side*.20,.86,.1),pos,.012,'#665147',4);
  }
  // Hand-sewn overlaps, replacement strips and worn edge paint on the upper skin.
  for(const i of [0,1,3,5]){
    const col=i%2?'#ad7959':'#fff0c2';
    for(let j=0;j<7;j++){
      const b=.2+j*.092;
      p.line(mark(i,.072,b),mark(i,.14,b+.024),col);
    }
  }
  const patch=[mark(1,.28,.55),mark(1,.72,.52),mark(1,.76,.77),mark(1,.29,.81)];
  p.cap(patch,side<0?'#e8b77a':'#83948a');p.stroke(patch,dark,true);
}
export function kite(){
  const p=new Plate(),wings=[];
  const sections=[[-2.18,.025,.10,-.02],[-1.83,.24,.25,0],[-1.15,.44,.41,.02],
    [-.29,.51,.47,0],[.60,.44,.44,-.02],[1.28,.32,.32,-.02],[1.96,.11,.18,-.02],[2.18,.04,.08,0]];
  const hull=sections.map(([z,w,h,mid])=>Array.from({length:10},(_,i)=>{
    const a=i*tau/10;return V(Math.sin(a)*w,mid+Math.cos(a)*h,z);
  }));
  for(let i=1;i<hull.length;i++){
    for(let j=0;j<10;j++){
      const k=(j+1)%10,col=i===1||i===6?brass:j<2||j>=8?teal:j>3&&j<7?'#75574b':leather;
      p.quad(hull[i-1][j],hull[i-1][k],hull[i][k],hull[i][j],col);
      if(j===2||j===8)p.line(hull[i-1][j],hull[i][j],dark);
    }
    p.stroke(hull[i],dark,true);
  }
  for(const side of [-1,1]){
    const x=side;
    // Twin salvaged impellers under the spars. Their cream cowls silhouette
    // against the dark open exhausts in the chase camera.
    const foil=new Plate(),hubx=side*1.36;
    foil.kind=-1;wing(foil,side);foil.kind=0;
    foil.beam(V(hubx,.34,-.69),V(hubx,.24,1.08),.25,side<0?'#be5636':'#ad8252',10,true);
    foil.beam(V(hubx,.25,.69),V(hubx,.23,1.12),.263,brass,10,true);
    foil.beam(V(hubx,.23,1.12),V(hubx,.22,1.16),.202,dark,10,true);
    for(const dz of [-.38,.02,.45])foil.beam(V(hubx,.33,dz),V(hubx,.32,dz+.066),.255,dark,10);
    foil.beam(V(side*1.98,.34,-.69),V(side*2.04,.33,-1.54),.15,teal,8,true);
    foil.beam(V(side*2.04,.33,-1.54),V(side*2.04,.33,-1.65),.13,'#bdf9dd',8,true);
    const group=foil.build(),skins=group.children.map(mesh=>{
      const pos=mesh.geometry.attributes.position,norm=mesh.geometry.attributes.normal;
      pos.setUsage(T.DynamicDrawUsage);if(norm)norm.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled=false;
      return {pos,norm,rest:pos.array.slice(),normals:norm?.array.slice()};
    });
    wings.push({side,group,skins});
    p.beam(V(x*.41,-.14,.39),V(x*.71,.04,2.25),.06,'#75634d',6);
    const fin=[V(x*.51,.10,1.37),V(x*1.54,.16,1.98),V(x*1.99,.05,2.64),V(x*.64,.05,2.31)];
    p.cap(fin,'#e5b574');p.stroke(fin,dark,true);
    const rudder=[V(x*.61,.05,1.91),V(x*.74,.83,2.19),V(x*.79,1.00,2.48),V(x*.70,.06,2.40)];
    p.cap(rudder,teal);p.stroke(rudder,dark,true);
    p.line(V(x*.72,.55,2.12),V(x*.75,.57,2.44),'#ffe4a9');
  }
  // Open saddle, windscreen, canvas flying cap, ear protectors and a collar.
  ellipsoid(p,V(0,.38,-.16),V(.37,.135,.62),'#65453c');
  ellipsoid(p,V(0,.55,.02),V(.31,.38,.28),'#447b77');
  ellipsoid(p,V(0,.89,-.01),V(.245,.255,.23),'#b77a4d');
  const cap=ellipsoid(p,V(0,1.01,.01),V(.274,.226,.254),dark);
  p.stroke(cap[3],'#cd995d',true);
  p.stroke([V(0,.98,.267),V(.008,1.12,.228),V(.012,1.205,.10),V(0,1.226,0)],'#a78a68');
  for(const side of [-1,1]){
    const shoulder=V(side*.22,.74,.11),waist=V(-side*.11,.37,.28);
    p.beam(shoulder,waist,.032,'#965a3e',5);
  }
  for(const side of [-1,1]){
    ellipsoid(p,V(side*.246,.98,.0),V(.061,.117,.105),brass,9,5);
    p.beam(V(side*.22,.69,-.03),V(side*.28,.49,-.34),.088,'#4e7b76');
  }
  const collar=ellipsoid(p,V(0,.784,.02),V(.29,.09,.248),cloth);
  p.stroke(collar[3],leather,true);
  // Aft luggage roll and its two dark harness straps.
  p.beam(V(-.33,.38,.72),V(.33,.38,.72),.156,'#bd754e',10,true);
  for(const side of [-1,1])p.beam(V(side*.17,.38,.72),V(side*.22,.38,.72),.164,dark,10);
  const screen=[V(-.33,.38,-.69),V(-.22,.70,-.59),V(.22,.70,-.59),V(.33,.38,-.69)];
  p.cap(screen,'#a6d3bf');p.stroke(screen,brass,true);
  const model=p.build(),ribbon=new T.BufferGeometry(),ribbonPoints=new Float32Array(12*2*3),indices=[];
  model.add(...wings.map(w=>w.group));
  for(let i=0;i<11;i++)indices.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2);
  ribbon.setAttribute('position',new T.BufferAttribute(ribbonPoints,3).setUsage(T.DynamicDrawUsage));ribbon.setIndex(indices);
  const streamer=new T.Mesh(ribbon,new T.MeshBasicMaterial({color:'#ffe1a0',side:T.DoubleSide}));
  streamer.frustumCulled=false;model.add(streamer);
  const v=V(0,0,0);
  model.userData.animate=(t,bank)=>{
    for(const {side,skins} of wings){
      const j=joints(t,side,bank);
      for(const {pos,norm,rest,normals} of skins){
        for(let i=0;i<rest.length;i+=3){
          bendPoint(v,rest[i],rest[i+1],rest[i+2],j);
          pos.array[i]=v.x;pos.array[i+1]=v.y;pos.array[i+2]=v.z;
          if(norm){
            // Transform a short normal lever through the exact same articulated pose.
            const x=v.x,y=v.y,z=v.z;
            bendPoint(v,rest[i]+normals[i]*.025,rest[i+1]+normals[i+1]*.025,rest[i+2]+normals[i+2]*.025,j);
            norm.array[i]=(v.x-x)*40;norm.array[i+1]=(v.y-y)*40;norm.array[i+2]=(v.z-z)*40;
          }
        }
        pos.needsUpdate=true;if(norm)norm.needsUpdate=true;
      }
    }
    for(let i=0;i<12;i++){
      const f=i/11,w=.067*(1-.73*f),x=-.19+f*(-.21+.13*Math.sin(9*t-f*6)),y=.81+f*(.11*Math.sin(12*t-7*f)-.18);
      ribbonPoints.set([x-w,y,.17+f*1.26,x+w,y+.03,.17+f*1.26],6*i);
    }
    ribbon.attributes.position.needsUpdate=true;
  };
  return model;
}

export function wake() {
  const n=28, data=new Float32Array(n*2*3), colors=new Float32Array(n*2*3), index=[];
  for(let i=0;i<n;i++){
    const f=i/(n-1);for(let j=0;j<2;j++)colors.set([.99,.91+.04*f,.72+.14*f],(i*2+j)*3);
    if(i<n-1){const a=2*i;index.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));geometry.setIndex(index);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.62,depthWrite:false}));
  mesh.frustumCulled=false;
  return {mesh,update(t,side,poses){
    for(let i=0;i<n;i++){
      const f=i/(n-1),age=f*1.23;
      const historical=poses[i],rot=new T.Euler(historical.pitch,historical.yaw,historical.roll,'YXZ');
      const v=bendPoint(V(0,0,0),side*4.90,-.10,.54,joints(t-age,side,historical.roll)).applyEuler(rot).add(V(historical.x,historical.y,historical.z));
      v.x+=side*(.76*f+f*.34*Math.sin(t*4-f*7));v.y+=f*(.34*Math.sin(t*3-f*6)-.32);
      const width=(.026+.15*Math.sin(f*Math.PI)**.7)*(1-f);
      data.set([v.x-width,v.y-width*.6,v.z,v.x+width,v.y+width*.6,v.z],i*6);
    }
    geometry.attributes.position.needsUpdate=true;
  }};
}
