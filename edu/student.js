/* 교육생 화면 */
(async function () {
  const C = U.cohort();
  const SKEY = "ftc-edu-student-" + C;
  const COLS = ["settings", "students", "attendance", "requests", "notices", "reads", "assignments", "submissions", "posts", "comments", "checks", "surveys", "surveyLogs", "lessons"];
  const S = {};
  COLS.forEach((c) => (S[c] = []));
  const app = document.getElementById("app");
  const esc = U.esc;
  const IC = (n, c) => (window.ICON ? window.ICON(n, c) : "");
  let rq = { type: "이석", date: "", dateTo: "", lessons: [], from: "", to: "", reason: "" };
  let attAll = false, rqFileObj = null;
  let resp = {}, redoOpen = {}, me = null, tab = "home", noticeOpen = null, pending = false, knownNotices = null, rafId = 0, evOpen = null, ev = null;

  const setting = () => S.settings.find((x) => x.id === "main") || {};
  const courseTitle = () => setting().title || `${U.cfg.appTitle} ${C}기`;
  const QKEY = "ftc-edu-qr-" + C;
  // 종이 QR을 휴대폰 기본 카메라로 찍어 들어온 경우(?qr=...) 로그인 뒤 처리
  (() => { const q = new URLSearchParams(location.search).get("qr"); if (q) { sessionStorage.setItem(QKEY, q); history.replaceState(null, "", location.pathname + "?c=" + encodeURIComponent(C) + location.hash); } })();
  const days = () => U.eduDays(setting());
  const isEduDay = (d) => { const ds = days(); return ds.length ? ds.includes(d) : true; };
  const myDays = () => days().filter((d) => U.inRange(me, d)); // 내 교육 대상 기간 안의 교육일

  try {
    await Store.init(C, { role: "student" });
  } catch (e) {
    app.innerHTML = `<div class="login-box"><div class="card"><h3>연결 오류</h3><p>${esc(U.errMsg(e, "서버에 연결하지 못했습니다."))}</p><button class="btn mt" onclick="location.reload()">다시 시도</button></div></div>`;
    return;
  }

  /* 로그인 전에는 기수 자료를 읽을 수 없으므로(보안 규칙) 제목은 읽히면 쓰고, 아니면 기본 제목 */
  try { S.settings = await Store.list("settings"); } catch (e) { S.settings = []; }
  document.title = courseTitle();
  const UPKEY = "ftc-edu-signup-" + C;
  let signupOff = null;
  const REM = "ftc-edu-remember-" + C; // 로그인 정보 저장(이름·소속과, 저장 여부)
  let rem = {};
  try { rem = JSON.parse(localStorage.getItem(REM) || "{}"); } catch (e) { rem = {}; }
  try { me = JSON.parse(localStorage.getItem(SKEY) || sessionStorage.getItem(SKEY) || "null"); } catch (e) { me = null; }

  /* 이 기기가 그 교육생으로 등록되어 있는지(members/{기기uid}) */
  async function isBound(sid) {
    try { const m = await Store.get("members", Store.uid()); return !!(m && m.studentId === sid); } catch (e) { return false; }
  }
  async function loadMe(sid) {
    S.settings = await Store.list("settings");
    S.students = await Store.list("students");
    return S.students.find((s) => s.id === sid) || null;
  }

  /* ---------- 로그인 · 가입 신청 ---------- */
  function enter(st, keep = rem.keep !== false) {
    if (signupOff) { signupOff(); signupOff = null; }
    me = { id: st.id, name: st.name, dept: st.dept };
    localStorage.removeItem(SKEY); sessionStorage.removeItem(SKEY);
    (keep ? localStorage : sessionStorage).setItem(SKEY, JSON.stringify(me));
    rem = keep ? { keep: true, name: st.name, dept: st.dept } : { keep: false };
    localStorage.setItem(REM, JSON.stringify(rem));
    localStorage.removeItem(UPKEY);
    document.title = courseTitle();
    start();
  }
  function shell(inner) {
    app.innerHTML = `${modeBanner()}<div class="login-box">
        ${U.orgBrand("org-brand")}<div class="logo-line"><div class="k">${esc(courseTitle())}</div><div class="muted small">교육생 앱</div></div>${inner}
        <p class="small muted" style="text-align:center">${esc(C)}기 · <a href="${U.adminUrl(C)}">관리자</a></p>${U.manualFoot("student")}</div>`;
  }
  const pinField = (id, label, hint) => `<label for="${id}">${label} <span class="req">*</span></label>
        <input id="${id}" class="field pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" minlength="4" autocomplete="off" required placeholder="숫자 4~6자리">${hint ? `<p class="small muted">${hint}</p>` : ""}`;

  /* 번호 재설정: 교육생이 이름·소속과로 요청 → 관리자가 교육생 명단에서 승인(기존 번호 초기화) → 요청한 기기에서 바로 새 번호를 정함.
     요청 문서는 signups 모음에 kind:"reset"으로 저장(기존 보안 규칙: 대기 상태 생성·본인 기기 조회만 허용) */
  const RSKEY = "ftc-edu-pinreset-" + C;
  function renderReset(msg, ctx = {}) {
    shell(`<div class="seg mb" role="tablist" style="justify-content:center">
        <button type="button" id="tabLogin">로그인</button>
        <button type="button" id="tabSignup">가입 신청</button>
      </div>
      <form class="card" id="rsForm" novalidate>
        <h3>확인 번호 재설정</h3>
        <p class="small">확인 번호는 암호화되어 있어 담당자도 알 수 없습니다. 재설정을 요청하면 <b>교육 담당자가 확인·승인</b>한 뒤, 이 기기에서 바로 새 번호를 정할 수 있습니다.</p>
        <label for="rsName">이름 <span class="req">*</span></label>
        <input id="rsName" class="field" required autocomplete="name" placeholder="홍길동" value="${esc(ctx.name || rem.name || "")}">
        <label for="rsDept">소속과 <span class="req">*</span></label>
        <input id="rsDept" class="field" required placeholder="예: 기업거래정책과" value="${esc(ctx.dept || rem.dept || "")}">
        <p class="small err-msg" id="rsMsg" role="alert">${msg ? esc(msg) : ""}</p>
        <button class="btn big mt" type="submit">재설정 요청하기</button>
        <p class="small muted mt">다른 사람이 내 번호를 바꾸지 못하도록 담당자가 승인해야 진행됩니다. 급하면 담당자에게 요청했다고 알려 주세요.</p>
        <button type="button" class="btn ghost sm mt" id="lnkBack">${IC("chevron-left")} 로그인으로</button>
      </form>`);
    const $ = (id) => document.getElementById(id);
    $("tabLogin").onclick = $("lnkBack").onclick = () => renderLogin("", "login");
    $("tabSignup").onclick = () => renderLogin("", "signup");
    const fail = (m) => { $("rsMsg").textContent = m; const b = $("rsForm").querySelector("button[type=submit]"); b.disabled = false; b.textContent = "재설정 요청하기"; };
    $("rsForm").onsubmit = async (e) => {
      e.preventDefault();
      const name = $("rsName").value.trim(), dept = $("rsDept").value.trim();
      if (!name || !dept) return fail("이름과 소속과를 모두 입력해 주세요.");
      const b = e.target.querySelector("button[type=submit]"); b.disabled = true; b.textContent = "요청 중…";
      try {
        const k = await U.keyId(C, name, dept);
        if (!(await Store.get("keys", k).catch(() => null))) return fail("승인된 교육생 명단에 없습니다. 이름·소속과를 명단과 같게 적었는지 확인해 주세요.");
        const rq = await Store.set("signups", { kind: "reset", name, dept, status: "대기", createdAt: Date.now(), uid: Store.uid(), keyId: k });
        localStorage.setItem(RSKEY, rq.id);
        renderResetWait(rq);
      } catch (er) { fail("요청하지 못했습니다. " + U.errMsg(er, "")); }
    };
  }
  function renderResetWait(rq) {
    let done = false, timer = null;
    const stop = () => { if (signupOff) { signupOff(); signupOff = null; } };
    const show = (x) => {
      if (done) return;
      if (!x) { localStorage.removeItem(RSKEY); stop(); return renderReset("요청 기록이 없어졌습니다. 다시 요청해 주세요."); }
      if (x.status === "승인") {
        done = true; stop(); localStorage.removeItem(RSKEY);
        return renderLogin("담당자가 확인 번호를 초기화했습니다. 새 번호를 정해 주세요.", "setpin", { name: x.name, dept: x.dept, keep: true });
      }
      if (x.status === "반려") {
        done = true; stop(); localStorage.removeItem(RSKEY);
        shell(`<div class="card"><div class="row between"><h3>번호 재설정 요청 결과</h3>${U.badge("반려")}</div>
          <p>${esc(x.name)} · ${esc(x.dept)}</p>${x.adminMemo ? `<div class="reject-box"><b>사유</b><br>${esc(x.adminMemo)}</div>` : ""}
          <p class="small muted">궁금한 점은 교육 담당자에게 문의해 주세요.</p>
          <button class="btn mt" id="rsBack">로그인으로</button></div>`);
        document.getElementById("rsBack").onclick = () => renderLogin("", "login");
        return;
      }
      shell(`<div class="card"><div class="row between"><h3>번호 재설정 요청 완료</h3>${U.badge("대기")}</div>
        <dl class="kv"><dt>이름</dt><dd>${esc(x.name)}</dd><dt>소속과</dt><dd>${esc(x.dept)}</dd><dt>요청 시각</dt><dd>${U.fmtDT(x.createdAt)}</dd></dl>
        <p class="small muted">담당자가 승인하면 이 화면에서 바로 <b>새 번호 정하기</b>로 넘어갑니다. 앱을 닫았다면 다시 열어 로그인 화면의 <b>재설정 요청 상태 확인</b>을 누르세요.</p>
        <button class="btn big mt" id="rsCheck">승인 여부 확인하기</button>
        <button class="btn line sm mt" id="rsCancel">요청 취소하고 로그인으로</button></div>`);
      document.getElementById("rsCheck").onclick = () => recheck(true);
      document.getElementById("rsCancel").onclick = () => { done = true; stop(); localStorage.removeItem(RSKEY); renderLogin("", "login"); };
    };
    const recheck = async (manual) => {
      try { const x = await Store.get("signups", rq.id); show(x); if (manual && x && x.status === "대기") U.toast("아직 승인 대기 중입니다."); }
      catch (er) { if (manual) U.toast("확인하지 못했습니다. " + U.errMsg(er, ""), "err"); }
    };
    const onVis = () => { if (!document.hidden) recheck(false); };
    stop();
    show(rq);
    if (done) return;
    const sub = Store.subscribeDoc("signups", rq.id, (x) => { if (x) show(x); });
    timer = setInterval(() => recheck(false), 15000);
    document.addEventListener("visibilitychange", onVis); window.addEventListener("online", onVis);
    signupOff = () => { sub(); clearInterval(timer); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("online", onVis); };
  }
  /* mode: login | signup | setpin(처음 로그인·초기화 뒤: 번호 정하기) */
  function renderLogin(msg, mode = "login", ctx = {}) {
    const signup = mode === "signup", setpin = mode === "setpin";
    const btnTxt = signup ? "가입 신청" : setpin ? "번호 정하고 들어가기" : "들어가기";
    shell(`
      ${setpin ? "" : `<div class="seg mb" role="tablist" style="justify-content:center">
        <button type="button" class="${signup ? "" : "on"}" id="tabLogin">로그인</button>
        <button type="button" class="${signup ? "on" : ""}" id="tabSignup">가입 신청</button>
      </div>`}
      <form class="card" id="loginForm" autocomplete="on" novalidate>
        <h3>${signup ? "교육생 가입 · 신규자교육 신청" : setpin ? "확인 번호 정하기" : "교육생 로그인"}</h3>
        <p class="small muted">${esc(C)}기 · ${setpin ? `${esc(ctx.name)} · ${esc(ctx.dept)}님, 확인 번호가 아직 없습니다(처음 로그인 또는 초기화). 앞으로 들어올 때 쓸 확인 번호를 정해 주세요.` : "필수 항목(*)을 입력하세요."}</p>
        ${setpin ? "" : `<label for="lgName">이름 <span class="req">*</span></label>
        <input id="lgName" name="name" class="field" required autocomplete="name" placeholder="홍길동" value="${esc(ctx.name || rem.name || "")}">
        <label for="lgDept">소속과 <span class="req">*</span></label>
        <input id="lgDept" name="dept" class="field" required placeholder="예: 기업거래정책과" value="${esc(ctx.dept || rem.dept || "")}">
        <p class="small muted">명단과 똑같이 적어 주세요. 띄어쓰기는 구분하지 않습니다.</p>`}
        ${signup ? `<label for="lgGrade">직급 <span class="req">*</span></label>
        <select id="lgGrade" class="field" required><option value="">선택하세요</option>${U.GRADES.map((g) => `<option>${g}</option>`).join("")}</select>` : ""}
        ${signup || setpin ? pinField("lgPin", "확인 번호 정하기", "다른 사람이 내 이름으로 들어오지 못하게 하는 번호입니다. 생일·전화번호처럼 남이 알기 쉬운 번호는 피해 주세요.") + pinField("lgPin2", "확인 번호 한 번 더") : pinField("lgPin", "확인 번호", "가입할 때 정한 숫자입니다. 잊었으면 아래 [번호 재설정]을 누르세요.")}
        ${signup ? "" : `<label class="check mt"><input type="checkbox" id="lgKeep" ${rem.keep !== false ? "checked" : ""}><span>로그인 유지<span class="muted">내 휴대폰에서만 켜 두세요. 공용 PC·남의 기기에서는 끄면 창을 닫을 때 로그아웃됩니다.</span></span></label>`}
        <p class="small err-msg" id="lgMsg" role="alert">${msg ? esc(msg) : ""}</p>
        <button class="btn big mt" type="submit">${btnTxt}</button>
        ${signup ? `<p class="small muted mt">가입을 신청하면 교육 담당자가 확인·승인한 뒤 이용할 수 있습니다.</p>` : ""}
        ${mode === "login" ? `<button type="button" class="btn line mt" id="btnReset" style="width:100%">번호 재설정</button>` : ""}
        ${mode === "login" && localStorage.getItem(RSKEY) ? `<p class="small mt"><a href="#" id="lnkRsWait">번호 재설정 요청 상태 확인 ›</a></p>` : ""}
        ${mode === "login" && localStorage.getItem(UPKEY) ? `<p class="small mt"><a href="#" id="lnkPending">이미 신청하셨나요? 승인 상태 확인 ›</a></p>` : ""}
        ${setpin ? `<button type="button" class="btn ghost sm mt" id="lnkBack">${IC("chevron-left")} 처음 화면으로</button>` : ""}
      </form>`);
    const $ = (id) => document.getElementById(id);
    const fail = (m) => { $("lgMsg").textContent = m; const sb = $("loginForm").querySelector("button[type=submit]"); sb.disabled = false; sb.textContent = btnTxt; };
    if ($("tabLogin")) { $("tabLogin").onclick = () => renderLogin("", "login"); $("tabSignup").onclick = () => renderLogin("", "signup"); }
    if ($("lnkBack")) $("lnkBack").onclick = () => renderLogin("", "login");
    if ($("btnReset")) $("btnReset").onclick = () => renderReset("", { name: $("lgName").value.trim(), dept: $("lgDept").value.trim() });
    if ($("lnkRsWait")) $("lnkRsWait").onclick = async (e) => { e.preventDefault(); const rq = await Store.get("signups", localStorage.getItem(RSKEY)).catch(() => null); rq ? renderResetWait(rq) : (localStorage.removeItem(RSKEY), renderReset("요청 기록을 찾지 못했습니다. 다시 요청해 주세요.")); };
    if ($("lnkPending")) $("lnkPending").onclick = async (e) => { e.preventDefault(); const sg = await Store.get("signups", localStorage.getItem(UPKEY)).catch(() => null); sg ? renderPending(sg) : (localStorage.removeItem(UPKEY), renderLogin("가입 신청 기록을 찾지 못했습니다. 다시 신청해 주세요.", "signup")); };
    $("loginForm").onsubmit = async (e) => {
      e.preventDefault();
      const name = setpin ? ctx.name : $("lgName").value.trim(), dept = setpin ? ctx.dept : $("lgDept").value.trim();
      const pin = $("lgPin").value.trim(), pin2 = $("lgPin2") ? $("lgPin2").value.trim() : pin;
      if (!name || !dept) return fail("이름과 소속과를 모두 입력해 주세요.");
      if (signup && !$("lgGrade").value) return fail("직급을 선택해 주세요.");
      if (!U.validPin(pin)) return fail("확인 번호는 숫자 4~6자리로 입력해 주세요.");
      if (pin !== pin2) return fail("두 번 입력한 확인 번호가 다릅니다.");
      const keep = $("lgKeep") ? $("lgKeep").checked : ctx.keep !== false;
      const sb = e.target.querySelector("button[type=submit]"); sb.disabled = true; sb.textContent = "확인 중…";
      try {
        const k = await U.keyId(C, name, dept);
        const key = await Store.get("keys", k).catch(() => null);
        if (signup) {
          if (key) return fail("이미 승인된 교육생입니다. [로그인]에서 들어가세요.");
          const salt = U.newSalt();
          const sg = await Store.set("signups", { name, dept, grade: $("lgGrade").value, status: "대기", createdAt: Date.now(), uid: Store.uid(), salt, pinH: await U.pinHash(salt, pin), keyId: k });
          localStorage.setItem(UPKEY, sg.id);
          rem = { keep: true, name, dept }; localStorage.setItem(REM, JSON.stringify(rem));
          return renderPending(sg);
        }
        if (!key) {
          const up = localStorage.getItem(UPKEY);
          if (up) { const sg = await Store.get("signups", up).catch(() => null); if (sg && U.norm(sg.name) === U.norm(name)) return renderPending(sg); }
          return fail("승인된 교육생 명단에 없습니다. 이름·소속과를 명단과 같게 적었는지 확인하고, 처음이면 [가입 신청]을 해 주세요.");
        }
        const sid = key.studentId, h = await U.pinHash(key.salt, pin);
        const hasPin = !!(await Store.get("pinset", sid).catch(() => null));
        if (!hasPin && !setpin) return renderLogin("", "setpin", { name, dept, keep });
        const uid = Store.uid();
        const wrongPin = "확인 번호가 맞지 않습니다. 잊었으면 아래 [번호 재설정]을 누르세요.";
        if (Store.mode === "demo" && hasPin) { const p = await Store.get("pins", sid); if (!p || p.h !== h) return fail(wrongPin); }
        const memberDoc = { id: uid, studentId: sid, h, at: Date.now() };
        try {
          if (hasPin) await Store.set("members", memberDoc);
          else await Store.batch([{ col: "pins", v: { id: sid, h, at: Date.now() } }, { col: "pinset", v: { id: sid, at: Date.now() } }, { col: "members", v: memberDoc }]);
        } catch (er) {
          if (/permission/i.test(String(er.code || er.message))) return fail(hasPin ? wrongPin : "다른 기기에서 이미 확인 번호를 정했습니다. [로그인]에서 그 번호로 들어가세요.");
          throw er;
        }
        const st = await loadMe(sid);
        if (!st) return fail("명단에서 내 정보를 찾지 못했습니다. 교육 담당자에게 문의해 주세요.");
        enter(st, keep);
      } catch (er) { fail("확인하지 못했습니다. " + U.errMsg(er, "")); }
    };
  }

  function renderPending(sg) {
    let done = false;
    const show = (x) => {
      if (done) return;
      if (!x) { localStorage.removeItem(UPKEY); return renderLogin("가입 신청 기록이 없어졌습니다. 다시 신청해 주세요.", "signup"); }
      if (x.status === "승인" && x.studentId) {
        done = true; stopWatch();
        shell(`<div class="card checkin"><div>${U.badge("승인")}</div><div class="big-st">승인 완료</div><p class="muted">교육생 홈으로 이동합니다…</p></div>`);
        (async () => {
          if (await isBound(x.studentId)) { const st = await loadMe(x.studentId).catch(() => null); if (st) return enter(st, true); }
          renderLogin("승인되었습니다. 가입할 때 정한 확인 번호로 들어가세요.", "login", { name: x.name, dept: x.dept });
        })();
        return;
      }
      if (x.status === "반려") {
        shell(`<div class="card"><div class="row between"><h3>가입 신청 결과</h3>${U.badge("반려")}</div>
          <p>${esc(x.name)} · ${esc(x.dept)} · ${esc(x.grade)}</p>${x.adminMemo ? `<div class="reject-box"><b>반려 사유</b><br>${esc(x.adminMemo)}</div>` : ""}
          <button class="btn mt" id="reApply">다시 신청하기</button></div>`);
        document.getElementById("reApply").onclick = () => { localStorage.removeItem(UPKEY); stopWatch(); renderLogin("", "signup", { name: x.name, dept: x.dept }); };
        return;
      }
      shell(`<div class="card"><div class="row between"><h3>가입 신청 완료</h3>${U.badge("대기")}</div>
        <dl class="kv"><dt>이름</dt><dd>${esc(x.name)}</dd><dt>소속과</dt><dd>${esc(x.dept)}</dd><dt>직급</dt><dd>${esc(x.grade)}</dd><dt>신청 시각</dt><dd>${U.fmtDT(x.createdAt)}</dd></dl>
        <p class="small muted">담당자가 승인하면 이 화면에서 자동으로 교육생 홈으로 이동합니다.</p>
        <button class="btn big mt" id="checkSignup">승인 상태 확인하기</button>
        <p class="small muted" id="checkMsg">${lastCheck ? "마지막 확인 " + U.hm(new Date(lastCheck)) : ""}</p>
        <button class="btn line sm mt" id="cancelSignup">다른 이름으로 신청하기</button></div>`);
      document.getElementById("cancelSignup").onclick = () => { localStorage.removeItem(UPKEY); stopWatch(); renderLogin("", "signup"); };
      document.getElementById("checkSignup").onclick = () => recheck(true);
    };
    /* 실시간 연동이 끊겨도 승인이 반영되게: 15초마다, 앱으로 돌아올 때, 버튼을 누를 때 다시 조회 */
    let lastCheck = 0, timer = null;
    const recheck = async (manual) => {
      const b = document.getElementById("checkSignup");
      if (manual && b) { b.disabled = true; b.textContent = "확인 중…"; }
      try { const x = await Store.get("signups", sg.id); lastCheck = Date.now(); show(x); if (manual && x && x.status === "대기") U.toast("아직 승인 대기 중입니다."); }
      catch (er) { if (manual) U.toast("승인 상태를 확인하지 못했습니다. " + U.errMsg(er, ""), "err"); const b2 = document.getElementById("checkSignup"); if (b2) { b2.disabled = false; b2.textContent = "승인 상태 확인하기"; } }
    };
    const onVis = () => { if (!document.hidden) recheck(false); };
    const stopWatch = () => { if (signupOff) { signupOff(); signupOff = null; } };
    show(sg);
    if (done) return;
    if (signupOff) signupOff();
    const sub = Store.subscribeDoc("signups", sg.id, (x) => { if (x) show(x); });
    signupOff = () => { sub(); clearInterval(timer); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("online", onVis); };
    timer = setInterval(() => recheck(false), 15000);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onVis);
  }

  function modeBanner() {
    return Store.mode === "demo" ? `<div class="mode-banner">체험 모드입니다. 자료가 이 브라우저에만 저장됩니다.</div>` : "";
  }

  /* ---------- 시작·실시간 연동 ---------- */
  const loaded = new Set();
  /* 보안 규칙에 맞춰 본인 기록은 본인 것만, 분임 게시판은 내 분임 것만 받는다 */
  const OWN = ["attendance", "checks", "requests", "reads", "submissions", "surveyLogs"], GRP = ["posts", "comments"];
  let grpOff = [], curGroup = null;
  function maybeQr() { if (COLS.every((c) => loaded.has(c)) && sessionStorage.getItem(QKEY)) { const q = sessionStorage.getItem(QKEY); sessionStorage.removeItem(QKEY); setTimeout(() => handleCode(q), 300); } }
  function subscribeGroup(g) {
    grpOff.forEach((f) => f()); grpOff = []; curGroup = g || 0;
    GRP.forEach((col) => {
      if (!g) { S[col] = []; loaded.add(col); return; }
      grpOff.push(Store.subscribe(col, (list) => { S[col] = list; loaded.add(col); maybeQr(); schedule(); }, { where: ["group", g] }));
    });
  }
  function start() {
    const me0 = S.students.find((s) => s.id === me.id);
    if (me0) me = { ...me, ...me0 };
    subscribeGroup(me.group);
    COLS.filter((c) => !GRP.includes(c)).forEach((col) =>
      Store.subscribe(col, (list) => {
        S[col] = list;
        loaded.add(col);
        maybeQr();
        if (col === "notices" || col === "reads") { if (loaded.has("reads") && loaded.has("notices")) detectNewNotices(); updateBadge(); }
        if (col === "students") {
          const cur = list.find((s) => s.id === me.id);
          if (!cur && list.length) return logout();
          if (cur) { me = { ...me, ...cur }; if ((cur.group || 0) !== curGroup) subscribeGroup(cur.group); }
        }
        schedule();
      }, OWN.includes(col) ? { where: ["studentId", me.id] } : undefined)
    );
    app.addEventListener("focusout", () => pending && setTimeout(schedule, 150));
    document.addEventListener("visibilitychange", () => { if (!document.hidden) schedule(); });
    app.addEventListener("change", () => pending && setTimeout(schedule, 150));
    window.addEventListener("hashchange", () => { tab = (location.hash || "#home").slice(1); noticeOpen = null; schedule(true); });
    tab = (location.hash || "#home").slice(1) || "home";
    render();
  }
  function schedule(force) {
    clearTimeout(rafId);
    rafId = setTimeout(() => render(force), 40);
  }
  function busy() {
    const a = document.activeElement;
    return (a && app.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.type !== "button") || U.hasPendingFile(app);
  }

  /* 새 공지 알림: 앱이 열려 있거나(뒤로 내려가 있어도) 다시 열 때, 마지막으로 본 공지 이후 새로 올라온 것을 알린다.
     휴대폰 알림창 표시는 서비스 워커의 showNotification을 쓴다(안드로이드 크롬은 new Notification을 막음). */
  const NKEY = `ftc-edu-seen-notices-${C}`;
  function detectNewNotices() {
    const ids = S.notices.map((n) => n.id);
    if (knownNotices === null) {
      let seen = null;
      try { seen = JSON.parse(localStorage.getItem(NKEY) || "null"); } catch (e) {}
      knownNotices = new Set(seen || ids); // 처음 쓰는 휴대폰이면 기존 공지는 알리지 않음
    }
    const fresh = S.notices.filter((n) => !knownNotices.has(n.id) && !isRead(n.id)).sort((a, b) => a.createdAt - b.createdAt);
    if (fresh.length) {
      U.toast(fresh.length > 1 ? `새 공지 ${fresh.length}건: ${fresh[fresh.length - 1].title}` : "새 공지: " + fresh[0].title);
      fresh.forEach((n) => sysNotify(n));
      if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(200);
    }
    knownNotices = new Set(ids);
    try { localStorage.setItem(NKEY, JSON.stringify(ids)); } catch (e) {}
  }
  function sysNotify(n) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const opt = { body: n.title, tag: "notice-" + n.id, icon: "icons/student-192.png", badge: "icons/notify-badge-96.png", data: { url: `${U.studentUrl(C)}#notice` } };
    const fallback = () => { try { new Notification((n.important ? "[중요] " : "") + "새 공지사항", opt); } catch (e) {} };
    if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then((r) => r ? r.showNotification((n.important ? "[중요] " : "") + "새 공지사항", opt) : fallback()).catch(fallback);
    else fallback();
  }
  function updateBadge() { // 홈 화면에 설치한 앱 아이콘에 안 읽은 공지 수 표시(지원하는 휴대폰만)
    if (!navigator.setAppBadge || !me) return;
    const k = unreadCount();
    (k ? navigator.setAppBadge(k) : navigator.clearAppBadge()).catch(() => {});
  }

  async function logout() {
    try { await Store.del("members", Store.uid()); } catch (e) {} // 이 기기 연결 해제: 다음엔 확인 번호 필요
    localStorage.removeItem(SKEY);
    sessionStorage.removeItem(SKEY);
    location.hash = "";
    location.reload();
  }

  /* ---------- 데이터 도우미 ---------- */
  const myAtt = (d) => S.attendance.find((a) => a.id === `${d}_${me.id}`);
  const myReqs = () => S.requests.filter((r) => r.studentId === me.id).sort((a, b) => b.createdAt - a.createdAt);
  const approvedReq = (d, type) => S.requests.find((r) => r.studentId === me.id && U.reqOn(r, d) && r.type === type && r.status === "승인");
  const isRead = (nid) => S.reads.some((r) => r.id === `${nid}_${me.id}`);
  const unreadCount = () => S.notices.filter((n) => !isRead(n.id)).length;
  const mySub = (aid) => S.submissions.find((s) => s.id === `${aid}_${me.id}`);
  const todoAssign = () => S.assignments.filter((a) => !mySub(a.id));
  const sortedNotices = () => S.notices.slice().sort((a, b) => (b.important ? 1 : 0) - (a.important ? 1 : 0) || b.createdAt - a.createdAt);
  const myChecks = (d) => S.checks.filter((c) => c.date === d && c.studentId === me.id);
  const myLeaves = (d) => S.requests.filter((r) => r.studentId === me.id && r.date === d && r.type === "이석" && r.status === "승인");
  /* 과목별 출석: 그날 수업마다 상태와 참여 시간 */
  const myDay = (d) => U.dayAtt(d, { st: setting(), lessons: S.lessons, checks: myChecks(d), leaves: myLeaves(d), absent: !!approvedReq(d, "결석") });
  const myLog = (sid) => S.surveyLogs.find((l) => l.id === `${sid}_${me.id}`);
  const surveyDone = (sv) => { const l = myLog(sv.id); return !!(l && l.doneAt) || (resp[sv.id] && U.responded(resp[sv.id].data, me.name, me.dept)); };
  const todaySurvey = () => S.surveys.filter((s) => s.date === U.today()).sort((a, b) => b.createdAt - a.createdAt)[0];
  function slotCards(d, big) {
    const x = myDay(d);
    if (!x.rows.length) return `<p class="muted small">이 날 시간표에 수업이 없습니다.</p>`;
    const dr = (setting().dayRooms || {})[d], now = U.hm();
    /* 상태 옆 짧은 설명: 결석은 '미인정', 공결·이석은 승인된 신청 */
    const why = { 결석: "미인정", 공결: "결석 신청 승인", 이석: "이석 신청 승인" };
    return `<div class="lsn-list${big ? " big" : ""}">${x.rows.map((r) => { const lateNow = r.st === "지금" && now > r.win[1];
      return `<div class="lsn ${r.st === "지금" ? "now" : r.st === "출석" ? "ok" : r.st === "결석" ? "miss" : ""}">
        <div class="lt"><span class="t">${r.from}</span><span class="p">${esc(U.periodLabel(r.l))}</span></div>
        <div class="grow"><b>${esc(r.l.title)}</b>${big && (r.l.room || dr || r.l.instructor) ? `<div class="meta">${[r.l.room || dr, r.l.instructor].filter(Boolean).map(esc).join(" · ")}</div>` : ""}
          <div class="win">${r.st === "지금" ? (lateNow ? `지금 찍으면 지각 · ${r.win[2]}까지` : `지금 찍으면 출석 · ${r.win[1]}까지`) : r.c || r.st === "결석" || r.st === "공결" || r.st === "이석" ? `${r.from}~${r.to}` : `출석 ~${r.win[1]} · 지각 ~${r.win[2]}`}</div>
          ${r.st === "결석" ? `<a class="fix" href="#req">사유가 있었다면 신청 ${IC("chevron-right")}</a>` : ""}</div>
        <div class="right">${r.st === "지금" ? (lateNow ? U.badge("지각", "지각 시간") : U.badge("지금", "출석 가능")) : U.badge(r.st)}${r.c ? `<span class="small">${esc(r.c.time)}</span>` : why[r.st] ? `<span class="why">${why[r.st]}</span>` : ""}</div></div>`; }).join("")}</div>
      <p class="card-sum">참여 <b>${U.durTxt(x.part)}</b> / 총 수업 ${U.durTxt(x.total)}${x.excused ? ` · 이석·공결 ${U.durTxt(x.excused)}` : ""}</p>`;
  }
  /* ---------- 그리기 ---------- */
  function render(force) {
    if (!me) return;
    if (!force && busy()) { pending = true; return; }
    pending = false;
    const un = unreadCount(), todo = todoAssign().length;
    document.title = (un ? `(${un}) ` : "") + courseTitle();
    /* 하단 탭 5개: 많이 쓰는 순서(출석 → 이석·결석 → 설문). 시간표·공지·과제·분임은 [더보기] 안에 (숫자는 더보기에 합쳐 표시) */
    const tabs = [
      ["home", "house", "홈", 0],
      ["att", "circle-check", "출석", 0],
      ["req", "clock", "이석·결석", myReqs().filter((r) => r.status === "대기").length],
      ["survey", "clipboard-list", "설문", evTodo().length + (todaySurvey() && !surveyDone(todaySurvey()) ? 1 : 0)],
      ["more", "menu", "더보기", un + todo],
    ];
    const onTab = ["tt", "notice", "task", "group"].includes(tab) ? "more" : tab;
    const body = { home: viewHome, att: viewAtt, req: viewReq, tt: viewTT, survey: viewSurvey, notice: viewNotice, task: viewTask, group: viewGroup, more: viewMore }[tab] || viewHome;
    U.keepInputs(app, () => {
      app.innerHTML = `
        ${U.orgBrand("brandbar")}<div class="topbar">${canBack() ? `<button class="back-btn" id="btnTopBack" aria-label="뒤로 가기" title="뒤로">${IC("chevron-left")}</button>` : ""}${U.orgBrand("tb-brand")}<div class="title grow">${esc(courseTitle())}<div class="who">${esc(me.name)} · ${esc(me.dept)}${me.group ? ` · ${me.group}분임` : ""}</div></div>
          <button class="btn sm" id="btnOut">나가기</button></div>
        ${modeBanner()}
        <main class="s-main">${["tt", "notice", "task", "group"].includes(tab) ? `<a href="#more" class="back-link">${IC("chevron-left")} 더보기</a>` : ""}${body()}${tab === "more" ? U.manualFoot("student") : ""}</main>
        <nav class="tabbar">${tabs.map(([k, ic, nm, cnt]) => `<button data-tab="${k}" class="${onTab === k ? "on" : ""}" aria-label="${nm}${cnt ? ` (${cnt}건)` : ""}">${IC(ic)}${nm}${cnt ? `<span class="cnt">${cnt}</span>` : ""}</button>`).join("")}</nav>`;
    });
    bind();
  }

  function viewHome() {
    const t = U.today(), st = setting(), ds = days(), my = myDays();
    const last = my[my.length - 1] || ds[ds.length - 1], first = my[0] || ds[0];
    const ended = !!last && t > last, before = !!first && t < first;
    const next = ds.find((d) => d > t && U.inRange(me, d));
    const evNow = isEduDay(t) && U.inRange(me, t);
    let check;
    if (!evNow) {
      check = ended ? `<div class="big-st muted">교육이 종료되었습니다</div><div class="muted small">마지막 교육일 ${U.fmtDay(last)}</div>`
        : !isEduDay(t) ? `<div class="big-st muted">오늘은 교육일이 아닙니다</div>${next ? `<div class="muted">다음 교육일: <b>${U.fmtDay(next)}</b></div>` : ""}`
        : `<div class="big-st muted">오늘은 내 교육 대상 기간이 아닙니다</div><div class="muted small">대상 기간: ${esc(U.periodTxt(me))}</div>${next ? `<div class="muted small">다음 교육일: ${U.fmtDay(next)}</div>` : ""}`;
    } else if (approvedReq(t, "결석")) {
      check = `<div class="big-st">${U.badge("공결")}</div><div class="muted">결석 신청이 승인되었습니다</div>`;
    } else {
      check = slotCards(t, true);
    }
    const lv = approvedReq(t, "이석");
    const sv = todaySurvey();
    if (sv) loadResp(sv);
    const un = sortedNotices().filter((n) => !isRead(n.id));
    const todo = todoAssign();
    const evT = evTodo();
    const svTodo = evT.length + (sv && !surveyDone(sv) ? 1 : 0);
    const canNotify = "Notification" in window && Notification.permission === "default";
    /* 다음 수업: 오늘 남은 수업 → 없으면 다음 교육일 첫 수업 */
    const now = U.hm();
    const upcoming = (d, after) => U.lessonsOn(S.lessons, d).map((l) => ({ l, tm: U.lessonTime(l, st).split("~") })).filter((x) => !after || x.tm[1] > after);
    let nx = evNow ? upcoming(t, now)[0] : null, nxDay = t;
    if (!nx && next) { nx = upcoming(next)[0]; nxDay = next; }
    const room = nx && (nx.l.room || (st.dayRooms || {})[nxDay]);
    const pend = myReqs().filter((r) => r.status === "대기").length;
    const lastReq = myReqs().slice().sort((a, b) => b.createdAt - a.createdAt)[0];
    /* 오늘 할 일: 끝난 것도 '완료'로 함께 보여 줘서 남은 것과 구분 (상태: 완료·미응답·마감) */
    const items = [];
    const evToday = U.evLessons(S.lessons, t).length && U.inRange(me, t);
    if (evToday) { const lastEnd = (upcoming(t).map((x) => x.tm[1]).filter(Boolean).sort().pop()) || ""; items.push(["#survey", "clipboard-list", "오늘 수업 만족도 설문", myEval(t) ? "작성했습니다" : lastEnd ? `오늘 수업이 끝나는 ${lastEnd} 이후 작성` : "오늘 작성", myEval(t) ? "완료" : "미응답"]); }
    const evPast = evT.filter((d) => d !== t);
    if (evPast.length) items.push(["#survey", "clipboard-list", "지난 수업 만족도 설문", evPast.length > 1 ? `${evPast.length}일 미작성 · 가장 최근 ${U.fmtMD(evPast[evPast.length - 1])}` : `${U.fmtMD(evPast[0])} 미작성`, "미응답"]);
    if (sv) items.push(["#survey", "clipboard-list", esc(sv.title), surveyDone(sv) ? "작성했습니다" : "오늘 설문", surveyDone(sv) ? "완료" : "미응답"]);
    if (S.notices.length) items.push(["#notice", "megaphone", "공지 확인", un.length ? `확인하지 않은 공지 ${un.length}건` : "모두 확인했습니다", un.length ? "미응답" : "완료"]);
    S.assignments.slice().sort((a, b) => (a.due || "9").localeCompare(b.due || "9")).forEach((a) => { const s = mySub(a.id), over = a.due && new Date(a.due) < new Date();
      items.push(["#task", "file-text", esc(a.title), s ? "제출했습니다" : a.due ? `마감 ${esc(U.fmtMD(a.due.slice(0, 10)))} ${esc(a.due.slice(11, 16))}${over ? " · 마감 지남" : ""}` : "마감 없음", s ? "완료" : over ? "마감" : "미응답"]); });
    const left = items.filter((x) => x[4] !== "완료").length;
    const todoCard = items.length ? `<div class="card"><div class="card-title"><h3>오늘 할 일</h3>${left ? U.badge("미응답", `${left}개 남음`) : U.badge("완료", "모두 완료")}</div>
      ${items.map(([href, ic, label, sub, st]) => `<a class="todo-row" href="${href}"><span class="row" style="flex-wrap:nowrap;min-width:0">${IC(ic)}<span style="min-width:0"><b style="font-weight:600">${label}</b><br><span class="small muted">${sub}</span></span></span><span class="row" style="flex-wrap:nowrap">${U.badge(st)}${IC("chevron-right")}</span></a>`).join("")}</div>` : "";
    const todos = [["#notice", "megaphone", "확인하지 않은 공지", un.length, "건"], ["#task", "file-text", "제출하지 않은 과제", todo.length, "건"]].filter((x) => x[3]);
    return `
      ${qrHero(t, evNow, ended, next)}
      <div class="card checkin home-tt">
        <div class="row between"><h3>오늘 시간표</h3><span class="muted small">${U.fmtDay(t)}</span></div>
        ${check}
        ${lv ? `<p class="small mt">이석 승인: ${esc(lv.from)}~${esc(lv.to)}</p>` : ""}
        ${!evNow && nx ? `<div class="next-l mt"><div class="tm">${nxDay === t ? "" : U.fmtMD(nxDay) + " "}${esc(nx.tm[0])}</div><div><b>${esc(nx.l.title)}</b><div class="small muted">다음 수업${[room, nx.l.instructor].filter(Boolean).length ? " · " : ""}${[room, nx.l.instructor].filter(Boolean).map(esc).join(" · ")}</div></div></div>` : ""}
        ${ended ? "" : `<div class="link-row"><a href="#tt">${IC("calendar-days")} 주간 시간표</a><a href="#att">${IC("circle-check")} 출석 내역</a></div>`}
      </div>
      ${ended ? "" : `<a class="quick-btn wide" href="#req">${IC("clock")}<span><b>이석·결석 신청</b><span class="small muted">${pend ? `처리 대기 ${pend}건` : lastReq ? `최근 신청: ${esc(lastReq.type)} ${esc(lastReq.status)}` : "수업 일부(이석) · 하루 이상(결석)"}</span></span>${pend ? `<span class="cnt">${pend}</span>` : ""}${IC("chevron-right")}</a>
        <a class="quick-btn wide${svTodo ? "" : " done"}" href="#survey">${IC(svTodo ? "clipboard-list" : "clipboard-check")}<span><b>설문 작성</b><span class="small muted">${svTodo ? `작성할 설문 ${svTodo}건` : "완료 · 모두 작성했습니다"}</span></span>${svTodo ? `<span class="cnt">${svTodo}</span>` : ""}${IC("chevron-right")}</a>`}
      ${st.welcome && !ended ? `<div class="card notice-body small">${U.nl2br(st.welcome)}</div>` : ""}
      ${ended ? "" : todoCard}
      ${ended ? `<div class="card"><h3>내 교육 실적</h3><a class="todo-row" href="#att"><span>출석 기록</span>${IC("chevron-right")}</a><a class="todo-row" href="#survey"><span>설문 참여</span>${IC("chevron-right")}</a><a class="todo-row" href="#task"><span>과제 제출</span>${IC("chevron-right")}</a></div>` : ""}
      <div class="install-slot home-install"></div>
      ${canNotify ? `<div class="card row between"><span class="row">${IC("bell")} 새 공지 알림 받기</span><button class="btn line sm" id="btnNotify">알림 켜기</button></div>` : ""}`;
  }
  /* 홈 맨 위 출석 QR: 가장 많이 쓰는 기능이라 항상 크게, 지금 찍으면 어느 수업에 기록되는지 함께 */
  function qrHero(t, evNow, ended, next) {
    const st = setting();
    let line;
    if (ended) line = "교육이 종료되었습니다";
    else if (!evNow) line = next ? `오늘은 교육일이 아닙니다 · 다음 교육일 ${U.fmtDay(next)}` : "오늘은 교육일이 아닙니다";
    else if (approvedReq(t, "결석")) line = "오늘은 결석(공결)이 승인되었습니다";
    else {
      const rows = myDay(t).rows, now = U.hm(), cur = U.lessonFor(st, S.lessons, t);
      const r = cur && rows.find((x) => x.l.id === cur.l.id);
      if (r && r.c) line = `<b>${r.st === "지각" ? "지각 처리" : "출석 완료"} ${esc(r.c.time)}</b> · ${esc(cur.l.title)}`;
      else if (cur) line = `지금 찍으면 <b>${esc(cur.l.title)}</b> ${cur.late ? "<b>지각</b>" : "출석"} (${cur.win[0]}~${cur.late ? cur.win[2] : cur.win[1]})`;
      else { const nx = rows.find((x) => x.win[0] > now && !x.c); line = nx ? `다음 출석: <b>${esc(nx.l.title)}</b> ${nx.win[0]}부터` : "오늘 출석 시간이 모두 끝났습니다"; }
    }
    return `<button class="qr-hero ${evNow && !ended ? "" : "off"}" id="btnScan" aria-label="출석 QR 찍기">
        <span class="qh-ic">${IC("scan-line")}</span><span class="qh-tx"><b>출석 QR 찍기</b><span class="qh-sub">${line}</span></span></button>`;
  }
  /* 더보기: 시간표 · 공지 · 과제·분임 · 설명서 */
  function viewMore() {
    const un = unreadCount(), todo = todoAssign().length;
    const item = (href, ic, label, sub, n) => `<a class="more-item" href="${href}">${IC(ic)}<span class="grow"><b>${label}</b><br><span class="small muted">${sub}</span></span>${n ? `<span class="badge bad">${n}</span>` : ""}${IC("chevron-right")}</a>`;
    return `<div class="card"><h3>더보기</h3>
      ${item("#tt", "calendar-days", "수업시간표", "날짜별·주간 시간표와 강의장", 0)}
      ${item("#notice", "megaphone", "공지사항", un ? `미확인 ${un}건` : "모두 확인했습니다", un)}
      ${item("#task", "file-text", "과제", todo ? `미제출 ${todo}건` : "남은 과제가 없습니다", todo)}
      ${item("#group", "message-square", "분임 게시판", me.group ? `${me.group}분임` : "분임이 배정되면 여기서 확인할 수 있습니다", 0)}
      </div>
      <div class="card small muted">${esc(me.name)} · ${esc(me.dept)} · ${esc(C)}기<br>공용 기기라면 다 쓴 뒤 위쪽 [나가기]를 눌러 주세요.</div>`;
  }

  /* ---------- 수업시간표 ---------- */
  let ttWeek = null, ttMode = "day";
  function lessonRows(d, mark) {
    const st = setting(), ls = U.lessonsOn(S.lessons, d), now = U.hm(), room = (st.dayRooms || {})[d];
    if (!ls.length) return `<p class="muted small">등록된 수업이 없습니다.</p>`;
    return `${room ? `<div class="small mb">강의장: <b>${esc(room)}</b></div>` : ""}${ls.map((l) => {
      const [a, b] = U.lessonTime(l, st).split("~");
      const cls = mark ? (now >= a && now < b ? " now" : now >= b ? " past" : "") : "";
      return `<div class="lesson ${U.KIND_CLS[l.kind] || "k-th"}${cls}"><div class="lt"><b>${U.periodLabel(l)}</b><br>${a}~${b}</div>
        <div><b>${esc(l.title)}</b>${cls === " now" ? ` <span class="badge info">진행 중</span>` : ""}${l.instructor ? `<div class="small">${esc(l.instructor)}</div>` : ""}${l.room ? `<div class="small">${esc(l.room)}</div>` : ""}</div></div>`;
    }).join("")}`;
  }
  function todayLessons(t) {
    if (!isEduDay(t) || !S.lessons.some((l) => l.date === t)) return "";
    return `<div class="card"><div class="row between"><h3>오늘 수업</h3><a href="#tt" class="small">주간 시간표</a></div>${lessonRows(t, true)}</div>`;
  }
  function viewTT() {
    const st = setting(), ds = days(), t = U.today(), W = U.weeks(ds);
    if (!W.length || !S.lessons.length) return `<div class="card"><h3>수업시간표</h3><p class="muted small">아직 시간표가 올라오지 않았습니다.</p></div>`;
    if (!ttWeek || ttWeek > W.length) ttWeek = (U.weekOf(ds, t) || W[0]).no;
    const w = W[ttWeek - 1];
    return `<div class="card">
        <div class="row between mb"><h3>수업시간표</h3><span class="row"><button class="btn ${ttMode === "day" ? "" : "line"} sm" data-ttm="day">날짜별</button><button class="btn ${ttMode === "week" ? "" : "line"} sm" data-ttm="week">주간 표</button></span></div>
        <div class="row mb">${W.map((x) => `<button class="btn ${x.no === ttWeek ? "" : "ghost"} sm" data-ttw="${x.no}">${x.no}주차</button>`).join("")}</div>
        ${U.ttLegend()}
      </div>
      ${ttMode === "week" ? `<div class="card">${U.ttTable(S.lessons, w, st, { today: t })}<p class="small muted mt">표가 넓으면 옆으로 밀어 보세요.</p><button class="btn line mt" data-ttreq="${w.days.includes(t) ? t : w.days[0]}">이 주 시간표에서 이석·결석 신청</button></div>`
        : w.days.map((d) => `<div class="card ${d === t ? "hl" : ""}"><div class="row between"><h3>${U.fmtDay(d)}${d === t ? " · 오늘" : ""}</h3>${U.inRange(me, d) ? `<button class="btn line sm" data-ttreq="${d}" aria-label="${U.fmtDay(d)} 이석·결석 신청">이석·결석 신청</button>` : ""}</div>${lessonRows(d, d === t)}</div>`).join("")}`;
  }

  function viewAtt() {
    const ds = myDays();
    const t = U.today();
    const cnt = {}; let tot = 0, part = 0, exc = 0;
    ds.filter((d) => d <= t).forEach((d) => { const x = myDay(d); x.rows.forEach((r) => (cnt[r.st] = (cnt[r.st] || 0) + 1)); tot += x.pastTotal; part += x.part; exc += x.excused; });
    const leaves = myReqs().filter((r) => r.type === "이석" && r.status === "승인");
    const evNow = isEduDay(t) && U.inRange(me, t);
    const shown = attAll ? ds : ds.filter((d) => d <= t).slice(-5).concat(ds.filter((d) => d > t).slice(0, 1));
    return `
      <div class="card">
        <div class="row between"><h3>오늘 출석</h3><span class="small muted">${U.fmtDay(t)}</span></div>
        ${evNow ? (approvedReq(t, "결석") ? `<p>${U.badge("공결")} 결석 신청이 승인되었습니다.</p>` : slotCards(t)) : `<p class="muted small">오늘은 ${isEduDay(t) ? "내 교육 대상 기간이 아닙니다" : "교육일이 아닙니다"}.</p>`}
        <div class="row mt"><button class="btn accent grow" id="btnScan">출석 QR 찍기</button><a class="btn line grow" href="#req">이석·결석 신청</a></div>
      </div>
      <div class="card">
        <h3>내 출석 현황</h3>${U.periodTxt(me) ? `<p class="small muted">내 교육 대상 기간: ${esc(U.periodTxt(me))}</p>` : ""}
        <div class="stats"><div class="stat"><b>${U.durTxt(part)}</b><span>참여 시간</span></div><div class="stat"><b>${U.durTxt(tot)}</b><span>총 수업 시간(지난 수업)</span></div><div class="stat"><b>${tot ? Math.round((part / tot) * 100) : 0}%</b><span>참여율</span></div></div>
        <div class="stats mt">${U.LST.map(([k]) => `<div class="stat"><b>${cnt[k] || 0}</b><span>${k} (수업)</span></div>`).join("")}</div>
        ${exc ? `<p class="small muted">이석·공결로 인정된 시간 ${U.durTxt(exc)}</p>` : ""}
      </div>
      <div class="card">
        <div class="row between"><h3>${attAll ? "전체 출석 내역" : "최근 출석 내역"}</h3>${ds.length > shown.length || attAll ? `<button class="btn ghost sm" id="attAllBtn">${attAll ? "최근만 보기" : `전체 ${ds.length}일 기록 보기 ›`}</button>` : ""}</div>
        ${ds.length ? shown.map((d) => { const x = myDay(d), a = myAtt(d);
            return `<div class="att-day${d === t ? " today" : ""}${d > t ? " future" : ""}"><div class="row between"><b>${U.fmtDay(d)}${d === t ? " · 오늘" : ""}</b><span class="small">${d > t ? '<span class="muted">예정</span>' : `참여 <b>${U.durTxt(x.part)}</b> / ${U.durTxt(x.total)}`}</span></div>
              <div class="lsn-chips">${x.rows.map((r) => `<span class="lchip ${r.st}" title="${esc(r.l.title)} ${r.from}~${r.to}">${esc(U.periodLabel(r.l))} ${r.st === "예정" ? "" : r.st}${r.c ? " " + esc(r.c.time) : ""}</span>`).join("") || '<span class="small muted">수업 없음</span>'}</div>
              ${a && a.memo ? `<div class="small muted">${esc(a.memo)}</div>` : ""}</div>`; }).join("")
          + `<p class="small muted mt">수업마다 시작 10분 전~10분 후에 QR을 찍으면 출석, 30분 후까지는 지각(찍은 뒤부터 참여 시간), 그 뒤는 결석입니다. 2교시 이상 이어지는 수업은 시작할 때 한 번만 찍습니다. 하루 참여 시간은 최대 6시간까지 셉니다.</p>` : `<p class="muted small mt">교육 일정이 아직 등록되지 않았습니다.</p>`}
      </div>
`;
  }

  /* 이석·결석: 출석 다음으로 많이 쓰는 기능이라 하단 탭으로 분리 (신청 양식 + 내 신청 내역) */
  function viewReq() {
    const reqs = myReqs().slice().sort((a, b) => b.createdAt - a.createdAt);
    return `
      ${reqFormHtml()}
      <div class="card">
        <h3>내 신청 내역</h3>
        ${reqs.length ? reqs.map((r) => { const n = r.type === "결석" ? (r.dates || [r.date]).length : 1;
          return `<div class="rq-card">
          <div class="row between"><span><span class="badge type">${esc(r.type)}</span> ${U.badge(r.status)}</span><span class="small muted">${U.fmtShort(r.createdAt)} 신청</span></div>
          <div class="mt"><b>${esc(U.reqWhen(r))}</b> <span class="small muted">· 해당 교육일 ${n}일</span></div>
          <div class="small">사유: ${esc(r.reason)}${r.fileId ? ` · <a href="#" data-rqfile="${r.id}">${esc(r.fileName || "첨부")}</a>` : ""}</div>
          ${r.status === "대기" ? `<div class="row mt"><span class="small muted grow">담당자 확인 중입니다.</span><button class="btn line sm" data-cancel="${r.id}">신청 취소</button></div>`
            : r.status === "승인" ? `<p class="small mt" style="color:var(--ok)">${IC("check")} 출석부에 승인 결과가 반영되었습니다.${r.adminMemo ? ` (담당자: ${esc(r.adminMemo)})` : ""}</p>`
            : r.status === "반려" ? `<div class="reject-box small"><b>반려 사유</b><br>${esc(r.adminMemo || "사유가 적혀 있지 않습니다. 담당자에게 문의하세요.")}</div>` : ""}
          </div>`; }).join("") : `<p class="muted small">신청 내역이 없습니다.</p>`}
      </div>`;
  }

  /* 이석·결석 신청 양식 (입력 중인 내용은 rq에 보관해 화면이 새로 그려져도 유지) */
  function reqFormHtml() {
    const t = U.today();
    if (!rq.date) rq.date = t;
    const ab = rq.type === "결석";
    const ls = U.lessonsOn(S.lessons, rq.date), st = setting();
    const grid = pickWeeks().length > 0; // 시간표가 있으면 시간표에서 고르기, 없으면 직접 입력
    const quick = [["오늘 하루", 0], ["오늘~내일", 1], ["오늘~모레", 2]];
    return `<form class="card" id="reqForm">
        <h3>이석·결석 신청</h3>
        <div class="seg seg-full" role="radiogroup" aria-label="신청 유형">
          <label class="${ab ? "" : "on"}"><input type="radio" name="rqType" value="이석" ${ab ? "" : "checked"}> 이석 <span class="small">(수업 일부)</span></label>
          <label class="${ab ? "on" : ""}"><input type="radio" name="rqType" value="결석" ${ab ? "checked" : ""}> 결석 <span class="small">(하루 이상)</span></label>
        </div>
        ${ab ? `
        ${grid ? `<label>결석할 날짜 <span class="req">*</span></label>${pickHtml()}` : `<label>결석 기간 (시작일 <span class="req">*</span> ~ 종료일 <span class="req">*</span>)</label>`}
        <div class="row small mb">${quick.map(([k, n]) => `<button type="button" class="btn sm ${rq.date === t && (rq.dateTo || t) === U.addDays(t, n) ? "" : "line"}" data-rqq="${n}">${k}</button>`).join("")}</div>
        <div class="row slot-row"><input type="date" id="rqDate" data-fresh="1" value="${rq.date}" aria-label="시작일"> ~ <input type="date" id="rqDateTo" data-fresh="1" value="${rq.dateTo || rq.date}" aria-label="종료일"></div>
        <p class="small ${rq.dateTo && rq.dateTo < rq.date ? "" : "muted"}" ${rq.dateTo && rq.dateTo < rq.date ? 'style="color:var(--bad)"' : ""}>${(() => { if (rq.dateTo && rq.dateTo < rq.date) return "종료일이 시작일보다 빠릅니다."; const ds = absentDays(); return ds.length ? `해당 교육일 <b>${ds.length}일</b> (${ds.map(U.fmtMD).join(", ")}) · 주말·휴일은 빠집니다.` : "이 기간에는 교육일이 없습니다."; })()}</p>`
        : `
        ${grid ? `<label>이석할 수업 <span class="req">*</span></label>${pickHtml()}
        <details id="rqMan" ${rq.man ? "open" : ""}><summary class="small">달력에서 날짜 직접 고르기</summary>
          <input type="date" id="rqDate" data-fresh="1" value="${rq.date}" aria-label="이석 날짜"></details>
        <label>이석 시각 <span class="req">*</span></label>` : `
        <label for="rqDate">날짜 <span class="req">*</span></label>
        <input type="date" id="rqDate" data-fresh="1" value="${rq.date}" required>
        <label>이석하는 수업 ${ls.length ? "(여러 개 고를 수 있습니다)" : ""}</label>`}
        ${grid ? "" : ls.length ? `<div class="pick-list">${ls.map((l) => `<label class="check"><input type="checkbox" data-rql="${l.id}" ${rq.lessons.includes(l.id) ? "checked" : ""}><span>${esc(U.periodLabel(l))} ${esc(l.title || "")}<span class="muted">${esc(U.lessonTime(l, st))}${l.instructor ? " · " + esc(l.instructor) : ""}</span></span></label>`).join("")}</div>
          <p class="small muted">수업을 고르면 이석 시각이 자동으로 채워집니다. 필요하면 고쳐 쓰세요.</p>`
          : `<p class="small muted">이 날짜에 등록된 수업이 없습니다. 이석 시각을 직접 넣어 주세요.</p>`}
        <div class="row slot-row"><input type="time" id="rqFrom" data-fresh="1" value="${rq.from}" aria-label="시작 시각"> ~ <input type="time" id="rqTo" data-fresh="1" value="${rq.to}" aria-label="종료 시각"></div>
        <p class="err-msg" id="rqTimeErr">${rq.from && rq.to && rq.from >= rq.to ? "종료 시각이 시작 시각보다 빠르거나 같습니다." : ""}</p>`}
        <label for="rqReason">사유 <span class="req">*</span></label>
        <textarea id="rqReason" data-fresh="1" required placeholder="예: 병원 진료, 부서 긴급 업무 등">${esc(rq.reason)}</textarea>
        <label for="rqFile">${ab ? "결석계" : "이석계"} 사진·파일 (선택)</label>
        <input type="file" id="rqFile" accept="image/*,application/pdf" class="${rqFileObj ? "hidden" : "field"}">
        ${rqFileObj ? `<div class="file-pick"><span class="grow">${esc(rqFileObj.name)} <span class="muted small">(${U.size(rqFileObj.size)})</span></span><button type="button" class="btn line sm" id="rqFileRe">교체</button><button type="button" class="btn ghost sm" id="rqFileDel">삭제</button></div>` : ""}
        <p class="small muted">사진 또는 PDF · ${U.cfg.maxFileMB || 10}MB 이하. 서류를 휴대폰으로 찍어 올리면 되고, 사진은 자동으로 줄여서 올립니다.</p>
        <button class="btn big mt" type="submit">${IC("check")} 신청 내용 확인</button>
        <p class="small muted" style="text-align:center;margin:8px 0 0">다음 화면에서 내용을 확인한 뒤 최종 제출합니다.</p>
      </form>`;
  }
  /* 시간표에서 고르기: 이석은 수업 칸, 결석은 날짜(시작일→마지막 날)를 누른다 */
  const pickWeeks = () => (S.lessons.length ? U.weeks(myDays()) : []);
  const liveReqs = () => myReqs().filter((r) => r.status === "대기" || r.status === "승인");
  const absReqOn = (d) => liveReqs().find((r) => r.type === "결석" && U.reqOn(r, d));
  const leaveReqOn = (l) => { const [a, b] = U.lessonTime(l, setting()).split("~"); return liveReqs().find((r) => r.type === "이석" && r.date === l.date && r.from < b && r.to > a); };
  function pickWeekNo(W) {
    if (rq.wk && W[rq.wk - 1]) return rq.wk;
    const w = W.find((x) => x.days.includes(rq.date)) || W.find((x) => x.days[x.days.length - 1] >= rq.date) || W[W.length - 1];
    return w.no;
  }
  function pickHtml() {
    const W = pickWeeks(), no = pickWeekNo(W), w = W[no - 1], P = U.periods(setting()), t = U.today(), ab = rq.type === "결석";
    const sel = ab ? absentDays() : [];
    const md = (d) => U.fmtMD(d).replace(/\(.*/, ""), wd = (d) => (U.fmtMD(d).match(/\((.)\)/) || [])[1] || "";
    let h = `<div class="tp-week"><button type="button" class="btn line sm" data-tpw="${no - 1}" ${no > 1 ? "" : "disabled"} aria-label="이전 주">${IC("chevron-left")}</button><b>${no}주차 <span class="small muted">${md(w.days[0])} ~ ${md(w.days[w.days.length - 1])}</span></b><button type="button" class="btn line sm" data-tpw="${no + 1}" ${no < W.length ? "" : "disabled"} aria-label="다음 주">${IC("chevron-right")}</button></div>
      <p class="small muted tp-hint">${ab ? "결석할 날을 누르세요. 여러 날이면 <b>첫날</b>과 <b>마지막 날</b>을 차례로 누르세요." : "빠질 수업을 누르세요. 같은 날 수업은 여러 개 고를 수 있습니다."}</p>
      <div class="tp-grid" style="grid-template-columns:26px repeat(${w.days.length},minmax(0,1fr));grid-template-rows:auto repeat(${P.length},minmax(46px,auto))">`;
    P.forEach((p, i) => { h += `<div class="tp-p" style="grid-row:${i + 2};grid-column:1" aria-label="${p.no}교시 ${p.from}">${p.no}</div>`; });
    w.days.forEach((d, i) => {
      const col = i + 2, on = ab ? sel.includes(d) : rq.lessons.length && rq.date === d, gone = absReqOn(d), ls = U.lessonsOn(S.lessons, d);
      const head = `<span>${wd(d)}</span><b>${md(d)}</b>${d === t ? "<i>오늘</i>" : ""}`;
      h += ab ? `<button type="button" class="tp-d${on ? " on" : ""}" style="grid-column:${col}" data-tpd="${d}" aria-pressed="${!!on}" aria-label="${U.fmtDay(d)}${gone ? " 결석 신청됨" : " 결석"}" ${gone ? "disabled" : ""}>${head}</button>` : `<div class="tp-d${on ? " cur" : ""}" style="grid-column:${col}">${head}</div>`;
      ls.forEach((l) => {
        const r = gone || (!ab && leaveReqOn(l)), lon = ab ? on : rq.date === d && rq.lessons.includes(l.id);
        h += `<button type="button" class="tp-l ${U.KIND_CLS[l.kind] || "k-th"}${lon ? " on" : ""}" style="grid-column:${col};grid-row:${l.period + 1}/span ${Math.max(1, Math.min(l.span || 1, P.length - l.period + 1))}" ${ab ? `data-tpd="${d}" tabindex="-1"` : `data-tpl="${l.id}" aria-pressed="${!!lon}"`} aria-label="${esc(`${U.fmtDay(d)} ${U.periodLabel(l)} ${l.title || ""}${r ? ` ${r.type} 신청됨` : ""}`)}" ${r ? "disabled" : ""}>${r ? `<em>${esc(r.type)}<br>${r.status === "승인" ? "승인" : "신청됨"}</em>` : `${lon && !ab ? IC("check") : ""}${esc(l.title || "")}`}</button>`;
      });
    });
    const picked = U.lessonsOn(S.lessons, rq.date).filter((l) => rq.lessons.includes(l.id));
    return h + `</div>${ab ? "" : `<div class="tp-sum${picked.length ? " on" : ""}" aria-live="polite">${picked.length ? `<b>${U.fmtDay(rq.date)}</b>${picked.map((l) => `<div>${esc(U.periodLabel(l))} ${esc(l.title || "")}</div>`).join("")}` : `고른 수업이 없습니다. 이석 날짜: <b>${U.fmtDay(rq.date)}</b>`}</div>`}`;
  }
  function pickLesson(id) {
    const l = S.lessons.find((x) => x.id === id); if (!l) return;
    if (rq.date !== l.date) { if (rq.lessons.length) U.toast("이석은 하루씩 신청합니다. 새로 고른 날로 바꿨습니다."); rq.date = l.date; rq.lessons = []; }
    rq.lessons = rq.lessons.includes(id) ? rq.lessons.filter((x) => x !== id) : [...rq.lessons, id];
    if (rq.lessons.length) fillLeaveTimes(); else rq.from = rq.to = "";
  }
  function pickDay(d) {
    /* 첫날을 누른 다음 더 뒤의 날을 누르면 기간이 되고, 그 밖에는 새로 시작 */
    if (rq.anchor && d > rq.anchor) { rq.date = rq.anchor; rq.dateTo = d; rq.anchor = ""; }
    else { rq.date = rq.dateTo = rq.anchor = d; }
  }
  function reqFromTT(d) {
    if (d) rq = { ...rq, date: d, dateTo: d, lessons: [], from: "", to: "", anchor: d };
    rq.wk = 0; go("req"); scrollTo(0, 0);
  }
  function absentDays() {
    const a = rq.date, b = rq.dateTo && rq.dateTo >= rq.date ? rq.dateTo : rq.date;
    const all = U.rangeDays(a, b), edu = days();
    return edu.length ? all.filter((d) => edu.includes(d)) : all;
  }
  function fillLeaveTimes() {
    const st = setting(), P = U.periods(st);
    const picked = U.lessonsOn(S.lessons, rq.date).filter((l) => rq.lessons.includes(l.id));
    if (!picked.length) return;
    const fr = picked.map((l) => (P[l.period - 1] || {}).from).filter(Boolean).sort();
    const to = picked.map((l) => (P[Math.min(P.length, l.period + (l.span || 1) - 1) - 1] || {}).to).filter(Boolean).sort();
    if (fr.length) rq.from = fr[0];
    if (to.length) rq.to = to[to.length - 1];
  }

  function loadResp(sv) {
    if (!sv.csvUrl || (resp[sv.id] && Date.now() - resp[sv.id].at < 60000) || (resp[sv.id] && resp[sv.id].loading)) return;
    resp[sv.id] = { ...(resp[sv.id] || {}), loading: true, at: Date.now() };
    U.fetchResponses(sv.csvUrl).then((data) => { resp[sv.id] = { data, at: Date.now() }; schedule(); })
      .catch((e) => { resp[sv.id] = { err: e.message, at: Date.now() }; schedule(); });
  }
  function viewGSurvey() {
    const list = S.surveys.slice().sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    if (!list.length) return "";
    list.forEach(loadResp);
    const done = list.filter(surveyDone).length;
    return `<h3 class="mt">구글 설문</h3>
      <div class="card"><div class="row between"><span>내 참여 <b>${done}</b> / ${list.length}회${list.length ? ` (${Math.round((done / list.length) * 100)}%)` : ""}</span>
        <button class="btn sm" id="btnScan">설문 QR 찍기</button></div>
        <p class="small muted">매일 수업이 끝나면 나눠 드리는 종이의 QR을 찍거나 아래 [참여하기]를 누르세요. 응답은 구글 설문(구글시트)에 저장됩니다.</p></div>
      ${list.length ? list.map((sv) => {
        const ok = surveyDone(sv), r = resp[sv.id], n = S.students.length;
        const cnt = r && r.data ? r.data.rows.length : null; // 다른 사람 참여 기록은 보안상 받지 않음
        return `<div class="card ${!ok && sv.date === U.today() ? "hl" : ""}">
          <div class="row between"><h3>${esc(sv.title.includes(U.fmtDay(sv.date)) ? sv.title : U.fmtDay(sv.date) + " · " + sv.title)}</h3>${U.badge(ok ? "참여" : "미참여")}</div>
          ${cnt != null ? `<div class="small muted">참여 ${cnt}명${n ? ` / ${n}명 (${Math.round((cnt / n) * 100)}%)` : ""}</div>` : ""}
          ${ok ? "" : `<button class="btn mt" data-svy="${sv.id}">참여하기</button>`}
          ${r && r.data ? `<details class="mt"><summary class="small">결과 통계 보기</summary>${U.statsHtml(U.surveyStats(r.data), false)}</details>` : ""}
        </div>`;
      }).join("") : ""}`;
  }

  /* ---------- 교육 만족도 설문(앱) ---------- */
  const EVK = `ftc-edu-ev-${C}`, $ = (id) => document.getElementById(id);
  const evDays = () => myDays().filter((d) => d <= U.today() && U.evLessons(S.lessons, d).length);
  const myEval = (d) => S.surveyLogs.find((l) => l.id === U.evId(d, me.id));
  const evTodo = () => evDays().filter((d) => !myEval(d));
  function evStart(d) {
    const old = myEval(d);
    let prof = {}, draft = null;
    try { prof = JSON.parse(localStorage.getItem(EVK + "-prof") || "{}"); draft = JSON.parse(localStorage.getItem(EVK + "-" + d) || "null"); } catch (e) {}
    const last = S.surveyLogs.filter((l) => U.isEval(l) && l.studentId === me.id).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0] || {};
    ev = old ? JSON.parse(JSON.stringify(old)) : draft || { date: d, gender: prof.gender || last.gender || "", age: prof.age || last.age || "", grade: prof.grade || last.grade || me.grade || "", tenure: prof.tenure || last.tenure || "", q1: 0, lessons: {}, suggestion: "" };
    ev.lessons = ev.lessons || {};
    U.evLessons(S.lessons, d).forEach((l) => {
      ev.lessons[l.id] = { title: l.title, instructor: l.instructor || "", period: l.period, span: l.span || 1, skip: false, time: "", s: [0, 0, 0, 0, 0, 0, 0], ...(ev.lessons[l.id] || {}) };
    });
    ev.step = ev.step || 0;
    evOpen = d;
    setTimeout(() => { if (evOpen && !(history.state && history.state.sub)) history.pushState({ sub: "ev" }, "", "#survey"); }, 0);
  }
  /* 단계형 설문(시안): 수업마다 한 화면 → 마지막에 전반 평가·일반사항·건의 */
  const evIds = () => Object.keys(ev.lessons).sort((a, b) => ev.lessons[a].period - ev.lessons[b].period);
  const evSteps = () => [...evIds().map((id) => "L_" + id), "end"];
  const lessonDone = (L) => L.skip || (L.time && L.s.every((x) => x));
  function evMiss(k) {
    if (k === "end") return [...(!ev.gender || !ev.age || !ev.grade || !ev.tenure ? ["info"] : []), ...(!ev.q1 ? ["q1"] : [])];
    return lessonDone(ev.lessons[k.slice(2)]) ? [] : [k];
  }
  const evDraft = (d) => { try { return JSON.parse(localStorage.getItem(EVK + "-" + d) || "null"); } catch (e) { return null; } };
  function evSaveDraft() { if (ev && !myEval(ev.date)) try { localStorage.setItem(EVK + "-" + ev.date, JSON.stringify(ev)); } catch (e) {} }
  function evRadio(name, opts, cur, cls = "", vals) {
    return `<div class="ev-opts ${cls}">${opts.map((o, i) => { const v = vals ? vals[i] : o; return `<label class="ev-opt"><input type="radio" name="${name}" value="${esc(v)}" ${String(cur) === String(v) ? "checked" : ""}><span>${esc(o)}</span></label>`; }).join("")}</div>`;
  }
  function evFormHtml() {
    const d = evOpen, st = setting(), old = myEval(d);
    const ids = Object.keys(ev.lessons).sort((a, b) => ev.lessons[a].period - ev.lessons[b].period);
    return `<form id="evForm" class="ev-form" novalidate>
      <div class="row between"><h2>교육 만족도 설문</h2><button type="button" class="btn line sm" id="evBack">${IC("chevron-left")} 목록</button></div>
      <div class="card hl"><b>신규자교육 ${esc(C)}기 ${(() => { const w = U.weekOf(U.eduDays(st), d); return w ? `(${w.no}주차)` : ""; })()}</b> · ${U.fmtDay(d)}
        <p class="small muted">교육과정 운영에 대한 의견을 객관적으로 응답해 주세요. 응답은 교육 개선에만 쓰입니다.${old ? "<br><b>이미 제출한 설문입니다. 고친 뒤 다시 제출하면 바뀝니다.</b>" : ""}</p></div>
      ${(() => { const S2 = evSteps(), k = S2[ev.step] || "end", nL = S2.length - 1, doneN = evIds().filter((id) => lessonDone(ev.lessons[id])).length;
        return `<div class="ev-prog"><div class="row between small"><b>${k === "end" ? "전체 평가 · 일반사항" : `${ev.step + 1} / ${nL} 수업`}</b><span class="muted">수업 ${doneN} / ${nL} 평가 완료 · 입력 자동 저장됨</span></div>
          <div class="bar"><i style="width:${Math.round(((ev.step + 1) / S2.length) * 100)}%"></i></div>
          <div class="ev-dots">${S2.map((s, i) => `<button type="button" class="${i === ev.step ? "on" : ""} ${s === "end" ? (evMiss("end").length ? "" : "ok") : lessonDone(ev.lessons[s.slice(2)]) ? "ok" : ""}" data-evgo="${i}" aria-label="${s === "end" ? "전체 평가" : ev.lessons[s.slice(2)].period + "교시"}">${s === "end" ? "전체" : ev.lessons[s.slice(2)].period + "교시"}</button>`).join("")}</div></div>`; })()}
      <div class="${(evSteps()[ev.step] || "end") === "end" ? "" : "hidden"}">
      <div class="card" data-evsec="info"><h3>일반적 사항</h3>
        <div class="ev-q">성별</div>${evRadio("gender", U.EV.gender, ev.gender)}
        <div class="ev-q">연령</div>${evRadio("age", U.EV.age, ev.age)}
        <div class="ev-q">직급</div><select name="grade" class="field">${["", ...U.GRADES].map((g) => `<option value="${esc(g)}" ${g === ev.grade ? "selected" : ""}>${g ? esc(g) : "선택"}</option>`).join("")}</select>
        <div class="ev-q">근무기간</div>${evRadio("tenure", U.EV.tenure, ev.tenure)}
        <p class="small muted">일반적 사항은 한 번 고르면 다음 설문에 미리 채워집니다.</p></div>
      <div class="card" data-evsec="q1"><h3>1. 오늘 교육 내용에 대하여 전반적으로 만족하십니까?</h3>${evRadio("q1", U.EV.sat, ev.q1, "ev-col", [1, 2, 3, 4, 5])}</div>
      <div class="card"><h3>4. 개선을 위한 건의사항</h3><textarea id="evSug" name="suggestion" class="field" rows="4" placeholder="자유롭게 적어 주세요 (선택)">${esc(ev.suggestion || "")}</textarea></div>
      </div>
      ${ids.map((id) => { const L = ev.lessons[id]; return `<div class="card ev-lesson ${L.skip ? "skip" : ""} ${evSteps()[ev.step] === "L_" + id ? "" : "hidden"}" data-evsec="L_${id}">
        <div class="small muted">2·3. 수업별 평가 · 1 매우 부정적 · 2 부정적 · 3 보통 · 4 긍정적 · 5 매우 긍정적</div>
        <div class="mt"><b class="ev-lt">${L.period}${L.span > 1 ? "~" + (L.period + L.span - 1) : ""}교시 평가 · ${esc(L.title)}</b>${L.instructor ? `<div class="small muted">${esc(L.instructor)}</div>` : ""}</div>
        <label class="check mt"><input type="checkbox" data-evskip="${id}" ${L.skip ? "checked" : ""}> 이 수업은 듣지 않았어요 (이석·결석 등)</label>
        ${L.skip ? "" : `<div class="ev-q">강의 시간</div>${evRadio("t_" + id, U.EV.time, L.time)}
          ${U.EV.items.map((it, i) => `<div class="ev-item"><span>${esc(it)}</span>${evRadio(`s_${id}_${i}`, ["1", "2", "3", "4", "5"], L.s[i] || "", "ev-scale", [1, 2, 3, 4, 5])}</div>`).join("")}`}
      </div>`; }).join("")}
      <div class="ev-nav"><button type="button" class="btn line" id="evPrev" ${ev.step ? "" : "disabled"}>‹ 이전</button>
        ${(evSteps()[ev.step] || "end") === "end" ? `<button class="btn accent grow" type="submit">${old ? "고쳐서 다시 제출" : "설문 제출"}</button>` : `<button type="button" class="btn grow" id="evNext">${evSteps()[ev.step + 1] === "end" ? "다음: 전체 평가 ›" : "다음 수업 ›"}</button>`}</div>
      <p class="small muted">점수는 미리 정해져 있지 않습니다. 항목마다 직접 골라 주세요.</p>
    </form>`;
  }
  function bindEval() {
    const f = $("evForm"); if (!f) return;
    const rerender = () => { const y = scrollY; f.outerHTML = evFormHtml(); bindEval(); scrollTo(0, y); };
    $("evBack").onclick = closeSub;
    f.onchange = (e) => {
      const el = e.target, n = el.name || "";
      if (el.dataset.evskip) { ev.lessons[el.dataset.evskip].skip = el.checked; evSaveDraft(); return rerender(); }
      if (["gender", "age", "tenure", "grade"].includes(n)) ev[n] = el.value;
      else if (n === "q1") ev.q1 = +el.value;
      else if (n.startsWith("t_")) ev.lessons[n.slice(2)].time = el.value;
      else if (n.startsWith("s_")) { const m = n.match(/^s_(.+)_(\d)$/); ev.lessons[m[1]].s[+m[2]] = +el.value; }
      el.closest("[data-evsec]") && el.closest("[data-evsec]").classList.remove("ev-miss");
      evSaveDraft();
    };
    $("evSug").oninput = (e) => { ev.suggestion = e.target.value; evSaveDraft(); };
    const goStep = (i) => { ev.step = Math.max(0, Math.min(evSteps().length - 1, i)); evSaveDraft(); f.outerHTML = evFormHtml(); bindEval(); scrollTo(0, 0); };
    $("evPrev").onclick = () => goStep(ev.step - 1);
    if ($("evNext")) $("evNext").onclick = () => {
      const k = evSteps()[ev.step], miss = evMiss(k);
      if (miss.length) { miss.forEach((m) => { const x = f.querySelector(`[data-evsec="${m}"]`); x && x.classList.add("ev-miss"); }); return U.toast("이 수업의 강의 시간과 7개 항목을 모두 골라 주세요. (듣지 않은 수업은 위 체크)", "err"); }
      goStep(ev.step + 1);
    };
    f.querySelectorAll("[data-evgo]").forEach((b) => (b.onclick = () => goStep(+b.dataset.evgo)));
    f.onsubmit = async (e) => {
      e.preventDefault();
      ev.suggestion = $("evSug").value.trim();
      const miss = [];
      if (!ev.gender || !ev.age || !ev.grade || !ev.tenure) miss.push("info");
      if (!ev.q1) miss.push("q1");
      Object.keys(ev.lessons).forEach((id) => { const L = ev.lessons[id]; if (!L.skip && (!L.time || L.s.some((x) => !x))) miss.push("L_" + id); });
      f.querySelectorAll(".ev-miss").forEach((x) => x.classList.remove("ev-miss"));
      if (miss.length) {
        const si = evSteps().findIndex((k) => evMiss(k).length);
        if (si >= 0 && si !== ev.step) { goStep(si); U.toast("아직 고르지 않은 수업이 있어 그 화면으로 이동했습니다.", "err"); return; }
        miss.forEach((k) => { const x = f.querySelector(`[data-evsec="${k}"]`); x && x.classList.add("ev-miss"); });
        const first = f.querySelector(".ev-miss"); first && first.scrollIntoView({ behavior: "smooth", block: "start" });
        return U.toast(`아직 고르지 않은 항목이 있습니다 (${miss.length}곳). 빨간 테두리를 확인하세요.`, "err");
      }
      const old = myEval(ev.date), now = Date.now();
      const { step, ...evData } = ev;
      const doc = { ...evData, id: U.evId(ev.date, me.id), kind: "eval", studentId: me.id, name: me.name, dept: me.dept, group: me.group || "", doneAt: (old && old.doneAt) || now, updatedAt: now };
      try { await Store.set("surveyLogs", doc); } catch (er) { return U.toast("제출하지 못했습니다. 작성한 내용은 이 휴대폰에 남아 있습니다. " + U.errMsg(er, ""), "err"); }
      try { localStorage.setItem(EVK + "-prof", JSON.stringify({ gender: ev.gender, age: ev.age, grade: ev.grade, tenure: ev.tenure })); localStorage.removeItem(EVK + "-" + ev.date); } catch (er) {}
      evOpen = null; ev = null;
      U.toast(old ? "설문을 고쳐 제출했습니다." : "설문을 제출했습니다. 감사합니다!", "ok");
      render(true); scrollTo(0, 0);
    };
  }
  function viewSurvey() {
    if (evOpen && ev) return evFormHtml();
    const days = evDays().slice().reverse(), done = days.filter((d) => myEval(d)).length, t = U.today();
    return `<h2>설문조사</h2>
      <div class="card"><h3>교육 만족도 설문</h3>
        <p class="small muted">매일 교육이 끝나면 그날 수업별로 작성해 주세요. 작성하지 못한 날은 나중에라도 작성할 수 있고, 제출한 설문도 고칠 수 있습니다.</p>
        ${days.length ? `<p>내 작성 <b>${done}</b> / ${days.length}일${done < days.length ? ` · <span style="color:var(--bad)">미작성 ${days.length - done}일</span>` : " · 모두 작성했습니다"}</p>
        <ul class="list">${days.map((d) => { const m = myEval(d), k = U.evLessons(S.lessons, d).length; return `<li class="row between ${!m ? "ev-todo" : ""}"><span>${U.fmtDay(d)}${d === t ? " <b>(오늘)</b>" : ""}<br><span class="small muted">${m ? `수업 ${k}개 · ${U.fmtDT(m.updatedAt || m.doneAt)} 제출` : (() => { const dr = evDraft(d); return dr ? `수업 ${Object.values(dr.lessons || {}).filter(lessonDone).length} / ${k} 평가 완료 · 전체 평가는 마지막 단계` : `수업 ${k}개`; })()}</span></span>
          ${m ? `<span class="row">${U.badge("참여")}<button class="btn line sm" data-evopen="${d}">보기·수정</button></span>` : evDraft(d) ? `<span class="row"><span class="badge warn">작성 중</span><button class="btn sm accent" data-evopen="${d}">이어서 작성</button></span>` : `<span class="row"><span class="badge">미작성</span><button class="btn sm" data-evopen="${d}">작성하기</button></span>`}</li>`; }).join("")}</ul>`
        : `<p class="empty">아직 설문할 교육일이 없습니다. 교육일에 시간표가 등록되면 여기에 나타납니다.</p>`}
      </div>
      ${viewGSurvey()}`;
  }

  /* 설문 열기: 구글 설문으로 이동하고 참여 기록 */
  function openSurvey(sv) {
    if (!sv) return U.toast("오늘 등록된 설문이 없습니다.", "err");
    const url = U.formLink(sv, me);
    const m = U.modal(sv.title, `
      <p>${U.fmtDay(sv.date)} 수업 설문입니다. 아래 버튼을 누르면 구글 설문이 새 창으로 열립니다.</p>
      <a class="btn big" id="svGo" href="${esc(url)}" target="_blank" rel="noopener">설문 시작하기</a>
      <p class="small muted mt">설문을 제출한 뒤 이 화면으로 돌아와 아래 버튼을 눌러 주세요.</p>
      <button class="btn line" id="svDone">제출 완료했어요</button>`);
    document.getElementById("svGo").onclick = () => {
      const l = myLog(sv.id);
      Store.set("surveyLogs", { ...(l || {}), id: `${sv.id}_${me.id}`, surveyId: sv.id, studentId: me.id, name: me.name, dept: me.dept, openedAt: (l && l.openedAt) || Date.now() }).catch(() => {});
    };
    document.getElementById("svDone").onclick = async () => {
      const l = myLog(sv.id);
      await Store.set("surveyLogs", { ...(l || {}), id: `${sv.id}_${me.id}`, surveyId: sv.id, studentId: me.id, name: me.name, dept: me.dept, openedAt: (l && l.openedAt) || Date.now(), doneAt: Date.now() });
      m.close(); U.toast("설문 참여가 기록되었습니다. 감사합니다!", "ok");
    };
  }

  /* QR 처리: 출석(ATT.토큰) / 설문(SVY.today, SVY.id) */
  /* QR 결과 창: 실패 이유와 할 일을 바로 보여 줌 (kind: ok=이미 출석) */
  function qrFail(msg, title, kind) {
    const okK = kind === "ok";
    const m = U.modal(title || "출석하지 못했습니다", `<div class="qr-done"><div class="ok-ic" style="background:${okK ? "var(--ok)" : "var(--bad)"}">${IC(okK ? "check" : "circle-alert")}</div>
      <p style="font-size:var(--fs-b1);margin:0 0 8px">${esc(msg)}</p>
      ${okK ? "" : `<p class="small muted">계속 안 되면 이 화면을 담당자에게 보여 주세요. 담당자가 출석부에서 바로 넣을 수 있습니다.</p>`}
      <div class="row mt">${okK ? "" : `<button class="btn line grow" id="qfRe">다시 찍기</button>`}<button class="btn grow" id="qfOk">확인</button></div></div>`);
    $("qfOk").onclick = () => m.close();
    if ($("qfRe")) $("qfRe").onclick = () => { m.close(); scan(); };
    if (!okK && navigator.vibrate) navigator.vibrate([60, 40, 60]);
  }
  async function handleCode(code) {
    if (!code) return;
    if (code.startsWith("SVY.")) {
      const id = code.slice(4);
      if (id === "today" && !todaySurvey()) {
        const d = U.today();
        if (!U.evLessons(S.lessons, d).length) return U.toast("오늘은 작성할 설문이 없습니다.", "err");
        evStart(d); tab = "survey"; history.replaceState(null, "", "#survey"); render(true); scrollTo(0, 0); return;
      }
      return openSurvey(id === "today" ? todaySurvey() : S.surveys.find((s) => s.id === id));
    }
    if (!code.startsWith("ATT.")) return qrFail("이 교육의 QR이 아닙니다.");
    const st = setting();
    const t = U.today();
    const parts = code.split("."), qd = parts[1] || "", qt = parts[2] || "";
    if (!st.attToken || !qt || qt !== U.dayToken(st.attToken, qd)) return qrFail("유효하지 않은 출석 QR입니다. 최신 QR인지 확인하세요.");
    const [qDate, qLid] = qd.split("~");
    if (qDate === "ALL" && st.allQrOff) return qrFail("만능 출석 QR은 지금 쓰지 않습니다. 오늘 날짜의 QR을 찍어 주세요.");
    if (qDate !== "ALL" && qDate !== t) return qrFail(`이 QR은 ${U.fmtDay(qDate)} 출석용입니다. 오늘 날짜의 QR을 찍어 주세요.`);
    if (!isEduDay(t)) return qrFail("오늘은 교육일이 아닙니다.");
    if (!U.inRange(me, t)) return qrFail("오늘은 내 교육 대상 기간이 아닙니다.");
    const time = U.hm();
    /* 지금 출석 시간(시작 10분 전 ~ 30분 후)인 수업에 기록. 수업별 QR은 그 수업에만 */
    const hit = U.lessonFor(st, S.lessons, t, time, qLid || null);
    if (!hit) {
      const L = U.attLessons(st, S.lessons, t), nx = L.find((x) => x.win[0] > time);
      if (qLid) { const me2 = L.find((x) => x.l.id === qLid); return qrFail(me2 ? `이 QR은 "${me2.l.title}" 수업용입니다. 출석은 ${me2.win[0]}~${me2.win[2]}에 찍을 수 있습니다.` : "이 QR의 수업이 오늘 시간표에 없습니다."); }
      return qrFail(`지금은 출석 시간이 아닙니다.${nx ? ` 다음 수업 "${nx.l.title}"은 ${nx.win[0]}부터 찍을 수 있습니다.` : " 오늘 남은 수업이 없습니다."}`);
    }
    const slotKey = U.lessonSlot(hit.l), late = hit.late;
    if (myChecks(t).some((c) => c.slot === slotKey)) { const c0 = myChecks(t).find((c) => c.slot === slotKey); return qrFail(`"${hit.l.title}" 출석은 이미 ${c0 ? c0.time + "에 " : ""}기록되었습니다. 다시 찍지 않아도 됩니다.`, "이미 출석했습니다", "ok"); }
    if (approvedReq(t, "결석")) return qrFail("오늘은 결석(공결)이 승인되어 있습니다. 출석하려면 담당자에게 알려 주세요.");
    try {
      await Store.set("checks", { id: `${t}_${me.id}_${slotKey}`, date: t, studentId: me.id, slot: slotKey, lessonId: hit.l.id, time, at: Date.now(), by: "self", ...(late ? { late: true } : {}) });
      if (navigator.vibrate) navigator.vibrate(100);
      const partMin = late ? U.toMin(hit.to) - U.toMin(time) : hit.min;
      const m = U.modal(late ? "지각 처리되었습니다" : "출석 완료", `<div class="qr-done"><div class="ok-ic" ${late ? 'style="background:var(--warn)"' : ""}>${IC(late ? "clock" : "check")}</div>
        <dl class="kv"><dt>수업</dt><dd>${esc(U.periodLabel(hit.l))} ${esc(hit.l.title)} (${hit.from}~${hit.to})</dd><dt>기록 시각</dt><dd>${time}</dd><dt>결과</dt><dd>${late ? `<span class="badge warn">지각</span> 참여 ${U.durTxt(partMin)} 인정` : `<span class="badge ok">출석</span> 참여 ${U.durTxt(partMin)}`}</dd></dl>
        <p class="small muted">같은 수업은 한 번만 기록됩니다. 다시 찍어도 바뀌지 않습니다.</p>
        <button class="btn big" id="qrDoneGo">출석 내역 확인</button></div>`);
      $("qrDoneGo").onclick = () => { m.close(); go("att"); };
    } catch (e) { U.toast("출석을 기록하지 못했습니다. " + U.errMsg(e, "") + " 다시 찍어 주세요.", "err"); }
  }
  async function scan() {
    const text = await U.scanQR("QR 찍기 (출석·설문)");
    if (!text) return;
    const p = U.parseQR(text);
    if (!p) return U.toast("인식한 QR이 이 교육용이 아닙니다.", "err");
    if (p.c && p.c !== C) return U.toast(`다른 기수(${p.c}기)의 QR입니다.`, "err");
    handleCode(p.code);
  }

  function viewNotice() {
    if (noticeOpen) {
      const n = S.notices.find((x) => x.id === noticeOpen);
      if (n) {
        return `<button class="btn ghost sm" id="btnBack">${IC("chevron-left")} 목록</button>
          <div class="card mt"><h2>${n.important ? '<span class="pin">[중요]</span>' : ""}${esc(n.title)}</h2>
          <div class="small muted mb">${U.fmtDT(n.createdAt)}${n.updatedAt ? " (수정됨)" : ""}</div>
          <div class="notice-body">${U.nl2br(n.body)}</div></div>`;
      }
      noticeOpen = null;
    }
    const list = sortedNotices();
    const unN = list.filter((n) => !isRead(n.id)).length;
    return `<h2>공지사항</h2>
      ${list.length ? `<p class="mb">${unN ? `미확인 <b class="accent-t">${unN}건</b>` : `${IC("check")} 모두 확인했습니다`} <span class="small muted">· 전체 ${list.length}건</span></p>` : ""}
      <div class="card">${list.length ? `<ul class="list">${list.map((n) => `<li class="click" data-notice="${n.id}">
        <div>${n.important ? '<span class="badge bad">중요</span> ' : ""}${isRead(n.id) ? "" : '<span class="badge warn">미확인</span> '}<b>${esc(n.title)}</b></div>
        <div class="small muted">${U.fmtDT(n.createdAt)} · 교육 담당자${isRead(n.id) ? ` · <span style="color:var(--ok)">${IC("check")} 확인 완료</span>` : ""}</div></li>`).join("")}</ul>` : `<p class="empty">공지가 없습니다.</p>`}</div>
      <p class="small muted">알림을 허용하지 않아도 이 화면에서 공지를 확인할 수 있습니다.</p>`;
  }

  function viewTask() {
    const list = S.assignments.slice().sort((a, b) => (a.due || "9").localeCompare(b.due || "9") || a.createdAt - b.createdAt);
    const max = U.cfg.maxFileMB || 10;
    const unsubN = list.filter((a) => !mySub(a.id)).length;
    return `<h2>과제 제출</h2>
      ${list.length ? `<p class="mb">${unsubN ? `미제출 <b class="accent-t">${unsubN}건</b>` : `${IC("check")} 모든 과제를 제출했습니다`} <span class="small muted">· 전체 ${list.length}건</span></p>` : ""}
      ${list.length ? list.map((a) => {
        const s = mySub(a.id);
        const over = a.due && new Date(a.due) < new Date();
        return `<div class="card ${s ? "" : "hl"}">
          <div class="row between"><h3>${esc(a.title)}</h3>${s ? U.badge("완료", s.late ? "완료(마감 후)" : "완료") : over ? U.badge("마감") : U.badge("미응답", "미제출")}</div>
          ${a.due ? `<div class="small ${over && !s ? "" : "muted"}" ${over && !s ? 'style="color:var(--bad)"' : ""}>마감 ${esc(a.due.replace("T", " "))}${over ? " (마감 지남)" : ""}</div>` : ""}
          ${a.desc ? `<div class="notice-body mt">${U.nl2br(a.desc)}</div>` : ""}
          ${s ? `<div class="post mt"><div class="meta">제출 내역 · ${U.fmtDT(s.submittedAt)}${s.fileName ? ` · ${esc(s.fileName)}` : ""}</div>${s.text ? `<div class="body">${U.nl2br(s.text)}</div>` : ""}
            ${s.fileId ? `<button class="btn line sm" data-dl="${s.fileId}" data-name="${esc(s.fileName)}">${esc(s.fileName)} (${U.size(s.fileSize || 0)})</button>` : ""}</div>` : ""}
          ${s ? `<details class="mt redo" data-a="${a.id}" ${redoOpen[a.id] ? "open" : ""}><summary class="small">다시 제출하기 (덮어쓰기)</summary>` : ""}
          <form data-submit="${a.id}" class="mt">
            <label for="tx_${a.id}">${s ? "새 제출 내용" : "제출 내용"}</label>
            <textarea id="tx_${a.id}" placeholder="글로 제출하거나 아래에 파일을 붙이세요"></textarea>
            <label for="fl_${a.id}">첨부 파일 <span class="small muted">(${max}MB 이하 · HWP·PDF·워드·엑셀·사진 등)</span></label>
            <input type="file" id="fl_${a.id}" class="field">
            <div class="mt"><button class="btn ${s ? "" : "accent"}" type="submit">${s ? "다시 제출" : "과제 제출"}</button></div>
          </form>${s ? "</details>" : ""}</div>`;
      }).join("") : `<div class="card"><p class="empty">등록된 과제가 없습니다.</p></div>`}`;
  }

  function viewGroup() {
    if (!me.group) return `<h2>분임 소모임</h2><div class="card"><p class="empty">아직 분임이 배정되지 않았습니다.</p></div>`;
    const g = me.group;
    const members = S.students.filter((s) => s.group === g).sort(U.byName);
    const posts = S.posts.filter((p) => p.group === g).sort((a, b) => b.createdAt - a.createdAt);
    return `<h2>${g}분임 소모임</h2>
      <div class="card"><h3>구성원 ${members.length}명</h3>
        <div class="member-chips">${members.map((m) => `<span class="chip ${m.id === me.id ? "me" : ""}">${esc(m.name)} <small>${esc(m.dept)}</small></span>`).join("")}</div></div>
      <form class="card" id="postForm"><h3>글쓰기</h3>
        <textarea id="postBody" required placeholder="분임원과 나눌 이야기, 토의 내용, 일정 등을 적어 주세요"></textarea>
        <button class="btn mt" type="submit">올리기</button></form>
      ${posts.length ? posts.map((p) => {
        const cm = S.comments.filter((c) => c.postId === p.id).sort((a, b) => a.createdAt - b.createdAt);
        return `<div class="post">
          <div class="row between"><span class="meta"><b>${esc(p.name)}</b> ${esc(p.dept || "")} · ${U.fmtShort(p.createdAt)}</span>
          ${p.studentId === me.id ? `<button class="btn ghost sm" data-delpost="${p.id}">삭제</button>` : ""}</div>
          <div class="body">${U.nl2br(p.body)}</div>
          <div class="cmts">${cm.map((c) => `<div class="cmt"><b>${esc(c.name)}</b> ${U.nl2br(c.body)} <span class="small muted">${U.fmtShort(c.createdAt)}</span>
            ${c.studentId === me.id ? `<button class="btn ghost sm" data-delcmt="${c.id}" aria-label="댓글 삭제">${IC("x")}</button>` : ""}</div>`).join("")}
            <form class="row mt" data-cmt="${p.id}"><input id="cm_${p.id}" class="grow" placeholder="댓글" required><button class="btn sm" type="submit">등록</button></form>
          </div></div>`;
      }).join("") : `<div class="card"><p class="empty">첫 글을 남겨 보세요.</p></div>`}`;
  }

  /* ---------- 동작 ---------- */
  /* 뒤로 가기(왼쪽 위 ‹ · 휴대폰 뒤로 버튼): 설문 단계 → 이전 단계, 상세 → 목록, 더보기 하위 → 더보기, 그 밖의 탭 → 홈. 홈에서는 숨김 */
  const canBack = () => !!(evOpen || noticeOpen || tab !== "home");
  function closeSub() {
    if (history.state && history.state.sub) return history.back(); // popstate에서 닫힘
    noticeOpen = null; evOpen = null; ev = null; render(true); scrollTo(0, 0);
  }
  function goBack() {
    if (evOpen && ev && ev.step > 0) { ev.step--; evSaveDraft(); render(true); scrollTo(0, 0); return; }
    if (evOpen || noticeOpen) return closeSub();
    go(["tt", "notice", "task", "group"].includes(tab) ? "more" : "home");
  }
  window.addEventListener("popstate", () => {
    if (!(history.state && history.state.sub) && (noticeOpen || evOpen) && location.hash === "#" + tab) { noticeOpen = null; evOpen = null; ev = null; render(true); scrollTo(0, 0); }
  });
  function go(t) { if (location.hash === "#" + t) { tab = t; noticeOpen = null; render(true); } else location.hash = t; }

  function bind() {
    const $ = (id) => document.getElementById(id);
    $("btnOut").onclick = () => { if (confirm("이 기기에서 나갈까요?\n다시 들어올 때 이름·소속과와 확인 번호가 필요합니다.")) logout(); };
    app.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => go(b.dataset.tab)));
    app.querySelectorAll("[data-ttw]").forEach((b) => (b.onclick = () => { ttWeek = +b.dataset.ttw; render(true); }));
    app.querySelectorAll("[data-ttreq]").forEach((b) => (b.onclick = () => reqFromTT(b.dataset.ttreq)));
    app.querySelectorAll("[data-ttm]").forEach((b) => (b.onclick = () => { ttMode = b.dataset.ttm; render(true); }));
    app.querySelectorAll("[data-notice]").forEach((li) => (li.onclick = () => openNotice(li.dataset.notice)));

    app.querySelectorAll("#btnScan").forEach((b) => (b.onclick = scan));
    if ($("attAllBtn")) $("attAllBtn").onclick = () => { attAll = !attAll; render(true); };
    app.querySelectorAll("[data-svy]").forEach((b) => (b.onclick = () => openSurvey(S.surveys.find((s) => s.id === b.dataset.svy))));
    app.querySelectorAll("[data-evopen]").forEach((b) => (b.onclick = () => { evStart(b.dataset.evopen); if (tab !== "survey") { tab = "survey"; history.replaceState(null, "", "#survey"); } render(true); scrollTo(0, 0); }));
    bindEval();
    if ($("btnNotify")) $("btnNotify").onclick = () => Notification.requestPermission().then((p) => { U.toast(p === "granted" ? "알림을 켰습니다." : "알림이 허용되지 않았습니다."); render(true); });
    if ($("btnBack")) $("btnBack").onclick = closeSub;
    if ($("btnTopBack")) $("btnTopBack").onclick = goBack;

    // 신청
    const rf = $("reqForm");
    if (rf) {
      const rerender = () => { rf.outerHTML = reqFormHtml(); bind(); };
      const pick = (sel, fn) => rf.querySelectorAll(sel).forEach((b) => (b.onclick = () => {
        fn(b); const k = b.dataset; rerender();
        const n = k.tpl ? app.querySelector(`[data-tpl="${k.tpl}"]`) : k.tpd ? app.querySelector(`.tp-d[data-tpd="${k.tpd}"]`) : app.querySelector(`[data-tpw][aria-label="${b.getAttribute("aria-label")}"]`);
        if (n) n.focus({ preventScroll: true });
      }));
      pick("[data-tpw]", (b) => { rq.wk = +b.dataset.tpw; });
      pick("[data-tpl]", (b) => pickLesson(b.dataset.tpl));
      pick("[data-tpd]", (b) => pickDay(b.dataset.tpd));
      if ($("rqMan")) $("rqMan").ontoggle = (e) => { rq.man = e.target.open; };
      rf.querySelectorAll("[name=rqType]").forEach((r) => (r.onchange = () => { rq.type = r.value; if (rq.type === "결석") rq.dateTo = rq.dateTo || rq.date; rerender(); }));
      rf.querySelectorAll("[data-rqq]").forEach((b) => (b.onclick = () => { const t = U.today(); rq.date = t; rq.dateTo = U.addDays(t, +b.dataset.rqq); rq.wk = 0; rq.anchor = ""; rerender(); }));
      $("rqDate").onchange = (e) => { rq.date = e.target.value; rq.wk = 0; rq.anchor = ""; if (rq.type === "이석") rq.lessons = []; else if (!rq.dateTo || rq.dateTo < rq.date) rq.dateTo = rq.date; rerender(); };
      if ($("rqDateTo")) $("rqDateTo").onchange = (e) => { rq.dateTo = e.target.value; rq.anchor = ""; rerender(); };
      rf.querySelectorAll("[data-rql]").forEach((c) => (c.onchange = () => {
        rq.lessons = c.checked ? [...new Set([...rq.lessons, c.dataset.rql])] : rq.lessons.filter((x) => x !== c.dataset.rql);
        fillLeaveTimes(); $("rqFrom").value = rq.from; $("rqTo").value = rq.to;
      }));
      if ($("rqFrom")) { const chk = () => { $("rqTimeErr").textContent = rq.from && rq.to && rq.from >= rq.to ? "종료 시각이 시작 시각보다 빠르거나 같습니다." : ""; }; $("rqFrom").oninput = (e) => { rq.from = e.target.value; chk(); }; $("rqTo").oninput = (e) => { rq.to = e.target.value; chk(); }; }
      $("rqReason").oninput = (e) => (rq.reason = e.target.value);
      $("rqFile").onchange = (e) => { rqFileObj = e.target.files[0] || null; rerender(); };
      if ($("rqFileRe")) $("rqFileRe").onclick = () => $("rqFile").click();
      if ($("rqFileDel")) $("rqFileDel").onclick = () => { rqFileObj = null; rerender(); };
      rf.onsubmit = async (e) => {
        e.preventDefault();
        const type = rq.type, reason = $("rqReason").value.trim(), file = rqFileObj;
        const max = (U.cfg.maxFileMB || 10) * 1024 * 1024;
        if (!rq.date || !reason) return U.toast("날짜와 사유를 입력하세요.", "err");
        let extra;
        const live = myReqs().filter((r) => r.status === "대기" || r.status === "승인"); // 취소·반려된 신청은 겹쳐도 됨
        if (type === "결석") {
          if (rq.dateTo && rq.dateTo < rq.date) return U.toast("결석 종료일이 시작일보다 빠릅니다. 날짜를 확인하세요.", "err");
          const ds = absentDays();
          if (!ds.length) return U.toast("결석 기간에 교육일이 없습니다. 날짜를 확인하세요.", "err");
          const dupA = ds.filter((d) => live.some((r) => r.type === "결석" && U.reqOn(r, d)));
          if (dupA.length) return U.toast(`${dupA.map(U.fmtMD).join(", ")}은(는) 이미 결석 신청(대기·승인)이 있습니다. 바꾸려면 기존 신청을 취소한 뒤 다시 신청하세요.`, "err");
          extra = { date: ds[0], dates: ds, from: "", to: "", lessons: [] };
        } else {
          const from = $("rqFrom").value, to = $("rqTo").value;
          if (days().length && !days().includes(rq.date)) return U.toast(`${U.fmtDay(rq.date)}은(는) 교육일이 아닙니다. 날짜를 확인하세요.`, "err");
          if (!from || !to) return U.toast("이석할 수업을 고르거나 시작·종료 시각을 넣어 주세요.", "err");
          if (from >= to) return U.toast("종료 시각이 시작 시각보다 빠르거나 같습니다. 시각을 확인하세요.", "err");
          if (live.some((r) => r.type === "결석" && U.reqOn(r, rq.date))) return U.toast("이 날은 이미 결석 신청(대기·승인)이 있어 이석을 신청할 수 없습니다.", "err");
          const ov = live.find((r) => r.type === "이석" && r.date === rq.date && r.from < to && r.to > from);
          if (ov) return U.toast(`이 시간과 겹치는 이석 신청(${ov.from}~${ov.to}, ${ov.status})이 있습니다. 기존 신청을 취소하거나 시간을 바꾸세요.`, "err");
          const lessons = U.lessonsOn(S.lessons, rq.date).filter((l) => rq.lessons.includes(l.id)).map((l) => ({ id: l.id, period: l.period, span: l.span || 1, title: l.title || "" }));
          extra = { date: rq.date, from, to, lessons };
        }
        if (file && file.size > max * 3) return U.toast(`파일이 너무 큽니다 (${U.size(file.size)}).`, "err");
        /* 신청 내용 확인 → 최종 제출 */
        const when = type === "결석" ? (extra.dates.length > 1 ? `${U.fmtDay(extra.dates[0])} ~ ${U.fmtDay(extra.dates[extra.dates.length - 1])} (교육일 ${extra.dates.length}일)` : U.fmtDay(extra.date)) : `${U.fmtDay(extra.date)} ${extra.from}~${extra.to}`;
        const ok = await U.ask({ title: "신청 내용 확인", ok: "최종 제출", cancel: "수정하기",
          html: `<dl class="kv"><dt>종류</dt><dd>${esc(type)} <span class="small muted">(${type === "결석" ? "하루 이상" : "수업 일부"})</span></dd><dt>${type === "결석" ? "기간" : "날짜·시간"}</dt><dd>${esc(when)}</dd>${type === "이석" && extra.lessons.length ? `<dt>수업</dt><dd>${extra.lessons.map((l) => esc(U.periodLabel(l) + " " + l.title)).join("<br>")}</dd>` : ""}<dt>사유</dt><dd style="white-space:pre-wrap">${esc(reason)}</dd><dt>첨부</dt><dd>${file ? esc(file.name) : '<span class="muted">없음</span>'}</dd></dl>
            <p class="small muted">제출하면 담당자에게 전달되고, 승인 전까지 '승인 대기'로 보입니다. 승인 전에는 직접 취소할 수 있습니다.</p>` });
        if (!ok) return;
        const btn = rf.querySelector("button[type=submit]");
        btn.disabled = true; btn.textContent = file ? "올리는 중…" : "제출 중…";
        try {
          let fileMeta = {};
          if (file) {
            const f2 = await U.shrinkImage(file);
            if (f2.size > max) throw new Error(`파일이 너무 큽니다 (${U.size(f2.size)}). ${U.cfg.maxFileMB || 10}MB 이하로 올려 주세요.`);
            const fileId = await Store.putFile(f2, { name: f2.name, studentId: me.id, kind: "request" });
            fileMeta = { fileId, fileName: f2.name, fileSize: f2.size, fileType: f2.type };
          }
          await Store.set("requests", { studentId: me.id, name: me.name, dept: me.dept, type, ...extra, reason, ...fileMeta, status: "대기", createdAt: Date.now() });
          rq = { type, date: U.today(), dateTo: "", lessons: [], from: "", to: "", reason: "" }; rqFileObj = null;
          document.activeElement && document.activeElement.blur();
          U.toast("제출했습니다. 담당자 승인을 기다려 주세요(승인 대기).", "ok");
          render(true);
        } catch (er) { U.toast("신청을 보내지 못했습니다. " + U.errMsg(er, ""), "err"); btn.disabled = false; btn.textContent = "신청 내용 확인"; }
      };
    }
    app.querySelectorAll("[data-rqfile]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); const r = S.requests.find((x) => x.id === a.dataset.rqfile); if (r) downloadFile(r.fileId, r.fileName); }));
    app.querySelectorAll("[data-cancel]").forEach((b) => (b.onclick = async () => {
      if (!confirm("이 신청을 취소할까요?")) return;
      await Store.update("requests", b.dataset.cancel, { status: "취소", canceledAt: Date.now() });
      U.toast("취소했습니다.");
    }));

    // 과제
    app.querySelectorAll("details.redo").forEach((d) => (d.ontoggle = () => { redoOpen[d.dataset.a] = d.open; }));
    app.querySelectorAll("form[data-submit]").forEach((f) => (f.onsubmit = (e) => { e.preventDefault(); submitTask(f.dataset.submit); }));
    app.querySelectorAll("[data-dl]").forEach((b) => (b.onclick = () => downloadFile(b.dataset.dl, b.dataset.name)));

    // 분임
    if ($("postForm")) $("postForm").onsubmit = async (e) => {
      e.preventDefault();
      const body = $("postBody").value.trim();
      if (!body) return;
      await Store.set("posts", { group: me.group, studentId: me.id, name: me.name, dept: me.dept, body, createdAt: Date.now() });
      $("postBody").value = "";
      document.activeElement && document.activeElement.blur();
      render(true);
    };
    app.querySelectorAll("form[data-cmt]").forEach((f) => (f.onsubmit = async (e) => {
      e.preventDefault();
      const inp = $("cm_" + f.dataset.cmt), body = inp.value.trim();
      if (!body) return;
      await Store.set("comments", { postId: f.dataset.cmt, group: me.group, studentId: me.id, name: me.name, body, createdAt: Date.now() });
      const again = $("cm_" + f.dataset.cmt); if (again) again.value = "";
      document.activeElement && document.activeElement.blur();
      render(true);
    }));
    app.querySelectorAll("[data-delpost]").forEach((b) => (b.onclick = async () => {
      if (!confirm("글을 삭제할까요?")) return;
      const id = b.dataset.delpost;
      await Store.delMany("comments", S.comments.filter((c) => c.postId === id).map((c) => c.id));
      await Store.del("posts", id);
    }));
    app.querySelectorAll("[data-delcmt]").forEach((b) => (b.onclick = () => Store.del("comments", b.dataset.delcmt)));
  }

  async function openNotice(id) {
    noticeOpen = id;
    if (tab !== "notice") { tab = "notice"; history.replaceState(null, "", "#notice"); }
    if (!(history.state && history.state.sub)) history.pushState({ sub: "notice" }, "", "#notice");
    render(true);
    window.scrollTo(0, 0);
    if (!isRead(id)) {
      try { await Store.set("reads", { id: `${id}_${me.id}`, noticeId: id, studentId: me.id, at: Date.now() }); } catch (e) { console.warn(e); }
    }
  }

  async function submitTask(aid) {
    const a = S.assignments.find((x) => x.id === aid);
    const tx = document.getElementById("tx_" + aid), fl = document.getElementById("fl_" + aid);
    const text = tx.value.trim(), file = fl.files[0];
    const max = (U.cfg.maxFileMB || 10) * 1024 * 1024;
    if (!text && !file) return U.toast("내용을 쓰거나 파일을 선택하세요.", "err");
    if (file && file.size > max) return U.toast(`파일이 너무 큽니다 (${U.size(file.size)}). ${U.cfg.maxFileMB || 10}MB 이하로 올려 주세요.`, "err");
    const old = mySub(aid);
    if (old && !confirm("이미 제출한 내용을 새 내용으로 바꿉니다. 계속할까요?")) return;
    const btn = fl.form.querySelector("button[type=submit]");
    btn.disabled = true; btn.textContent = "올리는 중…";
    try {
      let fileMeta = {};
      if (file) {
        const fileId = await Store.putFile(file, { name: file.name, studentId: me.id, assignmentId: aid });
        fileMeta = { fileId, fileName: file.name, fileSize: file.size };
      }
      const late = !!(a && a.due && new Date(a.due) < new Date());
      await Store.set("submissions", { id: `${aid}_${me.id}`, assignmentId: aid, studentId: me.id, name: me.name, dept: me.dept, text, ...(file ? fileMeta : { fileId: "", fileName: "", fileSize: 0 }), submittedAt: Date.now(), late });
      if (old && old.fileId && old.fileId !== fileMeta.fileId) Store.delFile(old.fileId);
      fl.value = ""; redoOpen[aid] = false;
      const t2 = document.getElementById("tx_" + aid); if (t2) t2.value = "";
      U.toast("제출했습니다.", "ok");
      render(true);
    } catch (e) {
      U.toast("제출하지 못했습니다. " + U.errMsg(e, ""), "err");
      btn.disabled = false; btn.textContent = "제출하기";
    }
  }

  async function downloadFile(id, name) {
    try {
      const b = await Store.getFile(id);
      if (!b) return U.toast("파일을 찾을 수 없습니다.", "err");
      U.download(name || "file", b);
    } catch (e) { U.toast("내려받지 못했습니다. " + U.errMsg(e, ""), "err"); }
  }

  /* 시작: 저장된 로그인 + 이 기기가 본인으로 등록되어 있으면 바로, 아니면 확인 번호로 로그인 */
  let st0 = null;
  if (me && (await isBound(me.id))) st0 = await loadMe(me.id).catch(() => null);
  if (st0) start();
  else if (me) { const was = me; me = null; renderLogin("이 기기에서 다시 확인이 필요합니다. 확인 번호를 입력해 주세요.", "login", { name: was.name, dept: was.dept }); }
  else {
    const upId = localStorage.getItem(UPKEY);
    const sg = upId ? await Store.get("signups", upId).catch(() => null) : null;
    sg ? renderPending(sg) : renderLogin();
  }
})();
