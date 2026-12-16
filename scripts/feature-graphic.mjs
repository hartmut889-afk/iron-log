// 產生 Google Play 商店的「主題圖片」（Feature graphic，1024×500，不透明）
//
//   node scripts/feature-graphic.mjs
//
// 輸出：store/feature-graphic.png
// 右邊的手機畫面直接拿 store/android/1-day.png（先跑 store-assets.mjs 才會是最新畫面）。
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shot = readFileSync(join(root, 'store/android/1-day.png')).toString('base64');

const html = `<!doctype html><meta charset="utf-8"><style>
  *{margin:0;box-sizing:border-box}
  body{width:1024px;height:500px;overflow:hidden;background:#141412;position:relative;
    font-family:"Noto Sans TC","PingFang TC","WenQuanYi Zen Hei",sans-serif;color:#EDE8DF}
  .glow{position:absolute;right:-120px;top:-160px;width:620px;height:620px;border-radius:50%;
    background:radial-gradient(circle,rgba(229,164,76,.22),rgba(229,164,76,0) 65%)}
  .txt{position:absolute;left:72px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:18px}
  .mark{display:flex;align-items:center;gap:7px;height:40px}
  .mark i{display:block;background:#E5A44C;border-radius:6px}
  h1{font-size:92px;font-weight:800;letter-spacing:.06em;line-height:1}
  h2{font-size:34px;font-weight:600;color:#E5A44C;letter-spacing:.04em}
  p{font-size:24px;color:#A8A196;letter-spacing:.12em}
  .phone{position:absolute;right:70px;top:46px;width:300px;border-radius:38px;overflow:hidden;
    border:7px solid #2A2723;box-shadow:0 30px 70px rgba(0,0,0,.55);transform:rotate(-4deg)}
  .phone img{display:block;width:100%}
</style>
<div class="glow"></div>
<div class="txt">
  <div class="mark"><i style="width:10px;height:22px;opacity:.55"></i><i style="width:14px;height:40px"></i>
    <i style="width:64px;height:14px"></i><i style="width:14px;height:40px"></i><i style="width:10px;height:22px;opacity:.55"></i></div>
  <h1>鐵日誌</h1>
  <h2>健身課表與重訓紀錄</h2>
  <p>排課表 · 記重量 · 看進步</p>
</div>
<div class="phone"><img src="data:image/png;base64,${shot}"></div>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.waitForTimeout(300);
await page.screenshot({ path: join(root, 'store/feature-graphic.png') });
await browser.close();
console.log('store/feature-graphic.png');
