// Copyright 2026 caraprince
// SPDX-License-Identifier: Apache-2.0
'use strict';
// 所有繪圖：主角（原圖拆層）、敵人（向量）、夜市背景（預先畫好再捲動）。

/* ───── 主角 ───── */
const HK = 104 / 908;                    // 原圖放大 4 倍的座標 → 遊戲座標
// 角色分三部分：頭部（焦糖）疊在身體（布丁）上，頭頂接著香菜。攻擊時身體只跟著微微傾斜，由頭部擺動把香菜甩出去
// 身體：bx by br 整個角色的位移和旋轉；qx qy 壓扁拉長；bend st 底部不動，往前彎多少、拉長幾倍；kick 前面拉出一個圓鈍尖端多少，畫法在 KICK；sting 底部收成尖端多少，畫法在 STING
// 頭部：hr 相對身體往前甩的角度；hx hy 離開身體多遠；hl hw 拉長、變寬幾倍
// 香菜：lr 相對頭頂的方向；ln 香菜莖伸多長；lx ly 額外的位移；ls 大小；lf 水平翻轉
// spin 繞著自己轉的角度（turn 只轉臉和焦糖）；flat 是 1 時香菜固定在 LEVEL 的高度水平繞圈，rise 再高多少、far 再伸遠多少
const POSE = { bx: 0, by: 0, br: 0, qx: 1, qy: 1, bend: 0, st: 1, kick: 0, sting: 0, hr: 0, hx: 0, hy: 0, hl: 1, hw: 1, spin: 0, flat: 0, rise: 0, far: 0, lx: 0, ly: 0, ln: 0, lr: 0, ls: 1, lf: 1 };
// 地面的招式都是：頭往後仰蓄力 → 往前甩，香菜最後才到 → 彈回來多晃一下。甩到底的時間要對上 MOVES 的 act，打中停格時才好看
const HERO_ANIM = {
  l1: [[0, { bend: -.1, hr: -.25 }], [3, { bend: -.26, st: 1.06, hr: -.95, hl: 1.25, hx: -6, lr: -.3, ln: 6, ls: 1.35 }], [5, { bend: .15, hr: .5, hl: 1.5, hx: 6, hy: -6, lr: -.5, ln: 14, ls: 1.5 }], [7, { bend: .4, hr: 1.7, hl: 1.7, hx: 18, hy: 2, hw: .86, lr: .5, ln: 30, ls: 1.55 }], [10, { bend: .42, hr: 1.9, hl: 1.5, hx: 17, hy: 4, hw: .88, lr: .8, ln: 24, ls: 1.5 }], [15, { bend: -.12, hr: -.4, hl: .92, lr: -.4 }], [19, { hr: .14, lr: .15 }], [24, {}]],
  l2: [[0, { hr: -.1 }], [3.5, { bend: -.2, qx: 1.05, hr: -.5, hl: .85, hx: -10, lr: -.3, ls: 1.25 }], [5.5, { flat: 1, rise: 14, bend: .32, far: 40, hl: 1.7, hw: .84, ls: 1.5 }], [7, { flat: 1, rise: 14, bend: .4, far: 58, hl: 1.95, hw: .8, ls: 1.55 }], [9, { flat: 1, rise: 14, bend: .38, far: 50, hl: 1.8, hw: .82, ls: 1.5 }], [12, { flat: .45, rise: 14, bend: .1, far: -30, hr: .2, hl: 1.1, ls: 1.25 }], [16, { bend: -.1, hr: -.4, hl: .92, lr: -.5 }], [20, { hr: .12, lr: .2 }], [24, {}]],
  l3: [[0, { bend: .1, hr: .2 }], [6, { flat: 1, spin: 2.9, rise: 4, ly: 26, far: -14, bend: .3, hl: 1.45, hw: .9, ls: 1.6 }], [8.5, { flat: 1, spin: 3.2, rise: 2, ly: 34, far: -8, bend: .34, hl: 1.55, hw: .88, ls: 1.7 }], [11.5, { flat: 1, spin: 0, rise: 34, far: 14, bend: .34, hl: 1.75, hw: .85, lr: -.25, ls: 2 }], [16, { flat: 1, spin: -.15, rise: 46, far: 12, bend: .3, hl: 1.7, hw: .86, lr: -.45, ls: 1.95 }], [22, { bend: .15, hr: .6, hl: 1.2, lr: -.2, ls: 1.5 }], [27, { bend: -.12, hr: -.4, hl: .92, lr: -.4 }], [31, { hr: .14, lr: .2 }], [34, {}]],
  launch: [[0, { bend: .2, hr: .8 }], [5, { bend: .4, hr: 1.7, hl: 1.25, hx: 14, hy: 4, hw: .92, lr: .4, ln: 6, ls: 1.35, qy: .95 }], [7, { bend: .28, hr: 1, hl: 1.6, hx: 12, hy: -6, hw: .88, lr: .5, ln: 14, ls: 1.7 }], [9, { bend: -.08, st: 1.14, hr: -.12, hl: 2.1, hy: -10, hw: .85, ln: 24, ls: 1.85 }], [17, { bend: -.2, hr: -.75, hl: 1.4, hy: -4, lr: -.5, ln: 8, ls: 1.5 }], [24, { bend: .08, hr: .25, hl: .88, lr: .4 }], [29, { hr: -.12, lr: -.2 }], [34, {}]],
  leaf: [[0, { hr: -.1 }], [6, { bend: -.22, hr: -.95, hl: 1.2, hx: -8, lr: -.6, ls: 1.4 }], [8, { bend: -.24, hr: -1.05, hl: 1.25, hx: -9, lr: -.7, ls: 1.5 }], [11, { bend: .34, hr: 1.2, hl: 1.55, hx: 15, hw: .9, lr: .3, ln: 14, ls: 1.5 }], [13, { bend: .34, hr: 1.3, hl: 1.45, hx: 15, hw: .9, lr: .3, ls: .25 }], [20, { bend: -.08, hr: -.3, hl: .94, lr: -.3, ls: .7 }], [24, { hr: .1, ls: 1.1 }], [28, {}]],
  // 魔法普攻第二、三發：從甩出去的姿勢直接往後收再甩，第三發蓄得更深、甩得更長
  leaf2: [[0, { bend: .3, hr: 1.1, hl: 1.35, hx: 13, hw: .92, lr: .2, ls: .35 }], [4, { bend: -.18, hr: -.75, hl: 1.15, hx: -7, lr: .5, ls: 1.3 }], [7, { bend: .3, hr: 1.05, hl: 1.55, hx: 15, hw: .9, lr: -.1, ln: 14, ls: 1.5 }], [9, { bend: .3, hr: 1.15, hl: 1.45, hx: 14, hw: .9, lr: -.1, ls: .25 }], [16, { bend: -.08, hr: -.3, hl: .94, lr: -.3, ls: .7 }], [21, { hr: .1, ls: 1.1 }], [26, {}]],
  leaf3: [[0, { bend: .28, hr: 1.05, hl: 1.35, hx: 13, hw: .92, lr: .1, ls: .35 }], [6, { bend: -.28, hr: -1.15, hl: 1.25, hx: -10, lr: -.7, ls: 1.55 }], [9, { bend: .38, hr: 1.25, hl: 1.75, hx: 17, hw: .87, lr: .3, ln: 18, ls: 1.7 }], [12, { bend: .38, hr: 1.35, hl: 1.6, hx: 17, hw: .88, lr: .3, ls: .25 }], [20, { bend: .24, hr: .9, hl: 1.2, hx: 9, lr: .2, ls: .4 }], [28, { bend: -.12, hr: -.4, hl: .92, lr: -.4, ls: .8 }], [35, { hr: .14, lr: .2, ls: 1.1 }], [42, {}]],
  finish: [[0, { hr: .25, qx: 1.04 }], [5, { bend: -.2, hr: -.7, hl: 1.1, lr: -.3, ls: 1.4, qx: 1.08, qy: .94 }], [7, { flat: 1, bend: .22, hl: 1.4, hw: .92, ls: 1.8 }], [18, { flat: 1, bend: .32, hl: 1.7, hw: .86, ls: 1.95 }], [24, { flat: 1, bend: .32, hl: 1.55, hw: .88, ls: 1.8 }], [31, { bend: .2, hr: .9, hl: 1.1, lr: .3, ls: 1.4 }], [36, { bend: -.12, hr: -.45, hl: .9, lr: -.5 }], [41, { hr: .15, lr: .2 }], [46, {}]],
  al1: [[0, { br: -.15, hr: -.65, lr: -.5 }], [3, { br: .15, bend: .25, hr: 1.1, hl: 1.6, hx: 14, hw: .88, lr: .2, ln: 16, ls: 1.45 }], [9, { br: .15, bend: .3, hr: 1.65, hl: 1.4, hx: 14, hy: 3, hw: .9, lr: .4, ln: 10, ls: 1.4 }], [16, {}]],
  al2: [[0, { br: .15, bend: .2, hr: 1.6, hl: 1.2, hx: 12, lr: .3, ls: 1.3 }], [4, { hr: .5, hl: 1.7, hx: 8, hy: -5, hw: .88, lr: .6, ln: 16, ls: 1.55 }], [9, { br: -.1, bend: -.2, hr: -.95, hl: 1.35, hx: -6, lr: .1, ln: 6, ls: 1.4 }], [16, {}]],
  al3: [[0, { br: -.3, hr: -.65, lr: -.4 }], [5, { br: 2.6, by: -10, hr: -.6, hl: 1.3, lr: -.3, ln: 8, ls: 1.6 }], [10, { br: 6.45, bend: .3, bx: 8, hr: 1.15, hl: 1.8, hx: 14, hw: .86, lr: .2, ln: 18, ls: 1.8 }], [14, { br: 6.45, bend: .3, bx: 8, hr: 1.45, hl: 1.45, hx: 12, hw: .9, lr: .3, ln: 8, ls: 1.6 }], [22, { br: 6.283 }]],
  // 空中魔攻：頭往後仰，再往斜下方甩出香菜，身體被反彈往後仰
  aleaf: [[0, { br: -.05, hr: -.4 }], [4, { br: -.2, bend: -.2, hr: -1.05, hl: 1.25, hx: -9, lr: -.6, ls: 1.45 }], [6, { br: .4, bend: .3, hr: 1.5, hl: 1.65, hx: 16, hw: .88, lr: .2, ln: 14, ls: 1.5 }], [8, { br: .25, bend: .28, hr: 1.45, hl: 1.45, hx: 15, hw: .9, lr: .2, ls: .25 }], [14, { br: -.4, bend: -.1, hr: -.35, lr: -.3, ls: .7 }], [20, { br: -.2, hr: .12, ls: 1.1 }], [26, {}]],
  // 跑動攻擊：飛踢。身體往後仰，前面拉出一個圓鈍的尖端踢出去
  slide: [[0, { br: .2, qy: .87, qx: 1.13, lr: -.7 }], [2, { br: -.2, by: -8, qy: .84, qx: 1.1, hr: -.3, lr: -.5 }], [4, { br: -.5, by: -22, qy: 1.08, kick: .95, hr: -.45, lr: -.4, ls: 1.2 }], [7, { br: -.55, bx: 4, by: -26, qy: 1.12, qx: .98, kick: 1.1, hr: -.5, hl: 1.12, lr: -.5, ls: 1.2 }], [19, { br: -.5, bx: 4, by: -20, qy: 1.1, qx: .98, kick: 1, hr: -.35, lr: -.4, ls: 1.15 }], [23, { br: -.25, by: -7, kick: .2, hr: .15, lr: -.1 }], [26, { br: -.05, qy: .88, qx: 1.1, hr: .3, lr: .3 }], [29, { qy: 1.04, qx: .97, lr: .1 }], [32, {}]],
  twister: [[0, { hr: .1 }], [8, { bend: -.2, hr: -.95, hl: 1.2, hx: -8, lr: -.5, ls: 1.35, qy: .95, qx: 1.05 }], [13, { bend: .34, hr: 1.2, hl: 1.45, hx: 15, hw: .9, lr: .1, ln: 6, ls: 1.5 }], [50, { bend: .3, hr: 1.15, hl: 1.4, hx: 13, hw: .9, lr: .1, ln: 5, ls: 1.5 }], [57, { bend: -.1, hr: -.35, lr: -.3 }], [66, {}]],
  guard: [[0, { lx: 16, ly: 10, ls: 1.2 }], [4, { lx: 34, ly: 72, lr: .08, ls: 1.85, br: -.06, qy: .92, qx: 1.05 }]],
  tornado: [[0, {}], [16, { qy: .66, qx: 1.26, ls: .8 }], [28, { by: -70, qy: 1.25, qx: .86, ls: 2.5 }], [94, { by: -78, ls: 2.8 }], [107, { qy: .8, qx: 1.15 }], [116, {}]],
  // 香菜風暴：先縮成一團，再撐高，用頭把香菜在頭頂上繞圈甩
  storm: [[0, {}], [18, { qy: .62, qx: 1.3, ls: .7 }], [27, { qy: 1.2, qx: .9, hl: 1.35, ln: 12, ls: 2.2 }], [140, { qy: 1.12, qx: .95, hl: 1.25, ln: 12, ls: 2.3 }], [152, { qy: .84, qx: 1.12, ls: 1.2 }], [160, { qy: 1.05 }], [172, {}]]
};

