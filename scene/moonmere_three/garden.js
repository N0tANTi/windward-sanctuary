// Botany for the night garden. All pigments and cutouts are painted at startup.
const TAU = Math.PI * 2;

function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function canvasTexture(THREE, size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function surface(THREE, positions, indices, uvs, colors) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (uvs) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (colors) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function stamp(THREE, group, name, geometry, material, places, receive = true) {
  if (!places.length) return;
  const mesh = new THREE.InstancedMesh(geometry, material, places.length);
  const pivot = new THREE.Object3D();
  const tint = new THREE.Color();
  mesh.name = name;
  for (let i = 0; i < places.length; i++) {
    const p = places[i];
    pivot.position.set(...p.position);
    pivot.rotation.set(...p.rotation);
    pivot.scale.set(...p.scale);
    pivot.updateMatrix();
    mesh.setMatrixAt(i, pivot.matrix);
    mesh.setColorAt(i, tint.set(p.color));
  }
  mesh.computeBoundingSphere();
  mesh.receiveShadow = receive;
  group.add(mesh);
  return mesh;
}

// The highlighted and shaded halves of each painted blade share a fine stem.
function blade(ctx, x, y, angle, length, width, color, midrib) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(width * 1.05, -length * .24, width * .77, -length * .60, 0, -length);
  ctx.bezierCurveTo(-width * .69, -length * .75, -width * 1.13, -length * .28, 0, 0);
  ctx.fillStyle = color;
  ctx.fill();
  if (midrib) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-width * .06, -length * .36, 0, -length * .89);
    ctx.strokeStyle = midrib;
    ctx.lineWidth = .65;
    ctx.stroke();
  }
  ctx.restore();
}

