const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");

test("index keeps the supplied prototype intact and only adds service scripts", () => {
  const original = read("EazyOrganize_Study_With_Timer.html");
  const entry = read("index.html");
  const prototypeEntry = entry
    .replace("#eazy-mockup{visibility:hidden}body.ez-authenticated #eazy-mockup{visibility:visible}", "")
    .replace(/\n<script src="mock-data\.js"><\/script>\n<script src="mock-services\.js"><\/script>\n<script src="firebase-config\.js"><\/script>\n<script src="study-assistant\.js"><\/script>\n<script src="legacy-auth\.js"><\/script>/, "");
  assert.equal(prototypeEntry, original);
  for (const screen of ["overview", "courses", "assistant", "review"]) assert.match(entry, new RegExp(`data-view="${screen}"`));
  assert.match(entry, /ez-focus-start/);
  assert.match(entry, /src="mock-services\.js"/);
  assert.match(entry, /src="legacy-auth\.js"/);
});

class Element {
  constructor(selector = "") {
    this.selector = selector;
    this.listeners = {};
    this.children = [];
    this.dataset = {};
    this.attributes = {};
    this.innerHTML = "";
    this.textContent = "";
    this.disabled = false;
    this.value = "";
    this.className = "";
  }
  addEventListener(type, listener) { this.listeners[type] = listener; }
  appendChild(child) { this.children.push(child); return child; }
  setAttribute(name, value) { this.attributes[name] = value; }
  removeAttribute(name) { delete this.attributes[name]; }
  querySelector(selector) {
    if ((this.selector === "#ez-auth-shell" || this.id === "ez-auth-shell") && selector === "#ez-auth-panel") return this.panel;
    if (this.selector === "#ez-auth-panel" && selector === ".auth-message") return this.message;
    if (this.selector === "#ez-auth-panel" && selector.startsWith('button[type="submit"]')) return this.submitButton;
    if (this.selector === ".ez-profile-panel" && selector === "[data-auth-signout]") return null;
    return null;
  }
}

function createContext() {
  const values = new Map();
  const panel = new Element("#ez-auth-panel");
  panel.message = new Element(".auth-message");
  panel.submitButton = new Element("submit-button");
  const shell = new Element("#ez-auth-shell");
  shell.panel = panel;
  const profile = new Element(".ez-profile-panel");
  const summary = new Element("profile-summary");
  const avatar = new Element("account-avatar");
  const name = new Element("account-name");
  const email = new Element("account-email");
  const rootElement = new Element("#eazy-mockup");
  rootElement.querySelector = selector => ({
    ".ez-profile-panel": profile,
    ".ez-profile > summary": summary,
    ".ez-account .ez-avatar": avatar,
    ".ez-account-name": name,
    ".ez-account-email": email
  })[selector] || null;
  const bodyClasses = new Set();
  const body = new Element("body");
  body.classList = { add: value => bodyClasses.add(value), remove: value => bodyClasses.delete(value), contains: value => bodyClasses.has(value) };
  body.appendChild = child => { if (child.selector === "#ez-auth-shell") return child; body.children.push(child); return child; };
  const head = new Element("head");
  const document = {
    body,
    head,
    getElementById: id => id === "eazy-mockup" ? rootElement : null,
    createElement: tag => tag === "div" ? shell : new Element(tag)
  };
  const context = {
    console, document, Date, Math, JSON,
    location: { protocol: "file:" },
    FormData: class { constructor(form) { this.form = form; } get(key) { return this.form.values[key] ?? null; } },
    localStorage: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: key => values.delete(key)
    },
    setTimeout: callback => { Promise.resolve().then(callback); return 1; },
    clearTimeout() {},
    setInterval,
    clearInterval
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(read("mock-services.js"), context, { filename: "mock-services.js" });
  vm.runInContext(read("firebase-config.js"), context, { filename: "firebase-config.js" });
  vm.runInContext(read("legacy-auth.js"), context, { filename: "legacy-auth.js" });
  return { context, shell, panel, rootElement, body, bodyClasses, values, profile, summary, avatar, name, email };
}

