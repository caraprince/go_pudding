// Copyright 2026 caraprince
// SPDX-License-Identifier: Apache-2.0
'use strict';
// 所有繪圖：主角（原圖拆層）、敵人（向量）、夜市背景（預先畫好再捲動）。

/* ───── 主角 ───── */
const HK = 104 / 908;                    // 原圖放大 4 倍的座標 → 遊戲座標
// bx by br 身體位移和旋轉（1.57 是往前倒平）；qx qy 壓扁拉長；lr 香菜相對身體的方向；ln 香菜沿著自己的方向伸長多少（中間會長出莖）
// lx ly 香菜額外的位移；ls 香菜大小；lf 香菜水平翻轉。6.28 是轉完一整圈
const POSE = { bx: 0, by: 0, br: 0, qx: 1, qy: 1, lx: 0, ly: 0, ln: 0, lr: 0, ls: 1, lf: 1, flip: 1 };
const HERO_ANIM = {
  l1: [[0, { br: -.35, bx: -8, lr: -.5, qx: 1.06, qy: .94 }], [2, { br: -.5, bx: -12, lr: -.7, qx: 1.08, qy: .92 }], [5, { br: 1.05, bx: 24, by: -8, lr: .3, ln: 12, ls: 1.5, qy: 1.12, qx: .93 }], [10, { br: 1.15, bx: 24, by: -5, lr: .45, ln: 9, ls: 1.45, qy: 1.05 }], [20, {}]],
  l2: [[0, { br: .7, bx: 14, lr: .2, ls: 1.2 }], [4, { br: -.95, bx: -8, by: -20, lr: -.6, ls: 1.4, qy: 1.1, qx: .94 }], [8, { br: 1.45, bx: 32, by: -8, lr: .3, ln: 14, ls: 1.65, qy: 1.14, qx: .92 }], [13, { br: 1.55, bx: 32, by: -3, lr: .5, ln: 8, ls: 1.5 }], [22, {}]],
  l3: [[0, { br: .2, bx: 4 }], [4, { br: -.8, bx: -14, by: -4, lr: -.5, qy: .9, qx: 1.1 }], [8, { br: 3, bx: 4, by: -34, lr: -.35, ln: 14, ls: 1.6 }], [12, { br: 7.4, bx: 30, by: -14, lr: .25, ln: 14, ls: 1.75, qy: 1.12, qx: .93 }], [17, { br: 7.55, bx: 28, by: -5, lr: .4, ln: 6, ls: 1.5 }], [26, { br: 6.283 }]],
  launch: [[0, { br: .7, bx: 6, qy: .85, qx: 1.12 }], [5, { br: 1.5, bx: 14, by: 6, lr: .4, ls: 1.35, qy: .84, qx: 1.12 }], [10, { br: -.5, bx: 20, by: -46, lr: .3, ln: 18, ls: 1.9, qy: 1.22, qx: .88 }], [18, { br: -4.6, bx: 8, by: -52, lr: -.2, ln: 6, ls: 1.5 }], [26, { br: -6.283, by: -10, qy: 1.05 }], [34, { br: -6.283 }]],
  h: [[0, { br: -.2, by: -4 }], [9, { br: -1.15, bx: -16, by: -44, lr: -.5, ls: 1.6, qy: 1.14, qx: .92 }], [12, { br: -1.25, bx: -14, by: -50, lr: -.6, ls: 1.85, qy: 1.16, qx: .9 }], [15, { br: 1.75, bx: 36, by: -4, lr: .15, ln: 16, ls: 2.05, qy: 1.05, qx: 1.06 }], [18, { br: 1.7, bx: 36, by: 0, lr: .3, ln: 10, ls: 1.95, qy: .92, qx: 1.14 }], [27, { br: 1.4, bx: 30, lr: .3, ls: 1.6 }], [38, {}]],
  finish: [[0, { br: -.3, bx: -8 }], [11, { br: -1.35, bx: -30, by: -6, lr: -.5, ls: 1.6, qx: 1.1, qy: .92 }], [14, { br: -1.45, bx: -34, by: -8, lr: -.6, ls: 1.9, qx: 1.12, qy: .9 }], [18, { br: 1.5, bx: 48, by: -14, lr: .1, ln: 20, ls: 2.35, qy: 1.25, qx: .88 }], [24, { br: 1.7, bx: 46, by: -6, lr: .3, ln: 12, ls: 2.1, qy: 1.08 }], [32, { br: 1.2, bx: 32, lr: .3, ls: 1.6 }], [44, {}]],
  al1: [[0, { br: -.6, lr: -.5 }], [4, { br: 1.1, bx: 18, lr: .3, ln: 12, ls: 1.55, qy: 1.1, qx: .94 }], [9, { br: 1.25, bx: 16, lr: .4, ln: 6, ls: 1.45 }], [16, {}]],
  al2: [[0, { br: 1.4, bx: 12, lr: .3, ls: 1.4 }], [5, { br: .1, bx: 22, by: -12, lr: .7, ln: 16, ls: 1.65, qy: 1.12, qx: .93 }], [9, { br: -.7, bx: 8, by: -8, lr: .2, ls: 1.4 }], [16, {}]],
  al3: [[0, { br: -.5, lr: -.4 }], [5, { br: 2.8, by: -10, lr: -.3, ln: 14, ls: 1.65 }], [10, { br: 7.5, bx: 24, lr: .2, ln: 14, ls: 1.9, qy: 1.1, qx: .94 }], [14, { br: 7.5, bx: 20, lr: .3, ls: 1.6 }], [22, { br: 6.283 }]],
  ah: [[0, { br: -.3, by: -4 }], [8, { br: -1.2, by: -26, lr: -.5, ls: 1.6, qy: 1.1 }], [12, { br: 2.5, bx: 20, by: 4, lr: .1, ln: 16, ls: 2, qy: 1.2, qx: .9 }], [34, { br: 2.6, bx: 18, by: 4, lr: .05, ln: 10, ls: 1.85, qy: 1.14, qx: .93 }]],
  slide: [[0, { br: .1 }], [5, { br: 1.12, by: -4, lx: 8, lr: .42, ls: 1.6, qx: .92, qy: 1.12 }], [20, { br: 1.08, by: -4, lx: 6, lr: .42, ls: 1.55, qx: .94, qy: 1.1 }], [30, {}]],
  magic: [[0, { lr: .1 }], [7, { br: -.16, lx: -14, ly: -6, lr: -.9, ls: 1.35, qy: .92 }], [10, { br: .22, bx: 8, lx: 30, ly: 22, lr: 1.4, ls: 1.4, qy: 1.05 }], [12, { br: .18, bx: 8, lr: .3, ls: .3 }], [28, {}]],
  guard: [[0, { lx: 16, ly: 10, ls: 1.2 }], [4, { lx: 34, ly: 72, lr: .08, ls: 1.85, br: -.06, qy: .92, qx: 1.05 }]],
  ult: [[0, {}], [16, { qy: .66, qx: 1.26, ls: .8 }], [28, { by: -70, qy: 1.25, qx: .86, ls: 2.5 }], [82, { by: -78, ls: 2.8 }], [96, { qy: .8, qx: 1.15 }], [104, {}]]
};