function boughAtlas(THREE) {
  const rng = seeded(829317);
  const atlas = canvasTexture(THREE, 1024, (ctx) => {
    for (let cell = 0; cell < 4; cell++) {
      ctx.save();
      ctx.translate(512 * (cell % 2), 512 * Math.floor(cell / 2));
      ctx.beginPath();
      ctx.rect(2, 2, 508, 508);
      ctx.clip();
      const clusters = [];
      // Lobed groups leave windows between boughs and along the silhouette.
      const centers = [[252, 230, 95, 83], [176, 252, 89, 78], [310, 222, 102, 78],
        [229, 158, 80, 64], [149, 168, 69, 52], [349, 166, 65, 52], [277, 98, 58, 43],
        [106, 253, 51, 54], [391, 249, 54, 65], [198, 325, 63, 48], [328, 301, 62, 47]];
      for (const [x, y, rx, ry] of centers) {
        clusters.push([x + (rng() - .5) * 39, y + (rng() - .5) * 34,
          rx * (.84 + rng() * .26), ry * (.87 + rng() * .27)]);
      }
      for (const [x, y, rx, ry] of clusters) {
        // Opaque twigs and tucked-away inner leaves anchor the lacy edge of the canopy.
        ctx.fillStyle = cell % 2 ? '#1c251b' : '#283024';
        for (let j=0;j<30;j++) {
          const a=rng()*TAU,d=Math.sqrt(rng())*.69;
          ctx.beginPath();
          ctx.ellipse(x+Math.cos(a)*rx*d,y+Math.sin(a)*ry*d+ry*.11,
            rx*(.12+.16*rng()),ry*(.14+.13*rng()),rng()*TAU,0,TAU);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.moveTo(252, 471);
        ctx.quadraticCurveTo(238 + (x - 250) * .35, 352, x, y + ry * .22);
        ctx.lineWidth = 2.4 + rng() * 1.8;
        ctx.strokeStyle = '#303521';
        ctx.stroke();
        for (let stem = 0; stem < 12; stem++) {
          const a = rng() * TAU;
          const endX = x + Math.cos(a) * rx;
          const endY = y + Math.sin(a) * ry;
          ctx.beginPath();
          ctx.moveTo(x, y + 18);
          ctx.quadraticCurveTo(x + (endX - x) * .61, y + (endY - y) * .28, endX, endY);
          ctx.lineWidth = .65;
          ctx.strokeStyle = '#3e4326';
          ctx.stroke();
        }
      }
      // A dark interior, a layer of midtones and irregular silver/olive tips.
      for (let pass = 0; pass < 3; pass++) {
        for (const [cx, cy, rx, ry] of clusters) {
          const count = pass === 0 ? 260 : pass === 1 ? 162 : 90;
          for (let i = 0; i < count; i++) {
            const a = rng() * TAU;
            const dist = Math.sqrt(rng()) * (pass === 0 ? .92 : 1);
            const x = cx + rx * dist * Math.cos(a);
            const y = cy + ry * dist * Math.sin(a) - pass * 1.4;
            const angle = a + Math.PI * .5 + (rng() - .5) * 1.7;
            const length = (pass === 0 ? 8 : 4.5) + rng() * 8.8;
            const flank = (x-cx)/rx*.65 + (cy-y)/ry*.62;
            const light = 12 + pass * (cell % 2 ? 12 : 17) + 12*rng() + flank*(9+pass*2.8);
            const color = `hsl(${81 + rng() * 20} ${21 + rng() * 13}% ${light}%)`;
            blade(ctx, x, y, angle, length, length * (.21 + rng() * .13), color,
              pass === 2 && i % 3 === 0 ? '#94a575' : null);
          }
        }
      }
      ctx.restore();
    }
  });
  return atlas;
}

function boughCard(THREE, variant) {
  const x = (variant % 2) * .5;
  const y = (1 - Math.floor(variant / 2)) * .5;
  return surface(THREE, [-.56, -.41, -.04, .56, -.41, -.04,
    -.56, .09, .12, .56, .09, .12, -.56, .59, -.02, .56, .59, -.02],
  [0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4],
  [x, y, x + .5, y, x, y + .25, x + .5, y + .25, x, y + .5, x + .5, y + .5]);
}

function bark(THREE, group) {
  const vertices = [], indices = [], colors = [];
  const pale = new THREE.Color('#5c5a40');
  const dark = new THREE.Color('#303124');
  const a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3();
  const side = new THREE.Vector3(), other = new THREE.Vector3(), tmp = new THREE.Vector3();
  const basis = new THREE.Vector3(0, 0, 1);
  function branch(start, end, baseR, tipR) {
    a.set(...start); b.set(...end);
    dir.subVectors(b, a).normalize();
    side.crossVectors(dir, basis).normalize();
    other.crossVectors(dir, side).normalize();
    const first = vertices.length / 3;
    const sides = 6;
    for (let row = 0; row < 2; row++) {
      const r = row ? tipR : baseR;
      for (let i = 0; i < sides; i++) {
        const theta = i * TAU / sides;
        tmp.copy(row ? b : a).addScaledVector(side, Math.cos(theta) * r)
          .addScaledVector(other, Math.sin(theta) * r);
        vertices.push(tmp.x, tmp.y, tmp.z);
        const c = i % 3 ? dark : pale;
        colors.push(c.r, c.g, c.b);
        if (!row) {
          const j = first + i, next = first + (i + 1) % sides;
          indices.push(j, next, next + sides, j, next + sides, j + sides);
        }
      }
    }
  }
  return {
    branch,
    finish() {
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
      const mesh = new THREE.Mesh(surface(THREE, vertices, indices, null, colors), mat);
      mesh.name = 'Alder, hornbeam and box trunks';
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    },
  };
}

function woods(THREE, group, sampleBank, rng) {
  const barkBatch = bark(THREE, group);
  const crowns = [[], [], [], []];
  const tones = ['#788d65', '#849166', '#96a578', '#aebb8c', '#6c815e', '#889c73', '#a7b688'];
  const darkTones = ['#48553c', '#4d6047', '#526846', '#627251'];
  function cluster(x, y, z, radius, height, yaw, tint) {
    // Three fixed directions retain depth in the flight and in the reflection.
    for (let j = 0; j < 3; j++) {
      crowns[Math.floor(rng() * 4)].push({
        position: [x + (rng() - .5) * radius * .18, y + (rng() - .5) * height * .14, z],
        rotation: [(rng() - .5) * .35, yaw + j * Math.PI / 3, (rng() - .5) * .45],
        scale: [radius * (2.2 + rng() * .3), height * (1.7 + rng() * .25), radius],
        color: tint,
      });
    }
  }
  function tree(x, z, size, spreading = true, tallest = false) {
    const ground = sampleBank(x, z);
    if (!Number.isFinite(ground) || ground < .14) return;
    const y = ground - .22;
    const h = size * (tallest ? 1.18 : 1);
    const width = size * (spreading ? .34 : .21);
    const lean = (rng() - .5) * h * .11;
    const limbY = y + h * (.25 + rng() * .13);
    const fork = [x + lean * .42, limbY, z + lean * .65];
    barkBatch.branch([x, y, z], fork, h * .031, h * .020);
    const n = spreading ? 7 : 5;
    const tint = tones[Math.floor(rng() * tones.length)];
    for (let i = 0; i < n; i++) {
      const theta = i * 2.39996 + rng() * .67;
      const reach = width * (.43 + rng() * .58);
      const py = y + h * (.57 + rng() * .25);
      const px = x + lean + Math.cos(theta) * reach;
      const pz = z + Math.sin(theta) * reach;
      const joint = [x + (px - x) * .53, (py + limbY) * .49, z + (pz - z) * .42];
      barkBatch.branch(fork, joint, h * .017, h * .010);
      barkBatch.branch(joint, [px, py, pz], h * .010, h * .004);
      cluster(px, py, pz, width * (.66 + .36 * rng()), h * (.20 + rng() * .13), theta,
        i % 5 === 0 ? darkTones[Math.floor(rng() * darkTones.length)] : tint);
    }
    cluster(x + lean, y + h * .88, z, width * .9, h * .28, rng() * TAU, tint);
    for(let i=0;i<(spreading?4:2);i++) {
      const a=rng()*TAU,d=width*(.45+.55*rng());
      cluster(x+Math.cos(a)*d,y+h*(.25+.13*rng()),z+Math.sin(a)*d,
        width*(.42+.4*rng()),h*(.13+.12*rng()),a,darkTones[i%4]);
    }
  }
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 20; i++) {
        const z = 23.5 - (i + rng() * .78) * 3.24;
        let edge = 8;
        while (edge < 20 && sampleBank(sign * edge, z) < 1.15) edge += .5;
        const x = sign * (edge + .8 + rng() * 2.9 + row * 4.2);
        tree(x, z, (row ? 7.3 : 4.2) + rng() * 4.5, rng() < .80, row > 0 && rng() < .32);
      }
    }
    for (let i = 0; i < 40; i++) {
      const z = 22 - rng() * 60;
      let edge = 7.5;
      while (edge < 20 && sampleBank(sign * edge, z) < .8) edge += .35;
      const x = sign * (edge + rng() * 2.1);
      const ground = sampleBank(x, z);
      if (ground < .18) continue;
      for (let j = 0; j < 3; j++) {
        cluster(x + (rng() - .5) * 1.1, ground + .50 + .6 * rng(), z + (rng() - .5) * 1.4,
          .75 + rng() * 1.26, .72 + rng() * 1.12, TAU * rng(), tones[1 + Math.floor(rng() * 6)]);
      }
    }
  }
  for (const [x, z, h] of [[-11,-37.7,4.7],[-8,-38.9,4.1],[-5.3,-39.8,3.1],
    [-3.8,-38.0,3.1],[-1.4,-39.5,2.4],[8.7,-38.1,3.3],[11,-39.8,4.0],[13,-38.7,4.7]]) {
    tree(x, z, h, true);
  }
  for(let i=0;i<38;i++) {
    const x=i<24?-8.5+rng()*9.1:5.05+rng()*4.3;
    const z=-27.0-rng()*12.8;
    const r=.80+rng()*1.35;
    cluster(x,sampleBank(x,z)+r*.54,z,r,r*(.80+.52*rng()),rng()*TAU,
      i%3 ? tones[i%tones.length] : darkTones[i%4]);
  }
  // Terminal boughs of the near bank oaks cross the top corners at the opening tilt.
  for (const [side,z,reach,crownY] of [[1,15.8,5.0,14.3],[-1,12.3,6.0,14.9],[1,9.0,6.8,15.7]]) {
    let edge=8;
    while (edge<19 && sampleBank(side*edge,z)<2.3) edge+=.4;
    const x=side*(edge+1.9);
    const bottom=sampleBank(x,z)-.2;
    const elbow=[x-side*.74,bottom+3.6,z+.15];
    const joint=[side*(reach+2.5),crownY-1.7,z+.83];
    barkBatch.branch([x,bottom,z],elbow,.28,.18);
    barkBatch.branch(elbow,joint,.18,.115);
    for(let i=0;i<5;i++) {
      const end=[side*(reach+i*.59),crownY+(i%3)*.46,z+.33+i*.56];
      barkBatch.branch(joint,end,.070,.023);
      cluster(end[0],end[1],end[2],1.14+.26*(i%3),1.07+.19*(i%2),i*.83,
        i%2 ? '#5d704b' : '#647850');
    }
  }
  const material = new THREE.MeshLambertMaterial({
    map: boughAtlas(THREE), alphaTest: .31, side: THREE.DoubleSide,
    color: 0xffffff, emissive: 0x0b0e08,
  });
  // The atlas and the per-tree tint both carry deep pigment. Bring the
  // sunlit outer leaves up to the silver-olive value of the reference.
  material.color.setRGB(4.15,3.65,3.90);
  material.alphaToCoverage = true;
  for (let i = 0; i < 4; i++) {
    const canopy=stamp(THREE, group, 'Lobed woodland boughs ' + i, boughCard(THREE, i), material, crowns[i]);
    canopy.castShadow=true;
  }
  barkBatch.finish();
  drapedBanks(THREE,group,sampleBank,rng);
}

