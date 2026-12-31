// Copyright 2026 caraprince
// SPDX-License-Identifier: Apache-2.0
'use strict';
// 戰鬥規則。每秒固定 60 步，數字單位都是「格」（1/60 秒）和遊戲座標。
// 想調手感，先看這裡的 HERO、MOVES、FOES、ZONES。

const GRAV = .62;
const BAR = 50;                                   // 魔力條一段是多少魔力
const HERO = { hp: 90, bars: 2, walk: 4.8, run: 8.8, dodge: 13, dodgeT: 18, dodgeInv: 15, jump: 18, pogo: 16, w: 64, h: 86 };      // bars 魔力條有幾段，一般指令招式用一段，最強的招式用兩段

/* act 有效時間；box 攻擊範圍 [後,前,下,上]；next 幾格後可以接下一招；push 前進速度
   launch [水平,垂直] 把敵人打飛；power 2 以上可以破霸體；bowl 被打飛的敵人會撞倒別人
   recoil 空中射出香菜葉時往反方向彈 [水平, 垂直, 同一次跳躍裡每多射一次剩幾成]
   sweep 分段的攻擊 [開始, 結束, box, 和整招不同的數值]，給轉圈的招式用，會把敵人往外打；trail 沿著香菜畫出軌跡 */
const MOVES = {
  l1: { dur: 24, act: [6, 10], box: [0, 125, 0, 135], dmg: 5, kb: 3, stop: 4, next: 12, push: 2.6, snd: 'swing', trail: 1 },
  l2: { dur: 24, act: [6, 9], box: [0, 175, 0, 95], dmg: 5, kb: 2.4, stop: 4, next: 13, push: 2.4, snd: 'swing', trail: 1 },
  l3: { dur: 34, act: [11, 15], box: [0, 145, 0, 150], dmg: 10, kb: 2.6, stop: 8, next: 20, push: 4, snd: 'swingBig', trail: 1 },
  launch: { dur: 34, act: [7, 12], box: [-5, 96, 0, 145], dmg: 8, launch: [1.6, 13.6], power: 2, stop: 8, next: 12, push: 2, snd: 'swingBig', arc: [24, 60, 74, -1.5, .7], rev: 1 },
  leaf: { dur: 28, act: [11, 12], box: null, dmg: 6, next: 14, snd: 'leaf' },          // 魔法普攻最多連續三發，第三發要等收招才能再出招
  leaf2: { dur: 26, act: [7, 8], box: null, dmg: 6, next: 11, snd: 'leaf' },
  leaf3: { dur: 42, act: [9, 10], box: null, dmg: 6, next: 42, snd: 'leaf' },
  finish: { dur: 46, act: [8, 21], box: [-140, 140, 0, 100], power: 3, bowl: 1, launch: [15, 7], dmg: 14, rehit: 6, stop: 13, next: 38, push: 4, snd: 'swingBig', trail: 1, sweep: [
    [8, 11, [0, 140, 0, 100], { dmg: 5, launch: null, kb: 1, stop: 4, bowl: 0 }], [12, 16, [-140, 0, 0, 100]], [17, 21, [0, 140, 0, 100]]] },
  al1: { dur: 16, act: [3, 8], box: [-10, 100, -45, 105], dmg: 5, air: 1, stop: 4, next: 8, snd: 'swing', arc: [30, 44, 54, -.9, .9] },
  al2: { dur: 16, act: [3, 8], box: [-10, 100, -45, 115], dmg: 5, air: 1, stop: 4, next: 8, snd: 'swing', arc: [30, 52, 56, -.9, .9], rev: 1 },
  al3: { dur: 22, act: [5, 12], box: [-80, 105, -45, 110], dmg: 8, launch: [8, 6], power: 2, air: 1, stop: 8, next: 20, snd: 'swingBig', arc: [8, 44, 84, -.7, .8] },
  aleaf: { dur: 26, act: [6, 7], box: null, dmg: 6, air: 1, next: 16, snd: 'leaf', recoil: [6.5, 11, .62] },
  slide: { dur: 32, act: [4, 22], box: [0, 112, 0, 80], dmg: 8, launch: [6, 8.5], power: 1, stop: 8, kick: 1, next: 22, dash: 9, snd: 'swingBig' },
  pogo: { dur: 999, act: [3, 999], box: [-34, 40, -56, 24], dmg: 5, kb: .6, air: 1, stop: 4, next: 999, snd: 'swing' },
  twister: { dur: 66, act: [14, 50], box: null, dmg: 4, kb: 2.4, power: 1, rehit: 8, stop: 2, next: 58, cost: 50, snd: 'leaf', end: { dmg: 8, launch: [9, 9], power: 2, stop: 8 } },
  copter: { dur: 46, act: [3, 44], box: [-84, 84, -20, 125], dmg: 4, launch: [.6, 6], power: 1, air: 1, rehit: 7, stop: 2, next: 46, cost: 20, snd: 'leaf' },
  tornado: { dur: 116, act: [999, 999], box: null, dmg: 0, next: 116, cost: 50, snd: 'ult' },
  storm: { dur: 172, act: [999, 999], box: null, dmg: 0, next: 172, cost: 100, snd: 'ult' }
};

// 方向指令：依序推完方向再按魔法普攻。F 前、B 後、D 下、U 上，最後推的左右方向就是「前」。長的排前面
const COMMANDS = [['storm', 'BFDU'], ['twister', 'BDF'], ['tornado', 'DU']];
const COMMAND = { gap: 30, last: 22, extra: 2 };          // 每個方向之間、最後一個方向到魔法普攻最多幾格；中間可以多滑到幾個方向
const DOUBLE = { hold: 14, gap: 13, last: 20 };              // 前前：第一下最多按住幾格、放開到再按最多幾格、第二下按下到重攻擊最多幾格
// 香菜龍捲風：r 地面範圍的半徑（deep 是透視壓扁的比例），lanes 前後打到幾條線遠，rise 捲上天花幾格
const TORNADO = { r: 480, deep: .95, life: 84, rise: 70, tick: 14, dmg: 4, fall: 26, lanes: 1 };
const tornadoR = y => 40 + 400 * Math.exp(-Math.max(0, y) / 170);      // 龍捲風在高度 y 的半徑：貼地最寬，往上照指數曲線收窄

// 香菜風暴：全畫面的香菜暴風雪。life 吹多久，tick 每幾格傷害一次，end 最後一陣強風把敵人吹飛
const STORM = { life: 132, tick: 14, dmg: 5, end: { dmg: 32, launch: [11, 10], power: 3, stop: 6 } };

const FOES = {
  spoon: { name: '湯匙兵', hp: 42, w: 46, h: 104, spd: 2.1, range: 78, wind: 26, act: [3, 8], rec: 30, dmg: 9, box: [0, 88, 0, 110], cool: [50, 120] },
  chili: { name: '辣椒弟', hp: 34, w: 46, h: 88, spd: 2.3, range: 480, wind: 36, act: [4, 5], rec: 34, dmg: 10, cool: [80, 150] },
  durian: { name: '榴槤大叔', hp: 170, w: 88, h: 98, spd: 1.4, range: 112, wind: 40, act: [4, 9], rec: 44, dmg: 18, box: [-20, 122, 0, 120], armor: 1, cool: [60, 110] },
  boss: { name: '榴槤大王', hp: 540, w: 336, h: 396, rollH: 132, pad: 190, spd: 1.7, range: 290, wind: 42, act: [4, 10], rec: 56, dmg: 17, box: [-85, 330, 0, 430], armor: 1, cool: [65, 120] }
};

// 頭目：rollH 滾過來時的判定高度，比身體矮，才跳得過去；pad 離畫面邊緣多遠就停，不會半個身體跑出畫面

// 關卡：走到 x 就鎖住畫面，打完一波再出下一波。每一波：first 開場就出現的敵人 [種類, 戰線, 從哪邊進場]，
// n 之後陸續補上的小兵總數，max 場上最多同時幾個，mix 補哪些小兵。頭目那一波的小兵會一直補到 n，頭目倒了就結束。
// big：另外多補幾個大隻的小兵 [最少, 最多]，在補兵的過程中隨機出現
const ZONES = [
  { x: 240, waves: [
    { first: [['spoon', 1, 1], ['spoon', 0, 1], ['spoon', 2, 1]], n: 7, max: 8, mix: ['spoon'] },
    { first: [['spoon', 2, 1], ['spoon', 1, -1], ['spoon', 0, 1], ['spoon', 1, 1]], n: 14, max: 11, big: [2, 3], mix: ['spoon'] },
    { first: [['chili', 1, 1], ['spoon', 0, -1], ['spoon', 2, -1], ['spoon', 1, 1]], n: 16, max: 12, big: [2, 4], mix: ['spoon', 'spoon', 'spoon', 'spoon', 'chili'] }] },
  { x: 1100, waves: [
    { first: [['chili', 1, 1], ['spoon', 0, 1], ['spoon', 2, 1], ['spoon', 1, 1]], n: 14, max: 12, mix: ['spoon', 'spoon', 'spoon', 'spoon', 'chili'] },
    { first: [['chili', 0, -1], ['chili', 2, 1], ['spoon', 1, 1], ['spoon', 1, -1]], n: 20, max: 14, big: [2, 3], mix: ['spoon', 'spoon', 'spoon', 'spoon', 'chili'] },
    { first: [['spoon', 0, 1], ['spoon', 2, -1], ['chili', 1, 1], ['chili', 1, -1]], n: 22, max: 14, big: [3, 4], mix: ['spoon', 'spoon', 'spoon', 'chili'] }] },
  { x: 2000, waves: [
    { first: [['durian', 1, 1], ['spoon', 0, 1], ['spoon', 2, 1]], n: 16, max: 14, mix: ['spoon', 'spoon', 'spoon', 'chili'] },
    { first: [['durian', 0, -1], ['durian', 2, 1], ['spoon', 1, 1], ['spoon', 1, -1]], n: 28, max: 16, big: [2, 3], mix: ['spoon', 'spoon', 'spoon', 'spoon', 'chili'] },
    { first: [['durian', 2, -1], ['durian', 0, 1], ['chili', 1, 1], ['spoon', 1, -1]], n: 28, max: 16, big: [3, 4], mix: ['spoon', 'spoon', 'spoon', 'chili'] }] },
  { x: 2900, boss: 1, waves: [{ first: [['boss', 1, 1]], n: 24, max: 7, mix: ['spoon', 'spoon', 'spoon', 'chili'] }] }
];
// 難度只影響關卡，練習模式固定用普通。hit 敵人的傷害、hp 敵人的體力、num 敵人數量、foes 同時出手的敵人多幾個、wait 出手的間隔、wind 出手前的準備
const LEVELS = [
  { name: '簡單', hit: .6, hp: .85, num: .75, foes: -1, wait: 1.4, wind: 1.2 },
  { name: '普通', hit: 1, hp: 1, num: 1, foes: 0, wait: 1, wind: 1 },
  { name: '困難', hit: 1.4, hp: 1.25, num: 1.25, foes: 2, wait: .65, wind: .85 }
];
const MOB_HP = .6;                                // 關卡裡的小兵數量多，體力打折，才掃得倒
const BIG = { size: 2, hp: 3, dmg: 1.3 };         // 大隻的小兵：體型、體力、傷害是一般的幾倍
const STAGE_END = 2900 + VW;

