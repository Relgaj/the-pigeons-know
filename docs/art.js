// Everything in the game is cut out of paper here. No image files.
const C = {
  cream: '#f4e8d0', navy: '#26334a', grey: '#87878c', dark: '#5f616b', red: '#cf4530',
  gold: '#e4b12f', goldDark: '#c7951d', wood: '#b27d48', skin: '#e9b487', white: '#fbf6ea'
};
const W = 1536, H = 1024;
const PAD = 560; // extra island on both sides for wide screens
const HOUSE = { l: 336, r: 1148, eaves: 326, apexX: 767, apexY: 140, floor: 776, m1: 552, m2: 994 };

function cut(g, fill, line = 0, lift = 1) {
  g.save();
  if (lift) {
    const k = g.getTransform().a;
    g.shadowColor = 'rgba(70,45,15,.34)';
    g.shadowBlur = 5 * k * lift;
    g.shadowOffsetX = 2 * k * lift;
    g.shadowOffsetY = 4 * k * lift;
  }
  g.fillStyle = fill;
  g.fill();
  g.restore();
  if (line) {
    g.strokeStyle = C.navy;
    g.lineWidth = line;
    g.lineJoin = g.lineCap = 'round';
    g.stroke();
  }
}

function poly(g, ...p) {
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}

function blob(g, x, y, rx, ry = rx, a = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, a, 0, 7);
}

function limb(g, pts, width, color, line = 3.5) {
  g.lineCap = g.lineJoin = 'round';
  for (const [w, c] of [[width + line * 2, C.navy], [width, color]]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }
}

function sheet(w, h, k, paint) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * k);
  c.height = Math.ceil(h * k);
  const g = c.getContext('2d');
  g.scale(k, k);
  paint(g);
  return c;
}

function cloud(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  g.moveTo(-105, 0);
  g.bezierCurveTo(-135, -45, -80, -62, -62, -50);
  g.bezierCurveTo(-58, -112, 34, -112, 40, -62);
  g.bezierCurveTo(78, -84, 96, -44, 88, -36);
  g.bezierCurveTo(128, -36, 128, 0, 112, 0);
  g.closePath();
  cut(g, C.gold);
  g.restore();
}

function backdrop(g) {
  g.fillStyle = C.cream;
  g.fillRect(-PAD, 0, W + PAD * 2, H);
  cloud(g, -330, 250, .8);
  cloud(g, 1890, 300, .7);
  cloud(g, 1330, 170, 1);
  cloud(g, 1010, 96, .55);

  // the wire the late pigeons end up on
  g.strokeStyle = C.navy;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(HOUSE.r + 10, 316);
  g.quadraticCurveTo(1340, 356, W, 326);
  g.quadraticCurveTo(W + 230, 300, W + PAD, 350);
  g.stroke();

  // the island
  g.beginPath();
  g.moveTo(-PAD, 800);
  g.bezierCurveTo(-PAD + 160, 700, -160, 730, -20, 772);
  g.bezierCurveTo(90, 640, 260, 668, 360, 716);
  g.lineTo(1130, 716);
  g.bezierCurveTo(1250, 640, 1440, 650, W + 20, 790);
  g.bezierCurveTo(W + 150, 740, W + 380, 720, W + PAD, 800);
  g.lineTo(W + PAD, 900);
  for (let x = W + PAD, i = 0; x > -PAD; x -= 96, i++)
    g.quadraticCurveTo(x - 48, 936 + Math.sin(i * 1.9) * 16 + 46 * Math.sin(x / W * 3.1), x - 96, 905 + 44 * Math.sin((x - 96) / W * 3.1));
  g.closePath();
  cut(g, C.gold, 0, 2);
  g.strokeStyle = C.goldDark;
  g.lineWidth = 4;
  g.lineCap = 'round';
  for (let i = 0; i < 78; i++) {
    const x = (i * 337) % (W + PAD * 2) - PAD, y = 750 + (i * 71) % 160;
    if (x > 330 && x < 1160 && y < 800) continue;
    for (const d of [-7, 0, 7]) {
      g.beginPath();
      g.moveTo(x + d * .5, y);
      g.lineTo(x + d, y - 13 - (d ? 0 : 5));
      g.stroke();
    }
  }
}

