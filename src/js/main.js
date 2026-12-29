// Copyright 2026 caraprince
// SPDX-License-Identifier: Apache-2.0
'use strict';
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d', { alpha: false });

function resize() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = W * s + 'px'; canvas.style.height = H * s + 'px';
  const k = clamp(s * (devicePixelRatio || 1), 1, 2.5);       // 太高解析度只會變慢，看不出差別
  canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
  Bg.build(k * ZOOM);
}
const toGame = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };

function pause(msg) { if (G.mode === 'play' && !Menu.top) { Menu.open('pause'); Menu.top.msg = msg; Sound.play('move'); } }

function step() {                                             // 1/60 秒
  if (Menu.top) {
    Menu.step();
    if (G.mode === 'title') { Update.apply(); G.time++; G.hero.age++; }
    else if (G.mode === 'win' || G.mode === 'lose') stepGame();
  } else if (G.mode === 'play' && Input.pressed.pause) pause();
  else {
    stepGame();
    if (G.mode === 'win' && G.endT > 150) Menu.open('win');
    if (G.mode === 'lose' && G.endT > 80) Menu.open('lose');
  }
  Input.clear();
}

function render() {
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  if (G.mode === 'title') {
    ctx.save(); ctx.scale(ZOOM, ZOOM); Bg.draw(ctx, G.time * .5, G.time); ctx.restore(); ctx.drawImage(Bg.layers.vig.c, 0, 0, W, H);
    ctx.save(); ctx.translate(710, 478); ctx.fillStyle = 'rgba(12,4,22,.45)'; ctx.beginPath(); ctx.ellipse(0, 0, 150, 22, 0, 0, 7); ctx.fill();
    ctx.scale(2.5, 2.5); drawHero(ctx, G.hero); ctx.restore();
  } else { drawWorld(ctx); drawHud(ctx); if (!Menu.top) drawTouch(ctx); }
  Menu.draw(ctx);
}

let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  acc += Math.min(100, now - last); last = now;
  Input.poll();
  let n = 0;
  while (acc >= 1000 / 60 - .5 && n++ < 5) { step(); acc = Math.max(0, acc - 1000 / 60); }
  if (n > 5) acc = 0;
  render();
}

loadImages().then(() => {
  IMG.body = canvasOf(IMG.pudding, IMG.caramel);             // 平常不分開畫，省時間
  resize(); addEventListener('resize', resize);
  Input.init(canvas, toGame);
  Input.onPadLost = () => pause('手把斷線了，重新接上後按一下按鈕');
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Sound.sleep(); } else Sound.wake(); });
  addEventListener('pageshow', e => { if (e.persisted) Sound.wake(); });
  toTitle();
  Update.init();
  document.getElementById('load').remove();
  requestAnimationFrame(t => { last = t; frame(t); });
}).catch(() => { document.getElementById('load').textContent = '圖片載入失敗，請重新整理'; });