// 練習模式：畫面不捲動，敵人倒了就補。設定在暫停選單
const PRACTICE_KINDS = [['全部', ['spoon', 'spoon', 'spoon', 'chili', 'chili', 'durian']], ['湯匙兵', ['spoon']], ['辣椒弟', ['chili']], ['榴槤大叔', ['durian']], ['榴槤大王', ['boss']]];
const PRACTICE_COUNTS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20];
const Practice = { who: 'herb', kind: 0, count: 3, hit: true, ...store.get('practice', {}), save() { store.set('practice', { who: this.who, kind: this.kind, count: this.count, hit: this.hit }); } };
const Stage = { who: 'herb', level: 1, ...store.get('stage', {}), save() { store.set('stage', { who: this.who, level: this.level }); } };      // 第一關上次選的角色和難度

let uid = 1;
const G = { mode: 'title', hero: null, foes: [], shots: [], fx: [], items: [], time: 0 };

/* ───── 開局 ───── */
function newHero(who = 'herb') {                  // who：herb 香菜布丁、egg 皮蛋布丁、garlic 蒜頭布丁；s 是這個角色的能力
  const s = { egg: WARRIOR, garlic: SWIFT }[who] || HERO;
  return { id: uid++, who, s, hero: true, kind: 'hero', x: 180, y: 0, vx: 0, vy: 0, lane: 1, z: 1, face: 1, hp: s.hp, hpMax: s.hp, mp: 40, mpMax: s.bars * BAR, w: HERO.w, h: HERO.h, state: 'free', t: 0, age: 0, inv: 0, squash: 0, jumps: 0, buf: null, running: false, runT: 0, dodgeCool: 0, combo: 0, hurtN: 0, dirs: [] };
}
function startGame(zone = 0, keep = null, who) {
  G.hero = newHero(who); G.lv = LEVELS[Stage.level] || LEVELS[1];
  G.foes = []; G.shots = []; G.fx = []; G.items = [];
  G.zone = zone; G.wave = -1; G.locked = false; G.waveWait = 0; G.left = G.cap = G.addWait = G.bigs = 0;
  G.cam = zone ? ZONES[zone].x - 150 : 0; G.camMin = G.cam; G.camY = 0;
  if (zone) { G.hero.x = G.cam + 200; G.hero.mp = 60; }
  G.shake = 0; G.stop = 0; G.slow = 0; G.flash = 0; G.dark = 0;
  G.combo = 0; G.comboT = 0; G.goT = 0; G.boss = null; G.endT = 0; G.tornado = G.storm = G.giant = null; G.foeSlow = 0;
  G.stat = keep || { time: 0, taken: 0, best: 0, retry: 0, ko: 0 };
  G.hint = zone ? HINTS.length : 0; G.hintT = 0;
  G.mode = 'play'; G.practice = false;
  Sound.music(zone === 3 ? 'boss' : 'stage');
}

function startPractice() {
  startGame(0, null, Practice.who);
  G.practice = G.locked = true; G.lv = LEVELS[1]; G.hero.x = VW / 2; G.hint = HINTS.length; G.waveWait = 20;
}
function stepPractice() {
  const live = G.foes.filter(f => f.hp > 0), kinds = PRACTICE_KINDS[Practice.kind][1], max = kinds[0] === 'boss' ? 1 : Practice.count;
  if (live.length >= max) { G.waveWait = Math.max(G.waveWait, max > 6 ? 10 : 25); return; }
  if (--G.waveWait > 0) return;
  G.waveWait = max > 6 ? Math.round(150 / max) : 25;            // 數量多的時候補得快一點，才追得上
  const crowd = l => live.filter(f => f.lane === l).length, lane = [0, 1, 2].sort((a, b) => crowd(a) - crowd(b) || Math.random() - .5)[0];
  spawn(pick(kinds), lane, Math.random() < .5 ? -1 : 1);
}

const HINTS = [
  { need: 'move', text: () => Input.last === 'touch' ? '左半邊畫面拖曳移動' : Input.last === 'pad' ? '左搖桿或十字鍵移動' : '← → 或 A D 移動' },
  { need: 'dash', text: () => `按一下 ${Input.label('dash')} 閃躲，按住再加方向可以跑動` },
  { need: 'lane', text: () => `${Input.label('laneUp')} 跳到後面的戰線，${Input.label('laneDown')} 跳到前面的戰線` },
  { need: 'finish', text: () => G.hero.who === 'egg' ? `連按 ${Input.label('light')} 三下再按 ${Input.label('heavy')}，把敵人打飛出去撞倒別人` : G.hero.who === 'garlic' ? `連按 ${Input.label('light')} 五下，最後一下把敵人打飛` : `連按 ${Input.label('light')} 四下，把敵人打飛出去撞倒別人` },
  { need: 'launch', text: () => `${Input.label('light')} 接 ${Input.label('heavy')} 可以把敵人挑上天，${G.hero.who === 'garlic' ? `自己會跟著跳起來，再按 ${Input.label('light')} 連打` : `再按 ${Input.label('jump')} 追上去打`}` },
  { need: 'guard', text: () => `按住 ${Input.label('guard')} 防禦，敵人打到的瞬間才按會彈開攻擊` },
  { need: 'magic', text: () => G.hero.who === 'herb' ? `依序推 後、下、前，再按 ${Input.label('heavy')}，噴出香菜龍捲砲` : `依序推 下、上，再按 ${Input.label('heavy')}，使出${G.hero.who === 'egg' ? '皮蛋衝擊波' : '蒜影連閃'}` }
];
function did(what) { const h = HINTS[G.hint]; if (h && h.need === what && G.hintT > 40) { G.hint++; G.hintT = 0; } }

/* ───── 特效 ───── */
const fx = (type, o) => { if (G.fx.length < 260) G.fx.push({ type, t: 0, life: 20, x: 0, y: 0, z: 1, vx: 0, vy: 0, ...o }); };
function burst(x, y, z, n, color, spd = 6, o = {}) { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(.3, 1) * spd; fx('dot', { x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 2, r: rand(2, 5), color: Array.isArray(color) ? pick(color) : color, life: rand(16, 32), g: .35, ...o }); } }
function shake(n) { G.shake = Math.max(G.shake, n); }
function hitFx(x, y, z, big, color = '#fff3b0') {
  fx('star', { x, y, z, r: big ? 56 : 34, life: big ? 14 : 10, color, rot: rand(0, 3) });
  burst(x, y, z, big ? 14 : 6, [color, '#fff', '#ffb347'], big ? 9 : 6);
}

/* ───── 每一步 ───── */
function stepGame() {
  const h = G.hero;
  G.time++;
  readHero(h);                                   // 停格時也收按鍵，連段比較好接
  if (G.stop > 0) { G.stop--; stepFx(true); return; }
  if (G.slow > 0 && G.slow-- % 3) { stepFx(true); return; }
  if (G.mode === 'play') G.stat.time++;
  stepHero(h);
  if (G.tornado) stepTornado(G.tornado);
  if (G.storm) stepStorm(G.storm);
  const still = G.foeSlow > 0 && G.foeSlow-- % 3;      // 蒜頭布丁完美閃躲後，敵人和火球慢下來
  if (!still) G.foes.forEach(stepFoe);
  if (G.giant && ++G.giant.t > GIANT.fade) G.giant = null;
  G.shots.forEach(s => { if (!still || !s.foe) stepShot(s); }); G.shots = G.shots.filter(s => s.life > 0);
  G.items.forEach(stepItem); G.items = G.items.filter(s => s.life > 0);
  G.foes = G.foes.filter(f => !f.gone);
  stepFx(false);
  if (G.comboT > 0 && --G.comboT === 0) G.combo = 0;
  stepStage();
  if (G.hint < HINTS.length) G.hintT++;
}
function stepFx(frozen) {
  for (const f of G.fx) {
    if (frozen && f.type !== 'dot') continue;
    f.t++; f.x += f.vx; f.y += f.vy;
    if (f.g) { f.vy -= f.g; if (f.y < 0) { f.y = 0; f.vy *= -.3; f.vx *= .6; } }
  }
  G.fx = G.fx.filter(f => f.t < f.life);
  G.shake *= .86; if (G.flash > 0) G.flash--;
}