function wave(x, t, phase) {
  return Math.sin(x / 74 + t * .9 + phase) * 7;
}

// Drawn over the lower edge of the island so the water can move.
function sea(g, t) {
  for (const [y0, c, ph, lift] of [[934, C.navy, 0, 1], [978, '#1e293d', 2.2, 1]]) {
    g.beginPath();
    g.moveTo(-PAD, H + 20);
    for (let x = -PAD; x <= W + PAD; x += 24)
      g.lineTo(x, y0 + wave(x, t, ph) + 34 * Math.sin(x / W * 3.1) - 30);
    g.lineTo(W + PAD, H + 20);
    g.closePath();
    cut(g, c, 0, lift);
  }
  g.strokeStyle = C.cream;
  g.lineWidth = 3;
  g.lineCap = 'round';
  for (let i = 0; i < 15; i++) {
    const x0 = (i * 191 + t * 7) % (W + PAD * 2) - PAD, y0 = 972 + (i * 37) % 48;
    g.beginPath();
    for (let k = 0; k <= 8; k++) g.lineTo(x0 + k * 12, y0 + Math.sin(k * 1.5 + t + i) * 4);
    g.stroke();
  }
}

function insidePath(g) {
  const h = HOUSE;
  poly(g, [h.l, h.eaves], [h.apexX, h.apexY], [h.r, h.eaves], [h.r, h.floor], [h.l, h.floor]);
}

function room(g) {
  const h = HOUSE;
  insidePath(g);
  g.fillStyle = 'rgba(255,253,245,.55)';
  g.fill();
  // chimney stands behind the glass
  poly(g, [h.l, 724], [h.r, 724], [h.r, h.floor], [h.l, h.floor]);
  g.fillStyle = C.gold;
  g.fill();
  // drawers and a plant
  poly(g, [376, 634], [524, 634], [524, 748], [376, 748]);
  cut(g, C.wood);
  g.strokeStyle = '#8b5d30';
  g.lineWidth = 3;
  for (const y of [654, 700]) g.strokeRect(386, y, 128, 38);
  for (const y of [673, 719]) { blob(g, 450, y, 5); g.fillStyle = '#8b5d30'; g.fill(); }
  for (const [a, l] of [[-.9, 62], [-.35, 84], [.25, 92], [.8, 66]]) {
    g.save();
    g.translate(420, 588);
    g.rotate(a);
    blob(g, 0, -l * .62, 12, l * .42);
    cut(g, C.navy);
    g.restore();
  }
  poly(g, [396, 586], [444, 586], [437, 634], [403, 634]);
  cut(g, '#6d4b3b');
}

function lamp(g, swing) {
  g.save();
  g.translate(HOUSE.apexX, HOUSE.apexY);
  g.rotate(swing);
  g.strokeStyle = C.navy;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, 92);
  g.stroke();
  g.beginPath();
  g.arc(0, 142, 47, Math.PI, 0);
  g.closePath();
  cut(g, C.gold);
  g.restore();
}

