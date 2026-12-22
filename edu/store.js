/*
 * 데이터 저장소
 *  - 운영 모드: Firebase Firestore (config.js 에 firebase 값이 있을 때)
 *  - 체험 모드: 이 브라우저의 IndexedDB (같은 브라우저의 교육생·관리자 화면끼리 실시간 연동)
 * 모든 데이터는 기수(cohort)별로 나뉘어 저장됩니다.  cohorts/{기수}/{컬렉션}/{id}
 * 파일은 Firestore 문서 여러 개로 나누어 저장하므로 무료(Spark) 요금제에서도 동작합니다.
 */
(function () {
  const CFG = window.EDU_CONFIG || {};
  const FB = CFG.firebase || {};
  const USE_FB = !!(FB.apiKey && FB.projectId);
  const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  const CHUNK = 700 * 1024; // 파일 조각 크기(문서 1MB 제한 이하)

  let cohort = "5";
  const local = {}; // col -> Set(cb)  (같은 탭 안 알림)

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = () => rej(new Error("스크립트를 불러오지 못했습니다: " + src));
      document.head.appendChild(s);
    });
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /* ---------------- 체험 모드 (IndexedDB) ---------------- */
  let idb = null, bc = null;
  const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  function write(store, op) {
    return new Promise((res, rej) => {
      const t = idb.transaction(store, "readwrite");
      op(t.objectStore(store));
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error("저장 실패"));
    });
  }
  const key = (col, id) => `${cohort}/${col}/${id}`;
  function changed(col) {
    if (bc) bc.postMessage({ c: cohort, col });
    (local[col] || new Set()).forEach((fn) => fn());
  }
  const demo = {
    async init() {
      idb = await new Promise((res, rej) => {
        const r = indexedDB.open("ftc-edu-demo", 1);
        r.onupgradeneeded = () => {
          r.result.createObjectStore("docs", { keyPath: "k" });
          r.result.createObjectStore("files", { keyPath: "k" });
        };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      if ("BroadcastChannel" in window) {
        bc = new BroadcastChannel("ftc-edu-demo");
        bc.onmessage = (e) => {
          if (e.data && String(e.data.c) === String(cohort)) (local[e.data.col] || new Set()).forEach((fn) => fn());
        };
      }
    },
    async list(col) {
      const pre = `${cohort}/${col}/`;
      const all = await reqP(idb.transaction("docs").objectStore("docs").getAll(IDBKeyRange.bound(pre, pre + "\uffff")));
      return all.map((x) => x.v);
    },
    async get(col, id) {
      const r = await reqP(idb.transaction("docs").objectStore("docs").get(key(col, id)));
      return r ? r.v : null;
    },
    async set(col, v) { await write("docs", (s) => s.put({ k: key(col, v.id), v })); changed(col); },
    async del(col, id) { await write("docs", (s) => s.delete(key(col, id))); changed(col); },
    async delMany(col, ids) { await write("docs", (s) => ids.forEach((id) => s.delete(key(col, id)))); changed(col); },
    subscribe(col, cb, opt = {}) {
      let alive = true;
      const pick = (l) => (opt.where ? l.filter((x) => x[opt.where[0]] === opt.where[1]) : l);
      const run = () => demo.list(col).then((l) => alive && cb(pick(l)));
      (local[col] = local[col] || new Set()).add(run);
      run();
      const timer = setInterval(run, 15000); // 혹시 놓친 변경 보정
      return () => { alive = false; local[col].delete(run); clearInterval(timer); };
    },
    async putFile(id, blob, meta) { await write("files", (s) => s.put({ k: `${cohort}/${id}`, blob, meta })); },
    async getFile(id) {
      const r = await reqP(idb.transaction("files").objectStore("files").get(`${cohort}/${id}`));
      return r ? r.blob : null;
    },
    async delFile(id) { await write("files", (s) => s.delete(`${cohort}/${id}`)); },
    subscribeDoc(col, id, cb) {
      let alive = true;
      const run = () => demo.get(col, id).then((v) => alive && cb(v));
      (local[col] = local[col] || new Set()).add(run);
      run();
      const timer = setInterval(run, 15000);
      return () => { alive = false; local[col].delete(run); clearInterval(timer); };
    },
    async batch(ops) {
      await write("docs", (s) => ops.forEach((o) => (o.del ? s.delete(key(o.col, o.id)) : s.put({ k: key(o.col, o.v.id), v: o.v }))));
      [...new Set(ops.map((o) => o.col))].forEach(changed);
    },
    uid() { let u = localStorage.getItem("ftc-edu-demo-uid"); if (!u) { u = "dev_" + uid(); localStorage.setItem("ftc-edu-demo-uid", u); } return u; },
    async wipeCohort() {
      const pre = `${cohort}/`;
      await write("docs", (s) => s.delete(IDBKeyRange.bound(pre, pre + "\uffff")));
      await write("files", (s) => s.delete(IDBKeyRange.bound(pre, pre + "\uffff")));
      ["settings", "students", "attendance", "requests", "notices", "reads", "assignments", "submissions", "posts", "comments", "signups", "checks", "surveys", "surveyLogs", "lessons", "keys", "pins", "pinset", "members", "contacts"].forEach(changed);
    },
  };

  /* ---------------- 운영 모드 (Firebase) ---------------- */
  let db = null, auth = null;
  const ref = (col) => db.collection("cohorts").doc(String(cohort)).collection(col);
  function b64(u8) {
    let s = "";
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function unb64(str) {
    const bin = atob(str); const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }
  const fire = {
    async init(role) {
      await loadScript(SDK + "firebase-app-compat.js");
      await loadScript(SDK + "firebase-auth-compat.js");
      await loadScript(SDK + "firebase-firestore-compat.js");
      firebase.initializeApp(FB);
      auth = firebase.auth();
      db = firebase.firestore();
      const user = await new Promise((res) => { const off = auth.onAuthStateChanged((u) => { off(); res(u); }); });
      if (role === "student" && !user) await auth.signInAnonymously();
      /* 같은 브라우저에서 관리자 화면을 로그아웃하는 등으로 로그인이 풀리면 교육생 화면은 다시 익명 로그인(실시간 연동이 끊기지 않게) */
      if (role === "student") auth.onAuthStateChanged((u) => { if (!u) auth.signInAnonymously().catch(() => {}); });
    },
    async list(col) { const s = await ref(col).get(); return s.docs.map((d) => d.data()); },
    async get(col, id) { const d = await ref(col).doc(id).get(); return d.exists ? d.data() : null; },
    async set(col, v) { await ref(col).doc(v.id).set(v); },
    async del(col, id) { await ref(col).doc(id).delete(); },
    async delMany(col, ids) {
      for (let i = 0; i < ids.length; i += 400) {
        const b = db.batch(); ids.slice(i, i + 400).forEach((id) => b.delete(ref(col).doc(id))); await b.commit();
      }
    },
    subscribe(col, cb, opt = {}) {
      /* 실시간 연동이 오류로 끊기면 잠시 뒤 다시 연결한다. opt.where = [필드, 값]: 본인 자료만 받기(보안 규칙과 맞춤) */
      let off = null, alive = true, tries = 0;
      const q = () => (opt.where ? ref(col).where(opt.where[0], "==", opt.where[1]) : ref(col));
      const go = () => {
        if (!alive) return;
        off = q().onSnapshot((s) => { tries = 0; cb(s.docs.map((d) => d.data())); }, (e) => {
          console.error(col, e);
          if (tries === 0 && window.U) U.toast("자료를 불러오지 못했습니다. " + U.errMsg(e, "다시 연결하는 중입니다."), "err");
          tries++;
          setTimeout(go, Math.min(30000, 3000 * tries));
        });
      };
      go();
      return () => { alive = false; if (off) off(); };
    },
    subscribeDoc(col, id, cb) {
      let off = null, alive = true, tries = 0;
      const go = () => {
        if (!alive) return;
        off = ref(col).doc(id).onSnapshot((d) => { tries = 0; cb(d.exists ? d.data() : null); }, () => { tries++; setTimeout(go, Math.min(30000, 3000 * tries)); });
      };
      go();
      return () => { alive = false; if (off) off(); };
    },
    async batch(ops) {
      const b = db.batch();
      ops.forEach((o) => (o.del ? b.delete(ref(o.col).doc(o.id)) : b.set(ref(o.col).doc(o.v.id), o.v)));
      await b.commit();
    },
    uid() { return auth && auth.currentUser ? auth.currentUser.uid : ""; },
    async putFile(id, blob, meta) {
      const u8 = new Uint8Array(await blob.arrayBuffer());
      const n = Math.max(1, Math.ceil(u8.length / CHUNK));
      const fdoc = ref("files").doc(id);
      for (let i = 0; i < n; i++) await fdoc.collection("chunks").doc(String(i)).set({ i, d: b64(u8.subarray(i * CHUNK, (i + 1) * CHUNK)) });
      await fdoc.set({ id, chunks: n, size: u8.length, type: blob.type || "", ...meta });
    },
    async getFile(id) {
      const fdoc = ref("files").doc(id);
      const m = await fdoc.get(); if (!m.exists) return null;
      const meta = m.data();
      const s = await fdoc.collection("chunks").get();
      const parts = s.docs.map((d) => d.data()).sort((a, b) => a.i - b.i).map((p) => unb64(p.d));
      return new Blob(parts, { type: meta.type || "application/octet-stream" });
    },
    async delFile(id) {
      const fdoc = ref("files").doc(id);
      const s = await fdoc.collection("chunks").get();
      await Promise.all(s.docs.map((d) => d.ref.delete()));
      await fdoc.delete();
    },
  };

  const B = USE_FB ? fire : demo;
  const ADMIN_KEY = () => "ftc-edu-admin";

  window.Store = {
    mode: USE_FB ? "firebase" : "demo",
    get cohort() { return cohort; },
    async init(c, opt = {}) { cohort = String(c); await B.init(opt.role || "student"); },
    list: (col) => B.list(col),
    get: (col, id) => B.get(col, id),
    async set(col, v) { if (!v.id) v.id = uid(); await B.set(col, v); return v; },
    async update(col, id, patch) { const cur = (await B.get(col, id)) || { id }; const v = { ...cur, ...patch, id }; await B.set(col, v); return v; },
    del: (col, id) => B.del(col, id),
    delMany: (col, ids) => (ids.length ? B.delMany(col, ids) : Promise.resolve()),
    subscribe: (col, cb, opt) => B.subscribe(col, cb, opt),
    subscribeDoc: (col, id, cb) => B.subscribeDoc(col, id, cb),
    batch: (ops) => B.batch(ops.map((o) => (o.del || o.v.id ? o : { ...o, v: { ...o.v, id: uid() } }))),
    uid: () => B.uid(),
    async putFile(blob, meta = {}) { const id = uid(); await B.putFile(id, blob, meta); return id; },
    getFile: (id) => B.getFile(id),
    delFile: (id) => B.delFile(id).catch((e) => console.warn("파일 삭제 실패", e)),
    wipeCohort: () => (USE_FB ? Promise.reject(new Error("운영 모드에서는 Firebase 콘솔에서 삭제하세요")) : demo.wipeCohort()),

    /* 관리자 로그인 */
    // keep=true: 브라우저를 닫아도 로그인 유지, false: 브라우저(앱)를 닫으면 로그아웃
    async adminLogin(email, password, keep = true) {
      if (USE_FB) {
        const P = firebase.auth.Auth.Persistence;
        await auth.setPersistence(keep ? P.LOCAL : P.SESSION);
        await auth.signInWithEmailAndPassword(email, password);
        return true;
      }
      if (password === (CFG.demoAdminPassword || "admin")) { (keep ? localStorage : sessionStorage).setItem(ADMIN_KEY(), "1"); return true; }
      throw new Error("비밀번호가 맞지 않습니다.");
    },
    /* 관리자 비밀번호 재설정: Firebase가 그 이메일로 재설정 링크를 보냄(등록 안 된 주소면 보내지 않음) */
    async adminResetPassword(email) {
      if (!USE_FB) throw new Error("체험 모드 비밀번호는 config.js 의 demoAdminPassword 값입니다(처음 값: admin). 바꾸려면 그 값을 고치세요.");
      auth.languageCode = "ko";
      await auth.sendPasswordResetEmail(email);
      return true;
    },
    isAdmin() {
      if (USE_FB) return !!(auth && auth.currentUser && !auth.currentUser.isAnonymous);
      return sessionStorage.getItem(ADMIN_KEY()) === "1" || localStorage.getItem(ADMIN_KEY()) === "1";
    },
    adminEmail() { return USE_FB && auth && auth.currentUser ? auth.currentUser.email : ""; },
    async adminLogout() { if (USE_FB) await auth.signOut(); sessionStorage.removeItem(ADMIN_KEY()); localStorage.removeItem(ADMIN_KEY()); },
  };
})();
