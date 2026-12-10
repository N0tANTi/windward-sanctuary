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
    void main(){
      vec3 d=normalize(dir);float h=max(d.y,0.);
      vec3 c=mix(vec3(.99,.835,.666),vec3(.56,.827,.776),smoothstep(-.04,.20,d.y));
      c=mix(c,vec3(.236,.664,.703),smoothstep(.10,.85,h));
      float dist=distance(d,normalize(vec3(-.43,.37,-1.)));
      c+=vec3(.20,.10,.012)*exp(-dist*5.);
      c=mix(c,vec3(1.,.947,.77),1.-smoothstep(.052,.053,dist));
      vec2 uv=vec2(.5+atan(d.x,-d.z)/6.283185,.14+asin(d.y)*1.12);
      vec4 cl=texture2D(clouds,uv);
      c=mix(c,cl.rgb,cl.a*smoothstep(.0,.045,h)*.93);
      float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5;
      gl_FragColor=vec4(c+.013*grain,1.);
    }`});
  const mesh=new T.Mesh(new T.SphereGeometry(1,48,32),mat);mesh.frustumCulled=false;mesh.renderOrder=-100;return mesh;
}