function frame(g) {
  const h = HOUSE;
  // reflections
  g.save();
  insidePath(g);
  g.clip();
  g.strokeStyle = 'rgba(255,255,255,.5)';
  g.lineCap = 'round';
  for (const [x, y, l, w] of [[590, 300, 120, 9], [640, 290, 70, 5], [420, 470, 110, 8], [1060, 330, 90, 8], [1090, 350, 60, 4]]) {
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + l * .8, y - l * .7);
    g.stroke();
  }
  g.restore();
  // chimney
  poly(g, [396, 128], [474, 128], [474, 262], [396, 296]);
  cut(g, C.navy);
  g.strokeStyle = C.cream;
  g.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const y = 150 + i * 22;
    g.beginPath();
    g.moveTo(396, y);
    g.lineTo(474, y);
    for (const x of i % 2 ? [422, 452] : [410, 438, 464]) { g.moveTo(x, y); g.lineTo(x, y + 22); }
    g.save();
    poly(g, [396, 128], [474, 128], [474, 258], [396, 292]);
    g.restore();
    if (y < 262) {
      g.beginPath();
      g.moveTo(398, y);
      g.lineTo(472, y);
      if (y < 236) for (const x of i % 2 ? [422, 452] : [410, 438, 464]) { g.moveTo(x, y); g.lineTo(x, y + 22); }
      g.stroke();
    }
  }
  poly(g, [388, 112], [482, 112], [482, 136], [388, 136]);
  cut(g, C.navy);

  const bar = (a, b, w) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * w / 2, ny = dx / l * w / 2;
    poly(g, [a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]);
    cut(g, C.navy);
  };
  bar([h.m1, 238], [h.m1, h.floor], 8);
  bar([h.m2, 243], [h.m2, h.floor], 8);
  bar([h.l, h.eaves], [h.r, h.eaves], 9);
  bar([h.l, h.eaves], [h.l, h.floor], 11);
  bar([h.r, h.eaves], [h.r, h.floor], 11);
  bar([h.l - 12, h.floor], [h.r + 12, h.floor], 12);
  bar([h.l - 24, h.eaves + 6], [h.apexX, h.apexY - 3], 13);
  bar([h.r + 24, h.eaves + 6], [h.apexX, h.apexY - 3], 13);
}

// p: 0 open, 1 closed
function curtains(g, p, t, alpha) {
  if (p <= 0) return;
  const h = HOUSE, half = h.apexX;
  g.save();
  g.globalAlpha = alpha;
  insidePath(g);
  g.clip();
  for (const s of [-1, 1]) {
    const from = s < 0 ? h.l : h.r, w = (half - h.l + 4) * p * (s < 0 ? 1 : (h.r - half + 4) / (half - h.l + 4));
    const n = 9, edge = from - s * w;
    for (let i = n - 1; i >= 0; i--) {
      const a = from - s * w * (i + 1.35) / n, sway = Math.sin(t * 1.3 + i) * 3 * (1 - p * .7);
      g.beginPath();
      g.moveTo(from, 120);
      g.lineTo(a, 120);
      g.quadraticCurveTo(a + sway, 460, a - s * 5 + sway * 2, h.floor - 4 - (i % 2) * 7);
      g.lineTo(from, h.floor - 4);
      g.closePath();
      cut(g, i % 2 ? '#c13e2b' : '#d64c36', 0, 1.6);
    }
    g.fillStyle = C.gold;
    if (p > .02) g.fillRect(Math.min(edge, edge - s * 6) - s * 1, 120, 6, h.floor - 130);
  }
  poly(g, [h.l, h.eaves + 34], [h.apexX, h.apexY + 34], [h.r, h.eaves + 34], [h.r, 100], [h.l, 100]);
  cut(g, '#b53725', 0, 1.6);
  g.restore();
}

