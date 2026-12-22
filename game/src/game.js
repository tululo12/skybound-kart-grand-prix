'use strict';
/* SKYBOUND GRAND PRIX — a sky-island kart racer.
   Eight animal racers, three laps, drift boosts and pick-up items,
   on a floating emerald island high above the clouds.
   Fully offline, single canvas, no assets. Deterministic shot scenes
   via ?shot=cover|play|mech|victory&seed=7 for screenshots. */
const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = parseInt(params.get('seed') || '7', 10);

/* ---------- seeded rng so shot scenes are identical every load ---------- */
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry(SEED * 7919 + 13);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

/* ---------- the field: eight animal racers ---------- */
const RACERS = [
  { name: 'RUBY',  species: 'fox',     kart: '#ff5722', kart2: '#bf360c', scarf: '#ffd54f', num: 7, player: true  },
  { name: 'PABLO', species: 'panda',   kart: '#26a69a', kart2: '#00695c', scarf: '#ff5252', num: 3, player: false },
  { name: 'FRODO', species: 'frog',    kart: '#7cb342', kart2: '#33691e', scarf: '#fff176', num: 5, player: false },
  { name: 'MISO',  species: 'cat',     kart: '#ab47bc', kart2: '#6a1b9a', scarf: '#80deea', num: 9, player: false },
  { name: 'BRUNO', species: 'bear',    kart: '#ffb300', kart2: '#e65100', scarf: '#4fc3f7', num: 2, player: false },
  { name: 'PIPPA', species: 'penguin', kart: '#42a5f5', kart2: '#1565c0', scarf: '#ff8a65', num: 4, player: false },
  { name: 'OTTO',  species: 'owl',     kart: '#8d6e63', kart2: '#4e342e', scarf: '#aed581', num: 6, player: false },
  { name: 'LOLA',  species: 'rabbit',  kart: '#ec407a', kart2: '#ad1457', scarf: '#b39ddb', num: 8, player: false },
];
const OUTLINE = '#173a5e';

/* ---------- tiny canvas helpers ---------- */
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function ell(x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
function fillStroke(fill, lw) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.lineWidth = lw || 4; ctx.strokeStyle = OUTLINE; ctx.lineJoin = 'round'; ctx.stroke();
}
function poly(pts, fill, lw) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  fillStroke(fill, lw);
}
function grad(x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function text(str, x, y, size, color, align, weight) {
  ctx.font = (weight || 900) + ' ' + size + 'px "Trebuchet MS", "Segoe UI", Arial, sans-serif';
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function textOutline(str, x, y, size, color, align) {
  ctx.font = '900 ' + size + 'px "Trebuchet MS", "Segoe UI", Arial, sans-serif';
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 7); ctx.strokeStyle = OUTLINE; ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
const ordinal = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');

/* ---------- sky-island backdrop ---------- */
function drawCloud(x, y, s, alpha) {
  ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha;
  ctx.fillStyle = '#ffffff';
  ell(x, y, 70 * s, 30 * s); ctx.fill();
  circ(x - 45 * s, y + 6 * s, 30 * s); ctx.fill();
  circ(x + 42 * s, y + 4 * s, 36 * s); ctx.fill();
  circ(x + 2 * s, y - 18 * s, 38 * s); ctx.fill();
  ctx.fillStyle = 'rgba(160,205,245,0.55)';
  ell(x, y + 20 * s, 62 * s, 16 * s); ctx.fill();
  ctx.restore();
}
function drawBalloon(x, y, s, c1, c2) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 54, 0, 0, TAU);
    ctx.save(); ctx.clip();
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fillRect(i * 19 - 10, -56, 19, 112);
    ctx.restore();
  }
  ell(0, 0, 46, 54); ctx.lineWidth = 4; ctx.strokeStyle = OUTLINE; ctx.stroke();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-22, 46); ctx.lineTo(-14, 76);
  ctx.moveTo(22, 46); ctx.lineTo(14, 76);
  ctx.stroke();
  rr(-17, 76, 34, 24, 4); fillStroke('#a1662f', 3.5);
  ctx.restore();
}
function drawRainbow(cx, cy, r) {
  const cols = ['#ff5252', '#ff9800', '#ffeb3b', '#66bb6a', '#42a5f5', '#ab47bc'];
  ctx.save(); ctx.globalAlpha = 0.85; ctx.lineCap = 'butt';
  cols.forEach((c, i) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r - i * 17, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineWidth = 17; ctx.strokeStyle = c; ctx.stroke();
  });
  ctx.restore();
}
/* A floating island: emerald top, rocky underside, waterfall into cloud. */
function drawIsland(x, y, w, opts) {
  opts = opts || {};
  const h = w * 0.34;
  // rocky underside
  poly([[x - w / 2, y], [x + w / 2, y], [x + w * 0.18, y + h], [x - w * 0.05, y + h * 1.18], [x - w * 0.3, y + h * 0.72]],
    grad(x, y, x, y + h, [[0, '#b08968'], [1, '#7f5539']]), 4);
  // grass top
  ell(x, y, w / 2, w * 0.13); fillStroke(grad(x, y - w * 0.13, x, y + w * 0.13, [[0, '#69f0ae'], [1, '#00c853']]), 4);
  if (opts.waterfall) {
    const wx = x + w * 0.3;
    const g = grad(wx, y, wx, y + h * 2.1, [[0, 'rgba(129,212,250,0.95)'], [1, 'rgba(129,212,250,0.05)']]);
    ctx.fillStyle = g;
    rr(wx - 13, y + 2, 26, h * 2.05, 12); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    rr(wx - 4, y + 6, 7, h * 1.7, 4); ctx.fill();
    drawCloud(wx, y + h * 2.1, 0.55, 0.9);
  }
  if (opts.tree) {
    const tx = x - w * 0.28, ty = y - 4;
    ctx.fillStyle = '#795548'; ctx.fillRect(tx - 5, ty - 42, 10, 42);
    circ(tx, ty - 66, 30); fillStroke('#2e7d32', 4);
    circ(tx - 24, ty - 48, 21); fillStroke('#43a047', 4);
    circ(tx + 24, ty - 48, 21); fillStroke('#43a047', 4);
    ctx.fillStyle = '#ff5252';
    [[-12, -72], [14, -58], [0, -44]].forEach(p => { circ(tx + p[0], ty + p[1], 5); ctx.fill(); });
  }
  if (opts.lighthouse) {
    const lx = x + w * 0.26, ly = y - 2;
    poly([[lx - 17, ly], [lx + 17, ly], [lx + 12, ly - 84], [lx - 12, ly - 84]], '#ffffff', 4);
    ctx.save();
    poly([[lx - 17, ly], [lx + 17, ly], [lx + 12, ly - 84], [lx - 12, ly - 84]], null, 0.01);
    ctx.clip(); ctx.fillStyle = '#e53935';
    ctx.fillRect(lx - 18, ly - 66, 36, 17); ctx.fillRect(lx - 18, ly - 33, 36, 17);
    ctx.restore();
    rr(lx - 13, ly - 102, 26, 20, 3); fillStroke('#ffee58', 4);
    poly([[lx - 17, ly - 102], [lx + 17, ly - 102], [lx, ly - 124]], '#e53935', 4);
  }
}
function drawSky(horizonY, opts) {
  opts = opts || {};
  ctx.fillStyle = grad(0, 0, 0, H, [[0, '#29b6f6'], [0.45, '#81d4fa'], [0.75, '#c8ecff'], [1, '#e8f7ff']]);
  ctx.fillRect(0, 0, W, H);
  // sun with rays, top right
  const sx = 1140, sy = 96;
  ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff59d';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.2;
    poly([[sx + Math.cos(a) * 62, sy + Math.sin(a) * 62],
          [sx + Math.cos(a + 0.13) * 62, sy + Math.sin(a + 0.13) * 62],
          [sx + Math.cos(a + 0.065) * 108, sy + Math.sin(a + 0.065) * 108]], '#fff59d', 0.01);
  }
  ctx.restore();
  circ(sx, sy, 56); fillStroke('#ffee58', 5);
  circ(sx - 18, sy - 8, 6); ctx.fillStyle = OUTLINE; ctx.fill();
  circ(sx + 18, sy - 8, 6); ctx.fill();
  ctx.beginPath(); ctx.arc(sx, sy + 6, 24, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.lineWidth = 5; ctx.strokeStyle = OUTLINE; ctx.lineCap = 'round'; ctx.stroke();
  if (opts.rainbow !== false) drawRainbow(300, horizonY + 30, 300);
  drawBalloon(150, 150, 0.85, '#ff5252', '#ffffff');
  drawBalloon(1035, 215, 0.55, '#42a5f5', '#ffee58');
  drawIsland(150, horizonY - 58, 250, { tree: true, waterfall: true });
  drawIsland(1125, horizonY - 40, 270, { lighthouse: true, waterfall: true });
  drawIsland(640, horizonY - 118, 200, { tree: true });
  drawCloud(430, 92, 0.9, 0.95); drawCloud(760, 66, 0.7, 0.9);
  drawCloud(90, 320, 0.8, 0.85); drawCloud(1210, 360, 0.85, 0.85);
  // sea of clouds below the horizon
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, horizonY + 66, W, H - horizonY);
  for (let i = 0; i < 9; i++) drawCloud(60 + i * 150, horizonY + 74 + (i % 2) * 16, 1.05, 1);
}

