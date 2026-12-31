// Copyright 2026 caraprince
// SPDX-License-Identifier: Apache-2.0
'use strict';
// 蒜頭布丁（速度型）：能力、招式、動作、判定和特效。h.who 是 'garlic' 時用這裡的規則。
// 外形沿用 art.js 的史萊姆，換上糖漿（IMG.gglaze）、蒜頭（IMG.bulb）和蒜苗葉（IMG.sprout）。

const SWIFT = { ...HERO, hp: 90, bars: 4, walk: 5.6, run: 10.5, dodge: 19.5, gain: 2.2, fade: .012, crit: { odds: .2, mul: [1.5, 2] } };      // dodge 閃躲的初速，另外兩隻是 13，距離跟著等比例變長；fade 連擊越多傷害扣得越少，這個角色打的下數多，扣得比別人慢；crit 爆擊的機率和倍率

/* 欄位跟 MOVES 一樣。quick 出招中隨時可以用閃躲取消；both 前後都打得到，敵人往外飛 */
Object.assign(MOVES, {
  s1: { dur: 18, act: [4, 8], box: [0, 118, 0, 125], dmg: 4, kb: 2, stop: 2, next: 9, push: 2.4, quick: 1, snd: 'swing', trail: 1 },
  s2: { dur: 18, act: [4, 8], box: [0, 118, 0, 130], dmg: 4, kb: 2, stop: 2, next: 9, push: 2.2, quick: 1, snd: 'swing', trail: 1 },
  s3: { dur: 18, act: [4, 8], box: [0, 130, 0, 125], dmg: 5, kb: 2, stop: 2, next: 9, push: 3, quick: 1, snd: 'swing', trail: 1 },
  s4: { dur: 20, act: [5, 9], box: [0, 138, 0, 105], dmg: 5, kb: 2, stop: 3, next: 11, push: 2.4, quick: 1, snd: 'swing', trail: 1 },
  s5: { dur: 28, act: [7, 13], box: [0, 172, 0, 100], dmg: 8, launch: [10, 5.5], power: 2, stop: 7, next: 20, push: 5, quick: 1, snd: 'swingBig', trail: 1 },
  rise: { dur: 32, act: [6, 13], box: [-5, 104, 0, 165], dmg: 8, launch: [1.2, 14.2], power: 2, stop: 6, next: 15, push: 2.4, quick: 1, snd: 'swingBig', trail: 1 },
  whirl: { dur: 48, act: [7, 34], box: [-102, 102, 0, 120], both: 1, dmg: 4, kb: .5, rehit: 8, power: 1, stop: 2, next: 40, snd: 'wind', end: { dmg: 8, launch: [12, 7], power: 3, bowl: 1, stop: 10 } },
  dart: { dur: 14, act: [5, 6], box: null, dmg: 4, next: 10, quick: 1, snd: 'swing' },
  dart5: { dur: 38, act: [5, 6], box: null, dmg: 4, next: 34, snd: 'swing' },
  slip: { dur: 32, act: [5, 20], box: [-26, 56, 0, 70], dmg: 10, kb: 1, power: 1, stop: 6, next: 24, snd: 'slide' },
  blink: { dur: 22, act: [6, 12], box: null, dmg: 0, next: 15, cost: 20, snd: 'blink' },
  a1: { dur: 13, act: [3, 7], box: [-10, 112, -45, 115], dmg: 4, air: 1, stop: 2, next: 7, quick: 1, snd: 'swing', trail: 1 },
  a2: { dur: 13, act: [3, 7], box: [-10, 112, -45, 125], dmg: 4, air: 1, stop: 2, next: 7, quick: 1, snd: 'swing', trail: 1 },
  a3: { dur: 13, act: [3, 7], box: [-10, 112, -45, 115], dmg: 4, air: 1, stop: 2, next: 7, quick: 1, snd: 'swing', trail: 1 },
  a4: { dur: 24, act: [4, 15], box: [-98, 98, -45, 120], both: 1, dmg: 7, launch: [8, 5], power: 2, air: 1, stop: 6, next: 20, quick: 1, snd: 'swingBig' },
  dive: { dur: 38, act: [8, 24], box: [-34, 56, -30, 84], dmg: 10, launch: [3, 8], power: 2, stop: 5, next: 32, snd: 'swingBig' },
  adash: { dur: 22, act: [3, 15], box: null, dmg: 0, next: 9, snd: 'slide' },
  cut: { dur: 62, act: [14, 28], box: null, dmg: 40, launch: [3, 10], power: 3, stop: 12, next: 54, cost: 50, snd: 'ult' },
  zig: { dur: 88, act: [14, 63], box: null, dmg: 7, kb: .5, power: 1, stop: 2, next: 82, cost: 50, snd: 'ult', end: { dmg: 17, launch: [4, 9], power: 3, stop: 11 } },
  unseen: { dur: 142, act: [14, 104], box: null, dmg: 3.6, kb: 0, power: 1, stop: 0, next: 132, cost: 100, snd: 'ult', end: { dmg: 3.6, launch: [11, 12], power: 3, stop: 14 } }
});
const G_COMMANDS = [['unseen', 'UDBF'], ['cut', 'FF'], ['zig', 'DU']];
const DART = { max: 5, from: 46, y: 46, far: 235, v: 15 };              // 飛鏢最多幾發、從哪裡射出、飛多遠（約三個身長）、多快
const dodgeFar = v => { let x = 0; for (let t = 0; t < 40; t++) x += v *= t > HERO.dodgeT ? .65 : t > 9 ? .86 : .97; return x; };      // 初速 v 的閃躲會滑多遠，照 stepHero 的減速算
const BLINK = { far: 2 * dodgeFar(SWIFT.dodge), at: 9 };                // 蒜影步移動多遠（閃躲的兩倍，會跟著閃躲一起變）、第幾格換位置
const SLIP = { far: 235, from: 4, to: 21 }, slipRun = t => easeOut(clamp((t - SLIP.from) / (SLIP.to - SLIP.from), 0, 1));
const DIVE = { vx: 13.5, vy: 14.5 };                                    // 俯衝往前、往下的速度
const CUT = { from: 14, hit: 28, out: 42 };                             // 蒜影一閃：第幾格瞬移到畫面邊緣並揮出橫刀、敵人第幾格才一起被斬開、第幾格轉身
// 蒜影連閃的路線，照 Kevin 的草圖：[往前多遠, 多高]。前三刀是往前上、往後橫越、往前上；他後來再加一刀，所以接著往後上、往前上到最高點，最後垂直劈到地面
const ZIG = { path: [[0, 0], [203, 128], [-90, 157], [160, 346], [-72, 432], [63, 540], [63, 0]], last: 5, at: [14, 22, 30, 38, 46, 60], hit: 62, lift: [40, 140, 250, 350, 445], reach: 110, rush: { at: 13, v: 30, far: 260, gap: 30, miss: 74, back: 25 } };      // at 每一段第幾格出發，hit 最後一劈打中，lift 敵人被帶到多高，reach 離刀光多近會被打到；rush 出招前先往前衝：第幾格開始、多快、最遠多遠、離敵人多近算碰到，沒碰到就跳到 miss 收招，還多少魔力（消耗的一半）
const zigSeg = t => { let i = 0; while (i < ZIG.last && t >= ZIG.at[i + 1]) i++; return i; }, zigGo = (i, t) => easeOut(clamp((t - ZIG.at[i] + 1) / 3, 0, 1));      // 現在是第幾段、這一段走了幾成（三格就到）
function zigPoint(h, i) {                         // 路線上第 i 個點的位置。太靠近畫面邊緣時整條路線往內移
  if (!i) return [h.x0, 0];
  const k = laneScale(h.z), [L, R] = bounds(), xs = ZIG.path.map(p => p[0] * h.dir0 * k), base = clamp(h.x0, L - Math.min(...xs), R - Math.max(...xs));
  return [base + xs[i], ZIG.path[i][1]];
}
// 蒜影無閃：run 開始橫衝（v 多快），碰到第一個敵人就跳到 gone 消失，from 起每 every 格一刀，hit 是第 cuts 刀，同時現身；一路都沒碰到人就跳到 miss 收招，還一半能量。同一條線上離目標 near 以內的敵人也會被切到，兩刀中一刀
const UNSEEN = { run: 14, v: 34, reach: 30, gone: 20, from: 26, every: 2, cuts: 36, hit: 106, miss: 120, back: 50, near: 190 };
const HASTE = { every: 10, step: .05, max: 3 };                          // 越打越快：每幾下加快多少，最多加幾次
const DODGED = { window: 10, slow: 30, mp: 10 };                         // 完美閃躲：閃開後幾格內被打到才算、周圍慢多久、回多少能量
const BACKSTAB = 1.5;

