// Copyright 2026 caraprince
// SPDX-License-Identifier: Apache-2.0
'use strict';
// 鍵盤、手把、觸控統一轉成「動作」。遊戲只看 Input.held / Input.pressed。
const ACTIONS = [
  ['light', '輕攻擊'], ['heavy', '魔法普攻、重攻擊'], ['jump', '跳躍'], ['magic', '直升機、皮蛋飛盤'], ['guard', '防禦'],
  ['dash', '閃躲、跑動'], ['laneUp', '換到後排'], ['laneDown', '換到前排'], ['pause', '暫停']
];
const DEFAULT_KEYS = { light: 'KeyJ', heavy: 'KeyK', jump: 'Space', magic: 'KeyL', guard: 'KeyI', dash: 'KeyO', laneUp: 'KeyQ', laneDown: 'KeyE', pause: 'KeyP' };
const DEFAULT_PAD = { light: 2, heavy: 3, jump: 0, magic: 1, guard: 6, dash: 7, laneUp: 4, laneDown: 5, pause: 9 };
function loadBinds(name, def) {                 // 以前存過的設定沒有新動作：新動作用預設鍵，原本佔用那個鍵的動作換到沒人用的鍵
  const old = Object.fromEntries(Object.entries(store.get(name, {})).filter(([a]) => a in def)), map = { ...def, ...old };      // 已經拿掉的動作不留
  if (Object.keys(old).length && !('dash' in old)) for (const a in old) if (old[a] === def.dash) {
    const free = [...(name === 'pad' ? [11, 10, 8, 16, 17, 18, 19, 20, 21, 22, 23] : [...'UHYTGBNMRFC'].map(c => 'Key' + c))].find(c => !Object.values(map).includes(c));
    map[a] = free;
  }
  return map;
}
const DIR_KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' };

