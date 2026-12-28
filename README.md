# Go!! Pudding!!

香菜布丁的橫向捲軸動作遊戲試玩版：一個主角、一個夜市關卡、三種敵人和一個頭目。支援手把、鍵盤和觸控。

用瀏覽器打開 `index.html` 就能玩，不需要網路。

## 預設操作

| 動作 | 鍵盤 | Xbox 手把 | PS 手把 |
|---|---|---|---|
| 移動 | ← → 或 A D | 左搖桿、十字鍵 | 左搖桿、十字鍵 |
| 閃躲（按住再加方向就會跑動） | O | RT | R2 |
| 換到後排、前排 | Q、E | LB、RB | L1、R1 |
| 輕攻擊 | J | X | □ |
| 重攻擊 | K | Y | △ |
| 跳躍 | 空白鍵 | A | ✕ |
| 香菜魔法 | L | B | ○ |
| 防禦 | I | LT | L2 |
| 焦糖大爆發 | U | 按下右搖桿 | R3 |
| 暫停 | P 或 Esc | Menu | Options |

所有近身招式都甩動身體和頭頂的香菜攻擊。觸控的換線按鈕是右側的 ↑ ↓。招式表在遊戲的「操作說明」，按鍵可以在「按鍵設定」更改。

## 手機全螢幕

- **Android**：點標題畫面右上角的全螢幕按鈕，畫面會自動轉橫。
- **iPhone、iPad**：瀏覽器的限制讓遊戲不能直接全螢幕。用瀏覽器的「分享」→「加入主畫面」，再從主畫面開啟。遊戲裡按全螢幕按鈕也會顯示步驟。
- **嵌在部落格裡**：iPhone、iPad 按全螢幕按鈕會另開完整頁面。

## 修改

原始檔在 `src/`，不要直接改 `index.html`。改好後執行（只需要 Python）：

```powershell
python src/build.py
```

會同時產生 `index.html` 和 `version.json`，兩個要一起推上 GitHub，加到手機主畫面的版本才會知道有更新。

每次發布前，先在 `src/changelog.json` 最前面加一筆版本號、日期和更新內容（每版最多兩條，一條 30 字以內）。版本號從 0.01 開始，每次加 0.01；更早的版本只留日期，不編號。標題畫面左下角的版本和「版本資訊」頁都從這裡來。

| 檔案 | 內容 |
|---|---|
| `src/js/game.js` | 戰鬥規則。最上面的 `HERO`、`MOVES`、`FOES`、`ZONES` 是主角、招式、敵人和關卡的數值 |
| `src/js/art.js` | 主角動作、敵人、夜市背景 |
| `src/js/ui.js` | 場景、狀態列、選單 |
| `src/js/input.js` | 手把、鍵盤、觸控 |
| `src/js/audio.js` | 即時合成的音效和音樂 |
| `src/changelog.json` | 版本號、日期和更新內容 |
| `src/js/update.js` | 自動更新：開啟遊戲或從背景切回來時，比對 `version.json`，有新版就在標題畫面重新載入 |
| `src/js/core.js`、`src/js/main.js` | 共用工具、主迴圈 |
| `src/art/香菜布丁.png` | 主角原圖 |
| `src/art/香菜布丁-遊戲版.png` | 沒有牌子和手的去背圖，給其他用途使用，遊戲不會讀取 |
| `src/art/make_sprites.py` | 把原圖拆成身體和香菜兩層，並去掉牌子和手。換圖時才要重跑，需要 Pillow 和 numpy |
| `manifest.webmanifest`、`icons/` | 加到手機主畫面時的名稱和圖示 |
| `src/blogger-embed.html` | 嵌進 Blogger 的程式碼，放上 GitHub Pages 後才能用 |

## 授權

Copyright 2026 caraprince

- **程式碼**採 [Apache License 2.0](LICENSE) 授權，著作權聲明見 [NOTICE](NOTICE)。
- **香菜布丁角色圖保留所有權利**，不在 Apache 2.0 的範圍內。包括角色造型、`src/art/` 和子資料夾、`icons/` 裡的所有圖片，以及內嵌在 `index.html` 的同一批圖。未經許可不得重製、修改、散布或商用，詳見 [src/art/LICENSE.txt](src/art/LICENSE.txt)。要用這份程式碼做自己的版本，請換成自己的角色圖。

沒有使用第三方程式庫或音檔。