// 鞭子：身體先動，頭部慢半拍，香菜最後才到，數字是香菜晚幾格。whirl 是收尾轉圈的角度：先往回扭，再轉一整圈
const WHIP = { l1: 2, l2: .6, l3: 1, finish: .8 };
const whirl = t => t < 6 ? -.2 * t : Math.min(Math.PI * 2, -1.2 + (t - 6) * .7);
function whipPose(move, t) { const p = keyframes(POSE, HERO_ANIM[move], t); if (move === 'finish') p.spin = whirl(t); return p; }

// 跑動：貼著地面滑，身體壓低往前傾，像布丁一樣輕輕晃。u 是速度的比例
function slidePose(u, T) {
  const k = Math.sin(T * .45) * .025;
  return { br: .2 * u, bx: 3 * u, qy: 1 - .13 * u + k * u, qx: 1 + .13 * u - k * u, lr: (-.75 + Math.sin(T * .6) * .1) * u, ls: 1 + .12 * u };
}

// 出招時的軟彈：蓄力時壓扁，打出去時拉長，收招時來回彈幾下。負的是壓扁
const JELLY = { l1: 1, l2: .8, l3: 1, finish: .9, launch: 1.2, leaf: .8, leaf2: .8, leaf3: 1, al1: .8, al2: .8, al3: .7, aleaf: .8, slide: .5, twister: .8 };
function jellyOf(move, t) {
  const [a, b] = MOVES[move].act, end = Math.min(b, a + 12);
  if (t < a) return -.17 * Math.sin(Math.PI * clamp(t / a, 0, 1) ** .8);
  if (t < end) return .13 * Math.sin(Math.PI * (t - a) / (end - a));
  return -.17 * Math.sin((t - end) * .42) * Math.exp(-(t - end) * .11);
}
// 最後把彈簧的晃動加到姿勢上，壓扁時變寬、拉長時變窄，看起來體積不變
function heroPose(e) {
  const p = basePose(e), lying = ['air', 'down', 'dead', 'getup'].includes(e.state), move = e.state === 'atk' && JELLY[e.move];
  const q = Math.max(.6, 1 - .26 * (e.squash || 0) + (move ? move * jellyOf(e.move, e.t) : 0)), s = lying ? 0 : (e.sway || 0) * (move ? .5 : 1);
  p.qy *= q; p.qx *= q ** -.75;
  p.bend += s * .45; p.hr += s * .9; p.lr += s * .8;
  return p;
}
function basePose(e) {
  const t = e.t, T = e.age;
  if (e.state === 'atk' && HERO_ANIM[e.move]) {
    const lag = WHIP[e.move];
    if (lag) {
      const p = whipPose(e.move, t), head = whipPose(e.move, t - lag / 2), end = whipPose(e.move, t - lag);
      for (const k of ['hr', 'hx', 'hy', 'hl', 'hw']) p[k] = head[k];
      for (const k of ['lr', 'ln', 'ls']) p[k] = end[k];
      p.turn = e.move === 'finish' ? p.spin : 0;      // 只有收尾會整個身體跟著轉
      return p;
    }
    const p = keyframes(POSE, HERO_ANIM[e.move], t);
    if (e.move === 'tornado' && t > 20 && t < 100) { p.turn = t * .45; p.lr = Math.sin(t * .5) * .15; }
    if (e.move === 'storm' && t > 24 && t < 144) { const w = clamp((t - 24) / 10, 0, 1) * clamp((144 - t) / 8, 0, 1), a = t * .36; p.hr = Math.sin(a) * .75 * w; p.bend = Math.sin(a - .5) * .16 * w; p.lr = Math.sin(a - .7) * .7 * w; p.lf = 1 - .5 * w * (1 - Math.cos(a)) / 2; }
    if (e.move === 'twister' && t > 12 && t < 52) { p.lf = Math.cos(t * 1.1); p.hx += Math.sin(t * 2.2) * 1.5; }
    return p;
  }
  const p = { ...POSE };
  switch (e.state) {
    case 'atk':
      if (e.move === 'pogo') {                   // 香菜像蜻蜓的翅膀一樣拍，快到地面時尖端縮回來
        p.sting = (e.sting || 0) * clamp(e.y / 70, 0, 1); p.br = clamp(e.vx * e.face * .025, -.15, .15); p.hr = -p.br * 1.5; p.hy = -4 * p.sting; p.qy = 1.04 + .16 * p.sting; p.qx = 1 - .24 * p.sting;
        p.ls = 1.4; p.lf = 1 + .3 * Math.sin(T * 1.5); p.lr = Math.sin(T * 1.5) * .08;
      }
      if (e.move === 'copter') { p.turn = t * .5; p.ls = 2; p.lf = Math.cos(t * 1.3); p.lr = Math.sin(t * .6) * .1; p.qy = 1.06; }
      break;
    case 'guard': return keyframes(POSE, HERO_ANIM.guard, t);
    case 'dodge': { const u = Math.sin(Math.PI * clamp(t / HERO.dodgeT, 0, 1)), d = Math.sign(e.vx * e.face) || 1; p.br = d * .3 * u; p.qy = 1 - .3 * u; p.qx = 1 + .24 * u; p.lr = -d * .9 * u; p.ls = 1 + .1 * u; if (e.flow) { const r = slidePose(1, T), f = easeOut(clamp(e.flow, 0, 1)); for (const k in r) p[k] = lerp(p[k], r[k], f); } break; }
    case 'hurt': p.hr = -.55 * Math.max(0, 1 - t / 20); p.br = -.28 * Math.max(0, 1 - t / 24); p.bx = -6; p.lr = -.45; p.qx = 1.05; p.qy = .94; break;
    case 'air': p.br = -clamp(t * .09, 0, 1.45); p.lr = -.5; break;
    case 'down': case 'dead': p.br = -1.5; p.by = 12; p.lr = -.3; p.ls = .9; p.qy = .9; break;
    case 'getup': p.br = -1.5 * Math.max(0, 1 - t / 14); p.qy = t > 14 ? .85 : 1; break;
    case 'win': { const k = Math.abs(Math.sin(T * .11)); Object.assign(p, { by: -26 * k, qy: .92 + .14 * k, qx: 1.06 - .1 * k, lr: Math.sin(T * .22) * .3, ls: 1.15 + .25 * k }); break; }
    default:
      if (e.y > 0 || e.hop) {
        const v = e.hop ? Math.cos(Math.PI * e.hop.t / e.hop.dur) : clamp(e.vy / 12, -1, 1);
        p.qy = 1 + Math.abs(v) * .1; p.qx = 1 - Math.abs(v) * .07; p.br = v * -.08; p.lr = -v * .25;
      } else if (Math.abs(e.vx) > .5) {
        if (e.running) Object.assign(p, slidePose(clamp(Math.abs(e.vx) / HERO.run, 0, 1), T));
        else {
          const w = T * .3, k = Math.abs(Math.sin(w)), n = clamp(t / 8, 0, 1);      // 剛從別的動作接過來時，走路的彈跳慢慢加上去
          p.by = -k * 6 * n; p.br = (Math.sin(w) * .07 + .04) * n; p.qy = lerp(1, .9 + k * .16, n); p.qx = lerp(1, 1.08 - k * .13, n); p.hr = -Math.sin(w - .7) * .12 * n; p.lr = Math.sin(w) * .12 * n;
        }
      } else {
        const k = Math.sin(T * .075);
        p.qy = 1 + k * .03; p.qx = 1 - k * .024; p.hr = Math.sin(T * .075 - 1) * .05; p.lr = Math.sin(T * .075 - 1.8) * .08;
      }
  }
  return p;
}

