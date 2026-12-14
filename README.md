# 鐵日誌

個人健身課表與訓練紀錄。單一 HTML 檔、沒有後端、沒有帳號、沒有追蹤。

**打開就能用：** https://hartmut889-afk.github.io/iron-log/

<p>
  <img src="screenshots/day.webp" width="200" alt="今天的課表：每個動作的組數、重量與完成進度">
  <img src="screenshots/calendar.webp" width="200" alt="整月月曆：色點代表當天練的部位">
  <img src="screenshots/exercise.webp" width="200" alt="動作說明：解剖透視插畫，目標肌群發亮">
  <img src="screenshots/body.webp" width="200" alt="身體紀錄：體重與體脂趨勢圖">
</p>

<sub>課表 · 月曆 · 動作插畫 · 體重趨勢（截圖用的是示範資料）</sub>

## 它能做什麼

- **一到日的課表**：週曆選日期，或在課表區左右滑動換日
- **整月月曆**：點上方的月份標題，一次看整個月的安排（色點＝當天練的部位），可直接對某一天套用範本
- **記錄最大重量與組數**：每組填重量 × 次數，練完打勾。最大重量與估算 1RM（Epley 公式）會從所有打勾的組數自動算出來；也可以手動填「重量 × 次數」當起點
- **組間休息計時**：打勾完成一組就自動開始倒數（秒數依每個動作的設定），上方浮動計時列可以 −15／+30 秒或略過，時間到會響提示音；也可以在設定改成手動開始
- **配重建議**：依估算 1RM 算出反向金字塔、增肌＋力竭組，以及可插在最前面的熱身組。套用只會換掉還沒打勾的組，且可以復原
- **身體紀錄**：右上角的人形圖示進入，記錄體重與體脂並即時畫出趨勢圖；下方的「最大重量」總表依部位分組（可收合），列出你用過的每個動作的最大重量
- **60 個動作的資料庫**（其中 27 個機械／滑輪）：每個動作有解剖透視插畫（皮膚半透明、目標肌群發亮）、出力方向、目標肌群、動作要領、常見錯誤與呼吸節奏
- **課表範本**：內建推日／拉日／腿日／Full Body A、B，也能把任何一天存成自己的範本
- **離線可用**：第一次打開後就會快取，健身房沒訊號也能開

## 資料存在哪裡

**存在你自己的瀏覽器裡（localStorage），不會上傳到任何地方。** 這代表：

- 換手機、換瀏覽器、清除瀏覽器資料 → 資料不會跟著走
- 無痕視窗、或把頁面嵌在沙箱 iframe 裡 → 根本存不了。這種情況頁面頂端會出現紅色警告，**不會安靜地把資料吃掉**
- 想搬家或備份：設定 → 匯出備份檔，換裝置後用「從檔案還原」

程式最多每 10 分鐘會自動另存一份備份，主檔壞掉時會自動從備份回復。

## 加到手機主畫面

**先確認你是用 Safari 或 Chrome 打開的。** 從 Facebook、LINE、Instagram 點連結，會開在它們的內建瀏覽器裡，
那裡通常**沒有**「加入主畫面」的選項，資料也可能存不住。請先點右上角的「⋯」或「⋮」，選「在瀏覽器開啟」
（LINE 也可以直接用 `https://hartmut889-afk.github.io/iron-log/?openExternalBrowser=1` 這個網址，會自動跳到外部瀏覽器）。

- **iPhone**：用 Safari 開啟 → 下方的「分享」按鈕 → 加入主畫面
- **Android**：用 Chrome 開啟 → 右上角 ⋮ → 加到主畫面（或「安裝應用程式」）

加完之後會像一般 App 一樣全螢幕開啟，之後都從主畫面的圖示進來，資料才會一直在同一個地方。

## 意見回饋

用起來哪裡卡、想要什麼動作或功能，歡迎直接在 App 裡告訴我：右上角人形圖示 → 最下面「意見回饋」。
填完按送出就好，不用跳到其他網頁，也不用登入。會一併送出 App 版本與瀏覽器類型，不會送出任何訓練或身體紀錄。

