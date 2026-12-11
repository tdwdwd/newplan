const SDK = "https://www.gstatic.com/firebasejs/11.10.0/";

export async function initializeFirebase(config, region) {
  const [appSdk, authSdk, functionsSdk, firestoreSdk] = await Promise.all([
    import(`${SDK}firebase-app.js`),
    import(`${SDK}firebase-auth.js`),
    import(`${SDK}firebase-functions.js`),
    import(`${SDK}firebase-firestore.js`)
  ]);
  const app = appSdk.initializeApp(config);
  const auth = authSdk.getAuth(app);
  const functions = functionsSdk.getFunctions(app, region);
  const db = firestoreSdk.getFirestore(app);
  const verifyIdentity = functionsSdk.httpsCallable(functions, "verifyIdentity");
  const generateStudyContent = functionsSdk.httpsCallable(functions, "generateStudyContent");
  const allowedCollections = new Set(["terms", "courses", "chapters", "materials", "notes", "aiArtifacts", "reviews", "notifications", "aiSessions"]);

  const asUser = user => user ? ({
    uid: user.uid,
    name: user.displayName || user.email?.split("@")[0] || "學習者",
    email: user.email || "",
    photoURL: user.photoURL || "",
    verified: user.emailVerified,
    provider: user.providerData?.[0]?.providerId || "password",
    requiresEmailVerification: !user.emailVerified && (user.providerData || []).some(row => row.providerId === "password")
  }) : null;

  async function ensureVerifiedAndAuthorized(user) {
    if (!user) throw new Error("目前沒有已登入的 Firebase 帳號。");
    await user.reload();
    const freshUser = auth.currentUser;
    if (!freshUser?.emailVerified) throw new Error("請先完成電子郵件驗證，再登入學習工作區。");
    try {
      await verifyIdentity({ uid: freshUser.uid });
    } catch (error) {
      // An undeployed callable can surface its HTTP 404 as functions/internal.
      // Firestore rules independently enforce verified email and UID ownership.
      // Keep sign-in usable on Spark projects where Functions cannot be deployed.
      if (["functions/not-found", "functions/internal"].includes(error?.code)) return asUser(freshUser);
      const message = error?.message || "後端身份驗證失敗。";
      throw new Error(message);
    }
    return asUser(freshUser);
  }

  function userPath(uid, ...segments) {
    if (!uid || segments.some(segment => typeof segment !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(segment))) {
      throw new Error("無效的 Firebase 資料路徑。");
    }
    return ["users", uid, ...segments];
  }
  function currentUid() {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error("登入狀態已失效，請重新登入。");
    return uid;
  }
  function userCollection(name) {
    if (!allowedCollections.has(name)) throw new Error("不支援的工作區資料類型。");
    return firestoreSdk.collection(db, ...userPath(currentUid(), name));
  }
  function userRecord(collectionName, id) {
    if (!allowedCollections.has(collectionName)) throw new Error("不支援的工作區資料類型。");
    return firestoreSdk.doc(db, ...userPath(currentUid(), collectionName, id));
  }
  const workspaceService = {
    async ensureProfile(user) {
      const uid = currentUid();
      if (!user || user.uid !== uid) throw new Error("Firebase 使用者身份不符。");
      const reference = firestoreSdk.doc(db, ...userPath(uid));
      const existing = await firestoreSdk.getDoc(reference);
      const profile = {
        displayName: user.name || user.email?.split("@")[0] || "學習者",
        email: user.email || "",
        locale: "zh-Hant",
        updatedAt: firestoreSdk.serverTimestamp()
      };
      if (existing.exists()) {
        await firestoreSdk.setDoc(reference, profile, { merge: true });
      } else {
        await firestoreSdk.setDoc(reference, { ...profile, createdAt: firestoreSdk.serverTimestamp() });
      }
      return { uid, ...profile };
    },
    async list(collectionName) {
      const snapshot = await firestoreSdk.getDocs(userCollection(collectionName));
      return snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    },
    async get(collectionName, id) {
      const reference = userRecord(collectionName, id);
      const snapshot = await firestoreSdk.getDoc(reference);
      return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
    },
    async save(collectionName, id, data) {
      const reference = userRecord(collectionName, id);
      const existing = await firestoreSdk.getDoc(reference);
      const payload = {
        ...data,
        createdAt: existing.exists() ? existing.data().createdAt : firestoreSdk.serverTimestamp(),
        updatedAt: firestoreSdk.serverTimestamp()
      };
      await firestoreSdk.setDoc(reference, payload);
      return { id, ...data };
    },
    async remove(collectionName, id) {
      await firestoreSdk.deleteDoc(userRecord(collectionName, id));
    },
    listChunks(materialId) {
      return firestoreSdk.getDocs(firestoreSdk.collection(db, ...userPath(currentUid(), "materials", materialId, "chunks")))
        .then(snapshot => snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
    },
    listSessionMessages(sessionId) {
      return firestoreSdk.getDocs(firestoreSdk.collection(db, ...userPath(currentUid(), "aiSessions", sessionId, "messages")))
        .then(snapshot => snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
    },
    async saveChunk(materialId, id, data) {
      const reference = firestoreSdk.doc(db, ...userPath(currentUid(), "materials", materialId, "chunks", id));
      const existing = await firestoreSdk.getDoc(reference);
      await firestoreSdk.setDoc(reference, {
        ...data,
        createdAt: existing.exists() ? existing.data().createdAt : firestoreSdk.serverTimestamp()
      });
    },
    async loadPrototypeSnapshot() {
      const reference = firestoreSdk.doc(db, ...userPath(currentUid(), "appData", "eazyorganizeStudy"));
      const snapshot = await firestoreSdk.getDoc(reference);
      if (!snapshot.exists()) return null;
      const data = snapshot.data();
      return data.snapshot && typeof data.snapshot === "object" ? data.snapshot : null;
    },
    async savePrototypeSnapshot(snapshot) {
      const reference = firestoreSdk.doc(db, ...userPath(currentUid(), "appData", "eazyorganizeStudy"));
      await firestoreSdk.setDoc(reference, {
        snapshot,
        savedAt: Number(snapshot.savedAt) || Date.now(),
        updatedAt: firestoreSdk.serverTimestamp()
      });
    },
    listenPrototypeSnapshot(onChange) {
      const reference = firestoreSdk.doc(db, ...userPath(currentUid(), "appData", "eazyorganizeStudy"));
      return firestoreSdk.onSnapshot(reference, snapshot => {
        if (!snapshot.exists()) return onChange(null);
        const data = snapshot.data();
        onChange(data.snapshot && typeof data.snapshot === "object" ? data.snapshot : null);
      });
    }
  };

  const authService = {
    async signIn(email, password) {
      const credential = await authSdk.signInWithEmailAndPassword(auth, email, password);
      try { return await ensureVerifiedAndAuthorized(credential.user); }
      catch (error) { await authSdk.signOut(auth); throw error; }
    },
    async register(name, email, password) {
      const credential = await authSdk.createUserWithEmailAndPassword(auth, email, password);
      await authSdk.updateProfile(credential.user, { displayName: name.trim() });
      await authSdk.sendEmailVerification(credential.user);
      return { ...asUser(credential.user), requiresEmailVerification: true };
    },
    async completeEmailVerification() {
      const user = auth.currentUser;
      if (!user) throw new Error("請先回到驗證信完成驗證，再登入。");
      await user.reload();
      const freshUser = auth.currentUser;
      if (!freshUser?.emailVerified) throw new Error("尚未收到驗證完成狀態；請先點擊信中的驗證連結，再按此按鈕。");
      return ensureVerifiedAndAuthorized(freshUser);
    },
    async resetPassword(email) { return authSdk.sendPasswordResetEmail(auth, email); },
    async google() {
      const provider = new authSdk.GoogleAuthProvider();
      const credential = await authSdk.signInWithPopup(auth, provider);
      try { return await ensureVerifiedAndAuthorized(credential.user); }
      catch (error) { await authSdk.signOut(auth); throw error; }
    },
    async currentUser() {
      const user = await new Promise(resolve => {
        const unsubscribe = authSdk.onAuthStateChanged(auth, value => { unsubscribe(); resolve(value); }, () => { unsubscribe(); resolve(null); });
      });
      if (!user || !user.emailVerified) return null;
      return ensureVerifiedAndAuthorized(user);
    },
    async signOut() { return authSdk.signOut(auth); }
  };

  const aiService = {
    async respond({ prompt, task = "question", sourceIds, language = "繁體中文", sessionId } = {}) {
      const result = await generateStudyContent({ prompt, task, sourceIds, language, sessionId });
      return result.data;
    }
  };

  return { app, auth, db, functions, authService, workspaceService, aiService };
}
