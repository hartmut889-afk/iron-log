// 畫風修正：把「姿勢對了但畫風不對」的兩格圖，照現有插畫的半透明解剖風重畫一次（姿勢、構圖不動）。
//   node scripts/restyle-home-art.mjs 動作id ...
// 第一張附的是要修的兩格圖（/tmp/gemhome/<id>-pair.png），後面兩張是畫風基準（img/src/lateral.png、pushup.png）。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-3-pro-image';
const TMP = '/tmp/gemhome';
const MUSCLE = {
  kneepushup: 'the chest (pectoral) muscles', benchdip: 'the triceps on the back of the upper arms',
  bandrow: 'the upper back (lats and rhomboids)', bandpress: 'the chest (pectoral) muscles',
  bandohp: 'the shoulder (deltoid) muscles', bandlateral: 'the side deltoids on the shoulders',
  bandtri: 'the triceps on the back of the upper arms', bandpullapart: 'the rear deltoids and upper back',
  assistdip: 'the triceps on the back of the upper arms',
};
// 畫風基準：預設 lateral＋pushup；輔助雙槓撐體用同一台機器的輔助引體向上＋雙槓撐體（3D 光澤半透明風）
const REFS = { assistdip: ['assistpullup', 'dips'] };
const b64 = p => fs.readFileSync(p).toString('base64');
for (const id of process.argv.slice(2)) {
  const prompt = `IMAGE 1 is a two-panel exercise illustration whose POSES and COMPOSITION are correct but whose RENDERING STYLE is WRONG.
IMAGES 2 and 3 show the CORRECT house style of our app.
Redraw IMAGE 1 keeping EVERYTHING about the poses, camera angle, figure size and position, the two-panel layout, and any equipment exactly as they are
(BOTH panels keep the same pose as in IMAGE 1 — the left panel stays the left pose, the right panel stays the right pose), but render the human figures EXACTLY like IMAGES 2 and 3:
- the body is a SEMI-TRANSPARENT, glassy, dim smoky amber-brown anatomical figure (like frosted tinted glass), NOT opaque, NOT bright orange, NOT a solid mannequin;
- muscle striations are subtle and soft, the whole body is muted and darker;
- ONLY ${MUSCLE[id] || 'the target muscle'} glows warm orange-gold with a soft halo, everything else stays dim;
- smooth featureless head with no face;
- background: the same very dark near-black charcoal-green flat backdrop as IMAGES 2 and 3, with a soft floor shadow;
- render it as a smooth, softly lit 3D image like IMAGES 2 and 3 (glossy translucent volume, soft shading), NOT a flat drawing with outlines or hatching;
- equipment in dark graphite grey, rendered the same smooth 3D way as the machine in IMAGE 2. Do NOT add ANY object that is not in IMAGE 1 (no extra box, bench, band or prop).
No divider line between the panels. Output the same 3:2 two-panel image.`;
  const body = { contents: [{ parts: [
      { inline_data: { mime_type: 'image/png', data: b64(`${TMP}/${id}-pair.png`) } },
      ...(REFS[id] || ['lateral', 'pushup']).map(r => ({ inline_data: { mime_type: 'image/png', data: b64(`img/src/${r}.png`) } })),
      { text: prompt } ] }],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '3:2' } } };
  fs.writeFileSync(`${TMP}/rs-req-${id}.json`, JSON.stringify(body));
  try {
    const raw = execFileSync('curl', ['-s', '--max-time', '300', '--cacert', `${process.env.HOME}/.ccr/ca-bundle.crt`,
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      '-H', 'Content-Type: application/json', '-H', 'X-goog-api-key: proxy-injected', '-X', 'POST', '-d', `@${TMP}/rs-req-${id}.json`],
      { maxBuffer: 1 << 27 }).toString();
    const parts = JSON.parse(raw)?.candidates?.[0]?.content?.parts || [];
    const p = parts.find(x => x.inlineData?.data || x.inline_data?.data);
    if (!p) throw new Error(raw.slice(0, 200));
    fs.writeFileSync(`${TMP}/${id}-rs.png`, Buffer.from(p.inlineData?.data || p.inline_data.data, 'base64'));
    console.log('OK  ', id);
  } catch (e) { console.log('FAIL', id, e.message); }
}