function heroPose(e) {
  const t = e.t, T = e.age;
  if (e.state === 'atk' && HERO_ANIM[e.move]) {
    const p = keyframes(POSE, HERO_ANIM[e.move], t);
    if (e.move === 'ult' && t > 20 && t < 90) p.lr = Math.sin(t * .5) * .28;
    return p;
  }
  const p = { ...POSE };
  switch (e.state) {
    case 'atk':
      if (e.move === 'roll') { p.br = t * .42; p.ls = 1.5; p.lr = -.35; p.qx = p.qy = .95; }
      if (e.move === 'copter') { p.flip = Math.cos(t * .5); p.ls = 2; p.lf = Math.cos(t * 1.3); p.lr = Math.sin(t * .6) * .1; p.qy = 1.06; }
      break;
    case 'guard': return keyframes(POSE, HERO_ANIM.guard, t);
    case 'dodge': { const u = Math.sin(Math.PI * clamp(t / HERO.dodgeT, 0, 1)), d = Math.sign(e.vx * e.face) || 1; p.br = d * .3 * u; p.qy = 1 - .3 * u; p.qx = 1 + .24 * u; p.lr = -d * .9 * u; p.ls = 1 + .1 * u; break; }
    case 'hurt': p.br = -.28 * Math.max(0, 1 - t / 24); p.bx = -6; p.lr = -.45; p.qx = 1.05; p.qy = .94; break;
    case 'air': p.br = -clamp(t * .09, 0, 1.45); p.lr = -.5; break;
    case 'down': case 'dead': p.br = -1.5; p.by = 12; p.lr = -.3; p.ls = .9; p.qy = .9; break;
    case 'getup': p.br = -1.5 * Math.max(0, 1 - t / 14); p.qy = t > 14 ? .85 : 1; break;
    case 'win': { const k = Math.abs(Math.sin(T * .11)); Object.assign(p, { by: -26 * k, qy: .92 + .14 * k, qx: 1.06 - .1 * k, lr: Math.sin(T * .22) * .3, ls: 1.15 + .25 * k }); break; }
    default:
      if (e.y > 0 || e.hop) {
        const v = e.hop ? Math.cos(Math.PI * e.hop.t / e.hop.dur) : clamp(e.vy / 12, -1, 1);
        p.qy = 1 + Math.abs(v) * .1; p.qx = 1 - Math.abs(v) * .07; p.br = v * -.08; p.lr = -v * .25;
        if (e.gliding) { p.ls = 1.5; p.lf = Math.cos(T * 1.1); p.lr = 0; }
      } else if (Math.abs(e.vx) > .5) {
        if (e.running) {                    // 滑行：貼著地面，身體壓低往前傾，像布丁一樣輕輕晃
          const u = clamp(Math.abs(e.vx) / HERO.run, 0, 1), k = Math.sin(T * .45) * .025;
          p.br = .2 * u; p.bx = 3 * u; p.qy = 1 - .13 * u + k; p.qx = 1 + .13 * u - k; p.lr = (-.75 + Math.sin(T * .6) * .1) * u; p.ls = 1 + .12 * u;
        } else {
          const w = T * .3, k = Math.abs(Math.sin(w));
          p.by = -k * 6; p.br = Math.sin(w) * .07 + .04; p.qy = .95 + k * .08; p.qx = 1.04 - k * .06; p.lr = Math.sin(w) * .12;
        }
      } else {
        const k = Math.sin(T * .075);
        p.qy = 1 + k * .018; p.qx = 1 - k * .014; p.lr = Math.sin(T * .05) * .05;
      }
  }
  if (e.squash > 0) { p.qy *= 1 - .24 * e.squash; p.qx *= 1 + .2 * e.squash; }
  return p;
}