/* ---------- animal heads: big expressive faces, the stars of the sheet ---------- */
function drawEye(x, y, r, lookX) {
  ell(x, y, r * 0.82, r, 0); fillStroke('#ffffff', Math.max(2.5, r * 0.22));
  circ(x + (lookX || 0) * r * 0.3, y + r * 0.08, r * 0.48); ctx.fillStyle = '#1a2b3c'; ctx.fill();
  circ(x + (lookX || 0) * r * 0.3 - r * 0.16, y - r * 0.14, r * 0.17); ctx.fillStyle = '#fff'; ctx.fill();
}
function drawSmile(x, y, r, open) {
  ctx.beginPath(); ctx.arc(x, y, r, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.lineWidth = Math.max(3, r * 0.3); ctx.strokeStyle = OUTLINE; ctx.lineCap = 'round'; ctx.stroke();
  if (open) { ell(x, y + r * 0.72, r * 0.5, r * 0.34, 0); fillStroke('#8e2434', 3); }
}
function drawHead(x, y, r, species, opts) {
  opts = opts || {};
  const look = opts.look || 0, cheer = opts.cheer;
  ctx.save(); ctx.translate(x, y);
  if (opts.tilt) ctx.rotate(opts.tilt);
  const lw = Math.max(3, r * 0.09);
  const S = {
    fox:     { fur: '#fb8c00', ear: '#fb8c00', inner: '#ffe0b2', muzzle: '#fff8e1' },
    panda:   { fur: '#ffffff', ear: '#263238', inner: '#263238', muzzle: '#ffffff' },
    frog:    { fur: '#66bb6a', ear: '#66bb6a', inner: '#a5d6a7', muzzle: '#dcedc8' },
    cat:     { fur: '#90a4ae', ear: '#90a4ae', inner: '#f8bbd0', muzzle: '#eceff1' },
    bear:    { fur: '#8d6e63', ear: '#8d6e63', inner: '#d7ccc8', muzzle: '#efebe9' },
    penguin: { fur: '#37474f', ear: '#37474f', inner: '#37474f', muzzle: '#ffffff' },
    owl:     { fur: '#a1887f', ear: '#8d6e63', inner: '#d7ccc8', muzzle: '#efebe9' },
    rabbit:  { fur: '#fafafa', ear: '#fafafa', inner: '#f8bbd0', muzzle: '#ffffff' },
  }[species];
  /* ears behind the skull */
  if (species === 'fox' || species === 'cat') {
    [-1, 1].forEach(s => {
      poly([[s * r * 0.38, -r * 0.62], [s * r * 0.95, -r * 1.28], [s * r * 0.92, -r * 0.28]], S.ear, lw);
      poly([[s * r * 0.55, -r * 0.62], [s * r * 0.85, -r * 1.08], [s * r * 0.82, -r * 0.42]], S.inner, lw * 0.7);
    });
  } else if (species === 'rabbit') {
    [-1, 1].forEach(s => {
      ctx.save(); ctx.translate(s * r * 0.42, -r * 0.78); ctx.rotate(s * 0.16);
      ell(0, -r * 0.62, r * 0.3, r * 0.78, 0); fillStroke(S.ear, lw);
      ell(0, -r * 0.6, r * 0.15, r * 0.56, 0); fillStroke(S.inner, lw * 0.6);
      ctx.restore();
    });
  } else if (species === 'owl') {
    [-1, 1].forEach(s => poly([[s * r * 0.3, -r * 0.8], [s * r * 0.85, -r * 1.22], [s * r * 0.88, -r * 0.55]], S.ear, lw));
  } else if (species !== 'frog' && species !== 'penguin') {
    [-1, 1].forEach(s => {
      circ(s * r * 0.72, -r * 0.72, r * 0.36); fillStroke(S.ear, lw);
      circ(s * r * 0.72, -r * 0.72, r * 0.18); fillStroke(S.inner, lw * 0.6);
    });
  }
  /* skull */
  ell(0, 0, r, r * 0.94, 0); fillStroke(S.fur, lw);
  if (species === 'penguin') { ell(0, r * 0.16, r * 0.78, r * 0.74, 0); fillStroke('#ffffff', lw * 0.7); }
  if (species === 'owl') {
    circ(-r * 0.36, -r * 0.12, r * 0.42); fillStroke('#efebe9', lw * 0.7);
    circ(r * 0.36, -r * 0.12, r * 0.42); fillStroke('#efebe9', lw * 0.7);
  }
  if (species === 'panda') {
    [-1, 1].forEach(s => { ctx.save(); ctx.translate(s * r * 0.38, -r * 0.14); ctx.rotate(s * 0.5);
      ell(0, 0, r * 0.3, r * 0.42, 0); fillStroke('#263238', lw * 0.6); ctx.restore(); });
  }
  /* muzzle / cheeks */
  if (species !== 'penguin' && species !== 'owl' && species !== 'frog') {
    ell(0, r * 0.42, r * 0.52, r * 0.38, 0); fillStroke(S.muzzle, lw * 0.7);
  }
  if (species === 'frog') { ell(0, r * 0.45, r * 0.66, r * 0.34, 0); fillStroke(S.muzzle, lw * 0.7); }
  /* eyes */
  if (species === 'frog') {
    [-1, 1].forEach(s => {
      circ(s * r * 0.48, -r * 0.82, r * 0.34); fillStroke(S.fur, lw);
      drawEye(s * r * 0.48, -r * 0.82, r * 0.26, look);
    });
  } else {
    drawEye(-r * 0.38, -r * 0.16, r * 0.24, look);
    drawEye(r * 0.38, -r * 0.16, r * 0.24, look);
  }
  /* brows: determined racers */
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = Math.max(2.5, r * 0.065); ctx.lineCap = 'round';
  [-1, 1].forEach(s => {
    ctx.beginPath();
    ctx.moveTo(s * r * 0.56, -r * (cheer ? 0.56 : 0.46));
    ctx.lineTo(s * r * 0.24, -r * (cheer ? 0.62 : 0.36));
    ctx.stroke();
  });
  /* nose / beak + mouth */
  if (species === 'penguin' || species === 'owl') {
    poly([[-r * 0.2, r * 0.14], [r * 0.2, r * 0.14], [0, r * 0.44]], '#fb8c00', lw * 0.8);
    drawSmile(0, r * 0.42, r * 0.3, cheer);
  } else if (species === 'frog') {
    drawSmile(0, r * 0.18, r * 0.55, cheer);
    circ(-r * 0.62, r * 0.3, r * 0.14); ctx.fillStyle = 'rgba(255,138,128,0.8)'; ctx.fill();
    circ(r * 0.62, r * 0.3, r * 0.14); ctx.fill();
  } else {
    ell(0, r * 0.3, r * 0.17, r * 0.12, 0); fillStroke(species === 'rabbit' ? '#ec407a' : '#263238', lw * 0.6);
    drawSmile(0, r * 0.4, r * 0.34, cheer);
    if (species === 'rabbit') { rr(-r * 0.13, r * 0.66, r * 0.26, r * 0.24, 3); fillStroke('#ffffff', lw * 0.6); }
    if (species === 'cat') {
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = Math.max(2, r * 0.045);
      [-1, 1].forEach(s => [-0.06, 0.1].forEach(dy => {
        ctx.beginPath(); ctx.moveTo(s * r * 0.55, r * (0.32 + dy));
        ctx.lineTo(s * r * 1.05, r * (0.24 + dy * 1.8)); ctx.stroke();
      }));
    }
  }
  /* rosy cheeks on everyone: reads friendly at thumbnail size */
  ctx.fillStyle = 'rgba(255,110,120,0.45)';
  ell(-r * 0.66, r * 0.3, r * 0.17, r * 0.11, 0); ctx.fill();
  ell(r * 0.66, r * 0.3, r * 0.17, r * 0.11, 0); ctx.fill();
  ctx.restore();
}
/* fluttering scarf behind a head, drawn before the head */
function drawScarf(x, y, r, color, wave) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, r * 0.66);
  ctx.quadraticCurveTo(-r * 1.25, r * (0.5 + wave * 0.3), -r * 1.6, r * (0.92 + wave * 0.4));
  ctx.quadraticCurveTo(-r * 1.15, r * 1.12, -r * 0.45, r * 1.0);
  ctx.closePath(); fillStroke(color, Math.max(3, r * 0.08));
  ctx.restore();
}