// 表情：eyes 眼睛、brow 眉毛、mouth 嘴巴、look 眼珠往哪看、puff 鼓起臉頰
const FACES = {
  calm: { brow: 'soft', mouth: 'smile' }, blink: { eyes: 'shut', brow: 'soft', mouth: 'smile' }, win: { eyes: 'happy', brow: 'soft', mouth: 'smile' }, hurt: { eyes: 'tight', mouth: 'ouch' },
  strain: { eyes: 'squint', mouth: 'teeth', puff: 1 },          // 蓄力
  shout: { mouth: 'shout' },                                   // 用力喊
  focus: { eyes: 'squint', mouth: 'o', look: [14, 0] },        // 瞄準
  smirk: { eyes: 'wink', mouth: 'smirk', look: [10, 0] },      // 得意
  roar: { eyes: 'tight', mouth: 'roar' },                      // 閉眼大吼
  upward: { eyes: 'wide', brow: 'up', mouth: 'shout', look: [6, -22] },
  cheer: { eyes: 'happy', brow: 'up', mouth: 'shout' },
  glare: { eyes: 'wide', mouth: 'teeth', look: [8, 18] },      // 瞪著下面
  proud: { eyes: 'star', mouth: 'roar' },
  dizzy: { eyes: 'spiral', brow: 'up', mouth: 'wave' },
  blow: { eyes: 'wink', brow: 'up', mouth: 'o', puff: 1 },     // 吹出去
  pray: { eyes: 'shut', brow: 'soft', mouth: 'line' },
  brace: { eyes: 'tight', mouth: 'teeth', puff: 1 }
};
// 每一招什麼時候換成什麼表情：[從第幾格開始, 表情]
const MOVE_FACE = {
  l1: [[0, 'strain'], [5, 'shout'], [15, 'calm']], l2: [[0, 'strain'], [4, 'focus'], [14, 'calm']], l3: [[0, 'smirk'], [10, 'cheer'], [22, 'smirk']],
  finish: [[0, 'strain'], [7, 'roar'], [30, 'proud']], leaf: [[0, 'strain'], [10, 'blow'], [20, 'smirk']], leaf2: [[0, 'strain'], [6, 'blow'], [16, 'smirk']], leaf3: [[0, 'strain'], [8, 'roar'], [26, 'proud']], launch: [[0, 'strain'], [7, 'upward']],
  al1: [[0, 'shout']], al2: [[0, 'focus']], al3: [[0, 'strain'], [5, 'roar']], aleaf: [[0, 'strain'], [6, 'blow'], [15, 'smirk']],
  slide: [[0, 'strain'], [3, 'proud'], [22, 'smirk']], copter: [[0, 'cheer']], twister: [[0, 'strain'], [12, 'blow'], [54, 'smirk']], tornado: [[0, 'pray'], [28, 'proud'], [100, 'smirk']], storm: [[0, 'pray'], [26, 'roar'], [142, 'smirk']]
};
function faceOf(e) {
  if (['hurt', 'air', 'down', 'dead'].includes(e.state)) return 'hurt';
  if (e.state === 'win') return 'win';
  if (e.state === 'guard') return 'brace';
  if (e.move === 'pogo' && e.state === 'atk') return e.vy > 3 ? 'cheer' : 'glare';
  if (e.state === 'atk') { let f = 'shout'; for (const [t, n] of MOVE_FACE[e.move] || []) if (e.t >= t) f = n; return f; }
  return e.age % 190 < 7 ? 'blink' : 'calm';
}
const drawEye = {                                // x y 是眼睛中心，s 左眼 1、右眼 -1，lx ly 眼珠的位移
  dot(g, x, y, s, lx, ly) {
    g.fillStyle = INK; g.beginPath(); g.arc(x + lx, y + ly, 71, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + lx * 1.4 + 20, y + ly * 1.3 - 25, 30, 0, 7); g.arc(x + lx - 24, y + ly + 26, 13, 0, 7); g.fill();
  },
  squint(g, x, y, s, lx, ly) {                   // 上眼皮壓下來
    g.save(); g.beginPath(); g.moveTo(x - 110, y - 26 - 22 * s); g.lineTo(x + 110, y - 26 + 22 * s); g.lineTo(x + 110, y + 90); g.lineTo(x - 110, y + 90); g.clip(); drawEye.dot(g, x, y, s, lx, ly); g.restore();
    g.lineWidth = 22; g.beginPath(); g.moveTo(x - 78, y - 26 - 16 * s); g.lineTo(x + 78, y - 26 + 16 * s); g.stroke();
  },
  wide(g, x, y, s, lx, ly) {                     // 瞪大，露出眼白
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, 74, 82, 0, 0, 7); g.fill(); g.lineWidth = 18; g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(x + lx * 1.4, y + ly * 1.4, 38, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + lx * 1.4 + 11, y + ly * 1.4 - 13, 13, 0, 7); g.fill();
  },
  tight(g, x, y, s) { g.lineWidth = 24; g.beginPath(); g.moveTo(x - 50 * s, y - 54); g.lineTo(x + 42 * s, y - 4); g.lineTo(x - 50 * s, y + 46); g.stroke(); },
  shut(g, x, y) { g.lineWidth = 24; g.beginPath(); g.arc(x, y - 19, 54, .3, 2.84); g.stroke(); },
  happy(g, x, y) { g.lineWidth = 24; g.beginPath(); g.arc(x, y + 26, 54, Math.PI + .25, -.25); g.stroke(); },
  wink(g, x, y, s, lx, ly) { s > 0 ? drawEye.happy(g, x, y) : drawEye.dot(g, x, y, s, lx, ly); },
  star(g, x, y, s, lx, ly) {                     // 眼睛裡有星星
    g.fillStyle = INK; g.beginPath(); g.arc(x, y, 80, 0, 7); g.fill();
    g.fillStyle = '#ffd23e'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 26 : 60, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + 3 + Math.sin(a) * r); } g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 32, y - 38, 14, 0, 7); g.fill();
  },
  spiral(g, x, y, s) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 78, 0, 7); g.fill(); g.lineWidth = 15; g.stroke(); g.beginPath(); for (let a = 0; a < 15; a += .3) g.lineTo(x + Math.cos(a * s) * a * 4.6, y + Math.sin(a * s) * a * 4.6); g.stroke(); }
};
const drawBrow = {
  mad(g, x, s) { g.moveTo(x - 86 * s, -575); g.quadraticCurveTo(x + 10 * s, -545, x + 78 * s, -500); },
  soft(g, x) { g.moveTo(x - 90, x < 0 ? -527 : -546); g.quadraticCurveTo(x - 4, -574, x + 86, x < 0 ? -546 : -527); },
  up(g, x, s) { g.moveTo(x - 80 * s, -556); g.quadraticCurveTo(x, -612, x + 80 * s, -582); }
};
// 張開的嘴：上緣寬 w、往下 h，有舌頭；teeth 是上排牙齒
function openMouth(g, w, h, y = -334, teeth = 0) {
  const m = new Path2D(), b = y + h;
  m.moveTo(-5 - w, y); m.lineTo(-5 + w, y); m.quadraticCurveTo(-5 + w * .62, b, -5, b); m.quadraticCurveTo(-5 - w * .62, b, -5 - w, y); m.closePath();
  g.fillStyle = '#6d211c'; g.fill(m);
  g.save(); g.clip(m); g.fillStyle = '#ff7d90'; g.beginPath(); g.ellipse(-5, b + 4, w * .56, h * .36, 0, 0, 7); g.fill();
  if (teeth) { g.fillStyle = '#fff'; g.fillRect(-5 - w, y, w * 2, teeth); }
  g.restore(); g.stroke(m);
}
const drawMouth = {
  smile(g) { openMouth(g, 72, 62); },
  shout(g) { openMouth(g, 92, 104, -346, 20); },
  roar(g) { openMouth(g, 122, 138, -356, 28); },
  ouch(g) { g.beginPath(); g.ellipse(-5, -300, 34, 28, 0, 0, 7); g.fillStyle = '#7a2320'; g.fill(); g.stroke(); },
  o(g) { g.beginPath(); g.ellipse(-5, -300, 30, 38, 0, 0, 7); g.fillStyle = '#6d211c'; g.fill(); g.stroke(); },
  teeth(g) { g.beginPath(); g.moveTo(-88, -336); g.quadraticCurveTo(-5, -318, 78, -336); g.quadraticCurveTo(96, -276, 58, -270); g.quadraticCurveTo(-5, -256, -68, -270); g.quadraticCurveTo(-106, -276, -88, -336); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(-90, -299); g.quadraticCurveTo(-5, -284, 80, -299); for (const x of [-47, -5, 37]) { g.moveTo(x, -325); g.lineTo(x, -266); } g.stroke(); },
  smirk(g) { g.lineWidth = 20; g.beginPath(); g.moveTo(-66, -308); g.quadraticCurveTo(20, -266, 84, -346); g.stroke(); g.lineWidth = 14; g.beginPath(); g.moveTo(68, -360); g.lineTo(100, -336); g.stroke(); },
  wave(g) { g.lineWidth = 20; g.beginPath(); for (let i = 0; i <= 24; i++) g.lineTo(-95 + i * 7.5, -305 + Math.sin(i * .8) * 17); g.stroke(); },
  line(g) { g.lineWidth = 20; g.beginPath(); g.moveTo(-42, -312); g.quadraticCurveTo(-5, -300, 32, -312); g.stroke(); }
};
function heroFace(g, name) {       // 單位：原圖 4 倍座標，y 以原圖的布丁底部為 0
  const f = FACES[name], [lx, ly] = f.look || [0, 0];
  g.save(); g.translate(name === 'win' ? 0 : 34, 72);
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK;
  g.fillStyle = 'rgba(255,110,130,.75)';
  for (const x of [-214, 206]) { g.beginPath(); g.ellipse(x, -272, f.puff ? 58 : 42, f.puff ? 38 : 18, 0, 0, 7); g.fill(); }
  for (const x of [-190, 180]) {
    const s = x < 0 ? 1 : -1;
    drawEye[f.eyes || 'dot'](g, x, -421, s, lx, ly);
    if (name !== 'hurt') { g.lineWidth = 24; g.beginPath(); drawBrow[f.brow || 'mad'](g, x, s); g.stroke(); }
  }
  g.lineWidth = 17; drawMouth[f.mouth](g);
  g.restore();
}

