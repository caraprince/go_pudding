// Copyright 2026 caraprince
// SPDX-License-Identifier: Apache-2.0
'use strict';
// 皮蛋布丁（戰士型）：能力、招式、動作、判定和特效。h.who 是 'egg' 時用這裡的規則。
// 外形沿用 art.js 的史萊姆，換上皮蛋凍醬面（IMG.glaze）和半顆皮蛋（IMG.egg）。

const PI = Math.PI, TURN = PI * 2;
const WARRIOR = { ...HERO, hp: 200, bars: 3, walk: 4.2, run: 7.8, gain: 4 };      // gain 打中一下回多少能量
const BREAK = { odds: [.08, .12, .25, .4], boss: .4 };                    // 每打中一下有多少機率直接擊破榴槤的霸體，照招式的 power 0 到 3；對頭目再乘 boss

/* 欄位跟 MOVES 一樣。daze 把敵人打暈幾格；lift 打中後可以接跳躍追擊；armor 這段時間有霸體（[開始, 結束]）；tough 連重擊也打不斷；carry 推著敵人走 */
Object.assign(MOVES, {
  tap: { dur: 28, act: [8, 12], box: [0, 128, 0, 125], dmg: 8, kb: 3.4, stop: 5, next: 16, push: 2.6, snd: 'swing', trail: 1 },
  back: { dur: 30, act: [8, 13], box: [-70, 142, 0, 100], dmg: 10, kb: 3, stop: 6, next: 17, push: 2.4, snd: 'swing', trail: 1 },
  cap: { dur: 42, act: [15, 19], box: [0, 138, -5, 150], dmg: 18, kb: 2, daze: 62, power: 2, stop: 10, next: 26, push: 3.4, snd: 'swingBig', trail: 1 },
  homer: { dur: 54, act: [20, 27], box: [0, 168, 0, 115], dmg: 24, launch: [18, 6.5], power: 3, bowl: 1, stop: 14, next: 46, push: 4, snd: 'swingBig', trail: 1 },
  scoop: { dur: 36, act: [9, 15], box: [-5, 112, 0, 165], dmg: 14, launch: [1.6, 13.8], power: 2, lift: 1, stop: 8, next: 15, push: 2, snd: 'swingBig', trail: 1 },
  hammer: { dur: 84, act: [51, 55], box: [0, 172, -5, 140], dmg: 18, kb: 7, power: 1, armor: [0, 56], stop: 8, next: 68, push: 3, snd: 'swingBig', trail: 1 },
  ram: { dur: 38, act: [6, 25], box: [0, 88, 0, 100], dmg: 14, kb: 7, power: 1, armor: [0, 26], stop: 6, next: 28, dash: 10, carry: 1, snd: 'swingBig' },
  disc: { dur: 24, act: [10, 11], box: null, dmg: 10, next: 20, cost: 20, snd: 'swing' },
  air1: { dur: 18, act: [4, 8], box: [-10, 112, -45, 110], dmg: 8, air: 1, stop: 5, next: 9, snd: 'swing', trail: 1 },
  air2: { dur: 26, act: [7, 12], box: [-10, 122, -65, 125], dmg: 12, launch: [3, -10], power: 2, air: 1, stop: 9, next: 22, snd: 'swingBig', trail: 1 },
  drop: { dur: 56, act: [16, 28], box: null, dmg: 20, launch: [5, 8], power: 2, stop: 9, next: 46, snd: 'swing' },
  rush: { dur: 72, act: [16, 48], box: [0, 138, 0, 110], dmg: 6, kb: 8, power: 1, armor: [0, 50], tough: 1, rehit: 11, stop: 2, next: 62, cost: 50, carry: 1, snd: 'ult', end: { dmg: 22, launch: [11, 9], power: 3, bowl: 1, stop: 10 } },
  upper: { dur: 70, act: [17, 22], box: [-5, 122, 0, 190], dmg: 20, kb: 1, power: 2, armor: [0, 24], tough: 1, stop: 5, next: 54, cost: 50, snd: 'swingBig', trail: 1 },
  giant: { dur: 126, act: [999, 999], box: null, dmg: 0, next: 116, cost: 100, snd: 'ult' }
});
const W_COMMANDS = [['giant', 'UDBF'], ['rush', 'FF'], ['upper', 'DU']];
const HAMMER = { full: 44, quick: 8, dmg: [18, 32] };                    // 按住幾格蓄滿、最少蓄幾格；沒蓄力和蓄滿的傷害
const DISC = { far: 200, out: 15, dmg: 10 };                             // 飛盤最遠飛多遠（約兩個身長）、飛幾格折返
const WAVE = { from: 70, far: 370, go: 36, fade: 12, w: 130, h: 175, size: [.4, 1.4], dmg: 40 };      // 衝擊波離身體多遠出現、往前推多遠、推幾格、幾格消失、判定的寬和高、從多小長到多大
const waveRun = t => 1 - (1 - Math.min(1, t / WAVE.go)) ** 1.7, waveSize = t => lerp(...WAVE.size, waveRun(t));      // 走了幾成的路，越遠越大
const GIANT = { go: 18, hit: 66, up: 88, far: 390, high: 390, spin: 7, r: 300, dmg: 160, fade: 50 };      // 第幾格起飛、落地、翻身站起來，飛多遠多高，陀螺自轉幾圈，爆炸半徑（三條線都算）、傷害、爆炸維持幾格
// 皮蛋突進的自轉：橫躺著像鑽頭一樣轉，衝完站起來時停下
const RUSH = { go: 12, hit: 48, up: 60 }, rushSpin = t => t <= RUSH.go || t >= RUSH.up ? 0 : TURN * (t < RUSH.hit ? 6 * (t - RUSH.go) / (RUSH.hit - RUSH.go) : 6 + easeOut((t - RUSH.hit) / (RUSH.up - RUSH.hit)));
// 千年皮蛋的自轉：繞著頭到底部的長軸轉，落地後慢慢停下來
const topSpin = t => { const { go, hit, up, spin } = GIANT; return t <= go || t >= up ? 0 : TURN * (t < hit ? spin * ((t - go) / (hit - go)) ** 1.15 : spin + 2 * easeOut((t - hit) / (up - hit))); };

