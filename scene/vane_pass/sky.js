import * as T from 'three';
import {seeded} from './ink.js';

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
export function sky(){
  const mat=new T.ShaderMaterial({depthWrite:false,depthTest:false,side:T.BackSide,
    uniforms:{clouds:{value:cloudMap()}},
    vertexShader:`varying vec3 dir;void main(){dir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader:`varying vec3 dir;uniform sampler2D clouds;
    float hash(vec2 p){return fract(sin(dot(p,vec2(45.7,121.2)))*4375.54);}
    float noise(vec2 a){vec2 p=floor(a),f=fract(a);f=f*f*(3.-2.*f);
      return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);}
    void main(){
      vec3 d=normalize(dir);float h=max(d.y,0.);
      vec3 c=mix(vec3(1.,.823,.59),vec3(.49,.745,.76),smoothstep(-.04,.30,d.y));
      c=mix(c,vec3(.18,.48,.62),smoothstep(.14,.84,h));
      float dist=distance(d,normalize(vec3(-.97,.61,-1.)));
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
      vec4 cl=texture2D(clouds,uv);
      c=mix(c,cl.rgb,cl.a*smoothstep(.0,.045,h)*.93);
      vec2 skyPos=vec2(atan(d.x,-d.z),asin(d.y));
      float sw=exp(-pow((skyPos.x+.80)/.73,2.));
      float bank=.025+sw*(.12+.155*noise(skyPos*vec2(4.,9.))+.061*noise(skyPos*vec2(14.,17.)));
      float storm=(1.-smoothstep(bank-.002,bank+.003,skyPos.y))*sw;
      float curls=noise(skyPos*vec2(9.,13.))+.36*noise(skyPos*29.);
      vec3 sand=mix(vec3(.76,.54,.45),vec3(.96,.747,.52),smoothstep(.52,.55,curls+.5*skyPos.y));
      sand=mix(sand,vec3(1.,.86,.62),smoothstep(bank-.033,bank-.008,skyPos.y));
      c=mix(c,sand,storm*.88);
      float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5;
      gl_FragColor=vec4(c+.013*grain,1.);
    }`});
  const mesh=new T.Mesh(new T.SphereGeometry(1,48,32),mat);mesh.frustumCulled=false;mesh.renderOrder=-100;return mesh;
}
