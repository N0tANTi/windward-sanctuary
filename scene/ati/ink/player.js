const canvas = document.querySelector("#actor"),
  help = document.querySelector("#help");
const gl = canvas.getContext("webgl2", {
  alpha: true,
  premultipliedAlpha: false,
  antialias: false,
  preserveDrawingBuffer: true,
});
if (!gl) {
  const msg = document.createElement("p");
  msg.id = "error";
  msg.textContent = "请用支持 WebGL 2 的桌面浏览器打开。";
  document.body.append(msg);
  throw Error("WebGL 2 unavailable");
}
function program(vert, frag) {
  const p = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, "#version 300 es\nprecision highp float;\n" + src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p, sh);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const uniforms = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(p, i).name;
    uniforms[name] = gl.getUniformLocation(p, name);
  }
  return { p, u: uniforms };
}
const surface = program(
  `
layout(location=0)in vec3 place;layout(location=1)in vec3 normal;layout(location=2)in float pigment;
uniform mat4 model,leftFoot,rightFoot;uniform vec3 right,up,back;uniform vec2 screen,knees;
uniform float floorY,scale,spacing,kind,elbow;
out vec3 local,nWorld,localRight,localUp;out float radius,lightRank,viewDepth;
void main(){
  vec3 posed=place;
  if(kind==9.)posed.z+=elbow*pow(max(0.,.095-place.y),2.);
  vec3 wp=(model*vec4(posed,1.)).xyz;mat3 basis=mat3(model);
  if(kind==6.||kind==10.||kind==11.){
    float lower=1.-smoothstep(-.53,-.13,place.y);
    float side=kind==6.?step(0.,place.x):step(10.5,kind);
    mat4 foot=leftFoot*(1.-side)+rightFoot*side;
    wp=mix(wp,(foot*vec4(place,1.)).xyz,lower);
    // The knee leads the recovering foot. Its displacement is zero at the
    // hip and sole, so this bend cannot drag the contact point.
    wp+=(model*vec4(0.,.18,1.,0.)).xyz*mix(knees.x,knees.y,side)*4.*lower*(1.-lower);
    basis=basis*(1.-lower)+mat3(foot)*lower;
  }
  nWorld=normalize(transpose(inverse(basis))*normal);
  float sz=max(2.,spacing*2.30*scale);
  radius=sz*.5/scale;localRight=inverse(basis)*right;localUp=inverse(basis)*up;
  vec2 xy=vec2(2.*dot(wp,right)*scale/screen.x,1.-2.*floorY/screen.y+2.*dot(wp,up)*scale/screen.y);
  gl_Position=vec4(xy,-dot(wp,back)*.125,1.);
  viewDepth=dot(wp,back)*.28+.45;
  gl_PointSize=sz;local=place;lightRank=pigment;
}`,
  `
in vec3 local,nWorld,localRight,localUp;in float radius,lightRank,viewDepth;
uniform float kind,group,blink;uniform sampler2D label;
layout(location=0)out vec4 color;layout(location=1)out vec4 tag;
float oval(vec2 p,vec2 center,vec2 r){
  float d=length((p-center)/r);
  return 1.-smoothstep(.94,1.06,d);
}
float stroke(vec2 p,vec2 a,vec2 b,float width){
  vec2 v=b-a;float d=length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
  return 1.-smoothstep(width-.0015,width+.0015,d);
}
void main(){
  vec2 pc=vec2(gl_PointCoord.x-.5,.5-gl_PointCoord.y)*2.;
  if(dot(pc,pc)>1.)discard;
  vec3 q=local+radius*(pc.x*localRight+pc.y*localUp);
  float d=dot(normalize(nWorld),normalize(vec3(-.38,.72,.62)));
  float shade=smoothstep(-.57,-.17,d);
  vec3 cream=mix(vec3(.899,.847,.79),vec3(1.,.984,.947),shade);
  cream=mix(cream,vec3(1.,.998,.979),.64*smoothstep(.04,.48,d));
  vec3 gold=mix(vec3(.925,.589,.148),vec3(1.,.823,.216),smoothstep(-.47,.07,d));
  vec3 orange=mix(vec3(.875,.481,.173),vec3(1.,.678,.193),smoothstep(-.48,.21,d));
  vec3 ink=vec3(.153,.118,.108), blush=vec3(.984,.55,.221), c=cream;
  if(kind==1. && q.z>-.005){
    float side=q.x<0.?-1.:1.;vec2 v=vec2(q.x*side,q.y);
    float eye=oval(v,vec2(.088,-.054+side*.002),vec2(.021,.033*blink+.003));
    c=mix(c,ink,eye);
    for(int i=0;i<2;i++){
      vec2 at=vec2(.376+.052*float(i),-.147+side*.006+.011*float(i));
      vec2 rel=v-at;
      rel.x-=rel.y*(.26*side);
      c=mix(c,i==0?blush:vec3(1.,.663,.233),oval(rel,vec2(0),vec2(.014,.044-.005*float(i))));
    }
    vec2 p=q.xy;
    // The short line at the meeting of the ears is visible from the front.
    float crease=stroke(p,vec2(-.013,.518),vec2(-.018,.416),.009);
    crease=max(crease,stroke(p,vec2(-.018,.416),vec2(-.038,.233),.009));
    crease=max(crease,stroke(p,vec2(-.038,.233),vec2(-.014,.234),.009));
    c=mix(c,ink,crease);
  }
  if(kind==2.){
    c=gold;
    if(q.z>.018){
      float x=abs(q.x);
      float eyes=oval(vec2(x,q.y),vec2(.029,.005),vec2(.009,.014));
      c=mix(c,ink,eyes);
      c=mix(c,blush,oval(vec2(x,q.y),vec2(.064,-.017),vec2(.015,.008)));
    }
  }
  if(kind==3.){
    c=orange;
    if(q.z>.039){
      vec2 uv=(q.xy-vec2(-.018,-.009))/vec2(.225,.105)+.5;
      if(all(greaterThan(uv,vec2(0)))&&all(lessThan(uv,vec2(1)))){
        vec4 transfer=texture(label,uv);c=mix(c,transfer.rgb,transfer.a);
      }
    }
  }
  if(kind==4.)c=mix(vec3(.416,.566,.271),vec3(.634,.755,.335),smoothstep(-.46,.25,d));
  if(kind==5.)c=mix(vec3(.911,.529,.153),vec3(1.,.674,.179),smoothstep(-.5,.2,d));
  if(kind==7.){
    c=mix(vec3(.38,.56,.33),vec3(.63,.76,.42),smoothstep(-.48,.25,d));
    float vein=stroke(q.xy,vec2(-.076,-.024),vec2(.076,.026),.0035);
    c=mix(c,vec3(.81,.84,.54),vein*.85);
  }
  if(kind==8.&&q.z<-.06){
    float curl=stroke(q.xy,vec2(-.071,.010),vec2(-.047,.033),.0028);
    curl=max(curl,stroke(q.xy,vec2(-.047,.033),vec2(-.033,.020),.0028));
    c=mix(c,vec3(.81,.73,.64),curl);
  }
  c+=(lightRank-.9)*.010;
  float neckline=1.;
  if(kind==1.)neckline=1.-smoothstep(-.045,.035,q.x)*(1.-smoothstep(.29,.38,q.x))
                      *(1.-smoothstep(-.34,-.25,q.y))*smoothstep(.03,.12,q.z);
  if(kind==9.)neckline=1.-smoothstep(-.008,.135,q.y);
  float partGroup=group;
  if((kind==6.||kind==10.||kind==11.)&&q.y<-.25)
    partGroup=kind==6.?(local.x>0.?14.:13.):(kind==10.?13.:14.);
  color=vec4(c,1);tag=vec4(partGroup/255.,neckline,viewDepth,1.);
}`,
);
const composite = program(
  `
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(p*2.-1.,0.,1.);
}`,
  `
uniform sampler2D paint,ids;uniform vec2 screen;uniform float thickness;
out vec4 outColor;
const vec2 directions[8]=vec2[8](vec2(1,0),vec2(.707,.707),vec2(0,1),vec2(-.707,.707),
  vec2(-1,0),vec2(-.707,-.707),vec2(0,-1),vec2(.707,-.707));
float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float mark(vec2 uv){return floor(texture(ids,uv).r*255.+.5);}
void main(){
  vec2 at=gl_FragCoord.xy,uv=at/screen;vec3 center=texture(ids,uv).rgb;
  float id=floor(center.r*255.+.5);vec4 fill=texture(paint,uv);
  float outer=0.,inner=0.;
  float wobble=1.+.13*sin(at.x*.051+at.y*.037)+.09*sin(at.x*.089-at.y*.062);
  for(int i=0;i<8;i++){
    vec2 stepUV=directions[i]*thickness*wobble/screen;
    vec3 neighbor=texture(ids,uv+stepUV).rgb;
    float other=floor(neighbor.r*255.+.5);
    if(other!=id){
      if(other==0.||id==0.)outer+=1.;
      else if((id==2.&&other>=13.)||(other==2.&&id>=13.))continue;
      else if(id>=13.&&other>=13.)inner+=.84*smoothstep(.012,.042,abs(center.b-neighbor.b));
      else if(id==1.&&other==2.)inner+=texture(ids,uv).g;
      else if(id==2.&&other==1.)inner+=neighbor.g;
      else if(id==9.&&other==2.)inner+=texture(ids,uv).g*.75;
      else if(id==2.&&other==9.)inner+=neighbor.g*.75;
      else inner+=1.;
    }
  }
  float line=max(smoothstep(.0,3.,outer),smoothstep(.1,3.,inner)*.93);
  if(id==0.&&line==0.)discard;
  vec3 brown=mix(vec3(.116,.099,.091),vec3(.225,.151,.102),.32+.25*sin(at.y*.033+at.x*.014));
  float fleck=noise(floor(at*.8));
  brown+=.085*smoothstep(.93,.999,fleck);
  vec3 c=mix(fill.rgb,brown,line);
  if(id==0.)c=brown;
  outColor=vec4(c+(fleck-.5)*.012,id==0.?line:1.);
}`,
);
const shapes = new Map();
for (const part of bakedParts) {
  const bytes = Uint8Array.from(atob(part.data), (c) => c.charCodeAt(0)),
    view = new DataView(bytes.buffer);
  const data = new Float32Array(part.count * 7);
  for (let i = 0; i < part.count; i++) {
    const q = i * 10,
      j = i * 7;
    for (let k = 0; k < 3; k++) {
      data[j + k] = view.getInt16(q + k * 2, true) * 0.0001;
      data[j + k + 3] = view.getInt8(q + 6 + k) / 127;
    }
    data[j + 6] = bytes[q + 9] / 255;
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (const [i, n, offset] of [
    [0, 3, 0],
    [1, 3, 12],
    [2, 1, 24],
  ]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, offset);
  }
  shapes.set(part.name, { vao, count: part.count, res: part.res });
}
function texture(unit, filter) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const k of [gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  return tex;
}
const frames = [texture(0, gl.NEAREST), texture(1, gl.NEAREST)],
  nameTexture = texture(2, gl.LINEAR);