/* 分層：身體（布丁）、頭部（焦糖）和表情各自一張貼圖，切成一片片沿著曲線排上去 */
const SPINE = 26, BODY_LOW = 13, BODY_TALL = 810;      // 身體的片數；原圖座標裡身體的底部和高度
const NECK = 150, HEAD = 20, HEAD_LOW = 245;          // 頭部接在貼圖的哪一列、切幾片、最下面的焦糖滴到哪一列
const faces = {};                                     // 每種表情和轉身角度畫好一次就重複用
function faceLayer(turn, face) {
  const n = (Math.round(turn / Math.PI * 8) % 16 + 16) % 16, a = .11 - n * Math.PI / 8, look = Math.cos(a), key = n + (look > .15 ? face : '');
  if (faces[key]) return faces[key];
  const c = faces[key] = document.createElement('canvas'), g = c.getContext('2d');
  c.width = 470; c.height = 440;
  if (look <= .15) return c;
  g.save(); g.scale(.5, .5); g.translate(470, 797);
  if (n) { g.translate(330 * Math.sin(a), 0); g.scale(look, 1); g.translate(-34, 0); }
  heroFace(g, face); g.restore();
  return c;
}
// 水平旋轉：香菜的高度不變，只有左右位置跟著角度變。high 高度，leaf 香菜中心多遠，deep 透視的上下差
const LEVEL = { high: 50, leaf: 138, deep: 6 };
const smooth = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
function spine(p) {
  const pts = [], len = BODY_TALL * HK * p.qy / SPINE;
  let x = 0, y = BODY_LOW * HK;
  for (let i = 0; i <= SPINE; i++) {
    const u = i / SPINE, a = p.bend * smooth((u - .1) / .6) * Math.cos(p.spin), k = 1 + (p.st - 1) * smooth(u / .3);
    pts.push({ x, y, a, w: p.qx * lerp(1, k ** -.4, smooth(u / .3)) });
    x += Math.sin(a) * len * k; y -= Math.cos(a) * len * k;
  }
  return pts;
}
// 頭部：底下跟著身體頂端，越往上越朝甩出去的方向彎
function headSpine(p, body) {
  const f = SPINE * ((797 + BODY_LOW) / 2 - NECK) / (BODY_TALL / 2), i = Math.floor(f), A = body[i], B = body[i + 1], q = { a: lerp(A.a, B.a, f - i), w: lerp(A.w, B.w, f - i) };
  const c = Math.cos(p.spin), side = Math.abs(c), flat = (k, v) => lerp(p[k], v, p.flat);
  const turn = flat('hr', c * (1.4 - p.rise * .013)), long = flat('hl', p.hl * lerp(.6, 1, side)), row = HEAD_LOW / HEAD, unit = 2 * HK * p.qy;
  const x0 = lerp(A.x, B.x, f - i) + flat('hx', 15 * c), y0 = lerp(A.y, B.y, f - i) + flat('hy', 7 * Math.sin(p.spin)), base = q.a + turn * .3, at = v => {      // v 是從接點往上多少
    if (v < 0) return base;
    return q.a + turn * lerp(.3, 1, smooth(v / NECK / .75));
  };
  const pts = [], drop = clamp(Math.abs(turn) * .22 + Math.max(0, long - 1) * .3, 0, .4);      // 甩得越開，頭頂越尖，像水滴
  let x = x0, y = y0;
  for (let v = NECK; v < HEAD_LOW; v += 5) { x -= Math.sin(base) * 5 * unit; y += Math.cos(base) * 5 * unit; }
  for (let i = 0; i <= HEAD; i++) {
    const v = NECK - (HEAD_LOW - i * row), a = at(v), k = v < 0 ? 1 : long;
    pts.push({ x, y, a, w: q.w * lerp(1, p.hw, smooth((v + 60) / 120)) * (1 - drop * smooth((v + 40) / 190)) });
    const m = at(v + row / 2); x += Math.sin(m) * row * unit * k; y -= Math.cos(m) * row * unit * k;
  }
  pts.back = p.flat > .5 && Math.sin(p.spin) < -.2;
  return pts;
}
// 把貼圖上的一個三角形 uv 變形貼到 ps。E 是多畫的寬度；clip 是裁切範圍（貼圖座標）
function texTri(g, img, E, uv, ps, clip) {
  const [[u0, v0], [u1, v1], [u2, v2]] = uv, [p0, p1, p2] = ps, det = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
  const f = k => [((p1[k] - p0[k]) * (v2 - v0) - (p2[k] - p0[k]) * (v1 - v0)) / det, ((p2[k] - p0[k]) * (u1 - u0) - (p1[k] - p0[k]) * (u2 - u0)) / det], [a, c] = f(0), [b, d] = f(1);
  g.save(); g.transform(a, b, c, d, p0[0] - a * u0 - c * v0, p0[1] - b * u0 - d * v0);
  if (clip) { g.beginPath(); for (const q of clip) g.lineTo(q[0], q[1]); g.closePath(); g.clip(); }
  const x = Math.max(0, Math.min(u0, u1, u2) - E), y = Math.max(0, Math.min(v0, v1, v2) - E), w = Math.min(470, Math.max(u0, u1, u2) + E) - x, h = Math.min(440, Math.max(v0, v1, v2) + E) - y;
  g.drawImage(img, x, y, w, h, x, y, w, h);
  g.restore();
}
// 把貼圖切成 n 片排在 pts 上，low 是第一片在貼圖的哪一列，rows 每片多高
function drawStrip(g, img, pts, low, rows, flip, from = 0, to = pts.length - 1) {
  // 每一片分左右兩塊、每塊兩個三角形，用斜切變形貼圖，相鄰的邊會剛好對齊
  const n = pts.length - 1, half = 235, side = half * 2 * HK * flip;
  const at = (i, c) => { const q = pts[clamp(i, 0, n)], out = i < 0 ? 6 * HK : i > n ? -6 * HK : 0, d = c * side * q.w; return [q.x + Math.cos(q.a) * d - Math.sin(q.a) * out, q.y + Math.sin(q.a) * d + Math.cos(q.a) * out]; };
  const E = 1.5;                                 // 每塊多畫一點，蓋住接縫
  const tri = (uv, ps, clip) => texTri(g, img, E, uv, ps, clip);
  for (let i = from - 1; i <= to; i++) {
    const v0 = i < 0 ? low + 3 : low - i * rows, v1 = i === n ? low - n * rows - 3 : low - (i + 1) * rows;
    for (const c of [-1, 1]) {                   // 先用靠外側的三角形畫滿整塊，再疊上靠中線的三角形
      const u = half + c * half, o = at(i, c), m = at(i, 0), ot = at(i + 1, c), mt = at(i + 1, 0);
      tri([[u, v0], [half, v0], [u, v1]], [o, m, ot]);
      tri([[half, v0], [half, v1], [u, v1]], [m, mt, ot], [[half - c * E, v0 + E], [half - c * E, v1 - E], [u, v1 - E], [u, v1]]);
    }
  }
}
const drawBent = (g, img, pts, flip, from, to) => drawStrip(g, img, pts, (797 + BODY_LOW) / 2, BODY_TALL / 2 / SPINE, flip, from, to);