function drapedBanks(THREE,group,sampleBank,rng) {
  const atlas=canvasTexture(THREE,512,(ctx,n)=>{
    const paintRng=seeded(6195);
    for(let j=0;j<47;j++) {
      const x0=22+paintRng()*(n-44);
      const fall=n*(.20+.70*paintRng());
      const phase=paintRng()*TAU, sway=(12+22*paintRng());
      const xAt=t=>x0+sway*Math.sin(phase+t*6.5)*t+sway*.26*Math.cos(phase+t*13);
      ctx.beginPath();ctx.moveTo(xAt(0),0);
      for(let k=1;k<=25;k++) ctx.lineTo(xAt(k/25),fall*k/25);
      ctx.lineWidth=1.25;ctx.strokeStyle='#4d4c32';ctx.stroke();
      const count=18+Math.floor(18*paintRng());
      for(let k=0;k<count;k++) {
        const t=k/count,y=t*fall,side=k%2?1:-1;
        const len=7+paintRng()*13;
        const shade=22+paintRng()*26;
        blade(ctx,xAt(t),y,Math.PI+side*(.66+.57*paintRng()),len,len*(.34+.08*paintRng()),
          `hsl(${78+paintRng()*10} 30% ${shade}%)`,null);
      }
    }
  });
  const material=new THREE.MeshLambertMaterial({map:atlas,alphaTest:.34,side:THREE.DoubleSide});
  material.alphaToCoverage=true;
  const strands=[];
  for(const sign of [-1,1]) {
    for(let i=0;i<105;i++) {
      const z=i<65 ? -13+rng()*23 : -28+rng()*48;
      let x=7;
      while(x<20 && sampleBank(sign*x,z)<2.2) x+=.16;
      if(x>=20) continue;
      // The cap comes up behind the foremost stones; drape the ivy toward their inner faces.
      const h=sampleBank(sign*(x+1.23),z), top=h-(.09+.43*rng());
      const height=1.10+rng()*3.2, width=1.5+rng()*2.5;
      strands.push({position:[sign*(x-.78-rng()*.35),top-height*.48,z],
        rotation:[-.04+rng()*.08,sign*Math.PI/2+(rng()-.5)*.39,(rng()-.5)*.11],
        scale:[width,height,1],color:['#576648','#70825a','#69794b','#829563'][i%4]});
    }
  }
  const fringe=stamp(THREE,group,'Trailing cliff ivy',new THREE.PlaneGeometry(1,1),material,strands);
  if(fringe) fringe.castShadow=true;
}