function heroFace(g, e) {          // 單位：原圖 4 倍座標，y 以原圖的布丁底部為 0
  const look = e.state === 'win' ? 0 : 34, hurt = ['hurt', 'air', 'down', 'dead'].includes(e.state);
  const mad = e.state === 'atk' || e.state === 'guard', blink = !hurt && !mad && e.age % 190 < 7;
  g.save(); g.translate(look, 72);
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK;
  g.fillStyle = 'rgba(255,110,130,.75)';
  for (const x of [-214, 206]) { g.beginPath(); g.ellipse(x, -272, 42, 18, 0, 0, 7); g.fill(); }
  for (const x of [-190, 180]) {
    const s = x < 0 ? 1 : -1;
    if (hurt) { g.lineWidth = 24; g.beginPath(); g.moveTo(x - 50 * s, -475); g.lineTo(x + 42 * s, -425); g.lineTo(x - 50 * s, -375); g.stroke(); }
    else if (blink || e.state === 'win') { g.lineWidth = 24; g.beginPath(); g.arc(x, blink ? -440 : -395, 54, blink ? .3 : Math.PI + .25, blink ? 2.84 : -.25); g.stroke(); }
    else {
      g.fillStyle = INK; g.beginPath(); g.arc(x, -421, 71, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 20, -446, 30, 0, 7); g.arc(x - 24, -395, 13, 0, 7); g.fill();
    }
    g.lineWidth = 24; g.beginPath();
    if (mad) { g.moveTo(x - 86 * s, -575); g.quadraticCurveTo(x + 10 * s, -545, x + 78 * s, -500); }
    else { g.moveTo(x - 90, x < 0 ? -527 : -546); g.quadraticCurveTo(x - 4, -574, x + 86, x < 0 ? -546 : -527); }
    g.stroke();
  }
  g.lineWidth = 17; g.beginPath();
  if (hurt) { g.ellipse(-5, -300, 34, 28, 0, 0, 7); g.fillStyle = '#7a2320'; g.fill(); g.stroke(); }
  else {
    const o = mad ? 1.25 : 1;
    const m = new Path2D(), b = -334 + 62 * o;
    m.moveTo(-76 * o, -334); m.lineTo(68 * o, -334); m.quadraticCurveTo(40 * o, b, -5, b); m.quadraticCurveTo(-50 * o, b, -76 * o, -334); m.closePath();
    g.fillStyle = '#6d211c'; g.fill(m);
    g.save(); g.clip(m); g.fillStyle = '#ff7d90'; g.beginPath(); g.ellipse(-5, b + 4 * o, 42, 24, 0, 0, 7); g.fill(); g.restore();
    g.stroke(m);
  }
  g.restore();
}

function drawHero(g, e) {
  const p = heroPose(e), min = v => Math.abs(v) < .35 ? (v < 0 ? -.35 : .35) : v;      // 轉身時不要扁成一條線
  const flip = min(p.flip);
  g.save();
  g.scale(e.face, 1);
  g.translate(p.bx, p.by);
  g.save();
  g.translate(0, -44); g.rotate(p.br); g.translate(0, 44);
  g.scale(p.qx * flip * HK, p.qy * HK);
  g.drawImage(IMG.body, -470, -797, 940, 880);
  if (flip > 0) heroFace(g, e);
  g.restore();

  // 香菜：頭頂的位置跟著身體旋轉、壓扁，甩出去時用莖連著
  const x0 = -18 * HK * p.qx * flip, y0 = -702 * HK * p.qy + 44, c = Math.cos(p.br), s = Math.sin(p.br);
  const ax = x0 * c - y0 * s, ay = x0 * s + y0 * c - 44, dir = p.br + p.lr * .6;
  const dx = p.lx + Math.sin(dir) * p.ln, dy = p.ly - Math.cos(dir) * p.ln, far = Math.hypot(dx, dy), x = ax + dx, y = ay + dy;
  if (far > 5) {
    const up = Math.min(34, far * .6);
    g.lineCap = 'round';
    for (const [w, col] of [[9.5, '#0d3f16'], [5.5, '#3fa232'], [1.8, '#93d95a']]) {
      g.beginPath(); g.moveTo(ax, ay + 3); g.quadraticCurveTo(ax + s * up + dx * .45, ay - c * up + Math.min(0, dy) * .4, x, y);
      g.lineWidth = w; g.strokeStyle = col; g.stroke();
    }
  }
  g.translate(x, y); g.rotate(p.br + p.lr);
  g.scale(HK * p.ls * p.qx * min(p.lf), HK * p.ls * p.qy);
  g.drawImage(IMG.leaves, -222, -315, 480, 370);
  g.restore();
}

