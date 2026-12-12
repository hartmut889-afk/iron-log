// 收操伸展的插畫：伸展是「停住不動」的動作，跟棒式一樣只要一張靜態圖，不做動圖。
//   node scripts/gen-stretch-art.mjs [伸展id ...]     （不帶參數會全部重生）
//
// 畫風：附兩張現有插畫當基準（姿勢相近的一張 ref ＋ lateral 固定當畫風錨點），
// 並沿用 gen-exercise-art.mjs 的 STYLE 文字。居家動作曾經畫成「不透明亮橘色」，
// 所以提示裡再把「半透明、煙燻琥珀色、只有目標肌肉發光」講一次。
// 產出：img/stretch/src/<id>.png（896×1200），轉檔見檔尾。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-3-pro-image';
const TMP = '/tmp/gemstretch';
fs.mkdirSync(TMP, { recursive: true });
fs.mkdirSync('img/stretch/src', { recursive: true });

const STYLE = fs.readFileSync('scripts/gen-exercise-art.mjs', 'utf8').match(/const STYLE = `([\s\S]*?)`;/)[1];

// 要跟 index.html 的 STRETCH 清單 id 一致
const SET = {
  stchest: { ref: 'lateral', view: 'pure side view (profile), so BOTH arms behind the back are clearly visible',
    pose: 'a STANDING CHEST STRETCH: standing upright, BOTH ARMS reaching straight down and back BEHIND the body with BOTH HANDS CLASPED TOGETHER (fingers interlocked) behind the buttocks, the straight arms lifted up and away from the back at about 30 degrees, shoulders pulled back, chest pushed forward and open',
    muscle: 'the pectoral (chest) muscles' },
  stchild: { ref: 'plank', view: 'pure side view, the head on the left',
    pose: "a CHILD'S POSE stretch on the floor: kneeling, the hips sitting back onto the heels, the torso folded forward over the thighs with the forehead resting on the floor, BOTH ARMS reaching far forward on the floor in front of the head, palms down",
    muscle: 'the latissimus dorsi on the sides of the back' },
  stupback: { ref: 'lateral', view: 'side view',
    pose: 'a STANDING UPPER-BACK STRETCH: standing, both arms reaching straight forward at chest height with the hands clasped together, the upper back ROUNDED forward like hugging a big ball, the head dropped slightly between the arms, knees soft',
    muscle: 'the upper back between the shoulder blades (rhomboids and trapezius)' },
  stquad: { ref: 'lateral', view: 'side view',
    pose: 'a STANDING QUAD STRETCH: standing tall on the left leg, the right knee bent so the right heel is pulled up to the buttock, the right hand holding the right ankle behind the body, both knees close together, the left arm out to the side for balance',
    muscle: 'the quadriceps on the front of the bent thigh' },
  stham: { ref: 'superman', view: 'pure side view',
    pose: 'a SEATED HAMSTRING STRETCH on the floor: sitting with BOTH legs extended straight forward together, the torso folding forward from the hips, both arms reaching forward along the legs, the hands touching the shins near the feet',
    muscle: 'the hamstrings on the back of the thighs' },
  stglute: { ref: 'glutebridge', view: 'side view from slightly above',
    pose: 'a LYING FIGURE-FOUR GLUTE STRETCH: lying on the back on the floor, the left knee bent with the left thigh pulled toward the chest, the right ankle crossed over the left knee (forming a figure 4), both hands clasped behind the left thigh pulling it in, the head resting on the floor',
    muscle: 'the gluteus maximus of the crossed leg' },
  stcalf: { ref: 'lunge', view: 'side view',
    pose: 'a STANDING CALF STRETCH in a long staggered stance: the left leg forward with the knee bent, the right leg straight far back with the right HEEL PRESSED FLAT on the floor, the torso leaning slightly forward in one straight line with the back leg, both hands resting on the front thigh',
    muscle: 'the calf muscles (gastrocnemius) of the straight back leg' },
  stshoulder: { ref: 'lateral', view: 'front view',
    pose: 'a CROSS-BODY SHOULDER STRETCH: standing, the right arm held straight across the front of the chest at shoulder height, the left forearm hooked over the right upper arm just above the elbow pulling it toward the chest',
    muscle: 'the deltoid (shoulder) of the right arm' },
  sttri: { ref: 'ohtri', view: 'three-quarter view from the front-left',
    pose: 'an OVERHEAD TRICEPS STRETCH: standing, the right arm raised overhead with the elbow bent sharply so the right hand reaches down behind the head between the shoulder blades, the right elbow pointing straight up at the ceiling, the left hand gently pressing on the right elbow. No equipment',
    muscle: 'the triceps on the back of the raised upper arm' },
  stbicep: { ref: 'lateral', view: 'pure side view from the left, so the FRONT of the upper arm faces the viewer',
    pose: 'a STANDING BICEPS STRETCH: standing upright, both arms extended straight down and BACK behind the body, hands apart and lifted slightly away from the buttocks, palms turned to face backward and outward, chest open',
    muscle: 'the biceps on the FRONT of the upper arm (NOT the triceps on the back of the arm, NOT the shoulder)' },
  stcobra: { ref: 'superman', view: 'pure side view, the head on the left',
    pose: 'a COBRA STRETCH: lying face down, the hips and legs flat on the floor, both hands planted under the shoulders and the arms pushing the chest and head up and back into a gentle backbend, the front of the torso long and arched, looking forward',
    muscle: 'the rectus abdominis (abs) on the front of the stretched torso' },
  stside: { ref: 'lateral', view: 'front view',
    pose: 'a STANDING SIDE BEND STRETCH: standing tall with the feet hip-width apart, the right arm raised straight overhead and arching over to the LEFT, the torso bending sideways to the left in a smooth curve, the left hand resting on the left thigh',
    muscle: 'the obliques on the LONG, STRETCHED side of the waist — the side UNDER THE RAISED ARM, which curves outward. The short compressed side stays dim' },
};

