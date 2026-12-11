/* Grounds the original EazyOrganize assistant UI in selected material chunks. */
(function () {
  const root = document.getElementById("eazy-mockup");
  const form = root?.querySelector(".ez-chat-compose");
  const chat = root?.querySelector(".ez-chat");
  if (!root || !form || !chat) return;

  const input = form.querySelector("input");
  const sourceChip = root.querySelector(".ez-source-chip");
  const modal = root.querySelector("#ez-modal-form");
  const sourcePanel = root.querySelector(".ez-ai-side .ez-side-panel");
  let catalog = [];
  let selectedIds = [];
  let currentRequest = null;
  let currentArtifact = null;
  let pendingTask = "question";

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }
  function activeUid() { return window.EazyAuthUI?.currentUser?.uid || "demo"; }
  function selectedStorageKey() { return `eazyorganize.aiSources.${activeUid()}`; }
  function sessionStorageKey() { return `eazyorganize.aiSession.${activeUid()}`; }
  function taskTitle(task) {
    return ({ question: "教材問答", summary: "教材摘要", notes: "複習筆記", terms: "專有名詞整理", quiz: "練習題", plan: "複習清單" })[task] || "教材問答";
  }
  function getSavedSelection() {
    try {
      const saved = JSON.parse(localStorage.getItem(selectedStorageKey()) || "[]");
      return Array.isArray(saved) ? saved.filter(id => typeof id === "string") : [];
    } catch (_) { return []; }
  }
  function setSavedSelection(ids) {
    selectedIds = [...new Set(ids)].filter(id => catalog.some(material => material.id === id));
    try { localStorage.setItem(selectedStorageKey(), JSON.stringify(selectedIds)); } catch (_) { /* Keep the current selection for this page. */ }
    renderSourceSummary();
  }
  function mockCatalog() {
    const repo = window.EazyData?.repo;
    return repo ? repo.list("materials").filter(item => item.status === "completed") : [];
  }
  async function loadCatalog() {
    const service = window.EazyServices;
    const client = service?.authService?.mode === "firebase" ? await window.EazyFirebaseReady : null;
    if (client?.workspaceService && window.EazyAuthUI?.currentUser?.uid) {
      const remote = await client.workspaceService.list("materials");
      const ready = remote.filter(item => item.status === "completed");
      if (ready.length) {
        catalog = await Promise.all(ready.map(async item => ({
          ...item,
          chunks: await client.workspaceService.listChunks(item.id)
        })));
        const previous = getSavedSelection().filter(id => catalog.some(item => item.id === id));
        if (previous.length) selectedIds = previous;
        else selectedIds = catalog.slice(0, 2).map(item => item.id);
        renderSourceSummary();
        return catalog;
      }
    }
    catalog = mockCatalog();
    const previous = getSavedSelection().filter(id => catalog.some(item => item.id === id));
    if (previous.length) selectedIds = previous;
    else {
      const cognitive = catalog.filter(item => item.courseId === "c-psych");
      selectedIds = (cognitive.length ? cognitive : catalog).slice(0, 2).map(item => item.id);
    }
    renderSourceSummary();
    return catalog;
  }
  function renderSourceSummary() {
    const selected = catalog.filter(item => selectedIds.includes(item.id));
    if (sourceChip) {
      const icons = [...sourceChip.children].filter(node => node.tagName === "I");
      const first = icons[0];
      const last = icons[icons.length - 1];
      if (first && last) sourceChip.replaceChildren(first, document.createTextNode(`${selected.length} 份教材`), last);
      sourceChip.setAttribute("aria-label", `選擇 AI 回答來源，目前選取 ${selected.length} 份`);
    }
    if (sourcePanel) {
      sourcePanel.querySelectorAll(".ez-source-row").forEach(node => node.remove());
      const button = sourcePanel.querySelector(".ez-text-link");
      for (const item of selected) {
        const row = document.createElement("div");
        row.className = "ez-source-row";
        row.textContent = item.name || "未命名教材";
        const location = document.createElement("span");
        location.textContent = item.pageCount ? `${item.pageCount} 頁` : `${item.chunks?.length || 0} 段`;
        row.append(location);
        if (button) sourcePanel.insertBefore(row, button);
        else sourcePanel.append(row);
      }
    }
  }
  function showSourceDialog() {
    if (!modal || modal.dataset.kind !== "sources") return;
    const actions = modal.querySelector(".ez-modal-actions");
    const actionsMarkup = actions?.outerHTML || "";
    const available = catalog.map(item => {
      const checked = selectedIds.includes(item.id) ? " checked" : "";
      const location = item.pageCount ? `${item.pageCount} 頁` : `${item.chunks?.length || 0} 段`;
      return `<label class="ez-drive-option"><input type="checkbox" name="source" value="${escapeHTML(item.id)}"${checked}>${escapeHTML(item.name || "未命名教材")} <span>${escapeHTML(location)}</span></label>`;
    }).join("");
    modal.innerHTML = `${available || '<p class="ez-empty-state">目前沒有已完成處理的教材可供選取。</p>'}${actionsMarkup}`;
  }
  function addMessage(text, kind, citations = [], demo = false) {
    const message = document.createElement("div");
    message.className = `ez-message${kind === "user" ? " user" : ""}`;
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    paragraph.style.whiteSpace = "pre-wrap";
    message.append(paragraph);
    if (demo) {
      const mode = document.createElement("div");
      mode.className = "ez-citation";
      mode.textContent = "示範回覆 · Gemini 後端尚未部署";
      message.append(mode);
    }
    for (const citation of citations) {
      const row = document.createElement("div");
      row.className = "ez-citation";
      row.textContent = `來源：${citation.materialName || "教材"} · ${citation.location || "未標示位置"}`;
      message.append(row);
    }
    return message;
  }
  function sessionId() {
    let value = null;
    try { value = localStorage.getItem(sessionStorageKey()); } catch (_) { /* Use an in-memory id. */ }
    if (!value) {
      value = globalThis.crypto?.randomUUID?.().replaceAll("-", "") || `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      try { localStorage.setItem(sessionStorageKey(), value); } catch (_) { /* Use an in-memory id. */ }
    }
    return value;
  }
  function inferLanguage(prompt) {
    if (/(?:日文|日語|日本語)/i.test(prompt)) return "日本語";
    if (/(?:韓文|韓語|한국어)/i.test(prompt)) return "한국어";
    if (/(?:英文|英語|English|in English)/i.test(prompt)) return "English";
    return "繁體中文";
  }
  function renderActions(message) {
    const actions = document.createElement("div");
    actions.className = "ez-ai-actions";
    const definitions = [["save", "保存產出"], ["note", "存為筆記"], ["review", "加入複習"], ["edit", "編輯回答"], ["delete", "刪除產出"], ["regenerate", "重新生成"]];
    for (const [action, label] of definitions) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ez-text-link";
      button.dataset.aiAction = action;
      button.textContent = label;
      actions.append(button);
    }
    message.append(actions);
  }
  async function ask(prompt, task = "question") {
    const normalizedPrompt = String(prompt || "").trim();
    if (!normalizedPrompt) return;
    if (task === "question") task = inferTask(normalizedPrompt);
    if (!catalog.length) await loadCatalog();
    const materials = catalog.filter(item => selectedIds.includes(item.id));
    if (!materials.length) {
      root.querySelector(".ez-chat-compose")?.before(addMessage("先選取至少一份已完成處理的教材，助理才能根據來源回答。", "assistant"));
      return;
    }
    const userMessage = addMessage(normalizedPrompt, "user");
    const waiting = addMessage("正在根據所選教材整理回答…", "assistant");
    form.before(userMessage, waiting);
    chat.querySelectorAll(".ez-ai-actions button").forEach(button => { button.disabled = true; });
    const send = form.querySelector("button[type=submit]");
    if (send) send.disabled = true;
    form.setAttribute("aria-busy", "true");
    currentRequest = { prompt: normalizedPrompt, task, sourceIds: [...selectedIds], language: inferLanguage(normalizedPrompt), materials };
    try {
      const result = await window.EazyServices.aiService.respond({
        prompt: normalizedPrompt,
        task,
        sourceIds: selectedIds,
        materials,
        language: currentRequest.language,
        sessionId: sessionId()
      });
      const answer = addMessage(result.text || result.answer || "助理沒有回傳回答。", "assistant", result.citations || [], result.demo === true);
      currentArtifact = null;
      renderActions(answer);
      waiting.replaceWith(answer);
      answer.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    } catch (error) {
      const answer = addMessage(error?.message || "目前無法完成這次整理，請稍後再試。", "assistant");
      waiting.replaceWith(answer);
    } finally {
      if (send) send.disabled = false;
      form.removeAttribute("aria-busy");
      if (input) input.value = "";
    }
  }
  async function saveOutput() {
    if (!currentRequest) return;
    const latestMessage = [...chat.querySelectorAll(".ez-message:not(.user)")].at(-1);
    const lastAnswer = latestMessage?.querySelector("p");
    if (!lastAnswer) return;
    const citations = [...latestMessage.querySelectorAll(".ez-citation")]
      .filter(node => node.textContent.startsWith("來源："))
      .map(node => ({ label: node.textContent }));
    const artifact = {
      id: currentArtifact?.id || `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: currentRequest.task,
      prompt: currentRequest.prompt,
      language: currentRequest.language,
      sourceIds: currentRequest.sourceIds,
      content: lastAnswer.textContent,
      citations,
      title: taskTitle(currentRequest.task)
    };
    try {
      if (window.EazyServices.authService.mode === "firebase" && window.EazyServices.workspaceService) {
        const { id, ...data } = artifact;
        await window.EazyServices.workspaceService.save("aiArtifacts", id, data);
      } else {
        window.EazyData?.repo.upsert("artifacts", artifact);
      }
      currentArtifact = artifact;
      const saveButton = latestMessage.querySelector('[data-ai-action="save"]');
      if (saveButton) { saveButton.textContent = "已保存"; saveButton.disabled = true; }
    } catch (error) {
      const status = addMessage(`保存失敗：${error.message || "請稍後再試。"}`, "assistant");
      form.before(status);
    }
  }
  function openExistingModal(kind) {
    const label = kind === "note" ? /新增筆記/ : /新增複習項目/;
    const trigger = [...root.querySelectorAll("button")].find(button => label.test(button.textContent.trim()));
    if (!trigger) return;
    trigger.click();
    const title = modal?.elements?.[kind === "note" ? "noteTitle" : "reviewTitle"];
    const body = modal?.elements?.["noteBody"];
    if (title) title.value = taskTitle(currentRequest?.task || "question");
    if (kind === "note" && body) {
      const latestMessage = [...chat.querySelectorAll(".ez-message:not(.user)")].at(-1);
      const latest = latestMessage?.querySelector("p")?.textContent || "";
      const sourceList = catalog.filter(item => selectedIds.includes(item.id)).map(item => item.name).join("、");
      body.value = `${latest}${sourceList ? `\n\n來源教材：${sourceList}` : ""}`;
    }
  }
  async function fillHistoryDialog() {
    const sessionForm = root.querySelector("#ez-modal-form");
    if (!sessionForm || sessionForm.dataset.kind !== "history") return;
    const actions = sessionForm.querySelector(".ez-modal-actions")?.outerHTML || "";
    const service = window.EazyServices?.workspaceService;
    if (window.EazyServices?.authService?.mode !== "firebase" || !service) {
      sessionForm.innerHTML = `<p class="ez-empty-state">示範模式不會保存雲端對話紀錄。</p>${actions}`;
      return;
    }
    try {
      const sessions = await service.list("aiSessions");
      sessions.sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
      const rows = sessions.slice(0, 20).map(session =>
        `<button type="button" class="ez-note-entry" data-ai-session="${escapeHTML(session.id)}" style="width:100%;text-align:left;cursor:pointer"><strong>${escapeHTML(session.title || "學習對話")}</strong><p>開啟這段教材問答</p></button>`
      ).join("");
      sessionForm.innerHTML = `${rows || '<p class="ez-empty-state">目前沒有保存的學習對話。</p>'}${actions}`;
    } catch (error) {
      sessionForm.innerHTML = `<p class="ez-assignment-error">無法載入對話紀錄：${escapeHTML(error.message || "請稍後再試。")}</p>${actions}`;
    }
  }
  async function openSavedSession(sessionId) {
    const service = window.EazyServices?.workspaceService;
    if (!service || window.EazyServices?.authService?.mode !== "firebase") return;
    try {
      const messages = await service.listSessionMessages(sessionId);
      messages.sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
      chat.querySelectorAll(".ez-message").forEach(node => node.remove());
      messages.forEach(item => {
        const message = addMessage(item.content || "", item.role === "user" ? "user" : "assistant", item.citations || []);
        chat.insertBefore(message, root.querySelector(".ez-prompt-chips"));
      });
      try { localStorage.setItem(sessionStorageKey(), sessionId); } catch (_) { /* Continue with the visible history. */ }
      root.querySelector("#ez-modal-form [data-action=close-modal]")?.click();
      chat.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    } catch (error) {
      const message = addMessage(`無法載入這段對話：${error.message || "請稍後再試。"}`, "assistant");
      chat.insertBefore(message, root.querySelector(".ez-prompt-chips"));
    }
  }
  async function deleteCurrentOutput(button) {
    const message = button.closest(".ez-message");
    if (currentArtifact) {
      try {
        if (window.EazyServices.authService.mode === "firebase" && window.EazyServices.workspaceService) {
          await window.EazyServices.workspaceService.remove("aiArtifacts", currentArtifact.id);
        } else {
          window.EazyData?.repo.remove("artifacts", currentArtifact.id);
        }
      } catch (error) {
        const notice = addMessage(`刪除失敗：${error.message || "請稍後再試。"}`, "assistant");
        form.before(notice);
        return;
      }
    }
    message?.remove();
    currentArtifact = null;
  }
  function taskFromLabel(label) {
    if (/摘要|重點/.test(label)) return "summary";
    if (/題|練習/.test(label)) return "quiz";
    if (/複習清單|規劃/.test(label)) return "plan";
    if (/筆記/.test(label)) return "notes";
    if (/專有名詞|術語/.test(label)) return "terms";
    return "question";
  }
  function inferTask(prompt) {
    if (/(?:出\s*\d*\s*題|練習題|測驗題|考題)/.test(prompt)) return "quiz";
    if (/(?:摘要|章節重點|重點整理)/.test(prompt)) return "summary";
    if (/(?:筆記|複習筆記)/.test(prompt)) return "notes";
    if (/(?:專有名詞|術語|名詞解釋)/.test(prompt)) return "terms";
    if (/(?:複習清單|複習計畫|讀書計畫)/.test(prompt)) return "plan";
    return "question";
  }

  // Remove the sample transcript so it cannot be mistaken for a generated answer.
  chat.querySelectorAll(".ez-message").forEach(node => node.remove());
  const welcome = document.createElement("div");
  welcome.className = "ez-message";
  welcome.textContent = "你好！選擇教材後，可以提問、整理摘要、重點筆記、專有名詞、練習題或複習清單。回答會列出可回查的來源；找不到教材依據時會明確說明。";
  chat.insertBefore(welcome, root.querySelector(".ez-prompt-chips"));
  loadCatalog().catch(() => {});

  form.addEventListener("submit", event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const prompt = input?.value || "";
    const task = pendingTask;
    pendingTask = "question";
    ask(prompt, task);
  }, true);

  root.addEventListener("click", event => {
    const chip = event.target.closest(".ez-source-chip");
    const adjust = event.target.closest(".ez-ai-side .ez-text-link");
    const savedSession = event.target.closest("[data-ai-session]");
    if (savedSession) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openSavedSession(savedSession.dataset.aiSession);
      return;
    }
    const historyButton = event.target.closest(".ez-content-head button");
    if (historyButton && /對話紀錄/.test(historyButton.textContent)) {
      window.setTimeout(() => fillHistoryDialog(), 0);
      return;
    }
    if (chip || adjust) {
      loadCatalog().then(() => window.setTimeout(showSourceDialog, 0)).catch(() => {});
      return;
    }
    const promptButton = event.target.closest(".ez-prompt-chips button, .ez-prompt-option");
    if (promptButton) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const label = promptButton.textContent.trim();
      const task = taskFromLabel(label);
      const prompt = ({
        summary: "整理所選教材的章節摘要與核心重點。",
        quiz: "依所選教材產生 5 題練習題，並附答案依據。",
        plan: "依所選教材建立可執行的複習清單。",
        notes: "將所選教材整理成便於複習的重點筆記。",
        terms: "列出所選教材中的專有名詞並解釋。"
      })[task] || label;
      if (input) input.value = prompt;
      pendingTask = task;
      ask(prompt, task);
      pendingTask = "question";
      return;
    }
    const action = event.target.closest("[data-ai-action]");
    if (!action) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (action.dataset.aiAction === "save") saveOutput();
    else if (action.dataset.aiAction === "note") openExistingModal("note");
    else if (action.dataset.aiAction === "review") openExistingModal("review");
    else if (action.dataset.aiAction === "edit") {
      const answer = action.closest(".ez-message")?.querySelector("p");
      if (!answer) return;
      const editing = answer.getAttribute("contenteditable") === "true";
      answer.setAttribute("contenteditable", String(!editing));
      answer.setAttribute("role", editing ? "paragraph" : "textbox");
      action.textContent = editing ? "編輯回答" : "完成編輯";
      if (editing && currentArtifact) saveOutput();
      else if (!editing) answer.focus();
    }
    else if (action.dataset.aiAction === "delete") deleteCurrentOutput(action);
    else if (action.dataset.aiAction === "regenerate" && currentRequest) ask(currentRequest.prompt, currentRequest.task);
  }, true);

  if (modal) {
    modal.addEventListener("submit", event => {
      if (modal.dataset.kind !== "sources") return;
      const data = new FormData(modal);
      setSavedSelection(data.getAll("source").map(String));
    }, true);
  }

  window.EazyStudyAssistant = { loadCatalog, ask, get selectedSources() { return [...selectedIds]; } };
})();