/* ───── 動作 ───── */
// 姿勢欄位跟 POSE 一樣；lr 是蒜頭相對頭頂的角度，ls 蒜頭大小；fa 葉子再轉多少，fl 葉子多長，fw 葉子張多開；fan 葉子像螺旋槳水平張開多少；turn 自轉；see 看得到多少
const GPOSE = { ...POSE, fa: 0, fl: 1, fw: 1, fan: 0, see: 1 }, GWIDE = .88, BULB = { up: 7, k: .118, neck: 140 };
const G_ANIM = {
  s1: [[0, { bend: -.1, hr: -.3 }], [3, { bend: -.26, hr: -1, hl: 1.15, hx: -6 }], [5, { bend: .2, hr: .7, hl: 1.45, hx: 8, fl: 1.6, fw: .6 }], [7, { bend: .36, hr: 1.5, hl: 1.65, hx: 16, hw: .88, fl: 1.9, fw: .55 }], [10, { bend: .34, hr: 1.6, hl: 1.4, hx: 15, hw: .9, fl: 1.5, fw: .7 }], [18, {}]],
  s2: [[0, { bend: .3, hr: 1.4, hl: 1.3, hx: 14 }], [3, { bend: .42, hr: 1.8, hl: 1.25, hx: 15, hy: 4, qy: .9, qx: 1.06 }], [5, { bend: .22, hr: 1, hl: 1.55, hx: 13, hw: .88, fl: 1.7, fw: .55 }], [7, { bend: 0, hr: .1, hl: 1.7, hy: -7, hw: .86, fl: 1.9, fw: .55 }], [10, { bend: -.16, hr: -.5, hl: 1.35, fl: 1.4, fw: .7 }], [18, {}]],
  s3: [[0, { bend: -.16, hr: -.5, bx: 4 }], [3, { bend: -.2, hr: -.85, hl: 1.2, hx: -4, bx: 8 }], [5, { bend: .24, hr: .8, hl: 1.5, hx: 9, bx: 14, fl: 1.7, fw: .55 }], [7, { bend: .4, hr: 1.65, hl: 1.7, hx: 17, hy: 2, hw: .87, bx: 18, fl: 2, fw: .5 }], [10, { bend: .36, hr: 1.75, hl: 1.45, hx: 16, hw: .9, bx: 18, fl: 1.5, fw: .7 }], [18, { bx: 18 }]],
  s4: [[0, { bend: .28, hr: 1.2, hl: 1.3, hx: 12 }], [3, { flat: 1, spin: 2.7, rise: 6, far: -56, bend: .26, hl: 1.35, hw: .9 }], [5, { flat: 1, spin: 2.2, rise: 9, far: -48, bend: .3, hl: 1.5, hw: .88, fl: 1.5, fw: .6 }], [8, { flat: 1, spin: .1, rise: 13, far: -34, bend: .34, hl: 1.65, hw: .86, fl: 2, fw: .5 }], [11, { flat: 1, spin: -.15, rise: 14, far: -40, bend: .28, hl: 1.5, hw: .88, fl: 1.5, fw: .7 }], [20, {}]],
  s5: [[0, { hr: -.1 }], [5, { bend: -.3, hr: -.7, hl: .84, hx: -12, qx: 1.08, qy: .92, fl: .8 }], [7, { flat: 1, rise: 13, bend: .34, far: -34, hl: 1.75, hw: .84, bx: 10, fl: 2, fw: .38 }], [10, { flat: 1, rise: 13, bend: .42, far: -18, hl: 2, hw: .8, bx: 16, fl: 2.4, fw: .32 }], [14, { flat: 1, rise: 13, bend: .36, far: -28, hl: 1.8, hw: .82, bx: 14, fl: 1.9, fw: .4 }], [20, { bend: -.06, hr: -.25, hl: .95, bx: 6 }], [28, {}]],
  rise: [[0, { bend: .18, hr: .7 }], [5, { bend: .46, hr: 1.8, hl: 1.25, hx: 14, hy: 4, qy: .82, qx: 1.12 }], [7, { bend: .34, hr: 1.3, hl: 1.6, hx: 15, hw: .88, fl: 1.7, fw: .55 }], [10, { bend: 0, st: 1.14, hr: .1, hl: 1.95, hy: -8, hw: .84, qy: 1.1, qx: .92, fl: 2.1, fw: .5 }], [15, { bend: -.16, hr: -.5, hl: 1.5, hy: -4, br: -.12, fl: 1.7, fw: .6 }], [24, { hr: -.15, qy: 1.05, qx: .96 }], [32, {}]],
  whirl: [[0, { bend: .1, hr: .3 }], [6, { qy: .8, qx: 1.14, hr: -.2, fl: .8 }], [10, { qy: 1.14, qx: .92, fan: 1, by: -4, br: .1 }], [30, { qy: 1.18, qx: .9, fan: 1.2, by: -5, br: .13 }], [35, { qy: 1.05, fan: .9 }], [41, { qy: .88, qx: 1.1, fan: 0, hr: .15 }], [48, {}]],
  dart: [[0, { hr: -.1 }], [3, { bend: -.2, hr: -.85, hl: 1.15, hx: -7 }], [5, { bend: .28, hr: .9, hl: 1.45, hx: 13, hw: .9, fl: 1.4, fw: .7 }], [7, { bend: .28, hr: 1, hl: 1.35, hx: 12, hw: .92 }], [14, {}]],
  slip: [[0, { br: .1, qy: .92 }], [4, { br: -.1, qy: .66, qx: 1.24, hr: -.3 }], [6, { qy: .56, qx: 1.42, bend: .5, hr: .9, hl: 1.1, hx: 10, fa: -2.25, fl: 2.1, fw: .62 }], [18, { qy: .56, qx: 1.42, bend: .5, hr: .9, hl: 1.1, hx: 10, fa: -2.25, fl: 2.1, fw: .62 }], [22, { qy: .76, qx: 1.18, hr: -.45, bend: -.2, fa: -.3 }], [27, { qy: 1.06, qx: .96, hr: .15 }], [32, {}]],
  blink: [[0, {}], [4, { qy: .72, qx: 1.18, hr: .1 }], [6, { qy: 1.3, qx: .5, hr: .2, see: .8 }], [7, { qy: 1.4, qx: .22, see: 0 }], [11, { qy: 1.4, qx: .22, see: 0 }], [13, { qy: 1.24, qx: .7, hr: .15, see: 1 }], [16, { qy: .86, qx: 1.12, hr: -.2 }], [22, {}]],
  a1: [[0, { br: -.12, hr: -.6 }], [3, { br: .1, bend: .15, hr: .6, hl: 1.5, hx: 10, hw: .9, fl: 1.6, fw: .6 }], [5, { br: .15, bend: .25, hr: 1.3, hl: 1.65, hx: 14, hw: .88, fl: 1.9, fw: .55 }], [8, { br: .14, bend: .28, hr: 1.5, hl: 1.4, hx: 13, hw: .9, fl: 1.5, fw: .7 }], [13, { hr: .9 }]],
  a2: [[0, { br: .14, bend: .28, hr: 1.5, hl: 1.3, hx: 13 }], [3, { br: 0, hr: .8, hl: 1.6, hx: 11, hw: .88, fl: 1.7, fw: .55 }], [5, { br: -.08, bend: -.05, hr: .05, hl: 1.7, hy: -6, hw: .87, fl: 1.9, fw: .55 }], [8, { br: -.12, bend: -.16, hr: -.5, hl: 1.35, fl: 1.4, fw: .7 }], [13, { hr: -.5 }]],
  a4: [[0, { br: -.1, hr: -.5 }], [4, { qy: .84, qx: 1.1, hr: -.1, fl: .9 }], [6, { qy: 1.12, qx: .93, fan: 1 }], [14, { qy: 1.14, qx: .92, fan: 1.25 }], [18, { fan: .2 }], [24, {}]],
  dive: [[0, {}], [5, { br: -.35, qy: .84, qx: 1.1, hr: -.3 }], [8, { br: 1.5, qy: 1.05, qx: .96 }], [10, { br: 2.2, qy: 1.2, qx: .88, fa: -2.35, fl: 2.1, fw: .62 }], [23, { br: 2.2, qy: 1.24, qx: .86, fa: -2.35, fl: 2.1, fw: .62 }], [27, { br: 5.4, qy: .8, qx: 1.14 }], [31, { br: TURN, qy: .82, qx: 1.14 }], [38, { br: TURN }]],
  adash: [[0, { qy: .8, qx: 1.14 }], [3, { br: 1.3, qy: 1.12, qx: .9, fa: -2.35, fl: 2.1, fw: .62 }], [6, { br: 1.42, qy: 1.3, qx: .8, fa: -2.35, fl: 2.1, fw: .62 }], [13, { br: 1.42, qy: 1.26, qx: .82, fa: -2.35, fl: 2.1, fw: .62 }], [17, { br: .2, qy: .92, qx: 1.08, hr: -.3 }], [22, {}]],
  cut: [[0, {}], [8, { qy: .66, qx: 1.24, hr: -.2, bend: -.1 }], [13, { qy: .7, qx: 1.2, br: .15, hr: .2 }], [15, { bend: .4, hr: 1.5, hl: 1.55, hx: 12, hw: .9, qy: .7, qx: 1.26, fa: -.5, fl: 2, fw: .55 }], [24, { bend: .32, hr: 1.15, hl: 1.25, hx: 9, qy: .72, qx: 1.22, fa: -.6, fl: 1.4, fw: .7 }], [40, { bend: .3, hr: 1.1, hl: 1.2, hx: 8, qy: .74, qx: 1.2, fa: -.6, fl: 1.2 }], [50, { bend: -.05, hr: -.15, qy: 1.05, qx: .96 }], [62, {}]],
  zig: [[0, {}], [9, { qy: .62, qx: 1.28 }], [13, { qy: .74, qx: 1.18 }], [14, { br: 1, qy: 1.3, qx: .78, fa: -2.35, fl: 2.1, fw: .62 }], [62, { br: PI, qy: 1.3, qx: .78, fa: -2.35, fl: 2.1, fw: .62 }], [64, { br: PI, qy: .72, qx: 1.22, fa: -1.6, fl: 1.4, by: -14 }], [69, { br: 5.3, qy: .9, qx: 1.08, by: -30 }], [74, { br: TURN, qy: .8, qx: 1.16 }], [80, { br: TURN, qy: 1.06, qx: .97 }], [88, { br: TURN }]],
  unseen: [[0, {}], [9, { qy: .64, qx: 1.26, hr: -.2 }], [13, { qy: .74, qx: 1.18, br: .3 }], [14, { br: 1.42, qy: 1.3, qx: .78, fa: -2.35, fl: 2.1, fw: .62 }], [20, { br: 1.42, qy: 1.3, qx: .78, fa: -2.35, fl: 2.1, fw: .62 }], [105, { bend: .36, hr: 1.3, hl: 1.4, hx: 11, hw: .92, qy: .68, qx: 1.28, fa: -.5, fl: 1.8, fw: .6 }], [122, { bend: .3, hr: 1.1, hl: 1.2, hx: 8, qy: .74, qx: 1.2, fa: -.6, fl: 1.2 }], [132, { bend: -.05, hr: -.15, qy: 1.05, qx: .96 }], [142, {}]]
};
G_ANIM.a3 = G_ANIM.a1;
const G_LAG = { s1: 1, s2: 1, s3: 1, s4: .6, s5: .3, rise: 1, dart: .8, a1: .8, a2: .8, a3: .8 };
const G_TURN = { whirl: [7, 38, 4], a4: [4, 18, 1], dive: [9, 25, 3] };      // 自轉：[開始, 結束, 幾圈]
const gTurn = (m, t) => { const q = G_TURN[m]; return !q || t <= q[0] || t >= q[1] ? 0 : TURN * q[2] * ((t - q[0]) / (q[1] - q[0])); };