// ---- pigeons ----
const PK = 1.6;
const pigeonStand = [0, 1].map(leg => sheet(150, 150, PK, g => {
  g.translate(68, 0);
  g.strokeStyle = C.navy;
  g.lineWidth = 3.5;
  g.lineCap = 'round';
  for (const [x, up] of [[-4, 0], [14, leg * 7]]) {
    g.beginPath();
    g.moveTo(x, 108);
    g.lineTo(x + up * .6, 131 - up);
    g.moveTo(x - 7 + up * .6, 132 - up);
    g.lineTo(x + 9 + up * .6, 132 - up);
    g.stroke();
  }
  poly(g, [-26, 84], [-58, 110], [-54, 118], [-14, 112]);
  cut(g, C.dark, 3);
  g.beginPath();
  g.moveTo(14, 18);
  g.bezierCurveTo(40, 14, 46, 38, 42, 54);
  g.bezierCurveTo(54, 80, 40, 116, 6, 118);
  g.bezierCurveTo(-26, 118, -40, 96, -28, 78);
  g.bezierCurveTo(-14, 62, -4, 50, -2, 36);
  g.bezierCurveTo(-1, 24, 5, 19, 14, 18);
  g.closePath();
  cut(g, C.grey, 3.5);
  g.beginPath();
  g.moveTo(8, 72);
  g.bezierCurveTo(24, 92, 6, 110, -40, 108);
  g.bezierCurveTo(-34, 90, -14, 70, 8, 72);
  g.closePath();
  cut(g, '#777981', 2.5, .5);
  g.lineWidth = 7;
  g.strokeStyle = C.navy;
  g.beginPath();
  g.moveTo(5, 96);
  g.quadraticCurveTo(-6, 96, -13, 86);
  g.stroke();
  poly(g, [41, 33], [55, 41], [40, 46]);
  cut(g, C.navy);
}));
const pigeonFly = [-1, 1].map(up => sheet(190, 170, PK, g => {
  g.translate(80, 78);
  poly(g, [-34, 4], [-74, 14], [-70, 26], [-24, 22]);
  cut(g, C.dark, 3);
  blob(g, 6, 10, 46, 24, -.12);
  cut(g, C.grey, 3.5);
  g.beginPath();
  g.moveTo(22, 6);
  g.quadraticCurveTo(-2, up * -78, -40, up * -66);
  g.quadraticCurveTo(-34, up * -20, -18, 10);
  g.closePath();
  cut(g, '#777981', 3);
  blob(g, 48, -8, 19);
  cut(g, C.grey, 3.5);
  poly(g, [65, -12], [80, -4], [64, 2]);
  cut(g, C.navy);
}));

function pigeonEye(g, x, y, r, dx, dy, lid) {
  blob(g, x, y, r);
  g.fillStyle = C.white;
  g.fill();
  g.strokeStyle = C.navy;
  g.lineWidth = 3;
  g.stroke();
  if (lid) {
    g.beginPath();
    g.arc(x, y, r, Math.PI, 0);
    g.fillStyle = C.dark;
    g.fill();
    g.stroke();
    return;
  }
  blob(g, x + dx * r * .45, y + dy * r * .45, r * .36);
  g.fillStyle = C.navy;
  g.fill();
}

function pigeon(g, p, t) {
  const dir = p.look.x >= p.x ? 1 : -1;
  g.save();
  g.translate(p.x, p.y);
  g.scale(p.s * p.face, p.s);
  if (p.mode === 'fly') {
    const im = pigeonFly[Math.floor(t * 13 + p.seed) % 2];
    g.rotate(p.tilt || 0);
    g.drawImage(im, -80, -120, 190, 170);
    pigeonEye(g, 50, -52, 8.5, .8, 0, false);
  } else {
    p.face += (dir - p.face) * .25;
    const bob = Math.max(0, Math.sin(t * 2.1 + p.seed * 3)) * 3, step = p.step > 0 && Math.floor(t * 9) % 2 ? 1 : 0;
    g.translate(0, -(p.hop || 0));
    g.drawImage(pigeonStand[step], -68, -132, 150, 150);
    const ex = 20, ey = -97, wx = p.look.x - p.x, wy = p.look.y - p.y + 97 * p.s, l = Math.hypot(wx, wy) || 1;
    pigeonEye(g, ex + bob * .3, ey, p.wow > 0 ? 17 : 13.5, Math.abs(wx) / l, wy / l, Math.sin(t * .8 + p.seed * 5) > .985);
  }
  g.restore();
}