/* 外形：布丁是軟的，整隻永遠畫成一條平滑的封閉曲線，像水滴一樣沒有折角。
   先把身體和頭部的輪廓照動作彎好，從中心往外量每個方向最遠到哪裡，往凸包靠過去把凹進去的地方填平，再磨圓 */
const BODY_RIM = [[0, 7], [111, 14], [217, 37], [302, 77], [374, 135], [411, 207], [418, 282], [403, 377], [388, 472], [350, 553], [280, 615], [150, 652], [0, 662]];      // [離中線多遠, 離底部多高]，原圖座標，左右對稱
const HEAD_RIM = [[392, 440], [378, 512], [342, 594], [290, 660], [222, 714], [134, 756], [0, 775]];
const SLIME = { rays: 144, dots: 76, melt: .64, round: 11, turn: .27, ink: 3.3 };      // rays 量幾個方向，dots 曲線幾個點，melt 凹處填平多少，round 磨圓幾次，turn 相鄰兩段最多轉多少，ink 外框粗細
// 飛踢往前、蜻蜓點水往下，各拉出一個圓鈍的尖端：long 多長，r 尖端多圓
const KICK = { long: 80, y: -27, r: 18 }, STING = { long: 74, r: 11 };
// 把 [離中線多遠, 離底部多高] 排到彎曲的 pts 上；low 是 pts[0] 的高度，step 是每片多高
function alongStrip(rim, pts, low, step, grow = 0) {
  const n = pts.length - 1, side = [[], []];
  for (const [d, v] of rim) {
    const f = clamp((v - low) / step, 0, n - .001), i = Math.floor(f), u = f - i, A = pts[i], B = pts[i + 1], x = lerp(A.x, B.x, u), y = lerp(A.y, B.y, u), a = lerp(A.a, B.a, u), r = (d + (d ? grow : 0)) * HK * lerp(A.w, B.w, u), over = (Math.max(0, v - low - step * n) + (d ? 0 : grow)) * HK;
    for (const s of [0, 1]) side[s].push([x + Math.cos(a) * r * (s ? 1 : -1) + Math.sin(a) * over, y + Math.sin(a) * r * (s ? 1 : -1) - Math.cos(a) * over]);
  }
  return [...side[1], ...side[0].reverse()];
}
const ring = (x, y, r, h = r) => Array.from({ length: 20 }, (_, i) => [x + Math.cos(i / 10 * Math.PI) * r, y + Math.sin(i / 10 * Math.PI) * h]);
function hullOf(P) {
  P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = Q => { const h = []; for (const q of Q) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (q[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (q[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(P), ...half(P.reverse())];
}
// 從 (cx, cy) 往每個方向看，輪廓最遠到哪裡
function reach(shapes, cx, cy) {
  const n = SLIME.rays, out = new Float64Array(n), unit = Math.PI * 2 / n;
  for (const P of shapes) for (let i = 0; i < P.length; i++) {
    const x0 = P[i][0] - cx, y0 = P[i][1] - cy, q = P[(i + 1) % P.length], x1 = q[0] - cx, y1 = q[1] - cy, cross = x0 * y1 - x1 * y0;
    let a0 = Math.atan2(y0, x0), a1 = Math.atan2(y1, x1);
    if (a1 - a0 > Math.PI) a0 += Math.PI * 2; else if (a0 - a1 > Math.PI) a1 += Math.PI * 2;
    if (a0 > a1) [a0, a1] = [a1, a0];
    for (let k = Math.ceil(a0 / unit); k <= a1 / unit; k++) {
      const c = Math.cos(k * unit), s = Math.sin(k * unit), d = c * (y1 - y0) - s * (x1 - x0), r = d ? cross / d : 0, j = (k % n + n) % n;
      if (r > out[j]) out[j] = r;
    }
  }
  return out;
}
function slime(p, body, head) {
  const shapes = [alongStrip(BODY_RIM, body, 0, BODY_TALL / SPINE), alongStrip(HEAD_RIM, head, 797 + BODY_LOW - HEAD_LOW * 2, HEAD_LOW * 2 / HEAD)];
  const c = Math.cos(p.br), n = Math.sin(p.br), mid = body[Math.round(SPINE * .4)];
  if (p.kick > .05) for (const k of [.45, 1]) { const x = 34 * p.qx + (KICK.long * k + 12 - KICK.r) * p.kick, y = KICK.y; shapes.push(ring(x * c + 0 * n, y - x * n * .8, lerp(27, KICK.r, k))); }      // 身體往後仰，尖端還是往正前方
  if (p.sting > .03) for (const k of [.4, 1]) shapes.push(ring(0, (STING.long * k - STING.r) * p.sting + (1 - p.sting) * -20, lerp(26, STING.r, k)));
  const near = reach(shapes, mid.x, mid.y), far = reach([hullOf(shapes.flat())], mid.x, mid.y);
  let P = Array.from(near, (r, i) => { const a = i / SLIME.rays * Math.PI * 2, d = lerp(r, far[i], SLIME.melt); return [mid.x + Math.cos(a) * d, mid.y + Math.sin(a) * d]; });
  // 沿著曲線重新等距離取點，再和左右的點平均幾次，折角就變成圓弧
  const len = [0]; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; len.push(len[i] + Math.hypot(q[0] - P[i][0], q[1] - P[i][1])); }
  const all = len[P.length], out = [];
  for (let i = 0, j = 0; i < SLIME.dots; i++) { const d = all * i / SLIME.dots; while (len[j + 1] < d) j++; const u = (d - len[j]) / (len[j + 1] - len[j] || 1), A = P[j], B = P[(j + 1) % P.length]; out.push([lerp(A[0], B[0], u), lerp(A[1], B[1], u)]); }
  P = out;
  for (let k = 0; k < SLIME.round; k++) P = P.map((q, i) => { const a = P[(i || P.length) - 1], b = P[(i + 1) % P.length]; return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4]; });
  // 還是轉得太急的地方，只把那附近再磨圓，直到每個點的轉角都夠小
  const m = P.length, bend = i => { const a = P[(i + m - 1) % m], q = P[i], b = P[(i + 1) % m], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]]; return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])); };
  for (let k = 0; k < 24; k++) {
    const edgy = new Set();
    for (let i = 0; i < m; i++) if (bend(i) > SLIME.turn) for (let j = -3; j <= 3; j++) edgy.add((i + j + m) % m);
    if (!edgy.size) break;
    P = P.map((q, i) => { if (!edgy.has(i)) return q; const a = P[(i + m - 1) % m], b = P[(i + 1) % m]; return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4]; });
  }
  return P;
}
function smoothPath(P) {
  const path = new Path2D(), n = P.length;
  path.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2);
  for (let i = 0; i < n; i++) { const q = P[(i + 1) % n]; path.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + q[0]) / 2, (P[i][1] + q[1]) / 2); }
  path.closePath(); return path;
}
// 布丁的顏色跟著外形走：右邊有陰影、左邊有反光，拉長壓扁都不會破
function drawPudding(g, P, path) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const c = g.createLinearGradient(x0, y0, x0 + (x1 - x0) * .95, y0 + (y1 - y0) * .35);
  c.addColorStop(0, '#fdf0b4'); c.addColorStop(.45, '#fbd99c'); c.addColorStop(1, '#efbd82');
  g.fillStyle = '#c98455'; g.fill(path);
  g.save(); g.translate(-7, -3); g.fillStyle = '#e3a56d'; g.fill(path); g.translate(-4, -2); g.fillStyle = c; g.fill(path); g.restore();
}
function drawShine(g, P) {      // 左下角沿著外框的一道反光
  let k = 0; const cy = P.reduce((s, q) => s + q[1], 0) / P.length, n = P.length;
  for (let i = 0; i < n; i++) if (P[i][0] - Math.abs(P[i][1] - cy - 8) * .5 < P[k][0] - Math.abs(P[k][1] - cy - 8) * .5) k = i;
  const at = i => { const q = P[(k + i + n) % n], a = P[(k + i - 1 + n) % n], b = P[(k + i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / d * 7.5, q[1] + (b[0] - a[0]) / d * 7.5]; };
  g.beginPath(); for (let i = -2; i <= 2; i++) g.lineTo(...at(i));
  g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fffef6'; g.stroke();
}

// 香菜的位置：頭頂跟著身體旋轉、彎曲、壓扁，甩出去時用莖連著。ax ay 是頭頂，x y 是香菜，tip 是頭頂朝的方向
function leafSpot(p, head, flip) {
  let hx = -18 * HK * p.qx * flip, hy = -702 * HK * p.qy, tip = p.br, back = false;
  if (head) { const q = head[Math.round((HEAD_LOW - 47) / HEAD_LOW * HEAD)], d = -18 * HK * flip * q.w; hx = q.x + Math.cos(q.a) * d; hy = q.y + Math.sin(q.a) * d; tip += q.a; back = head.back; }
  const c = Math.cos(p.br), n = Math.sin(p.br), ax = hx * c - (hy + 44) * n, ay = hx * n + (hy + 44) * c - 44, dir = tip + p.lr * .6;
  const l = { ax, ay, x: ax + p.lx + Math.sin(dir) * p.ln, y: ay + p.ly - Math.cos(dir) * p.ln, tip, back };
  if (p.flat) {
    const c = Math.cos(p.spin), t = Math.PI / 2 * c, half = 18 * p.ls;
    l.x = lerp(l.x, (LEVEL.leaf + p.far) * c - Math.sin(t) * half, p.flat); l.y = lerp(l.y, -LEVEL.high - p.rise + p.ly + LEVEL.deep * Math.sin(p.spin) + Math.cos(t) * half, p.flat); l.tip = lerp(tip, t, p.flat);
    if (Math.abs(c) < .6) { l.ax = l.x; l.ay = l.y; }      // 正對或背對鏡頭時看不到莖
  }
  return l;
}
function drawLeaf(g, p, l, lf) {
  const { ax, ay, x, y, tip } = l, dx = x - ax, dy = y - ay, far = Math.hypot(dx, dy);
  if (far > 5) {
    const up = Math.min(34, far * .6);
    g.lineCap = 'round';
    for (const [w, col] of [[9.5, '#0d3f16'], [5.5, '#3fa232'], [1.8, '#93d95a']]) {
      g.beginPath(); g.moveTo(ax, ay + 3); g.quadraticCurveTo(ax + Math.sin(tip) * up + dx * .45, ay - Math.cos(tip) * up + Math.min(0, dy) * .4, x, y);
      g.lineWidth = w; g.strokeStyle = col; g.stroke();
    }
  }
  g.save(); g.translate(x, y); g.rotate(tip + p.lr);
  g.scale(HK * p.ls * p.qx * lf, HK * p.ls * p.qy);
  g.drawImage(IMG.leaves, -222, -315, 480, 370);
  g.restore();
}
// 鞭子的軌跡：把香菜前幾格的位置連成一條越後面越細的帶子
function drawTrail(g, e) {
  const [from, to] = MOVES[e.move].act, pts = [];
  if (e.t < from - 2 || e.t > to + 4) return;
  for (let t = e.t; t >= Math.max(e.move === 'finish' ? 7 : 1, e.t - 6); t -= .35) {
    const p = heroPose({ ...e, t }), l = leafSpot(p, headSpine(p, spine(p)), 1), r = 26 * p.ls * .6;
    pts.push([l.x + Math.sin(l.tip + p.lr) * r, l.y - Math.cos(l.tip + p.lr) * r]);
  }
  if (pts.length < 3) return;
  for (let k = 0; k < 6; k++) for (let i = 1; i < pts.length - 1; i++) pts[i] = [0, 1].map(j => (pts[i - 1][j] + 2 * pts[i][j] + pts[i + 1][j]) / 4);      // 磨圓，軌跡才不會有折角
  const edge = side => pts.map(([x, y], i) => {
    const [x0, y0] = pts[Math.max(0, i - 1)], [x1, y1] = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(x1 - x0, y1 - y0) || 1, r = side * 15 * (1 - i / (pts.length - 1));
    return [x - (y1 - y0) / d * r, y + (x1 - x0) / d * r];
  });
  const tail = pts[pts.length - 1], c = g.createLinearGradient(...pts[0], ...tail);
  c.addColorStop(0, 'rgba(216,250,170,.75)'); c.addColorStop(1, 'rgba(201,245,154,.15)');
  g.save(); g.globalAlpha *= clamp((to + 4 - e.t) / 4, 0, 1); g.fillStyle = c; g.beginPath();
  for (const q of [...edge(1), ...edge(-1).reverse()]) g.lineTo(...q);
  g.closePath(); g.fill(); g.restore();
}

function drawHero(g, e) {
  if (e.who === 'egg') { drawWarrior(g, e); return; }
  if (e.who === 'garlic') { drawGarlic(g, e); return; }
  const p = heroPose(e), min = v => Math.abs(v) < .35 ? (v < 0 ? -.35 : .35) : v;      // 轉身時不要扁成一條線
  const flip = p.turn && !p.flat && Math.cos(p.turn) < 0 ? -1 : 1, body = spine(p), head = headSpine(p, body), leaf = leafSpot(p, head, flip);
  g.save();
  g.scale(e.face, 1);
  g.translate(p.bx, p.by);
  if (e.state === 'atk' && WHIP[e.move]) drawTrail(g, e);
  if (leaf.back) drawLeaf(g, p, leaf, min(p.lf));
  g.save();
  g.translate(0, -44); g.rotate(p.br); g.translate(0, 44);
  const P = slime(p, body, head), path = smoothPath(P), face = faceLayer(p.turn || 0, faceOf(e)), low = 797 + BODY_LOW - HEAD_LOW * 2;
  g.save(); g.clip(path);
  drawPudding(g, P, path); drawShine(g, P);
  // 焦糖貼圖沒蓋到的頭頂先塗上底色
  g.beginPath(); for (const q of alongStrip([[330, 610], ...HEAD_RIM.slice(3)], head, low, HEAD_LOW * 2 / HEAD, 45)) g.lineTo(...q); g.closePath(); g.fillStyle = '#b5552f'; g.fill();
  drawStrip(g, IMG.caramel, head, HEAD_LOW, HEAD_LOW / HEAD, flip);
  drawBent(g, face, body, 1, 5, 21);
  g.restore();
  g.lineWidth = SLIME.ink; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(path);
  g.restore();
  if (!leaf.back) drawLeaf(g, p, leaf, min(p.lf));
  g.restore();
}

/* 殘影：畫好一次存起來，之後只貼圖。畫布輪流用，不會越開越多 */
const GHOST = { size: 420, k: 1.5, pool: [], n: 0 };
function drawGhost(g, f) {
  const { size, k, pool } = GHOST;
  if (!f.img) {
    const i = GHOST.n++ % 12, c = pool[i] ||= document.createElement('canvas'), o = c.getContext('2d');
    c.width = c.height = size * k;
    o.scale(k, k); o.translate(size / 2, size * .7); if (f.e.who === 'garlic') { drawGarlic(o, f.e, 1); gTint(o, c); } else drawHero(o, f.e);
    f.img = c;
  }
  g.drawImage(f.img, -size / 2, -size * .7, size, size);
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
    case 'swirl': p.rot = e.swirl.a * 1.1; break;
    case 'down': case 'dead': p.rot = -1.5; p.qy = .94; break;
    case 'getup': p.rot = -1.5 * Math.max(0, 1 - t / 16); break;
    case 'dizzy': p.rot = Math.sin(e.age * .12) * .14; break;
    default: p.y = -Math.abs(mv) * 5; p.rot = mv * .08; p.qy = mv ? 1 : 1 + Math.sin(e.age * .08) * .02;
  }
  if (e.hop?.h) { const v = Math.cos(Math.PI * e.hop.t / e.hop.dur); p.y = 0; p.rot = v * -.1; p.qy = 1 + Math.abs(v) * .1; p.qx = 1 - Math.abs(v) * .06; }
  if (e.squash > .02) { p.qy *= 1 - .2 * e.squash; p.qx *= 1 + .16 * e.squash; }
  return p;
};
const eyeMode = e => e.state === 'dizzy' ? 'dizzy' : ['hurt', 'air', 'swirl', 'down', 'dead'].includes(e.state) ? 'hurt' : 'mad';