/* ───── 敵人 ───── */
function limb(g, x, y, r, color) { g.beginPath(); g.ellipse(x, y, r * 1.25, r, 0, 0, 7); g.fillStyle = color; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
function eyes(g, x, y, gap, r, mode, look = 3) {
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 3;
    if (mode === 'hurt') { g.beginPath(); g.moveTo(ex - r * .8, y - r * .7); g.lineTo(ex + r * .8, y + r * .7); g.moveTo(ex + r * .8, y - r * .7); g.lineTo(ex - r * .8, y + r * .7); g.stroke(); continue; }
    if (mode === 'dizzy') { g.lineWidth = 2; g.beginPath(); for (let a = 0; a < 12; a += .4) g.lineTo(ex + Math.cos(a * s) * a * r / 12, y + Math.sin(a * s) * a * r / 12); g.stroke(); continue; }
    g.beginPath(); g.ellipse(ex, y, r, r * 1.12, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.4; g.stroke();
    g.beginPath(); g.arc(ex + look, y + 1, r * .5, 0, 7); g.fillStyle = INK; g.fill();
    g.lineWidth = 4; g.beginPath(); g.moveTo(ex - s * -r * 1.15, y - r * 1.35); g.lineTo(ex + s * -r * .95, y - r * .6); g.stroke();
  }
}

const enemyPose = e => {
  const p = { rot: 0, qx: 1, qy: 1, x: 0, y: 0, a: 0 }, t = e.t, k = e.windup ? clamp(t / e.windup, 0, 1) : 1;
  const mv = Math.abs(e.vx) > .3 ? Math.sin(e.age * .28) : 0;
  switch (e.state) {
    case 'windup': p.rot = -.34 * easeOut(k); p.qy = 1 - .1 * k; p.x = Math.sin(t * 1.6) * 1.4 * k; p.a = -k; break;
    case 'attack': p.rot = lerp(-.34, .75, clamp(t / 5, 0, 1)); p.qx = 1.06; p.a = 1; break;
    case 'recover': p.rot = .75 * Math.max(0, 1 - t / 14); p.a = Math.max(0, 1 - t / 14); break;
    case 'hurt': p.rot = -.3 + Math.sin(t * .8) * .06; p.x = t < 8 ? Math.sin(t * 2.4) * 3 : 0; break;
    case 'air': p.rot = -clamp(t * .12, 0, 1.5) * (e.spin || 1); break;
    case 'down': case 'dead': p.rot = -1.5; p.qy = .94; break;
    case 'getup': p.rot = -1.5 * Math.max(0, 1 - t / 16); break;
    case 'dizzy': p.rot = Math.sin(e.age * .12) * .14; break;
    default: p.y = -Math.abs(mv) * 5; p.rot = mv * .08; p.qy = mv ? 1 : 1 + Math.sin(e.age * .08) * .02;
  }
  if (e.hop?.h) { const v = Math.cos(Math.PI * e.hop.t / e.hop.dur); p.y = 0; p.rot = v * -.1; p.qy = 1 + Math.abs(v) * .1; p.qx = 1 - Math.abs(v) * .06; }
  if (e.squash > .02) { p.qy *= 1 - .2 * e.squash; p.qx *= 1 + .16 * e.squash; }
  return p;
};
const eyeMode = e => e.state === 'dizzy' ? 'dizzy' : ['hurt', 'air', 'down', 'dead'].includes(e.state) ? 'hurt' : 'mad';

function drawSpoon(g, e) {
  const p = enemyPose(e), step = Math.abs(e.vx) > .3 && e.y <= 0 ? Math.sin(e.age * .28) * 7 : 0;
  g.translate(p.x, p.y);
  if (e.state !== 'air' && e.state !== 'down' && e.state !== 'dead') { limb(g, -8 + step, -4, 7, '#3d5a9c'); limb(g, 9 - step, -4, 7, '#3d5a9c'); }
  g.translate(0, -8); g.rotate(p.rot); g.scale(p.qx, p.qy);
  const s = g.createLinearGradient(-26, 0, 26, 0);
  s.addColorStop(0, '#8fa3bd'); s.addColorStop(.3, '#f4f8ff'); s.addColorStop(.55, '#b9c7da'); s.addColorStop(1, '#6d7f9c');
  g.lineWidth = 4.5; g.strokeStyle = INK; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-10, 2); g.quadraticCurveTo(-4, -24, -5, -46); g.lineTo(5, -46); g.quadraticCurveTo(4, -24, 10, 2); g.quadraticCurveTo(0, 8, -10, 2); g.closePath(); g.fillStyle = s; g.fill(); g.stroke();
  g.beginPath(); g.ellipse(0, -76, 27, 34, 0, 0, 7); g.fillStyle = s; g.fill(); g.stroke();
  g.beginPath(); g.ellipse(1, -75, 20, 27, 0, 0, 7); g.fillStyle = 'rgba(70,90,125,.35)'; g.fill();
  g.beginPath(); g.ellipse(-11, -94, 4, 9, .5, 0, 7); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill();
  // 頭巾
  g.beginPath(); g.moveTo(-26, -86); g.quadraticCurveTo(0, -97, 26, -86); g.lineTo(27, -94); g.quadraticCurveTo(0, -106, -25, -95); g.closePath(); g.fillStyle = e.color || '#e2483d'; g.fill(); g.lineWidth = 3; g.stroke();
  g.beginPath(); g.moveTo(-25, -91); g.lineTo(-42, -98 + Math.sin(e.age * .2) * 3); g.lineTo(-38, -86); g.closePath(); g.fill(); g.stroke();
  eyes(g, 5, -76, 9, 6.6, eyeMode(e), 2);
  g.beginPath(); g.lineWidth = 3; if (e.state === 'attack' || e.state === 'windup') { g.ellipse(5, -60, 6, 4, 0, 0, 7); g.fillStyle = '#7a2320'; g.fill(); } else { g.moveTo(-1, -60); g.quadraticCurveTo(5, -64, 11, -60); } g.stroke();
  limb(g, 14 + p.a * 14, -36 - p.a * 6, 6, '#fff'); limb(g, -13 - p.a * 6, -34, 6, '#fff');
}