G_ANIM.dart5 = [...G_ANIM.dart.slice(0, 4), [16, { bend: .2, hr: .8, hl: 1.15, hx: 9, qy: .94, qx: 1.05 }], [26, { bend: -.08, hr: -.3, qy: .97 }], [38, {}]]; G_LAG.dart5 = .8;
/* ───── 表情：平常半瞇著眼，歪嘴露齒笑 ───── */
drawEye.cool = (g, x, y, s, lx, ly) => { drawEye.squint(g, x, y, s, lx, ly); g.save(); g.strokeStyle = '#9a62b0'; g.lineWidth = 9; g.beginPath(); g.arc(x + lx, y + ly, 58, .65, 2.5); g.stroke(); g.restore(); };
function grin(g, w, open) {                       // 往右上翹的嘴，上排牙齒
  const m = new Path2D(`M${-w} -318Q20 -296 ${w + 8} -366Q${w} ${-300 + open} 12 ${-286 + open}Q${-w * .6} ${-286 + open} ${-w} -318Z`);
  g.fillStyle = '#6d211c'; g.fill(m); g.save(); g.clip(m); g.fillStyle = '#fff'; const q = new Path2D(`M${-w - 20} -360L${w + 40} -400L${w + 10} ${-322 + open * .2}Q20 ${-276 + open * .25} ${-w - 20} ${-300 + open * .2}Z`); g.fill(q); g.restore(); g.stroke(m);
}
Object.assign(drawMouth, { grin(g) { grin(g, 90, 14); }, laugh(g) { grin(g, 104, 62); } });
Object.assign(FACES, {
  g_calm: { eyes: 'cool', mouth: 'grin' }, g_aim: { eyes: 'cool', mouth: 'line', look: [16, 0] }, g_cut: { eyes: 'cool', mouth: 'laugh', look: [14, 0] }, g_wild: { mouth: 'laugh', look: [10, 0] }, g_wink: { eyes: 'wink', mouth: 'grin' },
  g_up: { eyes: 'wide', mouth: 'laugh', look: [6, -22] }, g_down: { eyes: 'wide', mouth: 'grin', look: [10, 18] }, g_shut: { eyes: 'shut', mouth: 'grin' }, g_spin: { eyes: 'tight', mouth: 'laugh' }, g_happy: { eyes: 'happy', mouth: 'laugh' }, g_guard: { eyes: 'squint', mouth: 'teeth' }, g_strain: { eyes: 'tight', mouth: 'line' }
});
const G_FACE = {
  s1: [[0, 'aim'], [4, 'cut'], [13, 'calm']], s2: [[0, 'aim'], [4, 'cut'], [13, 'calm']], s3: [[0, 'cut'], [13, 'calm']], s4: [[0, 'aim'], [5, 'wild'], [14, 'calm']], s5: [[0, 'aim'], [6, 'wild'], [18, 'wink']],
  rise: [[0, 'aim'], [6, 'up'], [26, 'calm']], whirl: [[0, 'aim'], [8, 'spin'], [36, 'wink']], dart: [[0, 'aim'], [5, 'cut'], [11, 'calm']], slip: [[0, 'aim'], [21, 'wink']], blink: [[0, 'aim'], [4, 'shut'], [12, 'calm'], [16, 'wink']],
  a1: [[0, 'cut']], a2: [[0, 'cut']], a3: [[0, 'cut']], a4: [[0, 'aim'], [5, 'spin'], [17, 'calm']], dive: [[0, 'aim'], [7, 'spin'], [26, 'aim'], [32, 'wink']], adash: [[0, 'aim'], [3, 'cut'], [17, 'calm']],
  cut: [[0, 'shut'], [12, 'cut'], [19, 'shut'], [44, 'wink']], zig: [[0, 'shut'], [12, 'cut'], [52, 'down'], [60, 'wild'], [66, 'shut'], [76, 'wink']], unseen: [[0, 'shut'], [13, 'cut'], [105, 'shut'], [126, 'wink']]
};
G_FACE.dart5 = [[0, 'aim'], [5, 'cut'], [14, 'strain'], [28, 'calm']];
const G_IDLE = { calm: 'g_calm', blink: 'g_shut', win: 'g_happy', brace: 'g_guard' };
function gFace(e) {
  if (e.state !== 'atk') { const f = faceOf(e); return G_IDLE[f] || f; }
  let f = 'calm'; for (const [a, n] of G_FACE[e.move]) if (e.t >= a) f = n; return 'g_' + f;
}