function leafPigments(THREE) {
  const rng = seeded(5331);
  return canvasTexture(THREE, 384, (ctx, n) => {
    const wash = ctx.createRadialGradient(n * .49, n * .48, 2, n * .40, n * .49, n * .70);
    wash.addColorStop(0, '#eff0cc'); wash.addColorStop(.59, '#dfe4bd'); wash.addColorStop(1, '#c7d2ae');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, n, n);
    const cx = n * .5, cy = n * .50;
    for (let j = 0; j < 13; j++) {
      const a = TAU * j / 13 + .10, dx = Math.cos(a), dy = Math.sin(a);
      const bend = (rng() - .5) * .32;
      function point(t) {
        const b = bend * t * t;
        return [cx + n * .59 * (t * dx - dy * b), cy + n * .59 * (t * dy + dx * b)];
      }
      ctx.beginPath(); ctx.moveTo(cx, cy);
      const p = point(.50), end = point(1);
      ctx.quadraticCurveTo(...p, ...end);
      ctx.strokeStyle = 'rgba(65,84,43,.49)'; ctx.lineWidth = 1.45; ctx.stroke();
      for (let k = 1; k <= 5; k++) {
        const t = .14 * k;
        const start = point(t);
        for (const sign of [-1, 1]) {
          const reach = n * (.028 + .035 * t);
          ctx.beginPath(); ctx.moveTo(...start);
          ctx.quadraticCurveTo(start[0] + reach * dx, start[1] + reach * dy,
            start[0] + reach * (1.20 * dx - sign * dy), start[1] + reach * (1.20 * dy + sign * dx));
          ctx.strokeStyle = 'rgba(86,98,56,.34)'; ctx.lineWidth = .78; ctx.stroke();
        }
      }
    }
    for (let i = 0; i < 8200; i++) {
      ctx.fillStyle = rng() < .48 ? 'rgba(108,111,57,.08)' : 'rgba(255,255,217,.11)';
      ctx.fillRect(rng() * n, rng() * n, .5 + rng(), .5 + rng());
    }
  });
}

