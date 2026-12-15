// 單張改圖：拿現有插畫當底圖，只改姿勢（畫風、鏡頭、器材才會一模一樣）。
//   node scripts/edit-art.mjs <底圖.png> <輸出.png> <模型> <提示文字>
// 輔助雙槓撐體就是拿 img/src/assistpullup.png 改出撐起那格，再拿撐起那格改出下放那格（兩格法畫出來畫風不對、人背對機器）。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const [,, src, out, model, ...txt] = process.argv;
const prompt = txt.join(' ');
const body = { contents: [{ parts: [
  { inline_data: { mime_type: 'image/png', data: fs.readFileSync(src).toString('base64') } },
  { text: prompt } ] }],
  generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '3:4' } } };
fs.writeFileSync(out + '.req.json', JSON.stringify(body));
const raw = execFileSync('curl', ['-s', '--max-time', '300', '--cacert', `${process.env.HOME}/.ccr/ca-bundle.crt`,
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
  '-H', 'Content-Type: application/json', '-H', 'X-goog-api-key: proxy-injected', '-X', 'POST', '-d', `@${out}.req.json`],
  { maxBuffer: 1 << 27 }).toString();
const parts = JSON.parse(raw)?.candidates?.[0]?.content?.parts || [];
const p = parts.find(x => x.inlineData?.data || x.inline_data?.data);
if (!p) { console.log('FAIL', raw.slice(0, 300)); process.exit(1); }
fs.writeFileSync(out, Buffer.from(p.inlineData?.data || p.inline_data.data, 'base64'));
console.log('OK', out);