function form(mode, fields) {
  const item = new Element("form");
  item.dataset.authForm = mode;
  item.values = fields;
  item.closest = () => item;
  item.querySelector = selector => ({ focus() {} });
  return item;
}

test("mock email sign-in unlocks the original interface and logout returns to the gate", async () => {
  const state = createContext();
  assert.match(state.panel.innerHTML, /歡迎回來/);
  assert.match(state.panel.innerHTML, /本機示範登入/);
  assert.equal(state.rootElement.attributes["aria-hidden"], "true");
  let prevented = false;
  await state.shell.listeners.submit({
    target: form("login", { email: "student@example.com", password: "study123" }),
    preventDefault() { prevented = true; }
  });
  assert.equal(prevented, true);
  assert.equal(state.body.classList.contains("ez-authenticated"), true);
  assert.equal(state.rootElement.attributes["aria-hidden"], undefined);
  assert.equal(state.summary.textContent, "s");
  assert.equal(state.name.textContent, "student");
  assert.equal(state.email.textContent, "student@example.com");
  assert.equal(JSON.parse(state.values.get("eazyorganize.mock-auth.v1")).email, "student@example.com");
  await state.profile.children[0].listeners.click();
  assert.equal(state.body.classList.contains("ez-authenticated"), false);
  assert.match(state.panel.innerHTML, /歡迎回來/);
  assert.equal(state.values.has("eazyorganize.mock-auth.v1"), false);
});

test("registration presents mock email verification before entering the workspace", async () => {
  const state = createContext();
  await state.shell.listeners.click({ target: { closest: selector => selector === "[data-auth-view]" ? { dataset: { authView: "register" } } : null } });
  assert.match(state.panel.innerHTML, /確認密碼/);
  await state.shell.listeners.submit({
    target: form("register", { name: "陳小安", email: "an@example.com", password: "study123", confirmPassword: "study123" }),
    preventDefault() {}
  });
  assert.match(state.panel.innerHTML, /模擬服務/);
  assert.equal(state.body.classList.contains("ez-authenticated"), false);
  await state.shell.listeners.click({ target: { closest: selector => selector === "[data-auth-action]" ? { dataset: { authAction: "verify" } } : null } });
  assert.equal(state.body.classList.contains("ez-authenticated"), true);
  assert.equal(state.name.textContent, "陳小安");
});

test("password reset, validation feedback, and Google demo sign-in are wired", async () => {
  const state = createContext();
  await state.shell.listeners.click({ target: { closest: selector => selector === "[data-auth-view]" ? { dataset: { authView: "reset" } } : null } });
  await state.shell.listeners.submit({
    target: form("reset", { email: "student@example.com" }),
    preventDefault() {}
  });
  assert.match(state.panel.message.textContent, /模擬寄送/);
  await state.shell.listeners.click({ target: { closest: selector => selector === "[data-auth-view]" ? { dataset: { authView: "login" } } : null } });
  await state.shell.listeners.click({ target: { closest: selector => selector === "[data-auth-action]" ? { dataset: { authAction: "google" } } : null } });
  assert.equal(state.body.classList.contains("ez-authenticated"), true);
  assert.equal(state.email.textContent, "yi-an.lin@gmail.com");
});

test("registration and sign-in mock services provide the documented demo responses", async () => {
  const context = { window: {}, setTimeout: callback => { Promise.resolve().then(callback); return 1; } };
  vm.createContext(context);
  vm.runInContext(read("mock-services.js"), context, { filename: "mock-services.js" });
  const auth = context.window.EazyServices.authService;
  const registered = await auth.register("陳小安", "an@example.com", "study123");
  assert.equal(registered.name, "陳小安");
  assert.equal(registered.verified, false);
  assert.equal((await auth.signIn("student@example.com", "study123")).verified, true);
  assert.equal(await auth.resetPassword("student@example.com"), true);
  assert.equal((await auth.google()).email, "yi-an.lin@gmail.com");
});