/* ---------- karts + items ---------- */
function drawWheel(x, y, r) {
  circ(x, y, r); fillStroke('#263238', Math.max(3, r * 0.14));
  circ(x, y, r * 0.55); fillStroke('#eceff1', Math.max(2.5, r * 0.1));
  circ(x, y, r * 0.22); fillStroke('#ffca28', 2.5);
  ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = Math.max(2, r * 0.1);
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 + 0.5;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); ctx.stroke();
  }
}
function drawFlame(x, y, s, dir) {
  ctx.save(); ctx.translate(x, y); ctx.scale((dir || -1) * s, s);
  poly([[0, -16], [58, 0], [0, 16], [14, 0]], '#ff7043', 3);
  poly([[4, -9], [38, 0], [4, 9]], '#ffee58', 2.5);
  poly([[8, -4.5], [22, 0], [8, 4.5]], '#ffffff', 0.01);
  ctx.restore();
}
/* Kart + driver. view: 'front' (3/4 front), 'side', 'back' (3/4 rear).
   s = overall scale; kart is ~200*s wide in front view, ~260*s in side. */
function drawKart(x, y, s, racer, view, opts) {
  opts = opts || {};
  ctx.save(); ctx.translate(x, y);
  if (opts.tilt) ctx.rotate(opts.tilt);
  ctx.scale(s * (opts.flip ? -1 : 1), s);
  const body = grad(0, -70, 0, 30, [[0, racer.kart], [1, racer.kart2]]);
  /* ground shadow */
  ell(0, 34, view === 'side' ? 135 : 105, 17, 0);
  ctx.fillStyle = 'rgba(13,60,40,0.35)'; ctx.fill();
  if (view === 'side') {
    if (opts.boost) { drawFlame(-118, 8, 1.15, -1); drawFlame(-112, 22, 0.8, -1); }
    /* spoiler */
    poly([[-128, -58], [-84, -66], [-80, -50], [-122, -42]], racer.kart2, 4);
    ctx.fillStyle = OUTLINE; ctx.fillRect(-104, -50, 9, 34);
    /* body shell */
    ctx.beginPath();
    ctx.moveTo(-118, 18); ctx.quadraticCurveTo(-124, -22, -78, -30);
    ctx.quadraticCurveTo(-30, -40, 28, -34);
    ctx.quadraticCurveTo(96, -30, 122, -2);
    ctx.quadraticCurveTo(132, 14, 112, 20);
    ctx.lineTo(-100, 24); ctx.closePath(); fillStroke(body, 5);
    /* nose stripe + number roundel */
    poly([[52, -33], [96, -26], [118, -4], [70, -6]], '#ffffff', 3.5);
    circ(-38, -4, 24); fillStroke('#ffffff', 4);
    text(String(racer.num), -38, -3, 30, OUTLINE);
    /* seat + driver torso */
    rr(-66, -58, 52, 40, 12); fillStroke(racer.kart2, 4);
    ell(-34, -52, 30, 26, 0); fillStroke(racer.scarf, 4);
    /* arm to wheel */
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -58); ctx.quadraticCurveTo(8, -52, 30, -62); ctx.stroke();
    ctx.strokeStyle = racer.scarf; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-22, -58); ctx.quadraticCurveTo(8, -52, 30, -62); ctx.stroke();
    ell(38, -64, 10, 17, -0.5); fillStroke('#263238', 4);
    drawScarf(-40, -118, 40, racer.scarf, opts.wave || 0.4);
    drawHead(-36, -104, 42, racer.species, { look: 1, cheer: opts.cheer, tilt: opts.headTilt || 0 });
    drawWheel(-82, 26, 30); drawWheel(88, 26, 30);
  } else {
    const back = view === 'back';
    if (opts.boost) { drawFlame(-52, 26, 0.9, -1); drawFlame(52, 26, 0.9, 1); }
    /* rear wheels peeking out, then spoiler */
    drawWheel(-92, 14, 27); drawWheel(92, 14, 27);
    poly([[-86, -96], [86, -96], [74, -76], [-74, -76]], racer.kart2, 4.5);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) if (i % 2 === 0) ctx.fillRect(-80 + i * 27, -94, 14, 7);
    ctx.fillStyle = OUTLINE; ctx.fillRect(-58, -78, 10, 30); ctx.fillRect(48, -78, 10, 30);
    /* driver torso behind bodywork */
    ell(0, -44, 40, 32, 0); fillStroke(racer.scarf, 4.5);
    drawScarf(0, -128, 46, racer.scarf, opts.wave || 0.3);
    drawHead(0, -112, 48, racer.species, { look: opts.look || 0, cheer: opts.cheer, tilt: opts.headTilt || 0 });
    /* body: wide rounded shell with nose cone (front) or tail panel (back) */
    ctx.beginPath();
    ctx.moveTo(-98, 26); ctx.quadraticCurveTo(-104, -34, -52, -46);
    ctx.quadraticCurveTo(0, -56, 52, -46);
    ctx.quadraticCurveTo(104, -34, 98, 26);
    ctx.quadraticCurveTo(0, 40, -98, 26); ctx.closePath(); fillStroke(body, 5);
    if (!back) {
      poly([[-30, -44], [30, -44], [44, 22], [-44, 22]], '#ffffff', 4);
      circ(0, -8, 25); fillStroke(racer.kart, 4);
      text(String(racer.num), 0, -7, 32, '#ffffff');
      circ(-66, -16, 13); fillStroke('#fff9c4', 4);
      circ(66, -16, 13); fillStroke('#fff9c4', 4);
      /* paws on the wheel rim */
      ell(-34, -40, 13, 11, 0); fillStroke('#ffffff', 3.5);
      ell(34, -40, 13, 11, 0); fillStroke('#ffffff', 3.5);
    } else {
      rr(-56, -38, 112, 44, 10); fillStroke(racer.kart2, 4);
      circ(0, -16, 24); fillStroke('#ffffff', 4);
      text(String(racer.num), 0, -15, 30, OUTLINE);
      circ(-72, 2, 10); fillStroke('#ff5252', 3.5);
      circ(72, 2, 10); fillStroke('#ff5252', 3.5);
    }
    drawWheel(-88, 30, 31); drawWheel(88, 30, 31);
  }
  if (opts.shield) {
    circ(0, -52, 128); ctx.fillStyle = 'rgba(100,200,255,0.22)'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(41,182,246,0.9)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -52, 112, Math.PI * 1.15, Math.PI * 1.55);
    ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineCap = 'round'; ctx.stroke();
  }
  if (opts.star) {
    ctx.save(); ctx.translate(0, -196); ctx.rotate(0.2);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * TAU / 10, r = i % 2 ? 20 : 44;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); fillStroke('#ffee58', 5);
    circ(-9, -4, 4); ctx.fillStyle = OUTLINE; ctx.fill();
    circ(9, -4, 4); ctx.fill();
    drawSmile(0, 2, 11, false);
    ctx.restore();
  }
  ctx.restore();
}
/* Glowing pick-up item box with a big ? — must read at thumbnail size. */
function drawItemBox(x, y, s, t) {
  ctx.save(); ctx.translate(x, y + Math.sin((t || 0) * 2.4) * 6 * s); ctx.scale(s, s);
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 86);
  glow.addColorStop(0, 'rgba(255,238,88,0.85)'); glow.addColorStop(1, 'rgba(255,238,88,0)');
  ctx.fillStyle = glow; circ(0, 0, 86); ctx.fill();
  ctx.rotate(Math.sin((t || 0) * 1.6) * 0.08);
  rr(-42, -42, 84, 84, 14);
  fillStroke(grad(0, -42, 0, 42, [[0, '#fff59d'], [0.5, '#ffee58'], [1, '#ffb300']]), 6);
  rr(-42, -42, 84, 26, 14); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  textOutline('?', 0, 4, 64, '#ffffff');
  ctx.fillStyle = '#ffffff';
  [[-58, -50], [56, -38], [48, 52], [-52, 44]].forEach(p => {
    ctx.save(); ctx.translate(p[0], p[1]);
    poly([[0, -11], [3, -3], [11, 0], [3, 3], [0, 11], [-3, 3], [-11, 0], [-3, -3]], '#ffffff', 0.01);
    ctx.restore();
  });
  ctx.restore();
}
function drawBanana(x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.quadraticCurveTo(-44, -6, -34, 34);
  ctx.quadraticCurveTo(-16, 8, -2, -16);
  ctx.quadraticCurveTo(10, 10, 30, 30);
  ctx.quadraticCurveTo(34, -8, 6, -34);
  ctx.closePath(); fillStroke('#ffee58', 5);
  ctx.fillStyle = '#8d6e63'; ctx.fillRect(-5, -44, 10, 12);
  ctx.restore();
}
function drawTrophy(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-34, -52); ctx.lineTo(34, -52);
  ctx.quadraticCurveTo(32, 6, 0, 14);
  ctx.quadraticCurveTo(-32, 6, -34, -52); ctx.closePath();
  fillStroke(grad(-34, 0, 34, 0, [[0, '#ffb300'], [0.45, '#ffee58'], [1, '#ff8f00']]), 5);
  [-1, 1].forEach(sd => {
    ctx.beginPath(); ctx.arc(sd * 40, -34, 17, sd > 0 ? -1.2 : Math.PI - 1.9, sd > 0 ? 1.9 : Math.PI + 1.2, sd < 0);
    ctx.lineWidth = 8; ctx.strokeStyle = '#ffb300'; ctx.stroke();
  });
  ctx.fillStyle = '#ff8f00'; ctx.fillRect(-7, 12, 14, 22);
  rr(-30, 34, 60, 14, 4); fillStroke('#8d6e63', 4);
  ctx.save(); ctx.translate(0, -26); ctx.scale(0.5, 0.5);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * TAU / 10, r = i % 2 ? 13 : 30;
    i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.restore(); ctx.restore();
}

