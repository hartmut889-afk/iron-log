// 產生上架商店用的圖示與截圖（App Store 與 Google Play）
//
//   node scripts/store-assets.mjs
//
// 輸出到 store/：
//   icon-1024.png            App Store 圖示（1024×1024，不透明）
//   icon-512-play.png        Google Play 圖示（512×512）
//   ios/*.png                iPhone 6.9 吋截圖（1290×2796），共 6 張
//   android/*.png            Google Play 手機截圖（1080×1920，9:16）
//
// 截圖用的是示範資料，只存在這個腳本開的瀏覽器裡，不會動到任何人的真實紀錄。
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, normalize } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'store');

// 用本機小伺服器開 App（直接開檔案的話，分享圖的畫布會被瀏覽器擋住不能輸出）
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^([.][.][/\\])+/, '');
  const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
  if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const appUrl = `http://127.0.0.1:${server.address().port}/index.html`;

// 每組尺寸：CSS 寬高 × 3 倍像素密度
const SIZES = [
  { dir: 'ios', width: 430, height: 932 },     // → 1290×2796
  { dir: 'android', width: 360, height: 640 }, // → 1080×1920
];

// 在 App 裡塞進「練了一陣子」的示範資料
function seedDemo() {
  /* global S, cloneEntry, iso, save */
  const today = new Date();
  const day = n => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d); };
  const base = { bench: 60, inclinedb: 22, ohp: 40, lateral: 8, pushdown: 25,
    deadlift: 110, pullup: 0, row: 60, facepull: 20, bbcurl: 30,
    squat: 90, rdl: 80, legpress: 140, lunge: 20, calfraise: 60, plank: 0 };
  S.days = {};
  // 過去 5 週，推／拉／腿輪流，一週練 4 天
  const plan = [0, 1, 2, 0, 1, 2];
  let p = 0;
  for (let n = -35; n <= 0; n++) {
    const wd = new Date(today); wd.setDate(wd.getDate() + n);
    if (![1, 2, 4, 6].includes(wd.getDay()) && n !== 0) continue;
    const t = S.templates[n === 0 ? 0 : plan[p++ % plan.length]];
    const prog = 1 + (n + 35) / 35 * 0.08; // 慢慢進步
    const entries = t.entries.map(cloneEntry).map(en => {
      const w = base[en.ex] ? Math.round(base[en.ex] * prog / 2.5) * 2.5 : null;
      en.sets.forEach((s, i) => {
        s.w = w;
        if (n < 0 || i < 2) { s.aw = w; s.ar = s.r; s.ok = true; }
      });
      return en;
    });
    S.days[day(n)] = { entries };
  }
  // 往後幾天先排好課表，月曆比較好看
  [2, 3, 5].forEach((n, i) => { S.days[day(n)] = { entries: S.templates[i].entries.map(cloneEntry) }; });
  S.body = [];
  for (let n = -56; n <= 0; n += 4) {
    const k = (n + 56) / 56;
    S.body.push({ d: day(n), w: Math.round((76.5 - k * 2.6 + Math.sin(n) * 0.3) * 10) / 10,
      f: Math.round((19.8 - k * 1.9 + Math.cos(n) * 0.2) * 10) / 10 });
  }
  save();
}

const shots = [
  { name: '1-day', go: async () => {} },
  { name: '2-calendar', go: async p => { await p.click('#monthLbl'); } },
  { name: '3-exercise', go: async p => { await p.evaluate(() => openIntro('bench')); } },
  { name: '4-share', go: async p => { await p.evaluate(() => openShare(iso(new Date()))); } },
  { name: '5-records', go: async p => { await p.evaluate(() => { menuPage = 'rec'; openSettings(); }); } },
  { name: '6-body', go: async p => { await p.evaluate(() => { menuPage = 'body'; openSettings(); }); } },
];

const browser = await chromium.launch();
try {
  // 圖示
  mkdirSync(out, { recursive: true });
  const svg = readFileSync(join(root, 'icons/store-icon.svg'), 'utf8');
  for (const [file, size] of [['icon-1024.png', 1024], ['icon-512-play.png', 512]]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
    await page.screenshot({ path: join(out, file), omitBackground: false });
    await page.close();
  }
  // 截圖
  for (const s of SIZES) {
    mkdirSync(join(out, s.dir), { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height },
      deviceScaleFactor: 3, colorScheme: 'dark', isMobile: true, hasTouch: true, locale: 'zh-TW' });
    const page = await ctx.newPage();
    await page.goto(appUrl);
    await page.evaluate(seedDemo);
    for (const shot of shots) {
      await page.reload();
      await page.waitForTimeout(400);
      await shot.go(page);
      await page.waitForTimeout(1500); // 等動畫、插畫與分享圖產生
      await page.screenshot({ path: join(out, s.dir, shot.name + '.png') });
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log('完成：store/ 底下的圖示與截圖');
