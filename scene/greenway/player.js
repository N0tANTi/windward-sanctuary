const screenCanvas = document.querySelector("canvas"),
  ui = document.querySelector("footer");
const gl = screenCanvas.getContext("webgl2", { antialias: false, alpha: false });
if (!gl) throw Error("请用支持 WebGL 2 的浏览器打开");
const shared = `#version 300 es
precision highp float;
uniform vec3 focus, rightAxis, upAxis, backAxis;
uniform vec4 lens;
vec4 project(vec3 p){
 vec3 d=p-focus;
 float depth=dot(d,backAxis);
 float w=1.-depth/320.;
 return vec4(dot(d,rightAxis)*lens.x-.029*w,dot(d,upAxis)*lens.y-.04*w,-depth/650.,w);
}
`;
function program(v, f) {
  const pr = gl.createProgram();
  for (const [k, s] of [
    [gl.VERTEX_SHADER, v],
    [gl.FRAGMENT_SHADER, f],
  ]) {
    const shader = gl.createShader(k);
    gl.shaderSource(shader, shared + s);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(pr, shader);
  }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
  return {
    pr,
    uniforms: ["focus", "rightAxis", "upAxis", "backAxis", "lens"].map((n) =>
      gl.getUniformLocation(pr, n),
    ),
  };
}
const grass = program(
  `
layout(location=0) in vec4 position;
out vec4 field;
void main(){field=position;gl_Position=project(position.xyz);}
`,
  `
in vec4 field;
uniform sampler2D atlas;
uniform vec2 shadowFeet[2];
out vec4 result;
const vec4 paints[14]=vec4[](
 vec4(137,172,84,0),vec4(102,159,65,.10),vec4(146,169,90,1.18),
 vec4(135,188,82,-.26),vec4(175,190,101,.95),vec4(151,164,84,2.18),
 vec4(156,182,101,-.38),vec4(146,191,88,.57),vec4(83,143,53,.97),
 vec4(70,98,54,.68),vec4(212,191,112,-.09),vec4(107,178,84,1.08),
 vec4(63,80,54,2.2),vec4(196,184,135,.3)
);
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
// Long, staggered marks in each plot's planting direction. Keep them anchored
// to the earth and suppress brush scales finer than the projection can resolve.
float stroke(vec2 v,float lengthM,float widthM,float salt){
 vec2 q=v/vec2(lengthM,widthM);
 float aa=1.-smoothstep(.38,1.65,fwidth(q.y));
 float y=floor(q.y);
 q.x+=hash(vec2(y,salt))*11.+fract(q.y)*.083;
 float grain=hash(floor(q)+salt)-.5;
 return grain*aa;
}
float capsule(vec2 p,vec2 a,vec2 b,float r){
 vec2 d=b-a;
 return 1.-smoothstep(r-.08,r+.08,length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)));
}
void main(){
 vec2 p=field.xz, uv=p/448.+.5;
 vec3 ink=texture(atlas,uv).rgb;
 int id=clamp(int(texelFetch(atlas,ivec2(clamp(uv,.0001,.9999)*4096.),0).r*15.9375+.5),0,13);
 vec4 base=paints[id];
 float dir=base.a;
 vec2 q=mat2(cos(dir),-sin(dir),sin(dir),cos(dir))*p;
 q.y+=.22*sin(q.x*.10+q.y*.055)+.026*sin(q.x*.89);
 float rough=(id==4||id==5||id==9||id==12)?1.:0.;
 float len=mix(14.,4.,rough);
 float mark=.065*stroke(q,len*2.,1.7,9.)+.101*stroke(q,len,.53,3.)+
   .073*stroke(q,len*.78,.21,24.)+.047*stroke(q,len*.39,.105,2.);
 mark*=id==5||id==12?2.3:(id==6?.76:1.21);
 float tint=field.w+mark+.025*sin(dot(p,vec2(.09,.18)));
 vec3 color=base.rgb*(1.+tint)*vec3(.918,.941,.94);
 if(id==5||id==12)color*=.85;
 if(id==12)color+=vec3(35.,40.,19.)*step(.17,stroke(q,3.,.28,9.));
 color=mix(color,vec3(229,212,161)*(1.+mark*.54),ink.b*.96);
 vec2 rel=p-focus.xz;
 vec2 ray=vec2(-5.3,-1.82);
 float body=0.;
 if(dot(rel,rel)<46.){
   body=max(capsule(rel,.44*ray,.79*ray,.53),capsule(rel,.81*ray,ray,.31));
   for(int i=0;i<2;i++)body=max(body,capsule(rel,shadowFeet[i],ray*.50,.177));
   body*=.8;
 }
 float shadow=max(ink.g,body);
 color=mix(color,color*.40+vec3(0.,9.,19.),shadow*.87);
 float mist=.13*smoothstep(32.,170.,-dot(field.xyz-focus,backAxis));
 result=vec4(mix(color,vec3(180,199,153),mist)/255.,1.);
}`,
);
const dabs = program(
  `
layout(location=0) in vec4 position;
layout(location=1) in vec4 paint;
out vec4 col;
out vec2 info;
void main(){
 gl_Position=project(position.xyz);
 gl_PointSize=max(1.45,position.w*lens.z/gl_Position.w);
 float mist=.22*smoothstep(23.,162.,-dot(position.xyz-focus,backAxis));
 col=vec4(mix(paint.rgb,vec3(150,172,142),mist)/255.,paint.w);
 info=vec2(position.w,fract(position.x*99.+position.y));
}`,
  `
in vec4 col;
in vec2 info;
out vec4 result;
void main(){
 vec2 xy=gl_PointCoord*2.-1.;
 float rad=dot(xy,xy);
 float jagged=.0;
 if(col.w>0.)jagged=.12*sin(18.*xy.y+info.y*9.)+.084*cos(13.*xy.x)+.053*sin(34.*dot(xy,vec2(.4,-1.)));
 if(rad> .91+jagged)discard;
 float bump=sqrt(max(.0,1.-rad));
 float l=dot(xy,vec2(rightAxis.x,-.7))+.25*bump+.9*jagged;
 float shade=col.w*(l>.62?.06:l<-.32?-.052:.0);
 gl_FragDepth=gl_FragCoord.z-info.x*bump*.00062;
 result=vec4(col.rgb*(1.+shade),1.);
}`,
);
function buffer(data, stride, dynamic = false) {
  const vao = gl.createVertexArray(),
    vbo = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
  for (let i = 0; i < stride / 4; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride * 4, i * 16);
  }
  return { vao, vbo, count: data.length / stride };
}
function terrain() {
  const points = [],
    idx = [],
    n = 369;
  for (let k = 0; k < n * n; k++) {
    const x = ((k % n) - 184) * 1.6,
      z = (Math.floor(k / n) - 184) * 1.6;
    points.push(x, height(x, z), z, clamp((height(x - 1, z) - height(x + 1, z)) * 0.115, -0.117, 0.065));
    if (k % n && k >= n) idx.push(k, k - 1, k - n, k - 1, k - n - 1, k - n);
  }
  const obj = buffer(new Float32Array(points), 4);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
  obj.count = idx.length;
  return obj;
}
const ground = terrain();
function plant() {
  const { map, dots } = buildLand();
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return buffer(dots, 8);
}
const trees = plant(),
  traveler = buffer(new Float32Array(), 8, true);
