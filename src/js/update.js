// Copyright 2026 caraprince
// SPDX-License-Identifier: Apache-2.0
'use strict';
// 自動更新。加到 iPhone 主畫面的版本會從背景恢復舊頁面，或沿用快取裡的舊檔，所以自己比對版本。
const BUILD = '{{build}}';
const Update = {
  next: null, busy: false,
  init() {
    if (!/^https?:$/.test(location.protocol)) return;             // 直接打開電腦上的檔案時不用檢查
    this.check();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.check(); });
    addEventListener('pageshow', e => { if (e.persisted) this.check(); });
    setInterval(() => { if (!document.hidden) this.check(); }, 10 * 60 * 1000);
  },
  async check() {
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      const v = r.ok && (await r.json()).build;
      this.next = v && v !== BUILD ? v : null;
      if (this.next && Menu.top?.name === 'pause') Menu.top.msg = '有新版本，回標題就會自動更新';
    } catch { /* 沒有網路就繼續玩手上的版本 */ }
  },
  async apply() {                                                // 只在標題畫面更新，不打斷遊戲
    const v = this.next;
    if (!v || this.busy || Input.capture) return;
    if (new URLSearchParams(location.search).get('v') === v && performance.now() < 60000) return;   // 剛試過這一版但伺服器還沒換好，隔一分鐘再試
    this.next = null;
    this.busy = true;
    try { await fetch(location.pathname, { cache: 'reload' }); } catch { this.busy = false; return; }   // 順便換掉快取裡的舊檔
    location.replace(location.pathname + '?v=' + v + '&t=' + Date.now());
  }
};