test("mock AI answers only from selected excerpts and returns source locations", async () => {
  const context = { window: {}, setTimeout: callback => { Promise.resolve().then(callback); return 1; } };
  vm.createContext(context);
  vm.runInContext(read("mock-services.js"), context, { filename: "mock-services.js" });
  const ai = context.window.EazyServices.aiService;
  const noSource = await ai.respond({ prompt: "解釋工作記憶", task: "question", materials: [] });
  assert.equal(noSource.insufficient, true);
  const result = await ai.respond({
    prompt: "請解釋工作記憶模型",
    task: "question",
    language: "繁體中文",
    materials: [{ id: "m-memory", name: "記憶講義.pdf", chunks: [{ text: "工作記憶短暫保存並操作資訊。", location: "第 8 頁" }] }]
  });
  assert.equal(result.insufficient, false);
  assert.equal(result.citations[0].location, "第 8 頁");
});

test("mock quizzes follow the requested question count and type", async () => {
  const context = { window: {}, setTimeout: callback => { Promise.resolve().then(callback); return 1; } };
  vm.createContext(context);
  vm.runInContext(read("mock-services.js"), context, { filename: "mock-services.js" });
  const ai = context.window.EazyServices.aiService;
  const materials = [{ id: "m-memory", name: "記憶講義.pdf", chunks: [
    { text: "工作記憶短暫保存並操作資訊。", location: "第 8 頁" },
    { text: "語音迴路暫存語音與語言資訊。", location: "第 9 頁" }
  ] }];
  const multiple = await ai.respond({ prompt: "依教材出 5 題選擇題", task: "quiz", materials });
  assert.equal((multiple.text.match(/^\d+\./gm) || []).length, 5);
  assert.match(multiple.text, /選擇題/);
  assert.match(multiple.text, /答案：A/);
  assert.equal(multiple.citations[0].location, "第 8 頁");
  const trueFalse = await ai.respond({ prompt: "出 2 題是非題", task: "quiz", materials });
  assert.equal((trueFalse.text.match(/^\d+\./gm) || []).length, 2);
  assert.match(trueFalse.text, /是非題/);
  const fill = await ai.respond({ prompt: "出 3 題填空題", task: "quiz", materials });
  assert.equal((fill.text.match(/^\d+\./gm) || []).length, 3);
  assert.match(fill.text, /填空題/);
  const english = await ai.respond({ prompt: "Generate 2 multiple choice questions", task: "quiz", language: "English", materials });
  assert.equal((english.text.match(/^\d+\./gm) || []).length, 2);
  assert.match(english.text, /multiple-choice/);
});

test("Firebase adapter stays in mock mode until a Web App config is supplied", async () => {
  const mockAuth = { async signIn(email) { return { email }; } };
  const context = { window: { EAZY_FIREBASE_CONFIG: null, EazyServices: { authService: mockAuth } } };
  vm.createContext(context);
  vm.runInContext(read("firebase-config.js"), context, { filename: "firebase-config.js" });
  assert.equal(context.window.EazyServices.authService.mode, "mock");
  assert.deepEqual(await context.window.EazyServices.authService.signIn("a@example.com"), { email: "a@example.com" });
  assert.equal(await context.window.EazyFirebaseReady, null);
});

test("direct file previews skip Firebase module imports and keep the demo adapter", async () => {
  const context = {
    window: {
      location: { protocol: "file:" },
      EAZY_FIREBASE_CONFIG: { apiKey: "demo", authDomain: "demo.firebaseapp.com", projectId: "demo", appId: "demo" },
      EazyServices: {
        authService: { async signIn(email) { return { email }; } },
        aiService: { async respond() { return { text: "mock answer" }; } }
      }
    }
  };
  vm.createContext(context);
  vm.runInContext(read("firebase-config.js"), context, { filename: "firebase-config.js" });
  assert.equal(context.window.EAZY_FIREBASE_ENABLED, false);
  assert.equal(context.window.EazyServices.authService.mode, "mock");
  assert.equal(await context.window.EazyFirebaseReady, null);
  assert.equal((await context.window.EazyServices.aiService.respond({})).demo, true);
});