const Input = {
  held: {}, pressed: {}, last: 'kb', keys: loadBinds('keys', DEFAULT_KEYS), pad: loadBinds('pad', DEFAULT_PAD),
  down: new Set(), padHeld: {}, padButtons: [], padName: '', padId: null, capture: null, clicks: [], pointers: new Map(), touchHeld: {},
  onPadLost: null,

  press(a) { this.pressed[a] = true; },
  clear() { this.pressed = {}; this.clicks = []; },
  releaseAll() { this.down.clear(); this.pointers.clear(); this.touchHeld = {}; },

  init(canvas, toGame) {
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      Sound.unlock();
      if (this.capture?.dev === 'kb') {
        e.preventDefault();
        if (!e.repeat) { const c = this.capture; this.capture = null; if (e.code !== 'Escape') c.done(e.code); }
        return;
      }
      const used = e.code in DIR_KEYS || Object.values(this.keys).includes(e.code) || ['Enter', 'Escape', 'Space', 'Tab'].includes(e.code);
      if (used && e.code !== 'Tab') e.preventDefault();
      if (e.repeat) return;
      this.last = 'kb';
      this.down.add(e.code);
      if (DIR_KEYS[e.code]) this.press(DIR_KEYS[e.code]);
      for (const a in this.keys) if (this.keys[a] === e.code) this.press(a);
      if (e.code === 'Enter' || e.code === 'Space') this.press('ok');
      if (e.code === 'Escape') { this.press('back'); this.press('pause'); }
    });
    addEventListener('keyup', e => this.down.delete(e.code));
    addEventListener('blur', () => this.releaseAll());

    canvas.addEventListener('pointerdown', e => {
      e.preventDefault(); window.focus(); if (e.pointerType === 'mouse') Sound.unlock();
      const p = toGame(e);
      this.menuDown = !!Menu.top || FullButton.hit(p);
      if (this.menuDown) { if (e.pointerType !== 'mouse') this.last = 'touch'; return; }
      if (e.pointerType !== 'mouse') {
        this.last = 'touch';
        try { canvas.setPointerCapture(e.pointerId); } catch { /* 手指已離開 */ }
        const b = TOUCH_BUTTONS.find(b => Math.hypot(p.x - b.x, p.y - b.y) < b.r + 8);
        if (b) this.press(b.a);
        this.pointers.set(e.pointerId, { x0: p.x, y0: p.y, x: p.x, y: p.y, btn: b?.a, stick: !b && p.x < W * .45, dir: {} });
      }
    });
    canvas.addEventListener('pointermove', e => {
      const q = this.pointers.get(e.pointerId);
      if (q) Object.assign(q, toGame(e)); else if (e.pointerType === 'mouse') this.hover = toGame(e);
    });
    const up = e => this.pointers.delete(e.pointerId);
    canvas.addEventListener('pointerup', e => {
      up(e); Sound.unlock();                     // 觸控要等手指放開，瀏覽器才准許開聲音和全螢幕
      if (!this.menuDown) return;
      this.menuDown = false;
      const p = toGame(e);
      if (FullButton.hit(p)) goFull(); else this.clicks.push(p);
    });
    canvas.addEventListener('touchend', () => Sound.unlock());
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  },

  pollTouch() {
    const h = {};
    for (const q of this.pointers.values()) {
      if (q.btn) h[q.btn] = true;
      if (!q.stick) continue;
      const dx = q.x - q.x0, dy = q.y - q.y0, d = {};
      if (Math.abs(dx) > 14) d[dx < 0 ? 'left' : 'right'] = true;
      if (Math.abs(dy) > 34 && Math.abs(dy) > Math.abs(dx)) d[dy < 0 ? 'up' : 'down'] = true;
      if (dy > 22) h.dip = true;                 // 斜下也算按著下，才能邊移動邊往下戳
      for (const k in d) if (!q.dir[k]) this.press(k);
      q.dir = d;
      Object.assign(h, d);
      const len = Math.hypot(dx, dy);          // 搖桿中心跟著手指，不會越拖越遠
      if (len > 52) { q.x0 = q.x - dx / len * 52; q.y0 = q.y - dy / len * 52; }
    }
    this.touchHeld = h;
  },

  pollPad() {
    let pads = [];
    try { pads = [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected); } catch { /* iframe 沒開放手把權限 */ }
    if (this.padId !== null && !pads.some(p => p.index === this.padId)) {
      this.padId = null; this.padHeld = {}; this.padButtons = []; this.padName = '';
      this.onPadLost?.();
    }
    // 有兩支以上時，用最後按過按鈕的那一支
    const active = pads.find(p => p.index !== this.padId && p.buttons.some(b => b.pressed)) || pads.find(p => p.index === this.padId) || pads[0];
    if (!active) return;
    if (active.index !== this.padId) { this.padId = active.index; this.padButtons = []; this.padHeld = {}; }
    this.padName = active.id;
    const btn = active.buttons.map(b => b.pressed || b.value > .45), was = this.padButtons;
    const edge = i => btn[i] && !was[i];
    this.padButtons = btn;
    if (this.capture?.dev === 'pad') {
      if (!btn.some(Boolean)) this.capture.ready = true;
      const i = btn.findIndex((b, i) => b && !was[i]);
      if (this.capture.ready && i >= 0) { const c = this.capture; this.capture = null; c.done(i); }
      this.padHeld = {};
      return;
    }
    const std = active.mapping === 'standard', ax = active.axes, h = {};
    let x = ax[0] || 0, y = ax[1] || 0;
    if (Math.hypot(x, y) < .35) x = y = 0;
    if (std) { if (btn[14]) x = -1; if (btn[15]) x = 1; if (btn[12]) y = -1; if (btn[13]) y = 1; }
    else if (ax.length > 9 && ax[9] >= -1.05 && ax[9] <= 1.05) {      // 部分手把的十字鍵放在 axes[9]
      const n = Math.round((ax[9] + 1) * 3.5);
      if (n >= 1 && n <= 3) x = 1; if (n >= 5 && n <= 7) x = -1;
      if (n === 0 || n === 1 || n === 7) y = -1; if (n >= 3 && n <= 5) y = 1;
    }
    if (x < -.35) h.left = true; if (x > .35) h.right = true;
    if (Math.abs(y) > .6 && Math.abs(y) > Math.abs(x)) h[y < 0 ? 'up' : 'down'] = true;
    if (y > .4) h.dip = true;
    for (const a in this.pad) if (btn[this.pad[a]]) h[a] = true;
    for (const a in h) if (!this.padHeld[a]) { this.press(a); this.last = 'pad'; }
    if (edge(0)) this.press('ok');
    if (edge(1)) this.press('back');
    if (edge(9)) this.press('ok');
    if (btn.some((b, i) => b && !was[i])) this.last = 'pad';
    this.padHeld = h;
  },

  poll() {
    this.pollPad();
    this.pollTouch();
    const h = { ...this.padHeld, ...this.touchHeld };
    for (const c of this.down) if (DIR_KEYS[c]) h[DIR_KEYS[c]] = true;
    for (const a in this.keys) if (this.down.has(this.keys[a])) h[a] = true;
    this.held = h;
  },

  bind(dev, action, code) {
    const map = dev === 'kb' ? this.keys : this.pad;
    for (const a in map) if (a !== action && map[a] === code) map[a] = map[action];   // 重複就對調
    map[action] = code;
    store.set(dev === 'kb' ? 'keys' : 'pad', map);
  },
  resetBinds() {
    this.keys = { ...DEFAULT_KEYS }; this.pad = { ...DEFAULT_PAD };
    store.set('keys', this.keys); store.set('pad', this.pad);
  },

  rumble(ms, strong) {
    if (this.last !== 'pad' || this.padId === null || !Opt.rumble) return;
    try { navigator.getGamepads()[this.padId]?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * .7 })?.catch(() => {}); } catch { /* 不支援震動 */ }
  },

  keyName(c) {
    const m = { Space: '空白鍵', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', ShiftLeft: '左Shift', ShiftRight: '右Shift', ControlLeft: '左Ctrl', ControlRight: '右Ctrl', Semicolon: ';', Comma: ',', Period: '.', Slash: '/', Quote: "'", BracketLeft: '[', BracketRight: ']' };
    return m[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, '數字鍵');
  },
  padLabel(i) {
    const id = this.padName.toLowerCase();
    const ps = /054c|dualsense|dualshock|playstation|wireless controller/.test(id) && !/xbox/.test(id), nin = /057e|nintendo|joy-con|pro controller/.test(id);
    const n = ps ? ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3']
      : nin ? ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '＋', 'L3', 'R3']
        : ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3'];
    return n[i] || { 12: '十字↑', 13: '十字↓', 14: '十字←', 15: '十字→' }[i] || '鈕' + (i + 1);
  },
  label(a) {
    if (this.last === 'pad') return this.padLabel(this.pad[a]);
    if (this.last === 'touch') return touchName(TOUCH_BUTTONS.find(b => b.a === a));
    return this.keyName(this.keys[a]);
  }
};

const TOUCH_BUTTONS = [
  { a: 'light', t: '輕', x: 778, y: 462, r: 38 }, { a: 'heavy', t: '魔', egg: '重', garlic: '重', x: 862, y: 408, r: 38 },
  { a: 'jump', t: '跳', x: 890, y: 490, r: 34 }, { a: 'magic', t: '旋', egg: '盤', garlic: '影', x: 780, y: 374, r: 30 },
  { a: 'dash', t: '閃', x: 694, y: 492, r: 34 }, { a: 'guard', t: '防', x: 612, y: 492, r: 30 },
  { a: 'laneUp', t: '↑', x: 694, y: 336, r: 28 }, { a: 'laneDown', t: '↓', x: 694, y: 412, r: 28 },
  { a: 'pause', t: 'Ⅱ', x: 926, y: 34, r: 20 }
];
const touchName = b => b?.[G.hero?.who] || b?.t || '';      // 皮蛋布丁、蒜頭布丁的按鈕名稱不同