// ---- the man and his things ----
function man(g, m, t) {
  g.save();
  g.translate(m.x, 762 - (m.hop || 0));
  const breath = Math.sin(t * 2) * 1.5, shy = m.shy || 0, sway = Math.sin(t * 9) * shy * 2;
  // legs
  poly(g, [-40, -178], [40, -178], [38, -14], [6, -14], [0, -120], [-8, -14], [-40, -14]);
  cut(g, '#6b6c74', 3.5);
  for (const x of [-24, 24]) { blob(g, x + 5, -9, 25, 12); cut(g, C.white, 3.5); }
  g.translate(sway, breath);
  const hand = (side, a) => {
    const sx = side * 34, sy = -292, e = [sx + Math.cos(a) * 44, sy + Math.sin(a) * 44];
    const b = a + (m.bend || 0) * side, h = [e[0] + Math.cos(b) * 42, e[1] + Math.sin(b) * 42];
    limb(g, [[sx, sy], e], 25, C.white);
    limb(g, [[e[0], e[1]], h], 17, C.skin);
    blob(g, h[0], h[1], 12);
    cut(g, C.skin, 3.5, 0);
  };
  hand(-1, m.left);
  g.beginPath();
  g.moveTo(-34, -314);
  g.quadraticCurveTo(0, -322, 34, -314);
  g.lineTo(47, -166);
  g.quadraticCurveTo(0, -156, -47, -166);
  g.closePath();
  cut(g, C.white, 3.5);
  hand(1, m.right);
  // head
  const hx = (m.lookX || 0) * 7, hy = -372;
  for (const s of [-1, 1]) { blob(g, s * 60 + hx * .2, hy + 8, 12, 15); cut(g, C.skin, 3.5, 0); }
  blob(g, 0, hy, 62, 60);
  cut(g, C.skin, 3.5);
  g.beginPath();
  g.moveTo(-64, hy + 2);
  g.bezierCurveTo(-78, hy - 74, -24, hy - 92, 6, hy - 82);
  g.bezierCurveTo(54, hy - 88, 74, hy - 36, 62, hy - 2);
  for (const [x, y] of [[48, -26], [36, -14], [20, -34], [4, -16], [-14, -34], [-30, -14], [-46, -28]]) g.lineTo(x, hy + y);
  g.closePath();
  cut(g, C.navy);
  if (shy > .05) {
    g.globalAlpha = Math.min(1, shy);
    g.fillStyle = 'rgba(207,69,48,.55)';
    for (const s of [-1, 1]) { blob(g, s * 34 + hx, hy + 24, 15, 9); g.fill(); }
    g.globalAlpha = 1;
  }
  g.fillStyle = C.navy;
  for (const s of [-1, 1]) {
    if (m.happy || Math.sin(t * .9) > .985) {
      g.strokeStyle = C.navy;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(s * 20 + hx, hy + 8, 7, Math.PI, 0);
      g.stroke();
    } else { blob(g, s * 20 + hx, hy + 4 + (m.lookY || 0) * 3, 5.5, 7); g.fill(); }
  }
  g.strokeStyle = C.navy;
  g.lineWidth = 4;
  g.lineCap = 'round';
  g.beginPath();
  if (shy > .4) for (let i = 0; i <= 6; i++) g.lineTo(-13 + i * 4.4 + hx, hy + 33 + (i % 2 ? 3 : -3));
  else if (m.happy) g.arc(hx, hy + 24, 13, .2, Math.PI - .2);
  else { g.moveTo(-8 + hx, hy + 31); g.lineTo(9 + hx, hy + 31); }
  g.stroke();
  g.restore();
}

const duckSheet = sheet(84, 84, 2, g => {
  g.translate(38, 40);
  g.beginPath();
  g.moveTo(-32, 6);
  g.bezierCurveTo(-22, 40, 30, 40, 30, 10);
  g.bezierCurveTo(28, -2, 10, 2, -4, 4);
  g.bezierCurveTo(-16, 6, -24, 0, -32, 6);
  g.closePath();
  cut(g, C.gold, 3);
  blob(g, 14, -11, 18);
  cut(g, C.gold, 3);
  g.fillStyle = C.gold;
  g.fillRect(2, -1, 24, 12);
  poly(g, [30, -14], [44, -8], [30, -2]);
  cut(g, C.red, 2.5, 0);
  blob(g, 19, -15, 3.2);
  g.fillStyle = C.navy;
  g.fill();
  g.strokeStyle = C.goldDark;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(-4, 12, 11, .3, 2.6);
  g.stroke();
});
function duck(g, d) {
  g.save();
  g.translate(d.x, d.y);
  g.rotate(d.a || 0);
  g.scale(d.s * d.f, d.s);
  g.drawImage(duckSheet, -38, -76, 84, 84);
  g.restore();
}