function heart(THREE, variant) {
  const p = [0, 0, .040], uv = [.5, .5], idx = [];
  const count = 46;
  for (let row = 1; row <= 5; row++) {
    const r = row / 5;
    for (let i = 0; i < count; i++) {
      const a = i * TAU / count + .0001;
      const sinu = Math.sin(a), cos = Math.cos(a);
      // Rounded basal lobes, a distinct notch and the tapered distal tip.
      const contour=1+.024*Math.sin(5*a+variant)+.017*Math.cos(7*a-variant*.71);
      const x = sinu * (.75 + .21 * cos - .06 * Math.cos(3 * a)) * r * contour;
      const y = (.85 * cos - .38 * Math.exp(-Math.pow(Math.min(a, TAU - a) / .35, 2))
        - .14 * Math.pow(Math.max(0, -cos), 8) + .065 * Math.cos(2 * a)) * r;
      const variation = Math.sin(5 * a + variant) * .015 + Math.cos(3 * a - variant) * .019;
      const z = .043 + r * r * (.063 + variation + .057 * Math.cos(2 * a + variant * .7))
        - y * y * .082 - .045 * Math.abs(x) + .025 * r * Math.cos(a * 8);
      p.push(x, y, z);
      uv.push(.5 + x * .49, .5 + y * .47);
      const k = 1 + (row - 1) * count + i;
      const next = 1 + (row - 1) * count + (i + 1) % count;
      if (row === 1) idx.push(0, next, k);
      else idx.push(k - count, next, k, k - count, next - count, next);
    }
  }
  return surface(THREE, p, idx, uv);
}

function padGeometry(THREE, variation, small=false) {
  const p = [0, .001, 0], uv = [.5, .5], idx = [];
  const n = small ? 13 : 25, width = .16 + variation * .034;
  const rings=small ? [0,1] : [0,.43,.82,1];
  for (let row = 1; row < rings.length; row++) {
    const r = rings[row];
    for (let i = 0; i <= n; i++) {
      const a = width * .5 + (TAU - width) * i / n;
      const wobble = 1 + .032 * Math.cos(a * 5 + variation) + .023 * Math.sin(a * 3 + .63 * variation);
      const x = r * Math.cos(a) * wobble, z = r * Math.sin(a) * wobble * (.91 + .021 * variation);
      p.push(x, .001 + r * (.002 + r * (.005 + .006 * Math.cos(a * 4 + variation))), z);
      uv.push(.5 + x * .47, .5 + z * .47);
      const k = 1 + (row - 1) * (n + 1) + i;
      if (i) {
        if (row === 1) idx.push(0, k, k - 1);
        else idx.push(k - n - 2, k, k - 1, k - n - 2, k - n - 1, k);
      }
    }
  }
  return surface(THREE, p, idx, uv);
}