function drawChili(g, e) {
  const p = enemyPose(e), step = Math.abs(e.vx) > .3 && e.y <= 0 ? Math.sin(e.age * .3) * 6 : 0;
  g.translate(p.x, p.y);
  if (e.state !== 'air' && e.state !== 'down' && e.state !== 'dead') { limb(g, -7 + step, -4, 6.5, '#7b1f1a'); limb(g, 9 - step, -4, 6.5, '#7b1f1a'); }
  g.translate(0, -7); g.rotate(p.rot * .8); g.scale(p.qx, p.qy);
  const s = g.createLinearGradient(-24, 0, 26, 0);
  s.addColorStop(0, '#ff7a52'); s.addColorStop(.35, '#ee2f2a'); s.addColorStop(1, '#a30f20');
  g.lineWidth = 4.5; g.strokeStyle = INK; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-20, -66); g.bezierCurveTo(-30, -30, -20, -2, 4, 2); g.bezierCurveTo(20, 4, 34, -6, 40, -20 + Math.sin(e.age * .1) * 2); g.bezierCurveTo(28, -14, 24, -24, 24, -66); g.quadraticCurveTo(2, -82, -20, -66); g.closePath(); g.fillStyle = s; g.fill(); g.stroke();
  g.beginPath(); g.ellipse(-14, -46, 3.6, 13, .12, 0, 7); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill();
  g.beginPath(); g.moveTo(-23, -62); g.quadraticCurveTo(-16, -84, 2, -82); g.quadraticCurveTo(22, -84, 27, -62); g.lineTo(17, -67); g.lineTo(10, -60); g.lineTo(2, -67); g.lineTo(-7, -60); g.lineTo(-14, -67); g.closePath(); g.fillStyle = '#4faa35'; g.fill(); g.lineWidth = 3.5; g.stroke();
  g.beginPath(); g.moveTo(-1, -81); g.quadraticCurveTo(-3, -96, -13, -98); g.lineTo(-7, -103); g.quadraticCurveTo(6, -98, 6, -81); g.closePath(); g.fillStyle = '#3b8a2a'; g.fill(); g.stroke();
  eyes(g, 5, -46, 9.5, 7, eyeMode(e), 2.4);
  g.beginPath(); g.lineWidth = 3;
  if (e.state === 'windup' || e.state === 'attack') { g.ellipse(9, -28, 7, 6, 0, 0, 7); g.fillStyle = e.state === 'windup' ? '#ffd23e' : '#7a1010'; g.fill(); } else { g.moveTo(1, -29); g.lineTo(6, -32); g.lineTo(11, -28); g.lineTo(16, -31); }
  g.stroke();
}

