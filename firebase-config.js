/* Set this to the Firebase Web App config to enable Firebase instead of the demo adapter. */
(function () {
  window.EAZY_FIREBASE_CONFIG = window.EAZY_FIREBASE_CONFIG === undefined ? {
    apiKey: "AIzaSyCLHNdVRTrfRV4B2VB0J92Jmk_8devVHlc",
    authDomain: "plan2026-92db6.firebaseapp.com",
    projectId: "plan2026-92db6",
    storageBucket: "plan2026-92db6.firebasestorage.app",
    messagingSenderId: "813680905842",
    appId: "1:813680905842:web:0fa8790e51d6da9722fceb",
    measurementId: "G-8LVE2LZTSH",
    functionsRegion: "asia-east1"
  } : window.EAZY_FIREBASE_CONFIG;
  const config = window.EAZY_FIREBASE_CONFIG;
  const required = ["apiKey", "authDomain", "projectId", "appId"];
  const filePreview = window.location?.protocol === "file:";
  const hasConfig = !!config && !filePreview;
  const complete = hasConfig && required.every(key => typeof config[key] === "string" && config[key].trim());
  const region = config?.functionsRegion || "asia-east1";
  window.EAZY_FIREBASE_ENABLED = hasConfig;
  let pendingSnapshot = null;
  let snapshotTimer = null;
  function installSnapshotSync(client) {
    const storage = window.Storage && window.Storage.prototype;
    if (!storage || storage.__eazySnapshotSyncInstalled) return;
    const originalSetItem = storage.setItem;
    Object.defineProperty(storage, "__eazySnapshotSyncInstalled", { value: true });
    storage.setItem = function (key, value) {
      let nextValue = value;
      let snapshot = null;
      if (key === "eazyorganize.study.v1" && client.auth.currentUser) {
        try {
          snapshot = JSON.parse(String(value));
          const uid = client.auth.currentUser.uid;
          if (snapshot && typeof snapshot === "object" && (!snapshot.ownerUid || snapshot.ownerUid === uid)) {
            snapshot.ownerUid = uid;
            nextValue = JSON.stringify(snapshot);
          } else {
            snapshot = null;
          }
        } catch (_) { snapshot = null; }
      }
      const result = originalSetItem.call(this, key, nextValue);
      if (snapshot) {
        pendingSnapshot = snapshot;
        window.clearTimeout(snapshotTimer);
        snapshotTimer = window.setTimeout(async () => {
          const queued = pendingSnapshot;
          pendingSnapshot = null;
          if (!queued || client.auth.currentUser?.uid !== queued.ownerUid) return;
          try { await client.workspaceService.savePrototypeSnapshot(queued); }
          catch (error) { console.error("EazyOrganize Firestore sync failed", error); }
        }, 350);
      }
      return result;
    };
  }
  window.EazyFirebaseReady = complete
    ? import("./firebase-client.js").then(module => module.initializeFirebase(config, region)).then(client => {
      if (client) {
        window.EazyServices.workspaceService = client.workspaceService;
        installSnapshotSync(client);
      }
      return client;
    })
    : Promise.resolve(null);

  const mock = window.EazyServices?.authService;
  const mockAi = window.EazyServices?.aiService;
  if (!mock) return;
  async function selected() {
    if (!window.EAZY_FIREBASE_ENABLED) return null;
    if (!complete) throw new Error("Firebase 設定不完整，請填入 apiKey、authDomain、projectId 與 appId。");
    const client = await window.EazyFirebaseReady;
    if (!client) throw new Error("Firebase 服務尚未初始化。");
    return client.authService;
  }
  async function call(name, args) {
    const firebase = await selected();
    return firebase ? firebase[name](...args) : mock[name](...args);
  }
  window.EazyServices.authService = {
    get mode() { return window.EAZY_FIREBASE_ENABLED ? "firebase" : "mock"; },
    signIn: (...args) => call("signIn", args),
    register: (...args) => call("register", args),
    resetPassword: (...args) => call("resetPassword", args),
    google: (...args) => call("google", args),
    currentUser: (...args) => call("currentUser", args),
    completeEmailVerification: (...args) => call("completeEmailVerification", args),
    signOut: (...args) => call("signOut", args)
  };
  if (mockAi) {
    window.EazyServices.aiService = {
      get mode() { return window.EAZY_FIREBASE_ENABLED ? "firebase" : "mock"; },
      async respond(input) {
        if (!window.EAZY_FIREBASE_ENABLED) return { ...await mockAi.respond(input), demo: true };
        const client = await window.EazyFirebaseReady;
        try {
          return await client.aiService.respond(input);
        } catch (error) {
          if (!["functions/not-found", "functions/internal"].includes(error?.code)) throw error;
          const demo = await mockAi.respond(input);
          return { ...demo, demo: true };
        }
      }
    };
  }
})();
