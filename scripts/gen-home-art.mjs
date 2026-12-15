// 居家動作（自重＋彈力帶）的插畫與動圖：一次請 AI 畫「左右兩格連續動作」再切開。
//   node scripts/gen-home-art.mjs [動作id ...]
//
// 為什麼畫兩格：分開兩次生圖，鏡頭、人物大小、器材位置常常對不上，淡入淡出就像兩張不相干的圖。
// 同一張圖裡左右各畫一格，兩格天生就對齊（專案經驗，見 gen-motion-art.mjs）。
// 畫風：附一張現有插畫（img/src/<ref>.png）當畫風基準，並沿用 gen-exercise-art.mjs 的 STYLE 文字。
// 產出：img/motion/src/<id>-a.png、<id>-b.png（左右兩格）、img/src/<id>.png（靜態圖＝用力那格），
//       之後用 PIL 轉成 img/<id>.webp、img/motion/<id>-a/b.webp（見檔尾）。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KEY = process.env.GEMINI_API_KEY || 'proxy-injected';   // 環境代理會換成真的金鑰
const MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-3-pro-image';
const TMP = '/tmp/gemhome';
fs.mkdirSync(TMP, { recursive: true });
fs.mkdirSync('img/motion/src', { recursive: true });

// 直接從 gen-exercise-art.mjs 取 STYLE，兩邊畫風規則永遠一致
const STYLE = fs.readFileSync('scripts/gen-exercise-art.mjs', 'utf8').match(/const STYLE = `([\s\S]*?)`;/)[1];

const BAND = `The resistance band is a long flat elastic exercise band, drawn in dark graphite grey (#5C5347) like the
other equipment in the set, clearly visible and visibly STRETCHED TAUT under tension between its anchor points.`;