function poolLeaves(THREE, group, map, rng) {
  const groups = Array.from({length:8},()=>[]);
  const palette = ['#698043','#809748','#95ab59','#a5b95e','#b2c56e','#b7c974','#778749','#95aa55'];
  const occupied = new Map();
  function add(x, z, r) {
    if (Math.abs(x) > 10 || z > 25 || z < -26) return;
    if(z>6) r*=1-.27*Math.min(1,(z-6)/9);
    const gap = Math.hypot((x-3.2-.68*Math.sin(z*.62))*.89,(z-9.1)*.44);
    const secondGap = Math.hypot((x-.52-.43*Math.cos(z*.76))*.83,(z-17.8)*.51);
    if ((gap<.72 || secondGap<.99) && rng()>.041) return;
    const gx = Math.floor(x), gz = Math.floor(z);
    for (let u = gx - 1; u <= gx + 1; u++) {
      for (let v = gz - 1; v <= gz + 1; v++) {
        for (const other of occupied.get(128 * u + v) || []) {
          if ((other[0] - x) ** 2 + (other[1] - z) ** 2 < ((other[2] + r) * .80) ** 2) return;
        }
      }
    }
    const key = 128 * gx + gz;
    if (!occupied.has(key)) occupied.set(key, []);
    occupied.get(key).push([x, z, r]);
    const fine=(r<.19||z<1) ? 4 : 0;
    groups[fine+Math.floor(rng() * 4)].push({ position: [x,.003 + rng() * .009,z],
      rotation: [0,rng() * TAU,0], scale: [r,r,r], color: palette[Math.floor(rng() * palette.length)] });
  }
  for (let school = 0; school < 360; school++) {
    const side = rng() > .5 ? 1 : -1;
    const z = -24 + rng() * 49;
    const channel = .2 + 1.1 * Math.sin(.26 * z) + .49 * Math.cos(.73 * z);
    const x = channel + side * (1.08 + Math.pow(rng(), .9) * 8.7);
    const spread = .71 + rng() * 1.38;
    for (let j = 0; j < 29; j++) {
      const a = rng() * TAU, d = Math.sqrt(rng()) * spread;
      const px = x + d * Math.cos(a), pz = z + d * Math.sin(a) * 1.3;
      const dist = Math.abs(px - (.2 + 1.1 * Math.sin(.26 * pz) + .49 * Math.cos(.73 * pz)));
      if (dist < .61 + .44 * Math.sin(.64 * pz) && rng() > .085) continue;
      add(px, pz, .105 + Math.pow(rng(), 1.45) * .28);
    }
  }
  // Smaller daughter pads fill the gaps within rafts. The open pockets follow a
  // sinuous channel and organic breaks in the rafts instead of the camera axis.
  for(let i=0;i<33000;i++) {
    const x=-9.8+19.6*rng(),z=-25+49.3*rng();
    const channel= -.42+1.35*Math.sin(z*.225+.81)+.52*Math.sin(z*.60);
    const dark=islandField(x,z);
    const distance=Math.abs(x-channel);
    if(distance<.54+.46*Math.cos(z*.42) && rng()>.025) continue;
    if(dark<-.53 && rng()>(x>0?.17:.085)) continue;
    if(x<0 && rng()<.38) continue;
    const r=.071+Math.pow(rng(),1.52)*.17;
    add(x,z,r);
  }
  function islandField(x,z) {
    return .62*Math.sin(.64*x+.28*z)+.44*Math.cos(.87*z-.41*x)+.28*Math.sin(1.36*x+.52*z);
  }
  for(let i=0;i<15600;i++) {
    const x=-.25+rng()*9.8,z=1.8+rng()*22.5;
    const channel=-.42+1.35*Math.sin(z*.225+.81)+.52*Math.sin(z*.60);
    if(Math.abs(x-channel)<.88+.24*Math.sin(z*.61)) continue;
    if(islandField(x,z)<-.30 && rng()>.085) continue;
    add(x,z,.058+Math.pow(rng(),1.3)*.158);
  }
  const material = new THREE.MeshStandardMaterial({ map, color: 0xffffff, roughness: .64,
    metalness: 0, side: THREE.DoubleSide, emissive: 0x060802 });
  for (let i = 0; i < 8; i++) {
    stamp(THREE, group, 'Water lilies • raft ' + i, padGeometry(THREE, i%4, i>=4), material, groups[i]);
  }
}