const SPIKES = Array.from({ length: 22 }, (_, i) => i / 22 * Math.PI * 2);
function drawDurian(g, e) {
  const boss = e.kind === 'boss', p = enemyPose(e), roll = e.state === 'attack' && e.atk === 'roll', step = Math.abs(e.vx) > .3 && e.y <= 0 && !roll ? Math.sin(e.age * .2) * 8 : 0;
  const S = boss ? 1.42 : 1.05;
  g.scale(S, S); g.translate(p.x, p.y);
  if (roll) { g.translate(0, -44); g.rotate(e.t * .4); g.translate(0, 44); }
  else if (!['air', 'down', 'dead'].includes(e.state)) { limb(g, -18 + step, -5, 10, '#6b4a22'); limb(g, 18 - step, -5, 10, '#6b4a22'); }
  if (!roll) { g.translate(0, -44); g.rotate(e.atk === 'roll' || e.atk === 'jump' ? p.rot * .4 : p.rot * .7); g.translate(0, 44); g.scale(p.qx, p.qy); }
  g.lineWidth = 4.2 / S * 1.1; g.strokeStyle = INK; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-6, -84); g.quadraticCurveTo(-8, -98, -4, -104); g.lineTo(8, -103); g.quadraticCurveTo(6, -94, 7, -84); g.closePath(); g.fillStyle = '#8a6532'; g.fill(); g.stroke();
  const c = g.createRadialGradient(-14, -62, 6, 0, -46, 56);
  c.addColorStop(0, '#e9e070'); c.addColorStop(.55, '#a9b53a'); c.addColorStop(1, '#5e7722');
  g.beginPath();
  SPIKES.forEach((a, i) => {
    const r = 1.21, b = a + Math.PI / 22, x = Math.cos(a) * 41 * r, y = -46 + Math.sin(a) * 40 * r;
    i ? g.lineTo(x, y) : g.moveTo(x, y); g.lineTo(Math.cos(b) * 40, -46 + Math.sin(b) * 39);
  });
  g.closePath(); g.fillStyle = c; g.fill(); g.stroke();
  g.lineWidth = 2; g.strokeStyle = 'rgba(50,66,10,.75)'; g.beginPath();
  for (const [x, y] of [[-26, -68], [-8, -76], [12, -74], [28, -62], [-32, -48], [-24, -26], [-6, -16], [14, -16], [30, -30], [-14, -62]]) { g.moveTo(x - 6, y + 4); g.lineTo(x, y - 5); g.lineTo(x + 6, y + 4); }
  g.stroke(); g.strokeStyle = INK;
  if (boss) {
    g.lineWidth = 3; g.beginPath(); g.moveTo(-20, -84); g.lineTo(-25, -110); g.lineTo(-11, -98); g.lineTo(0, -116); g.lineTo(11, -98); g.lineTo(25, -110); g.lineTo(20, -84); g.quadraticCurveTo(0, -78, -20, -84); g.closePath(); g.fillStyle = '#ffce3a'; g.fill(); g.stroke();
    g.fillStyle = '#e2483d'; g.beginPath(); g.arc(0, -92, 4, 0, 7); g.fill(); g.stroke();
  }
  eyes(g, 8, -50, 12, 8.4, eyeMode(e), 3);
  g.lineWidth = 3.4; g.beginPath(); g.moveTo(-6, -30); g.quadraticCurveTo(8, e.state === 'windup' ? -22 : -36, 22, -30);
  if (e.state === 'windup' || e.state === 'attack') { g.lineTo(18, -23); g.lineTo(-2, -23); g.closePath(); g.fillStyle = '#fff'; g.fill(); }
  g.stroke();
  if (!roll) { limb(g, 40 + p.a * 10, -34 - (e.atk === 'slam' ? Math.max(0, -p.a) * 56 : 0), 11, '#8a6532'); limb(g, -40 - p.a * 6, -34 - (e.atk === 'slam' ? Math.max(0, -p.a) * 50 : 0), 11, '#8a6532'); }
}
const DRAW = { spoon: drawSpoon, chili: drawChili, durian: drawDurian, boss: drawDurian };