gl.enable(gl.DEPTH_TEST);
gl.clearColor(0.62, 0.76, 0.47, 1);
const stature = 2.29,
  count = Object.values(parts).reduce((a, v) => a + v.length / 4, 0);
const feet = new Float32Array(4),
  feetUniform = gl.getUniformLocation(grass.pr, "shadowFeet[0]");
const motion = new Float32Array(8 * (2 * count + 512));
function walker(x, z, angle, meters, t, amount) {
  const A = cos(angle),
    B = sin(angle),
    y = height(x, z),
    scale = stature;
  const cycle = meters / (scale * 0.88),
    phase = cycle * 2 * PI;
  function floor(u, w) {
    return (height(x + scale * (A * u + B * w), z + scale * (A * w - B * u)) - y) / scale;
  }
  let n = 0;
  function dot(u, v, w, r, color) {
    motion[n++] = x + scale * (A * u + B * w);
    motion[n++] = y + scale * v;
    motion[n++] = z + scale * (A * w - B * u);
    motion[n++] = r * scale;
    motion[n++] = color & 255;
    motion[n++] = (color >> 8) & 255;
    motion[n++] = (color >> 16) & 255;
    motion[n++] = 0;
  }
  function bone(id, x, y, z, angle = 0) {
    const data = parts[id],
      ca = cos(angle),
      sa = sin(angle);
    for (let i = 0; i < data.length; i += 4) {
      const h = data[i + 1] * 0.001,
        w = data[i + 2] * 0.001;
      dot(x + data[i] * 0.001, y + h * ca + w * sa, z + w * ca - h * sa, 0.024, data[i + 3]);
    }
  }
  // During stance the ankle travels opposite the root at exactly root speed.
  const legs = [-1, 1].map((side) => {
    const u = side * 0.1,
      p = (((cycle + (side > 0 ? 0.5 : 0)) % 1) + 1) % 1;
    const s = clamp((p - 0.57) / 0.43);
    const w = 0.88 * (p - 0.285 - smooth(0, 1, s)) * amount;
    return { side, u, w, h: floor(u, w) + 0.084 + 0.127 * sin(s * PI) ** 2 * amount };
  });
  const hip = min(
    0.899 - 0.021 * cos(2 * phase) * amount,
    ...legs.map((l) => l.h + sqrt(0.852 ** 2 - l.w ** 2)),
  );
  bone("coat", 0, hip, 0);
  for (const { u, w, h, side } of legs) {
    feet[side + 1] = scale * (A * u + B * w);
    feet[side + 2] = scale * (A * w - B * u);
    const a = Math.atan2(w, hip - h),
      flex = Math.acos(clamp(hypot(w, hip - h) / 0.86));
    bone("thigh", u, hip, 0, a - flex);
    bone("calf", u, hip - 0.43 * cos(a - flex), 0.43 * sin(a - flex), a + flex);
    bone("boot", u, h, w, Math.atan((floor(u, w + 0.08) - floor(u, w - 0.08)) / 0.16));
    const swing = 0.12 - w * 1.18,
      sy = hip + 0.43,
      sx = side * 0.225;
    bone("sleeve", sx, sy, 0, swing);
    const by = sy - 0.31 * cos(swing),
      bz = 0.31 * sin(swing),
      bend = swing - (side > 0 ? 0.77 : 0.34);
    bone("cuff", sx, by, bz, bend);
    if (side > 0) {
      const hand = by - 0.29 * cos(bend),
        hz = bz + 0.29 * sin(bend);
      const tip = hz + sin(phase + 0.6) * 0.16;
      for (let i = -7; i <= 62; i++) {
        const k = i / 62;
        dot(sx + 0.07 * k, mix(hand, floor(0.3, tip) + 0.025, k), mix(hz, tip, k), 0.016, 0x314866);
      }
    }
  }
  // A tapering ribbon, with waves travelling away from the knot.
  for (let i = 0; i < 36; i++) {
    const s = i / 35;
    for (let j = -2; j <= 2; j++) {
      const wave = sin(t * 4.6 - 6 * s);
      dot(
        0.078 - 0.39 * s * s + j * 0.024,
        hip + 0.57 - 0.57 * s + 0.073 * s * wave,
        0.133 + 0.19 * s + 0.045 * sin(4 * s) + s * 0.07 * cos(4.6 * t - 6 * s),
        0.024,
        j === 2 ? 0x4749ee : wave > 0.15 ? 0x3225cc : 0x3219ac,
      );
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, traveler.vbo);
  gl.bufferData(gl.ARRAY_BUFFER, motion.subarray(0, n), gl.DYNAMIC_DRAW);
  traveler.count = n / 8;
}
const duration = 25.8,
  keys = new Set();
let time = 0,
  clock = 0,
  travel = 0,
  x = 0,
  z = 0,
  face = 0,
  heading,
  tilt,
  zoom;
let playing = true,
  free = false,
  orbit = false,
  stride = 0,
  last = 0,
  timer;
const pause = document.getElementById("pause"),
  walk = document.getElementById("walk");
function draw(dt) {
  if (playing) {
    clock += dt;
    if (!free) time = min(duration, time + dt);
  }
  if (!orbit) {
    heading = 0.982 * (1 - smooth(-0.22, 6.35, time)) + 0.016 * sin((time - 12) * 0.24);
    tilt = pitch0 + 0.135 * (1 - smooth(0, 5.78, time)) - 0.025 * smooth(19, 25.8, time);
    zoom = 1 + 0.07 * smooth(11, 19, time) + 0.31 * smooth(21, 25.65, time);
  }
  if (!free) {
    travel = (time - 12) * 0.91;
    [x, z] = route(travel);
    const [x0, z0] = route(travel - 2),
      [x1, z1] = route(travel + 2);
    face = Math.atan2(x0 - x1, z0 - z1);
    stride = 1;
    if (time >= duration && playing) {
      playing = false;
      controls();
    }
  } else if (playing) {
    const key = (a, b) => Number(keys.has(a) || keys.has(b));
    const f = key("w", "arrowup") - key("s", "arrowdown"),
      l = key("a", "arrowleft") - key("d", "arrowright");
    stride = mix(stride, f || l ? 1 : 0, 1 - exp(-12 * dt));
    if (f || l) {
      const delta = heading + Math.atan2(l, f) - face;
      face += Math.atan2(sin(delta), cos(delta)) * (1 - exp(-14 * dt));
    }
    const step = stride * dt * 2.35;
    let nx = clamp(x - sin(face) * step, -48, 49),
      nz = clamp(z - cos(face) * step, -56, 45);
    travel += hypot(nx - x, nz - z);
    x = nx;
    z = nz;
  }
  walker(x, z, face, travel, clock, stride);
  const W = screenCanvas.width,
    H = screenCanvas.height;
  gl.viewport(0, 0, W, H);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const S = sin(heading),
    C = cos(heading),
    p = sin(tilt),
    q = cos(tilt);
  function use({ pr, uniforms: u }) {
    gl.useProgram(pr);
    gl.uniform3f(u[0], x, height(x, z), z);
    gl.uniform3f(u[1], C, 0, -S);
    gl.uniform3f(u[2], -p * S, q, -p * C);
    gl.uniform3f(u[3], q * S, p, q * C);
    gl.uniform4f(u[4], (((2 * zoom) / span) * H) / W, (2 * zoom) / span, (2 * zoom * H) / span, 0);
  }
  use(grass);
  gl.uniform2fv(feetUniform, feet);
  gl.bindVertexArray(ground.vao);
  gl.drawElements(gl.TRIANGLES, ground.count, gl.UNSIGNED_INT, 0);
  use(dabs);
  for (const b of [trees, traveler]) {
    gl.bindVertexArray(b.vao);
    gl.drawArrays(gl.POINTS, 0, b.count);
  }
}
function controls() {
  pause.textContent = playing ? "暂停" : "播放";
  walk.textContent = free ? "回到跟拍" : "自由行走";
  ui.classList.remove("hide");
  clearTimeout(timer);
  if (playing) timer = setTimeout(() => ui.classList.add("hide"), 3600);
}
function restart() {
  time = clock = 0;
  free = orbit = false;
  playing = true;
  keys.clear();
  controls();
}
function explore() {
  playing = orbit = free = true;
  controls();
}
walk.onclick = () => (free ? restart() : explore());
document.getElementById("again").onclick = restart;
pause.onclick = () => {
  if (!free && time >= duration) return restart();
  playing = !playing;
  controls();
};
onkeydown = (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === " " && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    if (!e.repeat) pause.click();
  }
  if (k === "r" && !e.repeat) restart();
  if (["w", "s", "a", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
    e.preventDefault();
    if (!free || !playing) explore();
    keys.add(k);
  }
};
onkeyup = (e) => keys.delete(e.key.toLowerCase());
onblur = () => keys.clear();
screenCanvas.onpointerdown = (e) => screenCanvas.setPointerCapture(e.pointerId);
screenCanvas.onpointermove = (e) => {
  controls();
  if (screenCanvas.hasPointerCapture(e.pointerId)) {
    orbit = true;
    heading -= e.movementX * 0.005;
    tilt = clamp(tilt + e.movementY * 0.003, 0.4, 1.12);
  }
};
screenCanvas.onwheel = (e) => {
  e.preventDefault();
  orbit = true;
  zoom = clamp(zoom * exp(-e.deltaY * 0.001), 0.95, 3.1);
  controls();
};
function size() {
  const r = min(devicePixelRatio, 2160 / innerWidth, 1400 / innerHeight);
  screenCanvas.width = Math.round(innerWidth * r);
  screenCanvas.height = Math.round(innerHeight * r);
}
size();
draw(0);
document.querySelector("output").textContent = "";
if (location.hash === "#capture") {
  ui.style.display = "none";
  window.seek = (t) => {
    clock = time = t;
    draw(0);
  };
} else {
  onresize = size;
  ui.hidden = false;
  controls();
  requestAnimationFrame(function frame(t) {
    draw(last ? min(0.08, (t - last) / 1000) : 0);
    last = t;
    requestAnimationFrame(frame);
  });
}