/* ---------- track: perspective road over the emerald island ---------- */
/* curve: -1..1 bend; horizonY: where road meets sky.
   Returns screen pos helper for placing karts/boxes on the road. */
function drawTrack(horizonY, curve, scroll) {
  /* island grass the road sits on */
  ctx.fillStyle = grad(0, horizonY, 0, H, [[0, '#69f0ae'], [0.5, '#00e676'], [1, '#00c853']]);
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, horizonY + 96);
  ctx.quadraticCurveTo(W / 2, horizonY - 6, W, horizonY + 96);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  /* mowing stripes */
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  for (let i = 0; i < 7; i++) {
    const yy = horizonY + 30 + i * i * 13 + ((scroll || 0) % 26);
    ctx.fillRect(0, yy, W, 12 + i * 3);
  }
  ctx.restore();
  const cxAt = t => W / 2 + curve * 340 * t * t;          // t: 0 near, 1 far
  const halfAt = t => lerp(470, 58, Math.pow(t, 0.82));
  const yAt = t => lerp(H + 30, horizonY + 26, Math.pow(t, 1.65));
  /* rumble strips + asphalt in bands so the curve reads */
  const bands = 26;
  for (let i = bands - 1; i >= 0; i--) {
    const t0 = i / bands, t1 = (i + 1) / bands;
    const seg = Math.floor(i + (scroll || 0));
    poly([[cxAt(t0) - halfAt(t0) - 34 * (1 - t0), yAt(t0)], [cxAt(t0) + halfAt(t0) + 34 * (1 - t0), yAt(t0)],
          [cxAt(t1) + halfAt(t1) + 34 * (1 - t1), yAt(t1)], [cxAt(t1) - halfAt(t1) - 34 * (1 - t1), yAt(t1)]],
      seg % 2 ? '#ef5350' : '#ffffff', 0.01);
    poly([[cxAt(t0) - halfAt(t0), yAt(t0)], [cxAt(t0) + halfAt(t0), yAt(t0)],
          [cxAt(t1) + halfAt(t1), yAt(t1)], [cxAt(t1) - halfAt(t1), yAt(t1)]],
      seg % 2 ? '#78909c' : '#90a4ae', 0.01);
  }
  /* centre dashes */
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 9; i++) {
    const t = ((i / 9) + ((scroll || 0) % 1) / 9) % 1;
    const wdt = lerp(15, 3, t), hgt = lerp(46, 7, t);
    rr(cxAt(t) - wdt / 2, yAt(t) - hgt, wdt, hgt, wdt / 2); ctx.fill();
  }
  /* start/finish checkered line near the bottom when asked */
  return {
    pos(t, lane) { /* lane -1..1 across road */
      return { x: cxAt(t) + lane * halfAt(t) * 0.78, y: yAt(t), s: lerp(1.25, 0.16, Math.pow(t, 0.9)) };
    },
    cxAt, halfAt, yAt,
  };
}
function drawCheckeredLine(track, t) {
  const y = track.yAt(t), cx = track.cxAt(t), half = track.halfAt(t);
  const rows = 2, cols = 10, hh = lerp(34, 6, t);
  for (let rI = 0; rI < rows; rI++) for (let cI = 0; cI < cols; cI++) {
    ctx.fillStyle = (rI + cI) % 2 ? '#263238' : '#ffffff';
    ctx.fillRect(cx - half + (cI * 2 * half) / cols, y - hh + rI * hh / rows, (2 * half) / cols + 1, hh / rows + 1);
  }
}
function drawGantry(x, y, w, label) {
  const top = y - w * 0.52;
  [-1, 1].forEach(s => {
    rr(x + s * w / 2 - 13, top, 26, y - top, 8); fillStroke('#42a5f5', 4.5);
    circ(x + s * w / 2, top - 6, 17); fillStroke('#ff5252', 4.5);
  });
  rr(x - w / 2 - 26, top - 64, w + 52, 66, 14); fillStroke('#ffffff', 5);
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? '#263238' : '#ffffff';
    ctx.fillRect(x - w / 2 - 18 + i * ((w + 36) / 14), top - 56, (w + 36) / 14, 13);
    ctx.fillStyle = i % 2 ? '#ffffff' : '#263238';
    ctx.fillRect(x - w / 2 - 18 + i * ((w + 36) / 14), top - 12, (w + 36) / 14, 13);
  }
  text(label, x, top - 30, Math.min(40, w * 0.062), OUTLINE);
}
/* ---------- HUD: clean white panels, navy text, nothing overlapping ---------- */
function panel(x, y, w, h) {
  rr(x, y, w, h, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = OUTLINE; ctx.stroke();
}
function drawMinimap(x, y, dots) {
  panel(x, y, 168, 132);
  ctx.beginPath();
  ctx.moveTo(x + 84, y + 18);
  ctx.bezierCurveTo(x + 150, y + 20, x + 146, y + 66, x + 104, y + 76);
  ctx.bezierCurveTo(x + 66, y + 85, x + 58, y + 114, x + 34, y + 108);
  ctx.bezierCurveTo(x + 8, y + 100, x + 22, y + 52, x + 48, y + 40);
  ctx.bezierCurveTo(x + 64, y + 32, x + 70, y + 20, x + 84, y + 18);
  ctx.lineWidth = 15; ctx.strokeStyle = '#90a4ae'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.setLineDash([7, 7]); ctx.stroke(); ctx.setLineDash([]);
  dots.forEach(d => {
    circ(x + d.x, y + d.y, d.player ? 9 : 6.5);
    fillStroke(d.color, 3);
  });
}
const ITEM_LABEL = { turbo: 'TURBO', shield: 'SHIELD', banana: 'BANANA', star: 'STAR' };
function drawItemSlot(x, y, item) {
  panel(x, y, 118, 118);
  if (!item) { text('ITEM', x + 59, y + 59, 26, '#90a4ae'); return; }
  if (item === 'turbo') drawFlame(x + 20, y + 46, 1.35, 1);
  if (item === 'shield') { circ(x + 59, y + 46, 30); ctx.fillStyle = 'rgba(100,200,255,0.4)'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#29b6f6'; ctx.stroke(); }
  if (item === 'banana') drawBanana(x + 59, y + 48, 0.85, 0.3);
  if (item === 'star') { ctx.save(); ctx.translate(x + 59, y + 46);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, r = i % 2 ? 15 : 32;
      i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); fillStroke('#ffee58', 4); ctx.restore(); }
  text(ITEM_LABEL[item], x + 59, y + 96, 23, OUTLINE);
}
function drawHUD(o) {
  /* position + lap, top left */
  panel(24, 24, 212, 104);
  text(ordinal(o.position), 88, 66, 56, '#e65100');
  text('/ 8', 158, 74, 30, '#607d8b');
  text('LAP ' + o.lap + '/3', 130, 108, 27, OUTLINE);
  /* speed, bottom right */
  panel(1052, 596, 204, 100);
  text(String(Math.round(o.speed)), 1132, 640, 54, OUTLINE);
  text('km/h', 1216, 656, 24, '#607d8b');
  drawMinimap(24, 560, o.dots);
  drawItemSlot(1052, 24, o.item);
  if (o.message) textOutline(o.message, W / 2, 84, 52, '#ffee58');
}
/* Leaderboard whose order always matches the karts on screen. */
function drawLeaderboard(x, y, order, highlight) {
  panel(x, y, 208, 40 + order.length * 34);
  text('STANDINGS', x + 104, y + 24, 21, '#607d8b');
  order.forEach((ri, i) => {
    const r = RACERS[ri], yy = y + 58 + i * 34;
    if (ri === highlight) { rr(x + 8, yy - 15, 192, 30, 9); ctx.fillStyle = '#fff3c4'; ctx.fill(); }
    circ(x + 30, yy, 11); fillStroke(r.kart, 3);
    text(String(i + 1), x + 56, yy, 22, OUTLINE);
    text(r.name, x + 78, yy, 22, OUTLINE, 'left');
    if (r.player) text('YOU', x + 192, yy, 17, '#e65100', 'right');
  });
}

/* ---------- shot scenes (also reused for countdown / finish) ---------- */
function drawStanding(x, y, s, racer, opts) {
  opts = opts || {};
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ell(0, 6, 52, 12, 0); ctx.fillStyle = 'rgba(13,60,40,0.3)'; ctx.fill();
  /* legs + shoes */
  [-1, 1].forEach(sd => {
    rr(sd * 26 - 13, -52, 26, 46, 10); fillStroke(racer.kart2, 4);
    ell(sd * 28, -4, 22, 11, 0); fillStroke('#ffffff', 4);
  });
  /* torso in racing suit */
  ctx.beginPath();
  ctx.moveTo(-38, -46); ctx.quadraticCurveTo(-44, -118, 0, -124);
  ctx.quadraticCurveTo(44, -118, 38, -46);
  ctx.quadraticCurveTo(0, -34, -38, -46); ctx.closePath();
  fillStroke(grad(0, -124, 0, -40, [[0, racer.kart], [1, racer.kart2]]), 5);
  circ(0, -84, 19); fillStroke('#ffffff', 4);
  text(String(racer.num), 0, -83, 24, OUTLINE);
  /* arms: up in triumph or waving */
  ctx.lineCap = 'round';
  [-1, 1].forEach(sd => {
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 21;
    ctx.beginPath(); ctx.moveTo(sd * 34, -108);
    ctx.quadraticCurveTo(sd * 66, opts.armsUp ? -150 : -96, sd * (opts.armsUp ? 52 : 72), opts.armsUp ? -196 : -132);
    ctx.stroke();
    ctx.strokeStyle = racer.kart; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(sd * 34, -108);
    ctx.quadraticCurveTo(sd * 66, opts.armsUp ? -150 : -96, sd * (opts.armsUp ? 52 : 72), opts.armsUp ? -196 : -132);
    ctx.stroke();
    circ(sd * (opts.armsUp ? 52 : 72), opts.armsUp ? -200 : -136, 14); fillStroke('#ffffff', 4);
  });
  drawScarf(0, -168, 40, racer.scarf, 0.5);
  drawHead(0, -166, 46, racer.species, { cheer: true, look: opts.look || 0 });
  ctx.restore();
}
function drawConfetti(n, seed) {
  const r = mulberry(seed);
  const cols = ['#ff5252', '#ffee58', '#42a5f5', '#66bb6a', '#ec407a', '#ff9800'];
  for (let i = 0; i < n; i++) {
    ctx.save();
    ctx.translate(r() * W, r() * 560);
    ctx.rotate(r() * TAU);
    ctx.fillStyle = cols[i % cols.length];
    if (i % 3) ctx.fillRect(-7, -4, 14, 8); else { circ(0, 0, 6); ctx.fill(); }
    ctx.restore();
  }
}
function sceneCover() {
  drawSky(400);
  const track = drawTrack(400, 0.1, 0);
  drawCheckeredLine(track, 0.16);
  drawGantry(640, 512, 660, 'START  •  3 LAPS');
  textOutline('SKYBOUND GRAND PRIX', 640, 50, 68, '#ffffff');
  /* back row of the grid, then the front row: all eight faces readable */
  const cols = [205, 472, 808, 1075];
  const backOrder = [4, 5, 6, 7], frontOrder = [1, 0, 2, 3];
  cols.forEach((x, i) => drawKart(x, 468, 0.64, RACERS[backOrder[i]], 'front', { wave: 0.3 + i * 0.15 }));
  cols.forEach((x, i) => drawKart(x, 628, 0.96, RACERS[frontOrder[i]], 'front',
    { wave: 0.5 - i * 0.12, cheer: i === 1 }));
  /* name plates under the front row */
  cols.forEach((x, i) => {
    const r = RACERS[frontOrder[i]];
    rr(x - 62, 682, 124, 30, 15); ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = OUTLINE; ctx.stroke();
    text(r.name + (r.player ? ' ★ YOU' : ''), x, 698, 19, OUTLINE);
  });
}
function scenePlay() {
  drawSky(356);
  const track = drawTrack(356, -0.62, 2.35);
  /* three rivals ahead on the S-bend — exactly the three names above
     RUBY on the standings board, so picture and leaderboard agree */
  const ahead = [[0.92, -0.4, 2], [0.8, 0.42, 1], [0.66, -0.3, 5]];
  ahead.forEach(([t, lane, ri]) => {
    const p = track.pos(t, lane);
    drawKart(p.x, p.y, p.s * 1.45, RACERS[ri], 'back', { wave: 0.4 });
  });
  drawItemBox(905, 452, 1.05, 1.2);
  drawItemBox(742, 372, 0.62, 2.6);
  drawItemBox(975, 560, 0.85, 0.4);
  /* the player: giant 3/4 side view, foreground left, chasing */
  drawKart(318, 596, 1.32, RACERS[0], 'side', { boost: true, wave: 0.7 });
  drawHUD({
    position: 4, lap: 2, speed: 132, item: 'turbo',
    dots: [
      { x: 96, y: 30, color: RACERS[2].kart }, { x: 118, y: 52, color: RACERS[1].kart },
      { x: 104, y: 74, color: RACERS[5].kart }, { x: 76, y: 88, color: RACERS[0].kart, player: true },
      { x: 48, y: 96, color: RACERS[3].kart }, { x: 34, y: 70, color: RACERS[4].kart },
    ],
  });
  drawLeaderboard(1048, 158, [2, 1, 5, 0, 3, 4, 6, 7], 0);
}
function sceneMech() {
  drawSky(338);
  const track = drawTrack(338, 0.58, 4.1);
  const p = track.pos(0.86, 0.3);
  drawKart(p.x, p.y, p.s * 1.2, RACERS[4], 'back', { wave: 0.3 });
  drawItemBox(215, 420, 0.95, 1.8);
  /* drift close-up: sideways, sparks flying, star + shield active */
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    ctx.lineWidth = 5 - i * 0.4;
    ctx.beginPath();
    ctx.moveTo(300 - i * 26, 640 + (i % 3) * 14);
    ctx.quadraticCurveTo(430, 612 + i * 8, 590, 648 + (i % 2) * 16);
    ctx.stroke();
  }
  ctx.restore();
  const sparkR = mulberry(99);
  for (let i = 0; i < 26; i++) {
    const sx = 250 + sparkR() * 380, sy = 590 + sparkR() * 90;
    circ(sx, sy, 2.5 + sparkR() * 4);
    ctx.fillStyle = i % 2 ? '#ffee58' : '#ff9800'; ctx.fill();
  }
  drawKart(505, 568, 1.5, RACERS[0], 'side',
    { boost: true, shield: true, star: true, tilt: -0.055, wave: 0.9, cheer: true });
  /* rival sliding on a banana peel */
  drawBanana(935, 645, 0.95, 1.25);
  drawKart(975, 512, 0.98, RACERS[2], 'front', { tilt: 0.34, wave: 0.2 });
  textOutline('WHOA!', 975, 330, 44, '#ffffff');
  drawHUD({
    position: 1, lap: 3, speed: 168, item: 'star', message: 'FINAL LAP — DRIFT BOOST!',
    dots: [
      { x: 88, y: 24, color: RACERS[0].kart, player: true }, { x: 122, y: 48, color: RACERS[4].kart },
      { x: 108, y: 78, color: RACERS[2].kart }, { x: 64, y: 96, color: RACERS[1].kart },
      { x: 36, y: 72, color: RACERS[3].kart },
    ],
  });
}
function sceneVictory() {
  drawSky(452);
  drawTrack(452, 0.05, 0);
  drawConfetti(90, 4242);
  textOutline('RUBY WINS THE SKYBOUND CUP!', 512, 58, 54, '#ffee58');
  /* podium 2-1-3 */
  const base = 648;
  const steps = [
    { x: 238, w: 190, h: 104, ri: 1, label: '2' },
    { x: 452, w: 210, h: 158, ri: 0, label: '1' },
    { x: 666, w: 190, h: 74, ri: 3, label: '3' },
  ];
  steps.forEach(st => {
    rr(st.x - st.w / 2, base - st.h, st.w, st.h, 12);
    fillStroke(grad(0, base - st.h, 0, base, [[0, '#ffffff'], [1, '#b3e5fc']]), 5);
    circ(st.x, base - st.h + 44, 30);
    fillStroke(st.label === '1' ? '#ffca28' : st.label === '2' ? '#cfd8dc' : '#ffab91', 4.5);
    text(st.label, st.x, base - st.h + 46, 40, OUTLINE);
  });
  drawStanding(238, base - 104, 0.92, RACERS[1], { look: 1 });
  drawStanding(666, base - 74, 0.92, RACERS[3], { look: -1 });
  drawTrophy(452, base - 158 - 284, 1.15);
  drawStanding(452, base - 158, 1.12, RACERS[0], { armsUp: true });
  /* champion's kart parked beside the podium */
  drawKart(452, 688, 0.62, RACERS[0], 'side', { wave: 0.2 });
  /* clean results panel: eight names, nothing clipped or overlapping */
  const order = [0, 1, 3, 5, 2, 4, 7, 6];
  const times = ['2:41.08', '2:43.52', '2:45.19', '2:47.90', '2:50.34', '2:53.71', '2:57.02', '3:01.66'];
  panel(872, 128, 364, 476);
  text('FINAL RESULTS', 1054, 166, 32, OUTLINE);
  order.forEach((ri, i) => {
    const r = RACERS[ri], yy = 216 + i * 47;
    if (i === 0) { rr(888, yy - 21, 332, 42, 12); ctx.fillStyle = '#fff3c4'; ctx.fill(); }
    text(String(i + 1), 918, yy, 28, i === 0 ? '#e65100' : OUTLINE);
    circ(952, yy, 13); fillStroke(r.kart, 3.5);
    text(r.name + (r.player ? ' ★' : ''), 978, yy, 27, OUTLINE, 'left');
    text(times[i], 1204, yy, 25, '#455a64', 'right');
  });
  rr(902, 656, 304, 44, 22); fillStroke('#00c853', 4.5);
  text('ENTER — RACE AGAIN', 1054, 679, 22, '#ffffff');
}
const SCENES = { cover: sceneCover, play: scenePlay, mech: sceneMech, victory: sceneVictory };