function stepStage() {
  // 跳得比畫面還高時，鏡頭跟著往上
  G.camY = lerp(G.camY, Math.max(0, (G.hero.y + (G.hero.state === 'atk' && G.hero.move === 'zig' && G.hero.y > 0 ? 330 : 175)) * laneScale(G.hero.z) - groundY(G.hero.z)), .22);
  if (G.camY < .3) G.camY = 0;
  if (G.practice) { stepPractice(); return; }
  const h = G.hero, z = ZONES[G.zone];
  const want = clamp(h.x - VW * .42 + h.face * 40, G.camMin, z ? z.x : STAGE_END - VW);
  if (!G.locked) {
    G.cam += clamp((want - G.cam) * .09, -9, 9);
    G.camMin = Math.max(G.camMin, G.cam - 200);
    if (z && G.cam > z.x - 3) { G.cam = G.camMin = z.x; G.locked = true; G.wave = -1; G.waveWait = 10; G.goT = 0; if (z.boss) Sound.music('boss'); }
  } else if (G.mode === 'play') {
    const w = z.waves[G.wave];
    if (w && G.left > 0 && !(G.boss && G.boss.hp <= 0)) reinforce(w);
    else if (!G.foes.some(f => f.state !== 'dead')) {
      if (G.waveWait > 0) G.waveWait--;
      else if (++G.wave < z.waves.length) { const w = z.waves[G.wave]; w.first.forEach((o, i) => spawn(o[0], o[1], o[2], i * 22)); G.bigs = w.big ? Math.floor(rand(w.big[0], w.big[1] + 1)) : 0; G.left = Math.round(w.n * G.lv.num) + G.bigs; G.cap = Math.round(w.max * G.lv.num); G.addWait = 50; G.waveWait = 45; }
      else {
        G.locked = false; G.zone++;
        if (G.zone >= ZONES.length) { G.mode = 'win'; G.endT = 0; h.state = h.y > 0 ? 'free' : 'win'; h.t = 0; Sound.music(null); Sound.play('win'); }
        else { G.goT = 1; Sound.play('go'); h.hp = Math.min(h.hpMax, h.hp + 45); h.mp = Math.min(h.mpMax, h.mp + 20); }
      }
    }
  }
  if (G.goT) G.goT++;
  if (G.mode === 'win' || G.mode === 'lose') G.endT++;
}
// 小兵倒了就從兩邊補進來，挑人最少的戰線
function reinforce(w) {
  const live = G.foes.filter(f => f.hp > 0);
  if (--G.addWait > 0 || live.length >= G.cap) return;
  const big = Math.random() < G.bigs / G.left; if (big) G.bigs--;      // 平均分散在整波裡，補完時剛好全部出現過
  G.addWait = 10; G.left--;
  const crowd = l => live.filter(f => f.lane === l).length, lane = [0, 1, 2].sort((a, b) => crowd(a) - crowd(b) || Math.random() - .5)[0];
  spawn(pick(w.mix), lane, Math.random() < .6 ? 1 : -1, 0, big);
}
const bounds = () => [G.cam + 40, G.cam + VW - 40];

function bigger(d) { const k = BIG.size; return { ...d, w: d.w * k, h: d.h * k, hp: d.hp * BIG.hp, dmg: Math.round(d.dmg * BIG.dmg), range: d.box ? d.range * k : d.range, box: d.box?.map(v => v * k), pad: 20 }; }
function spawn(kind, lane, side, delay = 0, big = false) {
  const d = big ? bigger(FOES[kind]) : FOES[kind], hp = Math.round(d.hp * G.lv.hp * (!G.practice && (kind === 'spoon' || kind === 'chili') ? MOB_HP : 1));
  const f = { id: uid++, kind, d, x: side > 0 ? G.cam + VW + 70 + (d.pad || 0) + delay : G.cam - 70 - (d.pad || 0) - delay, y: 0, vx: 0, vy: 0, lane, z: lane, face: -side, hp, hpMax: hp, chain: 0, chainT: 0, w: d.w, h: d.h, size: big ? BIG.size : 1, state: 'enter', t: -delay, age: Math.floor(rand(0, 100)), cool: rand(20, 70), laneCool: 60, juggle: 0, slot: rand(-1, 1), flash: 0, armorHp: 0, color: pick(['#e2483d', '#3f7fd9', '#e6a12c']) };
  if (kind === 'boss') { G.boss = f; f.summon = false; }
  G.foes.push(f);
}

/* ───── 換線：沿著弧線跳到另一條戰線 ───── */
function stepLane(e, dur, height) {
  if (!e.hop) {
    if (e.lane === e.z) return;
    e.hop = { from: e.z, to: e.lane, t: 0, dur, h: e.y > 0 ? 0 : height };
    if (e.hop.h) fx('puff', { x: e.x, y: 4, z: e.z, r: 12, life: 14 });
  }
  const o = e.hop;
  if (o.to !== e.lane) { o.from = e.z; o.to = e.lane; o.t = 0; }
  const u = ++o.t / o.dur;
  e.z = lerp(o.from, o.to, u * u * (3 - 2 * u));
  e.hopY = Math.sin(Math.PI * u) * o.h;
  if (o.t >= o.dur) {
    e.z = e.lane; e.hop = null; e.hopY = 0;
    if (o.h) { e.squash = .9; fx('puff', { x: e.x, y: 4, z: e.z, r: 15, life: 15 }); if (e.hero) Sound.play('land'); if (e.kind === 'boss') shake(5); }
  }
}

/* ───── 主角 ───── */
function setState(e, s) { e.state = s; e.t = 0; }
function readHero(h) {
  const P = Input.pressed;
  if (G.mode !== 'play') return;
  const log = h.dirs, now = G.time;
  for (const d of Object.keys(P)) if (['left', 'right', 'up', 'down'].includes(d)) log.push({ d, p: now, t: now });      // p 是按下、t 是放開的時間
  if (log.length > 8) log.splice(0, log.length - 8);
  if (log.length && Input.held[log.at(-1).d]) log.at(-1).t = now;      // 按住不放的方向，從放開才開始算時間
  for (const a of ['light', 'heavy', 'jump', 'magic']) if (P[a]) h.buf = { a, t: 11 };
  const c = P.heavy && h.y <= 0 && readCommand(log, now, h.mp);
  if (c) { h.buf = { a: c.move, t: 16, face: c.face }; h.dirs = []; }
  if (h.buf && !h.hop && --h.buf.t <= 0) h.buf = null;
  if (P.dash) h.dodgeReq = 10;
  else if (h.dodgeReq > 0) h.dodgeReq--;
  if (P.laneUp) h.laneReq = { d: -1, t: 10 };
  if (P.laneDown) h.laneReq = { d: 1, t: 10 };
  if (h.laneReq && --h.laneReq.t <= 0) h.laneReq = null;
}

// 從最後一個方向往回比對。指令有重疊時選能量夠用的那一招，都不夠就選最長的
function readCommand(log, now, mp) {
  let first = null; const side = d => d === 'right' ? 1 : d === 'left' ? -1 : 0;
  for (const [move, seq] of { egg: W_COMMANDS, garlic: G_COMMANDS }[G.hero.who] || COMMANDS) {
    if (seq === 'FF') {      // 前前：第一下要點放，馬上再點一下、馬上按重攻擊，平常走路出招才不會誤觸。能量不夠就當一般重攻擊
      const [a, b] = log.slice(-2), { hold, gap, last } = DOUBLE;
      if (b && a.d === b.d && side(b.d) && a.t - a.p <= hold && b.p - a.t <= gap && now - b.p <= last && mp >= MOVES[move].cost) return { move, face: side(b.d) };
      continue;
    }
    let i = log.length - 1, t = now, gap = COMMAND.last, extra = 0, face = 0, k = seq.length - 1;
    for (; i >= 0 && k >= 0; i--) {
      const { d, t: at } = log[i], s = side(d), c = seq[k];
      if (t - at > gap) break;
      const ok = c === 'U' ? d === 'up' : c === 'D' ? d === 'down' : s && (!face || s === (c === 'F' ? face : -face));
      if (!ok) { if (k === seq.length - 1 || ++extra > COMMAND.extra) break; t = at; continue; }
      if (s) face = c === 'F' ? s : -s;
      t = at; gap = COMMAND.gap; k--;
    }
    if (k < 0) { if (mp >= MOVES[move].cost) return { move, face }; first ||= { move, face }; }
  }
  return first;
}

function startMove(h, name, dir) {
  const m = MOVES[name];
  if (h.buf?.face) dir = h.buf.face;
  if (m.cost) { if (h.mp < m.cost) { h.noMp = 30; h.buf = null; Sound.play('warn'); fx('word', { s: '能量不夠', x: h.x, y: h.y + 135, z: h.z, vy: .6, life: 34, color: '#c9f59a', size: 28 }); return false; } h.mp -= m.cost; }
  setState(h, 'atk'); h.move = name; h.hits = new Map(); h.buf = null; h.landed = false; h.sting = 0; h.pogoOn = null;
  if (dir) h.face = dir;
  if (m.dash) h.vx = h.face * m.dash; else if (h.y <= 0) h.vx = 0;
  if (h.who === 'egg') wStart(h, name);
  if (h.who === 'garlic') gStart(h, name);
  if (name === 'tornado') { h.inv = 120; h.vy = 0; h.y = 0; G.dark = 104; Input.rumble(500, .6); }
  if (name === 'storm') { h.inv = 176; h.vy = 0; h.y = 0; h.running = false; G.dark = 160; Input.rumble(600, .6); }
  if (['finish', 'homer', 's5'].includes(name)) did('finish');
  if (m.cost >= 50) did('magic');
  if (name === 'twister') h.running = false;
  if (name === 'copter') h.vy = 3;
  if (!m.arc && !m.trail) Sound.play(m.snd);
  return true;
}

function nextMove(h, a) {                         // 目前狀態按下 a 會出什麼招
  if (h.who === 'egg') return wNext(h, a);
  if (h.who === 'garlic') return gNext(h, a);
  const air = h.y > 0, m = h.state === 'atk' ? h.move : null;
  if (a === 'tornado' || a === 'twister' || a === 'storm') return air ? null : a;
  if (a === 'magic') return air ? 'copter' : null;
  if (air) {
    if (a === 'heavy') return 'aleaf';
    return { al1: 'al2', al2: 'al3' }[m] || (m && m !== 'aleaf' ? null : h.airUsed ? null : 'al1');
  }
  if (h.running && !m) return 'slide';
  if (a === 'light') return { l1: 'l2', l2: 'l3', l3: 'finish' }[m] || 'l1';
  return { l1: 'launch', l2: 'launch', l3: 'finish', leaf: 'leaf2', leaf2: 'leaf3' }[m] || 'leaf';
}