/* ───── 夜市背景 ───── */
const Bg = {
  layers: {}, scale: 0,
  make(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * this.scale); c.height = Math.ceil(h * this.scale);
    const g = c.getContext('2d'); g.scale(c.width / w, c.height / h); fn(g, w, h);
    return { c, w, h };
  },
  build(scale) {
    if (Math.abs(scale - this.scale) < .01) return;
    this.scale = scale;
    let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    this.layers.sky = this.make(VW, 440, g => {
      const s = g.createLinearGradient(0, 0, 0, 410);
      s.addColorStop(0, '#1a1440'); s.addColorStop(.5, '#4b2766'); s.addColorStop(.82, '#b0486c'); s.addColorStop(1, '#f08a5a');
      g.fillStyle = s; g.fillRect(0, 0, VW, 440);
      for (let i = 0; i < 150; i++) { g.globalAlpha = .3 + R() * .6; g.fillStyle = '#fff'; g.beginPath(); g.arc(R() * VW, R() * 230, .5 + R() * 1.1, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      g.translate(440, 40);
      const m = g.createRadialGradient(720, 92, 20, 720, 92, 130); m.addColorStop(0, 'rgba(255,236,180,.5)'); m.addColorStop(1, 'rgba(255,236,180,0)');
      g.fillStyle = m; g.fillRect(580, -40, 280, 270);
      g.fillStyle = '#ffeebb'; g.beginPath(); g.arc(720, 92, 33, 0, 7); g.fill();
      g.fillStyle = 'rgba(226,190,120,.5)'; for (const [x, y, r] of [[710, 84, 7], [731, 100, 5], [726, 78, 3]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    });
    this.layers.city = this.make(1200, 260, (g, w, h) => {
      for (const [col, lo, hi, win] of [['#4a2a63', 90, 180, .25], ['#35204f', 50, 130, .5]]) {
        for (let x = 0; x < w;) {
          const bw = Math.min(44 + R() * 60, w - x), bh = lo + R() * (hi - lo);
          g.fillStyle = col; g.fillRect(x, h - bh, bw + 1, bh);
          if (R() < .4) g.fillRect(x + bw / 2 - 1.5, h - bh - 18, 3, 18);
          g.fillStyle = '#ffd98a';
          for (let wy = h - bh + 10; wy < h - 8; wy += 13) for (let wx = x + 7; wx < x + bw - 8; wx += 11) if (R() < win) { g.globalAlpha = .25 + R() * .5; g.fillRect(wx, wy, 5, 7); }
          g.globalAlpha = 1; x += bw;
        }
      }
    });
    this.layers.stalls = this.make(1500, 300, (g, w, h) => this.stalls(g, w, h, R));
    this.layers.ground = this.make(1120, VH - GROUND, (g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#4d3a56'); s.addColorStop(.35, '#5d4660'); s.addColorStop(1, '#382a46');
      g.fillStyle = s; g.fillRect(0, 0, w, h);
      g.fillStyle = '#7a5f72'; g.fillRect(0, 0, w, 7); g.fillStyle = '#2b1f38'; g.fillRect(0, 7, w, 3);
      for (let i = 0; i < 900; i++) { g.fillStyle = R() < .5 ? 'rgba(255,220,200,.07)' : 'rgba(20,8,30,.14)'; g.fillRect(R() * w, 14 + R() * h, 2 + R() * 5, 1.4); }
      for (let i = 0; i < 6; i++) { const x = 90 + i * 175, y = 40 + R() * 390; g.fillStyle = 'rgba(255,160,110,.09)'; g.beginPath(); g.ellipse(x, y, 50 + R() * 30, 8 + R() * 5, 0, 0, 7); g.fill(); }
      for (let y = 26, d = 17; y < h; y += d, d *= 1.27) { g.fillStyle = 'rgba(22,10,34,.2)'; g.fillRect(0, y, w, 1 + d * .035); }   // 越近越寬的磚縫，看得出遠近
      g.fillStyle = 'rgba(255,238,210,.13)';                                     // 戰線分隔
      for (const [y, d] of [[124, 3], [300, 5.5]]) for (let x = 10; x < w; x += 70) g.fillRect(x, y, 38, d);
      g.strokeStyle = 'rgba(25,14,35,.6)'; g.lineWidth = 2.5; g.fillStyle = 'rgba(35,22,48,.5)';
      g.translate(0, 94); g.beginPath(); g.ellipse(610, 106, 34, 11, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); for (let i = -2; i < 3; i++) { g.moveTo(610 + i * 11 - 4, 99); g.lineTo(610 + i * 11 + 4, 113); } g.stroke();
    });
    this.layers.vig = this.make(W, H, g => {
      const v = g.createRadialGradient(W / 2, H * .55, 300, W / 2, H * .55, 640); v.addColorStop(0, 'rgba(15,5,30,0)'); v.addColorStop(1, 'rgba(15,5,30,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      const t = g.createLinearGradient(0, 0, 0, 90); t.addColorStop(0, 'rgba(15,5,30,.5)'); t.addColorStop(1, 'rgba(15,5,30,0)'); g.fillStyle = t; g.fillRect(0, 0, W, 90);
    });
  },
  stalls(g, w, h, R) {
    const list = [['臭豆腐', '#d9483b', '#fff1d6'], ['珍珠奶茶', '#3f8f7f', '#f4efe2'], ['鹽酥雞', '#e08a2c', '#fff4dc'], ['射氣球', '#5a63c4', '#f1eefc'], ['蚵仔煎', '#c4437c', '#ffeef4']];
    g.fillStyle = '#2a1a3b'; g.fillRect(0, 150, w, 150);
    list.forEach(([name, c1, c2], i) => {
      const x = i * 300 + 20, bw = 260, top = 118;
      const lit = g.createLinearGradient(0, top, 0, h); lit.addColorStop(0, '#ffcf7d'); lit.addColorStop(.6, '#d9804a'); lit.addColorStop(1, '#7c3c3f');
      g.fillStyle = lit; g.fillRect(x + 8, top, bw - 16, h - top);
      // 棚內的東西
      if (i === 1) for (let k = 0; k < 6; k++) { const cx = x + 40 + k * 36; g.fillStyle = ['#c98a55', '#e6bfd0', '#9dbf6a'][k % 3]; g.beginPath(); g.moveTo(cx - 9, 190); g.lineTo(cx + 9, 190); g.lineTo(cx + 6, 222); g.lineTo(cx - 6, 222); g.fill(); g.fillStyle = '#3a2020'; for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(cx - 4 + q * 2.2, 218 - q % 2 * 4, 1.8, 0, 7); g.fill(); } g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx + 1, 190); g.lineTo(cx + 5, 176); g.stroke(); }
      else if (i === 3) for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) { const cx = x + 34 + k * 24, cy = 172 + r * 23; g.fillStyle = ['#ff6b6b', '#ffd23e', '#5ec46b', '#5aa9ff', '#d97bff'][(k + r * 2) % 5]; g.beginPath(); g.ellipse(cx, cy, 9, 10.5, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(cx - 3, cy - 4, 2, 3.2, .5, 0, 7); g.fill(); }
      else {
        g.fillStyle = 'rgba(72,30,62,.62)'; g.beginPath(); g.arc(x + 128, 186, 17, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 128, 226, 30, 26, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,245,225,.75)'; g.beginPath(); g.ellipse(x + 128, 171, 16, 8, 0, 0, 7); g.fill();
        for (let k = 0; k < 5; k++) { g.fillStyle = ['#c9893f', '#e0a64e', '#a8652c'][k % 3]; rr(g, x + 32 + k * 14 + (k > 2 ? 90 : 0), 208 - k % 2 * 5, 13, 16, 3); g.fill(); }
      }
      g.fillStyle = '#6b3428'; g.fillRect(x, 224, bw, h - 224); g.fillStyle = '#9a5038'; g.fillRect(x - 4, 220, bw + 8, 10);
      g.fillStyle = 'rgba(0,0,0,.16)'; for (let k = 1; k < 6; k++) g.fillRect(x + k * 43, 230, 2.5, h - 230);
      rr(g, x + 66, 240, 128, 38, 5); g.fillStyle = c2; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2a1520'; g.stroke(); text(g, name, x + 130, 260, name.length > 3 ? 25 : 28, c1);
      g.fillStyle = '#3b2030'; g.fillRect(x + 2, top - 10, 7, h - top + 10); g.fillRect(x + bw - 9, top - 10, 7, h - top + 10);
      const n = 10, sw = (bw + 24) / n;                                         // 條紋棚
      for (let k = 0; k < n; k++) { const ax = x - 12 + k * sw; g.fillStyle = k % 2 ? c2 : c1; g.beginPath(); g.moveTo(x + 6 + k * (bw - 12) / n, 92); g.lineTo(x + 6 + (k + 1) * (bw - 12) / n, 92); g.lineTo(ax + sw, 140); g.arc(ax + sw / 2, 140, sw / 2, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = 'rgba(42,21,32,.55)'; g.lineWidth = 2; g.stroke(); }
    });
    // 燈籠串
    g.strokeStyle = '#1d1028'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const x = i * 300; g.beginPath(); g.moveTo(x, 34); g.quadraticCurveTo(x + 150, 92, x + 300, 34); g.stroke(); }
    for (let i = 0; i < 6; i++) for (const u of i < 5 ? [0, .25, .5, .75] : [0]) {   // 多畫一顆，接縫才看不出來
      const x = (i + u) * 300 + 8, y = 34 + 2 * u * (1 - u) * 58 + 16;
      const l = g.createRadialGradient(x, y, 2, x, y, 40); l.addColorStop(0, 'rgba(255,170,80,.5)'); l.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = l; g.fillRect(x - 40, y - 40, 80, 80);
      const b = g.createRadialGradient(x - 3, y - 3, 1, x, y, 16); b.addColorStop(0, '#ffe9a0'); b.addColorStop(.5, '#ff7a3d'); b.addColorStop(1, '#d32d2a');
      g.fillStyle = b; g.beginPath(); g.ellipse(x, y, 14, 12, 0, 0, 7); g.fill(); g.fillStyle = '#6b3416'; g.fillRect(x - 5, y - 14, 10, 3.5); g.fillRect(x - 5, y + 10.5, 10, 3.5); g.fillStyle = '#ffce3a'; g.fillRect(x - 1, y + 14, 2, 8);
    }
  },
  tile(g, l, off, y) {                   // 對齊實際像素，接縫才不會出現細線
    const snap = v => Math.round(v * this.scale) / this.scale;
    for (let x = -(((off % l.w) + l.w) % l.w); x < VW; x += l.w) { const a = snap(x); g.drawImage(l.c, a, y, snap(x + l.w) - a, l.h); }
  },
  draw(g, cam, t) {
    const L = this.layers;
    g.drawImage(L.sky.c, 0, 0, VW, 440);
    this.tile(g, L.city, cam * .25, 88);
    this.tile(g, L.stalls, cam, GROUND - 296);
    this.tile(g, L.ground, cam, GROUND);
    // 攤位光暈微微閃動
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = Math.floor(cam / 300); i <= (cam + VW) / 300; i++) {
      const x = i * 300 + 150 - cam, a = .13 + Math.sin(t * .05 + i * 2) * .025, r = g.createRadialGradient(x, 360, 5, x, 360, 170);
      r.addColorStop(0, `rgba(255,170,90,${a})`); r.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = r; g.save(); g.translate(0, GROUND - 126); g.scale(1, .4); g.fillRect(x - 170, 190, 340, 340); g.restore();
    }
    g.restore();
  }
};
