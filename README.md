# EazyOrganize 前端與 Firebase 接線

## 目前運作方式

入口 `index.html` 保留原型頁面。前端已連接 Firebase 專案 `plan2026-92db6` 的 Web App 與 Firestore Standard（`asia-east1`）。登入工作區後，學習快照以 Firebase UID 分區儲存並監聽跨裝置更新；資料 adapter 也提供規格書集合的 CRUD。Firestore 規則限定使用者只能存取自己的 UID 路徑，並保留既有 Dayflow Planner `appData` 路徑。

Firebase Authentication 的 Google 與 Email/Password provider、Firestore Rules 已部署到上述專案。`verifyIdentity` Cloud Function 程式已完成，但 Firebase 專案目前是 Spark 方案，Firebase CLI 無法啟用 Cloud Build；部署 Functions 必須先在 Firebase Console 將專案升級為 Blaze。此升級可能產生用量費用，因此尚未代為變更方案。升級後可執行 `npx firebase-tools@15 deploy --only functions --project plan2026-92db6`。

AI 學習助理支援教材問答、摘要、筆記、術語、練習題及複習清單；正式路徑會由 `generateStudyContent` 驗證已驗證帳號、只讀取該 UID 已選教材的 Firestore chunks，再呼叫 Gemini `gemini-3.8-flash`。函式按 UID 限制每分鐘 5 次、每日 20 次，並保存對話與來源引用。Gemini 金鑰只從 Secret Manager 讀取。示範模式會在每則回覆標示「示範回覆」；練習題模擬服務依提示支援題型及題數（最多 20 題）。金鑰尚未提供、Functions 尚未部署時不會呼叫 Gemini；目前原型的檔案匯入與文字抽取仍是模擬流程，因此正式 Gemini 也需要已處理完成的 Firestore 教材與 chunks。

## 相關檔案

- `index.html`：保留的 EazyOrganize 原型主畫面。
- `firebase-config.js`：已連接 EazyOrganize Web App 的 Firebase 設定。
- `firebase-client.js`：Firebase Authentication、Firestore 及 callable Function client adapters。
- `study-assistant.js`：教材來源選取、問答／生成、對話紀錄及產出保存介面。
- `firestore.rules`：Firestore 使用者資料驗證與 UID 隔離規則。
- `functions/index.js`：身份驗證、教材檢索、Gemini 生成、引用核驗、對話保存與使用量限制。
- `functions/package.json`、`firebase.json`：Functions 部署設定。
- `mock-services.js`：未設定 Firebase 時提供模擬登入和其他模擬服務。

若 callable 尚未部署，Firebase 可能將 404 回報為 `functions/internal`；登入由 Firestore UID 與已驗證 Email 規則保護，助理會回傳標示為示範的來源整理。部署正式 AI 前，先升級 Firebase Blaze，並在 Firebase 專案執行 `npx firebase-tools@15 functions:secrets:set GEMINI_API_KEY --project plan2026-92db6` 輸入 Google AI Studio 金鑰，再部署 Functions。金鑰不可放入前端或聊天訊息。未提供 Firebase 設定時，`mock-services.js` 提供本機模擬登入與服務。

## 測試

```sh
node --test tests/smoke.test.js
node --check firebase-client.js
node --check functions/index.js
```

本機預覽可在此資料夾執行 `python3 -m http.server 8000`，再開啟 `http://localhost:8000/`。若直接開啟 `index.html`，頁面會自動停用 Firebase 模組並切換模擬服務，避免 `file://` 下的動態模組載入錯誤；Firebase 登入仍須使用 HTTP(S) 網址，且網域已加入 Firebase Authentication 的 Authorized domains。