/* ───── 姿勢和位置 ───── */
function gPose(e) {
  const atk = e.state === 'atk', t = e.t, m = e.move; let p;
  if (atk) {
    const get = u => keyframes(GPOSE, G_ANIM[m], u), lag = G_LAG[m]; p = get(t);
    if (lag) { const h = get(t - lag / 2), q = get(t - lag); for (const k of ['hr', 'hx', 'hy', 'hl', 'hw']) p[k] = h[k]; for (const k of ['lr', 'fl', 'fw']) p[k] = q[k]; }
    p.turn = gTurn(m, t);
    if (m === 'dive' && t >= 10 && t < 24) p.turn = e.age * .75;      // 俯衝多久就轉多久
    if (m === 'zig' && e.dashing) Object.assign(p, { br: 1.42, qy: 1.3, qx: .78, fa: -2.35, fl: 2.1, fw: .62 });      // 往前衝找敵人
    if (m === 'zig' && t >= ZIG.at[0] && t < ZIG.hit) {      // 頭朝著這一段的方向；到最高點後翻身，頭朝下
      const i = zigSeg(t), [a, b] = [ZIG.path[i], ZIG.path[i + 1]], q = clamp((t - 52) / 6, 0, 1); p.br = Math.atan2(Math.abs(b[0] - a[0]), b[1] - a[1]);
      if (i === ZIG.last - 1 && q) { p.br = lerp(p.br, PI, smooth(q)); p.qy = lerp(p.qy, .95, Math.sin(PI * q)); p.qx = lerp(p.qx, .95, Math.sin(PI * q)); }
    }
  } else {
    p = { ...GPOSE, ...basePose(e) }; p.fa = p.lr * 1.1; p.lr *= .25; p.fl = p.ls; p.ls = 1;      // 平常的姿勢沿用香菜布丁，晃動改由蒜苗葉來做
    if (e.state === 'guard') { const k = clamp(t / 4, 0, 1); p.bend = .2 * k; p.hr = .5 * k; p.hx = 4 * k; p.fa = 1.15 * k; p.fl = 1 + .5 * k; p.fw = 1 + .15 * k; }      // 低頭，用蒜苗葉擋在前面
  }
  const lying = ['air', 'down', 'dead', 'getup'].includes(e.state), q = Math.max(.6, 1 - (atk ? .1 : .26) * (e.squash || 0)), s = lying ? 0 : (e.sway || 0) * (atk ? .4 : 1);
  p.qy *= q; p.qx *= q ** -.75 * GWIDE; p.bend += s * .45; p.hr += s * .9; p.fa += s * .8;
  return p;
}
function bulbSpot(p, head) {                      // 蒜頭底部接在頭頂，跟著頭頂的方向走
  const q = head[Math.round((HEAD_LOW - 34) / HEAD_LOW * HEAD)], c = Math.cos(p.br), n = Math.sin(p.br), tip = p.br + q.a, up = BULB.up * Math.min(1.15, p.qy);
  const ax = q.x * c - (q.y + 44) * n, ay = q.x * n + (q.y + 44) * c - 44, l = { x: ax + Math.sin(tip) * up, y: ay - Math.cos(tip) * up, tip, back: head.back };
  if (p.flat) l.tip = lerp(tip, PI / 2 * Math.cos(p.spin), p.flat);
  return l;
}
const gSpot = e => { const p = gPose(e); return [p, bulbSpot(p, headSpine(p, spine(p)))]; };
// 葉子比蒜頭慢兩格，甩的時候自然往後拖
function leafAngle(e, l, p) { if (e.state !== 'atk' || !G_LAG[e.move]) return p.fa; const [, b] = gSpot({ ...e, t: Math.max(0, e.t - 1.6) }); return p.fa + clamp((b.tip - l.tip) * .55, -.9, .9); }
function leafTip(e) { const [p, l] = gSpot(e), a = l.tip + p.lr, b = a + leafAngle(e, l, p), r = 200 * BULB.k * p.fl; return [l.x + p.bx + Math.sin(a) * BULB.neck * BULB.k + Math.sin(b) * r, l.y + p.by - Math.cos(a) * BULB.neck * BULB.k - Math.cos(b) * r]; }

/* ───── 繪圖 ───── */
// 水平張開轉動的葉子：a 轉到哪裡，r 多長；front 決定畫前半圈還是後半圈
function drawFan(g, r, a, front) {
  for (let i = 0; i < 4; i++) {
    const q = a + i * PI / 2, s = Math.sin(q); if ((s >= 0) !== front) continue;
    const x = Math.cos(q) * r, y = s * r * .3 - 7, w = 7.5, nx = -y / Math.hypot(x, y) * w, ny = x / Math.hypot(x, y) * w, b = new Path2D(); 
    b.moveTo(0, -2); b.quadraticCurveTo(x * .5 + nx * 1.5, y * .5 + ny * 1.5 - 9, x, y); b.quadraticCurveTo(x * .5 - nx * 1.5, y * .5 - ny * 1.5 - 5, 0, 2); b.closePath();
    g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK; g.stroke(b); g.fillStyle = i % 2 ? '#2a8a3a' : '#6cc534'; g.fill(b);
  }
}
function drawBulb(g, p, l, fa) {
  const k = BULB.k * p.ls * Math.min(1.12, Math.max(.9, p.qx / GWIDE)), up = BULB.neck * BULB.k * p.ls;
  g.save(); g.translate(l.x, l.y); g.rotate(l.tip + p.lr);
  if (p.fan > .15) { g.save(); g.translate(0, -up); drawFan(g, 62 * p.fan, p.turn, false); g.restore(); }
  else { g.save(); g.translate(0, -up + 2); g.rotate(fa); g.scale(BULB.k * p.fw, BULB.k * p.fl); g.drawImage(IMG.sprout, -300, -290); g.restore(); }
  g.drawImage(IMG.bulb, -320 * k, -230 * k, 640 * k, 460 * k);
  if (p.fan > .15) { g.translate(0, -up); drawFan(g, 62 * p.fan, p.turn, true); }
  g.restore();
}
function garlicBody(g, e, p, l) {
  const fa = leafAngle(e, l, p), body = spine(p), head = headSpine(p, body), flip = p.turn && Math.cos(p.turn) < 0 ? -1 : 1;
  g.save(); g.globalAlpha *= p.see; g.translate(p.bx, p.by);
  if (l.back) drawBulb(g, p, l, fa);
  g.save(); g.translate(0, -44); g.rotate(p.br); g.translate(0, 44);
  const P = slime(p, body, head), path = smoothPath(P), face = faceLayer(p.turn || 0, gFace(e)), low = 797 + BODY_LOW - HEAD_LOW * 2;
  g.save(); g.clip(path); drawPudding(g, P, path); drawShine(g, P);
  g.beginPath(); for (const q of alongStrip([[330, 610], ...HEAD_RIM.slice(3)], head, low, HEAD_LOW * 2 / HEAD, 45)) g.lineTo(...q); g.closePath(); g.fillStyle = '#a34c25'; g.fill();
  drawStrip(g, IMG.gglaze, head, HEAD_LOW, HEAD_LOW / HEAD, flip); drawBent(g, face, body, 1, 5, 21);
  g.restore(); g.lineWidth = SLIME.ink; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(path); g.restore();
  if (!l.back) drawBulb(g, p, l, fa);
  g.restore();
}
const gHidden = e => e.who === 'garlic' && e.state === 'atk' && e.move === 'unseen' && e.t >= UNSEEN.gone && e.t < UNSEEN.hit;      // 蒜影無閃出刀時角色不見
function drawGarlic(g, e, bare) {                 // bare 只畫角色，殘影用
  if (!bare && gHidden(e)) return;
  const [p, l] = gSpot(e), atk = e.state === 'atk' && !bare;
  g.save(); g.scale(e.face, 1);
  if (atk) gBack(g, e, p);
  if (atk && MOVES[e.move].trail) slashTrail(g, e);
  if (p.see > .02) garlicBody(g, e, p, l);
  if (atk) gFront(g, e, p);
  g.restore();
}
// 葉子揮過的刀光：越後面越細，淡綠到白
function slashTrail(g, e) {
  const t = e.t, [from, to] = MOVES[e.move].act, pts = []; if (t < from - .5 || t > to + 3) return;
  for (let u = t; u >= Math.max(from - 2, t - 5); u -= .25) pts.push(leafTip({ ...e, t: u }));
  if (pts.length < 3) return;
  for (let k = 0; k < 6; k++) for (let i = 1; i < pts.length - 1; i++) pts[i] = [0, 1].map(j => (pts[i - 1][j] + 2 * pts[i][j] + pts[i + 1][j]) / 4);
  const edge = (s, w) => pts.map(([x, y], i) => { const [x0, y0] = pts[Math.max(0, i - 1)], [x1, y1] = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(x1 - x0, y1 - y0) || 1, u = i / (pts.length - 1), r = s * w * Math.sin(PI * Math.min(1, u * 3.2 + .12) / 2) * (1 - u); return [x - (y1 - y0) / d * r, y + (x1 - x0) / d * r]; });
  g.save(); g.globalAlpha *= clamp((to + 4 - t) / 4, 0, 1);
  for (const [w, a, b] of [[15, 'rgba(120,215,70,.75)', 'rgba(120,215,70,.05)'], [7, 'rgba(248,255,225,.95)', 'rgba(230,255,190,.1)']]) { const c = g.createLinearGradient(...pts[0], ...pts[pts.length - 1]); c.addColorStop(0, a); c.addColorStop(1, b); g.fillStyle = c; g.beginPath(); for (const q of [...edge(1, w), ...edge(-1, w).reverse()]) g.lineTo(...q); g.closePath(); g.fill(); }
  g.restore();
}
// 陀螺的風圈，套在身體的長軸上
function spinRings(g, p, back, grow = 1) {
  if (!p.turn) return;
  g.save(); g.translate(p.bx, p.by - 44); g.rotate(p.br); g.lineCap = 'round';
  for (const [y, r, o] of [[-52, 46, 0], [-18, 64, 2.1], [18, 64, 4.2], [48, 44, 1]]) for (const [w, c] of [[8, 'rgba(130,215,80,.45)'], [3, '#f2ffd8']]) for (const n of [0, PI]) {
    const a = p.turn * .9 + o, from = back ? PI : 0; g.beginPath(); let on = false;
    for (let i = 0; i <= 14; i++) { const q = a + n + i * .15, u = ((q - from) % TURN + TURN) % TURN; if (u < PI) { const x = Math.cos(q) * r * grow, v = y + Math.sin(q) * r * grow * .26; on ? g.lineTo(x, v) : g.moveTo(x, v); on = true; } else on = false; }
    g.lineWidth = w; g.strokeStyle = c; g.stroke();
  }
  g.restore();
}
// 單獨一瓣蒜，飛鏢和螺旋用
const CLOVE_PATH = new Path2D('M20 -1C12 -9 4 -13 -6 -12C-16 -11 -20 -4 -19 2C-18 9 -10 12 -2 11C8 10 13 3 20 -1Z');
function drawClove(g, x, y, a, s = 1, blur = 1) {
  g.save(); g.translate(x, y);
  if (blur) { g.strokeStyle = 'rgba(235,255,200,.8)'; g.lineCap = 'round'; g.lineWidth = 2.4; for (const n of [0, PI]) { g.beginPath(); g.arc(0, 0, 24 * s, a + n, a + n + 1.7); g.stroke(); } }
  g.rotate(a); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK; g.stroke(CLOVE_PATH); g.fillStyle = '#fbefd6'; g.fill(CLOVE_PATH);
  g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = '#d2a873'; g.beginPath(); g.moveTo(-12, 6); g.quadraticCurveTo(0, 8, 8, 2); g.stroke(); g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(-12, -3); g.quadraticCurveTo(-8, -8, -2, -8); g.stroke(); g.restore();
}