const heart = (g, x, y, s) => {
  g.beginPath();
  g.moveTo(x, y + s * .9);
  g.bezierCurveTo(x - s * 1.5, y - s * .2, x - s * .8, y - s * 1.2, x, y - s * .35);
  g.bezierCurveTo(x + s * .8, y - s * 1.2, x + s * 1.5, y - s * .2, x, y + s * .9);
  g.closePath();
};

function line(g) {
  g.strokeStyle = C.navy;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(HOUSE.m1, 402);
  g.quadraticCurveTo(850, 424, HOUSE.r, 398);
  g.stroke();
}
function shorts(g, s, t) {
  g.save();
  g.translate(s.x, s.y);
  g.rotate(Math.sin(t * 1.4) * .02 + (s.a || 0));
  g.scale(s.k, s.k);
  const f = Math.sin(t * 1.9) * 5;
  g.beginPath();
  g.moveTo(-112, 0);
  g.lineTo(112, 0);
  g.quadraticCurveTo(128, 110, 146 + f, 206);
  g.quadraticCurveTo(80, 226, 24 + f * .5, 214);
  g.quadraticCurveTo(14, 160, 0, 156);
  g.quadraticCurveTo(-14, 160, -24 + f * .5, 214);
  g.quadraticCurveTo(-80, 226, -146 + f, 206);
  g.quadraticCurveTo(-128, 110, -112, 0);
  g.closePath();
  cut(g, C.white, 4, 1.6);
  g.save();
  g.clip();
  [[-88, 50], [-30, 58], [34, 44], [94, 62], [-62, 106], [2, 104], [66, 112], [-106, 156], [-46, 166], [48, 168], [112, 158], [-80, 212], [86, 214]]
    .forEach(([x, y], i) => { heart(g, x + f * y / 260, y, 19); cut(g, i % 4 === 3 ? '#bb3a27' : C.red, 0, .5); });
  g.restore();
  g.lineWidth = 3;
  g.setLineDash([12, 9]);
  g.beginPath();
  g.moveTo(-110, 20);
  g.lineTo(110, 20);
  g.stroke();
  g.setLineDash([]);
  for (const x of [-92, 92]) { poly(g, [x - 6, -18], [x + 6, -18], [x + 5, 14], [x - 5, 14]); cut(g, C.wood, 2.5); }
  g.restore();
}

function bear(g, b) {
  g.save();
  g.translate(b.x, b.y);
  g.scale(b.k, b.k);
  const fur = '#a8713e';
  for (const s of [-1, 1]) { blob(g, s * 62, -42, 42, 34, s * .5); cut(g, fur, 3.5); blob(g, s * 70, -38, 20, 18); cut(g, '#d9ab75', 0, 0); }
  for (const s of [-1, 1]) { blob(g, s * 74, -118, 22, 46, s * -.6); cut(g, fur, 3.5); }
  blob(g, 0, -100, 76, 84);
  cut(g, fur, 3.5);
  blob(g, 0, -90, 46, 54);
  cut(g, '#d9ab75', 0, 0);
  for (const s of [-1, 1]) { blob(g, s * 48, -262, 24); cut(g, fur, 3.5); blob(g, s * 48, -260, 12); cut(g, '#d9ab75', 0, 0); }
  blob(g, 0, -214, 66, 60);
  cut(g, fur, 3.5);
  blob(g, 0, -196, 30, 23);
  cut(g, '#d9ab75', 0, 0);
  g.fillStyle = C.navy;
  blob(g, 0, -206, 9, 7); g.fill();
  for (const s of [-1, 1]) { blob(g, s * 27, -224, 6.5); g.fill(); }
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, -200);
  g.lineTo(0, -190);
  g.stroke();
  for (const s of [-1, 1]) { poly(g, [0, -152], [s * 34, -168], [s * 34, -136]); cut(g, C.red, 3); }
  blob(g, 0, -152, 8); cut(g, C.red, 3);
  g.restore();
}

function box(g, b) {
  g.save();
  g.translate(b.x, b.y);
  g.scale(b.k, b.k);
  poly(g, [-62, -92], [62, -92], [62, 0], [-62, 0]);
  cut(g, '#c99257', 3.5);
  g.fillStyle = C.cream;
  g.fillRect(-9, -90, 18, 88);
  const o = b.open || 0;
  for (const s of [-1, 1]) { poly(g, [s * 62, -92], [s * (4 + o * 104), -92 - o * 26], [s * (4 + o * 100), -98 - o * 30], [s * 62, -97]); cut(g, '#b7803f', 3); }
  g.restore();
}