function broadLeaves(THREE, group, map, rng) {
  const groups = [[], [], []];
  const barkBatch = bark(THREE, group);
  const palette = ['#314722','#456b31','#344f29','#4a7532','#4b7638','#577b3e',
    '#59853b','#598140','#709449','#294020'];
  function clump(cx, cy, cz, count, spread, tall) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + rng() * .75;
      const d = spread * Math.sqrt(rng());
      const x = cx + d * Math.cos(a), z = cz + .66 * d * Math.sin(a);
      let y = cy + tall * (1 - d / (spread * 1.32)) + rng() * .29;
      const scale = .29 + rng() * .61;
      // Make room for the flower face while keeping it nestled in the leaves.
      if (Math.abs(x + 1.64) < .95 && z>18.5 && z<20.2) y = Math.min(y, 1.13);
      if (z > 18.4 && x > -1.29 && x < 1.68) continue;
      const rotation = [-.35 - rng() * .62, (rng() - .5) * 1.22, (rng() - .5) * 2.9];
      groups[i % 3].push({position: [x, y, z], rotation,
        scale: [scale * (.87 + rng() * .31), scale, scale], color: palette[Math.floor(rng() * palette.length)]});
      if (i % 4 === 0) {
        barkBatch.branch([cx, .0, cz], [x, y, z], .015 + .009 * rng(), .007);
      }
    }
  }
  clump(-3.65,1.42,19.36,79,1.68,1.11);
  clump(-2.67,.78,18.10,69,1.63,.90);
  clump(-4.61,1.64,20.24,51,1.42,1.03);
  clump(-1.95,1.04,17.63,28,.90,.55);
  clump(3.74,1.20,19.26,72,1.78,1.05);
  clump(3.01,.82,18.17,49,1.25,.92);
  clump(4.77,1.59,20.47,45,1.42,1.04);
  // Foliage on the receding water's edge ties the foreground plants to the ravine.
  for (const sign of [-1,1]) {
    for (let i = 0; i < 7; i++) {
      clump(sign*(8.65 + rng()*.8), .12, 14-i*4.1, 10, .77, .42);
    }
  }
  const material = new THREE.MeshStandardMaterial({map, color:0xffffff,
    roughness:.81, metalness:0, side:THREE.DoubleSide, emissive:0x030601});
  for (let i=0; i<3; i++) {
    const canopy=stamp(THREE, group, 'Emergent heart leaves ' + i, heart(THREE,i),material,groups[i]);
    canopy.castShadow=true;
  }
  barkBatch.finish();
}

function petalPigment(THREE) {
  const rng = seeded(77031);
  return canvasTexture(THREE,256,(ctx,n) => {
    const wash = ctx.createLinearGradient(0,0,0,n);
    wash.addColorStop(0,'#ffffff'); wash.addColorStop(.62,'#fdfbff'); wash.addColorStop(1,'#f4eee3');
    ctx.fillStyle = wash; ctx.fillRect(0,0,n,n);
    for (let j=-6; j<=6; j++) {
      const x0 = n*(.5+j*.022), x1=n*(.5+j*.077);
      ctx.beginPath();ctx.moveTo(x0,n);
      ctx.bezierCurveTo((x0+x1)*.5,n*.74,x1,n*.31,n*.50+j*n*.068,0);
      ctx.lineWidth = j===0 ? 1.75 : 1.04;
      ctx.strokeStyle = j===0 ? '#a9a2b2' : 'rgba(147,135,153,.65)';ctx.stroke();
    }
    for (let i=0;i<300;i++) {
      const x=rng()*n,y=rng()*n;
      if(y>n*.67 && Math.abs(x/n-.5)<.20) continue;
      const a=.22+Math.abs(x/n-.5)*.64+(1-y/n)*.12;
      ctx.fillStyle=`rgba(104,95,115,${a})`;
      ctx.beginPath();
      ctx.ellipse(x,y,.66+rng()*1.05,.57+rng()*.85,(rng()-.5)*.7,0,TAU);
      ctx.fill();
    }
  });
}

