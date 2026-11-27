// The dial face, studio proofs and leather map share this normalized drawing space.
const TAU = Math.PI * 2;
const metals = ['#aeb8b7', '#d9a17b', '#53595a'];
const dials = ['#174b4b', '#353737', '#244765', '#917950'];
const straps = ['#29231e', '#503426', '#222f30'];
function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function tone(hex, factor, add = 0) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[16, 8, 0].map((s) => Math.min(255, Math.max(0, ((n >> s) & 255) * factor + add))).join(',')})`;
}
function gradient(c, x, y, X, Y, stops) {
  const g = c.createLinearGradient(x, y, X, Y);
  stops.forEach(([p, col]) => g.addColorStop(p, col));
  return g;
}
function circle(c, x, y, r, fill, stroke, w = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.stroke();
  }
}
function line(c, x, y, X, Y, color, width = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
function poly(c, pts, fill, stroke, w = 1) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.lineWidth = w;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
function steel(c, mat, a = -130, b = 132) {
  return gradient(c, a, -100, b, 140, [
    [0, tone(mat, 0.28)],
    [0.13, tone(mat, 1.65)],
    [0.23, tone(mat, 0.91)],
    [0.34, tone(mat, 0.35)],
    [0.46, tone(mat, 0.63)],
    [0.54, tone(mat, 1.54)],
    [0.61, tone(mat, 0.64)],
    [0.78, tone(mat, 0.24)],
    [0.9, tone(mat, 1.28)],
    [1, tone(mat, 0.52)],
  ]);
}
function screw(c, x, y, r, a = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  circle(c, 0, 0, r + 1, '#10120f');
  circle(c, 0, 0, r, steel(c, '#9baba8', -r, r), '#d7c8a6', 0.4);
  line(c, -r * 0.73, 0, r * 0.73, 0, '#171b1b', r * 0.32);
  line(c, -r * 0.7, 1, r * 0.7, 1, '#8c918b', 0.55);
  c.restore();
}
export function gear(c, x, y, r, n, angle = 0, metal = '#c5a066') {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const pts = [];
  for (let i = 0; i < n; i++) {
    for (const [f, rr] of [
      [0, 0.91],
      [0.22, 1],
      [0.52, 1],
      [0.76, 0.91],
    ]) {
      const a = ((i + f) * TAU) / n;
      pts.push([Math.cos(a) * r * rr, Math.sin(a) * r * rr]);
    }
  }
  poly(c, pts, steel(c, metal, -r, r), '#d6c195', 0.6);
  circle(c, 0, 0, r * 0.78, '#1d221f', '#665a42', 1.2);
  for (let i = 0; i < 5; i++) {
    c.rotate(TAU / 5);
    poly(
      c,
      [
        [-r * 0.06, 0],
        [r * 0.04, 0],
        [r * 0.12, r * 0.8],
        [r * 0.02, r * 0.79],
      ],
      steel(c, metal, -r, r),
      '#7d745d',
      0.6,
    );
  }
  circle(c, 0, 0, r * 0.18, metal, '#332e24', 1);
  screw(c, 0, 0, r * 0.09, 0.7);
  c.restore();
}
function cage(c, x, y, r) {
  c.save();
  c.translate(x, y);
  circle(c, 1, 2, r + 4, '#090e0e');
  circle(c, 0, 0, r + 2, steel(c, '#bcae86', -r, r));
  circle(c, 0, 0, r, '#111a18');
  gear(c, -r * 0.22, -r * 0.23, r * 0.45, 25, 0.1);
  gear(c, r * 0.39, r * 0.05, r * 0.28, 16, 0.2, '#a79777');
  gear(c, r * 0.08, r * 0.4, r * 0.32, 20, 0.5);
  circle(c, 0, 0, r * 0.77, null, '#9b7840', 2.3);
  circle(c, 0, 0, r * 0.68, null, '#dbb579', 1);
  for (let k = 0; k < 3; k++) {
    c.rotate(TAU / 3);
    poly(
      c,
      [
        [-2, 0],
        [-r * 0.42, -r * 0.28],
        [-r * 0.6, -r * 0.65],
        [-r * 0.48, -r * 0.75],
        [r * 0.07, -3],
      ],
      steel(c, '#c1c6bc', -r, r),
      '#242625',
      0.65,
    );
    screw(c, -r * 0.52, -r * 0.64, 1.8);
  }
  circle(c, 0, 0, r * 0.16, '#72634e', '#b9b9aa', 1);
  circle(c, 0, 0, r * 0.07, '#a84e55');
  c.restore();
}
function hand(c, a, len, w) {
  c.save();
  c.rotate(a);
  poly(
    c,
    [
      [-w * 0.44, 8],
      [-w, -len * 0.56],
      [0, -len],
      [w, -len * 0.56],
      [w * 0.44, 8],
    ],
    '#d1c1a1',
    '#352f26',
    1.2,
  );
  poly(
    c,
    [
      [0, 7],
      [0, -len],
      [w, -len * 0.56],
      [w * 0.44, 8],
    ],
    '#716a58',
  );
  line(c, -w * 0.58, -len * 0.54, 0, -len + 4, '#fff0cf', 0.85);
  c.restore();
}
export function face(c, di = 0, includeHands = true, cut = false) {
  const col = dials[di];
  c.save();
  circle(c, 0, 0, 155, tone(col, 0.37));
  c.clip();
  const g = c.createRadialGradient(-54, -67, 7, 23, 46, 215);
  g.addColorStop(0, tone(col, 1.36));
  g.addColorStop(0.48, tone(col, 0.92));
  g.addColorStop(1, tone(col, 0.17));
  circle(c, 0, 0, 154, g);
  const rng = random(41);
  for (let i = 0; i < 1700; i++) {
    const a = rng() * TAU;
    line(
      c,
      Math.cos(a) * 41,
      Math.sin(a) * 41,
      Math.cos(a) * 151,
      Math.sin(a) * 151,
      `rgba(${i % 2 ? '176,199,165' : '3,12,11'},${rng() * 0.18})`,
      rng() * 0.55 + 0.1,
    );
  }
  for (let i = 0; i < 165; i++) {
    const a = (i * TAU) / 165;
    c.beginPath();
    for (let j = 0; j < 110; j++) {
      const r = 38 + j * 0.97,
        t = a + 0.0033 * j + 0.016 * Math.sin(j * 0.19);
      const x = r * Math.cos(t),
        y = r * Math.sin(t);
      j ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.strokeStyle = 'rgba(152,185,158,.21)';
    c.lineWidth = 0.5;
    c.stroke();
  }
  circle(c, 0, 0, 139, null, '#7a9281', 0.6);
  circle(c, 0, 0, 136, null, '#1b302d', 1);
  circle(c, 0, 0, 149, null, '#7d8773', 0.65);
  for (let i = 0; i < 60; i++) {
    c.save();
    c.rotate((i * TAU) / 60);
    line(c, 0, -147, 0, i % 5 ? -143 : -139, '#c5be9d', i % 5 ? 0.8 : 1.5);
    c.restore();
  }
  for (let i = 0; i < 12; i++) {
    if (i === 6) continue;
    c.save();
    c.rotate((i * TAU) / 12);
    const pairs = i === 0 ? [-4, 4] : [0];
    for (const x of pairs) {
      c.save();
      c.translate(x, 0);
      poly(
        c,
        [
          [-2.3, -136],
          [2.5, -136],
          [2.1, -112],
          [0, -107],
          [-2.1, -112],
        ],
        '#ad9c79',
        '#41443a',
        0.8,
      );
      poly(
        c,
        [
          [-2.3, -136],
          [0, -133],
          [0, -107],
          [-2, -112],
        ],
        '#ede3c5',
      );
      line(c, 1, -132, 1, -114, '#d9c7a0', 0.65);
      c.restore();
    }
    c.restore();
  }
  c.textAlign = 'center';
  c.fillStyle = '#e3d9bf';
  c.font = '10px Georgia';
  c.fillText('HALDEN & VOSS', 0, -54);
  c.font = '4.6px sans-serif';
  c.fillText('V A L L É E   D E   J O U X', 0, -42);
  c.font = '6px Georgia';
  c.fillText('T O U R B I L L O N', 0, 31);
  c.font = '4.1px sans-serif';
  c.fillText('S W I S S   M A D E', 0, 139);
  if (cut) {
    c.globalCompositeOperation = 'destination-out';
    circle(c, 0, 83, 39, '#000');
    c.globalCompositeOperation = 'source-over';
  } else cage(c, 0, 83, 38);
  if (includeHands) {
    hand(c, -Math.PI / 3.15, 82, 5.6);
    hand(c, Math.PI / 3.05, 117, 4);
    c.save();
    c.rotate(2.91);
    line(c, 0, 22, 0, -132, '#cbb17e', 1);
    c.restore();
    circle(c, 0, 0, 6.2, steel(c, '#ccba93', -6, 6));
    circle(c, 0, 0, 2, '#6b6050');
  }
  c.restore();
}
export function leather(c, x, y, w, h, col) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = gradient(c, x, y, x + w, y + h * 0.08, [
    [0, tone(col, 0.23)],
    [0.1, tone(col, 1)],
    [0.32, tone(col, 1.26)],
    [0.7, tone(col, 0.77)],
    [1, tone(col, 0.24)],
  ]);
  c.fillRect(x, y, w, h);
  const rng = random(1801);
  for (let i = 0; i < 10000; i++) {
    const a = x + rng() * w,
      b = y + rng() * h;
    line(
      c,
      a,
      b,
      a + 1 + rng() * 3,
      b + rng() * 2,
      i % 2 ? 'rgba(193,177,147,.10)' : 'rgba(2,3,2,.28)',
      0.5 + rng() * 0.8,
    );
  }
  for (let j = 0; j < h; j += 24) {
    c.beginPath();
    c.moveTo(x, y + j);
    c.bezierCurveTo(x + w * 0.35, y + j + 13, x + w * 0.64, y + j - 6, x + w, y + j + 3);
    c.strokeStyle = 'rgba(0,0,0,.28)';
    c.lineWidth = 2;
    c.stroke();
  }
  for (const edge of [x + 6, x + w - 6]) {
    line(c, edge, y, edge, y + h, tone(col, 0.6), 1);
    for (let j = 5; j < h; j += 11) {
      line(c, edge, y + j, edge + 0.7, y + j + 6, tone(col, 1.65, 5), 1.4);
    }
  }
  c.restore();
}
function lugs(c, mat) {
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      c.save();
      c.scale(sx, sy);
      poly(
        c,
        [
          [67, 114],
          [112, 102],
          [101, 155],
          [87, 201],
          [73, 206],
          [73, 165],
        ],
        steel(c, mat, 64, 113),
        tone(mat, 0.33),
        1,
      );
      poly(
        c,
        [
          [75, 162],
          [98, 124],
          [86, 197],
          [74, 203],
        ],
        tone(mat, 0.63),
      );
      line(c, 86, 196, 107, 122, tone(mat, 1.46), 1.6);
      c.restore();
    }
}
export function watch(c, { material = 0, dial = 0, strap = 0, view = 0, straight = false } = {}) {
  const mat = metals[material];
  c.save();
  if (!straight) {
    c.rotate(0.3);
    c.transform(1, -0.06, 0.03, 0.94, 0, 0);
  }
  if (strap === 2) {
    c.fillStyle = straps[strap];
    c.fillRect(-77, -340, 154, 680);
    for (let row = -340; row < 340; row += 3) {
      for (let column = -76; column < 76; column += 4) {
        const over = (row + column / 4) % 2 === 0;
        c.fillStyle = over ? '#455351' : '#273634';
        c.fillRect(column, row, over ? 3 : 2, over ? 2 : 3);
      }
    }
  } else leather(c, -77, -340, 154, 680, straps[strap]);
  lugs(c, mat);
  c.save();
  c.translate(166, 3);
  c.fillStyle = steel(c, mat, -5, 25);
  c.fillRect(-3, -12, 30, 25);
  for (let i = 0; i < 12; i++)
    line(c, 3 + i * 1.85, -12, 4 + i * 1.85, 12, i % 2 ? tone(mat, 0.4) : tone(mat, 1.5), 1.2);
  c.restore();
  circle(c, 1, 8, 170, '#171b19', tone(mat, 0.3), 2);
  circle(c, 0, 2, 169, steel(c, mat));
  for (let i = 0; i < 12; i++)
    circle(
      c,
      0,
      1,
      167 - i * 0.39,
      null,
      i % 3 === 1 ? 'rgba(12,13,12,.3)' : 'rgba(226,222,205,.26)',
      0.46,
    );
  circle(c, 0, -1, 162, steel(c, mat, 149, -136), '#3c3f38', 1);
  circle(c, 0, -1, 158, '#252a26', tone(mat, 1.4), 0.8);
  if (view === 1) {
    movement(c, 0, 0, 154);
  } else {
    face(c, dial);
  }
  circle(c, 0, 0, 155, null, tone(mat, 1.18), 1.3);
  c.restore();
}
export function movement(c, x, y, r) {
  c.save();
  c.translate(x, y);
  c.scale(r / 150, r / 150);
  circle(c, 0, 0, 150, '#343937');
  c.clip();
  for (let i = -150; i < 160; i += 4)
    line(c, -150, i, 150, i + 24, i % 8 ? '#454a45' : '#575a51', 1);
  gear(c, -62, -38, 62, 40, 0.43);
  gear(c, 25, -60, 31, 20, 0.22);
  gear(c, 68, -20, 29, 19, 0.22);
  gear(c, 32, 55, 50, 32, 0.47);
  gear(c, -33, 41, 22, 14, 0.21);
  cage(c, -64, 65, 37);
  for (let j = 0; j < 3; j++) {
    c.save();
    c.rotate(j * 1.95);
    poly(
      c,
      [
        [-105, -107],
        [-91, -121],
        [50, -72],
        [77, -29],
        [68, -20],
        [37, -50],
      ],
      steel(c, '#989991', -100, 67),
      '#dfd9bd',
      1,
    );
    screw(c, -90, -109, 6, 0.3);
    screw(c, 62, -33, 5, 1.2);
    c.restore();
  }
  c.restore();
}
export function portrait(c, w, h, opts = {}) {
  c.save();
  c.clearRect(0, 0, w, h);
  c.translate(w * 0.495, h * 0.5);
  const s = Math.min(w / 535, h / 575);
  c.scale(s, s);
  if (opts.view === 2) c.transform(0.66, 0.02, -0.08, 1, 0, 0);
  watch(c, opts);
  c.restore();
}
export function macro(c, w, h, index) {
  c.save();
  const scale = Math.max(w / 480, h / 330);
  c.scale(scale, scale);
  const rng = random(55 + index);
  const base = ['#54655b', '#8e8674', '#5c5647', '#575c58', '#8c7552'][index];
  c.fillStyle = gradient(c, 0, 0, 470, 300, [
    [0, tone(base, 0.38)],
    [0.48, tone(base, 1.25)],
    [1, tone(base, 0.2)],
  ]);
  c.fillRect(0, 0, w / scale, h / scale);
  if (index === 0) {
    c.translate(273, 186);
    c.rotate(-0.4);
    c.scale(2.18, 1.85);
    face(c, 0, false);
  }
  if (index === 1) {
    c.translate(235, 155);
    c.scale(2.3, 2.3);
    movement(c, 0, 0, 174);
  }
  if (index === 2) {
    c.translate(245, 175);
    c.rotate(-0.35);
    for (let n = 0; n < 80; n++)
      line(c, -300, n * 5 - 190, 300, n * 5 - 40, 'rgba(38,34,27,.3)', 1);
    for (const [x, y, r] of [
      [-100, -64, 29],
      [34, 8, 77],
      [175, 101, 33],
    ]) {
      circle(c, x, y, r + 9, '#242927', '#c5b9a0', 3);
      circle(c, x, y, r, steel(c, '#5069aa', -30, 150), '#162842', 3);
      line(c, x - r * 0.8, y, x + r * 0.8, y, '#101b30', r * 0.12);
      line(c, x - r * 0.8, y + r * 0.065, x + r * 0.8, y + r * 0.065, '#8f9fa9', 1.4);
    }
  }
  if (index === 3) {
    c.translate(222, 180);
    c.rotate(-0.54);
    c.scale(2.65, 2.65);
    watch(c, { straight: true, material: 0 });
  }
  if (index === 4) {
    c.translate(245, 165);
    c.scale(3.3, 3.3);
    cage(c, 0, 0, 57);
  }
  for (let i = 0; i < 7400; i++) {
    c.fillStyle = i % 2 ? 'rgba(255,245,214,.055)' : 'rgba(0,0,0,.08)';
    c.fillRect(rng() * 500, rng() * 360, 1, 0.6);
  }
  c.restore();
}