/* ───── 特效 ───── */
const LIME = '190,240,130', gGreen = ['#d9f59a', '#8fd45a', '#fbefd6'];
const gLines = (g, x0, x1, ys, a = .75) => { g.lineCap = 'round'; ys.forEach((y, i) => { const o = i * 37 % 30, q = g.createLinearGradient(x0 + o, 0, x1, 0); q.addColorStop(0, `rgba(${LIME},0)`); q.addColorStop(1, `rgba(${LIME},${a})`); g.strokeStyle = q; g.lineWidth = 3 + i % 3; g.beginPath(); g.moveTo(x0 + o, y); g.lineTo(x1, y); g.stroke(); }); };
const gGlow = (g, x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${LIME},${a})`); q.addColorStop(1, `rgba(${LIME},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const gGhost = (h, x = h.x, a = .5, life = 12) => fx('ghost', { x, y: h.y, z: h.z, life, a, flat: 1, e: { ...h } });
function gBack(g, e, p) {                         // 畫在角色後面
  const t = e.t, m = e.move;
  if (G_TURN[m]) spinRings(g, p, true);
  if (m === 'slip' && t > 5 && t < 21) gLines(g, -150, -36, [-52, -36, -20, -7], .85);
  if (m === 'adash' && t > 2 && t < 16) gLines(g, -170, -50, [-78, -60, -42, -24], .9);
  if (m === 'unseen' && t >= UNSEEN.run && t < UNSEEN.gone || m === 'zig' && e.dashing) gLines(g, -230, -50, [-82, -66, -48, -30, -14], .95);
  if (m === 'dive' && t >= 10 && t < 24) { g.save(); g.translate(0, -44); g.rotate(Math.atan2(DIVE.vy, DIVE.vx)); gLines(g, -190, -60, [-30, -10, 12, 32], .85); g.restore(); }
  if (m === 'rise' && t > 8 && t < 20 && e.y > 20) { g.save(); g.rotate(PI / 2); gLines(g, Math.min(90, e.y), 8, [-26, -8, 12, 30], .65); g.restore(); }
  if (m === 's5' && t > 6 && t < 14) gLines(g, 20, 160, [-88, -74, -42, -28], .7);
  if (MOVES[m].cost > 20 && t < 15) gGlow(g, 0, -46, 92, .55 * Math.min(1, t / 8));
}
function gFront(g, e, p) {
  const t = e.t, m = e.move;
  if (G_TURN[m]) spinRings(g, p, false);
  if (m === 'blink' && t > 9 && t < 15) gGlow(g, 0, -50, 74, .5);
}
const gTint = (q, c) => { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(200,245,150,.62)'; q.fillRect(0, 0, c.width, c.height); };
// 蒜影一閃的刀光：從起點這一側掃到另一側，橫貫整個畫面，兩端尖、中間厚。斬開的那一刻再亮一次，然後變細消失
function gBlade(g, h, t) {
  const k = laneScale(h.z), y = groundY(h.z) - 48 * k, u = t - CUT.from, sweep = clamp((u + 1) / 4, 0, 1), after = t - CUT.hit;
  const thick = (after < 0 ? lerp(1, .34, smooth(u / 9)) : 1.25 * (1 - after / (CUT.out + 8 - CUT.hit)) ** 1.6) * 15 * k, a = h.dir0 > 0 ? -30 : VW + 30, b = lerp(a, VW - a, sweep);
  gLens(g, a, y, b, y, thick);
}
// 一道兩端尖、中間厚的直線刀光
function gLens(g, x0, y0, x1, y1, thick) {
  const d = Math.hypot(x1 - x0, y1 - y0); if (d < 4 || thick < .3) return;
  const nx = -(y1 - y0) / d, ny = (x1 - x0) / d, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  for (const [q, c] of [[4.8, 'rgba(120,215,70,.22)'], [2.8, 'rgba(150,230,90,.6)'], [1.4, '#fbfff0']]) { const w = thick * q; g.fillStyle = c; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); g.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0); g.fill(); }
}
// 蒜影連閃的刀光：走過的每一段都留一道，越來越細，最後一劈落地後一起消失
function gZigBlades(g, h, t) {
  const k = laneScale(h.z), out = clamp((t - ZIG.hit) / 12, 0, 1), at = ([x, y]) => [x - G.cam, groundY(h.z) - (y + 44) * k];
  for (let i = 0; i <= ZIG.last; i++) if (t >= ZIG.at[i]) {
    const [x0, y0] = at(zigPoint(h, i)), [x1, y1] = at(zigPoint(h, i + 1)), u = zigGo(i, t), end = i === ZIG.last;
    gLens(g, x0, y0, lerp(x0, x1, u), lerp(y0, y1, u), (end ? 15 : 11) * k * Math.max(.3, 1 - (t - ZIG.at[i]) / (end ? 16 : 10)) * (1 - out));
  }
}
// 蒜影無閃的刀光：36 道角度和位置都隨機，揮過後留下細細的刀痕；最後一刀時全部一起亮起來再消失
function gUnseenCuts(g, h, t) {
  const k = laneScale(h.z), { from, every, cuts, hit } = UNSEEN, x = h.px - G.cam, y = groundY(h.z) - (h.py + h.prey.h * .5) * k, out = clamp((t - hit) / 12, 0, 1);
  h.cuts.forEach((c, i) => {
    const last = i === cuts - 1, u = t - (last ? hit : from + i * every); if (u < 0) return;
    const dx = Math.cos(c.a) * c.r * k, dy = Math.sin(c.a) * c.r * k, cx = x + c.x * k, cy = y + c.y * k, q = Math.min(1, (u + 1) / 2);
    const w = last ? 19 * (1 - out) ** 1.5 : t >= hit ? 4.5 * (1 - out) ** 2 : c.w * Math.max(0, 1 - u / 8);
    if (w > .6) gLens(g, cx - dx, cy - dy, lerp(cx - dx, cx + dx, q), lerp(cy - dy, cy + dy, q), w * k);
    else if (t < hit) { g.strokeStyle = 'rgba(225,255,190,.34)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - dx * .8, cy - dy * .8); g.lineTo(cx + dx * .8, cy + dy * .8); g.stroke(); }
  });
}
function gScene(g, all, at) {                     // 跟角色位置分開的特效，照前後順序和敵人一起畫
  const h = G.hero, t = h.t;
  if (G.foeSlow > 0) all.push({ z: -1, paint: () => { g.fillStyle = `rgba(20,60,50,${.4 * Math.min(1, G.foeSlow / 10)})`; g.fillRect(-20, -20 - G.camY, VW + 40, VH + 40); } });
  if (h.state !== 'atk') return;
  if (h.move === 'cut' && t >= CUT.from && t < CUT.out + 8) all.push({ z: h.z + .02, paint: () => gBlade(g, h, t) });
  if (h.move === 'zig' && t >= ZIG.at[0] && t < ZIG.hit + 12) all.push({ z: h.z + .02, paint: () => gZigBlades(g, h, t) });
  if (h.move === 'unseen' && h.prey && t >= UNSEEN.from && t < UNSEEN.hit + 12) all.push({ z: h.z + .02, paint: () => gUnseenCuts(g, h, t) });
}

/* ───── 規則 ───── */
function gNext(h, a) {                            // 目前狀態按下 a 會出什麼招
  const air = h.y > 0, m = h.state === 'atk' ? h.move : null;
  if (['unseen', 'cut', 'zig'].includes(a)) return air ? null : a;
  if (a === 'magic') return m === 'blink' ? null : 'blink';
  if (air) return a === 'heavy' ? (m === 'dive' ? null : 'dive') : { a1: 'a2', a2: 'a3', a3: 'a4' }[m] || (h.airUsed || m && !['adash', 'blink', 'rise'].includes(m) ? null : 'a1');
  if (h.running && !m) return 'slip';
  if (a === 'light') return { s1: 's2', s2: 's3', s3: 's4', s4: 's5' }[m] || 's1';
  if (m === 's1' || m === 's2') return 'rise';
  if (['s3', 's4', 's5'].includes(m)) return 'whirl';
  h.darts = m === 'dart' ? h.darts + 1 : 1;
  return h.darts >= DART.max ? 'dart5' : 'dart';
}
function gStart(h, name) {
  h.running = false; h.x0 = h.x; h.dir0 = h.face;
  if (name === 'blink') h.inv = Math.max(h.inv, 18);
  if (name === 'adash') { h.airDashed = true; h.dodgeReq = 0; h.inv = Math.max(h.inv, 14); fx('ring', { x: h.x - h.face * 30, y: h.y + 40, z: h.z, r: 46, life: 12, color: '#d9f59a' }); }
  if (MOVES[name].cost > 20) { h.vx = 0; h.inv = Math.max(h.inv, MOVES[name].dur - 6); Input.rumble(400, .5); }
  if (name === 'cut') G.dark = 48;
  if (name === 'zig') { G.dark = 68; h.caught = []; h.prey = null; h.dashing = false; }
  if (name === 'unseen') { G.dark = 24; h.prey = null; h.dashing = false; }
}
// 空中衝刺：閃躲鍵在空中的用法，每次離地一次，不用能量
function gAirDash(h, dir) {
  const m = h.state === 'atk' ? MOVES[h.move] : null;
  if (h.airDashed || h.move === 'dive' && m || m?.cost > 20 || m && !m.quick && h.t <= m.act[1]) return;
  if (h.state === 'free' || h.state === 'guard' || m) startMove(h, 'adash', dir);
}
const gFoes = (h, reach, lanes = .55) => G.foes.filter(f => f.hp > 0 && !(f.state === 'enter' && f.t < 0) && Math.abs(f.z - h.z) < lanes && Math.abs(f.x - h.x) < reach * laneScale(h.z) + f.w / 2);
function gPass(h, x0, x1) { for (const f of G.foes) if (Math.abs(f.z - h.z) < .55 && (f.x - x0) * (f.x - x1) < 0) f.lost = 20; }      // 從身上穿過去之後，敵人要愣一下才會轉身
// 往前衝到 x 的路上，自己這條線第一個碰到的敵人；reach 是離敵人身體多近算碰到
function gTouch(h, x, reach) {
  const d = h.dir0; let f = null;
  for (const o of G.foes) if (o.hp > 0 && !['dead', 'swirl'].includes(o.state) && !(o.state === 'enter' && o.t < 0) && Math.abs(o.z - h.z) < .55 && o.y < 90 && (o.x - h.x) * d > -o.w / 2 && (o.x - x) * d < reach + o.w / 2 && (!f || (o.x - f.x) * d < 0)) f = o;
  return f;
}
/* 蒜影無閃：held 是被定住的敵人，第一個是碰到的目標，其他是旁邊被刀光掃到的 */
function gHold(h, f) {
  if (busy(f)) { setState(f, 'recover'); f.windup = 0; } else if (f.y <= 0 && !f.d.armor && f.state !== 'dizzy') { setState(f, 'hurt'); f.stun = 30; }
  f.atk = null; f.hop = null; f.hopY = 0; h.held.push({ f, x: f.x, y: f.y, z: h.lane });      // 換線跳到一半的也直接定在這條線上
}
function gHoldNear(h, k) {
  for (const f of G.foes) if (f.hp > 0 && !['dead', 'swirl'].includes(f.state) && !(f.state === 'enter' && f.t < 0) && !h.held.some(o => o.f === f) && Math.abs(f.z - h.pz) < .55 && Math.abs(f.x - h.px) < UNSEEN.near * k && Math.abs(f.y - h.py) < 120) gHold(h, f);
}
function gCutHeld(h, m, side, all) {              // 砍一刀。旁邊的敵人不算進連擊數，目標受的傷害才不會因為人多而變少；最後一刀之前都不會倒，36 刀才砍得完
  const last = m.launch;
  h.held.forEach((o, i) => {
    if (i && !all) return; const { f } = o, j = f.juggle, c = G.combo, b = G.stat.best; if (f.state === 'getup') setState(f, 'hurt');
    if (!last) f.hp += 1e6; strike(f, m, side(o), h.px, true); if (!last) { f.hp = Math.max(1, f.hp - 1e6); f.juggle = j; }
    if (i) { G.combo = c; G.stat.best = b; }
  });
}
function gAttack(h, m, dir) {                     // 出招中的每一步，在共用的判定之前。回傳 true 表示水平速度由這裡決定
  const t = h.t, k = laneScale(h.z), [a, b] = m.act;
  switch (h.move) {
    case 'a1': case 'a2': case 'a3': case 'a4':
      if (h.y > 0) h.vy = h.vy > 0 ? h.vy * .86 : GRAV - .35;      // 抵銷重力，連打時幾乎不會往下掉
      h.vx = lerp(h.vx, dir * 3.5, .12); return true;
    case 'rise':
      if (t === a + 2 && h.y <= 0) { h.y = 1; h.vy = 14; h.jumps = 1; h.airUsed = h.airDashed = false; fx('ring', { x: h.x, y: 2, z: h.z, r: 40, life: 14, flat: 1, color: '#d9f59a' }); }
      if (h.y > 0) { h.vx = lerp(h.vx, h.dir0 * 1.5, .3); return true; }
      return false;
    case 'whirl':
      if (t >= a && t <= b) { h.vx = h.face * 3.4 * k; if (t % 5 === 0) fx('puff', { x: h.x + rand(-40, 40), y: 5, z: h.z, r: 13, life: 15 }); }
      if (t > a && t <= b) for (const f of G.foes) if (h.hits.has(f.id) && f.state === 'hurt') f.vx = h.vx;      // 捲著敵人一起往前
      if (t === b) for (const f of gFoes(h, 116)) if (f.y < 130) strike(f, m.end, Math.sign(f.x - h.x) || h.face, h.x);
      return t >= a && t <= b;
    case 'dart': case 'dart5':
      if (t === a) G.shots.push({ kind: 'clove', x: h.x + h.face * DART.from * k, y: DART.y, z: h.lane, w: 34, h: 30, vx: h.face * DART.v, dmg: m.dmg, life: Math.round(DART.far * k / DART.v), age: 0, hits: new Set() });
      return false;
    case 'slip':
      h.vx = h.dir0 * SLIP.far * k * (slipRun(t) - slipRun(t - 1));
      if (t > 5 && t < 20 && t % 3 === 0) { gGhost(h, h.x, .4, 9); fx('puff', { x: h.x - h.dir0 * 40, y: 5, z: h.z, r: 13, life: 15 }); }
      if (t === SLIP.to) { gPass(h, h.x0, h.x); if (G.foes.some(f => h.hits.has(f.id) && (f.x - h.x) * h.dir0 < 0)) h.face = -h.dir0; }      // 有打中才轉身
      return true;
    case 'blink':
      h.vx = 0; if (h.y > 0 && t < 14) h.vy = GRAV;      // 空中瞬移時高度不變
      if (t === BLINK.at) {
        const [L, R] = bounds(), x = clamp(h.x + h.face * BLINK.far, L, R);
        for (let i = 0; i < 6; i++) fx('ghost', { x: lerp(h.x, x, i / 6), y: h.y, z: h.z, life: 12 + i * 2, a: .35 + i * .08, flat: 1, e: { ...h, t: 3 } });
        gPass(h, h.x, x); h.x = x; burst(x, h.y + 50, h.z, 7, gGreen, 5);
      }
      return true;
    case 'dive':
      if (t < a) { h.vx = h.face * 1.5; h.vy = GRAV + 1; return true; }
      if (t < 24) {
        h.vx = h.face * DIVE.vx; h.vy = -DIVE.vy; if (t > 21) h.t = 21;
        if (h.landed) h.jumps = Math.min(h.jumps, 1), h.airUsed = false;
        if (h.age % 3 === 0) gGhost(h, h.x, .45, 9);
        if (h.y <= DIVE.vy + 1) { h.y = 0; h.vy = 0; h.t = 24; h.jumps = 0; h.airUsed = h.airDashed = false; Sound.play('land'); shake(4); for (const d of [-1, 1]) fx('puff', { x: h.x + d * 26, y: 5, z: h.z, r: 17, life: 18, vx: d * 2 }); }
      } else h.vx *= .82;
      return true;
    case 'adash':
      if (t <= b) { h.vx = h.face * (t < a ? 4 : lerp(16, 9, (t - a) / (b - a))) * k; if (h.y > 0) h.vy = GRAV; if (t % 3 === 0) gGhost(h, h.x, .45, 10); return true; }
      h.vx *= .92; return true;
    case 'cut': {
      h.vx = 0;
      if (t === CUT.from) {                      // 一次瞬移到面對的那一側畫面邊緣，同時記下整條線上看得到的敵人
        const [L, R] = bounds(), x = h.dir0 > 0 ? R : L, n = Math.min(9, Math.ceil(Math.abs(x - h.x) / 90));
        for (let i = 0; i < n; i++) fx('ghost', { x: lerp(h.x, x, i / n), y: 0, z: h.z, life: 12 + i * 2, a: .3 + .3 * i / n, flat: 1, e: { ...h, t: 13 } });
        fx('puff', { x: h.x, y: 5, z: h.z, r: 22, life: 18 });
        gPass(h, h.x, x); h.x = x; shake(8); Sound.play('blink'); Sound.play('swingBig'); Sound.play('jet');
        for (const f of G.foes) if (f.hp > 0 && !(f.state === 'enter' && f.t < 0) && Math.abs(f.z - h.z) < .55 && f.x + f.w / 2 > G.cam && f.x - f.w / 2 < G.cam + VW) {
          h.hits.set(f.id, t);                   // 先定住，等一下才一起被斬開
          if (f.d.armor) { if (busy(f)) { setState(f, 'recover'); f.atk = null; } } else if (f.y <= 0 && f.state !== 'dizzy') { setState(f, 'hurt'); f.stun = 40; f.vx = 0; f.atk = null; f.windup = 0; }
        }
        for (const s of G.shots) if (s.foe && Math.abs(s.z - h.z) < .55) { s.life = 0; burst(s.x, s.y + 16, s.z, 8, gGreen, 5); }
      }
      if (t === CUT.hit) {
        let any = false;
        for (const f of G.foes) if (h.hits.has(f.id) && f.hp > 0) { if (f.state === 'getup') setState(f, 'hurt'); if (strike(f, m, h.dir0, f.x - h.dir0 * 60, true)) { any = true; fx('star', { x: f.x, y: f.y + 50, z: f.z, r: 66, life: 15, color: '#d9f59a', rot: 0 }); } }
        if (any) { shake(14); G.flash = 4; Sound.play('slam'); }
      }
      if (t === CUT.out) h.face = -h.dir0;       // 背對敵人停一下，再轉身
      return true;
    }
    case 'zig': {
      const { at, hit, lift, reach, last, rush } = ZIG; h.vx = 0;
      if (t === rush.at && !h.prey && !h.dashing) { h.dashing = true; Sound.play('blink'); fx('puff', { x: h.x, y: 5, z: h.z, r: 20, life: 18 }); }
      if (h.dashing) {                           // 先沿自己這條線往前衝一小段，碰到敵人才開始連閃
        const [L, R] = bounds(), d = h.dir0, left = rush.far * k - (h.x - h.x0) * d, x = clamp(h.x + d * Math.min(rush.v * k, left), L, R), f = gTouch(h, x, rush.gap * k);
        gGhost(h, h.x, .5, 11);
        if (f) {
          const stop = clamp(f.x - d * (rush.gap * k + f.w / 2), L, R); if ((stop - h.x) * d > 0) h.x = stop;      // 本來就貼著敵人時不後退
          h.dashing = false; h.prey = f; h.x0 = h.x; h.t = at[0] - 1; h.inv = Math.max(h.inv, m.dur - at[0]); G.dark = Math.max(G.dark, 54);
          if (busy(f)) { setState(f, 'recover'); f.atk = null; f.windup = 0; }
        } else if (h.x = x, left <= rush.v * k || x === (d > 0 ? R : L)) { h.dashing = false; h.t = rush.miss; h.inv = Math.min(h.inv, 12); G.dark = Math.min(G.dark, 14); h.mp = Math.min(h.mpMax, h.mp + rush.back); }
        else h.t = rush.at - 1;                  // 還在衝，停在橫衝的姿勢
        return true;
      }
      if (t < at[0]) return true;
      if (t <= hit) {
        const i = zigSeg(t), p = zigPoint(h, i), q = zigPoint(h, i + 1), u = zigGo(i, t);
        if (t === at[i]) {                       // 每一段出發：沿路留下殘影
          h.face = i < last ? Math.sign(q[0] - p[0]) || h.dir0 : h.dir0; Sound.play('blink'); Sound.play(i < last ? 'swing' : 'swingBig'); shake(4);
          for (let n = 0; n < 2; n++) fx('ghost', { x: lerp(p[0], q[0], .2 + n * .35), y: lerp(p[1], q[1], .2 + n * .35), z: h.z, life: 13, a: .5, flat: 1, e: { ...h } });
          if (!i) { fx('puff', { x: h.x, y: 5, z: h.z, r: 20, life: 18 }); }
        }
        if (i === last - 1 && t === 54) h.face = h.dir0;
        h.x = lerp(p[0], q[0], u); h.y = Math.max(0, lerp(p[1], q[1], u)); h.vy = h.y > 0 ? GRAV : 0;
        const near = o => {                      // 離這一段刀光夠近
          const x = (o.x - p[0]) / k, y = o.y + o.h / 2 - p[1] - 44, dx = (q[0] - p[0]) / k, dy = q[1] - p[1], v = clamp((x * dx + y * dy) / (dx * dx + dy * dy), 0, 1);
          return Math.abs(o.z - h.z) < .55 && Math.hypot(x - dx * v, y - dy * v) < reach;
        };
        for (const s of G.shots) if (s.foe && near(s)) { s.life = 0; burst(s.x, s.y + 16, s.z, 8, gGreen, 5); }
        if (t === at[i] + 2) for (const f of G.foes) {
          const held = h.caught.includes(f); if (f.hp <= 0 || !held && !near(f) && (i || f !== h.prey)) continue;      // 碰到的那個敵人第一刀一定打得到
          if (f.state === 'getup') setState(f, 'hurt');
          const side = i < last ? h.face : Math.sign(f.x - h.x) || h.dir0;
          if (i === last) { strike(f, f.y > 60 ? { ...m.end, launch: [2, -22] } : m.end, side, h.x, true); fx('star', { x: f.x, y: f.y + 50, z: f.z, r: 62, life: 15, color: '#d9f59a', rot: 0 }); }
          else if (strike(f, m, side, h.x, true) && !held && f.hp > 0 && !f.d.armor && f.state !== 'dead') { launch(f, 0, 6); h.caught.push(f); }      // 榴槤太重帶不上去
        }
        if (i < last) h.caught.forEach((f, n) => {   // 打到的敵人跟著刀光越帶越高
          if (f.hp <= 0) return; if (f.state !== 'air') setState(f, 'air');
          f.x = lerp(f.x, zigPoint(h, last)[0] + [0, 26, -26, 50, -50][n % 5], .22); f.y = Math.max(1, lerp(f.y, lift[i] + n % 3 * 16, .3)); f.vx = 0; f.vy = GRAV;
        });
        if (t === hit) { h.y = 0; h.vy = 0; h.jumps = 0; shake(16); G.flash = 4; Sound.play('slam'); Input.rumble(200, .8); for (const r of [150, 95]) fx('ring', { x: h.x, y: 2, z: h.z, r, life: 20, flat: 1, color: '#d9f59a' }); for (const d of [-1, 1]) fx('puff', { x: h.x + d * 40, y: 5, z: h.z, r: 20, life: 20, vx: d * 3 }); }
      }
      return true;
    }
    case 'unseen': {
      const { run, v, reach, gone, from, every, cuts, hit, miss, back } = UNSEEN; h.vx = 0;
      if (t < hit + 20) h.inv = Math.max(h.inv, 8);
      if (t < hit) G.dark = Math.max(G.dark, 20);
      if (t === run) { h.dashing = true; Sound.play('blink'); Sound.play('jet'); fx('puff', { x: h.x, y: 5, z: h.z, r: 22, life: 18 }); }
      if (h.dashing) {                           // 沿自己這條線往前衝，找路上最近的敵人
        const [L, R] = bounds(), d = h.dir0, x = clamp(h.x + d * v * k, L, R); const f = gTouch(h, x, reach * k);
        gGhost(h, h.x, .5, 12);
        if (f) {
          h.dashing = false; h.t = gone; h.prey = f; h.x = clamp(f.x - d * (reach * k + f.w / 2), L, R); h.px = f.x; h.py = f.y; h.pz = f.z;
          h.held = []; gHold(h, f); gHoldNear(h, k);
          const off = h.held.map(o => (o.x - h.px) / k), lo = Math.min(...off) - 34, hi = Math.max(...off) + 34; let a = rand(0, PI);      // 切到旁邊敵人的刀，位置散到他們身上
          h.cuts = Array.from({ length: cuts }, (_, i) => { a += rand(.55, PI - .55); return i === cuts - 1 ? { a: -d * .42, x: 0, y: 0, r: 420, w: 19 } : { a: a % PI, x: i % 2 ? rand(lo, hi) : rand(-34, 34), y: rand(-38, 38), r: rand(105, 215), w: rand(7, 12) }; });
          fx('ring', { x: h.x, y: 46, z: h.z, r: 70, life: 14, color: '#d9f59a' }); burst(h.x, 50, h.z, 10, gGreen, 6); Sound.play('blink');
        } else if (h.x = x, x === (d > 0 ? R : L)) { h.dashing = false; h.t = miss; h.mp = Math.min(h.mpMax, h.mp + back); }
        else h.t = run + 1;                      // 還在衝，停在橫衝的姿勢
        return true;
      }
      const f = h.prey; if (!f || t > hit) return true;
      const n = (t - from) / every, end = t === hit;
      if (end) {                                 // 第 36 刀：角色在敵人另一側現身，敵人往反方向飛出去。那一側沒位置就留在原來這側
        const [L, R] = bounds(), far = h.px + h.dir0 * 130 * k, side = far > L && far < R ? h.dir0 : -h.dir0;
        h.x = clamp(h.px + side * 130 * k, L, R); h.face = side;
        gCutHeld(h, m.end, o => o.f === f ? -side : Math.sign(o.x - h.px) || -side, true);
        G.flash = 6; shake(20); Sound.play('slam'); Sound.play('swingBig'); Input.rumble(400, 1); burst(h.px, h.py + f.h / 2, h.z, 22, gGreen, 13);
        fx('star', { x: h.px, y: h.py + f.h / 2, z: h.z, r: 120, life: 18, color: '#d9f59a', rot: 0 }); fx('puff', { x: h.x, y: 5, z: h.z, r: 20, life: 20 });
        return true;
      }
      gHoldNear(h, k);
      if (n >= 0 && n < cuts - 1 && Number.isInteger(n)) {
        gCutHeld(h, m, () => h.dir0, n % 2 === 1); for (const o of h.held) o.f.flash = n % 4 === 1 ? 3 : 0;
        if (n % 2 === 0) Sound.play('swing'); if (n % 6 === 0) shake(5);
      }
      for (const { f: o, x, y, z } of h.held) {  // 定在原地
        if (busy(o)) { setState(o, 'recover'); o.atk = null; o.windup = 0; } if (o.state === 'hurt') o.stun = o.t + 20;
        o.x = x + (t >= from ? rand(-3, 3) : 0); o.y = y; o.z = z; o.lane = Math.round(z); o.vx = 0; o.vy = y > 0 ? GRAV : 0;
      }
      return true;
    }
  }
  return false;
}
// 蒜瓣飛鏢：平直往前飛，打中一個敵人或飛到最遠就消失
function stepClove(s) {
  s.age++; s.life--; s.x += s.vx;
  for (const f of G.foes) if (s.life > 0 && Math.abs(f.z - s.z) < .55 && Math.abs(f.x - s.x) < (f.w + s.w) / 2 && f.y < s.y + s.h && f.y + f.h > s.y && strike(f, { dmg: s.dmg, kb: 1.6, stop: 1 }, Math.sign(s.vx), s.x - s.vx * 3)) s.life = 0;
  if (s.life <= 0) burst(s.x, s.y + 12, s.z, 5, gGreen, 4);
}
/* 專屬機制 */
const gLevel = h => { if (G.combo < (h.comboBase || 0)) h.comboBase = 0; return Math.min(HASTE.max, Math.floor((G.combo - (h.comboBase || 0)) / HASTE.every)); };      // 越打越快的等級
function gHaste(h) {                              // 這一格要不要多走一步
  if (MOVES[h.move].cost > 20) return false;
  h.haste = (h.haste || 0) + gLevel(h) * HASTE.step; if (h.haste < 1) return false; h.haste--; return true;
}
function gBehind(h, f, fromX) {                   // 背擊的倍率。搓招不算
  if (h.state === 'atk' && MOVES[h.move].cost || !(f.face * (f.x - fromX) > 0)) return 1;
  return BACKSTAB;
}
function gDodged(h) {                             // 剛閃開就被打到：完美閃躲
  if (h.t > DODGED.window || !(h.state === 'dodge' || h.state === 'atk' && ['adash', 'blink'].includes(h.move)) || G.time - h.dodgedAt < 45) return false;
  h.dodgedAt = G.time; G.foeSlow = DODGED.slow; h.mp = Math.min(h.mpMax, h.mp + DODGED.mp); h.inv = Math.max(h.inv, DODGED.slow);
  Sound.play('parry'); Input.rumble(90, .5); return true;
}