function dodge(h, dir) {                          // 沒推方向就往後閃，臉還是朝著敵人
  const d = dir || -h.face;
  if (dir) h.face = dir;
  setState(h, 'dodge'); h.vx = d * h.s.dodge; h.inv = Math.max(h.inv, HERO.dodgeInv); h.dodgeReq = 0; h.dodgeCool = HERO.dodgeT + 10; h.buf = null; h.flow = h.running ? 1 : 0; h.running = false;
  Sound.play('slide'); fx('puff', { x: h.x - d * 20, y: 6, z: h.z, r: 16, life: 16 }); did('dash');
}

function jump(h, dir) {
  if (h.y <= 0) { h.vy = HERO.jump; h.y = 1; h.jumps = 1; Sound.play('jump'); fx('ring', { x: h.x, y: 2, z: h.z, r: 34, life: 14, flat: 1, color: '#ffe9c9' }); }
  else { h.vy = HERO.jump; h.jumps = 2; h.airUsed = false; Sound.play('jump2'); h.who !== 'herb' ? burst(h.x, h.y + 10, h.z, 6, h.who === 'egg' ? ['#ffd98a', '#c9752f'] : gGreen, 4) : burst(h.x, h.y + 96, h.z, 6, ['#6fcf4a', '#3f9a2c'], 4, { leaf: 1 }); }
  h.airUsed = false; h.buf = null; h.vx = dir * (h.running ? h.s.run : h.s.walk);
  setState(h, 'free');
}

// 像史萊姆一樣軟彈：squash 是壓扁多少（負的是拉長），sway 是頂端往後拖多少，兩個都像彈簧，會來回晃幾下才停。只影響畫面
function stepJelly(h) {
  const push = clamp((h.vx - (h.wasVx || 0)) * h.face, -7, 7); h.wasVx = h.vx;
  h.squashV = ((h.squashV || 0) - h.squash * .15) * .86; h.squash += h.squashV;
  h.swayV = ((h.swayV || 0) - (h.sway || 0) * .11 - push * .02) * .87; h.sway = clamp((h.sway || 0) + h.swayV, -.6, .6);
}

function stepHero(h) {
  h.t++; h.age++;
  if (h.inv > 0) h.inv--;
  if (h.noMp > 0) h.noMp--;
  if (h.dodgeCool > 0) h.dodgeCool--;
  if (h.counterT > 0) h.counterT--;
  if (h.hurtCool > 0 && --h.hurtCool === 0) h.hurtN = 0;
  stepJelly(h);
  const I = G.mode === 'play' ? Input.held : {}, dir = (I.right ? 1 : 0) - (I.left ? 1 : 0), ground = h.y <= 0;
  h.mp = Math.min(h.mpMax, h.mp + (G.practice ? .35 : .035));
  const canAct = h.state === 'free' || h.state === 'guard';

  if (canAct && h.laneReq && ground && !(h.hop && h.hop.t < h.hop.dur - 3)) {
    const n = h.lane + h.laneReq.d;
    if (n >= 0 && n <= 2) { h.lane = n; h.inv = Math.max(h.inv, 19); Sound.play('lane'); fx('ring', { x: h.x, y: 2, z: h.z, r: 30, life: 12, flat: 1, color: '#ffe9c9' }); did('lane'); }
    h.laneReq = null;
  }

  // 站著、防禦中，或攻擊打完正在收招時都可以閃躲
  const m = h.state === 'atk' ? MOVES[h.move] : null;
  if (h.dodgeReq > 0 && ground && !h.dodgeCool && !(h.hop && h.hop.t < h.hop.dur - 3) && (canAct || (m && (m.quick || h.t > Math.min(m.act[1], m.next) || h.move === 'hammer' && h.t <= HAMMER.full)))) dodge(h, dir);
  if (h.who === 'garlic') { if (h.dodgeReq > 0 && !ground) gAirDash(h, dir); if (h.state === 'atk' && gHaste(h)) { stepAttack(h, dir); h.t++; } }

  if (h.state === 'free') {
    if (G.mode === 'win' && ground) { setState(h, 'win'); h.vx = 0; return; }
    if (h.dashReq && ground) { if (!h.running) Sound.play('slide'); h.running = true; h.face = h.dashReq; h.squash = .6; fx('puff', { x: h.x - h.face * 20, y: 6, z: h.z, r: 16, life: 16 }); }
    h.dashReq = 0;
    if (I.dash && dir && ground) {
      if (!h.running) { if (h.t > 1) Sound.play('slide'); h.running = true; h.squash = Math.max(h.squash, .4); fx('puff', { x: h.x - dir * 20, y: 6, z: h.z, r: 14, life: 16 }); }
      h.runT = 14;                                // 放開按鍵後的一小段時間還算跑動，才接得到跑動攻擊
    } else if (h.runT > 0) h.runT--;
    if (h.running && ground && (dir ? !h.runT : Math.abs(h.vx) < 2)) h.running = false;      // 放開方向後會再滑一小段
    if (dir) { h.face = dir; if (G.hintT > 70) did('move'); }
    const sp = dir * (h.running ? h.s.run : h.s.walk);
    h.vx = lerp(h.vx, sp, !ground ? .12 : h.running ? (dir ? .2 : .07) : .35);
    if (ground && Math.abs(h.vx) < .2) h.vx = 0;
    if (h.running && ground) {
      if (h.age % 3 === 0) fx('smear', { x: h.x - h.face * 24, y: 0, z: h.z, r: 30, life: 26, flat: 1 });
      if (h.age % 6 === 0) fx('dot', { x: h.x - h.face * 40, y: 4, z: h.z, r: rand(2, 4), color: pick(['#ffe0a0', '#c9752f']), life: 18, vx: -h.face * rand(.5, 2), vy: rand(1.5, 3), g: .25 });
    }
    const b = h.hop && h.hop.t < h.hop.dur - 4 ? null : h.buf?.a;           // 換線跳到一半先不出招，落地前按的會接著出
    if (b === 'jump') { if (ground || h.jumps < 2) jump(h, dir); }
    else if (!ground && poking(I) && (!b || b === 'light')) startMove(h, 'pogo', dir);
    else if (b) { const n = nextMove(h, b); if (n) startMove(h, n, dir); }
    else if (I.guard) { setState(h, 'guard'); h.running = false; }
  } else if (h.state === 'guard') {
    h.vx = ground ? h.vx * .7 : lerp(h.vx, dir * h.s.walk * .6, .08);      // 空中防禦時還會順著原本的方向飄
    if (dir && h.t > 6) h.face = dir;
    const b = h.buf?.a;
    if (b === 'jump') { if (ground || h.jumps < 2) jump(h, dir); }
    else if (!ground && b === 'light' && poking(I)) startMove(h, 'pogo', dir);
    else if (b) { const n = nextMove(h, b); if (n) startMove(h, n, dir); }
    else if (!I.guard && h.t > 8) setState(h, 'free');
  } else if (h.state === 'dodge') {
    // 按著方向和閃躲鍵時直接滑進跑動：速度從閃躲降到跑速就停住，flow 讓姿勢也慢慢換過去
    const run = I.dash && dir === h.face && h.vx * dir > 0, keep = h.vx * dir > 0 ? dir * (run ? h.s.run : h.s.walk) : 0;
    h.flow = lerp(h.flow, run && h.t > 6 ? 1 : 0, .25);
    h.vx = run && h.t > 4 ? lerp(h.vx, keep, .2) : h.vx * (h.t > 9 ? .86 : .97);
    if (Math.abs(h.vx) < Math.abs(keep)) h.vx = keep;
    if (h.t % 4 === 1 && h.t < 14) fx('ghost', { x: h.x, y: 0, z: h.z, life: 12, flat: 1, e: { ...h } });
    if (h.age % 3 === 0) fx('smear', { x: h.x - Math.sign(h.vx) * 24, y: 0, z: h.z, r: 30, life: 26, flat: 1 });
    if (h.t >= HERO.dodgeT || (h.buf && h.t > 11)) { setState(h, 'free'); if (run) { h.running = true; h.runT = 14; } }
  } else if (h.state === 'atk') stepAttack(h, dir);
  else if (h.state === 'hurt') { h.vx *= .85; if (h.t > 20) setState(h, 'free'); }
  else if (h.state === 'air') { h.inv = Math.max(h.inv, 2); }
  else if (h.state === 'down') { h.vx *= .8; h.inv = Math.max(h.inv, 2); if (h.hp <= 0 && G.practice) h.hp = h.hpMax; if (h.hp <= 0) { setState(h, 'dead'); G.mode = 'lose'; G.endT = 0; Sound.music(null); Sound.play('lose'); } else if (h.t > 26) setState(h, 'getup'); }
  else if (h.state === 'getup') { if (h.t > 18) { setState(h, 'free'); h.inv = 70; } }
  else if (h.state === 'dead') h.vx *= .8;

  h.x += h.vx;
  if (h.y > 0 || h.vy > 0) {
    const float = h.state === 'atk' && MOVES[h.move].air;
    h.vy -= h.move === 'copter' && h.state === 'atk' ? .12 : float && h.vy < 0 && h.move !== 'pogo' ? GRAV * .45 : GRAV;
    h.y += h.vy;
    if (h.y <= 0) {
      const fell = h.vy; h.y = 0; h.vy = 0; h.jumps = 0; h.airUsed = h.airDashed = false; h.airShots = 0; h.squash = 1;
      if (h.state === 'air') {
        if (h.t > 6 && fell < -7 && !h.bounced) { h.vy = 5; h.y = 1; h.bounced = true; } else { setState(h, 'down'); h.bounced = false; }
        Sound.play('hitBig'); shake(5);
      } else {
        Sound.play('land'); fx('puff', { x: h.x, y: 4, z: h.z, r: 14, life: 14 });
        if (h.state === 'atk') { setState(h, 'free'); h.vx *= .3; }
      }
    }
  }
  const [L, R] = bounds();
  h.x = clamp(h.x, L, R);
  stepLane(h, 18, 104);
}

