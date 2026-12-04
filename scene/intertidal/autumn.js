import * as T from 'three'
import { marineV, patch } from './marine.js'
import { n, rng } from './land.js'
const { sin, cos, PI, abs } = Math
const painted = `
uniform float kind,seed;
varying vec3 P,N,A;varying vec2 st;
void main(){
 vec3 nn=normalize(N);vec3 eye=normalize(cameraPosition-P);
 if(dot(eye,nn)<0.)nn=-nn;
 float d=max(.0,dot(nn,sun()));
 float spec=pow(max(.0,dot(nn,normalize(eye+sun()))),23.);
 float f=fb(P.xz*25.);
 vec3 color;
 if(kind==0.){
   float crown=.2*nn.y+.484*f+.415*n(P.xz*118.)+.214*n(P.xz*435.);
   float moss=smoothstep(.492,.712,crown);
   float stone=abs(.5-fb(P.xy*12.+5.*P.z));
   color=(.051+stone*.52)*vec3(.88,.982,1.173)+.112*band(stone-.064,0.,.018);
   color=mix(color,vec3(.394,.576,.084)*(.31+.921*crown)*(.543+n(P.xz*278.)),moss);
   spec*=.88-.77*moss;
 }else if(kind==1.){
   float u=abs(fract(st.x*7.)-.5);
   float midrib=band(u*st.y,.0,.012);
   float smallribs=band(fract(12.*length(A.xz)-u*1.526)-.5,0.,.152);
   float dry=smoothstep(.84,.99,st.y);
   float sunset=.61*fb(A.xz*5.+seed)+.31*dry+.188*smallribs;
   color=mix(vec3(.593,.024,.017),vec3(1.,.398,.015),sunset);
   if(seed>1.)color+=vec3(.116,.291,.023);
   color+=vec3(.362,.258,.079)*midrib+.1*(n(A.xz*148.)-.5);
   spec*=.34;
 }else color=vec3(.536,.197,.04);
 color*= (.44+.597*d+.375*glow(P)+.24*day)*(.55+.45*visible(P));
 color+=spec*.277*warm();
 gl_FragColor=vec4(mix(color,kind==0.?ink(st)*.51:ink(st),line),1.);
}`
function maple() {
  return patch(420, 14, (u, v) => {
    const a = (u - 0.5) * 4.57
    const center = abs(((u * 7) % 1) - 0.5)
    const outer = (0.42 + 0.565 * (1 - 2 * center) ** 1.392) * (0.62 + 0.38 * cos(a))
    const tooth = 0.031 * (((center * 19) % 1) - 0.49)
    const length = v * Math.max(0, outer + tooth + 0.041 * cos(a * 3))
    return [sin(a) * length, 0.102 * length ** 2 - 0.018 * length * cos(u * 14 * PI), cos(a) * length]
  })
}
const plantV = `
attribute float species; varying float typ;
varying vec3 P,N;varying vec2 st;
void main(){
  st=uv;N=normal;P=position;typ=species;
  P.x+=st.y*st.y*(species<.5?.079:.002)*sin(t*1.933+P.z*2.48+P.y*1.683);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const plantF = `
