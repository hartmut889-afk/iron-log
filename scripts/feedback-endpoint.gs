/**
 * 鐵日誌：App 內回饋表單的收件端（Google Apps Script 網頁應用程式）
 *
 * App 裡的「意見回饋」送出後會 POST 到這支腳本，它把內容新增成試算表的一列。
 * 不需要 Google 表單，填的人也不需要登入。
 *
 * 部署步驟（只要做一次，約 3 分鐘）：
 *   1. 打開回覆試算表 → 上方選單「擴充功能」→「Apps Script」
 *   2. 把編輯器裡原本的內容全部刪掉，貼上這整個檔案 → 按「儲存」（磁碟片圖示）
 *   3. 右上角「部署」→「新增部署作業」→ 左邊齒輪選「網頁應用程式」
 *        說明：鐵日誌回饋
 *        執行身分：我
 *        誰可以存取：所有人        ← 一定要選這個，App 才送得進來
 *   4. 按「部署」→ 授權：選你的帳號 →「進階」→「前往（不安全）」→「允許」
 *      （這是你自己的腳本，Google 對所有沒審核過的腳本都會這樣提示）
 *   5. 複製「網頁應用程式」底下那串以 /exec 結尾的網址
 *      用瀏覽器打開它，看到「鐵日誌回饋收件端運作中」就代表成功
 *
 * 之後如果改了這支腳本，要到「部署」→「管理部署作業」→ 編輯 → 版本選「新版本」，網址不會變。
 */

var SHEET_ID = '16r5uMDx2PXqULbXmuhp_uk-nXxKuNlwLhAWkHZlGgvM';
var MAX_LEN = 2000;

// 試算表第 1 列的欄位。前 10 欄是原本就有的，後 3 欄不存在時會自動補上。
var HEADERS = [
  '時間戳記',
  '你主要用什麼裝置開鐵日誌？',
  '有成功加到手機主畫面嗎？',
  '你用了多久？',
  '最常用（或最喜歡）的功能？可複選',
  '整體來說，你覺得好用嗎？',
  '會推薦給一起健身的朋友嗎？',
  '有遇到什麼問題或 bug 嗎？',
  '最希望新增的功能或動作是？',
  '聯絡方式（選填）',
  'App 版本',
  '開啟方式',
  '瀏覽器資訊'
];

function doGet() {
  return ContentService.createTextOutput('鐵日誌回饋收件端運作中');
}

function doPost(e) {
  var d;
  try {
    d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return reply_({ ok: false, error: 'bad-json' });
  }

  // 機器人才會填的隱藏欄位：假裝成功，但不寫入
  if (d.website) return reply_({ ok: true });

  if (!clean_(d.device) || !clean_(d.installed)) {
    return reply_({ ok: false, error: 'missing-required' });
  }

  var features = Array.isArray(d.features) ? d.features.map(clean_).filter(String).join('、') : clean_(d.features);
  var score = Number(d.score);

  var row = [
    new Date(),
    clean_(d.device),
    clean_(d.installed),
    clean_(d.duration),
    features,
    score >= 1 && score <= 5 ? Math.round(score) : '',
    clean_(d.recommend),
    clean_(d.problem),
    clean_(d.wish),
    clean_(d.contact),
    clean_(d.ver),
    clean_(d.mode),
    clean_(d.ua)
  ];

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = sheet_();
    ensureHeaders_(sheet);
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  return reply_({ ok: true });
}

// 找第 1 列 A1 是「時間戳記」的分頁；找不到就用第一個分頁
function sheet_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    if (String(sheets[i].getRange(1, 1).getValue()).trim() === HEADERS[0]) return sheets[i];
  }
  return sheets[0];
}

function ensureHeaders_(sheet) {
  var cur = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  for (var i = 0; i < HEADERS.length; i++) {
    if (!String(cur[i] || '').trim()) sheet.getRange(1, i + 1).setValue(HEADERS[i]);
  }
}

function clean_(v) {
  if (v === null || v === undefined) return '';
  var s = String(v).trim().slice(0, MAX_LEN);
  // 避免被試算表當成公式執行
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
