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
const OUT = process.env.MOTION_OUT || 'img/motion/src';
const TMP = '/tmp/gemmotion';
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const KEEP = `THE POSE MUST VISIBLY CHANGE — returning an image that looks the same as the attached one is a failure.
Redraw the SAME scene at a DIFFERENT MOMENT of the movement, as described above. Keep the same camera angle and
distance, the same figure scale and position of the feet/seat in the frame, the same equipment, the same translucent
brass anatomical style with the glowing target muscle, and the same flat charcoal background, so the two frames can be
cross-faded like an animation. The head stays a smooth featureless form. No text, no arrows, no extra people or limbs.`;

const SET = {
  bench: {
    // 上方那格：gemini-3-pro-image 改不動，要用
    //   BENCH_TOP=1 GEMINI_IMAGE_MODEL=gemini-3.1-flash-image node scripts/gen-motion-art.mjs bench --only=a
    // 不帶 BENCH_TOP 則沿用原圖（推到一半的位置）。其他動作改不動時也可以換這個模型試。
    a: process.env.BENCH_TOP ? `Change ONLY the arms and the barbell: this is the LOCKOUT at the top of the press. Both arms are
COMPLETELY STRAIGHT, pointing vertically up from the shoulders, elbows fully extended. The barbell is clearly HIGHER
in the frame than in the attached image.` : 'keep',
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
  // ── 第二批：8 個熱門動作 ──────────────────────────────
  deadlift: {
    a: `Change the pose to the START of the deadlift: the barbell now rests ON THE FLOOR in front of the shins,
plates touching the ground. The athlete is hinged down to it — hips pushed back and lowered, knees bent, back flat
and straight at about 45 degrees, arms hanging straight down gripping the bar just outside the knees, head in line
with the spine. The feet stay on exactly the same spot of the ground; the body lowers toward them.`,
    b: 'keep',
  },
  ohp: {
    a: `Change ONLY the arms and the barbell: the barbell now rests at the FRONT OF THE SHOULDERS, at collarbone
height just under the chin, elbows bent and pointing down and slightly forward, forearms vertical, hands gripping
the bar just outside the shoulders. The bar is clearly much lower than in the attached image. Legs and torso do not move.`,
    b: 'keep',
  },
  // 槓鈴划船：從原圖改，AI 試了 6 次都幾乎不動。實際做法（腳本外手動三步）：
  //   1. 只用文字＋STYLE 生「拉到腹部」的姿勢（gemini-3.1-flash-image），畫風會跑掉
  //   2. 把那張「換回原圖畫風、姿勢不動」：圖1=新姿勢、圖2=img/src/row.png 當畫風參考（gemini-3-pro-image）→ b
  //   3. 再把 b 改成「手垂下」→ a
  // 規則：任何新生的圖都必須對齊現有插畫畫風，不能直接用畫風不同的圖（使用者明確要求）。
  row: {
    a: 'keep',
    // 第一版幅度太小（使用者：完全看不出來在動），要寫出槓的具體位置和手肘角度
    b: `Change ONLY the arms and the barbell: this is the TOP of the row. The barbell has been PULLED UP all the way
until it TOUCHES THE BELLY just below the ribs. The elbows are sharply bent at about 90 degrees and driven far back and
UP, pointing behind the torso, higher than the back. The forearms hang vertically under the bar. The bar has travelled
a long way: it is now roughly at the height of the hips, much higher than the knees where it hangs in the attached
image. The torso stays hinged forward at the same angle and the legs do not move.`,
  },

  // 引體向上、腿推：試了三次，AI 交回的圖幾乎沒變，先不上動圖（維持靜態圖）。
  pullup: {
    a: `Change the pose to a DEAD HANG at the bottom of the pull-up: the hands keep gripping the bar at exactly the
same spot, but both arms are now COMPLETELY STRAIGHT, so the whole body hangs LOWER in the frame — the head is well
below the bar, about an arm's length beneath it. The legs keep the same crossed shape, just lower.`,
    b: 'keep',
  },
  bbcurl: {
    a: 'keep',
    b: `Change ONLY the forearms and the barbell: the athlete has now CURLED the barbell UP to the top — elbows stay
pinned at the sides of the torso, forearms bent up so the bar is at upper chest height in front of the shoulders,
palms facing up and back. The bar is clearly much higher than in the attached image. The rest of the body does not move.`,
  },
  legpress: {
    a: 'keep',
    b: `Change ONLY the legs and the sled: the athlete has now PRESSED the sled platform UP AND AWAY — both legs are
almost straight (knees not locked), feet still flat on the platform, and the platform with its carriage has slid
further up along its angled rails, accordingly. The seat, back, head and arms do not move.`,
  },
  lateral: {
    a: `Change ONLY the arms: both arms now HANG DOWN at the sides of the body, a dumbbell in each hand resting
beside the outer thighs, elbows with a soft bend, palms facing the body. The rest of the body does not move.`,
    b: 'keep',
  },
  pushdown: {
    // 握法一定要寫清楚：沒寫時 AI 會畫成反握（像彎舉），使用者指出是錯的。
    // 正握的樣子（使用者拍照示範）：上方（槓在胸前）從正面看到「手心＋彎起的手指」，壓到底看到「手背＋指節」。
    // 原本的靜態圖（壓到底）畫成看到手指＝錯，所以 b 修成手背朝前（也同步修了 img/src/pushdown.png）；a 的手也重畫成看到手心（拿使用者的照片當手勢參考圖一起送）。
    // 修法：把右手裁成小圖放大、單獨請 AI 重畫成手背朝前，貼回；左手用同一張鏡像貼回，邊緣羽化。
    a: `Change ONLY the forearms and the bar: the elbows stay pinned at the sides of the torso, but the forearms
are now bent UP so the bar is at lower-chest height, elbows at about 90 degrees. The bar is clearly much higher
than in the attached image, and the cable from the bar to the high pulley is shorter accordingly.
GRIP — this is critical: an OVERHAND (pronated) grip, EXACTLY the same grip as in the attached image. The backs of the
hands and the knuckles face the viewer, the palms face down toward the floor and away from the viewer, wrists straight,
fingers wrapped over the top of the bar. It must NOT look like a curl: no palms facing up or toward the viewer.
The rest of the body and the machine do not move.`,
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
