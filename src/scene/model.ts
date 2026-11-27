import * as T from 'three';
import { face, leather } from '../art.js';
import { wheels } from './gearing';
import { watchTime } from './time';
const tau = Math.PI * 2;
const cases = ['#aeb7b5', '#d19a78', '#4b5151'],
  leathers = ['#302a24', '#60422f', '#354442'];
function alloy(color: string, roughness = 0.27, metalness = 0.92) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}
function disc(r: number, h: number, segments = 88) {
  const g = new T.CylinderGeometry(r, r, h, segments);
  g.rotateX(Math.PI / 2);
  return g;
}
function roundRing(r: number, tube: number) {
  return new T.TorusGeometry(r, tube, 8, r < 0.4 ? 48 : 96);
}
function add(parent: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(g, m);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function repeat(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  material: T.Material,
  count: number,
  place: (part: T.Object3D, index: number) => void,
) {
  const instances = new T.InstancedMesh(geometry, material, count);
  const part = new T.Object3D();
  for (let index = 0; index < count; index++) {
    place(part, index);
    part.updateMatrix();
    instances.setMatrixAt(index, part.matrix);
  }
  parent.add(instances);
  return instances;
}
function ringShape(r: number, inner: number) {
  const s = new T.Shape();
  s.absarc(0, 0, r, 0, tau, false);
  const p = new T.Path();
  p.absarc(0, 0, inner, 0, tau, true);
  s.holes.push(p);
  return s;
}
function relief(s: T.Shape, depth = 0.05, bevel = 0.008, curveSegments = 40) {
  return new T.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSegments: 1,
    bevelThickness: bevel,
    bevelSize: bevel,
    curveSegments,
    steps: 1,
  });
}
function polygon(pts: number[][]) {
  const s = new T.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}