（自己架一份的話：`scripts/feedback-endpoint.gs` 是收件端，貼到你的 Google 試算表的 Apps Script、部署成網頁應用程式，
再把網址填進 `index.html` 的 `FEEDBACK_URL`。留空就不會顯示回饋入口。）

## 想自己改一份

整個程式就是 `index.html` 一個檔案，沒有 build 步驟。Fork 之後到 Settings → Pages 選「Deploy from a branch」、`main` / 根目錄，之後改完推上 `main` 就會自動更新。

`screenshots/` 的截圖是用 Playwright 以 iPhone 14 尺寸、深色模式、示範資料拍的。

動作資料在檔案裡的 `DB` 陣列。

## 動作插畫

`img/*.webp` 的 60 張解剖透視圖是用 Gemini（`gemini-3-pro-image`）生成的，腳本與提示詞在
`scripts/gen-exercise-art.mjs`。為了讓整組風格一致，做法是先生一張「風格基準圖」，之後每張都把
基準圖一併送進去做風格條件化 —— 每張各自獨立生成的話，配色與人物比例會整組走鐘。

```bash
GEMINI_API_KEY=... node scripts/gen-exercise-art.mjs [動作id ...]   # 生成 → img/
REF_IMAGE=img/src/bench.png ...                                     # 指定現成的基準圖
REF_DIR=refs/ ...                                                   # 加上真實器材照片當結構參考（SET 裡的 ref 欄位）
NO_STYLE_REF=1 REF_DIR=refs/ ...                                    # 只用器材照片、不附風格基準圖
node scripts/optimize-art.mjs 0.82                                  # img/src/*.png → 600×800 webp
```

機械類動作光靠文字描述，常會畫出不存在的機器。做法是先找真實照片（維基共享資源上 CC 授權的器材照片與
Everkinetic 動作圖），用 `REF_DIR` 一起送進去，只讓模型學「機器構造與人坐在哪」、不學照片的畫風。參考圖只在
本機使用，不放進 repo。

原始 PNG 留在 `img/src/`（約 24 MB），網站實際載入的是壓過的 WebP（合計約 1.6 MB）。

**AI 生圖不是一次就對。** 硬舉試了四次（槓一直跑到身體後方，後來乾脆缺手臂）才改用構圖較單純的
站姿鎖定位；上斜推舉與前蹲舉則是被「平板臥推」的基準圖帶偏，得拿掉基準圖才畫對。要重生某張圖時，
先看它是不是被基準圖拉往錯的方向。機械動作也一樣：以「滑輪下拉」當基準圖時，捲腹機、腿後勾都被畫成下拉機，
改用 `NO_STYLE_REF=1` 只給器材照片生成，再把成品和既有插畫一起送回去「只改顏色與質感、不動構圖」補一次，整組才對得起來。

插畫載不到時（離線還沒快取、檔案漏掉），`artLayer()` 會退回 `figureSVG()` 即時算出來的人形示意圖 ——
關節角度一律是「畫面角度」：0 朝下、90 朝右、180 朝上。自訂動作也走這條路。

## 授權

MIT

## 上架商店用的圖示與截圖

```bash
node scripts/store-assets.mjs
```

會在 `store/` 產生 App Store 圖示（1024×1024）、Google Play 圖示（512×512）、iPhone 6.9 吋截圖（1290×2796）與 Google Play 手機截圖（1080×1920），各 6 張。
截圖用示範資料拍，App 畫面有改時重跑一次即可。圖示的原始檔是 `icons/store-icon.svg`。

## Android App 打包（Google Play）

GitHub 的 Actions 分頁會自動打包，跑完到該次執行頁面最下方「Artifacts」下載：

- `iron-log-debug-apk`：測試版，可直接裝在 Android 手機試用
- `iron-log-release-aab-v編號`：正式版，上傳到 Google Play Console 用

正式版需要兩個 Secrets（Settings → Secrets and variables → Actions）：`ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`。
上傳金鑰的備份放在擁有者自己的雲端硬碟，不在這個程式庫裡。弄丟的話可到 Play Console 申請重設上傳金鑰。
