# 聽見，福爾摩沙

十段屬於台灣、正在消失的聲音。每一段是一張唱片，往下捲是照片與故事，最後請你閉上眼睛聽。

## 設計概念

**溝紋就是等高線。** 同一組 96 條線有兩種形態：

- 在首頁是台灣的等高線與海流，十個採集地點標在真實座標上。
- 選了聲音後鬆開成唱片。溝紋的高低來自該段錄音的音量，唱針讀到的位置就是正在播放的時間，所以拖動唱片等於搓盤。

首頁用搪瓷門牌的藍，每段聲音的底色取自它的現場照片。

## 開發

需要 Node 22.12 以上。

```bash
npm install
npm run dev      # 開發伺服器
npm test         # 唱片幾何的單元測試
npm run build    # 型別檢查並輸出到 dist/
npm run assets   # 從 legacy/ 重新產生照片、音量曲線與海岸線
```

上線時請帶入網址，社群分享的預覽圖才會顯示：`SITE_URL=https://你的網域 npm run build`。

`dist/` 是純靜態檔案，每段聲音都有自己的 `sound/<slug>/index.html`，可以直接放到任何靜態主機的網域根目錄。

## 部署

正式站是 `ballchen.cc` 主機上的靜態檔案，由 nginx 提供。更新網站：

```bash
SITE_URL=https://listento.tw npm run build
rsync -rtpz --delete dist/ ballchen.cc:apps/listentotw/site/
```

nginx 設定的原稿在 `deploy/listento.tw.conf`。伺服器上的版本另有 certbot 加入的 HTTPS 設定，不要直接覆蓋。

## 結構

| 路徑 | 內容 |
| --- | --- |
| `src/data/sounds.ts` | 十段聲音的文字、地點、配色 |
| `src/stage/` | WebGL 舞台：溝紋、唱臂、標籤與鏡頭 |
| `src/audio/player.ts` | 播放、淡入淡出、頻譜 |
| `src/pages/` | 首頁的島與唱片頁 |
| `tools/build-assets.mjs` | 素材產生腳本 |
| `legacy/` | 2013 年的原始網站，未更動 |

海岸線資料來自 [taiwan-atlas](https://github.com/dkaoster/taiwan-atlas)，字型為 Chiron GoRound TC。