const b64 = p => fs.readFileSync(p).toString('base64');
function imageFrom(raw) {
  const parts = JSON.parse(raw)?.candidates?.[0]?.content?.parts || [];
  const p = parts.find(x => x.inlineData?.data || x.inline_data?.data);
  return p ? (p.inlineData?.data || p.inline_data.data) : null;
}

const ids = process.argv.slice(2);
for (const [id, x] of Object.entries(SET)) {
  if (ids.length && !ids.includes(id)) continue;
  const prompt = `IMAGES 1 and 2 are illustrations from our fitness app. They show the HOUSE STYLE. Draw a NEW illustration
in EXACTLY the same art style, palette, rendering, lighting and background as IMAGES 1 and 2.

${STYLE}

HOUSE STYLE CHECKLIST (the most common mistake is drawing the body opaque and bright orange — do NOT):
- the body is a SEMI-TRANSPARENT, glassy, dim smoky amber-brown anatomical figure (like frosted tinted glass), NOT opaque, NOT bright orange, NOT a solid mannequin;
- muscle striations are subtle and soft, the whole body is muted and darker;
- ONLY the target muscle glows warm orange-gold with a soft halo, everything else stays dim;
- background: the same very dark near-black CHARCOAL-GREEN (#141412 with a faint green tint) flat backdrop as IMAGES 1 and 2 — NOT grey, NOT brown, NOT a gradient, with a soft floor shadow, no floor slab, no mat, no props.

THIS IMAGE: the same muscular MALE athlete as IMAGES 1 and 2 (same body proportions and build) doing ${x.pose}, ${x.view}. It is a calm, relaxed STRETCH held still — no weights, no band,
no equipment of any kind. The figure FILLS the 3:4 vertical frame like IMAGES 1 and 2.
THE HEAD IS A SMOOTH FEATURELESS MANNEQUIN FORM: no eyes, eyebrows, nose, mouth, lips or ears.
The glowing target muscle is ${x.muscle}.`;
  const body = { contents: [{ parts: [
      { inline_data: { mime_type: 'image/png', data: b64(`img/src/${x.ref}.png`) } },
      { inline_data: { mime_type: 'image/png', data: b64(`img/src/${x.ref === 'lateral' ? 'pushup' : 'lateral'}.png`) } },
      { text: prompt } ] }],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '3:4' } } };
  const bodyFile = path.join(TMP, `req-${id}.json`);
  fs.writeFileSync(bodyFile, JSON.stringify(body));
  try {
    const raw = execFileSync('curl', ['-s', '--max-time', '300', '--cacert', `${process.env.HOME}/.ccr/ca-bundle.crt`,
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      '-H', 'Content-Type: application/json', '-H', 'X-goog-api-key: proxy-injected', '-X', 'POST', '-d', `@${bodyFile}`],
      { maxBuffer: 1 << 27 }).toString();
    const data = imageFrom(raw);
    if (!data) throw new Error(raw.slice(0, 300));
    const png = path.join(TMP, `${id}.png`);
    fs.writeFileSync(png, Buffer.from(data, 'base64'));
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').convert('RGB').resize((896,1200),Image.LANCZOS).save('img/stretch/src/${id}.png')`]);
    console.log('OK  ', id);
  } catch (e) { console.log('FAIL', id, e.message); }
}
// 轉 App 用的 WebP（600×800）：
// python3 -c "import sys;from PIL import Image;[Image.open(f'img/stretch/src/{i}.png').convert('RGB').resize((600,800),Image.LANCZOS).save(f'img/stretch/{i}.webp','WEBP',quality=80,method=6) for i in sys.argv[1:]]" id ...