function mapTexture(size: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d')!;
  draw(c);
  const tx = new T.CanvasTexture(canvas);
  tx.colorSpace = T.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
}
function wheelGeom(r: number, n: number) {
  const pts: number[][] = [];
  for (let i = 0; i < n; i++)
    for (const [phase, offset] of [
      [-0.5, -0.019],
      [-0.35, -0.019],
      [-0.17, 0.016],
      [0.17, 0.016],
      [0.35, -0.019],
    ]) {
      const a = ((i + phase) * tau) / n;
      pts.push([Math.cos(a) * (r + offset), Math.sin(a) * (r + offset)]);
    }
  const s = polygon(pts);
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + 0.12,
      b = ((i + 1) * tau) / 5 - 0.12,
      p = new T.Path();
    p.absarc(0, 0, r * 0.77, a, b, false);
    p.absarc(0, 0, r * 0.27, b, a, true);
    p.closePath();
    s.holes.push(p);
  }
  return relief(s, 0.043, 0.0025, 8);
}
function dialTexture(index: number) {
  return mapTexture(1024, (c) => {
    c.translate(512, 512);
    c.scale(512 / 155, 512 / 155);
    face(c, index, false, true);
  });
}
function dialNormal() {
  const texture = mapTexture(512, (context) => {
    const pixels = context.createImageData(512, 512);
    const height = (x: number, y: number) =>
      Math.sin(Math.hypot(x, y) * 0.96 + 2.3 * Math.sin(14 * Math.atan2(y, x))) * 0.47 +
      Math.cos((x - y) * 0.48) * 0.22;
    for (let row = 0; row < 512; row++)
      for (let col = 0; col < 512; col++) {
        const x = col - 256,
          y = row - 256,
          dx = height(x - 1, y) - height(x + 1, y),
          dy = height(x, y + 1) - height(x, y - 1),
          len = Math.hypot(dx, dy, 1);
        pixels.data.set(
          [128 + (127 * dx) / len, 128 + (127 * dy) / len, 128 + 127 / len, 255],
          (row * 512 + col) * 4,
        );
      }
    context.putImageData(pixels, 0, 0);
  });
  texture.colorSpace = T.NoColorSpace;
  return texture;
}
function turnedCase() {
  const profile = [
    [1.34, -0.17],
    [1.43, -0.17],
    [1.495, -0.12],
    [1.51, -0.09],
    [1.51, 0.056],
    [1.495, 0.092],
    [1.458, 0.127],
    [1.39, 0.153],
    [1.35, 0.144],
    [1.34, -0.17],
  ];
  const geometry = new T.LatheGeometry(
    profile.map(([radius, height]) => new T.Vector2(radius, height)),
    128,
  );
  return geometry.rotateX(Math.PI / 2);
}
// Canvas artwork uses top-left Y. Map the planar face explicitly onto the engraved dial.
function dialGeometry() {
  const s = new T.Shape();
  s.absarc(0, 0, 1.36, 0, tau, false);
  const aperture = new T.Path();
  aperture.absarc(0, -0.728, 0.342, 0, tau, true);
  s.holes.push(aperture);
  const g = new T.ShapeGeometry(s, 72),
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.72 + 0.5, p.getY(i) / 2.72 + 0.5);
  return g;
}
function strapGeometry(sign: number) {
  const v: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  const rows = 30,
    cols = 8;
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const t = i / rows,
        u = j / cols;
      v.push(
        (u - 0.5) * (1.3 - 0.24 * t),
        (1.28 + t * 2.48) * sign,
        -0.09 - 0.19 * t - 0.97 * t * t + 0.072 * Math.sin(u * Math.PI),
      );
      uv.push(u, sign > 0 ? t : 1 - t);
      if (i < rows && j < cols) {
        const a = i * (cols + 1) + j,
          b = a + cols + 1;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function buildWatch() {
  const root = new T.Group(),
    body = new T.Group(),
    dial = new T.Group(),
    crystal = new T.Group(),
    train = new T.Group(),
    cage = new T.Group(),
    base = new T.Group(),
    glassBack = new T.Group(),
    hands = new T.Group();
  root.add(body, dial, crystal, train, cage, base, glassBack, hands);
  const metal = alloy(cases[0], 0.26),
    polished = alloy('#d0d2bf', 0.14),
    gold = alloy('#d4ac69', 0.29),
    ridge = alloy('#797f78', 0.36),
    ruby = alloy('#ad4056', 0.24, 0.39),
    blued = alloy('#566b98', 0.21),
    dark = alloy('#202923', 0.46),
    ivory = alloy('#ecdeb6', 0.25, 0.64);
  const gearMeshes: T.Group[] = [];
  add(body, turnedCase(), metal);
  add(body, roundRing(1.458, 0.049), polished, 0, 0, 0.105);
  add(body, roundRing(1.389, 0.027), metal, 0, 0, 0.156);
  add(body, roundRing(1.49, 0.026), metal, 0, 0, -0.117);
  repeat(body, roundRing(1.503, 0.004), ridge, 5, (part, index) =>
    part.position.set(0, 0, -0.1 + index * 0.032),
  );
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const shape = polygon([
        [0.61 * sx, 1.05 * sy],
        [0.99 * sx, 0.96 * sy],
        [0.82 * sx, 1.68 * sy],
        [0.7 * sx, 1.76 * sy],
        [0.63 * sx, 1.38 * sy],
      ]);
      const lug = new T.ExtrudeGeometry(shape, {
        depth: 0.13,
        bevelSize: 0.026,
        bevelThickness: 0.027,
        bevelSegments: 3,
        steps: 1,
      });
      const positions = lug.getAttribute('position');
      for (let vertex = 0; vertex < positions.count; vertex++)
        positions.setZ(
          vertex,
          positions.getZ(vertex) -
            0.31 * Math.max(0, Math.abs(positions.getY(vertex)) - 1.12) ** 1.35,
        );
      lug.computeVertexNormals();
      add(body, lug, metal, 0, 0, -0.07);
    }
  const leatherMap = mapTexture(512, (c) => leather(c, 0, 0, 512, 512, '#afa79c'));
  const weaveMap = mapTexture(512, (c) => {
    c.fillStyle = '#777c73';
    c.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 128; row++)
      for (let col = 0; col < 128; col++) {
        const over = (col + row) % 2 === 0;
        c.fillStyle = over ? '#c2c4b8' : '#565b56';
        c.fillRect(col * 4, row * 4, over ? 4 : 2, over ? 2 : 4);
      }
  });
  const strapMat = new T.MeshStandardMaterial({
    color: leathers[0],
    map: leatherMap,
    bumpMap: leatherMap,
    bumpScale: 0.014,
    metalness: 0.06,
    roughness: 0.7,
    side: T.DoubleSide,
  });
  for (const sign of [-1, 1]) add(body, strapGeometry(sign), strapMat);
  const winder = new T.Group();
  body.add(winder);
  winder.position.set(1.58, 0, -0.015);
  const crown = add(winder, new T.CylinderGeometry(0.14, 0.14, 0.2, 40), metal);
  crown.rotation.z = Math.PI / 2;
  repeat(winder, new T.CylinderGeometry(0.012, 0.012, 0.185, 5), polished, 28, (part, index) => {
    const angle = (index * tau) / 28;
    part.position.set(0.01, 0.138 * Math.sin(angle), 0.138 * Math.cos(angle));
    part.rotation.z = Math.PI / 2;
  });
  const maps = new Map<number, T.CanvasTexture>();
  const finish = (index: number) => {
    if (!maps.has(index)) maps.set(index, dialTexture(index));
    return maps.get(index)!;
  };
  const normal = dialNormal();
  const dialMat = new T.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: normal,
    normalScale: new T.Vector2(0.21, 0.21),
    map: finish(0),
    roughness: 0.47,
    metalness: 0.29,
    alphaTest: 0.08,
    side: T.DoubleSide,
  });
  const dialMatNext = dialMat.clone();
  dialMatNext.transparent = true;
  dialMatNext.depthWrite = false;
  dialMatNext.opacity = 0;
  const dg = dialGeometry();
  add(dial, dg, dialMat, 0, 0, 0.105);
  const nextFace = add(dial, dg, dialMatNext, 0, 0, 0.108);
  nextFace.visible = false;
  add(dial, roundRing(0.344, 0.012), polished, 0, -0.728, 0.115);
  const goldIndex = relief(
    polygon([
      [-0.015, 0],
      [0.015, 0],
      [0.014, 0.177],
      [0, 0.205],
      [-0.014, 0.177],
    ]),
    0.014,
    0.002,
  );
  const hours = [0, 0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11];
  repeat(dial, goldIndex, ivory, hours.length, (part, index) => {
    const angle = (hours[index] * tau) / 12;
    part.position.set(
      -Math.sin(angle) * 1.01 + (index < 2 ? (index ? 0.032 : -0.032) : 0),
      Math.cos(angle) * 1.01,
      0.114,
    );
    part.rotation.z = angle;
  });
  function hand(length: number, width: number, a: number) {
    const g = relief(
      polygon([
        [0, length],
        [-width, length * 0.54],
        [-width * 0.42, -0.085],
        [width * 0.42, -0.085],
        [width, length * 0.54],
      ]),
      0.011,
      0.003,
    );
    const blade = add(hands, g, ivory, 0, 0, 0.167 + (length > 0.9 ? 0.025 : 0));
    blade.rotation.z = a;
    return blade;
  }
  const hourHand = hand(0.76, 0.051, Math.PI / 3.1);
  const minuteHand = hand(1.05, 0.034, -Math.PI / 3.04);
  const second = add(hands, new T.BoxGeometry(0.008, 1.36, 0.008), gold, 0, 0, 0.209);
  second.geometry.translate(0, 0.47, 0);
  second.rotation.z = -2.9;
  add(hands, disc(0.048, 0.035, 28), gold, 0, 0, 0.221);
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 sight; varying vec3 normalEye; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); sight=-v.xyz;normalEye=normalMatrix*normal;gl_Position=projectionMatrix*v; }`,
    fragmentShader: `varying vec3 sight; varying vec3 normalEye; void main(){vec3 v=normalize(sight), n=normalize(normalEye);vec3 ray=refract(-v,n,1./1.76);float edge=pow(1.-abs(dot(n,v)),3.);float strip=pow(max(0.,1.-abs(ray.x*.9+ray.y+.31)),23.);gl_FragColor=vec4(mix(vec3(.35,.56,.59),vec3(.90,.93,.78),strip),.018+edge*.29+strip*.08);\n#include <colorspace_fragment>\n}`,
  });
  add(crystal, disc(1.366, 0.063), glass, 0, 0, 0.263);
  add(crystal, roundRing(1.362, 0.008), polished, 0, 0, 0.234);
  add(glassBack, roundRing(1.37, 0.062), metal, 0, 0, -0.204);
  add(glassBack, roundRing(1.25, 0.026), polished, 0, 0, -0.229);
  add(glassBack, roundRing(0.97, 0.014), gold, 0, 0, -0.193);
  const rearPont = polygon([
    [-0.89, 0.34],
    [-0.81, 0.49],
    [-0.37, 0.67],
    [0.37, 0.65],
    [0.86, 0.41],
    [0.93, 0.24],
    [0.79, 0.22],
    [0.29, 0.43],
    [-0.33, 0.45],
    [-0.77, 0.26],
  ]);
  add(base, relief(rearPont, 0.026, 0.014), alloy('#b6a88b', 0.31, 0.68), 0, 0, -0.218);
  for (const side of [-1, 1]) add(base, disc(0.048, 0.019, 20), blued, side * 0.78, 0.35, -0.228);
  add(glassBack, disc(1.33, 0.012), glass, 0, 0, -0.205);
  const stamp = mapTexture(512, () => {}),
    stamping = (stamp.image as HTMLCanvasElement).getContext('2d')!;
  const inscription = add(
    glassBack,
    new T.PlaneGeometry(2.65, 2.65),
    new T.MeshBasicMaterial({ map: stamp, transparent: true, depthWrite: false }),
    0,
    0,
    -0.231,
  );
  inscription.rotation.y = Math.PI;
  inscription.renderOrder = 3;
  let signed = '';
  function engrave(piece: string, initials: string) {
    const text = `Nº ${piece} / 88${initials ? '   ·   ' + initials : ''}`;
    if (text === signed) return;
    signed = text;
    stamping.clearRect(0, 0, 512, 512);
    if (!piece) {
      stamp.needsUpdate = true;
      return;
    }
    stamping.save();
    stamping.translate(256, 256);
    stamping.textAlign = 'center';
    stamping.font = '600 23px Georgia, serif';
    for (const [index, letter] of Array.from(text).entries()) {
      stamping.save();
      stamping.rotate(-0.078 * (index - (text.length - 1) / 2));
      stamping.fillStyle = '#28271e';
      stamping.fillText(letter, 0, 201);
      stamping.fillStyle = '#eee0b8';
      stamping.fillText(letter, 0, 199);
      stamping.restore();
    }
    stamping.restore();
    stamp.needsUpdate = true;
  }
  add(base, relief(ringShape(1.33, 0.97), 0.055, 0.009), dark, 0, 0, -0.182);
  repeat(base, disc(0.08, 0.008, 20), ridge, 18, (part, index) => {
    const angle = (index * tau) / 18;
    part.position.set(1.15 * Math.cos(angle), 1.15 * Math.sin(angle), -0.12);
  });
  const barrels = new T.Group();
  root.add(barrels);
  for (const [axisX, axisY, radius] of [
    [-0.54, 0.49, 0.54],
    [0.39, 0.71, 0.35],
  ]) {
    add(barrels, disc(radius, 0.052, 56), ridge, axisX, axisY, -0.109);
    add(barrels, roundRing(radius * 0.85, 0.009), gold, axisX, axisY, -0.077);
    add(barrels, disc(radius * 0.15, 0.019, 20), blued, axisX, axisY, -0.072);
  }
  const pivot = disc(0.039, 0.026, 16),
    jewel = disc(0.019, 0.016, 16);
  wheels.forEach((w, i) => {
    const axle = new T.Group();
    train.add(axle);
    axle.position.set(w.x, w.y, -0.067);
    add(axle, wheelGeom(w.r, w.teeth), i === 4 ? polished : gold);
    add(axle, pivot, blued, 0, 0, 0.059);
    add(axle, jewel, ruby, 0, 0, 0.081);
    gearMeshes.push(axle);
  });
  const bridges = new T.Group();
  train.add(bridges);
  for (const [x, y, angle, len] of [
    [-0.58, 0.96, -0.35, 0.62],
    [0.46, 0.55, 0.85, 0.66],
    [-0.67, -0.55, -0.32, 0.48],
  ]) {
    const bar = add(
      bridges,
      relief(
        polygon([
          [-len, -0.055],
          [len, -0.065],
          [len * 0.93, 0.062],
          [-len, 0.075],
        ]),
        0.037,
        0.012,
      ),
      polished,
      x,
      y,
      0.006,
    );
    bar.rotation.z = angle;
    for (const k of [-1, 1])
      add(
        bridges,
        pivot,
        blued,
        x + k * len * 0.85 * Math.cos(angle),
        y + k * len * 0.85 * Math.sin(angle),
        0.057,
      );
  }
  const rotator = new T.Group();
  cage.add(rotator);
  cage.position.set(0, -0.728, 0.025);
  add(rotator, roundRing(0.31, 0.016), gold);
  const balance = new T.Group(),
    lever = new T.Group();
  rotator.add(balance, lever);
  add(balance, roundRing(0.235, 0.012), gold, 0, 0, 0.027);
  repeat(balance, disc(0.019, 0.013, 12), ivory, 4, (part, index) => {
    const angle = (index * tau) / 4;
    part.position.set(0.231 * Math.cos(angle), 0.231 * Math.sin(angle), 0.035);
  });
  repeat(balance, new T.BoxGeometry(0.014, 0.45, 0.009), gold, 2, (part, index) => {
    part.position.z = 0.027;
    part.rotation.z = (index * Math.PI) / 2;
  });
  lever.position.set(-0.13, 0.086, -0.005);
  add(
    lever,
    relief(
      polygon([
        [-0.025, -0.11],
        [0.02, -0.11],
        [0.017, 0.024],
        [0.086, 0.06],
        [0.081, 0.099],
        [0, 0.055],
        [-0.072, 0.09],
        [-0.083, 0.06],
        [-0.017, 0.024],
      ]),
      0.012,
      0.002,
    ),
    polished,
  );
  for (const side of [-1, 1])
    add(lever, new T.BoxGeometry(0.032, 0.029, 0.015), ruby, side * 0.078, 0.08, 0.016);
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3;
    const strut = add(
      rotator,
      relief(
        polygon([
          [-0.015, 0],
          [-0.043, 0.14],
          [0, 0.29],
          [0.025, 0.27],
          [0.01, 0.14],
          [0.015, 0],
        ]),
        0.02,
        0.002,
      ),
      polished,
      0,
      0,
      0.055,
    );
    strut.rotation.z = a;
    add(rotator, pivot, blued, -Math.sin(a) * 0.265, Math.cos(a) * 0.265, 0.075);
  }
  add(rotator, pivot, gold, 0, 0, 0.088);
  add(rotator, jewel, ruby, 0, 0, 0.109);
  const springPts: T.Vector3[] = [];
  for (let i = 0; i < 260; i++) {
    const a = (i / 260) * tau * 3.7,
      r = 0.026 + (i / 260) * 0.152;
    springPts.push(new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.05));
  }
  const spring = new T.Line(
    new T.BufferGeometry().setFromPoints(springPts),
    new T.LineBasicMaterial({ color: '#7788a2' }),
  );
  balance.add(spring);
  const floorMaterial = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { dial: { value: finish(0) } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv;uniform sampler2D dial;void main(){vec2 p=(vUv-.5)*vec2(2.2,2.9);float contact=exp(-5.*dot(p,p))+ .42*exp(-20.*p.x*p.x-2.*p.y*p.y);vec2 uv=vec2(p.x+.48,.58-p.y);vec3 image=vec3(0.);for(int i=0;i<6;i++){float a=float(i)*1.047;image+=texture2D(dial,clamp(uv+.035*vec2(cos(a),sin(a)),0.,1.)).rgb/6.;}float ghost=.13*exp(-3.*dot(p,p));gl_FragColor=vec4(mix(vec3(.006,.009,.007),image,ghost*2.),min(.52,contact*.56)+ghost);\n#include <colorspace_fragment>\n}`,
  });
  const floor = add(root, new T.PlaneGeometry(6.2, 7.8), floorMaterial, 0.17, -0.22, -1.36);
  floor.renderOrder = -1;
  root.traverse((obj) => {
    if (obj instanceof T.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  let selected = 0,
    blend = 1;
  const caseTarget = new T.Color(),
    strapTarget = new T.Color();
  function configure(s: number[], delta: number) {
    floorMaterial.uniforms.dial.value = finish(s[1]);
    metal.color.lerp(caseTarget.set(cases[s[0]]), 1 - Math.exp(-delta * 8));
    polished.color.lerp(caseTarget.multiplyScalar(1.32), 1 - Math.exp(-delta * 8));
    const surface = s[2] === 2 ? weaveMap : leatherMap;
    if (strapMat.map !== surface) {
      strapMat.map = surface;
      strapMat.bumpMap = surface;
      strapMat.roughness = s[2] === 2 ? 0.92 : 0.7;
    }
    strapMat.color.lerp(strapTarget.set(leathers[s[2]]), 1 - Math.exp(-delta * 9));
    if (selected !== s[1]) {
      if (blend > 0.5) dialMat.map = finish(selected);
      selected = s[1];
      dialMatNext.map = finish(selected);
      nextFace.visible = true;
      blend = 0;
    }
    if (blend < 1) {
      blend = Math.min(1, blend + delta * 2.7);
      dialMatNext.opacity = blend;
      if (blend === 1) {
        dialMat.map = finish(selected);
        dialMatNext.opacity = 0;
        nextFace.visible = false;
      }
    }
  }
  function pose(
    explode: number,
    scrollDrive: number,
    clock: ReturnType<typeof watchTime>,
    turns: number,
    beatScale: number,
  ) {
    const drive = clock.drive + scrollDrive;
    winder.rotation.x = turns * tau;
    floor.visible = explode < 0.12;
    body.position.z = -0.46 * explode;
    crystal.position.z = 2.08 * explode;
    dial.position.z = 1.42 * explode;
    hands.position.z = 1.78 * explode;
    dial.position.x = hands.position.x = -0.68 * explode;
    base.position.z = -0.72 * explode;
    barrels.position.z = -0.48 * explode;
    glassBack.position.z = -1.12 * explode;
    bridges.position.z = 0.27 * explode;
    gearMeshes.forEach((g, i) => {
      g.rotation.z = wheels[i].phase + wheels[i].ratio * drive;
      g.position.z = -0.067 + (i - 2) * 0.135 * explode;
    });
    cage.position.z = 0.025 + 0.51 * explode;
    rotator.rotation.z = clock.cage;
    balance.position.z = explode * 0.18;
    lever.position.z = -0.005 - explode * 0.14;
    balance.rotation.z = clock.beat * 0.16 * beatScale;
    lever.rotation.z = clock.beat * 0.07 * beatScale;
    hourHand.rotation.z = clock.hour;
    minuteHand.rotation.z = clock.minute;
    second.rotation.z = clock.second;
  }
  function dispose() {
    const geos = new Set<T.BufferGeometry>(),
      mats = new Set<T.Material>();
    root.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.Line) {
        if (obj instanceof T.InstancedMesh) obj.dispose();
        geos.add(obj.geometry);
        for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) mats.add(m);
      }
    });
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
    for (const texture of [...maps.values(), leatherMap, weaveMap, normal, stamp])
      texture.dispose();
  }
  return { root, crown: winder, configure, engrave, pose, dispose };
}