/* ---------- playable game: 3 laps vs 7 AI rivals ---------- */
const TRACK_LEN = 3600;                 // metres per lap
const game = {
  state: 'grid',                        // grid | count | race | finish
  t: 0, countT: 0, muted: false,
  player: null, rivals: [], boxes: [], bananas: [], results: [],
};
let audio = null;
function beep(freq, dur, type) {
  if (game.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.06, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* audio is decoration only */ }
}
function resetRace() {
  game.state = 'count'; game.countT = 3.6; game.t = 0; game.results = [];
  game.player = {
    ri: 0, dist: 0, lane: 0, speed: 0, item: null,
    boostT: 0, shieldT: 0, starT: 0, spinT: 0, drift: 0, finished: false,
  };
  game.rivals = RACERS.slice(1).map((r, i) => ({
    ri: i + 1, dist: -18 - i * 14, lane: (i % 3 - 1) * 0.55,
    speed: 0, skill: 0.9 + rng() * 0.14, spinT: 0, finished: false, phase: rng() * TAU,
  }));
  game.boxes = [];
  for (let d = 260; d < TRACK_LEN * 3; d += 430)
    game.boxes.push({ dist: d, lane: ((d / 430) % 3 - 1) * 0.6, taken: false });
  game.bananas = [];
}
const keys = {};
addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key === ' ') keys.space = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  if (e.key.toLowerCase() === 'm') game.muted = !game.muted;
  if (e.key.toLowerCase() === 'x') useItem();
  if (e.key === 'Enter' && (game.state === 'finish' || game.state === 'grid')) resetRace();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; if (e.key === ' ') keys.space = false; });
