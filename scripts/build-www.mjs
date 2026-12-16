// 把 App 要用到的檔案複製到 www/，給 Capacitor 包進 Android／iOS App。
//
//   npm run build
//
// 網頁版（GitHub Pages）直接用根目錄的檔案，不受影響。
// www/ 是每次重新產生的，不要手動改裡面的東西，也不用 commit。
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');

// App 真正需要的檔案；原始大圖（img/src）、腳本、商店素材都不放進去，App 才不會太大
const FILES = ['index.html', 'sw.js', 'manifest.webmanifest', 'privacy.html', 'support.html', 'delete-data.html'];
const DIRS = ['icons', 'img'];
const SKIP = [join(root, 'img', 'src'), join(root, 'img', 'motion', 'src')];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of FILES) if (existsSync(join(root, f))) cpSync(join(root, f), join(out, f));
for (const d of DIRS) {
  if (!existsSync(join(root, d))) continue;
  cpSync(join(root, d), join(out, d), { recursive: true, filter: src => !SKIP.some(s => src.startsWith(s)) });
}
console.log('已產生 www/');
