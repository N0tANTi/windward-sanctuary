import * as T from 'three';

// A continuous plume avoids a chain of intersecting particle balls. The
// stream broadens downwind, breaking up into patches of dry brush at its end.
export function exhaust(x,y,z,w,h,dust=false){
  const material=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{clock:{value:0},phase:{value:x*.71},dust:{value:dust?1:0}},
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;uniform float clock,phase,dust;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.54);}
    float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
    void main(){float t=st.x;
      vec2 q=vec2(t*13.-clock*.65+phase,st.y*7.+phase);
      float n=noise(q)+.48*noise(q*2.17)+.18*noise(q*5.25);
      float axis=.075+.65*pow(t,.62)+.030*sin(13.*t-clock*.72+phase);
      float width=.024+t*.26+(.045+.12*t)*(n-.66);
      float shape=width-abs(st.y-axis);
      float alpha=smoothstep(-.008,.006,shape)*smoothstep(0.,.035,t)*(1.-smoothstep(.72,1.,t));
      if(alpha<.009)discard;
      float sun=st.y-axis+.10*(n-.68);
      vec3 col=mix(vec3(.47,.40,.43),vec3(.88,.73,.58),smoothstep(-.018,.012,sun));
      col=mix(col,vec3(1.,.865,.66),smoothstep(.06,.09,sun));
      col=mix(col,vec3(.78,.54,.38),dust*.57);
      gl_FragColor=vec4(col,alpha*(.84-.30*t));}`});
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);
  mesh.position.set(x+w*.5,y+h*.425,z);mesh.userData.animate=t=>material.uniforms.clock.value=t;
  return mesh;
}