test("Cloud Function rejects missing, unverified, and mismatched identities", async () => {
  class HttpsError extends Error { constructor(code, message) { super(message); this.code = code; } }
  const usage = new Map();
  const fakeDb = {
    doc: path => ({ path }),
    async runTransaction(work) {
      return work({
        async get(ref) { return { data: () => usage.get(ref.path) }; },
        set(ref, data) { usage.set(ref.path, { ...(usage.get(ref.path) || {}), ...data }); }
      });
    }
  };
  const firestore = () => fakeDb;
  firestore.FieldValue = { serverTimestamp: () => "server-time" };
  const sandbox = {
    exports: {},
    require(name) {
      if (name === "firebase-functions/v2/https") return { onCall: (_options, handler) => handler, HttpsError };
      if (name === "firebase-functions/params") return { defineSecret: secretName => ({ name: secretName, value: () => "test" }) };
      if (name === "firebase-admin") return { apps: [], initializeApp() {}, firestore };
      throw new Error(`Unexpected dependency: ${name}`);
    }
  };
  vm.createContext(sandbox);
  vm.runInContext(read("functions/index.js"), sandbox, { filename: "functions/index.js" });
  const verifyIdentity = sandbox.exports.verifyIdentity;
  await assert.rejects(verifyIdentity({ auth: null, data: {} }), error => error.code === "unauthenticated");
  await assert.rejects(verifyIdentity({ auth: { uid: "user-a", token: { email_verified: false } }, data: {} }), error => error.code === "failed-precondition");
  await assert.rejects(verifyIdentity({ auth: { uid: "user-a", token: { email_verified: true } }, data: { uid: "user-b" } }), error => error.code === "permission-denied");
  const result = await verifyIdentity({ auth: { uid: "user-a", token: { email: "a@example.com", email_verified: true, firebase: { sign_in_provider: "google.com" } } }, data: { uid: "user-a" } });
  assert.equal(result.uid, "user-a");
  assert.equal(result.provider, "google.com");
  const ai = sandbox.exports._test;
  await assert.rejects(Promise.resolve().then(() => ai.validateInput({ prompt: "問題", sourceIds: [] })), error => error.code === "invalid-argument");
  const input = ai.validateInput({ prompt: "問題", task: "question", sourceIds: ["doc-a", "doc-a"], language: "繁體中文" });
  assert.deepEqual(Array.from(input.sourceIds), ["doc-a"]);
  assert.deepEqual(Array.from(ai.queryTokens("工作記憶模型")), ["工作", "作記", "記憶", "憶模", "模型"]);
  assert.deepEqual(Array.from(ai.groundingHistory([
    { role: "user", content: "q1" }, { role: "assistant", content: "old answer" },
    { role: "user", content: "q2" }, { role: "user", content: "q3" },
    { role: "user", content: "q4" }, { role: "user", content: "q5" }
  ]), message => message.content), ["q2", "q3", "q4", "q5"]);
  for (let request = 0; request < 5; request += 1) await ai.recordAIUsage("user-a", new Date(Date.UTC(2026, 11, 11, 9, 0)));
  await assert.rejects(ai.recordAIUsage("user-a", new Date(Date.UTC(2026, 11, 11, 9, 0))), error => error.code === "resource-exhausted");
  for (let minute = 1; minute <= 15; minute += 1) await ai.recordAIUsage("user-a", new Date(Date.UTC(2026, 11, 11, 9, minute)));
  await assert.rejects(ai.recordAIUsage("user-a", new Date(Date.UTC(2026, 11, 11, 9, 16))), error => error.code === "resource-exhausted");
});