function drawSpoon(g, e) {
  const p = enemyPose(e), step = Math.abs(e.vx) > .3 && e.y <= 0 ? Math.sin(e.age * .28) * 7 : 0;
  g.translate(p.x, p.y);
  if (e.state !== 'air' && e.state !== 'swirl' && e.state !== 'down' && e.state !== 'dead') { limb(g, -8 + step, -4, 7, '#3d5a9c'); limb(g, 9 - step, -4, 7, '#3d5a9c'); }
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
  if (e.state !== 'air' && e.state !== 'swirl' && e.state !== 'down' && e.state !== 'dead') { limb(g, -7 + step, -4, 6.5, '#7b1f1a'); limb(g, 9 - step, -4, 6.5, '#7b1f1a'); }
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
  const S = boss ? 4.26 : 1.05;                     // 改頭目大小時，game.js 的 FOES.boss 也要跟著改
  g.scale(S, S); g.translate(p.x, p.y);
  if (roll) { g.translate(0, -44); g.rotate(e.t * .4); g.translate(0, 44); }
  else if (!['air', 'swirl', 'down', 'dead'].includes(e.state)) { limb(g, -18 + step, -5, 10, '#6b4a22'); limb(g, 18 - step, -5, 10, '#6b4a22'); }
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
function drawFoe(g, e) { if (e.size > 1) g.scale(e.size, e.size); DRAW[e.kind](g, e); }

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
  draw(g, cam, t, up = 0) {                      // up 是鏡頭往上移多少，天空比較遠，只跟著動一點
    const L = this.layers;
    if (up) { g.fillStyle = '#1a1440'; g.fillRect(-20, -up - 20, VW + 40, up + 40); }
    g.drawImage(L.sky.c, 0, -up * .7, VW, 440 + up * .7);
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
