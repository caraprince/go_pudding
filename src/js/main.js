// Copyright 2026 caraprince
// SPDX-License-Identifier: Apache-2.0
'use strict';
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d', { alpha: false });

let viewW = 0, viewH = 0;
function resize() {
  viewW = innerWidth; viewH = innerHeight;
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

// iOS 只把手把訊號交給有焦點的網頁，而且焦點只能靠手指點回來（剛打開、轉向後都可能沒有）。
// 點完還要 2、3 秒才接得上。網頁不會知道有沒有手把，所以 6 秒沒接上就當作用觸控玩，提示自己消失。
let padWaitEnd = 0;
function drawPadHint() {
  if (!Device.ios) return;
  const now = performance.now(), focus = document.hasFocus();
  if (!focus) padWaitEnd = now + 6000;
  if (focus && (Input.padId !== null || now > padWaitEnd)) { padWaitEnd = 0; return; }
  ctx.fillStyle = 'rgba(18,8,28,.88)'; rr(ctx, W / 2 - 190, 8, 380, 42, 21); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffcf5a'; ctx.stroke();
  text(ctx, focus ? '手把連線中…' : '用手把玩：先點一下畫面', W / 2, 30, 22, '#ffcf5a', { line: 4 });
}

function render() {
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  if (G.mode === 'title') {
    ctx.save(); ctx.scale(ZOOM, ZOOM); Bg.draw(ctx, G.time * .5, G.time); ctx.restore(); ctx.drawImage(Bg.layers.vig.c, 0, 0, W, H);
    ctx.save(); ctx.translate(710, 478); ctx.fillStyle = 'rgba(12,4,22,.45)'; ctx.beginPath(); ctx.ellipse(0, 0, 150, 22, 0, 0, 7); ctx.fill();
    ctx.scale(2.5, 2.5); drawHero(ctx, G.hero); ctx.restore();
  } else { drawWorld(ctx); drawHud(ctx); if (!Menu.top) drawTouch(ctx); }
  Menu.draw(ctx);
  drawPadHint();
}

let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  acc += Math.min(100, now - last); last = now;
  if (innerWidth !== viewW || innerHeight !== viewH) resize();   // iPhone 從主畫面打開時，正確尺寸可能晚一步才到，而且不一定有 resize 事件
  Input.poll();
  let n = 0;
  while (acc >= 1000 / 60 - .5 && n++ < 5) { step(); acc = Math.max(0, acc - 1000 / 60); }
  if (n > 5) acc = 0;
  render();
}

loadImages().then(() => {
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