// 蜻蜓點水：空中按住下和輕攻擊，用底部的尖端往下戳，戳到敵人就彈起來，按住就一直戳下去
const poking = I => G.hero.who === 'herb' && I.light && (I.down || I.dip);
function stepPogo(h, dir) {
  if (dir) h.face = dir;
  const on = h.pogoOn;                           // 沒按左右時，會往剛剛戳到的敵人飄過去一點，比較容易連著戳
  h.vx = lerp(h.vx, dir ? dir * HERO.walk : on && on.hp > 0 && !on.gone ? clamp((on.x - h.x) * .08, -3.4, 3.4) : 0, .14);
  h.sting = lerp(h.sting, h.vy < 3 ? 1 : 0, .3);
  let hit = null;
  if (h.vy < 3 && h.t >= 3) for (const f of G.foes) if (Math.abs(f.z - h.z) < .55 && h.y > f.y + Math.min(f.h * .35, 60) && overlap(h, MOVES.pogo.box, f) && strike(f, MOVES.pogo, Math.sign(f.x - h.x) || h.face, h.x)) hit = f;
  if (hit) {
    h.vy = HERO.pogo; h.t = 0; h.pogoOn = hit; h.jumps = 1; h.airUsed = false; h.airShots = 0; h.squash = .8;
    Sound.play('boing'); fx('stab', { x: h.x, y: h.y - 58, z: h.z, life: 13 }); fx('ring', { x: h.x, y: h.y - 10, z: h.z, r: 40, life: 14, flat: 1, color: '#d8f5a0' });
  }
  const b = h.buf?.a;
  if (b === 'light') h.buf = null;
  else if (b === 'jump') { if (h.jumps < 2) jump(h, dir); }
  else if (b) { const n = nextMove(h, b); if (n) startMove(h, n, dir); }
  if (h.move === 'pogo' && h.state === 'atk' && h.t > 6 && !(G.mode === 'play' && poking(Input.held))) setState(h, 'free');
}

function stepAttack(h, dir) {
  if (h.move === 'pogo') { stepPogo(h, dir); return; }
  if (h.y > 0 && MOVES[h.move].air && h.move.startsWith('al') && h.t > 5 && G.mode === 'play' && poking(Input.held)) { startMove(h, 'pogo', dir); return; }
  const m = moveOf(h), t = h.t;
  if (h.who === 'egg' && wAttack(h, m)) { h.vx *= .7; return; }
  if (h.who === 'garlic' && gAttack(h, m, dir)) { /* 速度由 gAttack 決定 */ }
  else if (h.move === 'rush' && t >= m.act[0] && t <= m.act[1]) { /* 速度由 wAttack 決定 */ }
  else if (m.dash) { h.vx *= t > m.act[1] ? .84 : .985; if (h.age % 4 === 0) fx('puff', { x: h.x - h.face * 30, y: 5, z: h.z, r: 12, life: 14 }); }
  else if (h.y <= 0) h.vx = m.push && t >= m.act[0] - 2 && t <= m.act[0] + 3 ? h.face * m.push : h.vx * .7;
  else h.vx = lerp(h.vx, dir * 3, h.move === 'copter' ? .1 : .04);

  if (m.trail && (m.sweep ? m.sweep.some(w => w[0] === t) : t === m.act[0])) Sound.play(m.snd);
  if (t === m.act[0] && m.arc) { Sound.play(m.snd); fx('arc', { follow: h, x: 0, y: 0, z: h.z, face: h.face, arc: m.arc, rev: m.rev, life: 11, big: m.stop > 7 }); }
  if (m.arc && (t === m.act[0] - 1 || t === m.act[0] + 1)) fx('ghost', { x: h.x, y: h.y, z: h.z, life: 8, flat: 1, e: { ...h } });      // 甩出去的殘影
  if (m.sweep && t >= m.act[0] && t <= m.act[1]) { const a = whirl(t - 1); if (t % 2 === 0) fx('puff', { x: h.x + h.face * Math.cos(a) * 46, y: 3, z: h.z, r: 10, life: 14, vx: h.face * Math.cos(a) * 1.5 }); if (t === m.act[0]) fx('ring', { x: h.x, y: 2, z: h.z, r: 125, life: 20, flat: 1, color: '#d8f5a0' }); }
  if ((m.arc || m.trail) && h.y <= 0 && t === m.act[0]) fx('puff', { x: h.x - h.face * 26, y: 4, z: h.z, r: 11, life: 14, vx: -h.face });
  const part = m.sweep?.find(w => t >= w[0] && t <= w[1]), box = m.sweep ? part?.[2] : m.box, hit = part?.[3] ? { ...m, ...part[3] } : m;
  if (box && t >= m.act[0] && t <= m.act[1]) {
    const rehit = m.rehit || 999;
    for (const f of G.foes) if (Math.abs(f.z - h.z) < .55 && !(t - (h.hits.get(f.id) ?? -999) < rehit) && overlap(h, box, f)) if (strike(f, hit, m.sweep || m.both ? Math.sign(f.x - h.x) || h.face : h.face, h.x)) {
      if (m.kick && !h.hits.size) fx('word', { s: '飛踢！', x: h.x + h.face * 20, y: 165, z: h.z, vy: .6, life: 34, color: '#ffd98a' });
      h.hits.set(f.id, t);
      if (m.daze && f.hp > 0 && !f.d.armor && f.state === 'hurt') { makeDizzy(f); f.t = 110 - m.daze; }
    }
    for (const s of G.shots) if (s.foe && Math.abs(s.z - h.z) < .55 && overlap(h, box, s)) {      // 把火球打回去
      s.foe = false; s.vx = h.face * 11; s.dmg = 20; s.hits = new Set(); s.life = 120; G.stop = 6; Sound.play('parry'); hitFx(s.x, s.y + 10, s.z, false, '#ffd23e'); G.fx.push({ type: 'word', s: '打回去！', x: h.x, y: 130, z: h.z, vx: 0, vy: .8, t: 0, life: 40, color: '#ffd23e' });
    }
  }
  if (h.move === 'twister' && t >= m.act[0] && t <= m.act[1]) {
    const x = h.x + h.face * 60, far = jetReach(h), end = t === m.act[1];
    if (t === m.act[0]) { Sound.play('jet'); shake(6); Input.rumble(400, .6); fx('word', { s: '香菜龍捲砲！', x: h.x, y: 165, z: h.z, vy: .5, life: 40, color: '#c9f59a' }); }
    if (t % 2 === 0) fx('dot', { x: x + h.face * rand(0, far), y: rand(20, 95), z: h.z, vx: h.face * rand(6, 14), vy: rand(-1, 3), r: rand(3, 5), color: pick(['#6fcf4a', '#a5e67a', '#3f9a2c']), life: 20, leaf: 1 });
    const inJet = o => Math.abs(o.z - h.z) < .55 && (o.x - h.x) * h.face > 0 && Math.abs(o.x - x) < far + o.w / 2 && o.y < 125;
    for (const f of G.foes) if (inJet(f) && (end || t - (h.hits.get(f.id) ?? -99) >= m.rehit) && strike(f, end ? m.end : m, h.face, f.x - h.face * 60, true)) h.hits.set(f.id, t);
    for (const s of G.shots) if (s.foe && inJet(s)) { s.life = 0; burst(s.x, s.y + 16, s.z, 8, ['#ffb13b', '#a5e67a'], 5); }
  }
  if (h.move === 'copter') { if (t % 3 === 0) burst(h.x, h.y + 70, h.z, 2, ['#6fcf4a', '#a5e67a', '#3f9a2c'], 8, { leaf: 1 }); if (t < 24) h.vy = Math.max(h.vy, 2.2); }
  if (h.move === 'tornado' && t === 24) {
    h.y = 0; G.flash = 5; shake(12); Sound.play('slam'); Sound.play('wind');
    G.tornado = { x: h.x, z: h.z, t: 0, life: TORNADO.life };
    fx('word', { s: '香菜龍捲風！', x: h.x, y: 215, z: h.z, vy: .4, life: 50, color: '#d8f56a', size: 44 });
  }
  if (h.move === 'storm' && t === 26) {
    h.y = 0; G.flash = 7; shake(14); Sound.play('slam'); Sound.play('wind');
    G.storm = { t: 0, life: STORM.life, dir: h.face };
    fx('word', { s: '香菜風暴！', x: h.x, y: 200, z: h.z, vy: .3, life: 60, color: '#eaffb8', size: 54 });
  }
  if (h.move.startsWith('leaf') && t === m.act[0]) {      // 魔法普攻：把香菜葉甩出去，會穿過整排敵人
    G.shots.push({ kind: 'leaf', x: h.x + h.face * 44, y: 34, z: h.lane, w: 56, h: 50, vx: h.face * 10.5, dmg: m.dmg, life: 110, age: 0, hits: new Set() });
    burst(h.x + h.face * 44, 60, h.z, 8, ['#6fcf4a', '#a5e67a'], 5, { leaf: 1 });
  }
  if (h.move === 'aleaf' && t === m.act[0]) {     // 空中魔攻：往斜前下方射，自己往斜後上方彈。連射時越彈越低，才不會一直飛
    const [bx, by, less] = m.recoil, k = less ** (h.airShots || 0);
    h.airShots = (h.airShots || 0) + 1; h.vx = -h.face * bx; h.vy = lerp(Math.min(0, h.vy), by, k);
    G.shots.push({ kind: 'leaf', x: h.x + h.face * 40, y: h.y - 4, z: h.z, w: 56, h: 50, vx: h.face * 9.5, vy: -9.5, dmg: m.dmg, life: 110, age: 0, hits: new Set() });
    Sound.play('boing'); shake(3); Input.rumble(70, .4);
    burst(h.x + h.face * 40, h.y + 20, h.z, 9, ['#6fcf4a', '#a5e67a'], 6, { leaf: 1 }); fx('stab', { x: h.x + h.face * 34, y: h.y + 26, z: h.z, life: 11, rot: -h.face * Math.PI / 4 });
  }
  // 接下一招
  const b = h.buf?.a;
  if (b && h.state === 'atk' && !['tornado', 'storm', 'upper', 'giant', 'cut', 'zig', 'unseen'].includes(h.move) && !(h.move === 'drop' && h.y > 0)) {
    if (b === 'jump') { if ((h.landed && t > m.act[0] + 1 && (h.move === 'launch' || m.lift || h.y > 0 && h.jumps < 2)) || (t >= m.next && h.y <= 0)) { const l = h.move === 'launch' || m.lift; jump(h, dir); if (l) { h.vy = 13.4; h.vx = h.face * 2; } } }
    else if (t >= m.next || (MOVES[b]?.cost && h.landed && t > m.act[1])) { const n = nextMove(h, b); if (n && startMove(h, n, dir)) return; }
  }
  if (h.state === 'atk' && t >= m.dur) { if (h.y > 0 && m.air && h.move !== 'aleaf') h.airUsed = true; setState(h, 'free'); h.running = false; }
}