varying float typ; varying vec3 P,N;varying vec2 st;
void main(){
 float d=abs(dot(normalize(N),sun()));
 vec3 color=mix(vec3(.083,.246,.106),typ<.5?vec3(.55,.715,.14):vec3(.527,.632,.034),.185+.6*st.y);
 color*=.582+.34*d+.12*band(st.x-.47,.0,.08)+.379*glow(P)+.188*n(P.xz*287.);
 color*=.58+.42*visible(P);
 gl_FragColor=vec4(mix(color,vec3(.187,.292,.284),line),1.);
}`
function weeds(world, mat, height, rand, roof) {
  const positions = [],
    uv = [],
    idx = [],
    species = []
  function blade(x, y, z, h, w, type) {
    const a = rand() * PI * 2,
      bend = 0.241 + 0.636 * rand(),
      n = type ? 3 : 13
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        tip = Math.max(0.018, 1 - t ** 2)
      const path = t * h * (0.34 + 0.64 * t) ** 2 * bend
      for (let i = -1; i <= 1; i++) {
        const d = w * i * tip
        const p = positions.length / 3
        positions.push(
          x + path * sin(a) - d * cos(a),
          y + h * (1.37 * t - 0.586 * t * t) - 0.22 * d * sin(a + 6 * t) + 0.39 * abs(d),
          z + path * cos(a) + d * sin(a)
        )
        uv.push(0.5 + 0.5 * i, t)
        species.push(type)
        if (j && i >= 0) idx.push(p, p - 1, p - 3, p - 1, p - 4, p - 3)
      }
    }
  }
  for (const [x, z, len] of [
    [-1.4, 0.49, 0.486],
    [-1.04, 0.166, 0.424],
    [-2.349, -0.1, 0.79],
    [-0.377, -1.565, 0.586],
    [0.672, -1.382, 0.734],
    [2.64, -0.475, 0.724],
    [2.481, 1.402, 0.518],
    [1.967, 1.624, 0.67],
    [-0.285, 2.019, 0.383],
    [-1.816, 1.951, 0.469]
  ]) {
    for (let j = 0; j < 60; j++) {
      const a = rand() * PI * 2,
        r = 0.14 * rand(),
        xx = x + r * cos(a),
        zz = z + r * sin(a)
      blade(xx, height(xx, zz) - 0.013, zz, len * (0.327 + 0.881 * rand()), 0.009 + 0.015 * rand(), 0)
    }
  }
  for (let i = 0; i < 1030; i++) {
    const x = rand() * 7 - 3.5,
      z = rand() * 4.76 - 2.38,
      y = height(x, z)
    if (y < 0.151 || n(x * 3, z * 3) < -0.4) continue
    for (let j = 0; j < 25; j++) {
      const xx = x + (rand() - 0.5) * 0.1,
        zz = z + (rand() - 0.5) * 0.081
      blade(xx, height(xx, zz) - 0.016, zz, 0.021 + 0.068 * rand(), 0.004, 1)
    }
  }
  // Short moss filaments follow the actual surface of the overhanging rock.
  for (let j = 0; j < 2800; j++) {
    const [x, y, z] = roof(rand(), 0.09 + rand() * 0.309)
    if (n(x * 9, z * 9) > -0.11) blade(x, y - 0.004, z, 0.01 + 0.028 * rand(), 0.0026, 1)
  }
  const g = new T.BufferGeometry()
  for (const [name, v, d] of [
    ['position', positions, 3],
    ['uv', uv, 2],
    ['species', species, 1]
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(v, d))
  g.setIndex(idx)
  g.computeVertexNormals()
  world.add(new T.Mesh(g, mat(plantV, plantF)))
}
export function foliage(scene, mat, { height }) {
  const rand = rng(22)
  const surface = (k, s = 0) => mat(marineV, painted, { kind: { value: k }, seed: { value: s } })
  const roof = (u, v) => {
    const a = u * 2 * PI,
      b = v * PI,
      r = sin(b) * (1 + 0.076 * sin(3 * a) + 0.037 * sin(7 * a))
    const x = -1.864 + 0.538 * r * cos(a),
      z = 1.133 + 0.421 * r * sin(a)
    const y =
      0.436 + 0.139 * cos(b) + 0.026 * n(x * 8, z * 8) + 0.145 * (x + 1.855) - 0.47 * Math.max(0, -x - 1.958)
    return [x, y, z]
  }
  scene.add(new T.Mesh(patch(86, 45, roof), surface(0)))
  weeds(scene, mat, height, rand, roof)
  const leaf = maple()
  const stem = patch(18, 7, (u, v) => [
    0.019 * sin(PI * 2 * v) + 0.068 * u * u,
    0.02 * cos(PI * 2 * v) - 0.011 * u,
    -0.599 * u
  ])
  const leaves = [
    [-2.001, 0.038, 0.261],
    [-2.52, -0.245, 0.184],
    [-0.777, -0.968, 0.211],
    [1.062, -0.891, 0.234],
    [1.32, -0.655, 0.158],
    [2.891, -0.666, 0.297],
    [2.654, -0.05, 0.117],
    [2.233, 1.481, 0.211],
    [1.124, 1.972, 0.258],
    [0.946, 1.73, 0.174],
    [0.445, 2.277, 0.248],
    [-1.553, 2.197, 0.151],
    [-2.196, 1.696, 0.207],
    [-1.867, 1.102, 0.202, 0.599]
  ]
  const stemMat = surface(2)
  const motions = leaves.map(([x, z, s, fixed], j) => {
    const leafGroup = new T.Group()
    scene.add(leafGroup)
    leafGroup.add(new T.Mesh(leaf, surface(1, j % 3)), new T.Mesh(stem, stemMat))
    leafGroup.scale.setScalar(s)
    const a = rand() * 6.28
    return (t) => {
      const u = t * 0.639 + a
      leafGroup.rotation.set(0.021 * sin(u * 2), a + (fixed ? 0 : 0.372 * sin(u)), 0.023 * cos(u))
      if (fixed) {
        leafGroup.rotateOnWorldAxis(new T.Vector3(0, 0, 1), 0.145)
        leafGroup.position.set(x, fixed + 0.005, z)
        return
      }
      leafGroup.position.set(x + 0.096 * sin(u), 0.845 + 0.004 * sin(t * 1.85 + a), z + 0.071 * cos(u))
    }
  })
  return (t) => motions.forEach((fn) => fn(t))
}