/* ───── 表情 ───── */
const fang = (g, x, y, k = 1) => { g.save(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 22 * k, y); g.lineTo(x + 20 * k, y); g.lineTo(x + 4 * k, y + 46 * k); g.closePath(); g.fill(); g.lineWidth = 7; g.stroke(); g.restore(); };
Object.assign(drawMouth, {
  fang(g) {
    const m = new Path2D('M-98 -323Q10 -295 104 -345Q100 -237 6 -235Q-76 -237 -98 -323Z');
    g.fillStyle = '#6d211c'; g.fill(m); g.save(); g.clip(m); g.fillStyle = '#ff7d90'; g.beginPath(); g.ellipse(12, -231, 54, 28, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(40, -330); g.lineTo(90, -350); g.lineTo(70, -279); g.closePath(); g.fill(); g.restore(); g.stroke(m);
  },
  fangShout(g) { openMouth(g, 92, 104, -346); fang(g, 44, -342); },
  fangRoar(g) { openMouth(g, 122, 138, -356); fang(g, 62, -352, 1.15); fang(g, -72, -352, 1.15); }
});
Object.assign(FACES, {
  w_calm: { mouth: 'fang' }, w_blink: { eyes: 'shut', mouth: 'fang' }, w_win: { eyes: 'happy', mouth: 'fangRoar' }, w_smirk: { mouth: 'smirk', look: [10, 0] }, w_pray: { eyes: 'shut', mouth: 'line' },
  w_strain: FACES.strain, w_focus: FACES.focus, w_glare: FACES.glare, w_brace: FACES.brace, w_shout: { mouth: 'fangShout' }, w_roar: { eyes: 'tight', mouth: 'fangRoar' }, w_proud: { eyes: 'star', mouth: 'fangRoar' },
  w_cheer: { eyes: 'happy', mouth: 'fangShout' }, w_upward: { eyes: 'wide', mouth: 'fangShout', look: [6, -22] }
});
const W_FACE = {
  tap: [[0, 'w_strain'], [7, 'w_shout'], [17, 'w_calm']], back: [[0, 'w_focus'], [8, 'w_shout'], [19, 'w_calm']], cap: [[0, 'w_strain'], [14, 'w_roar'], [28, 'w_smirk']], homer: [[0, 'w_strain'], [15, 'w_roar'], [36, 'w_proud']], scoop: [[0, 'w_glare'], [9, 'w_upward'], [24, 'w_calm']],
  hammer: [[0, 'w_strain'], [47, 'w_roar'], [70, 'w_smirk']], ram: [[0, 'w_strain'], [6, 'w_roar'], [27, 'w_smirk']], disc: [[0, 'w_strain'], [9, 'w_shout'], [17, 'w_focus'], [39, 'w_cheer'], [48, 'w_calm']], air1: [[0, 'w_shout']], air2: [[0, 'w_strain'], [7, 'w_roar'], [18, 'w_calm']],
  drop: [[0, 'w_glare'], [15, 'w_roar'], [28, 'w_brace'], [44, 'w_smirk']], rush: [[0, 'w_strain'], [15, 'w_roar'], [52, 'w_smirk']], upper: [[0, 'w_strain'], [15, 'w_roar'], [40, 'w_proud'], [56, 'w_smirk']], giant: [[0, 'w_pray'], [10, 'w_strain'], [18, 'w_roar'], [66, 'w_brace'], [94, 'w_proud'], [114, 'w_smirk']]
};
function wFace(e) {
  if (e.state !== 'atk') { const f = faceOf(e); return f === 'hurt' ? f : 'w_' + f; }
  let f = 'w_calm'; for (const [t, n] of W_FACE[e.move]) if (e.t >= t) f = n; return f;
}

/* ───── 動作 ───── */
// 姿勢欄位跟 POSE 一樣，但 lr 是皮蛋繞自己中心轉的角度（3.14 是翻面，圓圓的蛋背朝外）；ey 是 0 時皮蛋不在頭上
const WPOSE = { ...POSE, ey: 1 }, WIDE = 1.06, EGG = { up: 21, k: .1125 };
const W_ANIM = {
  tap: [[0, { bend: -.08, hr: -.2 }], [4, { bend: -.26, hr: -.9, hl: 1.15, hx: -6, lr: 1.4, qy: .95 }], [6.5, { bend: .05, hr: .1, hl: 1.45, hx: 4, lr: PI }], [9, { bend: .34, hr: 1.2, hl: 1.7, hx: 17, hw: .88, lr: PI, ls: 1.12 }], [12, { bend: .36, hr: 1.35, hl: 1.5, hx: 16, hw: .9, lr: PI, ls: 1.08 }], [18, { bend: -.08, hr: -.2, hl: 1, lr: 5.2 }], [23, { hr: .12, lr: TURN + .15 }], [28, { lr: TURN }]],
  back: [[0, { bend: .28, hr: 1, hl: 1.3, hx: 12, lr: PI }], [5, { flat: 1, spin: 2.75, rise: 6, far: -58, bend: .3, hl: 1.45, hw: .9, lr: PI }], [7, { flat: 1, spin: 2.2, rise: 8, far: -52, bend: .3, hl: 1.55, hw: .88, lr: PI }], [10, { flat: 1, spin: .15, rise: 10, far: -47, bend: .36, hl: 1.75, hw: .86, lr: PI, ls: 1.15 }], [13, { flat: 1, spin: -.25, rise: 10, far: -57, bend: .32, hl: 1.6, hw: .88, lr: PI, ls: 1.1 }], [20, { bend: -.1, hr: -.25, lr: 5.4 }], [25, { hr: .1, lr: TURN + .12 }], [30, { lr: TURN }]],
  cap: [[0, { bend: .2, hr: .8, lr: PI }], [6, { bend: -.12, hr: -.5, qy: .86, qx: 1.1, lr: PI }], [12, { bend: -.2, st: 1.3, hr: -.55, hl: 1.65, hw: .9, lr: PI, ls: 1.1 }], [15, { bend: .3, st: 1.1, hr: 1, hl: 1.85, hx: 10, hw: .86, lr: PI, ls: 1.2 }], [17, { bend: .52, hr: 1.95, hl: 1.7, hx: 18, hy: 0, hw: .88, lr: PI, ls: 1.25 }], [22, { bend: .5, hr: 1.95, hl: 1.55, hx: 17, hw: .9, lr: PI, ls: 1.2 }], [30, { bend: .1, hr: .3, lr: 4.9 }], [36, { bend: -.06, hr: -.15, lr: TURN + .2 }], [42, { lr: TURN }]],
  homer: [[0, { bend: .2, hr: .7, lr: PI }], [6, { flat: .6, spin: -.6, bend: -.1, far: -60, qx: 1.08, qy: .9, lr: PI }], [11, { flat: 1, spin: -2.5, rise: 0, far: -64, bend: .22, hl: 1.3, qx: 1.08, qy: .9, lr: PI }], [14, { flat: 1, spin: -2.7, rise: 0, far: -64, bend: .24, hl: 1.35, qx: 1.06, qy: .92, lr: PI }], [22, { flat: 1, spin: TURN - .2, rise: 6, far: -44, bend: .36, hl: 1.85, hw: .85, lr: PI, ls: 1.3 }], [27, { flat: 1, spin: TURN + .35, rise: 12, far: -60, bend: .34, hl: 1.75, hw: .86, lr: PI, ls: 1.25 }], [38, { spin: TURN, bend: .1, hr: .5, hl: 1.1, lr: 4.6 }], [45, { spin: TURN, bend: -.08, hr: -.25, lr: TURN + .2 }], [54, { spin: TURN, lr: TURN }]],
  scoop: [[0, { bend: .18, hr: .7 }], [6, { bend: .46, hr: 1.75, hl: 1.25, hx: 14, hy: 4, hw: .92, qy: .9, qx: 1.06 }], [9, { bend: .42, hr: 1.55, hl: 1.6, hx: 16, hw: .88, ls: 1.1 }], [12, { bend: .12, st: 1.12, hr: .45, hl: 1.9, hx: 8, hy: -6, hw: .86, ls: 1.2 }], [15, { bend: -.12, st: 1.18, hr: -.3, hl: 2, hy: -8, hw: .86, ls: 1.2 }], [21, { bend: -.18, hr: -.6, hl: 1.3, lr: -.2 }], [28, { bend: .06, hr: .2, lr: .15 }], [36, {}]],
  hammer: [[0, {}], [8, { qy: .8, qx: 1.14, bend: -.08, hr: -.28, lr: PI }], [44, { qy: .62, qx: 1.3, bend: -.1, hr: -.36, lr: PI, ls: 1.1 }], [48, { qy: 1.05, qx: .96, st: 1.3, bend: -.12, hr: -.4, hl: 1.7, hw: .88, lr: PI, ls: 1.3 }], [51, { st: 1.1, bend: .36, hr: 1.25, hl: 2, hx: 14, hw: .85, lr: PI, ls: 1.45 }], [53, { bend: .56, hr: 1.85, hl: 1.95, hx: 20, hw: .86, lr: PI, ls: 1.5 }], [62, { bend: .54, hr: 1.85, hl: 1.7, hx: 18, hw: .88, lr: PI, ls: 1.4 }], [72, { bend: .1, hr: .3, hl: 1.05, lr: 4.9 }], [78, { bend: -.07, hr: -.18, lr: TURN + .2 }], [84, { lr: TURN }]],
  ram: [[0, { br: .1, qy: .9, qx: 1.08 }], [4, { br: -.18, qy: .78, qx: 1.18, hr: -.3 }], [7, { br: .42, by: -6, qy: 1.04, qx: 1.04, bend: .2, hr: .35, hl: 1.12, lr: -.35 }], [23, { br: .46, by: -4, qy: 1.02, qx: 1.06, bend: .22, hr: .35, hl: 1.1, lr: -.35 }], [28, { br: -.12, qy: .86, qx: 1.12, hr: -.25, lr: .3 }], [33, { br: .04, qy: 1.05, qx: .97, lr: -.1 }], [38, {}]],
  disc: [[0, { hr: -.1 }], [7, { bend: -.28, hr: -1.05, hl: 1.25, hx: -8, lr: -.4 }], [10, { bend: .34, hr: 1.05, hl: 1.55, hx: 14, hw: .9, lr: -.5 }], [18, { bend: -.05, hr: -.1 }], [24, {}]],
  air1: [[0, { br: -.12, hr: -.6, lr: 1.6 }], [4, { br: .15, bend: .22, hr: .95, hl: 1.6, hx: 14, hw: .88, lr: PI, ls: 1.1 }], [9, { br: .15, bend: .28, hr: 1.4, hl: 1.45, hx: 14, hw: .9, lr: PI, ls: 1.08 }], [18, { lr: PI }]],
  air2: [[0, { br: 0, hr: -.2, lr: PI }], [5, { br: -.3, bend: -.18, st: 1.1, hr: -.8, hl: 1.6, hw: .9, lr: PI, ls: 1.15 }], [8, { br: .3, bend: .35, hr: 1.2, hl: 1.9, hx: 14, hw: .86, lr: PI, ls: 1.25 }], [11, { br: .5, bend: .45, hr: 1.75, hl: 1.7, hx: 16, hw: .88, lr: PI, ls: 1.25 }], [16, { br: .4, bend: .3, hr: 1.3, hl: 1.3, hx: 10, lr: PI }], [26, { lr: TURN }]],
  drop: [[0, {}], [6, { br: -.35, qy: .86, qx: 1.1, lr: 1.2 }], [13, { br: PI, qy: .86, qx: 1.1, lr: PI, ls: 1.1 }], [17, { br: PI, qy: 1.22, qx: .88, lr: PI, ls: 1.25 }], [22, { br: PI, qy: 1.24, qx: .88, lr: PI, ls: 1.3 }], [24, { br: PI, qy: .66, qx: 1.26, lr: PI, ls: 1.3 }], [30, { br: PI, qy: .82, qx: 1.14, lr: PI, ls: 1.2 }], [38, { br: 5.2, qy: 1.05, lr: 4.6 }], [46, { br: TURN, qy: .82, qx: 1.14, lr: TURN }], [51, { br: TURN, qy: 1.06, lr: TURN }], [56, { br: TURN, lr: TURN }]],
  rush: [[0, {}], [8, { qy: .66, qx: 1.24, br: -.22, lr: 1.2 }], [12, { qy: .8, qx: 1.1, br: .2, lr: 2.4 }], [16, { br: PI / 2, qy: 1.16, qx: .9, lr: PI, ls: 1.4 }], [48, { br: PI / 2, qy: 1.18, qx: .89, lr: PI, ls: 1.5 }], [58, { br: -.16, qy: .84, qx: 1.14, lr: 5.2 }], [65, { qy: 1.06, lr: TURN + .15 }], [72, { lr: TURN }]],
  upper: [[0, {}], [7, { bend: .34, hr: 1.2, hl: 1.1, hx: 10, qy: .78, qx: 1.16, lr: 1.8 }], [14, { bend: .5, hr: 1.95, hl: 1.3, hx: 12, hy: 6, hw: .92, qy: .68, qx: 1.24, lr: PI, ls: 1.15 }], [17, { bend: .42, hr: 1.5, hl: 1.75, hx: 18, hw: .88, qy: .95, lr: PI, ls: 1.3 }], [19, { bend: .14, st: 1.2, hr: .55, hl: 2.05, hx: 10, hy: -6, hw: .85, qy: 1.1, qx: .94, lr: PI, ls: 1.4 }], [22, { bend: -.12, st: 1.28, hr: -.3, hl: 2.1, hy: -10, hw: .85, qy: 1.14, qx: .92, lr: PI, ls: 1.4 }], [34, { bend: -.14, st: 1.16, hr: -.36, hl: 1.75, hy: -6, hw: .88, lr: PI, ls: 1.3 }], [40, { qy: .74, qx: 1.2, hr: -.1, lr: 4 }], [50, { qy: 1.08, qx: .96, hr: .1, lr: TURN + .2 }], [58, { qy: .97, lr: TURN }], [70, { lr: TURN }]],
  giant: [[0, {}], [13, { qy: .56, qx: 1.36, ls: 1.1 }], [18, { qy: 1.3, qx: .84, hl: 1.2, ls: 1.2 }], [25, { br: .3, qy: 1.12, qx: .92, lr: PI, ls: 1.25 }], [60, { br: 2.8, qy: 1.12, qx: .92, lr: PI, ls: 1.35 }], [66, { br: PI, qy: 1.2, qx: .88, lr: PI, ls: 1.45 }], [68, { br: PI, qy: .62, qx: 1.3, lr: PI, ls: 1.45 }], [76, { br: PI, qy: .88, qx: 1.1, lr: PI, ls: 1.35 }], [88, { br: PI, qy: .8, qx: 1.15, lr: PI, ls: 1.2 }], [97, { br: 5, qy: 1.05, lr: 4.6 }], [106, { br: TURN, qy: .8, qx: 1.15, lr: TURN }], [114, { br: TURN, qy: 1.07, qx: .97, lr: TURN }], [126, { br: TURN, lr: TURN }]]
};
const W_LAG = { tap: 1, back: .6, cap: 1, homer: .8, scoop: 1, upper: .8, hammer: .6 };      // 身體先動，頭和皮蛋慢半拍
function wPose(e) {
  let p;
  if (e.state === 'atk') {
    const get = t => keyframes(WPOSE, W_ANIM[e.move], t), lag = W_LAG[e.move] || 0; p = get(e.t);
    if (lag) { const h = get(e.t - lag / 2), q = get(e.t - lag); for (const k of ['hr', 'hx', 'hy', 'hl', 'hw']) p[k] = h[k]; for (const k of ['lr', 'ls']) p[k] = q[k]; }
    p.turn = e.move === 'homer' ? p.spin : e.move === 'giant' ? topSpin(e.t) : e.move === 'rush' ? rushSpin(e.t) : 0;
    if (e.move === 'rush' && p.turn) p.lr += .3 * Math.cos(p.turn) * clamp((RUSH.up - e.t) / 8, 0, 1);
    if (e.move === 'giant' && e.t > GIANT.go && e.t < GIANT.up) {
      const { go, hit, far, high } = GIANT, k = (e.t - go) / (hit - go);
      if (k < 1) p.br = lerp(p.br, Math.atan2(far, 34 + high * 4 * (1 - 2 * k)), Math.min(1, (e.t - go) / 4) * Math.min(1, (hit - e.t) / 4));      // 頭頂的皮蛋一路朝著前進的方向
      p.lr += .3 * Math.cos(p.turn);             // 皮蛋跟著自轉左右晃
    }
    if (e.move === 'hammer' && e.t > 10 && e.t < 46) p.bx += Math.sin(e.age * 2.6) * 2.2 * e.t / 46;      // 蓄力時發抖
    if (e.move === 'drop' && e.t >= 24 && e.t < 46) p.by -= e.t < 32 ? 30 : lerp(30, 0, (e.t - 32) / 14) + 34 * 4 * (e.t - 32) * (46 - e.t) / 196;      // 倒立時皮蛋撐在地上，再翻身站好
    if (e.move === 'giant' && e.t >= GIANT.hit && e.t < 106) p.by -= e.t < 88 ? 30 : lerp(30, 0, (e.t - 88) / 18) + 40 * 4 * (e.t - 88) * (106 - e.t) / 324;
  } else {
    p = { ...WPOSE, ...basePose(e) };
    if (e.state === 'guard') { const k = clamp(e.t / 4, 0, 1); p.lx = 50 * k; p.ly = 66 * k; p.ls = 1 + .7 * k; p.lr = -PI / 2 * k; }      // 皮蛋擋在前面當盾牌
  }
  if (e.noEgg) p.ey = 0;
  const lying = ['air', 'down', 'dead', 'getup'].includes(e.state), atk = e.state === 'atk', q = Math.max(.6, 1 - (atk ? .1 : .26) * (e.squash || 0)), s = lying ? 0 : (e.sway || 0) * (atk ? .4 : 1);
  p.qy *= q; p.qx *= q ** -.75 * WIDE; p.bend += s * .45; p.hr += s * .9; p.lr += s * .5;
  return p;
}
// 皮蛋中心的位置：接在頭頂外面一點，跟著頭頂的方向走
function eggSpot(p, head) {
  const q = head[Math.round((HEAD_LOW - 34) / HEAD_LOW * HEAD)], c = Math.cos(p.br), n = Math.sin(p.br), tip = p.br + q.a, up = EGG.up * p.ls * Math.min(1.1, p.qy ** .5);
  const ax = q.x * c - (q.y + 44) * n, ay = q.x * n + (q.y + 44) * c - 44, l = { x: ax + p.lx + Math.sin(tip) * up, y: ay + p.ly - Math.cos(tip) * up, tip, back: head.back };
  if (p.flat) { const s = Math.cos(p.spin); l.x = lerp(l.x, (LEVEL.leaf + p.far) * s, p.flat); l.y = lerp(l.y, -LEVEL.high - p.rise + LEVEL.deep * Math.sin(p.spin), p.flat); l.tip = lerp(tip, PI / 2 * s, p.flat); }
  return l;
}
function drawEgg(g, x, y, a, s = 1, sx = 1, sy = 1) { g.save(); g.translate(x, y); g.rotate(a); g.scale(EGG.k * s * sx, EGG.k * s * sy); g.drawImage(IMG.egg, -320, -215); g.restore(); }
function eggTrail(g, e) {
  const [from, to] = MOVES[e.move].act, pts = []; if (e.t < from - 1 || e.t > to + 4) return;
  for (let t = e.t; t >= Math.max(from - 3, e.t - (e.move === 'homer' ? 7 : 6)); t -= .3) { const p = wPose({ ...e, t }), l = eggSpot(p, headSpine(p, spine(p))); pts.push([l.x + Math.sin(l.tip) * 8 + p.bx, l.y - Math.cos(l.tip) * 8]); }
  if (pts.length < 3) return;
  for (let k = 0; k < 6; k++) for (let i = 1; i < pts.length - 1; i++) pts[i] = [0, 1].map(j => (pts[i - 1][j] + 2 * pts[i][j] + pts[i + 1][j]) / 4);
  const edge = (side, w) => pts.map(([x, y], i) => { const [x0, y0] = pts[Math.max(0, i - 1)], [x1, y1] = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(x1 - x0, y1 - y0) || 1, r = side * w * (1 - i / (pts.length - 1)); return [x - (y1 - y0) / d * r, y + (x1 - x0) / d * r]; });
  g.save(); g.globalAlpha *= clamp((to + 5 - e.t) / 5, 0, 1);
  for (const [w, a, b] of [[25, 'rgba(255,170,60,.6)', 'rgba(255,150,50,.08)'], [12, 'rgba(255,240,190,.85)', 'rgba(255,220,150,.1)']]) {
    const c = g.createLinearGradient(...pts[0], ...pts[pts.length - 1]); c.addColorStop(0, a); c.addColorStop(1, b);
    g.fillStyle = c; g.beginPath(); for (const q of [...edge(1, w), ...edge(-1, w).reverse()]) g.lineTo(...q); g.closePath(); g.fill();
  }
  g.restore();
}
function drawWarrior(g, e) {
  const p = wPose(e), flip = p.turn && Math.cos(p.turn) < 0 && !p.flat ? -1 : 1, body = spine(p), head = headSpine(p, body), egg = eggSpot(p, head), atk = e.state === 'atk';
  const put = () => { if (p.ey > .5) drawEgg(g, egg.x, egg.y, egg.tip + p.lr, p.ls, p.flat ? Math.max(.55, Math.abs(Math.cos(p.spin))) : 1); };
  g.save(); g.scale(e.face, 1);
  if (atk) wBack(g, e);
  if (atk && MOVES[e.move].trail) eggTrail(g, e);
  g.translate(p.bx, p.by);
  if (egg.back) put();
  g.save(); g.translate(0, -44); g.rotate(p.br); g.translate(0, 44);
  const P = slime(p, body, head), path = smoothPath(P), face = faceLayer(p.turn || 0, wFace(e)), low = 797 + BODY_LOW - HEAD_LOW * 2;
  g.save(); g.clip(path); drawPudding(g, P, path); drawShine(g, P);
  g.beginPath(); for (const q of alongStrip([[330, 610], ...HEAD_RIM.slice(3)], head, low, HEAD_LOW * 2 / HEAD, 45)) g.lineTo(...q); g.closePath(); g.fillStyle = '#4a2a20'; g.fill();
  drawStrip(g, IMG.glaze, head, HEAD_LOW, HEAD_LOW / HEAD, flip); drawBent(g, face, body, 1, 5, 21);
  g.restore(); g.lineWidth = SLIME.ink; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(path); g.restore();
  if (!egg.back) put();
  g.translate(-p.bx, -p.by);
  if (atk) wFront(g, e);
  g.restore();
}

/* ───── 特效 ───── */
const wGlow = (g, x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,170,60,${a})`); q.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const wLines = (g, x0, x1, ys, a = .8) => { g.lineCap = 'round'; ys.forEach((y, i) => { const o = i * 37 % 30, q = g.createLinearGradient(x0 + o, 0, x1, 0); q.addColorStop(0, 'rgba(255,226,170,0)'); q.addColorStop(1, `rgba(255,226,170,${a})`); g.strokeStyle = q; g.lineWidth = 3 + i % 3; g.beginPath(); g.moveTo(x0 + o, y); g.lineTo(x1, y); g.stroke(); }); };
const wBow = (g, x, y, r) => { g.save(); g.lineCap = 'round'; for (const [w, c] of [[11, 'rgba(255,170,60,.55)'], [5, '#ffe7b0']]) { g.beginPath(); g.ellipse(x - r * .55, y, r * .75, r, 0, -1.15, 1.15); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } g.restore(); };
// 陀螺的風圈：一圈圈套在身體的長軸上，後半圈畫在角色後面、前半圈畫在前面
function topRings(g, e, back) {
  const { go, hit, up } = e.move === 'rush' ? RUSH : GIANT, t = e.t; if (t <= go + 2 || t >= up) return;
  const p = wPose(e), k = t >= hit ? 1 - (t - hit) / (up - hit) : Math.min(1, (t - go) / 8);
  g.save(); g.translate(p.bx, p.by - 44); g.rotate(p.br); g.globalAlpha *= k; g.lineCap = 'round';
  for (const [y, r, o] of [[-58, 58, 0], [-22, 78, 2.1], [16, 74, 4.2], [50, 52, 1]]) {
    const a = p.turn * .9 + o, from = back ? PI : 0;
    for (const [w, c] of [[9, 'rgba(255,170,60,.45)'], [3.5, '#ffe7b0']]) for (const n of [0, PI]) {      // 只留下落在這半圈裡的弧
      g.beginPath(); let on = false; for (let i = 0; i <= 14; i++) { const q = a + n + i * .15, m = ((q - from) % TURN + TURN) % TURN; if (m < PI) { const x = Math.cos(q) * r, v = y + Math.sin(q) * r * .26; on ? g.lineTo(x, v) : g.moveTo(x, v); on = true; } else on = false; }
      g.lineWidth = w; g.strokeStyle = c; g.stroke();
    }
  }
  g.restore();
}
function wBack(g, e) {                            // 畫在角色後面
  const t = e.t;
  if (e.move === 'hammer' && t > 6 && t < 50) { const k = e.charge || 0; wGlow(g, -8, -52, 60 + 48 * k, .25 + .5 * k); }
  if (e.move === 'ram' && t > 6 && t < 26) wLines(g, -130, -34, [-78, -58, -38, -18]);
  if (e.move === 'rush') topRings(g, e, 1);
  if (e.move === 'rush') { if (t < 16) wGlow(g, 0, -46, 88, .5); else if (t < 50) wLines(g, -270, -30, [-94, -76, -58, -40, -22, -6], .9); }
  if (e.move === 'upper' && t < 17) wGlow(g, 40, -30, 84, .55 * t / 17);
  if (e.move === 'giant' && t < GIANT.go) wGlow(g, 0, -46, 96, .6 * t / GIANT.go);
  if (e.move === 'giant') { if (t > GIANT.go + 2 && t < GIANT.hit) wGlow(g, 0, -44, 112, .5); topRings(g, e, 1); }
  const fall = e.move === 'drop' && t > 16 && t < 24;
  if (fall) { g.save(); g.rotate(-PI / 2); wLines(g, 260, 80, [-34, -14, 10, 32]); g.restore(); }
}
function wFront(g, e) {
  if (e.move === 'giant' || e.move === 'rush') topRings(g, e, 0);
  if (e.move === 'ram' && e.t > 6 && e.t < 26) wBow(g, 66, -48, 58);
  if (e.move === 'rush' && e.t > 16 && e.t < 50) wBow(g, 138, -46, 62);
}
// 松花結晶：從地面往上長的羽狀結晶
let pineImg = null;                                                       // 松枝結晶先畫好一張，之後縮放貼上，手機才不會變慢
function pineSprite() {
  const h = 160, k = 3, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 200 * k; c.height = 190 * k; g.scale(k, k); g.translate(100, 178); g.lineCap = 'round';
  const draw = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -h); for (const f of [.16, .29, .42, .55, .67, .78, .88]) for (const s of [-1, 1]) { const b = h * .5 * (1.08 - f), X = s * b * .87, Y = -h * f - b * .5; g.moveTo(0, -h * f); g.lineTo(X, Y); for (const m of [.45, .72]) { const u = X * m, v = -h * f - b * .5 * m, w = b * .3 * (1.2 - m); g.moveTo(u, v); g.lineTo(u + s * w * .1, v - w); g.moveTo(u, v); g.lineTo(u + s * w * .95, v + w * .1); } } g.stroke(); };
  g.lineWidth = 9; g.strokeStyle = 'rgba(70,32,20,.85)'; draw(); g.lineWidth = 5.4; g.strokeStyle = '#f0a848'; draw(); g.lineWidth = 2.4; g.strokeStyle = '#fffbe8'; draw(); return c;
}
function pine(g, x, y, h, lean = 0, k = 1) {
  h *= k; if (h < 4) return; const q = h / 160; g.save(); g.translate(x, y); g.rotate(lean); g.drawImage(pineImg || (pineImg = pineSprite()), -100 * q, -178 * q, 200 * q, 190 * q); g.restore();
}
// 飛出去的皮蛋：扁扁地旋轉，外圍有一圈風痕
function drawDisc(g, s) {
  const t = s.age, d = Math.sign(s.vx) || 1;
  g.translate(0, -16); wLines(g, -d * 96, -d * 22, [-9, 1, 11]);
  g.strokeStyle = 'rgba(255,215,140,.75)'; g.lineWidth = 3; for (const r of [36, 42]) for (const a of [t, t + PI]) { g.beginPath(); g.ellipse(0, 0, r, r * .38, 0, a, a + 2.2); g.stroke(); }
  drawEgg(g, 0, 0, -.2 + .12 * Math.sin(t), 1.05, Math.cos(t * .9) < 0 ? -1 : 1, .72);
}
// 皮蛋衝擊波：貼著地面往前跑，三道尖峰從後到前一道比一道高，最前面那道最高（照 Kevin 的草圖）
const WAVE_SHAPE = new Path2D('M-128 4C-104 -18 -92 -42 -72 -69Q-70 -52 -76 -27C-54 -46 -36 -70 -34 -122C-18 -110 -22 -72 -32 -36C-6 -58 22 -108 16 -172C36 -148 36 -98 30 -62C26 -34 14 -14 0 4Q-64 12 -128 4Z');
const WAVE_IN = new Path2D('M-104 -10C-90 -28 -84 -40 -78 -54Q-78 -32 -84 -16C-56 -34 -38 -56 -30 -96Q-28 -52 -44 -18C-8 -40 18 -78 23 -136C30 -100 24 -44 -4 -8Q-56 0 -104 -10Z');
const WAVE_LINES = new Path2D('M-100 -10Q-92 -20 -87 -32M-55 -20Q-40 -44 -37 -68M-19 -22Q6 -48 10 -76M-12 -21Q8 -42 13 -62');
function drawWave(g, s) {
  const k = easeOut(clamp(s.age / 6, 0, 1)), out = clamp((s.age - WAVE.go) / WAVE.fade, 0, 1), d = s.dir, z = waveSize(s.age);
  g.save(); g.scale(d * z, z); g.globalAlpha *= 1 - out * out;
  wLines(g, -210, -96, [-34, -18, -5], .75);
  g.save(); g.translate(0, 2); g.transform(1, 0, -.12 * (1 - k) + .02 * Math.sin(s.age * .9), 1, 0, 0); g.scale(.7 + .3 * k + .1 * out, k * (1 - .6 * out) * (1 + .04 * Math.sin(s.age * 1.3)));
  const c = g.createLinearGradient(0, -170, 0, 6); c.addColorStop(0, '#ffe3a0'); c.addColorStop(.45, '#f0a038'); c.addColorStop(1, '#8a4a22');
  g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = INK; g.stroke(WAVE_SHAPE); g.fillStyle = c; g.fill(WAVE_SHAPE);
  g.fillStyle = 'rgba(255,246,214,.5)'; g.fill(WAVE_IN); g.lineWidth = 3.2; g.strokeStyle = '#7a3f1e'; g.stroke(WAVE_LINES);
  g.restore(); g.restore();
}
// 千年皮蛋的爆炸：貼著地面往左右和上方炸開的雲，雲邊插著松花結晶，中間是皮蛋撞出來的尖角（照 Kevin 的草圖）
const BOOM = [[-.05, .23, 1.06], [.3, .3, .92], [.66, .21, 1.12], [.98, .34, .86], [1.42, .24, 1.12], [1.8, .33, .9], [2.2, .22, 1.1], [2.56, .32, .9], [2.94, .2, 1.1], [PI + .06, .27, .98]];      // 每朵雲的角度、大小、離中心多遠，故意不整齊
function drawBoom(g, t) {
  const R = GIANT.r, k = easeOut(clamp(t / 9, 0, 1)) * .94 + t * .0016, out = clamp((t - 24) / (GIANT.fade - 24), 0, 1);
  g.save(); g.globalAlpha *= 1 - out ** 3; wGlow(g, 0, -60, R * 1.35 * k, .6);
  const lobes = BOOM.map(([a, r, m], i) => [Math.cos(a) * R * .74 * m * k, -Math.sin(a) * R * .68 * m * k - 14 - out * (24 + i * 17 % 40), R * r * k * (1 - .55 * out) * (1 + .05 * Math.sin(t * .8 + i * 2.1)), a]);
  const cloud = (q, sx, grow, c) => { g.fillStyle = c; g.beginPath(); for (const [x, y, r] of lobes) { const X = x * sx, Y = y * sx, n = r * q + grow; g.moveTo(X + n, Y); g.arc(X, Y, n, 0, 7); } g.moveTo(R * .78 * sx * k * (1 - .4 * out) + grow, -R * .2 * sx * k); g.ellipse(0, -R * .2 * sx * k, R * .78 * sx * k * (1 - .4 * out) + grow, R * .46 * sx * k * (1 - .4 * out) + grow, 0, 0, 7); g.fill(); };
  g.save(); g.beginPath(); g.rect(-R * 2, -R * 2, R * 4, R * 2 + 14); g.clip();      // 地面以下不畫
  lobes.forEach(([x, y, r, a], i) => pine(g, x + Math.cos(a) * r * .3, y - Math.sin(a) * r * .3, r * 1.25, PI / 2 - a + (i % 2 ? .16 : -.16), 1 - out));
  cloud(1, 1, 5, INK); cloud(1, 1, 0, '#a5562a'); cloud(.84, .95, 0, '#f0a038'); cloud(.8, .76, 0, '#ffd98a');
  g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(110,52,24,.75)'; for (const [x, y, r, a] of lobes) { g.beginPath(); g.arc(x * .97, y * .97, r * .62, -a - .75, -a + .75); g.stroke(); }
  g.restore();
  for (const ink of [5, 0]) { g.fillStyle = ink ? INK : '#ffe3a0'; g.beginPath(); for (let i = 0; i < 13; i++) { const x = (i - 6) * R * .165 * k, n = (27 + i * 23 % 17) * k * (1 - .7 * out) + ink; g.moveTo(x + n, -4); g.ellipse(x, -4, n, n * .62, 0, 0, 7); } g.fill(); }      // 地面上往兩邊捲的煙
  if (t < 26) { const q = easeOut(clamp(t / 5, 0, 1)) * (1 - clamp((t - 12) / 14, 0, 1)); g.fillStyle = '#fffbe8'; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = PI * i / 14, n = (i % 2 ? .3 : .3 + .42 * (i % 4 ? 1 : .72)) * R * q; g.lineTo(-Math.cos(a) * n, -Math.sin(a) * n); } g.closePath(); g.fill(); }
  g.restore();
}
function wScene(g, all, at) { const b = G.giant; if (b) all.push({ z: b.z - .01, paint: () => at({ x: b.x, z: b.z }, () => drawBoom(g, b.t)) }); }

/* ───── 規則 ───── */
function wNext(h, a) {                            // 目前狀態按下 a 會出什麼招
  const air = h.y > 0, m = h.state === 'atk' ? h.move : null;
  if (h.noEgg) return !air && !m && (a === 'light' || a === 'heavy') ? 'ram' : null;      // 皮蛋飛出去時只能用身體撞
  if (['giant', 'rush', 'upper'].includes(a)) return air ? null : a;
  if (a === 'magic') return air ? null : 'disc';
  if (air) return a === 'heavy' ? (m === 'drop' ? null : 'drop') : m === 'air1' ? 'air2' : m || h.airUsed ? null : 'air1';
  if (h.running && !m) return 'ram';
  if (a === 'light') return { tap: 'back', back: 'cap' }[m] || 'tap';
  return { tap: 'scoop', back: 'scoop', cap: 'homer' }[m] || 'hammer';
}
function wStart(h, name) {
  h.charge = 0; h.held = false;
  if (name === 'hammer' && h.counterT > 0) { h.charge = 1; h.t = HAMMER.full; fx('word', { s: '反擊！', x: h.x, y: 165, z: h.z, vy: .6, life: 40, color: '#ffd98a' }); }
  if (name === 'hammer') h.counterT = 0;
  if (name === 'drop') { h.vy = 6; h.vx *= .4; }
  if (['rush', 'upper', 'giant'].includes(name)) { h.running = false; h.vx = 0; Input.rumble(500, .6); }
  if (name === 'upper') h.inv = Math.max(h.inv, 20);
  if (name === 'giant') { h.inv = 128; G.dark = 70; }
}
// 蓄力會改變皮蛋重槌的威力，其他招式照表
function moveOf(h) {
  const m = MOVES[h.move]; if (h.move !== 'hammer') return m;
  const k = h.charge || 0, full = k >= 1;
  return { ...m, dmg: Math.round(lerp(...HAMMER.dmg, k)), power: full ? 3 : 1, stop: full ? 14 : 8, launch: full ? [8, 8] : null };
}
const armored = (h, heavy) => { const m = h.who === 'egg' && h.state === 'atk' && MOVES[h.move]; return !!m?.armor && h.t >= m.armor[0] && h.t <= m.armor[1] && (!heavy || !!m.tough); };
const wNear = (h, f, reach) => f.hp > 0 && Math.abs(f.z - h.z) < .55 && Math.abs(f.x - h.x) < reach * laneScale(h.z) + f.w / 2;
const crack = (x, z, r) => { fx('ring', { x, y: 2, z, r, life: 20, flat: 1, color: '#ffd08a' }); fx('ring', { x, y: 2, z, r: r * .7, life: 16, flat: 1, color: '#fff3d6' }); for (const d of [-1, 1]) fx('puff', { x: x + d * r * .5, y: 5, z, r: 16, life: 18, vx: d * 2 }); };

function wAttack(h, m) {                          // 每一步，在共用的判定之前。回傳 true 表示這一格不用再往下算
  const t = h.t;
  if (h.move === 'hammer') {
    if (t <= HAMMER.full && !h.charge) {
      const hold = G.mode === 'play' && Input.held.heavy;
      if (hold && t >= HAMMER.full) { h.charge = 1; Sound.play('parry'); fx('star', { x: h.x - h.face * 40, y: 104, z: h.z, r: 26, life: 14, color: '#fff', rot: 0 }); }
      else if (!hold && t >= HAMMER.quick) { h.charge = Math.min(.99, (t - HAMMER.quick) / (HAMMER.full - HAMMER.quick)); h.t = HAMMER.full; h.held = false; }
      if (h.charge < 1) return true;
      h.held = true;
    }
    if (h.held && t <= HAMMER.full + 1) { if (G.mode === 'play' && Input.held.heavy) { h.t = HAMMER.full; return true; } h.held = false; }
    if (t === m.act[0] + 2) { const x = h.x + h.face * 108 * laneScale(h.z), full = h.charge >= 1; Sound.play(full ? 'slam' : 'land'); shake(full ? 12 : 5); crack(x, h.z, full ? 110 : 66); }
  }
  if (h.move === 'cap' && t === 17) { crack(h.x + h.face * 95 * laneScale(h.z), h.z, 60); shake(4); }
  if (h.move === 'disc' && t === m.act[0]) {
    h.noEgg = true; Sound.play('swingBig');
    G.shots.push({ kind: 'disc', x: h.x + h.face * 50, y: 34, z: h.z, w: 74, h: 44, vx: h.face, dir: h.face, x0: h.x + h.face * 50, dmg: m.dmg, life: 400, age: 0, hits: new Set() });
  }
  if (h.move === 'drop') {
    if (t >= 16 && t < 24) {
      h.vy = -18; h.vx *= .8;
      for (const f of G.foes) if (!h.hits.has(f.id) && wNear(h, f, 46) && h.y - 50 < f.y + f.h && h.y > f.y && strike(f, { ...m, launch: [2, -9] }, Math.sign(f.x - h.x) || h.face, h.x)) h.hits.set(f.id, t);
      if (h.y - 18 <= 36) {                      // 皮蛋碰到地面
        h.y = 0; h.vy = 0; h.jumps = 0; h.airUsed = false; h.t = 24; Sound.play('slam'); shake(11); Input.rumble(160, .8); crack(h.x, h.z, 135);
        for (const f of G.foes) if (!h.hits.has(f.id) && wNear(h, f, 128) && f.y < 60 && strike(f, m, Math.sign(f.x - h.x) || h.face, h.x)) h.hits.set(f.id, 24);
      } else if (t > 21) h.t = 21;
    }
  }
  if (h.move === 'rush') {
    if (t === m.act[0]) { Sound.play('jet'); shake(7); fx('word', { s: '皮蛋突進！', x: h.x, y: 175, z: h.z, vy: .5, life: 44, color: '#ffd98a' }); }
    if (t >= m.act[0] && t <= m.act[1]) { h.vx = h.face * lerp(30, 20, (t - m.act[0]) / 32); if (t % 3 === 0) fx('puff', { x: h.x - h.face * 40, y: 5, z: h.z, r: 15, life: 16 }); }
  }
  if (m.carry && t > m.act[0] && t <= m.act[1]) {      // 撞到的敵人頂在前面一起走，最後撞飛
    const end = t === m.act[1];
    for (const f of G.foes) if (h.hits.has(f.id) && f.hp > 0 && wNear(h, f, h.move === 'rush' ? 180 : 150)) {
      if (end && h.move === 'rush') { strike(f, m.end, h.face, h.x); continue; }
      if (f.d.armor && f.state !== 'dizzy' || ['air', 'down', 'getup'].includes(f.state)) continue;
      if (end) { launch(f, h.face * 6, 7); continue; }
      f.x += (h.x + h.face * (h.move === 'rush' ? 112 : 74) * laneScale(h.z) - f.x) * .5; f.vx = h.vx; if (f.state === 'hurt') f.stun = f.t + 14;
    }
  }
  if (h.move === 'upper') {
    const a = m.act[0], y = t > a && t < 38 ? 46 * Math.sin(PI * (t - a) / (38 - a)) : 0;
    h.y = y; h.vy = y > 0 ? GRAV : 0;            // 出拳時小小跳起來，高度照公式走，抵銷重力
    if (t === 38) { Sound.play('land'); fx('puff', { x: h.x, y: 4, z: h.z, r: 16, life: 16 }); }
    if (t === a + 2) {
      const k = laneScale(h.z), x = h.x + h.face * WAVE.from * k; Sound.play('ult'); Sound.play('slam'); shake(9); Input.rumble(260, 1); crack(x, h.z, 70);
      fx('word', { s: '皮蛋衝擊波！', x: h.x, y: 262, z: h.z, vy: .3, life: 46, color: '#ffd98a' });
      G.shots.push({ kind: 'wave', x, x0: x, y: 0, z: h.lane, w: WAVE.w, h: WAVE.h, vx: h.face, dir: h.face, dmg: WAVE.dmg, life: 2, age: 0, hits: new Set() });
    }
  }
  if (h.move === 'giant') {
    const { go, hit, far, high } = GIANT, k = (t - go) / (hit - go), fly = t >= go && t < hit;
    if (t === go) { Sound.play('wind'); Sound.play('jump2'); crack(h.x, h.z, 80); fx('word', { s: '千年皮蛋！', x: h.x, y: -75, z: h.z, vy: .1, life: 46, color: '#ffd98a', size: 54 }); }
    h.vx = fly ? h.face * far * laneScale(h.z) / (hit - go) : 0;
    h.y = fly ? 34 * k + high * 4 * k * (1 - k) : 0; h.vy = h.y > 0 ? GRAV : 0;      // 拋物線照公式走，抵銷重力；最後 34 是皮蛋碰到地面的高度
    if (fly && t % 4 === 0) fx('ghost', { x: h.x, y: h.y, z: h.z, life: 8, flat: 1, e: { ...h } });
    if (t < hit) for (const f of G.foes) if (busy(f)) { setState(f, 'recover'); f.atk = null; }
    if (t === hit) {
      G.giant = { x: h.x, z: h.z, t: 0 }; G.flash = 8; shake(26); Sound.play('slam'); Sound.play('hitBig'); Sound.play('ult'); Input.rumble(600, 1); h.jumps = 0; h.airUsed = false;
      for (let l = 0; l < 3; l++) fx('ring', { x: h.x, y: 2, z: l, r: GIANT.r * 1.15, life: 26, flat: 1, color: '#ffd98a' });
      burst(h.x, 40, h.z, 26, ['#ffb13b', '#ffe08a', '#7a3f1e', '#6f8f78'], 13);
      const near = o => Math.abs(o.x - h.x) < GIANT.r * laneScale(o.z) + (o.w || 0) / 2;
      for (const s of G.shots) if (s.foe && near(s)) s.life = 0;
      for (const f of G.foes) if (f.hp > 0 && near(f)) { if (f.state === 'getup') setState(f, 'hurt'); strike(f, { dmg: GIANT.dmg, launch: [12, 13], power: 3, stop: 12 }, Math.sign(f.x - h.x) || h.face, f.x, true); }
    }
    if (t === 106) { h.squash = .7; Sound.play('land'); }
  }
  return false;
}
// 皮蛋飛盤：先往前減速，到最遠處折返，追著主角飛回頭上。去和回各打一次
function stepDisc(s) {
  const h = G.hero, t = ++s.age, was = s.x; s.life = 2;
  if (t <= DISC.out) { s.x = s.x0 + s.dir * (DISC.far - 50) * laneScale(s.z) * Math.sin(PI / 2 * t / DISC.out); if (t === DISC.out) s.hits.clear(); }
  else {
    const dx = h.x - s.x, dy = h.y + 62 - s.y, v = Math.min(26, 5 + (t - DISC.out) * 1.4), d = Math.hypot(dx, dy) || 1;
    s.z = lerp(s.z, h.z, .3);
    if (d < v + 16) { s.life = 0; h.noEgg = false; h.squash = Math.max(h.squash, .7); Sound.play('land'); fx('ring', { x: h.x, y: h.y + 100, z: h.z, r: 34, life: 12, color: '#ffd98a' }); return; }
    s.x += dx / d * v; s.y += dy / d * v;
  }
  s.vx = s.x - was || s.vx;
  const hit = o => Math.abs(o.z - s.z) < .55 && Math.abs(o.x - s.x) < (o.w + s.w) / 2 && o.y < s.y + s.h && o.y + o.h > s.y;
  for (const f of G.foes) if (!s.hits.has(f.id) && hit(f) && strike(f, { dmg: s.dmg, kb: 3.5, power: 1, stop: 4 }, Math.sign(s.vx), s.x - Math.sign(s.vx) * 60)) s.hits.add(f.id);
  for (const o of G.shots) if (o.foe && hit(o)) { o.life = 0; burst(o.x, o.y + 16, o.z, 8, ['#ffb13b', '#ffe08a'], 5); }
}
// 皮蛋衝擊波：一開始衝得快，慢慢停下來消失。每個敵人打一次，碰到的火球也會被沖掉
function stepWave(s) {
  const t = ++s.age, k = laneScale(s.z), z = waveSize(t), was = s.x; s.life = 2;
  s.x = s.x0 + s.dir * WAVE.far * k * waveRun(t); s.vx = s.x - was || s.dir;
  if (t > WAVE.go + WAVE.fade) { s.life = 0; return; }
  if (t % 3 === 0 && t < WAVE.go) fx('puff', { x: s.x - s.dir * rand(30, 120) * z * k, y: 5, z: s.z, r: rand(10, 16), life: 18, vx: -s.dir });
  if (t > WAVE.go + 2) return;
  const c = s.x - s.dir * 34 * z * k, hit = o => Math.abs(o.z - s.z) < .55 && Math.abs(o.x - c) < (o.w + s.w * z * k) / 2 && o.y < s.h * z;      // 圖的前緣在 x，判定的中心往後一點
  for (const f of G.foes) if (!s.hits.has(f.id) && hit(f) && strike(f, { dmg: s.dmg, launch: [9, 11], power: 3, stop: 6 }, s.dir, s.x - s.dir * 60, true)) s.hits.add(f.id);
  for (const o of G.shots) if (o.foe && hit(o)) { o.life = 0; burst(o.x, o.y + 16, o.z, 8, ['#ffb13b', '#ffe08a'], 5); }
}