const jetReach = h => Math.min((h.t - MOVES.twister.act[0] + 1) * 85, Math.max(0, (h.face > 0 ? G.cam + VW - h.x : h.x - G.cam) - 60));      // 龍捲砲噴到多遠，最遠到畫面邊緣
function overlap(a, box, b) {
  const s = laneScale(a.z), x0 = a.x + (a.face > 0 ? box[0] : -box[1]) * s, x1 = a.x + (a.face > 0 ? box[1] : -box[0]) * s;
  return x1 > b.x - b.w / 2 && x0 < b.x + b.w / 2 && a.y + box[3] > b.y && a.y + box[2] < b.y + b.h;
}

/* ───── 打中敵人 ───── */
function strike(f, m, dir, fromX, ult) {
  if (f.state === 'dead' || f.state === 'swirl' || f.state === 'getup' || f.state === 'enter' && f.t < 0 || (f.state === 'down' && !ult)) return false;
  const h = G.hero;
  G.combo++; G.comboT = 110; G.stat.best = Math.max(G.stat.best, G.combo);
  f.chain = G.time - f.chainT < 110 ? f.chain + 1 : 1; f.chainT = G.time;      // 連續打同一個敵人，傷害才會遞減
  const back = h.who === 'garlic' ? gBehind(h, f, fromX) : 1, dmg = Math.max(1, Math.round(m.dmg * Math.max(.45, 1 - (f.chain - 1) * (h.s.fade || .025)) * (f.state === 'dizzy' ? 1.4 : 1) * back));
  f.hp -= dmg; f.flash = 5; h.landed = true;
  if (!ult) h.mp = Math.min(h.mpMax, h.mp + (h.s.gain || 2.6));
  const big = m.stop > 7, hx = (f.x * 2 + (fromX + dir * 60)) / 3, hy = f.y + Math.min(f.h * .55, 110);
  hitFx(hx, hy, f.z, big);
  fx('num', { s: dmg, x: f.x + rand(-14, 14), y: f.y + f.h + 6, z: f.z, vx: rand(-.5, .5), vy: 2.4, g: .09, life: 38, big: big || back > 1 });
  G.stop = Math.max(G.stop, m.stop); if (big) { shake(m.stop * .7); Input.rumble(120, .8); } else Input.rumble(50, .35);
  Sound.play(big ? 'hitBig' : 'hit');
  const dead = f.hp <= 0, air = f.y > 0 || f.state === 'air';
  if (dead) {
    knockOut(f);
    if (f.kind === 'boss') { G.slow = 90; G.flash = 10; G.foes.forEach(o => { if (o !== f && o.hp > 0) { o.hp = 0; knockOut(o); launch(o, Math.sign(o.x - f.x) * 6, 9); } }); }
    launch(f, dir * Math.max(6, Math.abs(m.launch?.[0] || 0)), Math.max(8, m.launch?.[1] || 0)); if (m.launch?.[1] < 0) f.vy = m.launch[1];
    f.bowl = 1;
    return true;
  }
  if (f.d.armor && f.state !== 'dizzy' && !air) {      // 榴槤有霸體：重招累積夠了才會倒
    if (h.who === 'egg' && Math.random() < BREAK.odds[m.power || 0] * (f.kind === 'boss' ? BREAK.boss : 1)) { f.armorHp = 0; makeDizzy(f, '擊破霸體！'); return true; }
    f.armorHp += dmg * ((m.power || 0) >= 2 ? 1.6 : .7);
    if (f.armorHp < (f.kind === 'boss' ? 130 : 48)) { if (!big) Sound.play('clang'); if (!['windup', 'attack'].includes(f.state)) f.vx = dir * 1.5; return true; }
    f.armorHp = 0; makeDizzy(f); return true;
  }
  if (f.kind === 'boss') { f.vx = dir * 2; return true; }
  if (m.launch) { launch(f, dir * m.launch[0], m.launch[1] > 0 ? Math.max(3, m.launch[1] - f.juggle * .5) : m.launch[1]); f.bowl = m.bowl; if (m.launch[1] > 12) did('launch'); }
  else if (air) { setState(f, 'air'); f.vy = Math.max(1.5, 4.6 - f.juggle * .35); f.vx = dir * 1.6; f.juggle++; if (h.y > 0) h.vy = Math.max(h.vy, 2.4); }
  else { setState(f, 'hurt'); f.vx = dir * (m.kb || 3); f.stun = 24; }
  f.atk = null;
  return true;
}
function knockOut(f) {                            // 倒下的敵人在空中再被打到，不會重複算
  const h = G.hero; if (f.ko) return;
  f.ko = 1;
  if (++G.stat.ko % 50 === 0) { fx('word', { s: `打倒 ${G.stat.ko} 個！`, x: h.x, y: h.y + 190, z: h.z, vy: .4, life: 70, color: '#ffd23e', size: 46 }); Sound.play('item'); }
}
function launch(f, vx, vy) { setState(f, 'air'); f.vx = vx; f.vy = vy; if (f.y <= 0) f.y = 1 + (f.hopY || 0); if (f.hop) f.hop.h = f.hopY = 0; f.juggle++; f.spin = f.face * vx > 0 ? -1 : 1; f.hitOthers = new Set(); f.bounces = 0; f.atk = null; f.windup = 0; }
function makeDizzy(f, s = '暈頭轉向！') { setState(f, 'dizzy'); f.vx = 0; f.atk = null; fx('word', { s, x: f.x, y: f.h + 40, z: f.z, vy: .5, life: 46, color: '#ffe66b' }); Sound.play('parry'); }

/* ───── 打中主角 ───── */
function hurtHero(dmg, dir, src, heavy) {
  const h = G.hero;
  if (h.who === 'garlic' && G.mode === 'play' && gDodged(h)) return false;
  dmg = Math.round(dmg * G.lv.hit);
  if (h.inv > 0 || G.mode !== 'play' || ['down', 'getup', 'dead', 'air'].includes(h.state)) return false;
  if (h.state === 'guard') {                      // 前後都擋得住，擋的時候轉向打過來的那一邊
    h.face = -dir;
    if (h.y > 0) h.vy = Math.max(h.vy, 3);        // 空中擋下時稍微頂起來
    did('guard');
    if (h.t <= 11) {                              // 剛按下就被打到：彈開
      G.stop = 12; h.mp = Math.min(h.mpMax, h.mp + 14); h.inv = 24; h.counterT = 45; Sound.play('parry'); Input.rumble(90, .6);
      hitFx(h.x + h.face * 50, h.y + 60, h.z, true, '#a8f0ff'); fx('word', { s: '完美防禦！', x: h.x, y: h.y + 130, z: h.z, vy: .7, life: 46, color: '#a8f0ff' });
      if (src?.d) makeDizzy(src);
      return 'parry';
    }
    h.vx = dir * (heavy ? 9 : 5); h.hp = Math.max(1, h.hp - Math.ceil(dmg * .1)); h.inv = 8; G.stop = 4; Sound.play('clang'); burst(h.x + h.face * 46, h.y + 60, h.z, 6, ['#fff', '#a8f0ff'], 5);
    return 'guard';
  }
  if (armored(h, heavy) && h.hp > dmg) {          // 霸體：照樣扣血，但動作不會被打斷
    h.hp -= dmg; G.stat.taken += dmg; h.inv = 12; G.stop = 3; Sound.play('clang'); burst(h.x, h.y + 60, h.z, 7, ['#ffd98a', '#fff'], 6);
    return 'hit';
  }
  if (h.hop) h.hop.h = h.hopY = 0;
  h.hp = Math.max(0, h.hp - dmg); G.stat.taken += dmg; h.comboBase = G.combo; h.hurtN++; h.hurtCool = 70; h.buf = null; h.running = false;
  hitFx(h.x, h.y + 55, h.z, heavy, '#ff9a8a'); burst(h.x, h.y + 60, h.z, 6, ['#a5532a', '#ffe0a0'], 6);
  Sound.play('hurt'); G.stop = heavy ? 9 : 6; shake(heavy ? 11 : 6); Input.rumble(200, heavy ? 1 : .6);
  if (heavy || h.hp <= 0 || h.hurtN >= 3 || h.y > 0) { setState(h, 'air'); h.vx = dir * 5; h.vy = 8; h.y = Math.max(h.y, 1); h.face = -dir; h.bounced = false; h.hurtN = 0; }
  else { setState(h, 'hurt'); h.vx = dir * 4; h.inv = 14; }
  return 'hit';
}

