// Copyright 2026 caraprince
// SPDX-License-Identifier: Apache-2.0
'use strict';
// 遊戲畫面、狀態列、選單。

/* ───── 遊戲場景 ───── */
function drawWorld(g) {
  const cam = G.cam, sx = rand(-1, 1) * G.shake * .7, sy = rand(-1, 1) * G.shake * .7;
  g.save(); g.scale(ZOOM, ZOOM); g.translate(sx, sy + G.camY);
  Bg.draw(g, cam, G.time, G.camY);
  if (G.dark > 0) { G.dark--; g.fillStyle = `rgba(20,4,30,${Math.min(.6, G.dark / 30)})`; g.fillRect(-20, -20 - G.camY, VW + 40, VH + 40); }
  // 離地高度也跟著角色大小縮放，三條線看起來才會跳得一樣高
  const at = (o, fn, y = (o.y || 0) + (o.hopY || 0)) => { const s = laneScale(o.z); g.save(); g.translate(o.x - cam, groundY(o.z) - y * s); g.scale(s, s); fn(); g.restore(); };
  const h = G.hero, all = [...G.foes, ...G.items, ...G.shots, h];
  g.fillStyle = 'rgba(12,4,22,.42)';
  for (const e of all) if (!e.hero || !gHidden(e)) { const k = clamp(1 - ((e.y || 0) + (e.hopY || 0) * 1.6) / 320, .4, 1); g.beginPath(); g.ellipse(e.x - cam, groundY(e.z) + 2, (e.w || 34) * .72 * k * laneScale(e.z), 9 * k, 0, 0, 7); g.fill(); }
  for (const f of G.foes) if (f.state === 'attack' && f.atk === 'jump') { g.strokeStyle = 'rgba(255,80,60,.8)'; g.lineWidth = 4; g.beginPath(); g.ellipse(f.tx - cam, groundY(f.lane) + 2, 300, 46, 0, 0, 7); g.stroke(); }
  for (const f of G.fx) if (f.flat) drawFx(g, f, cam);
  if (h.hop || HINTS[G.hint]?.need === 'lane') { const hh = 34 * LANE_S[h.lane]; g.fillStyle = 'rgba(255,235,170,.13)'; g.fillRect(0, groundY(h.lane) - hh, VW, hh * 1.7); }
  if (G.tornado) for (const d of [-1, 1]) all.push({ z: G.tornado.z + d * .3, paint: () => at({ x: G.tornado.x, z: G.tornado.z }, () => drawTornado(g, G.tornado, d)) });
  if (G.storm) { all.push({ z: -1, paint: () => drawBlizzard(g, G.storm, cam, 0) }); all.push({ z: 9, paint: () => drawBlizzard(g, G.storm, cam, 1) }); }
  if (h.who === 'egg') wScene(g, all, at);
  if (h.who === 'garlic') gScene(g, all, at);
  if (h.state === 'atk' && h.move === 'pogo' && h.sting > .3 && h.vy < 2) all.push({ z: h.z + .01, paint: () => at(h, () => drawStab(g, h)) });
  if (h.state === 'atk' && h.move === 'twister' && h.t >= MOVES.twister.act[0] && h.t < 58) all.push({ z: h.z + .01, paint: () => at(h, () => drawJet(g, h)) });
  all.sort((a, b) => a.z - b.z || (a.hero ? 1 : 0) - (b.hero ? 1 : 0));
  for (const e of all) {
    if (e.paint) { e.paint(); continue; }
    if (e.hero) { if (e.inv > 0 && e.state === 'free' && !e.hop && G.time % 6 < 3) continue; at(e, () => { if (e.state === 'atk' && (e.move === 'tornado' || e.move === 'storm')) { aura(g, e); } drawHero(g, e); }); }
    else if (e.d) at(e, () => {
      if (e.state === 'dead' && G.time % 6 < 3) return;
      const jit = G.stop > 0 && e.flash > 0 ? (G.time % 2 ? 3 : -3) : 0;
      g.translate(jit, 0); g.save(); g.scale(e.face, 1);
      const white = e.flash > 2 ? .6 : e.state === 'windup' && e.t > e.windup - 14 && G.time % 6 < 3 ? .32 : 0;
      const see = (e.kind === 'boss' || e.size > 1) && h.z < e.z - .3 && Math.abs(h.x - e.x) < e.w * .8 ? .55 : 1;      // 主角在大塊頭後面時，把它畫成半透明才看得到主角
      if (white || see < 1) drawWhite(g, e, white, see); else drawFoe(g, e);
      g.restore();
      if (e.state === 'dizzy') for (let i = 0; i < 3; i++) { const a = e.age * .1 + i * 2.1; star(g, Math.cos(a) * (e.kind === 'boss' ? 90 : 28 * e.size), -e.h * (e.kind === 'boss' ? 1.2 : 1) - 12 + Math.sin(a) * 7, 7, '#ffe14a'); }
      if (e.kind !== 'boss' && e.hp > 0 && e.hp < e.hpMax && e.y <= 0) { g.fillStyle = INK; rr(g, -25, -e.h - 14, 50, 7, 3.5); g.fill(); g.fillStyle = '#ff6a4d'; rr(g, -23.5, -e.h - 12.5, 47 * e.hp / e.hpMax, 4, 2); g.fill(); }
    });
    else at(e, () => drawThing(g, e));
  }
  for (const f of G.fx) if (!f.flat) drawFx(g, f, cam);
  g.restore();
  g.drawImage(Bg.layers.vig.c, 0, 0, W, H);
  if (G.flash > 0) { g.fillStyle = `rgba(255,250,230,${G.flash * .06})`; g.fillRect(0, 0, W, H); }
}
// 閃白：先畫在小畫布上，蓋一層白色再貼回來。canvas 的 filter 很慢，敵人一多就會卡，舊的 Safari 也不支援
const WHITE = { foe: { size: 420, k: 1.6, c: null }, big: { size: 640, k: 1.4, c: null }, boss: { size: 1240, k: .9, c: null } };      // 大塊頭用自己的畫布
function drawWhite(g, e, a, see = 1) {
  const box = e.kind === 'boss' ? WHITE.boss : e.size > 1 ? WHITE.big : WHITE.foe, { size, k } = box, c = box.c ||= Object.assign(document.createElement('canvas'), { width: size * k, height: size * k }), o = c.getContext('2d');
  o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, c.width, c.height);
  o.save(); o.scale(k, k); o.translate(size / 2, size * .7); drawFoe(o, e); o.restore();
  o.globalCompositeOperation = 'source-atop'; o.fillStyle = `rgba(255,255,255,${a})`; o.fillRect(0, 0, c.width, c.height);
  g.globalAlpha *= see; g.drawImage(c, -size / 2, -size * .7, size, size);
}
function aura(g, e) { const r = 80 + Math.sin(e.age * .4) * 8, a = g.createRadialGradient(0, -110, 5, 0, -110, r * 1.6); a.addColorStop(0, 'rgba(225,240,120,.85)'); a.addColorStop(1, 'rgba(120,200,70,0)'); g.fillStyle = a; g.fillRect(-r * 1.6, -110 - r * 1.6, r * 3.2, r * 3.2); }
function star(g, x, y, r, color, rot = 0) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, q = i % 2 ? r * .36 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = color; g.fill(); }
function leafShape(g, r, c) { g.drawImage(IMG.leaves, -r * 1.3, -r, r * 2.6, r * 2); }
function drawThing(g, s) {
  if (s.kind === 'fire') {
    g.translate(0, -16); g.scale(Math.sign(s.vx), 1); const w = Math.sin(s.age * .9) * 3;
    for (const [r, c] of [[19, '#ff5a2a'], [13, '#ffb13b'], [7, '#fff3b0']]) { g.beginPath(); g.moveTo(-r * 2 - w, 0); g.quadraticCurveTo(-r * .4, -r * 1.3, r * .6, -r * .7); g.arc(r * .2, 0, r * .95, -.9, .9); g.quadraticCurveTo(-r * .4, r * 1.3, -r * 2 - w, 0); g.fillStyle = c; g.fill(); }
    return;
  }
  if (s.kind === 'disc') { drawDisc(g, s); return; }
  if (s.kind === 'wave') { drawWave(g, s); return; }
  if (s.kind === 'clove') { const d = Math.sign(s.vx); gLines(g, -d * 70, -d * 14, [-22, -14, -6], .7); drawClove(g, 0, -15, s.age * 1.1 * d, 1.1); return; }
  if (s.kind === 'leaf') { g.translate(0, -26); g.rotate(s.age * .55 * Math.sign(s.vx)); leafShape(g, 27); return; }
  if (s.life < 180 && s.age % 8 < 4) return;
  g.translate(0, -4 - Math.abs(Math.sin(s.age * .08)) * 6);
  if (s.kind === 'pudding') {
    g.lineWidth = 3; g.strokeStyle = INK; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-13, -26); g.lineTo(13, -26); g.lineTo(19, 0); g.quadraticCurveTo(0, 6, -19, 0); g.closePath(); g.fillStyle = '#ffdc8a'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-14, -26); g.quadraticCurveTo(0, -32, 14, -26); g.lineTo(16, -15); g.quadraticCurveTo(10, -10, 6, -16); g.quadraticCurveTo(0, -8, -6, -16); g.quadraticCurveTo(-11, -10, -16, -15); g.closePath(); g.fillStyle = '#a5532a'; g.fill(); g.stroke();
  } else { g.translate(0, -16); leafShape(g, 20); }
}
// 香菜龍捲風：下寬上窄，從地面大範圍往上集中。side -1 是主角後面那半圈，1 是前面那半圈
function drawTornado(g, s, side) {
  const N = 24, up = easeOut(Math.min(1, s.t / 18)), T = s.t, top = 1000 * up, sway = y => Math.sin(T * .13 + y * .009) * y * .035;
  g.save(); g.globalAlpha = Math.min(1, s.t / 6, (s.life - s.t) / 14);
  const at = i => { const y = top * (i / N) ** 1.45, r = tornadoR(y); return { x: sway(y), y: -y, r, deep: r * (.2 + .3 * (r / 440)) }; };      // 靠近地面的地方轉彎大，圈數排密一點
  if (side < 0) {                                // 半透明的風柱，邊緣就是指數曲線
    const edge = d => { for (let j = 0; j <= 60; j++) { const y = top * ((d < 0 ? j : 60 - j) / 60) ** 1.6; g.lineTo(sway(y) + d * tornadoR(y), -y); } };
    const tint = (a0, a1) => { const c = g.createLinearGradient(0, 0, 0, -Math.max(1, top)); c.addColorStop(0, `rgba(150,215,90,${a0})`); c.addColorStop(.1, `rgba(140,205,80,${a1})`); c.addColorStop(1, `rgba(120,190,70,${a1})`); return c; };
    g.beginPath(); edge(-1); edge(1); g.closePath(); g.fillStyle = tint(0, .32); g.fill();
    g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = tint(0, .55); for (const d of [-1, 1]) { g.beginPath(); edge(d); g.stroke(); }
  }
  g.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const p = at(i), turn = T * (.16 + .16 * i / N) + i * 1.3, n = Math.round(3 + p.r / 62);
    g.lineWidth = 8 + p.r * .016; g.strokeStyle = i % 2 ? 'rgba(232,255,190,.4)' : 'rgba(95,175,60,.5)';
    if (i) for (const o of [0, Math.PI]) {              // 兩道風痕，只畫這半圈看得到的部分
      const m = (turn + o) % (Math.PI * 2), lo = side < 0 ? Math.PI : 0;
      for (const w of [0, Math.PI * 2]) { const b0 = Math.max(lo, m - 1.2 + w), b1 = Math.min(lo + Math.PI, m + w); if (b1 > b0) { g.beginPath(); g.ellipse(p.x, p.y, p.r, p.deep, 0, b0, b1); g.stroke(); } }
    }
    for (let k = 0; k < n; k++) {
      const a = turn + k * Math.PI * 2 / n, d = Math.sin(a), out = 1 + Math.sin(k * 5 + i) * .03;
      if (d * side < 0) continue;
      g.save(); g.translate(p.x + Math.cos(a) * p.r * out, p.y + d * p.deep * out); g.rotate(a * 1.4 + i + k); leafShape(g, (16 + p.r * .03) * (1 + d * .25)); g.restore();
    }
  }
  g.restore();
}
// 香菜風暴：整個畫面的香菜暴風雪。front 0 畫在角色後面，1 畫在前面。每片葉子的位置只由編號和時間決定
function drawBlizzard(g, s, cam, front) {
  const T = s.t, a = Math.min(1, T / 12, (s.life - T) / 16), top = -G.camY, r01 = i => { const v = Math.sin(i * 127.1 + front * 311.7) * 43758.5453; return v - Math.floor(v); }, wrap = (v, n) => ((v % n) + n) % n;
  g.save(); g.translate(0, top); g.globalAlpha = a;
  if (!front) { const c = g.createLinearGradient(0, 0, 0, VH); c.addColorStop(0, 'rgba(205,250,150,.4)'); c.addColorStop(1, 'rgba(110,190,70,.3)'); g.fillStyle = c; g.fillRect(-20, -20, VW + 40, VH + 40); }
  g.lineCap = 'round';
  for (let i = 0; i < 34; i++) {                  // 風：一道道往前斜下方吹的彎線
    const len = 160 + r01(i) * 280, x = wrap(r01(i + 50) * 2200 + s.dir * T * (34 + 16 * r01(i + 90)), VW + 700) - 350, y = wrap(r01(i + 130) * VH + T * 5, VH + 80) - 40, bow = Math.sin(T * .08 + i) * 22;
    g.lineWidth = 2 + r01(i + 170) * (front ? 5 : 3); g.strokeStyle = i % 3 ? 'rgba(245,255,228,.34)' : 'rgba(150,215,95,.4)';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - s.dir * len * .5, y - len * .1 + bow, x - s.dir * len, y - len * .22); g.stroke();
  }
  const N = front ? 105 : 150;
  for (let i = 0; i < N; i++) {                   // 葉子：越靠近鏡頭越大越快
    const d = r01(i + 7), r = front ? 15 + d * d * 34 : 8 + d * 12, v = front ? 17 + d * 17 : 10 + d * 8;
    const x = wrap(r01(i + 211) * 2600 + s.dir * T * v + Math.sin(T * .09 + i) * 26, VW + 200) - 100, y = wrap(r01(i + 401) * 1500 + T * v * .34 + Math.sin(T * .13 + i * 2) * 20, VH + 160) - 80;
    g.save(); g.translate(x, y); g.rotate(T * (.09 + .12 * r01(i + 601)) * (i % 2 ? 1 : -1) + i); g.scale(1, .55 + .45 * Math.cos(T * .16 + i)); leafShape(g, r); g.restore();
  }
  for (let i = 0; i < 130; i++) {                  // 像雪一樣的碎葉
    const d = r01(i + 801), v = 12 + d * 16, x = wrap(r01(i + 901) * 2400 + s.dir * T * v, VW + 40) - 20, y = wrap(r01(i + 1001) * 1300 + T * v * .42, VH + 40) - 20;
    g.fillStyle = i % 3 ? '#eaffcf' : '#8fd45a'; g.beginPath(); g.ellipse(x, y, 3 + d * 4, 2 + d * 2, T * .2 + i, 0, 7); g.fill();
  }
  g.restore();
}
// 蜻蜓點水的下刺：尖端前面一層層圓弧的衝擊波，身體兩側往上拖的風痕
function drawStab(g, h) {
  const k = clamp((h.sting - .3) / .5, 0, 1) * clamp((2 - h.vy) / 5, 0, 1) * clamp(h.y / 60, 0, 1), T = h.age, tip = 66;
  g.save(); g.lineCap = g.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    const u = (T * .09 + i / 3) % 1, w = 13 + u * 44, up = 26 + u * 80, y = tip + 13 - u * 26;
    g.globalAlpha = k * Math.sin(Math.PI * (u * .85 + .15)); g.lineWidth = 9 - u * 5; g.strokeStyle = i % 2 ? '#fffbe0' : '#c9f59a';
    g.beginPath(); g.moveTo(-w, y - up); g.bezierCurveTo(-w * .75, y - up * .3, -w * .38, y, 0, y); g.bezierCurveTo(w * .38, y, w * .75, y - up * .3, w, y - up); g.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const u = (T * .11 + i * .37) % 1, x = (i % 2 ? 1 : -1) * (40 + (i >> 1) * 13), y = 20 - u * 150;
    g.globalAlpha = k * Math.sin(Math.PI * u) * .6; g.lineWidth = 4 - (i >> 1); g.strokeStyle = '#f3ffd9'; g.beginPath(); g.moveTo(x * .8, y); g.lineTo(x, y - 46 - 14 * (i % 3)); g.stroke();
  }
  g.restore();
}
// 香菜龍捲砲：橫躺的細長龍捲風
function drawJet(g, h) {
  const far = jetReach(h) / laneScale(h.z), T = h.t, step = 32, R = d => 13 + 27 * Math.min(1, d / 620);
  g.save(); g.scale(h.face, 1); g.translate(60, -56); g.globalAlpha = clamp((58 - T) / 8, 0, 1); g.lineCap = 'round';
  const y = d => Math.sin(d * .012 - T * .4) * 5 * Math.min(1, d / 200);
  g.beginPath(); for (let d = 0; d <= far; d += step) g.lineTo(d, y(d) - R(d)); g.lineTo(far + 46, y(far)); for (let d = far - far % step; d >= 0; d -= step) g.lineTo(d, y(d) + R(d)); g.closePath();
  g.fillStyle = 'rgba(120,190,70,.38)'; g.fill();
  for (const side of [-1, 1]) for (let i = 0, d = 0; d <= far; i++, d += step) {
    const r = R(d), a = T * .55 - i * .75;
    g.lineWidth = 7; g.strokeStyle = i % 2 ? 'rgba(232,255,190,.55)' : 'rgba(95,175,60,.6)';
    if (side > 0) { g.beginPath(); g.ellipse(d, y(d), r * .3, r, 0, -Math.PI / 2, Math.PI / 2); g.stroke(); }
    for (const b of [a, a + Math.PI]) if (Math.cos(b) * side > 0) { g.save(); g.translate(d + (T * 9) % step, y(d) + Math.sin(b) * r); g.rotate(b + i); leafShape(g, (11 + 7 * Math.min(1, d / 500)) * (1 + .2 * side)); g.restore(); }
  }
  g.restore();
}
function drawFx(g, f, cam) {
  const k = f.t / f.life, o = f.follow || f, y = f.y + (f.follow ? f.follow.y : 0);
  const s = laneScale(o.z);
  g.save(); g.translate((f.follow ? f.follow.x : f.x) - cam, groundY(o.z) - y * s); g.scale(s, s); g.globalAlpha = 1 - k * k;
  switch (f.type) {
    case 'dot': if (f.leaf) { g.rotate(f.t * .3 + f.r); g.fillStyle = f.color; g.beginPath(); g.ellipse(0, 0, f.r * 1.7, f.r * .8, 0, 0, 7); g.fill(); } else { g.fillStyle = f.color; g.beginPath(); g.arc(0, 0, f.r * (1 - k * .6), 0, 7); g.fill(); } break;
    case 'puff': g.fillStyle = 'rgba(255,236,215,.6)'; for (const [a, b] of [[-.7, 0], [.6, -.2], [0, -.6]]) { g.beginPath(); g.arc(a * f.r * (1 + k), b * f.r * (1 + k), f.r * (.45 + k * .5), 0, 7); g.fill(); } break;
    case 'ring': g.strokeStyle = f.color; g.lineWidth = 7 * (1 - k); g.beginPath(); g.ellipse(0, 0, f.r * easeOut(k), f.r * .2 * easeOut(k), 0, 0, 7); g.stroke(); break;
    case 'ghost': g.globalAlpha = (f.a || .35) * (1 - k); drawGhost(g, f); break;
    case 'smear': g.globalAlpha = (1 - k) * .5; g.fillStyle = '#c9752f'; g.beginPath(); g.ellipse(0, 1, f.r, 6 * (1 - k * .6), 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,225,160,.6)'; g.beginPath(); g.ellipse(0, -1, f.r * .7, 2 * (1 - k), 0, 0, 7); g.fill(); break;
    case 'star': star(g, 0, 0, f.r * (.6 + easeOut(k) * .6), f.color, f.rot); star(g, 0, 0, f.r * .55 * (1 - k), '#fff', f.rot + .5); break;
    case 'num': text(g, f.s, 0, 0, f.big ? 44 : 31, f.big ? '#ffd23e' : '#fff', { line: 5 }); break;
    case 'word': { const p = Math.min(1, f.t / 5); g.scale(1.5 - p * .5, 1.5 - p * .5); text(g, f.s, 0, 0, f.size || 36, f.color, { line: 6 }); break; }
    case 'stab': {                               // 戳中：一道往下穿過去的光，加上往外散開的圈
      g.rotate(f.rot || 0); const q = easeOut(k), w = 15 * (1 - k), len = 45 + 55 * q;
      for (const [m, c] of [[1, '#c9f59a'], [.5, '#fffbe0']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, -46); g.quadraticCurveTo(w * m * 1.6, len * .3, 0, len); g.quadraticCurveTo(-w * m * 1.6, len * .3, 0, -46); g.fill(); }
      g.strokeStyle = '#eaffb8'; g.lineWidth = 6 * (1 - k); g.beginPath(); g.ellipse(0, 0, 24 + 50 * q, 7 + 13 * q, 0, 0, 7); g.stroke(); break;
    }
    case 'wave': {
      const r = 130 + f.r * easeOut(k); g.globalAlpha = (1 - k) * .9;
      for (const d of [-1, 1]) { g.save(); g.scale(d, 1); g.beginPath(); g.moveTo(r - 150, 6); g.quadraticCurveTo(r - 60, -10, r - 34, -70 * (1 - k * .5)); g.quadraticCurveTo(r + 6, -84 * (1 - k * .5), r + 12, -40); g.quadraticCurveTo(r - 8, -46, r + 6, 6); g.closePath(); g.fillStyle = '#a5532a'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#ffcf7d'; g.stroke(); g.restore(); }
      break;
    }
    case 'arc': {
      const [ax, ay, r, a0, a1] = f.arc, q = easeOut(Math.min(1, f.t / 5)); let s0 = f.rev ? a1 : a0, s1 = lerp(s0, f.rev ? a0 : a1, q);
      if (s0 > s1) [s0, s1] = [s1, s0];
      g.scale(f.face, 1); g.translate(ax, -ay); g.globalAlpha = (1 - k) * .85;
      g.beginPath(); g.arc(0, 0, r - 4, s0, s1);      // 中間厚、兩端慢慢變薄
      for (let i = 19; i > 0; i--) { const a = lerp(s0, s1, i / 20), d = r - 4 - r * .32 * Math.sin(Math.PI * i / 20) ** .7; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
      g.closePath(); g.fillStyle = f.big ? '#d8f56a' : '#c9f59a'; g.fill();
    }
  }
  g.restore();
}

/* ───── 狀態列 ───── */
const HERO_NAMES = { herb: '香菜布丁', egg: '皮蛋布丁', garlic: '蒜頭布丁' }, ULTIMATE = { herb: ['後 前 下 上', '香菜風暴'], egg: ['上 下 後 前', '千年皮蛋'], garlic: ['上 下 後 前', '蒜影無閃'] };
const HUD = { hp: 1, boss: 1, pop: 0, lastCombo: 0 };
function bar(g, x, y, w, h, v, c0, c1, ghost) {
  g.fillStyle = INK; rr(g, x - 3, y - 3, w + 6, h + 6, (h + 6) / 2); g.fill(); g.fillStyle = '#4a3550'; rr(g, x, y, w, h, h / 2); g.fill();
  g.save(); rr(g, x, y, w, h, h / 2); g.clip();
  if (ghost > v) { g.fillStyle = '#fff1c4'; g.fillRect(x, y, w * ghost, h); }
  const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, c0); l.addColorStop(1, c1); g.fillStyle = l; g.fillRect(x, y, w * v, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y + 2, w * v, h * .25); g.restore();
}
function drawHud(g) {
  const h = G.hero, v = h.hp / h.hpMax;
  HUD.hp = v > HUD.hp ? v : Math.max(v, HUD.hp - .006);
  g.save(); g.beginPath(); g.arc(48, 46, 32, 0, 7); g.fillStyle = '#ffcf7d'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.clip(); g.translate(48, 82); g.scale(.62, .62); drawHero(g, { ...h, face: 1, state: ['hurt', 'air', 'down', 'dead'].includes(h.state) ? 'hurt' : 'portrait', t: 30, y: 0, vx: 0, squash: 0, hop: null, hopY: 0 }); g.restore();
  text(g, HERO_NAMES[h.who], 92, 21, 16, '#fff', { align: 'left', line: 4 });
  bar(g, 92, 34, 250, 16, v, v < .3 ? '#ff8a6a' : '#ffd98a', v < .3 ? '#e2392e' : '#f08a2c', HUD.hp);
  const ult = h.mp >= BAR * 2, mw = h.s.bars * 62, bad = h.noMp > 0 && h.noMp % 8 > 3;
  bar(g, 92, 59, mw, 10, h.mp / h.mpMax, bad ? '#ff8a8a' : ult && G.time % 20 < 10 ? '#eaffb8' : '#a5e67a', bad ? '#d33' : '#3f9a2c', 0);
  g.fillStyle = 'rgba(22,15,20,.8)'; for (let i = 1; i < h.s.bars; i++) g.fillRect(92 + i * 62 - 1.5, 59, 3, 10);      // 每一段中間的刻度
  if (ult) text(g, `${ULTIMATE[h.who][0]} ＋ ${Input.label('heavy')} ${ULTIMATE[h.who][1]}！`, 104 + mw, 65, 15, '#d8ff9a', { align: 'left', line: 4 });

  if (G.boss && G.boss.hp > 0 && G.boss.t > 0) {
    const b = clamp(G.boss.hp / G.boss.hpMax, 0, 1); HUD.boss = b > HUD.boss ? b : Math.max(b, HUD.boss - .004);
    text(g, '榴槤大王', 840, 21, 16, '#ffe08a', { align: 'right', line: 4 }); bar(g, 470, 34, 370, 16, b, '#d6e25a', '#7d9a22', HUD.boss);
  }
  if (G.practice) text(g, `練習模式　打倒 ${G.stat.ko}　最大連擊 ${G.stat.best}${h.who === 'garlic' && gLevel(h) ? `　攻速 +${gLevel(h) * 5}%` : ''}`, 24, 94, 15, '#fff3d6', { align: 'left', line: 4, weight: 700 });
  else text(g, `打倒 ${G.stat.ko}`, 24, 94, 17, '#fff3d6', { align: 'left', line: 4, weight: 700 });
  if (G.combo > 1) {
    if (G.combo !== HUD.lastCombo) HUD.pop = 1;
    HUD.pop *= .85; g.save(); g.translate(W - 118, 136); g.rotate(-.06); g.scale(1 + HUD.pop * .4, 1 + HUD.pop * .4); g.globalAlpha = Math.min(1, G.comboT / 20);
    text(g, G.combo, 0, 0, 60, G.combo >= 20 ? '#ff7a4d' : G.combo >= 10 ? '#ffd23e' : '#fff', { line: 9 });
    text(g, '連擊', 0, 40, 19, '#fff', { line: 5 }); const word = G.combo >= 40 ? '香到不行！' : G.combo >= 25 ? '超好吃！' : G.combo >= 12 ? '夠味！' : ''; if (word) text(g, word, 0, 66, 22, '#a5e67a', { line: 5 });
    g.restore();
  }
  HUD.lastCombo = G.combo;
  if (G.goT > 0 && G.goT < 400 && G.goT % 44 < 30) { g.save(); g.translate(W - 118 + Math.sin(G.goT * .2) * 7, 226); text(g, 'GO!!', -8, 0, 54, '#ffd23e', { line: 10 }); g.beginPath(); g.moveTo(66, -20); g.lineTo(96, 0); g.lineTo(66, 20); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#ffd23e'; g.fill(); g.restore(); }
  if (G.mode === 'play' && G.hint < HINTS.length && !G.boss) {
    const s = HINTS[G.hint].text(), a = Math.min(1, G.hintT / 14);
    g.save(); g.globalAlpha = a; g.font = `700 18px ${FONT}`; const w = g.measureText(s).width + 44, y = 104;
    g.fillStyle = 'rgba(22,12,30,.82)'; rr(g, W / 2 - w / 2, y - 19, w, 38, 19); g.fill(); text(g, s, W / 2, y + 1, 18, '#fff3d6', { weight: 700 }); g.restore();
    if (G.hintT > 1100) { G.hint++; G.hintT = 0; }
  }
}
function drawTouch(g) {
  if (Input.last !== 'touch') return;
  FullButton.draw(g);
  const q = [...Input.pointers.values()].find(p => p.stick), bx = q ? q.x0 : 118, by = q ? q.y0 : 430;
  g.save(); g.globalAlpha = q ? .6 : .35; g.lineWidth = 3; g.strokeStyle = '#fff'; g.fillStyle = 'rgba(20,10,30,.45)'; g.beginPath(); g.arc(bx, by, 56, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(q ? q.x : bx, q ? q.y : by, 24, 0, 7); g.fill(); g.restore();
  for (const b of TOUCH_BUTTONS) {
    const on = Input.touchHeld[b.a], c = { light: '#ffd98a', heavy: '#c9f59a', jump: '#8ad4ff', magic: '#a5e67a' }[b.a] || '#fff';
    g.save(); g.globalAlpha = on ? .95 : b.a === 'magic' && (G.hero.who === 'garlic' ? G.hero.mp < MOVES.blink.cost : G.hero.who === 'egg' ? G.hero.y > 0 || G.hero.noEgg : G.hero.y <= 0) ? .3 : .6; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fillStyle = on ? c : 'rgba(20,10,30,.6)'; g.fill(); g.lineWidth = 3; g.strokeStyle = c; g.stroke(); text(g, touchName(b), b.x, b.y + 1, b.r * .72, on ? INK : c); g.restore();
  }
}

/* ───── 選單 ───── */
const Menu = {
  stack: [], hot: [],
  get top() { return this.stack[this.stack.length - 1]; },
  perPage: 3,
  open(name) { this.stack.push({ name, i: name === 'version' ? 1 : 0, col: 0, t: 0 }); },
  close() { this.stack.pop(); if (!this.stack.length && G.mode === 'title') this.open('title'); },
  chooseHero(set) { this.open('who'); this.top.set = set; this.top.i = Math.max(0, Object.keys(HERO_NAMES).indexOf(set.who)); },      // set 是 Stage 或 Practice，記住各自上次選的角色
  reset(name) { this.stack = []; if (name) this.open(name); },

  items(m) {
    const vol = (k, t) => ({ t, v: '▮'.repeat(Opt[k] / 2) + '▯'.repeat(5 - Opt[k] / 2), side: d => { Opt[k] = clamp(Opt[k] + d * 2, 0, 10); Sound.volume(); }, go() { Opt[k] = Opt[k] >= 10 ? 0 : Opt[k] + 2; Sound.volume(); } });
    const common = [
      { t: '操作說明', go: () => this.open('help') }, { t: '按鍵設定', go: () => this.open('keys') }, vol('music', '音樂'), vol('sfx', '音效'),
      { t: '手把震動', v: Opt.rumble ? '開' : '關', go() { Opt.rumble = !Opt.rumble; Sound.volume(); }, side() { this.go(); } },
      ...(Device.installed ? [] : [{ t: document.fullscreenElement ? '離開全螢幕' : '全螢幕', go: goFull }])
    ];
    if (m.name === 'title') return [{ t: '開始遊戲', go: () => this.chooseHero(Stage) }, { t: '練習模式', go: () => this.chooseHero(Practice) }, { t: '操作說明', go: () => this.open('help') }, { t: '設定', go: () => this.open('options') }, { t: '版本資訊', go: () => this.open('version') }];
    const level = d => { Stage.level = (Stage.level + d + LEVELS.length) % LEVELS.length; Stage.save(); };
    if (m.name === 'who') return [...Object.entries(HERO_NAMES).map(([k, t]) => ({ t, go: () => { m.set.who = k; m.set.save(); this.reset(); m.set === Practice ? startPractice() : startGame(0, null, k); } })), ...(m.set === Stage ? [{ t: '難度', v: `◀ ${LEVELS[Stage.level].name} ▶`, side: level, go: () => level(1) }] : []), { t: '返回', go: () => this.close() }];
    if (m.name === 'options') return [...common, { t: '返回', go: () => this.close() }];
    if (m.name === 'pause' && G.practice) {
      const set = (k, v) => { Practice[k] = v; Practice.save(); }, n = PRACTICE_KINDS.length;
      const kind = d => { set('kind', (Practice.kind + d + n) % n); G.foes = []; G.shots = []; G.boss = null; }, most = PRACTICE_COUNTS.length, count = d => set('count', PRACTICE_COUNTS[(Math.max(0, PRACTICE_COUNTS.indexOf(Practice.count)) + d + most) % most]), hit = () => set('hit', !Practice.hit), solo = PRACTICE_KINDS[Practice.kind][1][0] === 'boss';
      const all = Object.keys(HERO_NAMES), who = d => { set('who', all[(Math.max(0, all.indexOf(Practice.who)) + d + all.length) % all.length]); startPractice(); };
      return [{ t: '繼續', go: () => this.close() }, { t: '角色', v: HERO_NAMES[Practice.who], side: who, go: () => who(1) }, { t: '敵人種類', v: PRACTICE_KINDS[Practice.kind][0], side: kind, go: () => kind(1) },
        { t: '敵人數量', v: solo ? '1' : String(Practice.count), side: count, go: () => count(1) }, { t: '敵人攻擊', v: Practice.hit ? '開' : '關', side: hit, go: hit },
        { t: '操作說明', go: () => this.open('help') }, { t: '設定', go: () => this.open('options') }, { t: '重新開始', go: () => { this.reset(); startPractice(); } }, { t: '回標題', go: toTitle }];
    }
    if (m.name === 'pause') return [{ t: '繼續', go: () => this.close() }, ...common, { t: '重新開始', go: () => { this.reset(); startGame(0, null, G.hero.who); } }, { t: '回標題', go: toTitle }];
    if (m.name === 'lose') return [{ t: '從這一區再挑戰', go: () => { this.reset(); const s = G.stat; s.retry++; startGame(G.zone, s, G.hero.who); } }, { t: '從頭開始', go: () => { this.reset(); startGame(0, null, G.hero.who); } }, { t: '回標題', go: toTitle }];
    if (m.name === 'win') return [{ t: '再玩一次', go: () => { this.reset(); startGame(0, null, G.hero.who); } }, { t: '回標題', go: toTitle }];
    if (m.name === 'version') {
      const last = Math.ceil(CHANGELOG.length / this.perPage) - 1, turn = d => { m.page = clamp((m.page || 0) + d, 0, last); };
      return [{ t: '較新', go: () => turn(-1), side: turn, off: !m.page }, { t: '返回', go: () => this.close(), side: turn }, { t: '較舊', go: () => turn(1), side: turn, off: (m.page || 0) === last }];
    }
    if (m.name === 'help' || m.name === 'ios') return [{ t: '返回', go: () => this.close() }];
    if (m.name === 'keys') return [...ACTIONS.map(([a, t]) => ({ t, a })), { t: '恢復預設', go: () => Input.resetBinds() }, { t: '返回', go: () => this.close() }];
    return [];
  },
  bindRow(m, a) { const dev = m.col ? 'pad' : 'kb'; if (dev === 'pad' && Input.padId === null) { m.msg = '還沒偵測到手把，請先按一下手把上的按鈕'; return; } m.msg = ''; Input.capture = { dev, a, done: c => { Input.bind(dev, a, c); Sound.play('ok'); } }; },

  step() {
    const m = this.top; if (!m) return;
    m.t++;
    const P = Input.pressed, items = this.items(m);
    if (Input.capture) { if (Input.clicks.length) Input.capture = null; return; }
    if (m.t < 8) return;
    const move = (P.down ? 1 : 0) - (P.up ? 1 : 0), side = (P.right ? 1 : 0) - (P.left ? 1 : 0);
    if (m.name === 'who') this.pickHero(m, items, move, side);
    else if (move) { m.i = (m.i + move + items.length) % items.length; Sound.play('move'); }
    if (side && m.name !== 'who') { if (m.name === 'keys') m.col = side > 0 ? 1 : 0; else items[m.i].side?.(side); Sound.play('move'); }
    const act = it => { Sound.play('ok'); it.a ? this.bindRow(m, it.a) : it.go(); };
    for (const c of Input.clicks) { const r = this.hot.find(r => c.x >= r.x && c.x <= r.x + r.w && c.y >= r.y && c.y <= r.y + r.h); if (r) { m.i = r.i; if (r.col !== undefined) m.col = r.col; act(items[r.i]); return; } }
    if (P.ok) act(items[m.i]);
    else if ((P.back || (P.pause && m.name === 'pause')) && !['title', 'win', 'lose'].includes(m.name)) { Sound.play('move'); this.close(); }
  },

  // 角色選擇：上下在角色列、「難度」和「返回」之間切換，左右選角色或改難度；n 是角色數，後面每一項自己一列
  pickHero(m, items, move, side) {
    const n = Object.keys(HERO_NAMES).length, rows = items.length - n + 1, at = Math.max(0, m.i - n + 1), next = (at + move + rows) % rows;
    if (m.i < n) m.hero = m.i;                       // 記住選到誰，從「返回」回來時還在同一隻
    if (side && !move && items[m.i].side) { items[m.i].side(side); Sound.play('move'); return; }
    const to = move ? (next ? n + next - 1 : m.hero || 0) : side && m.i < n ? (m.i + side + n) % n : m.i;
    if (to !== m.i) { m.i = to; Sound.play('move'); }
  },

  draw(g) {
    const m = this.top; if (!m) return;
    this.hot = [];
    const items = this.items(m), a = Math.min(1, m.t / 10);
    g.save(); g.globalAlpha = a;
    if (m.name === 'title') this.title(g);
    else { g.fillStyle = m.name === 'win' || m.name === 'lose' ? 'rgba(18,8,28,.74)' : 'rgba(18,8,28,.93)'; g.fillRect(0, 0, W, H); }
    const row = (it, i, x, y, w, h, size) => {
      const on = i === m.i;
      if (on) { g.fillStyle = '#ffcf5a'; rr(g, x, y, w, h, h / 2); g.fill(); }
      text(g, it.t, it.v ? x + 24 : x + w / 2, y + h / 2 + 1, size, on ? INK : '#fff3d6', { align: it.v ? 'left' : 'center', line: on ? 0 : 4 });
      if (it.v) text(g, it.v, x + w - 24, y + h / 2 + 1, size * .85, on ? INK : '#ffcf5a', { align: 'right' });
      this.hot.push({ x, y: y - 2, w, h: h + 4, i });      // 項目之間不留點不到的縫
    };
    if (m.name === 'title') FullButton.draw(g);
    if (m.name === 'keys') this.keys(g, m, items);
    else if (m.name === 'version') { this.version(g, m); items.forEach((it, i) => { g.save(); if (it.off) g.globalAlpha *= .3; row(it, i, W / 2 - 270 + i * 190, 474, 160, 42, 20); g.restore(); }); }
    else if (m.name === 'ios') { this.ios(g); row(items[0], 0, W / 2 - 90, 462, 180, 42, 20); }
    else if (m.name === 'who') { this.who(g, m); items.forEach((it, i) => i < 3 ? row(it, i, W / 2 - 447 + i * 302, 388, 290, 48, 25) : it.v ? row(it, i, W / 2 - 145, 444, 290, 40, 20) : row(it, i, W / 2 - 90, m.set === Stage ? 490 : 470, 180, 40, 20)); }
    else if (m.name === 'help') { this.help(g); row(items[0], 0, W / 2 - 90, 480, 180, 40, 20); }
    else {
      let y = 0, w = 320, rh = 44, x = W / 2 - w / 2;
      if (m.name === 'title') { y = 298; w = 230; x = 90; rh = 36; }
      else if (m.name === 'win') { this.result(g); y = 410; }
      else if (m.name === 'lose') { text(g, '布丁塌了…', W / 2, 170, 60, '#ffb39a', { line: 10 }); y = 270; }
      else { text(g, m.name === 'pause' ? G.practice ? '練習模式' : `暫停　${G.lv.name}` : '設定', W / 2, 62, 38, '#ffcf5a', { line: 8 }); y = 104; rh = 41; if (m.msg) text(g, m.msg, W / 2, 522, 17, '#ffb39a', { weight: 700 }); }
      items.forEach((it, i) => row(it, i, x, y + i * (rh + 4), w, rh, 22));
    }
    g.restore();
  },
  title(g) {
    const t = this.top.t, d = g.createLinearGradient(0, 0, 640, 0);
    d.addColorStop(0, 'rgba(18,8,28,.8)'); d.addColorStop(.7, 'rgba(18,8,28,.6)'); d.addColorStop(1, 'rgba(18,8,28,0)'); g.fillStyle = d; g.fillRect(0, 0, 640, H);
    g.save(); g.translate(330, 150); g.rotate(-.05); g.lineJoin = 'round';
    for (const [s, y, size, c0, c1] of [['Go!!', -58, 92, '#d8ff9a', '#4faa35'], ['Pudding!!', 36, 104, '#fff0b8', '#f0962c']]) {
      const k = 1 + Math.sin(t * .06 + y) * .012, l = g.createLinearGradient(0, y - size / 2, 0, y + size / 2); l.addColorStop(.1, c0); l.addColorStop(.9, c1);
      g.save(); g.scale(k, k); g.translate(y < 0 ? -110 : 0, 0); text(g, s, 0, y + 6, size, INK, { line: 28 }); text(g, s, 0, y, size, '#7b3a1c', { line: 16, stroke: '#7b3a1c' }); text(g, s, 0, y, size, l); g.restore();
    }
    g.restore();
    text(g, '香菜布丁 夜市大亂鬥', 330, 272, 27, '#fff3d6', { line: 7 });
    text(g, '試玩版', 506, 274, 18, '#ffcf5a', { line: 5 });
    text(g, `© 2026 caraprince　v${CHANGELOG[0].v}（${CHANGELOG[0].date}）`, 24, H - 22, 15, '#cbb8cf', { align: 'left', weight: 700, line: 4 });
    const pad = Input.padId !== null;
    text(g, pad ? '✔ 手把已連線' : '接上手把後按任意鈕就能使用', W - 24, H - 46, 16, pad ? '#a5e67a' : '#e8d6e6', { align: 'right', weight: 700, line: 4 });
    if (!Sound.ready) text(g, '點一下畫面或按任意鍵開啟聲音', W - 24, H - 22, 16, '#e8d6e6', { align: 'right', weight: 700, line: 4 });
  },
  who(g, m) {
    text(g, m.set === Practice ? '練習模式　選擇角色' : '選擇角色', W / 2, 56, 36, '#ffcf5a', { line: 8 });
    [['herb', '魔法型', '用香菜葉和龍捲風遠遠地打'], ['egg', '戰士型', '用皮蛋近身重擊，蓄力時打不斷'], ['garlic', '速度型', '連打、閃躲，繞到敵人背後打']].forEach(([who, type, s], i) => {
      const x = W / 2 - 447 + i * 302, on = m.i === i;
      g.fillStyle = on ? 'rgba(255,207,90,.16)' : 'rgba(255,255,255,.06)'; rr(g, x, 96, 290, 276, 18); g.fill(); if (on) { g.lineWidth = 3; g.strokeStyle = '#ffcf5a'; g.stroke(); }
      g.save(); g.translate(x + 145, 278); g.scale(...(who === 'garlic' ? [1.24, 1.24] : [1.35, 1.35])); drawHero(g, { who, hero: true, state: 'free', t: 60, age: m.t + 20, face: 1, y: 0, vx: 0, vy: 0, squash: 0 }); g.restore();
      text(g, type, x + 145, 312, 22, ['#a5e67a', '#ffb56a', '#ffe98a'][i], { line: 4 }); text(g, s, x + 145, 344, 15.5, '#fff3d6', { weight: 700 });
      this.hot.push({ x, y: 96, w: 290, h: 276, i });
    });
  },
  help(g) {
    const L = a => Input.label(a), touch = Input.last === 'touch';
    text(g, '操作說明', W / 2, 44, 34, '#ffcf5a', { line: 8 });
    const l = L('light'), h = L('heavy'), j = L('jump'), m = L('magic'), who = G.hero.who, egg = who === 'egg', garlic = who === 'garlic';
    const move = [['移動', touch ? '左半邊拖曳' : '← →'], ['閃躲、跑動', `${L('dash')}，按住加方向就會跑`], ['換戰線', `${L('laneUp')} 往後排，${L('laneDown')} 往前排`]];
    const left = garlic ? [...move, ['蒜葉快打', `${l}（最多連五下，可用 ${L('dash')} 取消）`], ['蒜瓣飛鏢', `${h}（最多連五發）`], ['跳躍', `${j}（空中可再跳一次）`], ['防禦', `${L('guard')}（瞬間防禦可彈開）`], ['蒜影一閃', `前 前 ${h}（一段魔力）`], ['蒜影連閃', `下 上 ${h}（一段魔力）`], ['蒜影無閃', `上 下 後 前 ${h}（兩段魔力）`]] : egg ? [['移動', touch ? '左半邊拖曳' : '← →'], ['閃躲、跑動', `${L('dash')}，按住加方向就會跑`], ['換戰線', `${L('laneUp')} 往後排，${L('laneDown')} 往前排`], ['輕攻擊', `${l}（最多連三下）`], ['皮蛋重槌', `${h}（按住蓄力，蓄滿最痛）`], ['跳躍', `${j}（空中可再跳一次）`], ['防禦', `${L('guard')}（瞬間防禦可彈開）`], ['皮蛋突進', `前 前 ${h}（一段魔力）`], ['皮蛋衝擊波', `下 上 ${h}（一段魔力）`], ['千年皮蛋', `上 下 後 前 ${h}（兩段魔力）`]] : [['移動', touch ? '左半邊拖曳' : '← →'], ['閃躲、跑動', `${L('dash')}，按住加方向就會跑`], ['換戰線', `${L('laneUp')} 往後排，${L('laneDown')} 往前排`], ['輕攻擊', L('light')], ['魔法普攻', `${L('heavy')}（射出香菜，最多連三發）`], ['跳躍', `${L('jump')}（空中可再跳一次）`], ['防禦', `${L('guard')}（瞬間防禦可彈開）`], ['香菜龍捲砲', `後 下 前 ${L('heavy')}（一段魔力）`], ['香菜龍捲風', `下 上 ${L('heavy')}（一段魔力）`], ['香菜風暴', `後 前 下 上 ${L('heavy')}（兩段魔力）`]];
    const right = garlic ? [['蒜葉上挑', `${l} ${h}，自己會跟著跳起來`], ['陀螺旋風', `${l} ${l} ${l} ${h}，前後都打得到`], ['穿身滑步', `跑動中 ${l} 或 ${h}，繞到背後`], ['蒜影步', `${m}，往前瞬移（空中也可以）`], ['空中快打', `空中 ${l} ${l} ${l} ${l}`], ['蒜頭俯衝', `空中 ${h}，打中後可以再跳`], ['空中衝刺', `空中 ${L('dash')}，可加左右`], ['背擊', '從敵人背後打，傷害 1.5 倍'], ['完美閃躲', '快被打到時閃開，敵人會變慢'], ['越打越快', '連擊每 10 下加速，被打到歸零']] : egg ? [['皮蛋全壘打', `${l} ${l} ${l} ${h}，撞倒後面的敵人`], ['鏟起', `${l} ${h}，再按 ${j} 追擊`], ['空中連敲', `空中 ${l} ${l}，第二下打落地`], ['皮蛋墜擊', `空中 ${h}，皮蛋先著地`], ['布丁衝撞', `跑動中 ${l} 或 ${h}`], ['皮蛋飛盤', `${m}，丟出去會飛回來`], ['防禦反擊', `瞬間防禦後馬上按 ${h}`], ['霸體', '蓄力、衝撞、突進時不怕小攻擊'], ['對付榴槤', '每一下都有機率擊破霸體，重招更高']] : [['全壘打', `${l} ${l} ${l} ${l}，撞倒後面的敵人`], ['挑空', `${l} ${h}，再按 ${j} 追擊`], ['空中三連', `空中 ${l} ${l} ${l}`], ['空中魔攻', `空中 ${h}，往斜下方射，自己往後彈`], ['蜻蜓點水', `空中按住 ${Input.last === 'touch' ? '搖桿往下' : '↓'} 和 ${l}`], ['飛踢', `跑動中 ${l} 或 ${h}`], ['香菜直升機', `空中 ${m}`], ['反擊火球', '看準時機，用攻擊打回去'], ['對付榴槤', '重招累積或引他撞牆，暈了再打']];
    const col = (rows, x, w, c, title) => { text(g, title, x, 88, 19, c, { align: 'left' }); rows.forEach(([a, b], i) => { const y = 120 + i * 35.5; g.fillStyle = i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.08)'; rr(g, x - 12, y - 16, w, 33, 8); g.fill(); text(g, a, x, y + 1, 18, '#fff3d6', { align: 'left' }); text(g, b, x + 112, y + 1, 16.5, '#ffdf9a', { align: 'left', weight: 700 }); }); };
    col(left, 52, 416, '#a5e67a', '基本'); col(right, 504, 428, '#ff9a6a', '招式');
  },
  version(g, m) {
    text(g, '版本資訊', W / 2, 50, 34, '#ffcf5a', { line: 8 });
    text(g, `目前版本 v${CHANGELOG[0].v}，程式代碼 ${BUILD}，聲音${Sound.status}`, W / 2, 90, 16, '#cbb8cf', { weight: 700 });
    if (Device.ios) text(g, `畫面 ${innerWidth}×${innerHeight}　螢幕 ${screen.width}×${screen.height}　焦點${document.hasFocus() ? '有' : '無'}`, W - 20, H - 12, 13, '#cbb8cf', { align: 'right', weight: 700 });
    const from = (m.page || 0) * this.perPage;
    CHANGELOG.slice(from, from + this.perPage).forEach((c, i) => {
      const y = 114 + i * 116;
      g.fillStyle = 'rgba(255,255,255,.07)'; rr(g, 130, y, 700, 106, 14); g.fill();
      if (!c.v) text(g, c.date, 156, y + 26, 20, '#ffdf9a', { align: 'left' });      // 重新編號以前的版本只留日期
      else text(g, 'v' + c.v, 156, y + 26, 24, from + i ? '#ffdf9a' : '#a5e67a', { align: 'left' });
      if (c.v) text(g, from + i ? c.date : c.date + '　最新', 226, y + 27, 16, '#cbb8cf', { align: 'left', weight: 700 });
      c.notes.forEach((s, k) => text(g, '・' + s, 156, y + 56 + k * 27, 18, '#fff3d6', { align: 'left', weight: 700 }));
    });
  },
  ios(g) {
    text(g, '在 iPhone、iPad 上全螢幕玩', W / 2, 62, 34, '#ffcf5a', { line: 8 });
    text(g, '這裡的瀏覽器不能讓遊戲直接全螢幕，加到主畫面就可以', W / 2, 114, 19, '#e8d6e6', { weight: 700 });
    ['點瀏覽器的「分享」按鈕，找不到就先點「⋯」', '往下找，選「加入主畫面」', '網頁 App 的選項保持開啟，點「加入」', '從主畫面點圖示開啟，再把手機轉橫'].forEach((s, i) => {
      const y = 176 + i * 66;
      g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, 170, y - 26, 620, 54, 14); g.fill();
      g.fillStyle = '#ffcf5a'; g.beginPath(); g.arc(206, y + 1, 18, 0, 7); g.fill(); text(g, i + 1, 206, y + 2, 21, INK);
      text(g, s, 242, y + 2, 21, '#fff3d6', { align: 'left', weight: 700 });
    });
  },
  keys(g, m, items) {
    text(g, '按鍵設定', W / 2, 38, 32, '#ffcf5a', { line: 8 });
    const x = 180, w = 600, rh = 31; text(g, '鍵盤', x + 330, 76, 17, '#a5e67a'); text(g, '手把', x + 500, 76, 17, '#8ad4ff');
    items.forEach((it, i) => {
      const y = 90 + i * 33.5 + (it.a ? 0 : 6), on = i === m.i;
      if (!it.a) { if (on) { g.fillStyle = '#ffcf5a'; rr(g, W / 2 - 110, y, 220, rh, 17); g.fill(); } text(g, it.t, W / 2, y + 16.5, 19, on ? INK : '#fff3d6'); this.hot.push({ x: W / 2 - 110, y, w: 220, h: rh, i }); return; }
      g.fillStyle = 'rgba(255,255,255,.06)'; rr(g, x, y, w, rh, 8); g.fill(); text(g, it.t, x + 22, y + 16.5, 18, '#fff3d6', { align: 'left' });
      [Input.keyName(Input.keys[it.a]), Input.padLabel(Input.pad[it.a])].forEach((s, c) => {
        const cx = x + 255 + c * 170, sel = on && m.col === c, wait = sel && Input.capture; if (sel) { g.fillStyle = wait ? '#ff8a5a' : '#ffcf5a'; rr(g, cx, y + 2, 150, rh - 4, 15); g.fill(); }
        text(g, wait ? (c ? '請按手把…' : '請按鍵盤…') : s, cx + 75, y + 16.5, 17, sel ? INK : '#ffdf9a'); this.hot.push({ x: cx, y, w: 150, h: rh, i, col: c });
      });
    });
    text(g, m.msg || '選好格子後按確定，再按想用的按鍵。方向鍵和 WASD 固定用來移動。', W / 2, 520, 15.5, m.msg ? '#ffb39a' : '#cbb8cf', { weight: 700 });
  },
  result(g) {
    const s = G.stat, sec = s.time / 60, pts = (sec < 200 ? 2 : sec < 300 ? 1 : 0) + (s.taken < 100 ? 2 : s.taken < 220 ? 1 : 0) + (s.best >= 80 ? 2 : s.best >= 40 ? 1 : 0) - s.retry;
    const [r, c] = pts >= 6 ? ['S', '#ffd23e'] : pts >= 4 ? ['A', '#ff8a5a'] : pts >= 2 ? ['B', '#8ad4ff'] : ['C', '#cbb8cf'];
    text(g, '夜市恢復和平！', W / 2, 76, 50, '#ffcf5a', { line: 10 });
    [['難度', G.lv.name], ['時間', `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`], ['最大連擊', s.best], ['打倒敵人', s.ko], ['受到傷害', s.taken], ['再挑戰', `${s.retry} 次`]].forEach(([a, b], i) => { text(g, a, 330, 150 + i * 41, 23, '#fff3d6', { align: 'left', line: 5 }); text(g, b, 570, 150 + i * 41, 26, '#fff', { align: 'right', line: 5 }); });
    text(g, r, 700, 240, 150, c, { line: 18 });
  }
};
function toTitle() { startGame(); G.mode = 'title'; Menu.reset('title'); Sound.music('title'); }
/* ───── 全螢幕 ───── */
const Device = {
  // iPhone 沒有全螢幕 API；iPad 有，但往下滑就會離開，和搖桿的手勢衝突，所以都改成加到主畫面
  ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  installed: matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true,
  framed: window.top !== window
};
function goFull() {
  if (document.fullscreenElement) { document.exitFullscreen(); return; }
  if (Device.framed && (Device.ios || !document.fullscreenEnabled)) { window.open(location.href, '_blank'); return; }   // 嵌在部落格裡：另開完整頁面
  if (Device.ios || !document.fullscreenEnabled) { if (Device.ios) { pause(); if (Menu.top?.name !== 'ios') Menu.open('ios'); } return; }
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
}
const FullButton = {
  get shown() { return !Device.installed && (Device.ios || Device.framed || document.fullscreenEnabled) && (Menu.top ? Menu.top.name === 'title' : Input.last === 'touch' && G.mode === 'play'); },
  get x() { return Menu.top ? 912 : 876; },
  get y() { return Menu.top ? 44 : 34; },
  get r() { return Menu.top ? 28 : 20; },
  hit(p) { return this.shown && Math.hypot(p.x - this.x, p.y - this.y) < this.r + 8; },
  draw(g) {
    if (!this.shown) return;
    const { x, y, r } = this, a = r * .5, b = r * .18, k = document.fullscreenElement ? -1 : 1;
    g.save(); g.globalAlpha *= .9; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = 'rgba(20,10,30,.7)'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffcf5a'; g.stroke();
    g.lineCap = g.lineJoin = 'round'; g.beginPath();
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = k > 0 ? a : b, d = k > 0 ? b : a; g.moveTo(x + i * d, y + j * c); g.lineTo(x + i * c, y + j * c); g.lineTo(x + i * c, y + j * d); }
    g.stroke();
    if (Menu.top) text(g, document.fullscreenElement ? '離開全螢幕' : '全螢幕', x - r - 10, y + 1, 17, '#ffcf5a', { align: 'right', line: 4 });
    g.restore();
  }
};
