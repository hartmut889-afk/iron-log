/**
 * 鐵日誌：一鍵建立「使用回饋」Google 表單（Google Apps Script）
 *
 * 用法（約 2 分鐘）：
 *   1. 打開 https://script.google.com → 左上「新專案」
 *   2. 把編輯器裡原本的內容全部刪掉，貼上這整個檔案 → 按「儲存」（磁碟片圖示）
 *   3. 上方函式選單選 createFeedbackForm → 按「執行」
 *   4. 第一次會要求授權：選你的 Google 帳號 →「進階」→「前往（不安全）」→「允許」
 *      （這是你自己寫的腳本，Google 對所有未審核的腳本都會這樣提示）
 *   5. 下方「執行紀錄」會印出三個網址：
 *        填答網址  ← 貼到 Facebook 貼文、App 裡的就是這個
 *        編輯網址  ← 你自己改題目用
 *        回應試算表 ← 所有回覆會自動整理在這裡
 *
 * 表單和試算表都會建在你自己的 Google 雲端硬碟根目錄。重複執行會再建一份新的。
 */
function createFeedbackForm() {
  var APP_URL = 'https://hartmut889-afk.github.io/iron-log/';

  var form = FormApp.create('鐵日誌 使用回饋');
  form
    .setDescription(
      '謝謝你試用鐵日誌！大約 1 分鐘就能填完，所有題目除了前兩題都可以跳過。\n' +
      '你的訓練紀錄只存在你自己的手機裡，這份表單不會、也看不到那些資料。\n\n' +
      'App 網址：' + APP_URL
    )
    .setCollectEmail(false)
    .setAllowResponseEdits(false)
    .setShowLinkToRespondAgain(false)
    .setProgressBar(false)
    .setConfirmationMessage('收到了，謝謝你！有新版本會在原本的貼文更新。');

  // 1. 裝置
  form.addMultipleChoiceItem()
    .setTitle('你主要用什麼裝置開鐵日誌？')
    .setChoiceValues(['iPhone', 'Android 手機', '平板', '電腦'])
    .showOtherOption(true)
    .setRequired(true);

  // 2. 安裝
  form.addMultipleChoiceItem()
    .setTitle('有成功加到手機主畫面嗎？')
    .setChoiceValues([
      '有，現在從主畫面打開',
      '沒有，找不到「加入主畫面」的選項',
      '沒有，覺得不需要',
      '不知道可以這樣做'
    ])
    .setRequired(true);

  // 3. 使用時間
  form.addMultipleChoiceItem()
    .setTitle('你用了多久？')
    .setChoiceValues(['剛打開試試看', '一週內', '一週以上，練習時都會用'])
    .setRequired(false);

  // 4. 常用功能
  form.addCheckboxItem()
    .setTitle('最常用（或最喜歡）的功能？可複選')
    .setChoiceValues([
      '課表＋打勾記錄組數',
      '配重建議（反向金字塔、增肌＋力竭、熱身）',
      '動作插畫與動作說明',
      '整月月曆',
      '身體紀錄（體重／體脂趨勢）',
      '最大重量總表',
      '課表範本'
    ])
    .showOtherOption(true)
    .setRequired(false);

  // 5. 滿意度
  form.addScaleItem()
    .setTitle('整體來說，你覺得好用嗎？')
    .setBounds(1, 5)
    .setLabels('不好用', '非常好用')
    .setRequired(false);

  // 6. 推薦
  form.addMultipleChoiceItem()
    .setTitle('會推薦給一起健身的朋友嗎？')
    .setChoiceValues(['會', '可能', '不會'])
    .setRequired(false);

  // 7. 問題
  form.addParagraphTextItem()
    .setTitle('有遇到什麼問題或 bug 嗎？')
    .setHelpText('例如：哪個按鈕按了沒反應、資料不見、畫面跑版。寫下手機型號和步驟會很有幫助。')
    .setRequired(false);

  // 8. 想要的功能
  form.addParagraphTextItem()
    .setTitle('最希望新增的功能或動作是？')
    .setRequired(false);

  // 9. 聯絡方式
  form.addTextItem()
    .setTitle('聯絡方式（選填）')
    .setHelpText('想在修好問題或推出新功能時收到通知再填，例如 Email 或 IG 帳號。')
    .setRequired(false);

  // 回覆整理到試算表
  var sheet = SpreadsheetApp.create('鐵日誌 使用回饋（回覆）');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());

  // 新版 Google 表單有「發布」狀態；舊版沒有這個方法就略過
  if (typeof form.setPublished === 'function') form.setPublished(true);
  form.setAcceptingResponses(true);

  var url = form.getPublishedUrl();
  try { url = form.shortenFormUrl(url); } catch (e) { /* 縮網址失敗就用原本的 */ }

  Logger.log('填答網址：' + url);
  Logger.log('編輯網址：' + form.getEditUrl());
  Logger.log('回應試算表：' + sheet.getUrl());
}
