/* Replace these mock adapters with Firebase Auth, Storage, Functions and document processors. */
(function () {
  const allowed = new Set(["pdf", "pptx", "docx"]);
  const maxBytes = 25 * 1024 * 1024;
  const mimeByExt = { pdf: "application/pdf", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
  const basename = (name) => name.replace(/\.[^.]+$/, "");
  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
  const documentService = {
    validate(file) {
      const ext = (file.name.split(".").pop() || "").toLowerCase();
      if (!allowed.has(ext)) return { ok: false, reason: "此格式不支援。請選擇 PDF、PPTX 或 DOCX。" };
      if (file.size > maxBytes) return { ok: false, reason: "檔案超過 25 MB 上限，請壓縮後再試。" };
      if (file.type && file.type !== mimeByExt[ext] && !(ext === "pdf" && file.type === "application/octet-stream")) return { ok: false, reason: "檔案類型與副檔名不符，請確認檔案格式。" };
      return { ok: true, ext, mimeType: mimeByExt[ext] };
    },
    async process(file, onProgress) {
      onProgress?.(20, "正在建立教材資料…"); await delay(350);
      onProgress?.(55, "正在模擬文字擷取與索引…"); await delay(550);
      const ext = file.name.split(".").pop().toLowerCase();
      const sample = {
        pdf: "這是本機展示教材。數位 PDF 文字已模擬抽取完成；若此檔為掃描頁面，OCR 狀態會顯示待處理，正式版將辨識繁體中文與英文。",
        pptx: "這是簡報教材展示內容。已模擬擷取投影片文字並保留投影片位置，正式版會逐張處理簡報 XML。",
        docx: "這是 Word 教材展示內容。已模擬擷取段落文字並保留段落位置，正式版會由文件解析器處理。"
      }[ext];
      onProgress?.(88, "正在建立來源位置索引…"); await delay(350);
      const loc = ext === "pptx" ? "投影片 1" : ext === "docx" ? "第 1 段" : "第 1 頁";
      return { status: "completed", pageCount: 1, chunks: [{ text: `${basename(file.name)}。${sample}`, location: loc }], ocr: ext === "pdf" && file.name.toLowerCase().includes("scan") };
    },
    driveFiles() {
      return [
        { name: "課堂補充：記憶與注意力.pdf", ext: "pdf", courseId: "c-psych", chapterId: "ch-memory", size: 1240000 },
        { name: "資料結構複習簡報.pptx", ext: "pptx", courseId: "c-data", chapterId: "ch-tree", size: 2450000 },
        { name: "訪談研究方法.docx", ext: "docx", courseId: "c-research", chapterId: "ch-method", size: 520000 }
      ];
    }
  };
  const words = (value) => {
    const raw = value.toLowerCase().replace(/請|幫我|根據|教材|整理|說明|解釋|什麼|如何|一下|可以|列出|生成|產生|依據|內容|重點|摘要|的|與|及|是|為|對|有關/g, " ");
    const latin = raw.match(/[a-z0-9]{2,}/g) || [];
    const chinese = (raw.match(/[\u3400-\u9fff]{2,}/g) || []).flatMap(group => {
      const pairs = []; for (let i = 0; i < group.length - 1; i++) pairs.push(group.slice(i, i + 2));
      return pairs;
    });
    return [...new Set([...latin, ...chinese])];
  };
  function generateMockQuiz(prompt, sources, english = false) {
    const countMatch = String(prompt || "").match(/(?:出|產生|生成|提供|create|generate)?\s*(\d{1,2})\s*(?:題|(?:[A-Za-z-]+\s+){0,3}questions?)/i);
    const count = Math.max(1, Math.min(20, Number(countMatch?.[1]) || 5));
    const type = /選擇題|multiple[ -]?choice/i.test(prompt) ? "choice"
      : /是非題|判斷題|對錯題|true[ -]?false/i.test(prompt) ? "trueFalse"
      : /填空題|填充題|fill[ -]?in/i.test(prompt) ? "fill"
      : "short";
    const typeName = english
      ? ({ choice: "multiple-choice", trueFalse: "true/false", fill: "fill-in", short: "short-answer" })[type]
      : ({ choice: "選擇題", trueFalse: "是非題", fill: "填空題", short: "簡答題" })[type];
    const questions = Array.from({ length: count }, (_, index) => {
      const source = sources[index % sources.length];
      const quote = source.text.replace(/\s+/g, " ").slice(0, 180);
      const location = source.location || (english ? "the cited passage" : "所引段落");
      if (type === "choice") {
        return english
          ? `${index + 1}. Based on ${location}, which statement matches the selected material?\nA. ${quote}\nB. A detail not stated in the material\nC. A statement that contradicts the cited passage\nD. A statement that cannot be verified from this source\nAnswer: A (check the citation).`
          : `${index + 1}. 根據${location}，下列何者符合所選教材？\nA. ${quote}\nB. 教材未提及的其他內容\nC. 與引用段落相反的說法\nD. 無法從此來源核對的說法\n答案：A（請核對引用）`;
      }
      if (type === "trueFalse") {
        return english
          ? `${index + 1}. True or false: The selected material states: “${quote}”\nAnswer: True (check the citation).`
          : `${index + 1}. 是非題：所選教材在${location}提到「${quote}」。\n答案：是（請核對引用）`;
      }
      if (type === "fill") {
        return english
          ? `${index + 1}. Complete the key idea from ${location}: ______\nReference answer: ${quote}`
          : `${index + 1}. 填入教材${location}的核心內容：______\n參考答案：${quote}`;
      }
      return english
        ? `${index + 1}. In your own words, explain the key idea in ${location}.\nReference answer: ${quote}`
        : `${index + 1}. 請用自己的話說明教材${location}的核心內容。\n參考答案：${quote}`;
    });
    return `${english ? "## Practice questions" : "## 練習題"} (${count} ${typeName})\n\n${questions.join("\n\n")}`;
  }
  const aiService = {
    async respond({ prompt, task, materials, language }) {
      await delay(700);
      const sourceChunks = materials.flatMap(m => (m.chunks || []).map(c => ({ ...c, materialName: m.name, materialId: m.id })));
      if (!sourceChunks.length) return { text: "目前沒有選取可用的教材來源。請選擇至少一份教材，再提出問題或生成內容。", citations: [], insufficient: true };
      const queryWords = words(prompt).filter(w => !["請", "幫我", "整理", "說明", "什麼", "如何", "根據", "教材", "一下", "為何", "比較", "可以"].includes(w));
      let matched = sourceChunks.map(c => ({ ...c, score: queryWords.filter(w => c.text.toLowerCase().includes(w)).length })).filter(c => !queryWords.length || c.score > 0).sort((a, b) => b.score - a.score);
      if (task !== "question" && matched.length === 0) matched = sourceChunks;
      if (task === "question" && matched.length === 0) return { text: "我在目前選取的教材中找不到足夠依據回答這個問題。你可以改用教材中的關鍵詞提問，或選取其他來源。", citations: [], insufficient: true };
      const citations = matched.slice(0, 3).map(c => ({ materialId: c.materialId, materialName: c.materialName, location: c.location }));
      const excerpts = matched.slice(0, 3).map(c => `• ${c.text}`).join("\n");
      let text;
      if (task === "summary") text = `以下是依據已選教材整理的重點摘要：\n\n${excerpts}\n\n建議先遮住重點，嘗試用自己的話回想，再回到來源核對。`;
      else if (task === "notes") text = `# 複習筆記\n\n${excerpts}\n\n## 自我檢核\n- 我能解釋以上概念嗎？\n- 我能舉出教材中的例子嗎？`;
      else if (task === "terms") text = `## 專有名詞整理\n\n${excerpts}\n\n請對照教材原文確認術語定義。`;
      else if (task === "quiz") text = generateMockQuiz(prompt, matched);
      else if (task === "plan") text = `## 複習清單\n\n${matched.slice(0, 3).map((c, i) => `${i + 1}. 閱讀「${c.materialName}」${c.location}，用自己的話整理核心概念。`).join("\n")}\n\n完成後回到教材核對引用內容。`;
      else text = `依據選取教材，相關內容如下：\n\n${excerpts}\n\n請參考附上的教材位置進一步核對。`;
      if (/english/i.test(language || "")) {
        const quote = matched.slice(0, 3).map(c => `• ${c.text}`).join("\n");
        text = task === "question"
          ? `Based only on the selected material, the relevant source passage is:\n\n${quote}\n\nPlease check the cited page or paragraph for context.`
          : task === "summary" ? `## Study summary\n\nKey points from the selected material:\n${quote}\n\nReview the cited source and explain each idea in your own words.`
          : task === "notes" ? `# Review notes\n\n${quote}\n\n## Self-check\n- Can I explain these concepts?\n- Can I give an example from the source?`
          : task === "terms" ? `## Key terms\n\n${quote}\n\nCheck the original source for the exact definitions.`
          : task === "quiz" ? generateMockQuiz(prompt, matched, true)
          : task === "plan" ? `## Review checklist\n\n${matched.slice(0, 3).map((c, i) => `${i + 1}. Read ${c.materialName} at ${c.location}, then recall the main idea from memory.`).join("\n")}\n\nUse the citations to check your understanding.`
          : text;
      } else if (language && !/繁體|中文/i.test(language)) text = `[輸出語言：${language}（模擬）]\n${text}`;
      return { text, citations, insufficient: false };
    }
  };
  let mockPendingUser = null;
  window.EazyServices = { documentService, aiService, authService: {
    async signIn(email, password) { await delay(250); if (!email || !password) throw new Error("請填寫電子郵件及密碼。"); if (password.length < 6) throw new Error("密碼至少需要 6 個字元。"); return { name: email.split("@")[0], email, verified: true }; },
    async register(name, email, password) { if (!name.trim()) throw new Error("請輸入姓名。"); const user = await this.signIn(email, password); mockPendingUser = { ...user, name: name.trim(), verified: false }; return mockPendingUser; },
    async resetPassword(email) { await delay(250); if (!email) throw new Error("請輸入電子郵件。"); return true; },
    async google() { await delay(250); return { name: "林怡安", email: "yi-an.lin@gmail.com", verified: true }; },
    async currentUser() { try { return JSON.parse(localStorage.getItem("eazyorganize.mock-auth.v1") || "null"); } catch { return null; } },
    async completeEmailVerification() { const user = mockPendingUser || await this.currentUser(); mockPendingUser = null; return user ? { ...user, verified: true } : null; },
    async signOut() { mockPendingUser = null; return true; }
  } };
})();