// still: 靜態圖用哪一格（a=左、b=右）
const SET = {
  bwsquat: { ref: 'squat', still: 'b', view: 'three-quarter view from the front-left, IDENTICAL camera in both panels',
    what: 'a BODYWEIGHT SQUAT with NO barbell and NO weights, feet shoulder-width apart. The FEET stay on exactly the same spot and the figure is drawn at exactly the same scale in both panels',
    a: 'standing tall, knees and hips straight, both arms already extended straight forward at shoulder height',
    b: 'at the BOTTOM of the squat: hips pushed back and down until the thighs are parallel to the floor, knees over the toes, arms still extended straight forward. The head is clearly LOWER in the panel than in the left panel',
    muscle: 'the quadriceps on the front of the thighs and the glutes' },
  glutebridge: { ref: 'hipthrust', still: 'b', view: 'side view',
    what: 'a GLUTE BRIDGE lying on the back on the floor (no bench, no barbell), knees bent at about 90 degrees, feet flat on the floor near the hips, arms resting flat on the floor beside the body. The head, shoulders and feet stay on exactly the same spots in both panels',
    a: 'the hips and lower back are RESTING FLAT ON THE FLOOR: the buttocks touch the ground, the torso lies flat',
    b: 'the hips are driven HIGH UP so the shoulders, hips and knees form one straight diagonal line; only the upper back and the feet touch the floor; there is a large gap between the buttocks and the floor',
    muscle: 'the glutes (gluteus maximus)' },
  kneepushup: { ref: 'pushup', still: 'b', view: 'side view',
    what: 'a KNEE PUSH-UP (modified push-up): BOTH KNEES REST ON THE FLOOR, the lower legs are bent up behind with the feet lifted in the air and crossed at the ankles; the body forms a straight line from the knees through the hips to the head; hands slightly wider than the shoulders. The knees and hands stay on exactly the same spots in both panels',
    a: 'arms fully STRAIGHT, chest high above the floor',
    b: 'elbows deeply bent, the chest lowered until it nearly touches the floor, clearly much lower than in the left panel',
    muscle: 'the pectoral (chest) muscles' },
  diamondpushup: { ref: 'pushup', still: 'b', view: 'side view',
    what: 'a CLOSE-GRIP (DIAMOND) PUSH-UP on the toes: BOTH HANDS ARE TOUCHING EACH OTHER directly under the middle of the chest, index fingers and thumbs forming a diamond shape (the two hands overlap at the centre line of the body, NOT shoulder-width apart); the elbows stay tucked tight against the ribs. Hands and feet stay on exactly the same spots in both panels',
    a: 'arms fully STRAIGHT, body high in a straight plank line',
    b: 'elbows bent and pointing straight back along the ribs, the chest lowered down to just above the hands, clearly much lower than in the left panel',
    muscle: 'the triceps on the back of the upper arms' },
  benchdip: { ref: 'dips', still: 'b', view: 'side view',
    what: 'a BENCH DIP: the hands grip the front edge of a low flat box-shaped bench BEHIND the body, fingers forward, legs extended forward with the heels on the floor',
    a: 'arms straight, hips raised just in front of the bench edge',
    b: 'elbows bent to about 90 degrees pointing straight back, hips lowered down in front of the bench',
    muscle: 'the triceps on the back of the upper arms' },
  superman: { ref: 'plank', still: 'b', view: 'side view',
    what: 'a SUPERMAN exercise lying face down (prone) on the floor, arms reaching straight forward past the head',
    a: 'the whole body relaxed flat on the floor',
    b: 'the arms, chest and legs all lifted a little off the floor at the same time, body slightly arched like flying',
    muscle: 'the lower back muscles (erector spinae) and the glutes' },
  crunch: { ref: 'pushup', still: 'b', view: 'pure side view, the athlete lies horizontally across the panel with the head on the left',
    what: 'a floor CRUNCH lying FLAT ON THE BACK on the floor, knees bent at 90 degrees, feet flat on the floor, fingertips lightly touching the sides of the head with the elbows out. The hips and feet stay on exactly the same spots in both panels',
    a: 'the head and shoulders lie flat on the floor, the whole back is on the floor',
    b: 'the head and shoulder blades are curled up about 30 degrees off the floor toward the knees, the lower back stays on the floor (NOT a full sit-up)',
    muscle: 'the rectus abdominis (six-pack abs)' },
  mountainclimber: { ref: 'pushup', still: 'b', view: 'side view',
    what: 'a MOUNTAIN CLIMBER in a high plank on straight arms, hands under the shoulders',
    a: 'both legs extended straight back, body in a straight line',
    b: 'the right knee driven forward up toward the chest, the left leg stays extended back',
    muscle: 'the abdominal muscles' },
  bandrow: { ref: 'cablerow', still: 'b', view: 'side view',
    what: `a SEATED BAND ROW sitting on the floor with the legs extended straight forward, torso upright, a resistance band looped around the soles of both feet and held in both hands. ${BAND}`,
    a: 'arms extended straight forward toward the feet',
    b: 'the band pulled back to the belly, elbows driven back past the torso, shoulder blades squeezed',
    muscle: 'the latissimus dorsi and the mid-back' },
  bandpress: { ref: 'chestpress', still: 'b', view: 'side view',
    what: `a STANDING BAND CHEST PRESS: the resistance band runs horizontally AROUND THE UPPER BACK at armpit height, and each hand holds one end of it in front of the body; the band never touches the floor. Feet stay on the same spot in both panels. ${BAND}`,
    a: 'hands beside the chest, elbows bent and pointing back',
    b: 'both arms pushed straight forward at chest height, the two band ends stretched from the back around the sides of the torso to the hands',
    muscle: 'the pectoral (chest) muscles' },
  bandohp: { ref: 'ohp', still: 'b', view: 'front view',
    what: `a STANDING BAND OVERHEAD PRESS: both feet stand on the middle of a resistance band and each hand holds one end. ${BAND}`,
    a: 'hands at shoulder height, elbows bent below the hands',
    b: 'both arms pressed straight up overhead',
    muscle: 'the deltoids (shoulders)' },
  bandlateral: { ref: 'lateral', still: 'b', view: 'front view',
    what: `a STANDING BAND LATERAL RAISE: both feet stand on the middle of a resistance band and each hand holds one end. ${BAND}`,
    a: 'arms hanging straight down at the sides',
    b: 'both arms raised out to the sides up to shoulder height, elbows slightly bent',
    muscle: 'the side (lateral) deltoids' },
  bandcurl: { ref: 'dbcurl', still: 'b', view: 'front view',
    what: `a STANDING BAND BICEPS CURL: both feet stand on the middle of a resistance band, each hand holds one end with palms facing forward. ${BAND}`,
    a: 'arms hanging straight down, elbows by the sides',
    b: 'both forearms curled up so the hands are at shoulder height, upper arms still by the sides',
    muscle: 'the biceps' },
  bandtri: { ref: 'ohtri', still: 'b', view: 'side view',
    what: `a STANDING BAND OVERHEAD TRICEPS EXTENSION: one foot stands on one end of a resistance band, which runs up behind the back to both hands held behind the head. ${BAND}`,
    a: 'elbows bent and pointing up beside the ears, hands behind the head',
    b: 'both arms extended straight up overhead, upper arms still beside the ears',
    muscle: 'the triceps on the back of the upper arms' },
  bandpullapart: { ref: 'reardelt', still: 'b', view: 'three-quarter view from the back-left, so both the arms and the upper back are visible',
    what: `a STANDING BAND PULL-APART: standing upright, both hands hold one resistance band with straight arms at shoulder height. Feet stay on the same spot in both panels. ${BAND}`,
    a: 'both arms point STRAIGHT FORWARD in front of the chest, hands only shoulder-width apart, the band short between them',
    b: 'both arms spread WIDE OUT TO THE SIDES in a T shape, the band stretched long across the front of the chest, shoulder blades squeezed together',
    muscle: 'the rear deltoids and the upper back between the shoulder blades' },
  // 不是居家動作，但同樣用兩格法：附輔助引體向上（同一台機器）＋雙槓撐體當畫風與器材基準
  // 使用者 12-15：先查真實示範（StrengthLog、Fitwill：跪在踏板、面向機器、握兩側平行握把、手臂打直→彎到上臂水平）。
  // 畫風一律比照大部分動作用的 dips 那種 3D 光澤半透明風；側面看才看得到「面向機器」、手肘角度和踏板。
  assistdip: { ref: ['dips'], still: 'b', view: 'pure SIDE VIEW (profile) from the athlete\'s left side, IDENTICAL camera in both panels',
    what: 'an ASSISTED DIP on a GRAVITRON-STYLE assisted dip/chin machine. The machine (dark graphite grey, smooth 3D render) stands on the RIGHT side of each panel: a tall upright frame with a visible rectangular weight stack and pull-up handles at the top. The athlete FACES THE MACHINE (faces RIGHT, toward the machine column). Both KNEES rest on the machine\'s padded knee platform, which sticks out from the machine toward the left; the lower legs are bent up behind, feet together. Both hands grip the machine\'s two PARALLEL DIP HANDLES, which stick out horizontally from the machine toward the athlete, one on each side of the body, palms facing inward. The knees on the pad and the hands on the handles stay on exactly the same spots in both panels',
    a: 'TOP position: both arms fully STRAIGHT and locked, pointing straight down from the shoulders to the handles, torso upright with a very slight forward lean, shoulders pressed down',
    b: 'BOTTOM position: elbows bent to about 90 degrees and pointing straight BACK (toward the left), the upper arms are horizontal, torso leaning slightly forward; the shoulders, head, hips, knees AND the knee platform are all clearly LOWER in the panel than in the left panel (the platform moves down with the knees)',
    muscle: 'the pectoral (chest) muscles and the triceps' },
  // 輔助引體向上：使用者 12-15 要求改回大部分動作的畫風（dips 那種），姿勢比照原圖（從背後、跪在踏板上）
  assistpullup: { ref: ['dips'], still: 'b', view: 'seen from BEHIND and slightly to the left (three-quarter rear view), IDENTICAL camera in both panels',
    what: 'an ASSISTED PULL-UP on a GRAVITRON-STYLE assisted pull-up machine (dark graphite grey, smooth 3D render): a tall frame with a weight-stack column, overhead pull-up handles at the top, and a padded knee platform. The athlete FACES THE MACHINE with the back toward the viewer, both knees on the padded knee platform, lower legs bent up behind, hands gripping the overhead handles slightly wider than the shoulders. The machine frame and the handles stay on exactly the same spots in both panels; only the body and the knee platform move. The RENDERING STYLE must be exactly like the attached image: bright glossy translucent amber 3D figure, softly lit, NOT a flat drawing with outlines',
    a: 'BOTTOM position: arms almost fully STRAIGHT overhead, body hanging low, the knee platform low',
    b: 'TOP position: elbows bent and pulled down to the sides of the ribs, the chin above the handles, the body and the knee platform clearly HIGHER in the panel than in the left panel',
    muscle: 'the latissimus dorsi (lats) on the back' },
  bandwalk: { ref: 'squat', still: 'b', view: 'front view',
    what: `a BANDED LATERAL WALK: a short loop resistance band around both legs just above the knees, standing in a slight half squat, hands on the hips (no barbell). ${BAND}`,
    a: 'feet hip-width apart',
    b: 'the right foot stepped wide out to the side, band stretched wider between the knees',
    muscle: 'the glutes on the side of the hips' },
};

