// Copyright 2026 caraprince
// SPDX-License-Identifier: Apache-2.0
'use strict';
// 音效和音樂都用 Web Audio 即時合成，沒有外部音檔。
const Opt = { music: 6, sfx: 8, rumble: true, ...store.get('opt', {}) };
const Sound = {
  ctx: null, song: null, step: 0, next: 0,

  // iPhone 的聲音有三個毛病：靜音模式會關掉 Web Audio；切到背景再回來會停在 interrupted；
  // 或是狀態寫著 running 但時間不走。都在下一次點畫面時處理，修不好就整個重建
  stale: false, stuck: 0, seen: -1, asked: 0,
  unlock() {                                     // 一定要在點擊或按鍵的當下呼叫，瀏覽器才准許出聲
    const c = this.ctx, late = c && c.state !== 'running' && this.asked && performance.now() - this.asked > 400;
    if (!c || c.state === 'closed' || late || this.stuck > 12 || (this.stale && Device.ios)) this.build();
    if (this.ctx && this.ctx.state !== 'running') { this.asked ||= performance.now(); this.ctx.resume().then(() => { this.asked = 0; }).catch(() => {}); }
  },
  build() {
    const AC = window.AudioContext || window.webkitAudioContext, old = this.ctx;
    if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* 舊版 iOS 沒有 */ }   // 靜音模式也出聲，和影片一樣
    if (old && old.state !== 'closed') old.close().catch(() => {});
    const c = this.ctx = new AC({ latencyHint: 'interactive' });
    const comp = c.createDynamicsCompressor();
    comp.connect(c.destination);
    this.mus = c.createGain(); this.fx = c.createGain();
    this.mus.connect(comp); this.fx.connect(comp);
    const n = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(comp); s.start();      // 點擊當下先播一格無聲，iOS 才會真的打開喇叭
    this.stale = false; this.stuck = 0; this.seen = -1; this.asked = 0; this.next = 0;
    this.volume();
    this.timer ||= setInterval(() => { this.watch(); this.schedule(); }, 40);
  },
  watch() {                                      // 時間超過半秒沒有前進就是卡住了
    if (!this.ready || document.hidden) { this.stuck = 0; return; }
    this.stuck = this.ctx.currentTime === this.seen ? this.stuck + 1 : 0; this.seen = this.ctx.currentTime;
  },
  sleep() { this.ctx?.suspend().catch(() => {}); },
  wake() { this.stale = !!this.ctx; if (this.ctx) { this.asked = 0; this.ctx.resume().catch(() => {}); } },
  get ready() { return this.ctx?.state === 'running'; },
  get status() { return !this.ctx ? '未啟動' : this.stuck > 12 ? '卡住' : { running: '正常', suspended: '暫停', interrupted: '被系統中斷' }[this.ctx.state] || this.ctx.state; },
  volume() {
    store.set('opt', Opt);
    if (!this.ctx) return;
    this.mus.gain.value = Opt.music / 10 * .34;
    this.fx.gain.value = Opt.sfx / 10 * .8;
  },

  tone(type, f0, f1, dur, vol, at = 0, out = this.fx) {
    const c = this.ctx, t = Math.max(c.currentTime, at), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
  },
  hiss(type, f0, f1, dur, vol, at = 0, out = this.fx, q = 1) {
    const c = this.ctx, t = Math.max(c.currentTime, at), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5, dur + .02);
  },
  play(name) { if (this.ready && Opt.sfx) this.bank[name]?.call(this); },

  bank: {
    swing() { this.hiss('bandpass', 700, 2600, .1, .25, 0, undefined, 1.4); },
    swingBig() { this.hiss('bandpass', 300, 1800, .2, .4, 0, undefined, 1.2); },
    hit() { this.hiss('lowpass', 3200, 500, .09, .6); this.tone('triangle', 260 * rand(.9, 1.1), 90, .1, .6); },
    hitBig() { this.hiss('lowpass', 2600, 160, .22, .9); this.tone('sine', 190, 42, .28, 1); this.tone('square', 420, 110, .07, .15); },
    clang() { this.tone('square', 1500, 1300, .1, .1); this.tone('triangle', 2300, 2100, .18, .18); },
    parry() { this.tone('triangle', 1400, 2800, .22, .35); this.tone('sine', 2100, 3500, .3, .25); },
    jump() { this.tone('sine', 260, 620, .14, .3); },
    jump2() { this.tone('sine', 420, 900, .15, .3); this.hiss('highpass', 3000, 6000, .1, .08); },
    boing() { this.tone('sine', 240, 760, .14, .32); this.tone('triangle', 480, 1100, .08, .12); },
    land() { this.tone('sine', 170, 80, .08, .3); },
    slide() { this.hiss('bandpass', 1500, 500, .32, .22, 0, undefined, .8); this.tone('sine', 300, 190, .2, .12); },
    blink() { this.tone('sine', 1500, 260, .14, .22); this.hiss('bandpass', 5200, 1400, .16, .3); },
    lane() { this.hiss('bandpass', 900, 1800, .08, .18); this.tone('sine', 330, 440, .07, .16); },
    leaf() { this.hiss('bandpass', 1800, 5200, .2, .3); this.tone('triangle', 700, 1500, .16, .22); },
    fire() { this.hiss('lowpass', 500, 2200, .25, .4); this.tone('sawtooth', 180, 90, .2, .12); },
    hurt() { this.tone('square', 520, 180, .16, .2); this.hiss('lowpass', 1500, 300, .12, .5); },
    pop() { this.tone('sine', 300, 1100, .1, .35); this.hiss('highpass', 1500, 5000, .12, .2); },
    item() { [660, 880, 1320].forEach((f, i) => this.tone('triangle', f, f, .12, .22, this.ctx.currentTime + i * .055)); },
    warn() { this.tone('square', 880, 880, .06, .1); },
    slam() { this.tone('sine', 120, 30, .45, 1); this.hiss('lowpass', 900, 70, .4, .9); },
    ult() { this.tone('sawtooth', 110, 880, .6, .18); this.tone('sine', 220, 1760, .6, .25); },
    wind() { this.hiss('bandpass', 260, 1500, 1.3, .7, 0, undefined, .9); this.hiss('bandpass', 1400, 4200, 1, .18); },
    jet() { this.hiss('bandpass', 700, 2600, .75, .55, 0, undefined, .8); this.tone('sawtooth', 150, 420, .5, .08); },
    move() { this.tone('triangle', 620, 680, .05, .18); },
    ok() { this.tone('triangle', 620, 640, .06, .25); this.tone('triangle', 930, 950, .1, .25, this.ctx.currentTime + .06); },
    go() { [523, 659, 784].forEach((f, i) => this.tone('square', f, f, .09, .1, this.ctx.currentTime + i * .08)); },
    win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone('square', f, f, i === 5 ? .5 : .13, .13, this.ctx.currentTime + i * .13)); },
    lose() { [440, 392, 330, 220].forEach((f, i) => this.tone('triangle', f, f * .97, .3, .3, this.ctx.currentTime + i * .22)); }
  },

  // 16 分音符編曲，數字是和 A3 相差的半音，. 是休止
  songs: {
    stage: {
      bpm: 142, bass: [0, 0, -4, -4, -2, -2, -5, -5],
      lead: ['c.c.f.c.a.c.5...', '7.5.3.5.0.......', '8.8.c.8.7.8.3...', '5.7.8.7.5.3.0...',
        'a.a.e.a.7.a.5...', '7.a.c.a.7.5.2...', 'b.b.e.b.7.b.4...', '7.8.b.e.c.b.7...']
    },
    boss: {
      bpm: 164, bass: [0, 0, 1, 1, 0, 0, -2, -4],
      lead: ['0.0.3.0.6.0.5.3.', '0.0.3.0.7.6.5.3.', '1.1.5.1.8.1.7.5.', '1.1.5.1.a.8.7.5.',
        'c.c.f.c.b.c.a.7.', 'c.a.7.6.5.3.0.3.', 'a.a.d.a.8.a.7.5.', '8.7.5.3.8.7.b.e.']
    },
    title: {
      bpm: 104, bass: [0, -4, -2, 3, 0, -4, -2, 0],
      lead: ['7...5...3.5.7...', '8...7...3.......', 'a...8...5.7.8...', '7.......3.5.7...',
        'c...a...7.5.7...', '8...7...3.5.3...', '5...7...2.3.5...', '0...............']
    }
  },
  music(name) { if (this.song !== name) { this.song = name; this.step = 0; this.next = 0; } },
  schedule() {
    if (!this.ready) return;
    const now = this.ctx.currentTime, s = this.songs[this.song];
    if (!s || !Opt.music) { this.next = 0; return; }
    if (this.next < now) this.next = now + .05;
    while (this.next < now + .16) {
      const six = 60 / s.bpm / 4, t = this.next, i = this.step % 16, bar = Math.floor(this.step / 16) % 8, m = this.mus;
      const f = n => 220 * 2 ** (n / 12), full = this.song !== 'title';
      const n = s.lead[bar][i];
      if (n !== '.') { const p = f(parseInt(n, 16)); this.tone('square', p, p, six * 2.2, .13, t, m); this.tone('triangle', p * 2, p * 2, six * 1.6, .1, t, m); }
      const root = f(s.bass[bar]) / 4;
      if (full ? i % 4 !== 1 : i % 8 === 0) this.tone('triangle', root * (i % 4 === 2 ? 2 : 1), root * (i % 4 === 2 ? 2 : 1), six * (full ? 1.5 : 6), .5, t, m);
      if (i % 4 === 2) for (const c of [0, 7, 12]) this.tone('square', root * 4 * 2 ** (c / 12), root * 4 * 2 ** (c / 12), six * .9, .03, t, m);
      if (full) {
        if (i % 8 === 0 || i === 10) this.tone('sine', 150, 42, .14, .8, t, m);
        if (i % 8 === 4) { this.hiss('bandpass', 1900, 1300, .13, .5, t, m); this.tone('triangle', 220, 140, .08, .3, t, m); }
        if (i % 2 === 0) this.hiss('highpass', 8000, 9000, .035, i % 4 === 2 ? .22 : .11, t, m);
      }
      this.step++; this.next += six;
    }
  }
};
