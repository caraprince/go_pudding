// Copyright 2026 caraprince
// SPDX-License-Identifier: Apache-2.0
'use strict';
// 共用常數與小工具。選單和狀態列用 960×540 的座標；遊戲場景用 VW×VH 的座標，畫的時候縮小 ZOOM 倍。
const W = 960, H = 540;
const ZOOM = .6;                         // 視野：越小看得越遠、角色越小
const VW = W / ZOOM, VH = H / ZOOM;
const GROUND = 420;                      // 路面上緣
const LANE_Y = [470, 620, 825];          // 三條戰線的地面高度：後、中、前
const LANE_S = [0.74, 1, 1.36];           // 越前面越大
const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei","Heiti TC",sans-serif';
const INK = '#160f14';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const easeOut = t => 1 - (1 - t) * (1 - t);
function laneAt(arr, z) {
  z = clamp(z, 0, 2);
  const i = Math.min(1, Math.floor(z));
  return lerp(arr[i], arr[i + 1], z - i);
}
const groundY = z => laneAt(LANE_Y, z);
const laneScale = z => laneAt(LANE_S, z);

// 關鍵影格：frames = [[時間, {屬性}], …]，沒寫到的屬性用 base
function keyframes(base, frames, t) {
  let a = frames[0], b = frames[frames.length - 1];
  if (t <= a[0]) b = a;
  else if (t >= b[0]) a = b;
  else for (let i = 1; i < frames.length; i++) if (t < frames[i][0]) { a = frames[i - 1]; b = frames[i]; break; }
  const u = a === b ? 1 : easeOut((t - a[0]) / (b[0] - a[0])), out = {};
  for (const k in base) out[k] = lerp(k in a[1] ? a[1][k] : base[k], k in b[1] ? b[1][k] : base[k], u);
  return out;
}

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('gopudding.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('gopudding.' + k, JSON.stringify(v)); } catch { /* 無痕模式存不了就算了 */ } }
};

const IMG = {};
function loadImages() {
  return Promise.all(Object.entries(SPRITES).map(([k, url]) => new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => { IMG[k] = i; ok(); };
    i.onerror = no;
    i.src = url;
  })));
}

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function text(g, s, x, y, size, color, o = {}) {
  g.font = `${o.weight || 900} ${size}px ${FONT}`;
  g.textAlign = o.align || 'center';
  g.textBaseline = o.base || 'middle';
  if (o.line) { g.lineJoin = 'round'; g.lineWidth = o.line; g.strokeStyle = o.stroke || INK; g.strokeText(s, x, y); }
  g.fillStyle = color;
  g.fillText(s, x, y);
}