/* ───── 敵人 ───── */
const busy = f => f.state === 'windup' || f.state === 'attack';
function stepFoe(f) {
  const h = G.hero, d = f.d, dx = h.x - f.x, dist = Math.abs(dx), pad = d.pad || 0, L = bounds()[0] + pad, R = bounds()[1] - pad;
  f.t++; f.age++; f.squash = (f.squash || 0) * .8; if (f.flash > 0) f.flash--;
  if (f.cool > 0) f.cool--; if (f.laneCool > 0) f.laneCool--;
  const same = f.lane === h.lane, alive = G.mode === 'play';
  switch (f.state) {
    case 'enter':
      if (f.t > 0) { f.face = Math.sign(dx) || 1; f.vx = f.face * d.spd * 2.8; if (f.x > L + 40 && f.x < R - 40) setState(f, 'move'); }
      break;
    case 'move': {
      if (f.lost > 0) f.lost--; else f.face = dx > 0 ? 1 : -1;
      let v = 0;
      if (alive) {
        // 敵人很多時，同一條線上的往後排隊，也不會全部擠到同一條線
        const cap = G.practice ? Practice.count : G.cap, many = cap > 6, mates = l => G.foes.filter(o => o !== f && o.lane === l && o.hp > 0), queue = many ? mates(f.lane).filter(o => o.kind !== 'chili' && (o.x - h.x) * dx < 0 && Math.abs(o.x - h.x) < dist).length * 46 : 0;
        const want = f.kind === 'chili' ? clamp(dist, 300, 600) : (same ? d.range * .72 : 130 + f.slot * 50) + queue;
        if (dist > want + 12) v = f.face * d.spd; else if (dist < want - 24) v = -f.face * d.spd * .75;
        if (!same && f.laneCool <= 0 && dist < 900 && !(many && mates(f.lane + Math.sign(h.lane - f.lane)).length > cap * .45)) { f.lane += Math.sign(h.lane - f.lane); f.laneCool = rand(45, 110) * (f.kind === 'boss' ? .6 : 1); }
        const crowd = G.foes.filter(o => o !== f && busy(o)).length;
        if (f.cool <= 0 && (!G.practice || Practice.hit) && !f.hop && crowd < Math.max(2, Math.ceil(cap / (G.practice ? 5 : 4))) + G.lv.foes && f.x > L && f.x < R) tryAttack(f, dist, same);
        for (const o of G.foes) if (o !== f && o.lane === f.lane && o.state === 'move' && Math.abs(o.x - f.x) < 50) v += Math.sign(f.x - o.x || f.id - o.id) * .9;
      }
      if (f.state === 'move') f.vx = lerp(f.vx, v, .15);
      break;
    }
    case 'windup':
      f.vx *= .8;
      if (f.t === f.windup - 14) { fx('word', { s: '！', x: f.x, y: f.h * (f.kind === 'boss' ? 1.25 : 1) + 24, z: f.z, life: 16, color: '#ff5a4a', size: 34 }); Sound.play('warn'); }
      if (f.t >= f.windup) { setState(f, 'attack'); f.hit = false; beginAttack(f); }
      break;
    case 'attack': runAttack(f, dx, L, R); break;
    case 'recover': f.vx *= .8; if (f.t > d.rec) { setState(f, 'move'); f.cool = rand(...d.cool) * G.lv.wait; f.atk = null; } break;
    case 'hurt': f.vx *= .86; if (f.t > f.stun) { setState(f, 'move'); f.cool = Math.max(f.cool, 20); } break;
    case 'dizzy': f.vx *= .8; if (f.t > (f.kind === 'boss' ? 120 : 110)) { setState(f, 'move'); f.cool = 10; f.armorHp = 0; } break;
    case 'swirl': stepSwirl(f, L, R); return;
    case 'air': stepLaunched(f, L, R); break;
    case 'down': f.vx *= .8; if (f.t > 30) setState(f, 'getup'); break;
    case 'getup': if (f.t > 20) { setState(f, 'move'); f.juggle = 0; f.cool = rand(20, 50); } break;
    case 'dead': f.vx *= .85; if (f.t > (f.kind === 'boss' ? 70 : 22)) { f.gone = true; Sound.play('pop'); fx('puff', { x: f.x, y: 30, z: f.z, r: 46, life: 22 }); burst(f.x, 40, f.z, 16, ['#fff', '#ffe08a', f.kind === 'chili' ? '#ee2f2a' : '#b9c7da'], 8); drop(f); } break;
  }
  f.x += f.vx;
  if (f.y > 0 && f.state !== 'air') { f.vy -= GRAV; f.y = Math.max(0, f.y + f.vy); }
  if (f.state !== 'enter') f.x = clamp(f.x, L - 10, R + 10);
  stepLane(f, f.kind === 'boss' ? 30 : f.kind === 'durian' ? 27 : 24, f.kind === 'boss' ? 80 : 96);
}

function tryAttack(f, dist, same) {
  const begin = (atk, wind) => { f.atk = atk; f.windup = Math.round(wind * G.lv.wind); setState(f, 'windup'); };
  if (f.kind === 'spoon' && same && dist < f.d.range) begin('bonk', f.d.wind);
  if (f.kind === 'chili' && same && dist > 90) begin('fire', f.d.wind);
  else if (f.kind === 'chili' && same) f.cool = 12;
  if (f.kind === 'durian' && same) { if (dist < f.d.range) begin('slam', f.d.wind); else if (dist > 240 && Math.random() < .03) begin('roll', 46); }
  if (f.kind === 'boss') {
    const low = f.hp < f.hpMax * .5;
    if (low && !f.summon) { f.summon = true; spawn('spoon', 0, 1); spawn('chili', 2, -1, 30); fx('word', { s: '小的們，上！', x: f.x, y: f.h * 1.25 + 35, z: f.z, vy: .3, life: 80, color: '#ffce3a' }); }
    if (same && dist < f.d.range) begin('slam', low ? 32 : f.d.wind);
    else if (same && dist > 260 && Math.random() < .06) begin('roll', low ? 38 : 50);
    else if (Math.random() < (low ? .022 : .012)) begin('jump', 34);
  }
}
function beginAttack(f) {
  const h = G.hero;
  if (f.atk === 'roll') { f.vx = f.face * (f.kind === 'boss' ? 9.5 : 8); Sound.play('swingBig'); }
  else if (f.atk === 'jump') { f.vy = 15; f.y = 1; f.lane = h.lane; f.tx = h.x; Sound.play('jump'); }
  else if (f.atk === 'fire') { Sound.play('fire'); }
  else { f.vx = f.face * 3; Sound.play('swing'); }
}
function runAttack(f, dx, L, R) {
  const h = G.hero, d = f.d, near = Math.abs(f.z - h.z) < .5;
  if (f.atk === 'roll') {
    if (f.t % 4 === 0) fx('puff', { x: f.x - f.face * 40, y: 6, z: f.z, r: 14, life: 14 });
    if (!f.hit && near && overlap(f, [-10, d.w * .62, 0, d.rollH || d.h], h)) { const r = hurtHero(d.dmg, f.face, f, true); if (r) f.hit = true; if (r === 'parry') return; }
    if (f.x <= L + 6 && f.vx < 0 || f.x >= R - 6 && f.vx > 0) { shake(12); Sound.play('slam'); makeDizzy(f); }      // 撞牆會暈
    else if (f.t > 190) setState(f, 'recover');
    return;
  }
  if (f.atk === 'jump') {
    f.vx = (f.tx - f.x) * .09;
    if (f.y <= 0 && f.t > 4) {
      f.y = 0; f.vx = 0; shake(16); Sound.play('slam'); Input.rumble(200, .8);
      for (const l of [-1, 0, 1]) if (LANE_Y[f.lane + l]) fx('ring', { x: f.x, y: 2, z: f.lane + l, r: 310, life: 22, flat: 1, color: '#ffd98a' });
      if (Math.abs(f.lane - h.z) < 1.4 && Math.abs(dx) < 300 && h.y < 26) hurtHero(d.dmg, Math.sign(dx) || 1, f, true);
      if (f.state === 'attack') setState(f, 'recover');
    }
    return;
  }
  f.vx *= .84;
  if (f.atk === 'fire') { if (f.t === 4) G.shots.push({ kind: 'fire', foe: true, src: f, x: f.x + f.face * 34 * f.size, y: 30, z: f.lane, w: 34, h: 32, vx: f.face * 8, dmg: d.dmg, life: 200, age: 0, hits: new Set() }); }
  else if (!f.hit && f.t >= d.act[0] && f.t <= d.act[1]) {
    if (f.atk === 'slam' && f.t === d.act[0]) { shake(8); Sound.play('slam'); fx('ring', { x: f.x + f.face * (f.kind === 'boss' ? 200 : 70), y: 2, z: f.z, r: f.kind === 'boss' ? 190 : 90, life: 18, flat: 1, color: '#ffd98a' }); }
    if (near && overlap(f, d.box, h)) { const r = hurtHero(d.dmg, f.face, f, f.atk === 'slam'); if (r) f.hit = true; if (r === 'parry') return; }
  }
  if (f.t > d.act[1] + 6) setState(f, 'recover');
}

/* ───── 香菜風暴 ───── */
// 全畫面：三條戰線、看得到的敵人都會被困住，一直受傷，最後一起吹飛
function stepStorm(s) {
  if (++s.t > s.life) { G.storm = null; return; }
  if (s.t % 10 === 1) { shake(5); Input.rumble(140, .6); }
  if (s.t === 66) Sound.play('wind');
  for (const o of G.shots) if (o.foe) o.life = 0;
  const end = s.t === s.life - 14;
  if (end) { G.flash = 6; shake(16); Sound.play('slam'); }
  if (s.t > s.life - 14) return;
  for (const f of G.foes) {
    if (f.hp <= 0 || ['dead', 'swirl'].includes(f.state) || f.state === 'enter' && f.t < 0 || Math.abs(f.x - G.cam - VW / 2) > VW / 2 + 60) continue;
    if (end) { if (f.state === 'getup') setState(f, 'hurt'); strike(f, STORM.end, s.dir, f.x - s.dir * 60, true); continue; }
    if (f.state !== 'air') { if (f.state !== 'hurt') setState(f, 'hurt'); f.stun = f.t + 20; f.atk = null; f.windup = 0; f.vx = lerp(f.vx, s.dir * 1.1, .2); }
    if ((s.t + f.id * 5) % STORM.tick === 0) {
      f.hp = Math.max(1, f.hp - STORM.dmg); f.flash = 4; G.combo++; G.comboT = 110; G.stat.best = Math.max(G.stat.best, G.combo); Sound.play('hit');
      fx('num', { s: STORM.dmg, x: f.x + rand(-12, 12), y: f.y + f.h + 6, z: f.z, vy: 2.4, g: .09, life: 28 });
      burst(f.x, f.y + f.h * .6, f.z, 3, ['#6fcf4a', '#a5e67a', '#eaffb8'], 6, { leaf: 1 });
    }
  }
}