const stamp = document.createElement("canvas");
stamp.width = 320;
stamp.height = 150;
const lettering = stamp.getContext("2d");
lettering.fillStyle = "#fff1c9";
lettering.beginPath();
lettering.roundRect(14, 14, 292, 122, 32);
lettering.fill();
lettering.textAlign = "center";
lettering.textBaseline = "middle";
lettering.font = 'bold 91px "Microsoft YaHei",sans-serif';
lettering.fillStyle = "#73432a";
lettering.fillText("阿提", 160, 80);
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, stamp);
const fbo = gl.createFramebuffer(),
  depth = gl.createRenderbuffer(),
  screenVao = gl.createVertexArray();
function resize() {
  const density = Math.min(2, window.devicePixelRatio || 1),
    w = Math.max(2, Math.round(innerWidth * density)),
    h = Math.max(2, Math.round(innerHeight * density));
  if (canvas.width === w && canvas.height === h && land.width === w && allocated) return;
  canvas.width = land.width = w;
  canvas.height = land.height = h;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  frames.forEach((tex, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0);
  });
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error("Framebuffer incomplete");
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  allocated = true;
}

// Column-major matrices. The hands rotate around the shoulders, while the
// lower body blends into the independent world-space foot transforms.
const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a, b) {
  const c = new Array(16).fill(0);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) c[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k];
  return c;
}
const T = (x, y, z) => {
  const m = I();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
};
const S = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const Rz = (a) => [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const Rx = (a) => [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1];
const Ry = (a) => [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
const chain = (...ms) => ms.reduce(mul);
const keys = new Set(),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let yaw = 0.035,
  pitch = 0.095,
  zoom = 1,
  px = 0,
  pz = 0,
  heading = 0,
  stride = 0,
  speed = 0,
  gait = newGait(),
  time = 0,
  waveAt = -10,
  allocated = false;
function reset() {
  yaw = 0.035;
  pitch = 0.095;
  zoom = 1;
  px = pz = heading = speed = stride = 0;
  gait = newGait();
  time = 0;
  waveAt = -10;
  keys.clear();
}
function tick(dt) {
  const horizontal = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0);
  const vertical = (keys.has("s") ? 1 : 0) - (keys.has("w") ? 1 : 0);
  if (dt <= 0) return;
  const walking = horizontal !== 0 || vertical !== 0;
  const target = walking ? yaw + Math.atan2(horizontal, vertical) : heading;
  const turn = angleBetween(heading, target);
  const rotation = clamp(turn * (1 - Math.exp(-dt * 10)), -3.75 * dt, 3.75 * dt);
  heading += rotation;
  const targetSpeed = walking ? 0.72 * Math.max(0, Math.cos(turn)) : 0;
  speed += clamp(targetSpeed - speed, -3.8 * dt, 2.8 * dt);
  const oldX = px,
    oldZ = pz;
  px = clamp(px + dt * speed * Math.sin(heading), -5, 5);
  pz = clamp(pz + dt * speed * Math.cos(heading), -5, 5);
  const vx = (px - oldX) / dt,
    vz = (pz - oldZ) / dt;
  const movement = Math.min(1, Math.hypot(vx, vz) / 0.72 + Math.abs(rotation / dt) * 0.11);
  stride += (movement - stride) * (1 - Math.exp(-dt * 12));
  updateGait(gait, dt, px, pz, heading, vx, vz, rotation / dt, angleBetween(heading, target));
  time += dt;
}
function render() {
  resize();
  const w = canvas.width,
    h = canvas.height,
    scale = Math.min(h * 0.362, w * 0.473) * zoom;
  const sy = Math.sin(yaw),
    cy = Math.cos(yaw),
    sp = Math.sin(pitch),
    cp = Math.cos(pitch);
  const cam = { yaw, x: px, z: pz, sy, cy, sp, cp, scale, base: h * 0.52 + scale * 0.96 };
  const cameraRight = [cy, 0, -sy],
    cameraUp = [-sy * sp, cp, -cy * sp],
    back = [sy * cp, sp, cy * cp];
  gl.viewport(0, 0, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.useProgram(surface.p);
  const u = surface.u;
  gl.uniform1i(u.label, 2);
  gl.uniform2f(u.screen, w, h);
  gl.uniform1f(u.floorY, cam.base);
  gl.uniform1f(u.scale, scale);
  gl.uniform3fv(u.right, cameraRight);
  gl.uniform3fv(u.up, cameraUp);
  gl.uniform3fv(u.back, back);
  const blinkTime = (time + 1.21) % 4.73;
  gl.uniform1f(u.blink, clamp(Math.abs(blinkTime - 0.11) / 0.11, 0.06, 1));
  function part(name, m, kind, group) {
    const shape = shapes.get(name);
    gl.bindVertexArray(shape.vao);
    gl.uniformMatrix4fv(u.model, false, m);
    gl.uniform1f(u.kind, kind);
    gl.uniform1f(u.group, group);
    gl.uniform1f(u.spacing, shape.res);
    gl.drawArrays(gl.POINTS, 0, shape.count);
  }
  const breath = Math.sin(time * 1.72),
    still = smooth(gait.idleAge / 0.85);
  // A brief look to one side, separated by a longer quiet pause.
  const glancePhase = gait.idleAge % 11;
  const glance = smooth((glancePhase - 2.4) / 0.9) * (1 - smooth((glancePhase - 4.2) / 1.1));
  const weight = 0.051 * gait.weight + 0.015 * still * (0.5 + 0.5 * Math.sin(time * 0.68));
  const bob = 0.048 * gait.rise - 0.014 * gait.impact + 0.006 * breath * (1 - 0.68 * stride);
  const twist = 0.093 * gait.lead,
    lean = 0.086 * stride;
  const base = Ry(heading);
  const torso = chain(base, T(weight, restHeight + bob, 0), Ry(twist), Rz(-weight * 0.67), Rx(lean));
  const steps = [];
  for (const [i, f] of gait.feet.entries()) {
    const mat = chain(
      T(f.x - px, f.lift + Math.abs(Math.sin(f.pitch)) * 0.07, f.z - pz),
      Ry(f.yaw),
      Rx(f.pitch),
      T(-f.side * footSpacing, restHeight, -0.012),
    );
    gl.uniformMatrix4fv(i === 0 ? u.leftFoot : u.rightFoot, false, mat);
    steps.push([f.x, f.z, f.lift]);
  }
  gl.uniform2f(u.knees, gait.feet[0].lift * 0.74, gait.feet[1].lift * 0.74);
  part("body", torso, 6, 2);
  part("insideFoot", torso, 10, 2);
  part("insideFoot", torso, 11, 2);
  part("strap", torso, 5, 5);
  part(
    "tail",
    chain(torso, T(0.041, -0.177 + gait.rise * 0.014, -0.303), Rz(-0.13 - gait.sway * 0.68), Rx(gait.sway * 0.26)),
    8,
    4,
  );
  const head = chain(
    base,
    T(0.006 + weight * 0.65, restHeight + 0.781 + bob * 0.69, 0.024 + 0.052 * stride),
    Ry(0.021 * Math.sin(time * 0.82) + 0.185 * glance + twist * 0.21),
    Rz(0.017 - weight * 0.36 + 0.038 * glance),
    Rx(-0.009 * breath + 0.023 * stride - 0.051 * glance + 0.014 * gait.impact),
  );
  part("head", head, 1, 1);
  // A two-leaf ribbon sits on the back of one ear, on the curved fur surface.
  const knot = chain(head, T(0.292, 0.267, -0.333), Ry(-0.62), Rx(0.29), Rz(gait.sway * 0.24));
  part("leaf", chain(knot, T(0.046, 0.091, -0.01), Rz(0.88 + gait.sway * 0.17), S(1.29, 0.85, 0.9)), 7, 10);
  part("leaf", chain(knot, T(0.1, -0.017, -0.008), Rz(-0.4 - gait.sway * 0.22), S(1.21, 0.77, 0.9)), 7, 11);
  part("tail", chain(knot, T(0, 0, -0.029), S(0.24, 0.22, 0.26)), 5, 12);
  const bag = chain(torso, T(-0.398, -0.158, 0.232), Rz(0.18 + gait.sway * 0.62), Ry(-0.2), Rx(-gait.sway * 0.45));
  part("bag", bag, 3, 6);
  part("leaf", chain(bag, T(-0.091, 0.129, -0.015), Rz(0.23), S(0.81, 0.82, 0.9)), 4, 7);
  part("star", chain(bag, T(0.022, 0.165, -0.008), Rz(-0.23 - gait.sway * 0.22), S(0.79, 0.79, 0.79)), 2, 8);
  const sinceWave = time - waveAt;
  const greet = smooth(sinceWave / 0.34) * (1 - smooth((sinceWave - 1.1) / 0.46));
  for (const side of [-1, 1]) {
    const salute = side > 0 ? greet : 0;
    const swing = -side * gait.lead * (side < 0 ? 0.41 : 0.61);
    const abduction =
      0.177 +
      0.035 * stride +
      0.017 * Math.sin(time * 1.17) * still +
      salute * (2.32 + 0.18 * Math.sin(sinceWave * 16));
    const arm = chain(
      torso,
      T(side * 0.369, 0.263, side < 0 ? -0.02 : 0.018),
      Rz(side * abduction),
      Rx(-0.11 - swing * (1 - salute) - 0.1 * salute),
      T(0, -0.208, 0),
    );
    gl.uniform1f(u.elbow, 0.38 + 0.65 * Math.max(0, swing) + 0.33 * salute);
    part("paw", chain(arm, S(0.93, 1.15, 0.96)), 9, 9);
  }
  gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(composite.p);
  const c = composite.u;
  gl.uniform1i(c.paint, 0);
  gl.uniform1i(c.ids, 1);
  gl.uniform2f(c.screen, w, h);
  gl.uniform1f(c.thickness, Math.max(1.1, scale * 0.0092));
  gl.bindVertexArray(screenVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  drawStage(cam, time, steps);
}
let pointer = null;
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  canvas.focus();
  canvas.setPointerCapture(e.pointerId);
  pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
};
canvas.onpointermove = (e) => {
  if (pointer?.id !== e.pointerId) return;
  const dx = e.clientX - pointer.x,
    dy = e.clientY - pointer.y;
  if (!pointer.drag && Math.hypot(dx, dy) < 4) return;
  pointer.drag = true;
  yaw -= dx * 0.008;
  pitch = clamp(pitch + dy * 0.005, -0.16, 0.44);
  pointer.x = e.clientX;
  pointer.y = e.clientY;
};
canvas.onpointerup = (e) => {
  if (pointer?.id === e.pointerId && !pointer.drag) waveAt = time;
  pointer = null;
};
canvas.onlostpointercapture = () => {
  pointer = null;
};
canvas.onwheel = (e) => {
  e.preventDefault();
  zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0009), 0.7, 1.18);
};
function input(e, down) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase(),
    move = { arrowup: "w", arrowdown: "s", arrowleft: "a", arrowright: "d" }[k] || k;
  if (["a", "w", "s", "d"].includes(move)) {
    e.preventDefault();
    if (down) keys.add(move);
    else keys.delete(move);
  } else if (down && !e.repeat && (k === " " || k === "r")) {
    e.preventDefault();
    if (k === " ") waveAt = time;
    else reset();
  }
}
addEventListener("keydown", (e) => input(e, true));
addEventListener("keyup", (e) => input(e, false));
addEventListener("blur", () => keys.clear());
document.addEventListener("visibilitychange", () => keys.clear());
if (matchMedia("(pointer: coarse)").matches) help.textContent = "拖动环视　·　轻点挥手";
let previous = performance.now();
if (location.hash === "#capture") document.body.classList.add("clean");
function frame(now) {
  if (!document.hidden) {
    tick(Math.min(0.05, (now - previous) / 1000));
    render();
  }
  previous = now;
  requestAnimationFrame(frame);
}
render();
requestAnimationFrame(frame);
