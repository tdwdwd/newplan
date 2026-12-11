/* Mock authentication gate for the supplied EazyOrganize prototype. */
(function () {
  const root = document.getElementById("eazy-mockup");
  const auth = window.EazyServices?.authService;
  if (!root || !auth) return;

  const sessionKey = "eazyorganize.mock-auth.v1";
  const style = document.createElement("style");
  style.textContent = `
    body #eazy-mockup { display:none; }
    body.ez-authenticated #eazy-mockup { display:block; }
    #ez-auth-shell { --auth-ink:#17201f; --auth-muted:#65716e; --auth-green:#1b725d; --auth-green-dark:#155e4c; --auth-line:#e5ebe8; --auth-paper:#fff; position:fixed; z-index:9999; inset:0; display:grid; place-items:center; overflow:auto; padding:32px; color:var(--auth-ink); background:radial-gradient(ellipse at 12% 8%,#e7f2ec 0,transparent 35%),radial-gradient(ellipse at 88% 92%,#edf1e8 0,transparent 32%),#f5f7f5; font:15px/1.5 Inter,"SF Pro Display","Noto Sans TC","PingFang TC",system-ui,sans-serif; }
    body.ez-authenticated #ez-auth-shell { display:none; }
    #ez-auth-shell *, #ez-auth-shell *::before, #ez-auth-shell *::after { box-sizing:border-box; }
    #ez-auth-shell button, #ez-auth-shell input { font:inherit; }
    #ez-auth-shell .auth-frame { display:grid; grid-template-columns:minmax(300px,1fr) minmax(360px,460px); width:min(100%,1000px); min-height:610px; overflow:hidden; border:1px solid rgba(225,233,228,.9); border-radius:24px; background:var(--auth-paper); box-shadow:0 30px 90px rgba(40,62,51,.13); }
    #ez-auth-shell .auth-story { position:relative; display:flex; flex-direction:column; justify-content:space-between; min-height:100%; padding:42px; color:#f4faf6; background:linear-gradient(155deg,#164f42 0%,#1c725b 58%,#39826b 100%); }
    #ez-auth-shell .auth-story::before, #ez-auth-shell .auth-story::after { position:absolute; content:""; border:1px solid rgba(255,255,255,.12); border-radius:50%; pointer-events:none; }
    #ez-auth-shell .auth-story::before { width:370px;height:370px;right:-140px;top:120px; }
    #ez-auth-shell .auth-story::after { width:270px;height:270px;right:-90px;top:170px; }
    #ez-auth-shell .auth-brand, #ez-auth-shell .auth-story-copy, #ez-auth-shell .auth-story-foot { position:relative; z-index:1; }
    #ez-auth-shell .auth-brand { display:flex;align-items:center;gap:12px;font-size:18px;font-weight:720;letter-spacing:-.04em; }
    #ez-auth-shell .auth-mark { display:grid;place-items:center;width:38px;height:38px;border:1px solid rgba(255,255,255,.25);border-radius:12px;background:rgba(255,255,255,.13);font-size:19px; }
    #ez-auth-shell .auth-kicker { margin:0 0 14px;color:#b9ddca;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase; }
    #ez-auth-shell .auth-story h1 { max-width:420px;margin:0;font-size:clamp(30px,4vw,43px);line-height:1.2;letter-spacing:-.055em; }
    #ez-auth-shell .auth-story-copy > p:not(.auth-kicker) { max-width:380px;margin:18px 0 0;color:rgba(244,250,246,.78);font-size:15px;line-height:1.8; }
    #ez-auth-shell .auth-benefits { display:grid;gap:14px;margin:30px 0 0;padding:0;list-style:none;color:rgba(244,250,246,.92);font-size:13px; }
    #ez-auth-shell .auth-benefits li { display:flex;align-items:center;gap:10px; }
    #ez-auth-shell .auth-check { display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:rgba(206,235,215,.18);color:#d5f0df;font-size:12px; }
    #ez-auth-shell .auth-story-foot { color:rgba(244,250,246,.58);font-size:11px; }
    #ez-auth-shell .auth-panel { display:flex;flex-direction:column;justify-content:center;padding:48px clamp(30px,5vw,58px); }
    #ez-auth-shell .auth-mobile-brand { display:none; }
    #ez-auth-shell .auth-panel h2 { margin:0;font-size:27px;line-height:1.25;letter-spacing:-.045em; }
    #ez-auth-shell .auth-intro { margin:9px 0 27px;color:var(--auth-muted);font-size:13px; }
    #ez-auth-shell .auth-form { display:grid;gap:16px; }
    #ez-auth-shell .auth-field { display:grid;gap:7px;color:#34413c;font-size:12px;font-weight:650; }
    #ez-auth-shell .auth-field input { width:100%;height:46px;padding:0 13px;border:1px solid #dce5e0;border-radius:10px;outline:0;color:var(--auth-ink);background:#fff;transition:border-color .16s,box-shadow .16s; }
    #ez-auth-shell .auth-field input::placeholder { color:#a0aaa5; }
    #ez-auth-shell .auth-field input:focus { border-color:#64a38a;box-shadow:0 0 0 3px rgba(54,131,101,.13); }
    #ez-auth-shell .auth-row { display:flex;justify-content:flex-end;margin-top:-7px; }
    #ez-auth-shell .auth-link { padding:0;border:0;background:none;color:var(--auth-green);font-size:12px;font-weight:650;text-decoration:none;cursor:pointer; }
    #ez-auth-shell .auth-link:hover { color:var(--auth-green-dark);text-decoration:underline; }
    #ez-auth-shell .auth-primary, #ez-auth-shell .auth-google { display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:46px;border-radius:10px;font-size:13px;font-weight:680;cursor:pointer;transition:transform .16s,background .16s,border-color .16s; }
    #ez-auth-shell .auth-primary { border:1px solid var(--auth-green);color:#fff;background:var(--auth-green);box-shadow:0 5px 12px rgba(27,114,93,.16); }
    #ez-auth-shell .auth-primary:hover { transform:translateY(-1px);background:var(--auth-green-dark); }
    #ez-auth-shell .auth-primary:disabled, #ez-auth-shell .auth-google:disabled { cursor:wait;opacity:.7;transform:none; }
    #ez-auth-shell .auth-divider { display:flex;align-items:center;gap:12px;margin:20px 0;color:#929d97;font-size:11px; }
    #ez-auth-shell .auth-divider::before, #ez-auth-shell .auth-divider::after { height:1px;flex:1;background:var(--auth-line);content:""; }
    #ez-auth-shell .auth-google { border:1px solid #e0e6e3;color:#34413c;background:#fff; }
    #ez-auth-shell .auth-google:hover { border-color:#bdcec5;background:#fafcfb; }
    #ez-auth-shell .google-g { font-weight:800;font-size:16px;background:conic-gradient(from -45deg,#4285f4 0 25%,#34a853 0 50%,#fbbc05 0 75%,#ea4335 0);background-clip:text;-webkit-text-fill-color:transparent; }
    #ez-auth-shell .auth-switch { margin:21px 0 0;text-align:center;color:var(--auth-muted);font-size:12px; }
    #ez-auth-shell .auth-message { min-height:20px;margin:0;color:#a74336;font-size:12px; }
    #ez-auth-shell .auth-message[data-kind="success"] { color:#24734e; }
    #ez-auth-shell .auth-note { margin:0;padding:12px 13px;border:1px solid #e4eee7;border-radius:10px;color:#50625a;background:#f5faf6;font-size:12px;line-height:1.7; }
    #ez-auth-shell .auth-back { display:inline-flex;align-items:center;gap:6px;justify-self:start;margin:0 0 20px; }
    #ez-auth-shell .auth-signout { width:100%;margin-top:13px;padding:9px 10px;border:1px solid var(--ez-line);border-radius:8px;color:var(--ez-secondary);background:var(--ez-paper);font:inherit;font-size:11px;text-align:left;cursor:pointer; }
    #ez-auth-shell .auth-signout:hover { border-color:var(--ez-line-strong);color:var(--ez-ink);background:var(--ez-paper-soft); }
    @media(max-width:720px) { #ez-auth-shell { padding:18px; } #ez-auth-shell .auth-frame { grid-template-columns:1fr;max-width:480px;min-height:0;border-radius:20px; } #ez-auth-shell .auth-story { display:none; } #ez-auth-shell .auth-panel { padding:30px clamp(22px,7vw,36px) 32px; } #ez-auth-shell .auth-mobile-brand { display:flex;align-items:center;gap:9px;margin-bottom:29px;color:#244f41;font-size:15px;font-weight:720;letter-spacing:-.03em; } #ez-auth-shell .auth-mobile-brand .auth-mark { width:32px;height:32px;border-color:#dbe8df;color:#286b51;background:#eff6f0;font-size:16px; } }
    @media(max-width:390px) { #ez-auth-shell { padding:10px; } #ez-auth-shell .auth-panel { padding:24px 20px 26px; } #ez-auth-shell .auth-panel h2 { font-size:24px; } }
    @media(prefers-reduced-motion:reduce) { #ez-auth-shell *,#ez-auth-shell *::before,#ez-auth-shell *::after { scroll-behavior:auto!important;transition:none!important; } }
  `;
  document.head.appendChild(style);

  const shell = document.createElement("div");
  shell.id = "ez-auth-shell";
  shell.setAttribute("role", "main");
  shell.setAttribute("aria-label", "EazyOrganize 登入");
  shell.innerHTML = `
    <section class="auth-frame" aria-label="帳號驗證">
      <aside class="auth-story" aria-hidden="true">
        <div class="auth-brand"><span class="auth-mark">▱</span><span>EazyOrganize</span></div>
        <div class="auth-story-copy"><p class="auth-kicker">YOUR STUDY SPACE</p><h1>把課程、教材與複習，整理成自己的節奏。</h1><p>登入你的學習工作區，接續整理課程、管理教材，並安排下一次複習。</p><ul class="auth-benefits"><li><span class="auth-check">✓</span>課程教材集中管理</li><li><span class="auth-check">✓</span>掌握複習進度與讀書時間</li><li><span class="auth-check">✓</span>隨時回到你的學習工作區</li></ul></div>
        <div class="auth-story-foot">EazyOrganize · 個人學習工作區</div>
      </aside>
      <section class="auth-panel" id="ez-auth-panel" aria-live="polite"></section>
    </section>`;
  document.body.appendChild(shell);

  const panel = shell.querySelector("#ez-auth-panel");
  let pendingUser = null;
  let busy = false;
  let activeUser = null;
  let unsubscribeWorkspace = null;

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }
  function mobileBrand() { return '<div class="auth-mobile-brand"><span class="auth-mark">▱</span><span>EazyOrganize</span></div>'; }
  function status(message = "", kind = "error") {
    const node = panel.querySelector(".auth-message");
    if (node) { node.textContent = message; node.dataset.kind = kind; }
  }
  function render(mode = "login", email = "") {
    shell.setAttribute("aria-label", mode === "register" ? "EazyOrganize 建立帳號" : mode === "reset" ? "EazyOrganize 重設密碼" : "EazyOrganize 登入");
    if (mode === "register") {
      panel.innerHTML = `${mobileBrand()}<h2>建立你的帳號</h2><p class="auth-intro">建立帳號，開始整理個人學習工作區。</p><form class="auth-form" data-auth-form="register" novalidate><label class="auth-field">姓名<input name="name" autocomplete="name" required maxlength="80" placeholder="輸入姓名"></label><label class="auth-field">電子郵件<input name="email" type="email" autocomplete="email" required value="${esc(email)}" placeholder="name@example.com"></label><label class="auth-field">密碼<input name="password" type="password" autocomplete="new-password" minlength="6" required placeholder="至少 6 個字元"></label><label class="auth-field">確認密碼<input name="confirmPassword" type="password" autocomplete="new-password" minlength="6" required placeholder="再次輸入密碼"></label><p class="auth-message" role="alert" aria-live="polite"></p><button class="auth-primary" type="submit">建立帳號</button></form><p class="auth-switch">已經有帳號？ <button class="auth-link" type="button" data-auth-view="login">返回登入</button></p>`;
    } else if (mode === "reset") {
      panel.innerHTML = `${mobileBrand()}<button class="auth-link auth-back" type="button" data-auth-view="login">← 返回登入</button><h2>重設密碼</h2><p class="auth-intro">輸入帳號電子郵件，查看重設流程。</p><form class="auth-form" data-auth-form="reset" novalidate><label class="auth-field">電子郵件<input name="email" type="email" autocomplete="email" required value="${esc(email)}" placeholder="name@example.com"></label><p class="auth-message" role="status" aria-live="polite"></p><button class="auth-primary" type="submit">寄送重設說明</button></form>`;
    } else if (mode === "verify") {
      const address = esc(pendingUser?.email || email);
      const firebaseVerification = pendingUser?.requiresEmailVerification === true;
      const note = firebaseVerification
        ? `驗證信已寄至 <strong>${address}</strong>。請先點擊信中的驗證連結，再回到此頁確認。`
        : `已為 <strong>${address}</strong> 準備驗證信流程。此版本使用模擬服務，不會實際寄信；按下下方按鈕即可模擬完成驗證。`;
      const actionLabel = firebaseVerification ? "確認驗證並進入" : "模擬完成驗證並進入";
      panel.innerHTML = `${mobileBrand()}<h2>請確認電子郵件</h2><p class="auth-intro">帳號已建立，接下來完成電子郵件驗證。</p><div class="auth-form"><p class="auth-note">${note}</p><p class="auth-message" role="alert" aria-live="polite"></p><button class="auth-primary" type="button" data-auth-action="verify">${actionLabel}</button><button class="auth-link" type="button" data-auth-view="login">稍後再登入</button></div>`;
    } else {
      const demoNote = auth.mode === "mock"
        ? '<p class="auth-note">本機示範登入：輸入有效電子郵件及至少 6 位密碼即可進入，不會連接 Firebase。</p>'
        : "";
      panel.innerHTML = `${mobileBrand()}<h2>歡迎回來</h2><p class="auth-intro">登入後繼續你的學習安排。</p>${demoNote}<form class="auth-form" data-auth-form="login" novalidate><label class="auth-field">電子郵件<input name="email" type="email" autocomplete="email" required value="${esc(email)}" placeholder="name@example.com"></label><label class="auth-field">密碼<input name="password" type="password" autocomplete="current-password" minlength="6" required placeholder="輸入密碼"></label><div class="auth-row"><button class="auth-link" type="button" data-auth-view="reset">忘記密碼？</button></div><p class="auth-message" role="alert" aria-live="polite"></p><button class="auth-primary" type="submit">登入</button></form><div class="auth-divider">或使用</div><button class="auth-google" type="button" data-auth-action="google"><span class="google-g" aria-hidden="true">G</span>使用 Google 帳號登入</button><p class="auth-switch">還沒有帳號？ <button class="auth-link" type="button" data-auth-view="register">建立帳號</button></p>`;
    }
  }
  function storeSession(user) {
    try { localStorage.setItem(sessionKey, JSON.stringify({ name: user.name || user.email.split("@")[0], email: user.email })); } catch (_) { /* A temporary session still works if storage is unavailable. */ }
  }
  function readSession() {
    try {
      const value = JSON.parse(localStorage.getItem(sessionKey) || "null");
      if (value && typeof value.email === "string" && value.email.includes("@")) return value;
    } catch (_) { /* Ignore malformed or unavailable local storage. */ }
    return null;
  }
  function updateProfile(user) {
    const name = user.name || user.email.split("@")[0];
    const initial = Array.from(name.trim())[0] || "學";
    const summary = root.querySelector(".ez-profile > summary");
    const accountAvatar = root.querySelector(".ez-account .ez-avatar");
    const accountName = root.querySelector(".ez-account-name");
    const accountEmail = root.querySelector(".ez-account-email");
    if (summary) summary.textContent = initial;
    if (accountAvatar) accountAvatar.textContent = initial;
    if (accountName) accountName.textContent = name;
    if (accountEmail) accountEmail.textContent = user.email;
  }
  async function enter(user) {
    if (!user?.email) return;
    const normalized = { name: user.name || user.email.split("@")[0], email: user.email };
    const workspace = window.EazyServices.workspaceService;
    if (auth.mode === "firebase" && workspace) {
      await workspace.ensureProfile(user);
      const cacheKey = "eazyorganize.study.v1";
      let local = null;
      try { local = JSON.parse(localStorage.getItem(cacheKey) || "null"); } catch (_) { /* Ignore an unreadable local cache. */ }
      const cloud = await workspace.loadPrototypeSnapshot();
      if (local?.ownerUid && local.ownerUid !== user.uid) {
        if (cloud) localStorage.setItem(cacheKey, JSON.stringify({ ...cloud, ownerUid: user.uid }));
        else localStorage.removeItem(cacheKey);
        if (window.location?.reload) { window.location.reload(); return; }
        local = cloud;
      }
      if (cloud && (!local || Number(cloud.savedAt) > Number(local.savedAt))) {
        localStorage.setItem(cacheKey, JSON.stringify({ ...cloud, ownerUid: user.uid }));
        if (window.location?.reload) { window.location.reload(); return; }
      } else if (local && (!cloud || Number(local.savedAt) > Number(cloud.savedAt))) {
        await workspace.savePrototypeSnapshot({ ...local, ownerUid: user.uid });
      }
      unsubscribeWorkspace?.();
      unsubscribeWorkspace = workspace.listenPrototypeSnapshot(snapshot => {
        if (!snapshot || (snapshot.ownerUid && snapshot.ownerUid !== user.uid)) return;
        let current = null;
        try { current = JSON.parse(localStorage.getItem(cacheKey) || "null"); } catch (_) { /* Replace an unreadable cache. */ }
        if (Number(snapshot.savedAt) > Number(current?.savedAt || 0) && window.location?.reload) {
          localStorage.setItem(cacheKey, JSON.stringify({ ...snapshot, ownerUid: user.uid }));
          window.location.reload();
        }
      });
    }
    activeUser = { uid: user.uid || null, name: normalized.name, email: normalized.email };
    storeSession(normalized);
    updateProfile(normalized);
    document.body.classList.add("ez-authenticated");
    shell.setAttribute("aria-hidden", "true");
    root.removeAttribute("aria-hidden");
    pendingUser = null;
  }
  async function leave() {
    try { await auth.signOut(); }
    catch (error) { console.error("Sign-out failed", error); return; }
    try { localStorage.removeItem(sessionKey); } catch (_) { /* Continue to the login view. */ }
    unsubscribeWorkspace?.();
    unsubscribeWorkspace = null;
    if (auth.mode === "firebase") {
      try { localStorage.removeItem("eazyorganize.study.v1"); } catch (_) { /* Continue to the login view. */ }
    }
    activeUser = null;
    document.body.classList.remove("ez-authenticated");
    root.setAttribute("aria-hidden", "true");
    shell.removeAttribute("aria-hidden");
    pendingUser = null;
    render("login");
    if (window.location?.reload) window.location.reload();
  }
  function validEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
  function setBusy(value) {
    busy = value;
    const button = panel.querySelector('button[type="submit"], [data-auth-action="google"], [data-auth-action="verify"]');
    if (button) button.disabled = value;
  }

  shell.addEventListener("click", async event => {
    const viewButton = event.target.closest("[data-auth-view]");
    if (viewButton) { render(viewButton.dataset.authView, panel.querySelector('[name="email"]')?.value || ""); return; }
    const action = event.target.closest("[data-auth-action]");
    if (!action || busy) return;
    if (action.dataset.authAction === "verify") {
      if (!pendingUser) return;
      setBusy(true);
      try { await enter(await auth.completeEmailVerification()); }
      catch (error) { status(error.message || "驗證尚未完成，請再檢查一次。"); }
      finally { setBusy(false); }
      return;
    }
    if (action.dataset.authAction === "google") {
      setBusy(true);
      try { await enter(await auth.google()); }
      catch (error) { status(error.message || "Google 登入未完成，請再試一次。"); }
      finally { setBusy(false); }
    }
  });

  shell.addEventListener("submit", async event => {
    const form = event.target.closest("form[data-auth-form]");
    if (!form) return;
    event.preventDefault();
    if (busy) return;
    const data = new FormData(form);
    const mode = form.dataset.authForm;
    const email = String(data.get("email") || "").trim();
    if (!validEmail(email)) { status("請輸入有效的電子郵件地址。"); form.querySelector('[name="email"]')?.focus(); return; }
    if (mode === "reset") {
      setBusy(true);
      try { await auth.resetPassword(email); status("已完成模擬寄送。若此信箱已註冊，將收到密碼重設說明。", "success"); }
      catch (error) { status(error.message || "目前無法處理，請稍後再試。"); }
      finally { setBusy(false); }
      return;
    }
    const password = String(data.get("password") || "");
    if (password.length < 6) { status("密碼至少需要 6 個字元。"); form.querySelector('[name="password"]')?.focus(); return; }
    if (mode === "register") {
      const name = String(data.get("name") || "").trim();
      if (!name) { status("請輸入姓名。"); form.querySelector('[name="name"]')?.focus(); return; }
      if (password !== String(data.get("confirmPassword") || "")) { status("兩次輸入的密碼不一致。"); form.querySelector('[name="confirmPassword"]')?.focus(); return; }
      setBusy(true);
      try { pendingUser = await auth.register(name, email, password); render("verify", email); }
      catch (error) { status(error.message || "目前無法建立帳號，請再試一次。"); }
      finally { setBusy(false); }
      return;
    }
    setBusy(true);
    try { await enter(await auth.signIn(email, password)); }
    catch (error) { status(error.message || "登入失敗，請確認帳號資訊後再試。"); }
    finally { setBusy(false); }
  });

  const profile = root.querySelector(".ez-profile-panel");
  if (profile && !profile.querySelector("[data-auth-signout]")) {
    const signOut = document.createElement("button");
    signOut.type = "button";
    signOut.className = "auth-signout";
    signOut.dataset.authSignout = "true";
    signOut.textContent = "登出";
    signOut.addEventListener("click", leave);
    profile.appendChild(signOut);
  }

  window.EazyAuthUI = { enter, leave, render, readSession, validEmail, get currentUser() { return activeUser; }, get pendingUser() { return pendingUser; }, get busy() { return busy; } };
  root.setAttribute("aria-hidden", "true");
  render("login");
  // Firebase may restore a previous session automatically. Keep the login gate
  // visible after a fresh page load so the user explicitly chooses to enter.
})();