function sculptFlower(THREE, group, rng) {
  const p=[],uv=[],idx=[],colors=[];
  const flower=new THREE.Group();
  flower.name='White water lily • corolla';
  flower.position.set(-1.64,1.70,18.8);
  // Tilt presents the face to the approaching camera and exposes the outer petals.
  flower.rotation.x=.42;
  group.add(flower);
  const hues=['#c0b8d2','#d4cfdd','#e1dce7','#e9e4df'];
  for (const [ring,n,length,width,rise] of [[0,7,.58,.112,-.026],[1,10,.61,.133,.043],
    [2,9,.51,.128,.105],[3,8,.35,.111,.135]]) {
    for(let i=0;i<n;i++) {
      const a=(i+ring*.37+(rng()-.5)*.15)*TAU/n;
      const cs=Math.cos(a),sn=Math.sin(a),phase=rng()*TAU;
      const len=length*(.94+rng()*.10), w=width*(.93+.12*rng()), bend=(rng()-.5)*.10;
      const first=p.length/3, base=new THREE.Color(hues[ring]);
      for(let row=0;row<=13;row++) {
        const t=row/13, breadth=.014 + Math.pow(Math.sin(Math.PI*t),.77)*(1.18-.31*t);
        const d=.021+t*len, midY=ring*.012+rise*Math.pow(t,1.40)-.028*Math.sin(t*Math.PI);
        for(let k=0;k<7;k++) {
          const s=k/3-1, offset=s*w*breadth+bend*t*t*.65;
          const fold=breadth*(s*s*.012+.002*Math.sin(5*s+phase)*t);
          const x=cs*d-sn*offset,z=sn*d+cs*offset;
          p.push(x,midY+fold,z);uv.push(k/6,t);
          const shade=1-.11*Math.abs(s)*Math.sin(Math.PI*t)-.05*Math.max(0,Math.abs(s)-.68);
          colors.push(base.r*shade,base.g*shade,base.b*shade);
          const j=first+row*7+k;
          if(row && k) idx.push(j-8,j,j-1,j-8,j-7,j);
        }
      }
    }
  }
  const corolla=new THREE.Mesh(surface(THREE,p,idx,uv,colors),new THREE.MeshLambertMaterial({
    map:petalPigment(THREE),color:0xffffff,vertexColors:true,side:THREE.DoubleSide,
    emissive:0x423c46,
  }));
  corolla.name='Layered petals with painted ribs';
  flower.add(corolla);
  const pollen=[],pollenIndices=[],pollenColors=[];
  for(const [ring,n] of [[0,26],[1,37],[2,46]]) {
    for(let j=0;j<n;j++) {
      const a=(j+ring*.31+(rng()-.5)*.42)*TAU/n,cs=Math.cos(a),sn=Math.sin(a);
      const root=.037+.027*ring, reach=.043+.029*ring+.024*rng();
      const h=.087+.048*rng()-.007*ring,first=pollen.length/3, curve=(rng()-.5)*.20;
      const color=new THREE.Color(['#f2df80','#e4d073','#f6e89e','#faec9f','#e9d887'][j%5]);
      for(const [t,w] of [[0,.0019],[.29,.0033],[.66,.0094],[.86,.0081],[1,.0009]]) {
        const r=root+reach*t**1.36;
        const lean=curve*t*t*.12;
        const py=.033+h*Math.sin(t*1.32);
        for(const s of [-1,1]) {
          const spread=w*s+lean;
          pollen.push(cs*r-sn*spread,py,sn*r+cs*spread);
          const value=.88+.12*t-.04*(s===-1);
          pollenColors.push(color.r*value,color.g*value,color.b*value);
        }
      }
      for(let k=0;k<8;k+=2) pollenIndices.push(first+k,first+k+2,first+k+3,first+k,first+k+3,first+k+1);
    }
  }
  const goldenRing=new THREE.Mesh(surface(THREE,pollen,pollenIndices,null,pollenColors),
    new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  goldenRing.name='Recurved pollen blades';
  flower.add(goldenRing);
  return flower;
}

export function createGarden(THREE, scene, sampleBank) {
  const rng=seeded(130127);
  const garden=new THREE.Group();
  garden.name='The lily garden';
  scene.add(garden);
  const leafMap=leafPigments(THREE);
  woods(THREE,garden,sampleBank,rng);
  poolLeaves(THREE,garden,leafMap,rng);
  // Freeze the approved foreground framing independently of the number of pads.
  const foregroundRng=seeded(226151088);
  broadLeaves(THREE,garden,leafMap,foregroundRng);
  const flower=sculptFlower(THREE,garden,foregroundRng);
  return { update(seconds) {
    flower.rotation.z=.009*Math.sin(seconds*.59+.38);
    flower.rotation.x=.42+.005*Math.sin(seconds*.78);
  } };
}