/* ───── 香菜龍捲風 ───── */
function stepTornado(s) {
  if (++s.t > s.life) { G.tornado = null; return; }
  for (let l = 0; l < 2; l++) { const a = rand(0, 6.28), r = rand(120, 430); fx('dot', { x: s.x + Math.cos(a) * r, y: rand(0, 40), z: clamp(s.z + Math.sin(a) * r / 430, 0, 2), r: rand(3, 6), color: pick(['#6fcf4a', '#a5e67a', '#3f9a2c']), leaf: 1, life: 26, vx: -Math.sin(a) * 7 - Math.cos(a) * r * .02, vy: rand(4, 11) }); }
  if (s.t % 12 === 1) { shake(5); Input.rumble(120, .7); }
  for (const o of G.shots) if (o.foe) o.life = 0;
  if (s.t === 1) s.skip = new Set(G.foes.filter(f => Math.abs(f.lane - s.z) > TORNADO.lanes || Math.abs(f.z - s.z) > TORNADO.lanes + .4).map(f => f.id));      // 施放時隔一條線的敵人，中途跳過來也不算
  if (s.t < 40) for (const f of G.foes) if (!f.sky && !s.skip.has(f.id) && !['dead', 'swirl'].includes(f.state) && f.hp > 0 && !(f.state === 'enter' && f.t < 0) && inTornado(s, f)) {
    if (f.hop) { f.y += f.hopY; f.hop = null; f.hopY = 0; }
    const dx = f.x - s.x;
    Object.assign(f, { swirl: { x: s.x, z: s.z, r: Math.abs(dx), a: Math.atan2((f.z - s.z) * 300, dx), x0: f.x, y0: f.y, z0: f.z, out: TORNADO.rise + Math.floor(rand(0, 22)) }, vx: 0, vy: 0, atk: null, windup: 0 });
    setState(f, 'swirl');
  }
}
// 只打得到自己這條線和相鄰的線，左右距離照地面上的圓形算
const inTornado = (s, f) => Math.abs(f.z - s.z) < TORNADO.lanes + .4 && Math.hypot(f.x - s.x, (groundY(f.z) - groundY(s.z)) / TORNADO.deep) < TORNADO.r;
function stepSwirl(f, L, R) {
  const w = f.swirl, u = Math.min(1, f.t / TORNADO.rise), k = Math.min(1, f.t / 16);
  w.a += .14 + .12 * u;
  const r = lerp(w.r, tornadoR(w.y0 + u * u * 900) * .92, k);      // 沿著龍捲風的邊緣繞，越往上越集中
  f.x = w.x + Math.cos(w.a) * r; f.z = clamp(lerp(w.z0, w.z + Math.sin(w.a) * lerp(.9, .1, Math.sqrt(u)), k), 0, 2); f.y = w.y0 + u * u * 900;
  if (f.t % TORNADO.tick === 7 && f.t < TORNADO.rise) {
    f.hp = Math.max(1, f.hp - TORNADO.dmg); f.flash = 4; G.combo++; G.comboT = 110; G.stat.best = Math.max(G.stat.best, G.combo); Sound.play('hit');
    fx('num', { s: TORNADO.dmg, x: f.x, y: f.y + f.h + 6, z: f.z, vy: 2.4, g: .09, life: 30 });
  }
  if (f.t >= w.out) {                            // 隨機掉到某一條戰線
    f.lane = f.z = Math.floor(rand(0, 3)); f.x = clamp(w.x + rand(-420, 420), L, R); f.juggle = 0;
    launch(f, rand(-1.5, 1.5), -8); f.y = 760; f.sky = 1; f.bowl = 0;
  }
}

function stepLaunched(f, L, R) {
  f.vy -= GRAV * (.92 + f.juggle * .035); f.y += f.vy;
  if ((f.x < L && f.vx < 0) || (f.x > R && f.vx > 0)) {
    if (Math.abs(f.vx) > 5) { f.vy = 7; hitFx(f.x, f.y + 40, f.z, true); shake(8); Sound.play('hitBig'); f.hp > 0 && (f.hp = Math.max(1, f.hp - 5)); }
    f.vx *= -.45;
  }
  if (f.bowl && Math.abs(f.vx) > 5) for (const o of G.foes) if (o !== f && o.hp > 0 && !['air', 'down', 'getup', 'enter'].includes(o.state) && Math.abs(o.z - f.z) < .55 && !f.hitOthers.has(o.id) && Math.abs(o.x - f.x) < (o.w + f.w) / 2 && f.y < o.h) {
    f.hitOthers.add(o.id);
    strike(o, { dmg: 10, launch: [Math.abs(f.vx) * .7, 7], power: 2, stop: 7, bowl: 1 }, Math.sign(f.vx), f.x);
    fx('word', { s: '保齡球！', x: o.x, y: 130, z: o.z, vy: .7, life: 40, color: '#ffce3a' });
  }
  if (f.y <= 0 && f.sky) {                       // 從龍捲風掉下來，重重摔在地上
    f.sky = 0; f.y = 0; shake(12); Sound.play('slam'); fx('ring', { x: f.x, y: 2, z: f.z, r: 90, life: 18, flat: 1, color: '#c9f59a' });
    strike(f, { dmg: TORNADO.fall, launch: [2.5, 8], power: 3, stop: 3 }, Math.sign(f.vx) || 1, f.x, true);
    if (f.state === 'air' && f.y <= 0) { f.y = 1; f.vy = 7; }
    return;
  }
  if (f.y <= 0) {
    const v = f.vy; f.y = 0;
    fx('puff', { x: f.x, y: 4, z: f.z, r: 20, life: 16 });
    if (v < -9 && f.bounces < 1) { f.bounces++; f.y = 1; f.vy = Math.min(9, -v * .5); f.vx *= .7; shake(v < -14 ? 9 : 3); Sound.play(v < -14 ? 'hitBig' : 'land'); return; }
    Sound.play('land'); f.vy = 0; setState(f, f.hp > 0 ? 'down' : 'dead');
  }
}

/* ───── 飛行道具、補給 ───── */
function stepShot(s) {
  if (s.kind === 'disc') { stepDisc(s); return; }
  if (s.kind === 'wave') { stepWave(s); return; }
  if (s.kind === 'clove') { stepClove(s); return; }
  s.age++; s.life--; s.x += s.vx;
  if (s.vy) { s.y += s.vy; if (s.y <= 0) { s.y = 0; s.life = 0; burst(s.x, 8, s.z, 10, ['#6fcf4a', '#a5e67a', '#3f9a2c'], 6, { leaf: 1 }); fx('ring', { x: s.x, y: 2, z: s.z, r: 44, life: 14, flat: 1, color: '#c9f59a' }); } }      // 斜射的香菜葉碰到地面就散開
  if (s.kind === 'leaf' && s.age % 3 === 0) burst(s.x, s.y + 20, s.z, 1, ['#6fcf4a', '#a5e67a'], 2, { leaf: 1 });
  if (s.kind === 'fire' && s.age % 2 === 0) fx('dot', { x: s.x, y: s.y + 16 + rand(-6, 6), z: s.z, r: rand(4, 9), color: pick(['#ffb13b', '#ff6a2a', '#ffe08a']), life: 14, vx: -s.vx * .1, vy: .6 });
  if (s.x < G.cam - 80 || s.x > G.cam + VW + 80) { s.life = 0; return; }
  const h = G.hero;
  if (s.foe) {
    if (Math.abs(s.z - h.z) < .45 && Math.abs(s.x - h.x) < (s.w + h.w) / 2 && s.y < h.y + h.h && s.y + s.h > h.y) {
      const r = hurtHero(s.dmg, Math.sign(s.vx), null, false);
      if (r === 'parry') { s.foe = false; s.vx *= -2; s.dmg = 20; s.hits = new Set(); s.life = 120; } else if (r) { s.life = 0; burst(s.x, s.y + 16, s.z, 10, ['#ffb13b', '#ff6a2a'], 6); }
    }
    return;
  }
  for (const f of G.foes) if (!s.hits.has(f.id) && Math.abs(f.z - s.z) < .55 && Math.abs(f.x - s.x) < (f.w + s.w) / 2 && f.y < s.y + s.h && f.y + f.h > s.y) {
    if (strike(f, s.kind === 'fire' ? { dmg: s.dmg, launch: [7, 7], power: 2, stop: 8 } : { dmg: s.dmg, kb: 5, power: 1, stop: 4 }, Math.sign(s.vx), s.x - Math.sign(s.vx) * 60)) { s.hits.add(f.id); if (s.kind === 'fire') s.life = 0; }
  }
}
function drop(f) {
  const kind = f.kind === 'durian' ? 'pudding' : Math.random() < (G.practice ? .3 : .12) ? (Math.random() < .5 ? 'pudding' : 'herb') : null;
  if (kind && f.kind !== 'boss') G.items.push({ kind, x: f.x, y: 20, vy: 7, z: f.lane, life: 900, age: 0 });
}
function stepItem(s) {
  const h = G.hero;
  s.age++; s.life--; s.vy -= .5; s.y += s.vy; if (s.y < 0) { s.y = 0; s.vy *= -.4; }
  if (s.age > 15 && Math.abs(h.z - s.z) < .5 && Math.abs(h.x - s.x) < 56 && h.y < 60 && h.hp > 0) {
    s.life = 0; Sound.play('item');
    if (s.kind === 'pudding') h.hp = Math.min(h.hpMax, h.hp + 25); else h.mp = Math.min(h.mpMax, h.mp + 35);
    fx('word', { s: s.kind === 'pudding' ? '體力 +25' : '魔力 +35', x: h.x, y: 120, z: h.z, vy: .8, life: 40, color: s.kind === 'pudding' ? '#ffd98a' : '#9df07a' });
  }
}
