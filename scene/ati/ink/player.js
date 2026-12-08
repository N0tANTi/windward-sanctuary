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
uniform mat4 model;uniform vec3 right,up,back;uniform vec2 screen;uniform float floorY,scale,spacing,kind,stepPhase;
out vec3 local,nWorld,localRight,localUp;out float radius,lightRank;
void main(){
  vec3 posed=place;
  if(kind==6.){
    float lower=1.-smoothstep(-.60,-.12,place.y);
    float foot=(smoothstep(-.078,.078,place.x)*2.-1.)*stepPhase;
    posed.z+=foot*.168*lower;
    posed.y+=max(foot,0.)*.094*lower;
    posed.x+=.014*foot*lower;
  }
  vec3 wp=(model*vec4(posed,1.)).xyz;mat3 basis=mat3(model);
  nWorld=normalize(transpose(inverse(basis))*normal);
  float sz=max(2.,spacing*2.30*scale);
  radius=sz*.5/scale;localRight=inverse(basis)*right;localUp=inverse(basis)*up;
  vec2 xy=vec2(2.*dot(wp,right)*scale/screen.x,1.-2.*floorY/screen.y+2.*dot(wp,up)*scale/screen.y);
  gl_Position=vec4(xy,-dot(wp,back)*.125,1.);
  gl_PointSize=sz;local=place;lightRank=pigment;
}`,
  `
in vec3 local,nWorld,localRight,localUp;in float radius,lightRank;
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
  c+=(lightRank-.9)*.010;
  float neckline=1.;
  if(kind==1.)neckline=1.-smoothstep(-.045,.035,q.x)*(1.-smoothstep(.29,.38,q.x))
                      *(1.-smoothstep(-.34,-.25,q.y))*smoothstep(.03,.12,q.z);
  color=vec4(c,1);tag=vec4(group/255.,neckline,0.,1.);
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
  vec2 at=gl_FragCoord.xy,uv=at/screen;float id=mark(uv);vec4 fill=texture(paint,uv);
  float outer=0.,inner=0.;
  float wobble=1.+.13*sin(at.x*.051+at.y*.037)+.09*sin(at.x*.089-at.y*.062);
  for(int i=0;i<8;i++){
    vec2 stepUV=directions[i]*thickness*wobble/screen;
    vec2 neighbor=texture(ids,uv+stepUV).rg;
    float other=floor(neighbor.r*255.+.5);
    if(other!=id){
      if(other==0.||id==0.)outer+=1.;
      else if(id==1.&&other==2.)inner+=texture(ids,uv).g;
      else if(id==2.&&other==1.)inner+=neighbor.g;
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

// Column-major matrices. Limbs rotate about the shoulder or hip before being
// attached to the body. The star inherits the paw transform at every pose.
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
  phase = 0,
  time = 0,
  waveAt = -10,
  allocated = false;
function reset() {
  yaw = 0.035;
  pitch = 0.095;
  zoom = 1;
  px = pz = heading = phase = stride = 0;
  time = 0;
  waveAt = -10;
  keys.clear();
}
function tick(dt) {
  const horizontal = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0);
  const vertical = (keys.has("s") ? 1 : 0) - (keys.has("w") ? 1 : 0);
  const walk = Math.hypot(horizontal, vertical);
  stride += (Math.min(1, walk) - stride) * (1 - Math.exp(-dt * 12));
  if (walk) {
    const a = yaw + Math.atan2(horizontal, vertical),
      distance = 0.64 * dt;
    px = clamp(px + distance * Math.sin(a), -5, 5);
    pz = clamp(pz + distance * Math.cos(a), -5, 5);
    heading += Math.atan2(Math.sin(a - heading), Math.cos(a - heading)) * (1 - Math.exp(-dt * 13));
  }
  phase += dt * 7.25 * stride;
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
  const walk = Math.sin(phase),
    breath = Math.sin(time * 2.1),
    bob = 0.006 * breath + 0.028 * stride * (1 - Math.cos(phase * 2)) * 0.5;
  const base = Ry(heading),
    torso = chain(base, T(0.014 * walk * stride, 0.671 + bob, 0), Rz(0.021 * walk * stride + 0.008 * breath));
  gl.uniform1f(u.stepPhase, walk * stride);
  part("body", torso, 6, 2);
  part("strap", torso, 5, 5);
  part("tail", chain(torso, T(0.035, -0.14, -0.303)), 0, 4);
  const head = chain(
    torso,
    T(0.006, 0.781, 0.024),
    Rz(0.018 + 0.021 * Math.sin(time * 1.45) + 0.019 * walk * stride),
    Ry(0.039 * Math.sin(time * 1.17)),
    Rx(-0.018 * breath),
  );
  part("head", head, 1, 1);
  const bag = chain(torso, T(-0.398, -0.158, 0.232), Rz(0.18 + 0.037 * stride * walk), Ry(-0.2));
  part("bag", bag, 3, 6);
  part("leaf", chain(bag, T(-0.034, 0.135, -0.012), Rz(0.14)), 4, 7);
  const steps = [];
  for (const side of [-1, 1]) {
    const swing = walk * side;
    const foot = chain(base, T(side * 0.29, 0, swing * 0.168 * stride + 0.012));
    steps.push([px + foot[12], pz + foot[14]]);
    const wv = time - waveAt,
      wave = wv >= 0 && wv < 1.55 ? Math.sin((Math.PI * wv) / 1.55) * Math.sin(wv * 17) * 0.2 : 0;
    const arm = chain(
      torso,
      T(side * 0.353, side > 0 ? 0.148 : 0.105, 0),
      Rz(-side * ((side > 0 ? 0.69 : 0.59) + 0.035 * breath + (side > 0 ? wave : 0) + 0.042 * swing * stride)),
      Rx(0.16 - 0.49 * swing * stride),
      T(0, 0.261, 0),
    );
    part("paw", chain(arm, S(1, 1.46, 1)), 0, 2);
    if (side < 0) part("star", chain(arm, T(-0.012, 0.324, 0.067), Rz(-0.665 - 0.06 * breath)), 2, 8);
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
