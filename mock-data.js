/* Seed data and local demo repository. Replace this adapter with FirebaseRepository later. */
(function () {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const toDateInput = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const iso = (offset) => { const d = new Date(today); d.setDate(d.getDate() + offset); return toDateInput(d); };
  const seed = {
    user: { name: "林怡安", email: "yi-an.lin@gmail.com", verified: true },
    terms: [
      { id: "term-fall", name: "2026 秋季學期", startDate: "2026-09-01", endDate: "2027-01-20", sortOrder: 0, archived: false },
      { id: "term-spring", name: "2026 春季學期", startDate: "2026-02-16", endDate: "2026-06-30", sortOrder: 1, archived: true }
    ],
    courses: [
      { id: "c-psych", termId: "term-fall", name: "認知心理學", color: "#4b8b73", icon: "🧠", tags: ["心理學", "期中考"], archived: false, sortOrder: 0 },
      { id: "c-data", termId: "term-fall", name: "資料結構", color: "#7b71ab", icon: "⌘", tags: ["程式", "期末考"], archived: false, sortOrder: 1 },
      { id: "c-stats", termId: "term-fall", name: "統計學", color: "#c08a4c", icon: "∑", tags: ["統計", "期中考"], archived: false, sortOrder: 2 },
      { id: "c-research", termId: "term-fall", name: "使用者研究", color: "#5c83a6", icon: "⌕", tags: ["設計研究"], archived: false, sortOrder: 3 }
    ],
    chapters: [
      { id: "ch-memory", courseId: "c-psych", title: "第 3 章 記憶與注意力", sortOrder: 0, tags: ["記憶"], archived: false },
      { id: "ch-longterm", courseId: "c-psych", title: "第 4 章 長期記憶", sortOrder: 1, tags: [], archived: false },
      { id: "ch-tree", courseId: "c-data", title: "第 5 章 樹與搜尋", sortOrder: 0, tags: ["樹"], archived: false },
      { id: "ch-prob", courseId: "c-stats", title: "第 4 章 假設檢定", sortOrder: 0, tags: ["p 值"], archived: false },
      { id: "ch-method", courseId: "c-research", title: "第 2 章 研究方法", sortOrder: 0, tags: [], archived: false }
    ],
    materials: [
      { id: "m-memory", name: "記憶與注意力_課堂講義.pdf", mimeType: "application/pdf", courseId: "c-psych", chapterId: "ch-memory", tags: ["工作記憶", "注意力"], sourceType: "upload", status: "completed", pageCount: 18, size: 1840000, updatedAt: iso(-1), chunks: [{ text: "工作記憶是短暫保存並操作資訊的系統，包含中央執行系統、語音迴路、視覺空間模板與情節緩衝器。中央執行系統負責分配注意力與協調子系統。", location: "第 8 頁" }, { text: "注意力可分為選擇性注意、分配注意與持續注意。雞尾酒會效應說明人們能在嘈雜環境中選擇性注意特定談話。", location: "第 12 頁" }] },
      { id: "m-memory-extra", name: "工作記憶課堂補充.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", courseId: "c-psych", chapterId: "ch-memory", tags: ["工作記憶"], sourceType: "drive", status: "completed", pageCount: 6, size: 760000, updatedAt: iso(-2), chunks: [{ text: "Baddeley 與 Hitch 提出多成分工作記憶模型。語音迴路處理語音與語言資訊，視覺空間模板暫存視覺及空間資訊。", location: "第 2 段" }] },
      { id: "m-tree", name: "二元搜尋樹與平衡樹.pptx", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation", courseId: "c-data", chapterId: "ch-tree", tags: ["BST", "資料結構"], sourceType: "upload", status: "completed", pageCount: 24, size: 3420000, updatedAt: iso(-3), chunks: [{ text: "二元搜尋樹的左子樹鍵值小於根節點，右子樹鍵值大於根節點。平均搜尋時間為 O(log n)，但退化時可能達 O(n)。", location: "投影片 7" }, { text: "AVL 樹透過旋轉維持平衡，任一節點左右子樹高度差最多為一。", location: "投影片 18" }] },
      { id: "m-stats", name: "假設檢定與 p 值.pdf", mimeType: "application/pdf", courseId: "c-stats", chapterId: "ch-prob", tags: ["p 值", "顯著水準"], sourceType: "upload", status: "completed", pageCount: 15, size: 2100000, updatedAt: iso(-4), chunks: [{ text: "p 值是在虛無假設為真時，觀察到目前資料或更極端結果的機率。p 值小於顯著水準時，拒絕虛無假設。", location: "第 6 頁" }] },
      { id: "m-scan", name: "課堂補充資料_掃描版.pdf", mimeType: "application/pdf", courseId: "c-research", chapterId: "ch-method", tags: ["OCR", "訪談"], sourceType: "upload", status: "completed", pageCount: 9, size: 4900000, ocr: true, ocrLanguages: ["繁體中文", "英文"], updatedAt: iso(-5), chunks: [{ text: "半結構式訪談兼具訪談大綱與彈性追問，研究者可依受訪者回答深入探索經驗。", location: "第 4 頁" }] }
    ],
    notes: [
      { id: "n-memory", title: "記憶模型比較", body: "中央執行系統負責協調注意力；語音迴路與視覺空間模板處理不同類型資訊。複習時要能說出兩者的差異。", courseId: "c-psych", chapterId: "ch-memory", materialId: "m-memory", updatedAt: iso(-1) },
      { id: "n-tree", title: "BST 搜尋重點", body: "左小右大；若輸入順序不理想，樹可能退化成鏈結串列。", courseId: "c-data", chapterId: "ch-tree", materialId: "m-tree", updatedAt: iso(-2) }
    ],
    artifacts: [],
    reviews: [
      { id: "r-memory", title: "工作記憶模型", courseId: "c-psych", chapterId: "ch-memory", dueAt: iso(0), status: "pending", minutes: 10 },
      { id: "r-tree", title: "二元搜尋樹", courseId: "c-data", chapterId: "ch-tree", dueAt: iso(-1), status: "pending", minutes: 15 },
      { id: "r-stats", title: "假設檢定與 p 值", courseId: "c-stats", chapterId: "ch-prob", dueAt: iso(0), status: "pending", minutes: 12 },
      { id: "r-research", title: "半結構式訪談", courseId: "c-research", chapterId: "ch-method", dueAt: iso(1), status: "pending", minutes: 15 }
    ],
    notifications: [
      { id: "notice-welcome", title: "歡迎使用 EazyOrganize", body: "你的學習工作區已準備就緒。資料目前保存在這個瀏覽器。", createdAt: new Date().toISOString(), read: false, type: "system" }
    ],
    preferences: { driveConnected: false }
  };

  const clone = (x) => JSON.parse(JSON.stringify(x));
  const storageKey = "eazyorganize.demo.v1";
  let state;
  try { state = JSON.parse(localStorage.getItem(storageKey)) || clone(seed); } catch { state = clone(seed); }
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {} };
  const id = (prefix = "item") => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const list = (key) => clone(state[key] || []);
  const repo = {
    getState: () => clone(state),
    get: (key, itemId) => clone((state[key] || []).find(x => x.id === itemId) || null),
    list,
    upsert(key, item) { const row = { ...item, id: item.id || id(key.slice(0, 3)) }; const arr = state[key] || (state[key] = []); const i = arr.findIndex(x => x.id === row.id); if (i < 0) arr.push(row); else arr[i] = { ...arr[i], ...row }; save(); return clone(row); },
    remove(key, itemId) { state[key] = (state[key] || []).filter(x => x.id !== itemId); save(); },
    update(key, itemId, patch) { const row = (state[key] || []).find(x => x.id === itemId); if (!row) return null; Object.assign(row, patch); save(); return clone(row); },
    updatePrefs(patch) { state.preferences = { ...state.preferences, ...patch }; save(); return clone(state.preferences); },
    reset() { state = clone(seed); save(); },
    export() { return clone(state); },
    clearUserData() { state = { ...clone(seed), terms: [], courses: [], chapters: [], materials: [], notes: [], artifacts: [], reviews: [], notifications: [], preferences: {} }; save(); }
  };
  window.EazyData = { repo, id, isoDate: iso, seed: clone(seed) };
})();