function b64(p) { return fs.readFileSync(p).toString('base64'); }
function call(body, tag) {
  const bodyFile = path.join(TMP, `req-${tag}.json`);
  fs.writeFileSync(bodyFile, JSON.stringify(body));
  const raw = execFileSync('curl', ['-s', '--max-time', '300', '--cacert', `${process.env.HOME}/.ccr/ca-bundle.crt`,
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    '-H', 'Content-Type: application/json', '-H', `X-goog-api-key: ${KEY}`, '-X', 'POST', '-d', `@${bodyFile}`],
    { maxBuffer: 1024 * 1024 * 128 }).toString();
  fs.writeFileSync(path.join(TMP, `res-${tag}.json`), raw);
  return JSON.parse(raw);
}
function imageFrom(res) {
  const parts = res?.candidates?.[0]?.content?.parts || [];
  const p = parts.find(x => x.inlineData?.data || x.inline_data?.data);
  return p ? (p.inlineData?.data || p.inline_data.data) : null;
}

const ids = process.argv.slice(2);
for (const [id, x] of Object.entries(SET)) {
  if (ids.length && !ids.includes(id)) continue;
  const prompt = `The attached image${[].concat(x.ref).length>1?'s are illustrations':' is one illustration'} from our fitness app. Draw a NEW illustration in EXACTLY the
same art style, palette, rendering and background as the attached image${[].concat(x.ref).length>1?'s':''}.

${STYLE}

THIS REQUEST REPLACES THE SINGLE-PANEL RULE ABOVE: draw ONE wide 3:2 image made of TWO PANELS SIDE BY SIDE, each panel
exactly half the width (3:4 vertical). Both panels show the SAME athlete doing ${x.what}, ${x.view}.
LEFT PANEL = start position: ${x.a}.
RIGHT PANEL = end position: ${x.b}.
The two panels must line up like two frames of an animation: identical camera angle and distance, identical figure
size, the supporting points (feet / hands / hips on the floor) at exactly the same spot of each panel, identical
equipment. The athlete faces the SAME direction in both panels. Only the moving body parts change.
In EACH panel the figure is LARGE and FILLS the panel like the attached image: the body spans about 85–90% of the panel
in its longer direction, centred, with only a small margin.
Do NOT draw any vertical line, seam, border, divider or gap in the middle of the image — the flat charcoal background
simply continues from the left panel into the right panel.
THE HEAD IN BOTH PANELS IS A SMOOTH FEATURELESS MANNEQUIN FORM: absolutely no eyes, eyebrows, nose, mouth, lips or ears.
The glowing target muscle in BOTH panels is ${x.muscle}.`;
  const refs = [].concat(x.ref);   // 可以附一張或多張基準圖
  const body = {
    contents: [{ parts: [
      ...refs.map(r => ({ inline_data: { mime_type: 'image/png', data: b64(`img/src/${r}.png`) } })),
      { text: prompt },
    ] }],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '3:2' } },
  };
  try {
    const res = call(body, id);
    const data = imageFrom(res);
    if (!data) throw new Error(res.error?.message || 'no image part');
    fs.writeFileSync(path.join(TMP, `${id}-pair.png`), Buffer.from(data, 'base64'));
    // 切成左右兩格、存 896×1200（與 img/src 其他圖同尺寸）；靜態圖＝ still 那格
    execFileSync('python3', ['-c', `
from PIL import Image
im=Image.open('${TMP}/${id}-pair.png').convert('RGB'); w,h=im.size; half=w//2
for f,box in (('a',(0,0,half,h)),('b',(w-half,0,w,h))):
    im.crop(box).resize((896,1200),Image.LANCZOS).save(f'img/motion/src/${id}-{f}.png')
Image.open('img/motion/src/${id}-${x.still}.png').save('img/src/${id}.png')
`]);
    console.log(`OK   ${id}`);
  } catch (e) { console.log(`FAIL ${id}: ${e.message}`); }
}
// 轉 WebP：
// python3 -c "from PIL import Image; ..." 見 scripts/home-art-webp.py