// things only you ever get to see
function gnome(g, x, y, k, a = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(k, k);
  poly(g, [-24, -52], [24, -52], [32, 0], [-32, 0]);
  cut(g, C.navy, 3);
  blob(g, 0, -62, 20); cut(g, C.skin, 3);
  poly(g, [-23, -62], [23, -62], [0, -12]); cut(g, C.white, 3);
  poly(g, [-27, -70], [27, -70], [4, -132]); cut(g, C.red, 3);
  blob(g, 0, -62, 6); cut(g, C.skin, 2, 0);
  g.restore();
}
function trampoline(g, x, y) {
  g.strokeStyle = C.navy;
  g.lineWidth = 9;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 96, y - 40); g.lineTo(x + s * 104, y); g.stroke(); }
  blob(g, x, y - 44, 130, 20); cut(g, C.navy);
  blob(g, x, y - 48, 108, 13); cut(g, C.red, 0, 0);
}
function karaoke(g, x, y, t) {
  poly(g, [x - 62, y - 190], [x + 62, y - 190], [x + 62, y], [x - 62, y]); cut(g, C.navy);
  poly(g, [x - 48, y - 176], [x + 48, y - 176], [x + 48, y - 112], [x - 48, y - 112]); cut(g, C.gold, 0, 0);
  for (const [dy, r] of [[-72, 26], [-26, 17]]) { blob(g, x, y + dy, r + Math.abs(Math.sin(t * 8)) * 3); cut(g, C.dark, 0, 0); blob(g, x, y + dy, r * .4); cut(g, C.cream, 0, 0); }
  g.fillStyle = C.red;
  for (let i = 0; i < 5; i++) {
    const k = (t * .45 + i / 5) % 1, nx = x + 40 + Math.sin(k * 9 + i) * 34 + i * 22, ny = y - 200 - k * 210;
    g.globalAlpha = Math.sin(k * 3.14);
    blob(g, nx, ny, 11, 8, -.4); g.fill();
    g.fillRect(nx + 7, ny - 38, 4, 38); g.fillRect(nx + 7, ny - 38, 17, 7);
  }
  g.globalAlpha = 1;
}

// where money arrives once the curtain is closed
const BOX = { x: 1176, y: 908 };
function letterbox(g, x, y, k) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  poly(g, [-7, -96], [7, -96], [8, 0], [-8, 0]);
  cut(g, C.wood, 3.5);
  g.beginPath();
  g.moveTo(-58, -92);
  g.lineTo(-58, -140);
  g.quadraticCurveTo(-56, -172, -26, -172);
  g.lineTo(30, -172);
  g.quadraticCurveTo(58, -172, 58, -140);
  g.lineTo(58, -92);
  g.closePath();
  cut(g, C.red, 3.5);
  poly(g, [-36, -146], [36, -146], [36, -135], [-36, -135]);
  cut(g, C.navy, 0, 0);
  // a tiny curtain, so you know whose it is
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? C.goldDark : C.gold; g.fillRect(-24 + i * 8, -126, 8, 24); }
  g.fillStyle = C.navy;
  g.fillRect(-28, -128, 56, 4);
  poly(g, [58, -150], [66, -150], [66, -196], [90, -186], [66, -174]);
  cut(g, C.gold, 3);
  g.restore();
}
function envelope(g, l) {
  g.save();
  g.translate(l.x, l.y);
  g.rotate(l.a);
  g.scale(l.k, l.k);
  poly(g, [-46, -30], [46, -30], [46, 30], [-46, 30]);
  cut(g, C.white, 3.5);
  g.beginPath();
  g.moveTo(-46, -30);
  g.lineTo(0, 8);
  g.lineTo(46, -30);
  g.stroke();
  blob(g, 0, 7, 11);
  cut(g, C.red, 3, 0);
  g.restore();
}