function useItem() {
  const p = game.player;
  if (!p || game.state !== 'race' || !p.item) return;
  if (p.item === 'turbo') { p.boostT = 2.2; beep(880, 0.25, 'sawtooth'); }
  if (p.item === 'shield') { p.shieldT = 6; beep(660, 0.2, 'sine'); }
  if (p.item === 'star') { p.starT = 5; p.boostT = Math.max(p.boostT, 2.5); beep(1046, 0.3, 'triangle'); }
  if (p.item === 'banana') {
    game.bananas.push({ dist: p.dist - 24, lane: p.lane });
    beep(440, 0.15, 'sine');
  }
  p.item = null;
}
function standings() {
  const all = [game.player, ...game.rivals];
  return all.slice().sort((a, b) => b.dist - a.dist);
}
function update(dt) {
  game.t += dt;
  const p = game.player;
  if (game.state === 'count') {
    game.countT -= dt;
    if (game.countT <= 0) { game.state = 'race'; beep(1046, 0.4); }
    return;
  }
  if (game.state !== 'race') return;
  /* player driving */
  const gas = keys.arrowup || keys.w, brake = keys.arrowdown || keys.s;
  const left = keys.arrowleft || keys.a, right = keys.arrowright || keys.d;
  const drifting = (keys.shift || keys.space) && (left || right) && p.speed > 26;
  const top = 46 + (p.boostT > 0 ? 22 : 0) + (p.starT > 0 ? 8 : 0);
  if (p.spinT > 0) { p.spinT -= dt; p.speed = Math.max(0, p.speed - 60 * dt); }
  else {
    p.speed += (gas ? 30 : brake ? -46 : -9) * dt;
    p.speed = clamp(p.speed, 0, top);
    if (!gas && p.boostT > 0) p.speed = Math.min(top, p.speed + 26 * dt);
  }
  const steer = (right ? 1 : 0) - (left ? 1 : 0);
  p.lane = clamp(p.lane + steer * dt * (drifting ? 1.5 : 1.05) * clamp(p.speed / 30, 0.25, 1), -1.05, 1.05);
  if (Math.abs(p.lane) > 0.96) p.speed = Math.max(0, p.speed - 16 * dt);   // grass slows you
  if (drifting) {
    p.drift += dt;
    if (p.drift > 0.85) { p.boostT = Math.max(p.boostT, 1.1); p.drift = 0; beep(784, 0.18, 'sawtooth'); }
  } else p.drift = Math.max(0, p.drift - dt * 2);
  p.boostT = Math.max(0, p.boostT - dt);
  p.shieldT = Math.max(0, p.shieldT - dt);
  p.starT = Math.max(0, p.starT - dt);
  p.dist += p.speed * dt;
  /* item boxes */
  for (const b of game.boxes) {
    if (!b.taken && Math.abs(b.dist - p.dist) < 16 && Math.abs(b.lane - p.lane) < 0.42) {
      b.taken = true;
      if (!p.item) {
        p.item = ['turbo', 'shield', 'banana', 'star'][Math.floor(rng() * 4)];
        beep(1318, 0.15, 'triangle');
      }
    }
  }
  for (const b of game.bananas) {
    if (Math.abs(b.dist - p.dist) < 10 && Math.abs(b.lane - p.lane) < 0.3 && p.shieldT <= 0 && p.starT <= 0 && p.spinT <= 0) {
      p.spinT = 1.1; beep(196, 0.35, 'sawtooth');
    }
  }
  /* AI rivals: skill + gentle rubber-banding keeps the pack honest */
  for (const r of game.rivals) {
    const gap = r.dist - p.dist;
    const target = 41 * r.skill + clamp(-gap * 0.012, -3.2, 3.2);
    if (r.spinT > 0) { r.spinT -= dt; r.speed = Math.max(0, r.speed - 55 * dt); }
    else r.speed += clamp(target - r.speed, -30 * dt, 17 * dt);
    r.lane = clamp(Math.sin(game.t * 0.55 + r.phase) * 0.72, -0.9, 0.9);
    r.dist += r.speed * dt;
    for (const b of game.bananas) {
      if (Math.abs(b.dist - r.dist) < 10 && Math.abs(b.lane - r.lane) < 0.3 && r.spinT <= 0) r.spinT = 1.2;
    }
    if (!r.finished && r.dist >= TRACK_LEN * 3) { r.finished = true; game.results.push(r.ri); }
  }
  if (!p.finished && p.dist >= TRACK_LEN * 3) {
    p.finished = true;
    game.results.push(0);
    for (const r of standings()) if (!game.results.includes(r.ri)) game.results.push(r.ri);
    game.state = 'finish';
    beep(784, 0.2); setTimeout(() => beep(1046, 0.35), 180);
  }
}
function drawRace() {
  const p = game.player;
  const curve = Math.sin(p.dist / 620) * 0.72;
  drawSky(356);
  const track = drawTrack(356, curve, p.dist / 46);
  const lapDist = p.dist % TRACK_LEN;
  if (lapDist < 320 || lapDist > TRACK_LEN - 320) drawCheckeredLine(track, clamp(0.82 - (lapDist < 320 ? lapDist : lapDist - TRACK_LEN) / 900, 0.12, 0.95));
  /* boxes, bananas, rivals sorted far-to-near */
  const drawables = [];
  for (const b of game.boxes) {
    const rel = b.dist - p.dist;
    if (!b.taken && rel > -10 && rel < 620) drawables.push({ rel, kind: 'box', lane: b.lane });
  }
  for (const b of game.bananas) {
    const rel = b.dist - p.dist;
    if (rel > -10 && rel < 620) drawables.push({ rel, kind: 'banana', lane: b.lane });
  }
  for (const r of game.rivals) {
    const rel = r.dist - p.dist;
    if (rel > -60 && rel < 700) drawables.push({ rel, kind: 'rival', lane: r.lane, r });
  }
  drawables.sort((a, b) => b.rel - a.rel);
  for (const d of drawables) {
    const t = clamp(1 - Math.max(0, d.rel) / 700, 0.04, 1);
    const pos = track.pos(Math.pow(t, 0.72), d.lane - p.lane * 0.35);
    if (d.kind === 'box') drawItemBox(pos.x, pos.y - 56 * pos.s, pos.s * 0.95, game.t);
    else if (d.kind === 'banana') drawBanana(pos.x, pos.y - 12 * pos.s, pos.s * 0.8, 0.3);
    else drawKart(pos.x, pos.y, pos.s * 1.05, RACERS[d.r.ri], 'back',
      { wave: Math.sin(game.t * 6 + d.r.phase) * 0.4, tilt: d.r.spinT > 0 ? Math.sin(game.t * 14) * 0.3 : 0 });
  }
  /* player kart, big in the foreground */
  const steer = ((keys.arrowright || keys.d) ? 1 : 0) - ((keys.arrowleft || keys.a) ? 1 : 0);
  drawKart(640 + p.lane * 330, 618, 1.18, RACERS[0], 'back', {
    boost: p.boostT > 0, shield: p.shieldT > 0, star: p.starT > 0,
    tilt: p.spinT > 0 ? Math.sin(game.t * 16) * 0.35 : steer * 0.05,
    wave: Math.sin(game.t * 7) * 0.5, look: steer,
  });
  const order = standings().map(r => r.ri);
  const dots = standings().map(r => {
    const a = (r.dist / TRACK_LEN) * TAU - Math.PI / 2;
    return { x: 84 + Math.cos(a) * 52, y: 66 + Math.sin(a) * 44, color: RACERS[r.ri].kart, player: r.ri === 0 };
  });
  drawHUD({
    position: order.indexOf(0) + 1,
    lap: clamp(Math.floor(p.dist / TRACK_LEN) + 1, 1, 3),
    speed: p.speed * 3.4, item: p.item, dots,
    message: game.state === 'count' ? String(Math.ceil(game.countT)) : '',
  });
  drawLeaderboard(1048, 158, order, 0);
  if (game.state === 'count') textOutline('GET READY!', 640, 180, 64, '#ffffff');
  text('←→ steer   ↑ gas   SHIFT drift   X item   M ' + (game.muted ? 'unmute' : 'mute'),
    640, 700, 21, 'rgba(23,58,94,0.85)');
}
function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
  frame.last = now;
  if (SHOT && SCENES[SHOT]) { SCENES[SHOT](); }
  else if (game.state === 'grid') {
    sceneCover();
    rr(390, 596, 500, 56, 28); fillStroke('#00c853', 5);
    text('ENTER — START RACE', 640, 625, 30, '#ffffff');
  } else if (game.state === 'finish') {
    sceneVictory();
  } else {
    update(dt);
    drawRace();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
