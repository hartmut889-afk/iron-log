// 生「動圖」用的起始／結束姿勢圖：img/motion/src/<id>-a.png、<id>-b.png
//   GEMINI_API_KEY=... node scripts/gen-motion-art.mjs [動作id ...] [--only=a|b]
//
// 做法：拿現有的動作插畫（img/src/<id>.png）當底圖，請 Gemini「只改姿勢」。
// 兩張都從同一張底圖改出來，鏡頭角度、人物、器材、背景才會一模一樣，
// 淡入淡出時看起來才像同一個人在動，而不是兩張不相干的圖在切換。
// from:'keep' 代表直接沿用原圖當這一格（原圖本來就是那個姿勢）。
// 生完再跑 node scripts/optimize-art.mjs 的同一套方式轉 WebP（見檔尾）。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KEY = process.env.GEMINI_API_KEY || 'proxy-injected';
const MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-3-pro-image';
const OUT = 'img/motion/src';
const TMP = '/tmp/gemmotion';
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const KEEP = `KEEP EVERYTHING ELSE PIXEL-IDENTICAL to the attached image: the same camera angle and distance,
the same framing and figure scale, the same position of the figure in the frame, the same equipment (same bench /
machine / barbell and plates, unchanged and in the same place), the same translucent brass anatomical style,
the same glowing target muscle, the same flat charcoal background. The head stays a smooth featureless form.
This image will be cross-faded with another edit of the SAME source, so anything other than the described limb
movement must not move at all. No text, no arrows, no extra people, no extra limbs.`;

const SET = {
  bench: {
    // 原圖是推到一半、手臂已接近伸直；試過兩次請它改成完全鎖死，模型都幾乎不動，
    // 直接沿用原圖當上方位置，配上「槓碰胸」那一格，動作幅度就很明顯了。
    a: 'keep',
    b: `Change ONLY the arms and the barbell: the barbell is now lowered all the way DOWN so it lightly touches
the mid-chest, elbows bent and pointing down below the bench level at about 45 degrees from the torso. The bar is
clearly much lower than in the attached image, resting just above the chest.`,
  },
  squat: {
    a: `Change the pose to the TOP of the squat: the athlete STANDS UP TALL — knees and hips straight, legs
vertical, torso upright, barbell still on the upper back held by both hands. THE FEET ARE THE ANCHOR: both feet
stay planted on exactly the same spot of the ground as in the attached image, same size and position in the frame.
The body rises upward from the feet, so the hips, shoulders, head and barbell all move UP in the frame (the barbell
ends up in the upper fifth of the picture). Keep the same camera angle, scale, style and background.`,
    b: 'keep',
  },
  latpulldown: {
    a: `Change ONLY the arms and the bar: both arms are now reaching STRAIGHT UP overhead, elbows almost fully
straight, hands still gripping the same wide bar, which is now high above the head near the top of the frame.
The cable above the bar is shorter accordingly. The torso, seat, thigh pad and machine do not move.`,
    b: 'keep',
  },
};

function b64(p) { return fs.readFileSync(p).toString('base64'); }
function mimeOf(p) {
  const head = fs.readFileSync(p).subarray(0, 3);
  return head[0] === 0xff && head[1] === 0xd8 ? 'image/jpeg' : 'image/png';
}
function call(body, tag) {
  const bodyFile = path.join(TMP, `req-${tag}.json`);
  fs.writeFileSync(bodyFile, JSON.stringify(body));
  const args = [
    '-s', '--max-time', '300',
    '--cacert', `${process.env.HOME}/.ccr/ca-bundle.crt`,
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    '-H', 'Content-Type: application/json',
    '-H', `X-goog-api-key: ${KEY}`,
    '-X', 'POST', '-d', `@${bodyFile}`,
  ];
  const raw = execFileSync('curl', args, { maxBuffer: 1024 * 1024 * 128 }).toString();
  fs.writeFileSync(path.join(TMP, `res-${tag}.json`), raw);
  return JSON.parse(raw);
}
function imageFrom(res) {
  const parts = res?.candidates?.[0]?.content?.parts || [];
  const p = parts.find(x => x.inlineData?.data || x.inline_data?.data);
  return p ? (p.inlineData?.data || p.inline_data.data) : null;
}

const args = process.argv.slice(2);
const onlyFrame = (args.find(a => a.startsWith('--only=')) || '').slice(7);
const ids = args.filter(a => !a.startsWith('--'));
for (const [id, frames] of Object.entries(SET)) {
  if (ids.length && !ids.includes(id)) continue;
  const srcImg = `img/src/${id}.png`;
  for (const f of ['a', 'b']) {
    if (onlyFrame && onlyFrame !== f) continue;
    const dest = path.join(OUT, `${id}-${f}.png`);
    if (frames[f] === 'keep') { fs.copyFileSync(srcImg, dest); console.log(`KEEP ${dest}`); continue; }
    const body = {
      contents: [{ parts: [
        { inline_data: { mime_type: mimeOf(srcImg), data: b64(srcImg) } },
        { text: `Edit the attached illustration.\n\n${frames[f]}\n\n${KEEP}` },
      ] }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '3:4' } },
    };
    try {
      const res = call(body, `${id}-${f}`);
      const data = imageFrom(res);
      if (!data) throw new Error(res.error?.message || 'no image part in response');
      fs.writeFileSync(dest, Buffer.from(data, 'base64'));
      console.log(`OK   ${dest}`);
    } catch (e) { console.log(`FAIL ${id}-${f}: ${e.message}`); }
  }
}
