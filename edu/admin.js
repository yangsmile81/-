/* 관리자 화면 */
(async function () {
  const C = U.cohort();
  const COLS = ["settings", "students", "attendance", "requests", "notices", "reads", "assignments", "submissions", "posts", "comments", "signups", "checks", "surveys", "surveyLogs", "lessons", "keys", "pins", "pinset", "members", "contacts"];
  const S = {};
  COLS.forEach((c) => (S[c] = []));
  const app = document.getElementById("app");
  const esc = U.esc;
  const $ = (id) => document.getElementById(id);
  let pplQ = "", pplSt = "전체", pplPin = "전체", pplTest = "포함", pplGrp = "전체";
  let noticeFresh = false, tab = "dash", attDate = null, reqFilter = "대기", editNotice = null, boardGroup = 0, pending = false, rafId = 0, started = false;

  const setting = () => S.settings.find((x) => x.id === "main") || {};
  const courseTitle = () => setting().title || `${U.cfg.appTitle} ${C}기`;
  const studentsSorted = () => S.students.slice().sort(U.byGroupName);
  const groupMax = () => Math.max(0, ...S.students.map((s) => s.group || 0));
  function days() {
    const d = U.eduDays(setting());
    if (d.length) return d;
    return [...new Set(S.attendance.map((a) => a.date))].sort();
  }
  const att = (d, sid) => S.attendance.find((a) => a.id === `${d}_${sid}`);
  const approved = (d, sid, type) => S.requests.find((r) => r.studentId === sid && U.reqOn(r, d) && r.type === type && r.status === "승인");
  const stat = (d, sid) => U.judge(d, { st: setting(), att: att(d, sid), checks: S.checks.filter((c) => c.date === d && c.studentId === sid),
    leaves: S.requests.filter((r) => r.studentId === sid && r.date === d && r.type === "이석" && r.status === "승인"), absent: approved(d, sid, "결석") });
  const studentById = (id) => S.students.find((s) => s.id === id) || {};
  /* 과목별 출석: 한 사람의 하루(수업별 상태·참여 시간) */
  const dayA = (d, sid) => U.dayAtt(d, { st: setting(), lessons: S.lessons, checks: S.checks.filter((c) => c.date === d && c.studentId === sid),
    leaves: S.requests.filter((r) => r.studentId === sid && r.date === d && r.type === "이석" && r.status === "승인"), absent: !!approved(d, sid, "결석") });
  /* 통계·실적 대상: 테스트 교육생 제외. ssOn(d): 그날이 교육 대상 기간인 사람 */
  const SS = () => S.students.filter((s) => !s.test);
  const ssOn = (d) => SS().filter((s) => U.inRange(s, d));
  const validReq = (r) => r.status !== "취소"; // 취소된 신청은 내역에만 남기고 건수에서 뺀다

  try {
    await Store.init(C, { role: "admin" });
  } catch (e) {
    app.innerHTML = `<div class="login-box"><div class="card"><h3>연결 오류</h3><p>${esc(U.errMsg(e, "서버에 연결하지 못했습니다."))}</p><button class="btn mt" onclick="location.reload()">다시 시도</button></div></div>`;
    return;
  }

  /* ---------- 로그인 ---------- */
  const REM = "ftc-edu-admin-remember";
  function renderLogin(msg) {
    const fb = Store.mode === "firebase";
    let rem = {};
    try { rem = JSON.parse(localStorage.getItem(REM) || "{}"); } catch (e) {}
    const keep = rem.keep !== false;
    app.innerHTML = `
      ${banner()}
      <div class="login-box">
        ${U.orgBrand("org-brand")}<div class="logo-line"><div class="k">신규자교육 관리자</div><div class="muted">${esc(C)}기</div></div>
        <form class="card" id="lg" method="post" action="#" autocomplete="on">
          ${fb ? `<label for="lgEmail">관리자 이메일</label><input id="lgEmail" name="email" type="email" class="field" required autocomplete="username" value="${esc(rem.email || "")}">` : ""}
          <label for="lgPw">비밀번호</label><input id="lgPw" name="password" type="password" class="field" required autocomplete="current-password">
          <label class="check mt"><input type="checkbox" id="lgKeep" ${keep ? "checked" : ""}><span>로그인 정보 저장<span class="muted">${fb ? "이메일을 기억하고, " : ""}로그아웃할 때까지 로그인을 유지합니다</span></span></label>
          ${msg ? `<p class="small" style="color:var(--bad)">${esc(msg)}</p>` : ""}
          <button class="btn big mt" type="submit">로그인</button>
          <button type="button" class="btn line mt" id="btnPwReset" style="width:100%">비밀번호 재설정</button>
          <p class="small muted mt">비밀번호는 앱에 저장하지 않습니다. 휴대폰·브라우저가 "비밀번호를 저장할까요?"라고 물으면 저장을 누르면 다음부터 자동으로 채워집니다.</p>
          ${fb ? "" : `<p class="small muted mt">체험 모드 비밀번호는 config.js 의 demoAdminPassword 값입니다(처음 값: admin).</p>`}
        </form>
        <p class="small muted" style="text-align:center"><a href="${U.studentUrl(C)}">교육생 화면</a></p>
        ${U.manualFoot("admin")}
      </div>`;
    $("lg").onsubmit = async (e) => {
      e.preventDefault();
      const k = $("lgKeep").checked;
      try {
        await Store.adminLogin(fb ? $("lgEmail").value.trim() : null, $("lgPw").value, k);
        localStorage.setItem(REM, JSON.stringify(k ? { keep: true, email: fb ? $("lgEmail").value.trim() : "" } : { keep: false }));
        start();
      }
      catch (er) { renderLogin(fb ? U.errMsg(er, "로그인하지 못했습니다.") : er.message); }
    };
    $("btnPwReset").onclick = () => renderPwReset(fb ? $("lgEmail").value.trim() : "");
  }
  /* 비밀번호 재설정: 관리자 이메일로 Firebase 재설정 링크를 보냄 → 메일의 링크에서 새 비밀번호를 정함 */
  function renderPwReset(email, msg, sent) {
    const fb = Store.mode === "firebase";
    app.innerHTML = `
      ${banner()}
      <div class="login-box">
        ${U.orgBrand("org-brand")}<div class="logo-line"><div class="k">신규자교육 관리자</div><div class="muted">${esc(C)}기</div></div>
        <form class="card" id="pr" novalidate>
          <h3>관리자 비밀번호 재설정</h3>
          ${fb ? `<p class="small">관리자 이메일을 넣고 <b>재설정 메일 보내기</b>를 누르면, 그 메일함으로 <b>비밀번호 재설정 링크</b>가 갑니다. 링크를 열어 새 비밀번호를 정한 뒤 다시 로그인하세요.</p>
          <label for="prEmail">관리자 이메일</label><input id="prEmail" type="email" class="field" required autocomplete="username" value="${esc(email || "")}">` :
          `<p class="small">체험 모드 비밀번호는 <b>config.js</b> 의 <b>demoAdminPassword</b> 값입니다(처음 값: admin). 바꾸려면 그 값을 고치세요. 실제(운영) 앱에서는 이 화면에서 관리자 이메일로 재설정 메일을 받습니다.</p>`}
          ${sent ? `<div class="card hl small"><b>${esc(sent)}</b>(으)로 재설정 메일을 보냈습니다(등록된 관리자 주소일 때). 몇 분 안에 오지 않으면 <b>스팸함</b>을 확인하세요. 링크는 한 번만, 정해진 시간 안에만 쓸 수 있습니다.</div>` : ""}
          ${msg ? `<p class="small" style="color:var(--bad)">${esc(msg)}</p>` : ""}
          ${fb ? `<button class="btn big mt" type="submit">${sent ? "다시 보내기" : "재설정 메일 보내기"}</button>` : ""}
          <button type="button" class="btn ghost sm mt" id="prBack">${IC("chevron-left")} 로그인으로</button>
        </form>
        ${U.manualFoot("admin")}
      </div>`;
    $("prBack").onclick = () => renderLogin();
    $("pr").onsubmit = async (e) => {
      e.preventDefault();
      if (!fb) return;
      const em = $("prEmail").value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return renderPwReset(em, "관리자 이메일을 정확히 넣어 주세요.");
      const b = e.target.querySelector("button[type=submit]"); b.disabled = true; b.textContent = "보내는 중…";
      try { await Store.adminResetPassword(em); renderPwReset(em, "", em); }
      catch (er) { renderPwReset(em, er && er.code === "auth/too-many-requests" ? "요청이 너무 많습니다. 잠시 후 다시 해 주세요." : er && er.code === "auth/user-not-found" ? "등록된 관리자 이메일이 아닙니다." : U.errMsg(er, "재설정 메일을 보내지 못했습니다.")); }
    };
  }
  function banner() {
    return Store.mode === "demo" ? `<div class="mode-banner">체험 모드: 자료가 이 브라우저에만 저장됩니다.</div>` : "";
  }

  /* ---------- 시작 ---------- */
  function start() {
    if (started) return;
    started = true;
    const got = new Set();
    COLS.forEach((col) => Store.subscribe(col, (list) => {
      if (col === "signups") { S.resets = list.filter((r) => r.kind === "reset"); list = list.filter((r) => r.kind !== "reset"); } // 번호 재설정 요청은 가입 신청과 따로
      S[col] = list; got.add(col); if (got.has("students") && got.has("keys")) queueKeySync(); schedule(); }));
    app.addEventListener("focusout", () => pending && setTimeout(schedule, 150));
    document.addEventListener("visibilitychange", () => { if (!document.hidden) schedule(); });
    app.addEventListener("change", () => pending && setTimeout(schedule, 150));
    tab = (location.hash || "#dash").slice(1) || "dash";
    window.addEventListener("hashchange", () => { tab = (location.hash || "#dash").slice(1); render(true); });
    render(true);
  }
  function schedule() { clearTimeout(rafId); rafId = setTimeout(() => render(), 40); }
  function busy() {
    const a = document.activeElement;
    return (a && app.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !["button", "checkbox", "radio"].includes(a.type)) || U.hasPendingFile(app);
  }


  /* 메뉴 5개: 많이 쓰는 순서 — 홈 / 출석 / 이석·결석 / 설문·공지 / 더보기(교육생·시간표·통계·설정). 휴대폰은 아래 탭, 큰 화면은 왼쪽 메뉴 */
  const SECS = [
    ["home", "house", "홈", ["dash"]],
    ["att", "circle-check", "출석", ["att", "qr"]],
    ["req", "clock", "이석·결석", ["req"]],
    ["svy", "clipboard-list", "설문·공지", ["survey", "notice", "task", "board"]],
    ["more", "menu", "더보기", ["more", "signup", "people", "roster", "tt", "stats", "report", "setting"]],
  ];
  const SUBNAME = { dash: "홈", att: "출석부", qr: "출석 QR", req: "이석·결석", people: "명단", signup: "가입 승인", roster: "분임", notice: "공지", task: "과제", survey: "설문", board: "분임 게시판", more: "더보기", tt: "수업시간표", stats: "통계", report: "실적 다운로드", setting: "설정" };
  const secOf = (k) => SECS.find((s) => s[3].includes(k)) || SECS[0];
  const IC = (n, c) => (window.ICON ? window.ICON(n, c) : "");
  function render(force) {
    if (!force && busy()) { pending = true; return; }
    pending = false;
    const waiting = S.requests.filter((r) => r.status === "대기").length;
    const sgWait = S.signups.filter((r) => r.status === "대기").length;
    const rsWait = (S.resets || []).filter((r) => r.status === "대기").length;
    document.title = (waiting + sgWait + rsWait ? `(${waiting + sgWait + rsWait}) ` : "") + "관리자 · " + courseTitle();
    const views = { dash: vDash, signup: vSignup, people: vPeople, roster: vRoster, att: vAtt, qr: vQr, req: vReq, notice: vNotice, task: vTask, tt: vTT, survey: vSurvey, board: vBoard, stats: vStats, report: vReport, setting: vSetting, more: vMore };
    if (!views[tab]) tab = "dash";
    const body = views[tab]();
    const sec = secOf(tab);
    const cnt = { req: waiting, signup: sgWait, people: rsWait };
    const secCnt = (s) => s[3].reduce((a, k) => a + (cnt[k] || 0), 0);
    const cntTag = (n) => (n ? `<span class="cnt">${n}</span>` : "");
    /* 섹션 안 작은 탭(출석부·출석 QR·이석·결석 등). 더보기 안 화면은 탭 없이 ‹ 더보기 */
    const subs = sec[0] === "more" || sec[3].length < 2 ? "" : `<div class="subtabs">${sec[3].map((k) => `<button data-tab="${k}" class="${tab === k ? "on" : ""}">${SUBNAME[k]}${cntTag(cnt[k])}</button>`).join("")}</div>`;
    const backTo = tab === "dash" ? "" : sec[0] === "more" && tab !== "more" ? "more" : "dash";
    U.keepInputs(app, () => {
      app.innerHTML = `
        ${U.orgBrand("brandbar")}<div class="topbar">${backTo ? `<button class="back-btn" id="btnTopBack" aria-label="뒤로 가기" title="뒤로">${IC("chevron-left")}</button>` : ""}${U.orgBrand("tb-brand")}<div class="title grow">${esc(courseTitle())}<div class="who">관리자 · ${esc(C)}기${tab !== "dash" ? ` · ${esc(SUBNAME[tab])}` : ""}</div></div>
          <button class="btn sm accent" id="btnQrFull" title="출석 QR(오늘·만능·수업별)을 골라 화면 가득 띄웁니다">${IC("qr-code")} QR 띄우기</button></div>
        ${banner()}
        <div class="a-layout">
          <nav class="a-side" aria-label="관리자 메뉴">
            <div class="coh">${esc(C)}기${Store.mode === "demo" ? " · 체험" : ""}</div>
            ${SECS.map((s) => `<button class="sec${s === sec ? " on" : ""}" data-tab="${s[3][0]}">${IC(s[1])}${s[2]}${s[3].length > 1 ? "" : cntTag(secCnt(s))}</button>
              ${s[3].length > 1 ? s[3].filter((k) => k !== "more").map((k) => `<button class="sub${tab === k ? " on" : ""}" data-tab="${k}">${SUBNAME[k]}${cntTag(cnt[k])}</button>`).join("") : ""}`).join("")}
          </nav>
          <main class="a-main">${subs}${body}${tab === "more" ? U.manualFoot("admin") : ""}</main>
        </div>
        <nav class="tabbar a-tabbar">${SECS.map((s) => `<button data-tab="${s[3][0]}" class="${s === sec ? "on" : ""}" aria-label="${s[2]}">${IC(s[1])}${s[2]}${cntTag(secCnt(s))}</button>`).join("")}</nav>`;
    });
    bindCommon();
    const bk = document.getElementById("btnTopBack");
    if (bk) bk.onclick = () => { location.hash = backTo; };
    const qf = document.getElementById("btnQrFull"); if (qf) qf.onclick = showAllQrFull;
    ({ dash: bDash, signup: bSignup, people: bPeople, roster: bRoster, att: bAtt, qr: bQr, req: bReq, notice: bNotice, task: bTask, tt: bTT, survey: bSurvey, board: bBoard, stats: bStats, report: bReport, setting: bSetting, more: bMore }[tab] || bDash)();
  }
  /* 더보기: 교육생(가입 승인·명단·분임) · 가끔 쓰는 메뉴 · 교육생 화면 · 로그아웃 */
  function vMore() {
    const item = (go, ic, label, sub, attr = "", n = 0) => `<a class="more-item" ${go ? `href="#${go}"` : attr}>${IC(ic)}<span class="grow"><b>${label}</b><br><span class="small muted">${sub}</span></span>${n ? `<span class="badge bad">${n}</span>` : ""}${IC("chevron-right")}</a>`;
    const sgW = S.signups.filter((r) => r.status === "대기").length, rsW = (S.resets || []).filter((r) => r.status === "대기").length;
    return `<h2>더보기</h2>
      <div class="card"><h3>교육생</h3>
        ${item("signup", "user-plus", "가입 승인", sgW ? `대기 ${sgW}명` : "대기 중인 신청이 없습니다", "", sgW)}
        ${item("people", "users", "명단", rsW ? `번호 재설정 요청 ${rsW}건` : "가입 상태·확인 번호·엑셀", "", rsW)}
        ${item("roster", "puzzle", "분임", "분임 자동 배정·명단 고치기")}
      </div>
      <div class="card"><h3>교육 관리</h3>
        ${item("tt", "calendar-days", "수업시간표", "교육일·수업·교시 시간")}
        ${item("stats", "chart-column", "통계", "출석·설문·과제 한눈에")}
        ${item("report", "file-down", "실적 다운로드", "엑셀(CSV)로 내려받기")}
        ${item("setting", "settings", "설정", "교육 제목·교육일·QR·자료 관리")}
      </div>
      <div class="card">
        ${item("", "external-link", "교육생 화면 열기", "새 창으로 교육생 앱을 엽니다", `href="${U.studentUrl(C)}" target="_blank" rel="noopener"`)}
        ${item("", "log-out", "로그아웃", "공용 PC라면 꼭 로그아웃하세요", `href="#more" id="btnOut"`)}
      </div>`;
  }
  function bMore() {}
  function bindCommon() {
    app.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { location.hash = b.dataset.tab; }));
    if ($("btnOut")) $("btnOut").onclick = async (e) => { e.preventDefault(); if (!confirm("로그아웃할까요?")) return; await Store.adminLogout(); location.reload(); };
    app.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => { location.hash = b.dataset.go; }));
    app.querySelectorAll("[data-qrfull]").forEach((b) => (b.onclick = showAllQrFull));
  }

  /* ================= 현황 ================= */
  function vDash() {
    const t = U.today();
    const ds = days();
    const d = ds.includes(t) ? t : ds.filter((x) => x <= t).pop() || ds[0] || t;
    const tgt = ssOn(d), n = tgt.length, nAll = SS().length;
    const dLabel = d === t ? "(오늘)" : d < t ? `(마지막 교육일${ds.length && t > ds[ds.length - 1] ? " · 교육 종료" : ""})` : "(첫 교육일 · 교육 시작 전)";
    const L0 = U.attLessons(setting(), S.lessons, d);
    const DA = tgt.map((s) => ({ s, x: dayA(d, s.id) }));
    const missing = DA.filter((o) => o.x.rows.some((r) => r.st === "결석")).map((o) => o.s);
    const lc = (lid, st) => DA.filter((o) => (o.x.rows.find((r) => r.l.id === lid) || {}).st === st).length;
    const partAll = DA.reduce((a, o) => a + o.x.part, 0), totAll = DA.reduce((a, o) => a + o.x.pastTotal, 0);
    const waiting = S.requests.filter((r) => r.status === "대기").sort((a, b) => a.createdAt - b.createdAt);
    const notices = S.notices.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
    const tasks = S.assignments.slice().sort((a, b) => b.createdAt - a.createdAt);
    /* 처리할 일(시안): 숫자와 [처리 ›]로 해당 화면에 바로 간다 */
    const ss = SS();
    const readSet = new Set(S.reads.map((r) => r.id)), subSet = new Set(S.submissions.map((r) => r.id));
    const unread = S.notices.reduce((a, nt) => a + ss.filter((s) => !readSet.has(`${nt.id}_${s.id}`)).length, 0);
    const unsub = S.assignments.reduce((a, as) => a + ss.filter((s) => !subSet.has(`${as.id}_${s.id}`)).length, 0);
    const svd = svItems().filter((x) => x.date === d);
    svd.forEach((x) => x.sv && loadSvResp(x.sv));
    const svMiss = svd.reduce((a, x) => a + tgt.filter((s) => !x.done(s)).length, 0);
    /* 처리할 일: 할 것이 있는 것만 한 줄씩 */
    const rsW = (S.resets || []).filter((r) => r.status === "대기").length;
    /* 하루 업무 순서 ① 출석 체크 → ② 이석·결석 확인 → ③ 설문은 위 카드에서, 나머지는 '그 밖의 할 일' */
    const sgW = S.signups.filter((r) => r.status === "대기").length;
    const todo = [
      ["user-plus", "가입 승인 대기", sgW, "명", "signup"],
      ["key-round", "번호 재설정 요청", rsW, "건", "people"],
    ].filter((x) => x[2]);
    /* 공지·과제는 관리자가 처리할 일이 아니라 교육생 상태 → 빨간 숫자 대신 확인률·제출률(회색) */
    const nTot = S.notices.length * ss.length, aTot = S.assignments.length * ss.length;
    const rates = [
      S.notices.length ? ["megaphone", "공지 확인률", `${U.pctTxt(U.pct(nTot - unread, nTot))} (${nTot - unread}/${nTot})`, "notice"] : null,
      S.assignments.length ? ["file-text", "과제 제출률", `${U.pctTxt(U.pct(aTot - unsub, aTot))} (${aTot - unsub}/${aTot})`, "task"] : null,
    ].filter(Boolean);
    const cq = ds.includes(t) ? U.lessonFor(setting(), S.lessons, t) : null;
    const isDay = ds.includes(t);
    const inN = cq ? lc(cq.l.id, "출석") + lc(cq.l.id, "지각") : 0;
    const absN = d <= t ? missing.length : 0;
    const svTot = svd.length * n, svDone = svTot - svMiss;
    /* 단계 한 칸: 번호 · 제목 · 지금 상태 · 바로 가는 버튼 */
    const step = (no, ic, title, done, html, btns) => `<div class="flow-step ${done ? "done" : ""}">
        <div class="fs-no">${done ? IC("check") : no}</div>
        <div class="fs-body"><div class="fs-t">${IC(ic)} <b>${title}</b></div>${html}<div class="fs-act">${btns}</div></div></div>`;
    const s1 = step(1, "circle-check", "출석 체크", isDay && !cq && !absN,
      `<p class="small">${!isDay ? "오늘은 교육일이 아닙니다." : cq ? `지금 <b>${esc(U.periodLabel(cq.l))} ${esc(cq.l.title)}</b> · ${cq.late ? "지각 시간" : "출석 시간"} · 찍은 사람 <b>${inN}/${n}명</b>` : "지금은 출석 시간인 수업이 없습니다."}${absN ? ` · <b style="color:var(--bad)">결석 수업이 있는 교육생 ${absN}명</b>` : ""}</p>
       <p class="small muted">시작 10분 후까지 출석 · 30분 후까지 지각 · 그 뒤는 결석</p>`,
      `<button class="btn sm" data-qrfull="1">${IC("maximize")} QR 띄우기</button><button class="btn line sm" data-go="att">출석부</button>`);
    const s2 = step(2, "clock", "이석·결석 확인", !waiting.length,
      waiting.length ? `<div class="fs-list">${waiting.slice(0, 3).map((r) => `<div class="fs-item"><span><span class="badge type">${esc(r.type)}</span> <b>${esc(r.name)}</b> <span class="small muted">${esc(U.reqWhen(r))}</span></span><span class="row"><button class="btn danger-line sm" data-no="${r.id}">반려</button><button class="btn sm" data-ok="${r.id}">승인</button></span></div>`).join("")}</div>${waiting.length > 3 ? `<p class="small muted">외 ${waiting.length - 3}건</p>` : ""}` : `<p class="small muted">승인 대기 중인 신청이 없습니다.</p>`,
      `<button class="btn line sm" data-go="req">${waiting.length ? `신청 ${waiting.length}건 모두 보기` : "신청 내역"}</button>`);
    const s3 = step(3, "clipboard-list", "설문", svd.length && !svMiss,
      svd.length ? `<p class="small">${d === t ? "오늘" : U.fmtMD(d)} 설문 ${svd.length}개 · 응답 <b>${svDone}/${svTot}</b>${svMiss ? ` · <b style="color:var(--bad)">미응답 ${svMiss}</b>` : " · 모두 응답"}</p>` : `<p class="small muted">${d === t ? "오늘" : "이 날"} 설문이 없습니다.</p>`,
      `<button class="btn line sm" data-go="survey">설문 관리</button>`);
    /* 실시간 업무 지표: 출석 n/N · 미처리 건수 · 설문 응답률 · 결석 */
    const presentAny = DA.filter((o) => o.x.rows.some((r) => r.c)).length;
    const pendAll = waiting.length + sgW + rsW;
    const kpi = (v, label, sub, tone, go) => `<button class="stat kpi-btn ${tone || ""}" data-go="${go}"><b>${v}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ""}</button>`;
    const dayBadge = d === t ? U.badge("진행 중", "오늘") : d < t ? U.badge("마감", "마지막 교육일") : U.badge("예정", "교육 시작 전");
    return `<div class="page-h"><h2>${U.fmtDay(t)}</h2>${isDay ? U.badge("진행 중", "교육일") : U.badge("예정", "교육일 아님")}</div>
      <div class="kpi dash-kpi mb">
        ${kpi(isDay ? (cq ? `${inN}<small>/${n}</small>` : `${presentAny}<small>/${n}</small>`) : "-", cq ? "지금 수업 출석" : "오늘 출석(한 번 이상)", cq ? `${esc(U.periodLabel(cq.l))} ${esc(cq.l.title)}` : isDay ? "QR 기록 기준" : "오늘은 교육일이 아닙니다", "", "att")}
        ${kpi(pendAll, "미처리 건수", `이석·결석 ${waiting.length} · 가입 ${sgW} · 번호 ${rsW}`, pendAll ? "warn" : "", waiting.length ? "req" : sgW ? "signup" : rsW ? "people" : "req")}
        ${kpi(svTot ? U.pctTxt(U.pct(svDone, svTot)) : "-", "설문 응답률", svTot ? `${svDone}/${svTot} 응답` : "설문 없음", svMiss ? "warn" : "", "survey")}
        ${kpi(absN, "결석 수업 있는 교육생", d === t ? "오늘 지난 수업 기준" : U.fmtMD(d), absN ? "bad" : "", "att")}
      </div>
      <div class="dash-grid"><div>
      <div class="card"><div class="card-title"><h3>오늘 할 일</h3>${[!(isDay && !cq && !absN), waiting.length, svd.length && svMiss].filter(Boolean).length ? "" : U.badge("완료", "모두 완료")}</div><div class="flow">${s1}${s2}${s3}</div></div>
      </div><div>
      <div class="card"><h3>그 밖의 할 일</h3>
        ${todo.length ? `<div class="do-list">${todo.map(([ic, nm, v, unit, go]) => `<button class="do-row" data-go="${go}"><span class="row">${IC(ic)} ${nm}</span><span class="row"><b class="n">${v}${unit}</b>${IC("chevron-right")}</span></button>`).join("")}</div>` : `<p class="all-done">${IC("check")} 처리할 일이 없습니다.</p>`}
        ${rates.length ? `<div class="do-list">${rates.map(([ic, nm, v, go]) => `<button class="do-row" data-go="${go}"><span class="row">${IC(ic)} ${nm}</span><span class="row"><span class="n soft">${v}</span>${IC("chevron-right")}</span></button>`).join("")}</div>` : ""}
      </div>
      </div></div>
      <div class="card"><div class="card-title"><h3 class="row">${d === t ? "오늘 출석" : `${U.fmtDay(d)} 출석`} ${dayBadge}</h3><button class="btn line sm" data-go="att">출석부</button></div>
        <div class="stats">
          <div class="stat"><b>${n}</b><span>대상 교육생</span></div>
          <div class="stat"><b>${L0.length}</b><span>수업</span></div>
          <div class="stat"><b>${U.pctTxt(U.pct(partAll, totAll))}</b><span>참여율(지난 수업)</span></div>
          <div class="stat"><b>${missing.length}</b><span>결석 수업 있는 교육생</span></div>
        </div>
        ${missing.length && n ? `<p class="small mt"><b>결석 수업이 있는 교육생:</b> ${missing.sort(U.byGroupName).map((s) => esc(s.name)).join(", ")}</p>` : ""}
        ${L0.length ? `<div class="tbl-wrap mt"><table><thead><tr><th>교시</th><th>수업</th><th>시간</th><th class="num">출석</th><th class="num">지각</th><th class="num">이석·공결</th><th class="num">결석</th></tr></thead><tbody>
          ${L0.map((x) => `<tr><td>${esc(U.periodLabel(x.l))}</td><td>${esc(x.l.title)}</td><td class="small">${x.from}~${x.to}</td><td class="num">${lc(x.l.id, "출석")}/${n}</td><td class="num">${lc(x.l.id, "지각")}</td><td class="num">${lc(x.l.id, "이석") + lc(x.l.id, "공결")}</td><td class="num">${lc(x.l.id, "결석") ? `<b style="color:var(--bad)">${lc(x.l.id, "결석")}</b>` : 0}</td></tr>`).join("")}</tbody></table></div>` : `<p class="small muted mt">이 날 시간표에 수업이 없습니다.</p>`}
        <p class="small muted">교육일 ${ds.length}일${S.students.length !== nAll ? ` · 테스트 교육생 ${S.students.length - nAll}명은 집계에서 뺌` : ""}${nAll !== n ? ` · 이날 대상이 아닌 ${nAll - n}명 제외` : ""}</p>
      </div>
      ${S.students.length ? "" : `<div class="card hl"><b>시작하기</b><ol class="small"><li>더보기 &gt; 설정에서 교육 제목·교육일을, 더보기 &gt; 수업시간표에서 수업과 교시 시간을 넣고, 출석 &gt; 출석 QR에서 날짜별·수업별 QR을 출력하거나 화면에 띄웁니다.</li><li>교육생에게 교육생 화면 주소를 안내하면 교육생이 가입 신청(이름·소속과·직급)을 합니다. 더보기 &gt; 가입 승인에서 승인하세요.</li><li>더보기 &gt; 분임에서 분임을 자동 배정합니다.</li></ol></div>`}`;
  }
  function bDash() {
    app.querySelectorAll(".flow [data-ok]").forEach((b) => (b.onclick = () => decide(b.dataset.ok, "승인")));
    app.querySelectorAll(".flow [data-no]").forEach((b) => (b.onclick = () => decide(b.dataset.no, "반려")));
  }

  /* ================= 가입 승인 ================= */
  let sgFilter = "대기";
  let sgQ = "";
  function vSignup() {
    const all = S.signups.slice().sort((a, b) => b.createdAt - a.createdAt);
    const q = U.norm(sgQ || "");
    const list = (sgFilter === "전체" ? all : all.filter((r) => r.status === sgFilter)).filter((r) => !q || U.norm(r.name + r.dept).includes(q));
    const c = (k) => all.filter((r) => r.status === k).length;
    const dup = (r) => S.students.some((s) => U.norm(s.name) === U.norm(r.name) && U.norm(s.dept) === U.norm(r.dept));
    return `<h2>가입 승인</h2>
      <div class="card">
        <p class="small muted">교육생이 교육생 화면에서 <b>이름·소속과·직급</b>으로 가입을 신청하면 여기에 올라옵니다. 승인하면 교육생 명단에 들어가고 바로 앱을 쓸 수 있습니다.</p>
        <div class="row mb">${["대기", "승인", "반려", "전체"].map((k) => `<button class="btn sm ${sgFilter === k ? "" : "line"}" data-sf="${k}">${k} ${k === "전체" ? all.length : c(k)}</button>`).join("")}
          <input id="sgQ" type="search" placeholder="이름·소속과 검색" value="${esc(sgQ || "")}" style="width:170px">
          <span class="grow"></span>${c("대기") ? `<button class="btn line sm" id="sgPick">선택 승인</button><button class="btn green sm" id="sgAll">대기 ${c("대기")}명 일괄 승인</button>` : ""}</div>
        ${list.length ? `<div class="items">${list.map((r) => `<div class="item ${r.status === "대기" ? "wait" : ""}">
            <div class="item-main">
              <div>${r.status === "대기" ? `<input type="checkbox" data-sgc="${r.id}" aria-label="${esc(r.name)} 선택" style="width:20px;height:20px;vertical-align:middle;margin-right:6px">` : ""}<b>${esc(r.name)}</b> <span class="small">${esc(r.dept)}</span> <span class="small muted">${esc(r.grade || "")}</span>${r.status === "대기" && dup(r) ? ' <span class="badge warn">명단에 이미 있음</span>' : ""}</div>
              <div class="small muted">${U.fmtShort(r.createdAt)} 신청${r.adminMemo ? ` · 사유: ${esc(r.adminMemo)}` : ""}</div>
            </div>
            <div class="item-act">${U.badge(r.status)}${r.status === "대기" ? `<button class="btn green sm" data-sok="${r.id}">승인</button><button class="btn red sm" data-sno="${r.id}">반려</button>` : r.status === "반려" ? `<button class="btn ghost sm" data-sok="${r.id}">승인으로 변경</button>` : ""}</div>
          </div>`).join("")}</div>` : `<p class="empty">${sgFilter === "전체" ? "" : sgFilter + " "}가입 신청이 없습니다.</p>`}
      </div>`;
  }
  async function approveSignup(r) {
    let st = S.students.find((s) => U.norm(s.name) === U.norm(r.name) && U.norm(s.dept) === U.norm(r.dept));
    const ops = [];
    if (st) { st = { ...st, grade: st.grade || r.grade || "", salt: st.salt || r.salt || U.newSalt() }; }
    else st = { id: U.uid(), name: r.name.trim(), dept: r.dept.trim(), grade: r.grade || "", group: 0, createdAt: Date.now(), signupId: r.id, salt: r.salt || U.newSalt() };
    ops.push({ col: "students", v: st });
    ops.push({ col: "keys", v: { id: await U.keyId(C, st.name, st.dept), studentId: st.id, salt: st.salt } });
    /* 가입할 때 정한 확인 번호를 등록하고, 신청한 기기를 그 교육생으로 연결(이미 번호가 있으면 기존 번호 유지) */
    if (r.pinH && r.salt === st.salt && !S.pinset.some((x) => x.id === st.id)) {
      ops.push({ col: "pins", v: { id: st.id, h: r.pinH, at: Date.now() } }, { col: "pinset", v: { id: st.id, at: Date.now() } });
      if (r.uid) ops.push({ col: "members", v: { id: r.uid, studentId: st.id, h: r.pinH, at: Date.now(), by: "approve" } });
    }
    ops.push({ col: "signups", v: { ...r, status: "승인", studentId: st.id, decidedAt: Date.now() } });
    await Store.batch(ops);
    S.students = S.students.filter((s) => s.id !== st.id).concat(st);
  }
  /* 이름·소속과 색인(keys) 맞추기: 관리자가 명단을 고치거나 붙여넣으면 로그인 색인도 따라 바뀐다 */
  let keyTimer = 0, keyBusy = false;
  function queueKeySync() { clearTimeout(keyTimer); keyTimer = setTimeout(syncKeys, 800); }
  async function syncKeys() {
    if (keyBusy) return queueKeySync();
    keyBusy = true;
    try {
      const want = new Map(), dup = new Set(), ops = [];
      for (const s of S.students) {
        let s2 = s;
        if (!s.salt) { s2 = { ...s, salt: U.newSalt() }; ops.push({ col: "students", v: s2 }); }
        const k = await U.keyId(C, s.name, s.dept);
        if (want.has(k)) dup.add(k); else want.set(k, s2);
      }
      dup.forEach((k) => want.delete(k)); // 같은 이름·소속과가 둘이면 로그인으로 구별할 수 없으므로 색인을 만들지 않음
      want.forEach((s, k) => { const cur = S.keys.find((x) => x.id === k); if (!cur || cur.studentId !== s.id || cur.salt !== s.salt) ops.push({ col: "keys", v: { id: k, studentId: s.id, salt: s.salt } }); });
      S.keys.forEach((x) => { if (!want.has(x.id)) ops.push({ col: "keys", del: true, id: x.id }); });
      for (let i = 0; i < ops.length; i += 400) await Store.batch(ops.slice(i, i + 400));
    } catch (e) { console.warn("색인 동기화 실패", e); }
    keyBusy = false;
  }
  const pinOf = (sid) => S.pinset.some((x) => x.id === sid);
  async function resetPin(s) {
    const ops = [{ col: "pins", del: true, id: s.id }, { col: "pinset", del: true, id: s.id }, ...S.members.filter((m) => m.studentId === s.id).map((m) => ({ col: "members", del: true, id: m.id }))];
    await Store.batch(ops);
  }
  function bindPinReset() {
    app.querySelectorAll("[data-pinreset]").forEach((b) => (b.onclick = async () => {
      const s = studentById(b.dataset.pinreset);
      if (!confirm(`${s.name}(${s.dept})의 확인 번호를 초기화할까요?\n\n연결된 기기 ${S.members.filter((m) => m.studentId === s.id).length}대도 모두 끊깁니다. 교육생이 다음에 로그인할 때 새 번호를 정합니다.\n(초기화 직후에는 이름·소속과를 아는 사람이 먼저 번호를 정할 수 있으니, 교육생에게 바로 다시 로그인하도록 안내하세요.)`)) return;
      try { await resetPin(s); U.toast(`${s.name} 확인 번호를 초기화했습니다.`, "ok"); } catch (e) { U.toast("초기화하지 못했습니다. " + U.errMsg(e, ""), "err"); }
    }));
  }
  function bSignup() {
    app.querySelectorAll("[data-sf]").forEach((b) => (b.onclick = () => { sgFilter = b.dataset.sf; render(true); }));
    app.querySelectorAll("[data-sok]").forEach((b) => (b.onclick = async () => {
      const r = S.signups.find((x) => x.id === b.dataset.sok);
      b.disabled = true;
      await approveSignup(r);
      U.toast(`${r.name} 가입 승인`, "ok");
    }));
    app.querySelectorAll("[data-sno]").forEach((b) => (b.onclick = async () => {
      const r = S.signups.find((x) => x.id === b.dataset.sno);
      const m = prompt(`${r.name}(${r.dept}) 가입 신청을 반려합니다. 사유(교육생에게 보입니다)`, "");
      if (m == null) return;
      await Store.set("signups", { ...r, status: "반려", adminMemo: m.trim(), decidedAt: Date.now() });
      U.toast(`${r.name} 반려`);
    }));
    if ($("sgQ")) $("sgQ").oninput = (e) => { sgQ = e.target.value; clearTimeout(bSignup.qt); bSignup.qt = setTimeout(() => { render(true); const i = $("sgQ"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); };
    const bulk = (w) => {
      if (!w.length) return U.toast("승인할 신청을 선택하세요.", "err");
      const m = U.modal("가입 일괄 승인 확인", `
        <p><b>${esc(C)}기</b> 가입 신청 <b>${w.length}명</b>을 승인합니다.</p>
        <p class="small muted">승인하면 교육생 명단에 들어가고, 가입할 때 정한 확인 번호로 바로 앱을 쓸 수 있습니다. 명단에 같은 이름·소속과가 이미 있으면 새로 만들지 않고 그 사람으로 연결합니다.</p>
        <div class="tbl-wrap" style="max-height:40vh;overflow:auto"><table><thead><tr><th>이름</th><th>소속과</th><th>직급</th><th>신청일</th></tr></thead><tbody>${w.map((r) => `<tr><td>${esc(r.name)}</td><td>${esc(r.dept)}</td><td>${esc(r.grade || "")}</td><td class="small">${U.fmtShort(r.createdAt)}</td></tr>`).join("")}</tbody></table></div>
        <div class="row mt"><span class="grow"></span><button class="btn line" data-close>취소</button><button class="btn green" id="sgGo">${w.length}명 승인</button></div>`);
      $("sgGo").onclick = async () => {
        $("sgGo").disabled = true; $("sgGo").textContent = "승인 중…";
        let ok = 0;
        try { for (const r of w) { await approveSignup(r); ok++; } } catch (e) { U.toast(`${ok}명 승인 뒤 멈췄습니다. ` + U.errMsg(e, ""), "err"); }
        m.close(); if (ok === w.length) U.toast(`${ok}명 승인했습니다.`, "ok");
      };
    };
    if ($("sgAll")) $("sgAll").onclick = () => bulk(S.signups.filter((r) => r.status === "대기"));
    if ($("sgPick")) $("sgPick").onclick = () => bulk([...app.querySelectorAll("[data-sgc]:checked")].map((c) => S.signups.find((r) => r.id === c.dataset.sgc)).filter(Boolean));
  }

  /* ================= 교육생 명단(전체 보기) =================
     승인된 교육생 + 승인 전·반려된 가입 신청. 확인 번호 자체는 관리자도 볼 수 없고 설정 여부만 보인다. */
  function peopleRows() {
    const sgOf = (s) => S.signups.find((r) => r.studentId === s.id && r.status === "승인") || (s.signupId && S.signups.find((r) => r.id === s.signupId));
    const rows = studentsSorted().map((s) => {
      const sg = sgOf(s);
      return { kind: "s", id: s.id, name: s.name, dept: s.dept, grade: s.grade || "", group: s.group || 0, status: "승인",
        joined: (sg && sg.createdAt) || s.createdAt || 0, via: sg ? "가입 신청" : "명단 등록", pin: pinOf(s.id), dev: S.members.filter((m) => m.studentId === s.id).length, test: !!s.test, period: U.periodTxt(s) };
    });
    S.signups.filter((r) => r.status === "대기" || r.status === "반려").sort((a, b) => (a.status === b.status ? 0 : a.status === "대기" ? -1 : 1) || a.createdAt - b.createdAt)
      .forEach((r) => rows.push({ kind: "r", id: r.id, name: r.name, dept: r.dept, grade: r.grade || "", group: 0, status: r.status, joined: r.createdAt || 0, via: "가입 신청", pin: null, dev: 0, test: false, memo: r.adminMemo || "" }));
    return rows;
  }
  const pinTxt = (p) => (p.kind === "r" ? (p.status === "대기" ? "가입 때 정함" : "-") : p.pin ? `설정됨 (기기 ${p.dev})` : "미설정");
  function peopleFiltered() {
    const q = U.norm(pplQ);
    return peopleRows().filter((p) => (pplSt === "전체" || p.status === pplSt)
      && (pplPin === "전체" || (p.kind === "s" && (pplPin === "설정됨" ? p.pin : !p.pin)))
      && (pplTest === "포함" || (pplTest === "제외" ? !p.test : p.test))
      && (pplGrp === "전체" || String(p.group) === pplGrp)
      && (!q || U.norm(p.name + p.dept + p.grade).includes(q)));
  }
  function vPeople() {
    const all = peopleRows(), list = peopleFiltered();
    const c = (k) => all.filter((p) => p.status === k).length;
    const gs = [...new Set(all.filter((p) => p.kind === "s").map((p) => p.group))].sort((a, b) => a - b);
    const sel = (id, cur, opts) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    const rsList = (S.resets || []).filter((r) => r.status === "대기").sort((a, b) => a.createdAt - b.createdAt);
    const rsStu = (r) => S.students.find((s) => U.norm(s.name) === U.norm(r.name) && U.norm(s.dept) === U.norm(r.dept));
    return `<h2>교육생 명단</h2>
      ${rsList.length ? `<div class="card hl"><h3>번호 재설정 요청 ${rsList.length}건</h3>
        <p class="small muted">교육생이 확인 번호를 잊어 재설정을 요청했습니다. <b>본인이 요청한 것이 맞는지 확인</b>(전화·대면 등)한 뒤 승인하세요. 승인하면 기존 번호와 연결된 기기가 모두 지워지고, 요청한 기기에서 바로 새 번호를 정합니다.</p>
        <div class="list">${rsList.map((r) => { const s = rsStu(r); return `<div class="item"><div class="grow"><b>${esc(r.name)}</b> <span class="small muted">${esc(r.dept)}${s && s.grade ? " · " + esc(s.grade) : ""}</span>
            <div class="small muted">${U.fmtShort(r.createdAt)} 요청${s ? ` · 현재 ${esc(pinTxt({ kind: "s", pin: pinOf(s.id), dev: S.members.filter((m) => m.studentId === s.id).length }))}` : " · <b>명단에 없는 이름·소속과</b>"}</div></div>
          <div class="item-act">${s ? `<button class="btn green sm" data-rsok="${r.id}">승인(초기화)</button>` : ""}<button class="btn red sm" data-rsno="${r.id}">거절</button></div></div>`; }).join("")}</div></div>` : ""}
      <div class="card">
        <p class="small muted">승인된 교육생과 가입 신청(대기·반려)을 한 표로 봅니다. 확인 번호는 관리자도 볼 수 없고 <b>설정 여부</b>만 보입니다. 잊은 교육생은 [초기화]하면 다음 로그인 때 새로 정합니다.</p>
        <div class="row mb">${["전체", "승인", "대기", "반려"].map((k) => `<button class="btn sm ${pplSt === k ? "" : "line"}" data-pst="${k}">${k} ${k === "전체" ? all.length : c(k)}</button>`).join("")}
          <input id="pplQ" type="search" placeholder="이름·소속과 검색" value="${esc(pplQ)}" style="width:190px"></div>
        <div class="row mb small">
          <label class="inline">확인 번호 ${sel("pplPin", pplPin, [["전체", "전체"], ["설정됨", "설정됨"], ["미설정", "미설정"]])}</label>
          <label class="inline">테스트 교육생 ${sel("pplTest", pplTest, [["포함", "포함"], ["제외", "제외"], ["만", "테스트만"]])}</label>
          <label class="inline">분임 ${sel("pplGrp", pplGrp, [["전체", "전체"], ...gs.map((g) => [String(g), g ? `${g}분임` : "미배정"])])}</label>
          <span class="grow"></span><button class="btn line sm" id="pplXlsx" ${list.length ? "" : "disabled"}>엑셀 내려받기 (${list.length}명)</button></div>
        ${list.length ? `<div class="tbl-wrap"><table><thead><tr><th class="c">#</th><th>이름</th><th>소속과</th><th>직급</th><th>분임</th><th>가입 상태</th><th>가입일</th><th>확인 번호</th></tr></thead><tbody>
          ${list.map((p, i) => `<tr><td class="c">${i + 1}</td>
            <td><b>${esc(p.name)}</b>${p.test ? ' <span class="badge">테스트</span>' : ""}${p.period ? `<div class="small muted">대상 ${esc(p.period)}</div>` : ""}</td>
            <td>${esc(p.dept)}</td><td>${esc(p.grade)}</td>
            <td>${p.kind === "s" ? (p.group ? `${p.group}분임` : '<span class="muted">미배정</span>') : '<span class="muted">-</span>'}</td>
            <td>${U.badge(p.status)}${p.memo ? `<div class="small muted">사유: ${esc(p.memo)}</div>` : ""}</td>
            <td class="small" style="white-space:nowrap"><span title="${p.joined ? U.fmtDT(p.joined) : ""}">${p.joined ? U.fmtShort(p.joined).split(" ")[0] : "-"}</span><div class="muted">${p.via}</div></td>
            <td class="small" style="white-space:nowrap">${p.kind === "s" && !p.pin ? `<span class="muted">${pinTxt(p)}</span>` : esc(pinTxt(p))}${p.kind === "s" && p.pin ? `<div><button class="btn ghost sm" data-pinreset="${p.id}">초기화</button></div>` : p.status === "대기" ? `<div><button class="btn ghost sm" data-go="signup">승인 화면 ›</button></div>` : ""}</td></tr>`).join("")}
        </tbody></table></div>` : `<p class="empty">조건에 맞는 사람이 없습니다.</p>`}
        <p class="small muted mt">이름·소속과·직급 수정과 분임 배정은 <a href="#roster">분임 배정</a>에서 합니다.</p>
      </div>`;
  }
  function bPeople() {
    app.querySelectorAll("[data-pst]").forEach((b) => (b.onclick = () => { pplSt = b.dataset.pst; render(true); }));
    [["pplPin", (v) => (pplPin = v)], ["pplTest", (v) => (pplTest = v)], ["pplGrp", (v) => (pplGrp = v)]].forEach(([id, set]) => { if ($(id)) $(id).onchange = (e) => { set(e.target.value); render(true); }; });
    if ($("pplQ")) $("pplQ").oninput = (e) => { pplQ = e.target.value; clearTimeout(bPeople.qt); bPeople.qt = setTimeout(() => { render(true); const i = $("pplQ"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); };
    bindPinReset();
    /* 번호 재설정 요청: 승인 = 기존 번호·기기 초기화 + 요청 처리 표시(요청한 기기가 바로 새 번호를 정함) */
    app.querySelectorAll("[data-rsok]").forEach((b) => (b.onclick = async () => {
      const r = (S.resets || []).find((x) => x.id === b.dataset.rsok); if (!r) return;
      const s = S.students.find((x) => U.norm(x.name) === U.norm(r.name) && U.norm(x.dept) === U.norm(r.dept));
      if (!s) return U.toast("명단에서 이 교육생을 찾지 못했습니다.", "err");
      if (!confirm(`${s.name}(${s.dept})의 번호 재설정 요청을 승인할까요?\n\n본인이 요청한 것이 맞는지 확인하셨나요? 승인하면 기존 확인 번호와 연결된 기기 ${S.members.filter((m) => m.studentId === s.id).length}대가 모두 지워지고, 요청한 기기에서 새 번호를 정합니다.`)) return;
      b.disabled = true;
      try {
        await resetPin(s);
        await Store.set("signups", { ...r, status: "승인", studentId: s.id, decidedAt: Date.now() });
        (S.resets || []).filter((x) => x.id !== r.id && x.status === "대기" && U.norm(x.name) === U.norm(r.name) && U.norm(x.dept) === U.norm(r.dept))
          .forEach((x) => Store.set("signups", { ...x, status: "반려", adminMemo: "같은 사람의 다른 요청을 승인했습니다.", decidedAt: Date.now() }).catch(() => {}));
        U.toast(`${s.name} 번호 재설정을 승인했습니다. 교육생이 새 번호를 정하면 됩니다.`, "ok");
      } catch (e) { b.disabled = false; U.toast("승인하지 못했습니다. " + U.errMsg(e, ""), "err"); }
    }));
    app.querySelectorAll("[data-rsno]").forEach((b) => (b.onclick = async () => {
      const r = (S.resets || []).find((x) => x.id === b.dataset.rsno); if (!r) return;
      const m = prompt(`${r.name}(${r.dept})의 번호 재설정 요청을 거절합니다. 사유(교육생에게 보임, 비워도 됨):`, "");
      if (m == null) return;
      try { await Store.set("signups", { ...r, status: "반려", adminMemo: m.trim(), decidedAt: Date.now() }); U.toast("거절했습니다.", "ok"); }
      catch (e) { U.toast("처리하지 못했습니다. " + U.errMsg(e, ""), "err"); }
    }));
    if ($("pplXlsx")) $("pplXlsx").onclick = async () => {
      const list = peopleFiltered();
      const rows = [["연번", "이름", "소속과", "직급", "분임", "가입 상태", "가입 경로", "가입일", "확인 번호", "연결 기기", "테스트 교육생", "교육 대상 기간", "반려 사유"],
        ...list.map((p, i) => [i + 1, p.name, p.dept, p.grade, p.kind === "s" ? (p.group ? `${p.group}분임` : "미배정") : "", p.status, p.via, p.joined ? U.fmtDT(p.joined) : "",
          p.kind === "s" ? (p.pin ? "설정됨" : "미설정") : p.status === "대기" ? "가입 때 정함" : "", p.kind === "s" ? p.dev : "", p.test ? "Y" : "", p.period || "", p.memo || ""])];
      try { await U.downloadXLSX(`${C}기_교육생명단_${U.today()}.xlsx`, [{ name: "교육생 명단", rows }]); U.toast("엑셀로 저장했습니다.", "ok"); }
      catch (e) { U.toast("엑셀 저장 실패: " + e.message, "err"); }
    };
  }

  /* ================= 분임 배정 ================= */
  function vRoster() {
    const list = studentsSorted();
    const gmax = groupMax();
    const gcount = gmax || U.groupCount(list.length);
    const groups = {};
    list.forEach((s) => (groups[s.group || 0] = groups[s.group || 0] || []).push(s));
    const opts = (cur) => `<option value="0">미배정</option>` + Array.from({ length: Math.max(gmax, gcount) + 1 }, (_, i) => i + 1).map((g) => `<option value="${g}" ${cur === g ? "selected" : ""}>${g}분임</option>`).join("");
    return `<h2>분임 배정</h2>
      <p class="small muted">교육생은 <b>가입 신청 → 가입 승인</b>으로 들어옵니다. 여기서는 분임을 나누고, 이름·소속과·직급·교육 대상 기간을 고칩니다.</p>
      <div>
        <div class="card"><h3>분임 자동 배정</h3>
          <p class="small muted">한 분임 5~6명, 같은 과가 한 분임에 몰리지 않게 섞어 배정합니다.</p>
          <div class="row"><label class="inline">분임 수 <input type="number" id="grpCount" min="1" max="50" value="${list.length ? U.groupCount(list.length) || 1 : ""}" style="width:80px"></label>
          <span class="small muted">${list.length}명 → 분임당 약 ${list.length ? (list.length / (U.groupCount(list.length) || 1)).toFixed(1) : 0}명</span></div>
          <button class="btn mt" id="btnAutoGroup" ${list.length ? "" : "disabled"}>자동 배정 미리보기</button>
          <p class="small muted">미리보기에서 분임별 인원·소속과 분포를 확인한 뒤 [검토 결과 확정]을 눌러야 저장됩니다. 한 사람씩은 아래 명단의 분임 칸에서 직접 바꿀 수 있습니다(수동 배정).</p>
        </div>
      </div>
      ${gmax ? `<div class="card"><h3>분임 구성</h3><div class="tbl-wrap"><table><thead><tr><th>분임</th><th class="c">인원</th><th>구성원 (소속과)</th></tr></thead><tbody>
        ${Object.keys(groups).filter((g) => g !== "0").sort((a, b) => a - b).map((g) => `<tr><td><b>${g}분임</b></td><td class="c">${groups[g].length}</td><td class="small">${groups[g].map((s) => `${esc(s.name)}(${esc(s.dept)})`).join(", ")}</td></tr>`).join("")}
        ${groups[0] ? `<tr><td class="muted">미배정</td><td class="c">${groups[0].length}</td><td class="small">${groups[0].map((s) => esc(s.name)).join(", ")}</td></tr>` : ""}
      </tbody></table></div></div>` : ""}
      <div class="card"><div class="row between"><h3>교육생 명단 (${list.length}명) <span class="small muted">· 가입 상태·확인 번호는 <a href="#people">교육생 명단</a>에서</span></h3>
        ${list.length ? `<button class="btn red sm" id="btnClearRoster">명단 전체 삭제</button>` : ""}</div>
        ${list.length ? `<div class="tbl-wrap"><table><thead><tr><th class="c">#</th><th>분임</th><th>이름</th><th>소속과</th><th>직급</th><th></th></tr></thead><tbody>
          ${list.map((s, i) => `<tr><td class="c">${i + 1}</td><td><select data-grp="${s.id}">${opts(s.group || 0)}</select></td>
            <td>${esc(s.name)}${s.test ? ' <span class="badge">테스트</span>' : ""}${U.periodTxt(s) ? `<div class="small muted">대상 ${esc(U.periodTxt(s))}</div>` : ""}</td><td>${esc(s.dept)}</td><td>${esc(s.grade || "")}</td>
            <td class="right"><button class="btn ghost sm" data-edit="${s.id}">수정</button><button class="btn ghost sm" data-del="${s.id}">삭제</button></td></tr>`).join("")}
        </tbody></table></div>` : `<p class="empty">등록된 교육생이 없습니다.</p>`}
      </div>`;
  }
  function bRoster() {
    const gc = $("grpCount"); if (gc && !gc.value && S.students.length) gc.value = U.groupCount(S.students.length) || 1; // 자료가 오기 전 빈 값이 남지 않게
    $("btnAutoGroup").onclick = () => {
      const g = parseInt($("grpCount").value, 10) || U.groupCount(S.students.length);
      let map = U.autoGroup(S.students, g);
      const draw = () => {
        const gs = Array.from({ length: g }, (_, i) => S.students.filter((s) => map[s.id] === i + 1));
        const un = S.students.filter((s) => !map[s.id]);
        return `<p class="small">${S.students.length}명 → <b>${g}개 분임</b> · 분임당 ${Math.min(...gs.map((x) => x.length))}~${Math.max(...gs.map((x) => x.length))}명 · 미배정 ${un.length}명${groupMax() ? ` · <span style="color:var(--bad)">확정하면 지금 배정(${groupMax()}개 분임)이 바뀝니다</span>` : ""}</p>
          <div class="grp-cards">${gs.map((m2, i) => { const dc = {}; m2.forEach((s) => (dc[s.dept || "-"] = (dc[s.dept || "-"] || 0) + 1)); const dupD = Object.values(dc).some((v) => v > 1);
            return `<div class="grp-card"><div class="row between"><b>${i + 1}분임</b><span class="small">${m2.length}명</span></div>
              <div class="small">${m2.map((s) => esc(s.name)).join(", ")}</div>
              <div class="small muted mt">${Object.entries(dc).map(([d, v]) => `${esc(d)} ${v}`).join(" · ")}${dupD ? ' <span class="badge warn">같은 과 2명 이상</span>' : ""}</div></div>`; }).join("")}</div>
          ${un.length ? `<p class="small">미배정: ${un.map((s) => esc(s.name)).join(", ")}</p>` : ""}`;
      };
      const m = U.modal("분임 자동 배정 미리보기", `<div id="agBody">${draw()}</div>
        <div class="row mt"><button class="btn line" id="agAgain">다시 섞기</button><span class="grow"></span><button class="btn line" data-close>취소</button><button class="btn" id="agOk">검토 결과 확정</button></div>`, { wide: true });
      $("agAgain").onclick = () => { map = U.autoGroup(S.students, g); $("agBody").innerHTML = draw(); };
      $("agOk").onclick = async () => {
        $("agOk").disabled = true;
        const ops = S.students.filter((s) => s.group !== map[s.id]).map((s) => ({ col: "students", v: { ...s, group: map[s.id] } }));
        for (let i = 0; i < ops.length; i += 400) await Store.batch(ops.slice(i, i + 400));
        m.close(); U.toast(`${g}개 분임으로 배정했습니다.`, "ok");
      };
    };
    app.querySelectorAll("[data-grp]").forEach((sel) => (sel.onchange = async () => {
      const s = studentById(sel.dataset.grp);
      await Store.set("students", { ...s, group: parseInt(sel.value, 10) || 0 });
      sel.blur();
    }));
    app.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = async () => {
      const s = studentById(b.dataset.edit);
      const ds = days(), grades = U.GRADES.includes(s.grade) || !s.grade ? U.GRADES : [s.grade, ...U.GRADES];
      const m = U.modal(`${s.name} 정보 수정`, `<form id="edF">
        <label for="edName">이름</label><input id="edName" class="field" required value="${esc(s.name)}">
        <label for="edDept">소속과</label><input id="edDept" class="field" required value="${esc(s.dept)}">
        <label for="edGrade">직급</label><select id="edGrade" class="field"><option value="">선택</option>${grades.map((g) => `<option ${g === s.grade ? "selected" : ""}>${esc(g)}</option>`).join("")}</select>
        <label class="mt">교육 대상 기간 <span class="small muted">중도 참여·중도 종료일 때만 넣으세요. 비우면 교육 전체 기간(${ds.length ? U.fmtMD(ds[0]) + " ~ " + U.fmtMD(ds[ds.length - 1]) : "교육일 미설정"})이 대상입니다.</span></label>
        <div class="row"><input type="date" id="edFrom" value="${esc(s.from || "")}" aria-label="대상 시작일"> ~ <input type="date" id="edTo" value="${esc(s.to || "")}" aria-label="대상 종료일"></div>
        <p class="small muted">대상 기간 밖의 날은 출석·설문 미체크로 세지 않고, 통계·실적에서도 뺍니다. 이미 남은 기록은 지우지 않습니다.</p>
        <label class="check mt"><input type="checkbox" id="edTest" ${s.test ? "checked" : ""}><span>테스트 교육생<span class="muted">시험용 계정입니다. 현황·통계·실적·설문 집계에서 뺍니다.</span></span></label>
        <p class="small" id="edErr" style="color:var(--bad)"></p>
        <div class="row mt"><span class="grow"></span><button type="button" class="btn line" id="edCancel">취소</button><button class="btn">저장</button></div></form>`);
      $("edCancel").onclick = () => m.close();
      $("edF").onsubmit = async (e) => {
        e.preventDefault();
        const v = { name: $("edName").value.trim(), dept: $("edDept").value.trim(), grade: $("edGrade").value, from: $("edFrom").value, to: $("edTo").value, test: $("edTest").checked };
        if (!v.name || !v.dept) return ($("edErr").textContent = "이름과 소속과를 입력하세요.");
        if (v.from && v.to && v.from > v.to) return ($("edErr").textContent = "대상 종료일이 시작일보다 빠릅니다.");
        const dup = S.students.find((x) => x.id !== s.id && U.norm(x.name) === U.norm(v.name) && U.norm(x.dept) === U.norm(v.dept));
        if (dup) return ($("edErr").textContent = "같은 이름·소속과의 교육생이 이미 있습니다. 로그인할 때 구별되지 않으니 이름이나 소속과를 다르게 적어 주세요.");
        const sb = e.target.querySelector("button:not([type=button])"); sb.disabled = true; sb.textContent = "저장 중…";
        try { await Store.set("students", { ...s, ...v }); m.close(); U.toast(`${v.name} 정보를 저장했습니다.`, "ok"); }
        catch (er) { sb.disabled = false; sb.textContent = "저장"; $("edErr").textContent = "저장하지 못했습니다. " + U.errMsg(er, ""); }
      };
    }));
    app.querySelectorAll("[data-del]").forEach((b) => (b.onclick = async () => {
      const s = studentById(b.dataset.del);
      if (!confirm(`${s.name}(${s.dept})을(를) 명단에서 삭제할까요? 출석·제출 기록은 남고, 이 사람은 더 이상 앱에 들어올 수 없습니다.`)) return;
      await resetPin(s);
      if (S.contacts.some((x) => x.id === s.id)) await Store.del("contacts", s.id);
      await Store.del("students", s.id);
    }));
    bindPinReset();
    if ($("btnClearRoster")) $("btnClearRoster").onclick = async () => {
      if (!confirm(`명단 ${S.students.length}명을 모두 삭제할까요?\n\n교육생 ${S.students.length}명 모두 앱에 들어올 수 없게 되고(확인 번호·기기 연결도 지움), 되돌릴 수 없습니다. 출석·제출 기록은 남습니다.`)) return;
      if (prompt(`정말 지우려면 "${C}기 명단 삭제"라고 입력하세요.`) !== `${C}기 명단 삭제`) return U.toast("입력이 달라 취소했습니다.");
      await Store.delMany("members", S.members.map((m) => m.id));
      await Store.delMany("pins", S.pins.map((m) => m.id));
      await Store.delMany("pinset", S.pinset.map((m) => m.id));
      await Store.delMany("contacts", S.contacts.map((m) => m.id));
      await Store.delMany("students", S.students.map((s) => s.id));
    };
  }

  /* ================= 출석부 (과목별) ================= */
  let attF = "전체", attQ = "", attQT = null;
  function vAtt() {
    const ds = days();
    const t = U.today();
    if (!attDate) attDate = ds.includes(t) ? t : ds.filter((x) => x <= t).pop() || ds[0] || t;
    const opts = [...new Set([...ds, attDate])].sort();
    const list = studentsSorted();
    const L = U.attLessons(setting(), S.lessons, attDate);
    const tgt = list.filter((s) => !s.test && U.inRange(s, attDate)), n = tgt.length;
    const D = Object.fromEntries(list.map((s) => [s.id, dayA(attDate, s.id)]));
    const cnt = (lid, ...sts) => tgt.filter((s) => sts.includes((D[s.id].rows.find((r) => r.l.id === lid) || {}).st)).length;
    const cell = (r) => r.st === "예정" ? U.badge("예정") : `${r.st === "지금" ? U.badge("지금", "출석 시간") : U.badge(r.st)}${r.c ? `<div class="small">${esc(r.c.time)}${r.c.by === "admin" ? " *" : ""}</div>` : ""}`;
    /* 확인 필요 = 결석 또는 지각이 있는 사람 */
    const need = (s) => U.inRange(s, attDate) && D[s.id].rows.some((r) => r.st === "결석" || r.st === "지각");
    const q = U.norm(attQ || "");
    const shownList = list.filter((s) => (!q || U.norm(`${s.name}${s.dept}${s.group ? s.group + "분임" : ""}`).includes(q) || String(s.group || "") === q) && (attF === "전체" || (attF === "확인 필요" ? need(s) : !need(s))));
    const nNeed = list.filter(need).length;
    return `<div class="page-h"><h2>출석부</h2>${attDate === t ? U.badge("진행 중", "오늘") : U.badge("마감", "오늘 아님")}</div>
      <div class="card">
        <div class="row">
          <select id="attDate" data-fresh="1" aria-label="날짜 고르기">${opts.map((d) => `<option value="${d}" ${d === attDate ? "selected" : ""}>${U.fmtDay(d)}${d === t ? " · 오늘" : ""}${ds.includes(d) ? "" : " (교육일 아님)"}</option>`).join("")}</select>
          <input type="date" id="attDatePick" data-fresh="1" value="${attDate}" aria-label="다른 날짜">
          ${attDate !== t && ds.includes(t) ? `<button class="btn line sm" id="attToday">오늘로</button>` : ""}
        </div>
        ${L.length ? `<div class="stats mt">${L.map((x) => `<div class="stat"><b>${cnt(x.l.id, "출석", "지각")}<small style="font-size:.9rem">/${n}</small></b><span>${esc(U.periodLabel(x.l))} ${esc(x.l.title)}<br>${x.from}~${x.to}${cnt(x.l.id, "결석") ? ` · <b style="color:var(--bad)">결석 ${cnt(x.l.id, "결석")}</b>` : ""}</span></div>`).join("")}</div>` : `<p class="muted small mt">이 날 시간표에 수업이 없습니다. 수업시간표에서 먼저 넣어 주세요.</p>`}
        <div class="legend">${U.badge("출석")} <span>시작 10분 후까지</span> ${U.badge("지각")} <span>30분 후까지</span> ${U.badge("결석")} <span>30분 지나도 기록 없음(미인정)</span> ${U.badge("공결")} <span>결석 신청 승인</span> ${U.badge("이석")} <span>이석 신청 승인</span></div>
        <details class="small muted mt"><summary>출석 판정 기준 · 칸 누르는 법</summary><p>수업마다 시작 10분 전~10분 후 QR은 출석, 30분 후까지는 지각(찍은 뒤부터 참여 시간), 그 뒤는 결석입니다. 2교시 이상 이어지는 수업은 시작할 때 한 번 찍습니다. 하루 참여 시간은 최대 6시간. 승인된 이석 수업은 '이석', 승인된 결석일은 '공결'.<br><b>칸을 누르면</b> 기록 없음 → 출석 → 지각(도착 시각 입력) → 지우기 순으로 바뀝니다. * = 관리자가 넣은 기록</p></details>
        ${list.length && L.length ? `<div class="row mt mb">
            <div class="seg" role="group" aria-label="보기">${["전체", "확인 필요", "정상"].map((k) => `<button type="button" class="${attF === k ? "on" : ""}" data-af="${k}">${k}${k === "확인 필요" && nNeed ? ` ${nNeed}` : ""}</button>`).join("")}</div>
            <input type="search" id="attQ" data-fresh="1" placeholder="이름·분임 검색 (예: 2분임)" value="${esc(attQ || "")}" style="flex:1;min-width:180px" aria-label="이름·분임 검색">
            <span class="small muted">${shownList.length}/${list.length}명</span>
          </div>
          <div class="tbl-wrap"><table class="att-tbl"><thead><tr><th>분임</th><th class="nm">이름</th><th class="hide-m">소속과</th>${L.map((x) => `<th class="c" title="${esc(x.l.title)}">${esc(U.periodLabel(x.l))}<div class="small muted" style="font-weight:400;max-width:110px;overflow:hidden;text-overflow:ellipsis">${esc(x.l.title)}</div></th>`).join("")}<th>참여 시간</th><th>메모</th></tr></thead><tbody>
          ${shownList.length ? "" : `<tr><td colspan="${L.length + 5}" class="empty">조건에 맞는 교육생이 없습니다.</td></tr>`}
          ${shownList.map((s) => { const a = att(attDate, s.id); const out = !U.inRange(s, attDate); const x = D[s.id];
            return `<tr${out ? ' class="muted"' : ""}><td>${s.group ? s.group : "-"}</td><td class="nm"><b>${esc(s.name)}</b>${s.test ? ' <span class="badge">테스트</span>' : ""}</td><td class="small hide-m dept" title="${esc(s.dept)}">${esc(s.dept)}</td>
              ${out ? `<td colspan="${L.length}" class="small">교육 대상 기간 아님</td>` : x.rows.map((r) => `<td class="c"><button class="att-cell" data-lc="${s.id}|${r.l.id}" aria-label="${esc(s.name)} ${esc(r.l.title)} ${r.st}">${cell(r)}</button></td>`).join("")}
              <td class="small">${out ? "" : `<b>${U.durTxt(x.part)}</b> / ${U.durTxt(x.total)}`}</td>
              <td><input id="mm_${s.id}" data-fresh="1" data-mm="${s.id}" value="${esc((a && a.memo) || "")}" placeholder="메모" style="width:140px"></td></tr>`; }).join("")}
        </tbody></table></div>` : list.length ? "" : `<p class="empty">명단을 먼저 등록하세요.</p>`}
      </div>
      ${ds.length && list.length ? `<div class="card"><h3>전체 참여 현황 <span class="small muted">(날짜별 참여율)</span></h3><div class="tbl-wrap" style="max-height:480px"><table class="matrix"><thead><tr><th>이름</th>${ds.map((d) => `<th>${d.slice(5).replace("-", "/")}</th>`).join("")}<th>참여 시간</th><th>참여율</th></tr></thead><tbody>
        ${list.map((s) => { let P = 0, T = 0; const cells = ds.map((d) => { if (!U.inRange(s, d)) return '<td class="muted" title="교육 대상 기간 아님">·</td>'; if (d > t) return "<td></td>"; const x = dayA(d, s.id); P += x.part; T += x.pastTotal; const r = x.pastTotal ? Math.round((x.part / x.pastTotal) * 100) : null;
            return `<td title="${esc(`참여 ${U.durTxt(x.part)} / ${U.durTxt(x.pastTotal)}`)}" style="color:${r == null ? "" : rateColor(r)}">${r == null ? "-" : r}</td>`; }).join("");
          return `<tr><td>${esc(s.name)}</td>${cells}<td class="small">${U.durTxt(P)}/${U.durTxt(T)}</td><td>${T ? Math.round((P / T) * 100) + "%" : "-"}</td></tr>`; }).join("")}
      </tbody></table></div><p class="small muted">숫자 = 그날 참여율(%) · ·=교육 대상 기간 아님 · 참여율 = 참여 시간 ÷ 지난 수업 시간(하루 최대 6시간)</p></div>` : ""}`;
  }
  async function saveAtt(sid, patch) {
    const id = `${attDate}_${sid}`;
    const cur = att(attDate, sid) || {};
    const v = { ...cur, id, date: attDate, studentId: sid, ...patch, by: "admin", editedAt: Date.now() };
    if (!v.status && !v.memo) { if (cur.id) await Store.del("attendance", id); return; }
    await Store.set("attendance", v);
  }
  function bAtt() {
    if ($("attDate")) $("attDate").onchange = (e) => { attDate = e.target.value; render(true); };
    if ($("attToday")) $("attToday").onclick = () => { attDate = U.today(); render(true); };
    app.querySelectorAll("[data-af]").forEach((b) => (b.onclick = () => { attF = b.dataset.af; render(true); }));
    if ($("attQ")) $("attQ").oninput = (e) => { attQ = e.target.value; clearTimeout(attQT); attQT = setTimeout(() => { render(true); const el = $("attQ"); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 250); };
    if ($("attDatePick")) $("attDatePick").onchange = (e) => { if (e.target.value) { attDate = e.target.value; render(true); } };
    if ($("btnQrAtt")) $("btnQrAtt").onclick = () => { location.hash = "qr"; };
    app.querySelectorAll("[data-lc]").forEach((b) => (b.onclick = async () => {
      const [sid, lid] = b.dataset.lc.split("|");
      const x = U.attLessons(setting(), S.lessons, attDate).find((y) => y.l.id === lid);
      if (!x) return;
      const id = `${attDate}_${sid}_L_${lid}`, cur = S.checks.find((c) => c.id === id), who = studentById(sid).name;
      try {
        if (!cur) { await Store.set("checks", { id, date: attDate, studentId: sid, slot: "L_" + lid, lessonId: lid, time: x.from, at: Date.now(), by: "admin" }); U.toast(`${who} · ${x.l.title} 출석으로 넣었습니다.`, "ok"); }
        else if (!(cur.late || cur.time > x.win[1])) {
          const tm = prompt(`${who} · ${x.l.title}\n지각으로 바꿉니다. 도착 시각(예: ${U.fromMin(U.toMin(x.from) + 20)})을 넣어 주세요.\n참여 시간은 도착 시각부터 수업 끝(${x.to})까지로 계산합니다.`, U.fromMin(U.toMin(x.from) + 20));
          if (tm == null) return;
          if (!/^\d{1,2}:\d{2}$/.test(tm.trim())) return U.toast("시각은 09:20처럼 넣어 주세요.", "err");
          const hm = tm.trim().padStart(5, "0");
          if (hm >= x.to) return U.toast(`수업 끝(${x.to})보다 앞선 시각을 넣어 주세요.`, "err");
          await Store.set("checks", { ...cur, time: hm, late: true, by: "admin", at: Date.now() });
        } else {
          if (!confirm(`${who} · ${x.l.title} (${cur.time}${cur.by === "admin" ? ", 관리자 입력" : ", 본인 QR"}) 출석 기록을 지울까요?`)) return;
          await Store.del("checks", id);
        }
      } catch (e) { U.toast("저장하지 못했습니다. " + U.errMsg(e, ""), "err"); }
    }));
    app.querySelectorAll("[data-mm]").forEach((inp) => (inp.onchange = async () => {
      await saveAtt(inp.dataset.mm, { memo: inp.value.trim() });
      U.toast("메모 저장");
    }));
  }
  /* 인쇄용 QR 페이지 */
  async function printQR(title, pages) {
    let html;
    try {
      html = (await Promise.all(pages.map(async (p) => `<div class="qr-page qr-print"><h2>${esc(courseTitle())}</h2><h1 style="font-size:2rem;margin:8px 0">${esc(p.head)}</h1>
        ${await U.qrSvg(p.url, 8)}<p style="font-size:1.1rem">${esc(p.sub)}</p><p class="small muted noprint" style="word-break:break-all">${esc(p.url)}</p></div>`))).join("");
    } catch (e) { return U.toast(e.message, "err"); }
    const m = U.modal(title, `<div class="noprint row mb"><button class="btn" id="qrPrint">인쇄</button><button class="btn line" id="qrDl">이미지로 받기${pages.length > 1 ? ` (ZIP ${pages.length}장)` : " (PNG)"}</button><span class="small muted">화면에 띄워 보여 줘도 됩니다.</span></div>${html}`, { wide: true });
    $("qrPrint").onclick = () => { document.body.classList.add("printing"); window.print(); setTimeout(() => document.body.classList.remove("printing"), 500); };
    $("qrDl").onclick = () => dlQrImages(pages, `${C}기_${U.safeName(title)}`);
    return m;
  }
  /* QR 이미지 내려받기: 한 장이면 PNG, 여러 장이면 ZIP */
  async function dlQrImages(pages, base) {
    U.toast("이미지를 만드는 중입니다…");
    try {
      const imgs = [];
      for (const p of pages) imgs.push({ name: `${U.safeName(p.file || p.head)}.png`, blob: await U.qrPng(p.url, { top: courseTitle(), head: p.head, sub: p.sub, foot: p.url }) });
      if (imgs.length === 1) U.download(`${C}기_${imgs[0].name}`, imgs[0].blob);
      else U.download(`${base}.zip`, U.zip(await Promise.all(imgs.map(async (x) => ({ name: x.name, data: new Uint8Array(await x.blob.arrayBuffer()) })))), "application/zip");
      U.toast("내려받기를 시작했습니다.", "ok");
    } catch (e) { U.toast("이미지 만들기 실패: " + e.message, "err"); }
  }
  async function ensureToken() {
    if (setting().attToken) return setting().attToken;
    /* 화면이 막 열려 설정을 아직 못 받았을 수 있으므로 저장소에서 직접 읽고, 토큰만 더한다(다른 설정을 덮어쓰지 않게) */
    const cur = await Store.get("settings", "main");
    if (cur && cur.attToken) return cur.attToken;
    const token = Math.random().toString(36).slice(2, 10);
    if (cur) await Store.update("settings", "main", { attToken: token });
    else await Store.set("settings", { id: "main", attToken: token });
    return token;
  }
  /* 날짜별 출석 QR: 교육일마다 한 장, 그날만 인정 */
  async function attPages(onlyToday) {
    const token = await ensureToken();
    const st = setting();
    const days = onlyToday ? [U.today()] : U.eduDays(st);
    if (!days.length) { U.toast("설정에서 교육일을 먼저 입력하세요.", "err"); return null; }
    const sub = `교육생 앱 홈의 [출석 QR 찍기]나 휴대폰 카메라로 찍으세요 · 그 시각에 진행 중인 수업에 출석(수업 시작 10분 전~10분 후 출석, 30분 후까지 지각)`;
    return days.map((d, i) => ({
      head: `${U.fmtDay(d)} 출석 QR`, url: U.qrUrl(C, U.attCode(token, d)), file: `${onlyToday ? "" : String(i + 1).padStart(2, "0") + "_"}${d}_출석QR`,
      sub: `${onlyToday ? "" : `${i + 1}일차 · `}이 날짜에만 출석됩니다 · ${sub}`,
    }));
  }
  /* 수업별 출석 QR: 수업마다 한 장, 그 수업의 출석 시간에만 인정 */
  async function lessonPages(dates) {
    const token = await ensureToken(), st = setting(), out = [];
    dates.forEach((d) => U.attLessons(st, S.lessons, d).forEach((x) => out.push({
      head: `${U.fmtDay(d)} ${U.periodLabel(x.l)}`, url: U.qrUrl(C, U.lessonCode(token, d, x.l.id)), file: `${d}_${String(x.l.period).padStart(2, "0")}교시_${U.safeName(x.l.title).slice(0, 20)}`,
      sub: `${x.l.title} (${x.from}~${x.to})\n출석 ${x.win[0]}~${x.win[1]} · 지각 ~${x.win[2]} · 이 수업에만 출석됩니다`,
    })));
    if (!out.length) { U.toast("고른 날에 시간표 수업이 없습니다. 수업시간표를 먼저 넣어 주세요.", "err"); return null; }
    return out;
  }
  async function printAttQR(onlyToday) {
    const pages = await attPages(onlyToday);
    if (pages) printQR(onlyToday ? "오늘 출석 QR" : `날짜별 출석 QR (${pages.length}장)`, pages);
  }
  async function allQrPage() {
    const token = await ensureToken();
    return { head: "출석 QR", file: "만능출석QR", url: U.qrUrl(C, U.attCode(token, "ALL")),
      sub: `교육생 앱 홈의 [출석 QR 찍기] 또는 휴대폰 카메라로 찍으세요\n교육일이면 매일 사용 · 그 시각에 진행 중인 수업에 출석\n수업 시작 10분 전~10분 후 출석 · 30분 후까지 지각` };
  }

  /* ================= 출석 QR (만능 · 날짜별 · 수업별) ================= */
  let allQrSvg = "", allQrKey = "", lqDate = "";
  /* QR 바로 띄우기: 어느 화면에서든 한 번 눌러 화면 가득(프로젝터·TV).
     위쪽에서 띄울 QR을 고름: 오늘 출석 QR(날짜별, 그날만) · 만능 QR · 오늘 수업별 QR. 지금 출석 시간인 수업을 30초마다 갱신. Esc·✕로 닫음 */
  let qrFullBusy = false, qrFullPick = "";
  async function showAllQrFull() {
    if (qrFullBusy || document.querySelector(".qr-full")) return;
    qrFullBusy = true;
    try { await openQrFull(); } finally { qrFullBusy = false; }
  }
  async function openQrFull() {
    let token;
    try { token = await ensureToken(); } catch (e) { return U.toast("QR을 만들지 못했습니다. " + U.errMsg(e, ""), "err"); }
    const t = U.today(), st = setting(), isDay = days().includes(t);
    const LT = isDay ? U.attLessons(st, S.lessons, t) : [];
    const opts = [];
    if (isDay) opts.push({ k: "today", label: "오늘 출석 QR", head: `${U.fmtDay(t)} 출석 QR`, note: "오늘만 출석됩니다 · 그 시각에 진행 중인 수업에 기록", code: U.attCode(token, t) });
    opts.push({ k: "all", label: "만능 QR", head: "출석 QR", note: "교육일이면 매일 사용 · 그 시각에 진행 중인 수업에 기록", code: U.attCode(token, "ALL"), off: !!st.allQrOff });
    LT.forEach((x) => opts.push({ k: "L_" + x.l.id, label: `${U.periodLabel(x.l)}`, head: `${U.periodLabel(x.l)} ${x.l.title}`, note: `이 수업에만 출석됩니다 · 출석 ${x.win[0]}~${x.win[1]} · 지각 ~${x.win[2]}`, code: U.lessonCode(token, t, x.l.id) }));
    const cur = isDay ? U.lessonFor(st, S.lessons, t) : null;
    /* 처음 고를 QR: 지난번에 고른 오늘·만능 QR → (지난번이 수업별이면) 지금 출석 시간인 수업 → 오늘 출석 QR → 만능 QR */
    const byK = (k) => opts.find((o) => o.k === k);
    let pick = (!qrFullPick.startsWith("L_") && byK(qrFullPick)) || (qrFullPick.startsWith("L_") && cur && byK("L_" + cur.l.id)) || byK("today") || opts[0];
    const w = document.createElement("div");
    w.className = "qr-full"; w.setAttribute("role", "dialog"); w.setAttribute("aria-label", "출석 QR 띄우기");
    const nowTxt = () => { const c = days().includes(U.today()) ? U.lessonFor(setting(), S.lessons, U.today()) : null;
      return !days().includes(U.today()) ? "오늘은 교육일이 아닙니다" : c ? `지금: ${esc(U.periodLabel(c.l))} ${esc(c.l.title)} · ${c.late ? "지각 시간" : "출석 시간"} (~${c.late ? c.win[2] : c.win[1]})` : "지금은 출석 시간인 수업이 없습니다"; };
    w.innerHTML = `<div class="qf-bar"><div class="qf-pick" role="tablist" aria-label="띄울 QR 고르기">${opts.map((o) => `<button type="button" role="tab" data-qk="${esc(o.k)}"${cur && o.k === "L_" + cur.l.id ? ' class="now"' : ""}>${esc(o.label)}</button>`).join("")}</div>
        <button class="qf-x" type="button" aria-label="닫기">${IC("x")} 닫기</button></div>
      <div class="qf-t">${esc(courseTitle())}</div><div class="qf-h" id="qfHead"></div>
      <div class="qf-img" id="qfImg"></div>
      <div class="qf-s">교육생 앱 홈의 <b>[출석 QR 찍기]</b> 또는 휴대폰 카메라로 찍으세요</div>
      <div class="qf-note" id="qfNote"></div>
      <div class="qf-now" id="qfNow">${nowTxt()}</div>`;
    document.body.appendChild(w);
    const cache = {};
    const draw = async (o) => {
      pick = o; qrFullPick = o.k;
      w.querySelectorAll("[data-qk]").forEach((b) => { const on = b.dataset.qk === o.k; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
      w.querySelector("#qfHead").textContent = o.head;
      w.querySelector("#qfNote").innerHTML = (o.off ? '<b style="color:#b91c1c">만능 QR이 꺼져 있어 지금은 찍어도 출석되지 않습니다(출석 QR 메뉴에서 켜기)</b><br>' : "") + esc(o.note);
      const box = w.querySelector("#qfImg");
      try {
        const url = U.qrUrl(C, o.code);
        if (!cache[url]) cache[url] = o.k === "all" && allQrKey === url && allQrSvg ? allQrSvg : await U.qrSvg(url, 10);
        if (o.k === "all") { allQrSvg = cache[url]; allQrKey = url; }
        if (pick !== o) return; // 그사이 다른 QR을 골랐으면 그리지 않음
        box.innerHTML = cache[url];
        const sv = box.querySelector("svg"); if (sv) { sv.removeAttribute("width"); sv.removeAttribute("height"); }
      } catch (e) { box.innerHTML = `<p>QR을 만들지 못했습니다. ${esc(U.errMsg(e, ""))}</p>`; }
    };
    w.querySelectorAll("[data-qk]").forEach((b) => (b.onclick = () => draw(opts.find((o) => o.k === b.dataset.qk))));
    await draw(pick);
    const tick = setInterval(() => { const n = document.getElementById("qfNow"); if (n) n.innerHTML = nowTxt(); }, 30000);
    const close = () => { clearInterval(tick); document.removeEventListener("keydown", onKey); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); w.remove(); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    w.querySelector(".qf-x").onclick = close;
    document.addEventListener("fullscreenchange", function fc() { if (!document.fullscreenElement) { document.removeEventListener("fullscreenchange", fc); if (document.body.contains(w)) close(); } });
    try { await (w.requestFullscreen || w.webkitRequestFullscreen).call(w); } catch (e) { /* 전체 화면이 막혀도 화면 가득 덮는 창으로 보임 */ }
  }  function vQr() {
    const st = setting(), t = U.today(), n = SS().length, cur = U.lessonFor(st, S.lessons, t);
    const off = !!st.allQrOff, LT = U.attLessons(st, S.lessons, t), ds = U.eduDays(st);
    if (!lqDate || !ds.includes(lqDate)) lqDate = ds.includes(t) ? t : ds[0] || t;
    return `<div class="row between mb"><h2 style="margin:0">출석 QR</h2>
        <div class="row"><button class="btn accent" id="aqFull">QR 화면 가득 띄우기</button><button class="btn line" id="aqPrint">인쇄</button><button class="btn line" id="aqDl">만능 QR 이미지</button></div></div>
      ${off ? `<div class="card hl"><b>지금 꺼져 있습니다.</b> 교육생이 이 QR을 찍으면 "오늘 날짜의 QR을 찍어 주세요"라고 나옵니다. <button class="btn sm" id="aqOn">다시 켜기</button></div>` : ""}
      <div class="card" id="aqBox" style="text-align:center">
        <h3 style="margin:0">${esc(courseTitle())}</h3>
        <div style="font-size:2rem;font-weight:800;margin:6px 0">출석 QR</div>
        <div id="aqImg" style="max-width:420px;margin:0 auto">${allQrSvg || '<p class="muted">QR을 만드는 중…</p>'}</div>
        <p style="font-size:1.1rem">교육생 앱 홈의 [출석 QR 찍기] 또는 휴대폰 카메라로 찍으세요</p>
        <p class="small">${cur ? `<span class="chip me">지금: ${esc(U.periodLabel(cur.l))} ${esc(cur.l.title)} ${cur.late ? "(지각 시간)" : "(출석 시간)"}</span>` : '<span class="chip">지금은 출석 시간인 수업이 없습니다</span>'}</p>
        <p class="small muted">만능 QR · 교육일이면 그 시각에 진행 중인 수업(시작 10분 전~30분 후)에 출석합니다.</p>
      </div>
      <div class="card"><h3>오늘 수업별 출석 <span class="small muted">${U.fmtDay(t)}${days().includes(t) ? "" : " · 교육일 아님"}</span></h3>
        ${LT.length ? `<div class="stats">${LT.map((x) => `<div class="stat"><b>${S.checks.filter((c) => c.date === t && c.slot === "L_" + x.l.id && SS().some((s) => s.id === c.studentId)).length}<small style="font-size:.9rem">/${n}</small></b><span>${esc(U.periodLabel(x.l))} ${esc(x.l.title)}<br>${x.from}~${x.to}</span></div>`).join("")}</div>` : '<p class="small muted">오늘은 시간표 수업이 없습니다.</p>'}</div>
      <h3 class="mt">QR 출력·내려받기</h3>
      <div class="card"><h3>수업별 QR</h3>
        <div class="row"><select id="lqDate">${ds.map((d) => `<option value="${d}" ${d === lqDate ? "selected" : ""}>${U.fmtDay(d)} (${U.attLessons(st, S.lessons, d).length}개 수업)</option>`).join("")}</select>
          <button class="btn sm" id="lqPrint">이 날 수업별 QR 인쇄</button><button class="btn line sm" id="lqDl">이 날 이미지(ZIP)</button><button class="btn line sm" id="lqDlAll">전체 교육일 수업별 QR(ZIP)</button></div>
        <ul class="list small mt">${U.attLessons(st, S.lessons, lqDate).map((x) => `<li class="row between"><span>${esc(U.periodLabel(x.l))} <b>${esc(x.l.title)}</b> ${x.from}~${x.to} <span class="muted">· 출석 ${x.win[0]}~${x.win[1]} · 지각 ~${x.win[2]}</span></span><button class="btn ghost sm" data-lq1="${x.l.id}">띄우기</button></li>`).join("") || '<li class="muted">이 날 시간표에 수업이 없습니다.</li>'}</ul></div>
      <div class="card"><h3>날짜별 QR</h3><div class="row"><button class="btn sm" id="dqPrintToday">오늘 QR 인쇄</button><button class="btn line sm" id="dqPrintAll">전체 교육일 인쇄 (${ds.length}장)</button></div></div>
      <div class="card row between"><span><b>QR 내려받기</b> <span class="small muted">PNG 그림 파일(A4 비율). 휴대폰에서도 받을 수 있고, 인쇄하거나 단체방에 올릴 수 있습니다.</span></span>
        <div class="row"><button class="btn line sm" id="aqDl2">만능 QR (PNG 1장)</button><button class="btn line sm" id="aqDlDays">날짜별 QR (ZIP ${U.eduDays(st).length}장)</button><button class="btn line sm" id="aqDlToday">오늘 QR (PNG)</button></div></div>
      <details class="card"><summary><b>QR 세 가지 — 어떻게 다른가요?</b> <span class="small muted">(만능·날짜별·수업별)</span></summary>
        <div class="tbl-wrap"><table><thead><tr><th>종류</th><th>찍을 수 있는 때</th><th>쓰는 법</th></tr></thead><tbody>
          <tr><td><b>만능 QR</b> (1장)</td><td>교육일 아무 날 · 진행 중인 수업의 출석 시간</td><td>교실에 붙여 두거나 화면에 띄움. 가장 간편하지만 사진을 돌려 쓸 수 있음</td></tr>
          <tr><td><b>날짜별 QR</b> (하루 1장)</td><td>그날만 · 진행 중인 수업의 출석 시간</td><td>그날 아침에 붙이거나 띄움. 다른 날 사진으로는 출석 안 됨 <b>(권장)</b></td></tr>
          <tr><td><b>수업별 QR</b> (수업마다 1장)</td><td>그 수업의 출석 시간(시작 10분 전~30분 후)에만</td><td>강사·운영자가 수업 시작 때 띄움. 가장 엄격함</td></tr>
        </tbody></table></div>
        <p class="small muted">어느 QR이든 수업 시작 10분 전~10분 후는 출석, 30분 후까지는 지각으로 기록되고, 같은 수업은 한 번만 기록됩니다.</p></details>
      <div class="card small"><b>안내</b><ul>
        <li>만능 QR은 계속 같은 그림입니다. 교실에 붙여 두거나, 이 화면을 프로젝터로 띄워 쓰면 됩니다.</li>
        <li>출석 시간은 수업시간표의 교시 시간으로 정해집니다. 시간표가 바뀌면 출석 시간도 따라 바뀝니다.</li>
        <li>QR 사진이 밖으로 퍼졌으면 설정 › 출석 QR › [QR 새로 만들기]로 바꾸세요(만능·날짜별·수업별 QR이 모두 바뀝니다. 이미 뽑은 QR은 다시 뽑아야 합니다).</li>
      </ul>${off ? "" : `<button class="btn ghost sm" id="aqOff">만능 QR 끄기 (날짜별 QR만 쓰기)</button>`}</div>`;
  }
  async function bQr() {
    const token = await ensureToken();
    const url = U.qrUrl(C, U.attCode(token, "ALL"));
    if (allQrKey !== url) {
      try { allQrSvg = await U.qrSvg(url, 10); allQrKey = url; } catch (e) { return U.toast(e.message, "err"); }
      if ($("aqImg")) $("aqImg").innerHTML = allQrSvg;
    }
    const sv = $("aqImg") && $("aqImg").querySelector("svg");
    if (sv) { sv.style.width = "100%"; sv.style.height = "auto"; }
    $("aqPrint").onclick = async () => printQR("만능 출석 QR", [await allQrPage()]);
    $("aqDl").onclick = $("aqDl2").onclick = async () => dlQrImages([await allQrPage()], `${C}기_만능출석QR`);
    $("aqDlDays").onclick = async () => { const p = await attPages(false); if (p) dlQrImages(p, `${C}기_날짜별_출석QR_${p.length}장`); };
    $("aqDlToday").onclick = async () => { const p = await attPages(true); if (p) dlQrImages(p, `${C}기_오늘_출석QR`); };
    $("aqFull").onclick = showAllQrFull;
    if ($("lqDate")) $("lqDate").onchange = (e) => { lqDate = e.target.value; render(true); };
    $("lqPrint").onclick = async () => { const p = await lessonPages([lqDate]); if (p) printQR(`${U.fmtDay(lqDate)} 수업별 출석 QR (${p.length}장)`, p); };
    $("lqDl").onclick = async () => { const p = await lessonPages([lqDate]); if (p) dlQrImages(p, `${C}기_${lqDate}_수업별QR_${p.length}장`); };
    $("lqDlAll").onclick = async () => { const p = await lessonPages(U.eduDays(setting())); if (p) dlQrImages(p, `${C}기_전체_수업별QR_${p.length}장`); };
    app.querySelectorAll("[data-lq1]").forEach((b) => (b.onclick = async () => { const p = (await lessonPages([lqDate])) || []; const one = p.filter((x) => x.url.includes(encodeURIComponent("~" + b.dataset.lq1 + "."))); if (one.length) printQR("수업별 출석 QR", one); }));
    $("dqPrintToday").onclick = () => printAttQR(true);
    $("dqPrintAll").onclick = () => printAttQR(false);
    const setOff = async (v) => { await Store.update("settings", "main", { allQrOff: v }); U.toast(v ? "만능 QR을 껐습니다." : "만능 QR을 켰습니다.", "ok"); };
    if ($("aqOff")) $("aqOff").onclick = () => confirm("만능 QR을 끄면 날짜별 QR로만 출석할 수 있습니다. 끌까요?") && setOff(true);
    if ($("aqOn")) $("aqOn").onclick = () => setOff(false);
  }

  /* ================= 신청 ================= */
  function vReq() {
    const all = S.requests.slice().sort((a, b) => b.createdAt - a.createdAt);
    const list = reqFilter === "전체" ? all : all.filter((r) => r.status === reqFilter);
    const c = (k) => all.filter((r) => r.status === k).length;
    return `<h2>이석·결석 신청</h2>
      <div class="card">
        <div class="row mb">${["대기", "승인", "반려", "취소", "전체"].map((k) => `<button class="btn sm ${reqFilter === k ? "" : "line"}" data-rf="${k}">${k} ${k === "전체" ? all.length : c(k)}</button>`).join("")}</div>
        ${list.length ? `<div class="items">${list.map((r) => { const g = studentById(r.studentId).group;
          return `<div class="item ${r.status === "대기" ? "wait" : ""}">
            <div class="item-main">
              <div><span class="badge type">${esc(r.type)}</span> <b>${esc(r.name)}</b> <span class="small muted">${g ? g + "분임 · " : ""}${esc(r.dept)}</span></div>
              <div class="mt-xs"><b>${esc(U.reqWhen(r))}</b></div>
              <div class="small">${esc(r.reason)}</div>
              ${r.fileId ? `<div class="mt-xs"><button class="btn line sm" data-rqview="${r.id}">${r.type}계 보기</button> <span class="small muted">${esc(r.fileName || "")}${r.fileSize ? " · " + U.size(r.fileSize) : ""}</span></div>` : ""}
              ${r.adminMemo ? `<div class="small muted">담당자 메모: ${esc(r.adminMemo)}</div>` : ""}
              <div class="small muted">${U.fmtShort(r.createdAt)} 신청${r.decidedAt && r.status !== "대기" ? ` · ${U.fmtShort(r.decidedAt)} 처리` : ""}</div>
            </div>
            <div class="item-act">${U.badge(r.status)}${r.status === "대기" ? `<button class="btn danger-line sm" data-no="${r.id}">반려</button><button class="btn sm" data-ok="${r.id}">승인</button>` : r.status === "승인" || r.status === "반려" ? `<button class="btn ghost sm" data-undo="${r.id}">승인 대기로</button>` : ""}</div>
          </div>`; }).join("")}</div>` : `<p class="empty">${reqFilter === "전체" ? "" : reqFilter + " "}신청이 없습니다.</p>`}
      </div>`;
  }
  const deciding = new Set();
  async function decide(id, status) {
    const r = S.requests.find((x) => x.id === id);
    if (!r || deciding.has(id)) return;
    if (status !== "대기" && r.status !== "대기") return U.toast(`이미 ${U.ST_LABEL[r.status] || r.status} 처리된 신청입니다.`);
    let memo = r.adminMemo || "";
    const g = studentById(r.studentId).group;
    const info = `<dl class="kv"><dt>이름</dt><dd>${esc(r.name)} <span class="small muted">${g ? g + "분임 · " : ""}${esc(r.dept)}</span></dd><dt>종류</dt><dd>${esc(r.type)}</dd><dt>${r.type === "결석" ? "기간" : "날짜"}</dt><dd>${esc(r.type === "결석" ? U.reqWhen(r) : U.fmtDay(r.date))}</dd>${r.type === "이석" && r.from ? `<dt>시간</dt><dd>${esc(r.from)}~${esc(r.to)}${(r.lessons || []).length ? `<br><span class="small muted">${r.lessons.map((l) => esc(U.periodLabel(l) + " " + (l.title || ""))).join(", ")}</span>` : ""}</dd>` : ""}<dt>사유</dt><dd style="white-space:pre-wrap;font-weight:400">${esc(r.reason || "")}</dd></dl>`;
    if (status === "반려") {
      const a = await U.ask({ title: "반려할까요?", ok: "반려", okCls: "red", html: info, input: { label: "반려 사유 (교육생에게 보입니다)", required: true, requiredMsg: "반려 사유를 입력해야 반려할 수 있습니다.", value: memo, placeholder: "예: 증빙 서류를 첨부해 다시 신청해 주세요." } });
      if (!a) return; memo = a.value;
    } else if (status === "승인") {
      const a = await U.ask({ title: "승인할까요?", ok: "승인", html: info + (r.type === "결석" ? `<p class="small muted">승인하면 이 기간 출석부에 '공결'로 반영됩니다.</p>` : `<p class="small muted">승인하면 해당 수업이 출석부에 '이석'으로 반영됩니다.</p>`), input: { label: "메모 (선택, 교육생에게 보입니다)", value: memo } });
      if (!a) return; memo = a.value;
    } else if (!confirm(`${r.name} ${r.type} 신청을 '승인 대기'로 되돌릴까요?`)) return;
    deciding.add(id);
    app.querySelectorAll(`[data-ok="${id}"],[data-no="${id}"],[data-undo="${id}"]`).forEach((b) => { b.disabled = true; });
    try {
    await Store.set("requests", { ...r, status, adminMemo: memo, decidedAt: Date.now() });
    // 결석 승인 → 출석부 공결 반영 / 승인 취소 → 되돌림
    if (r.type === "결석") for (const d of U.reqDates(r)) {
      const aid = `${d}_${r.studentId}`;
      const a = S.attendance.find((x) => x.id === aid);
      if (status === "승인" && (!a || a.status === "결석")) await Store.set("attendance", { id: aid, date: d, studentId: r.studentId, status: "공결", memo: "결석 신청 승인", by: "admin", editedAt: Date.now() });
      if (status !== "승인" && a && a.status === "공결" && a.memo === "결석 신청 승인") await Store.del("attendance", aid);
    }
    U.toast(`${r.name} ${r.type} 신청: ${status === "대기" ? "승인 대기로 되돌림" : status + " 완료"}`, "ok");
    } catch (e) { U.toast("처리하지 못했습니다. " + U.errMsg(e, ""), "err"); app.querySelectorAll(`[data-ok="${id}"],[data-no="${id}"],[data-undo="${id}"]`).forEach((b) => { b.disabled = false; }); }
    finally { deciding.delete(id); }
  }
  function bReq() {
    app.querySelectorAll("[data-rf]").forEach((b) => (b.onclick = () => { reqFilter = b.dataset.rf; render(true); }));
    app.querySelectorAll("[data-ok]").forEach((b) => (b.onclick = () => decide(b.dataset.ok, "승인")));
    app.querySelectorAll("[data-no]").forEach((b) => (b.onclick = () => decide(b.dataset.no, "반려")));
    app.querySelectorAll("[data-undo]").forEach((b) => (b.onclick = () => decide(b.dataset.undo, "대기")));
    app.querySelectorAll("[data-rqview]").forEach((b) => (b.onclick = () => viewReqFile(S.requests.find((x) => x.id === b.dataset.rqview))));
  }
  async function viewReqFile(r) {
    if (!r || !r.fileId) return;
    try {
      const blob = await Store.getFile(r.fileId);
      if (!blob) return U.toast("파일이 없습니다.", "err");
      const url = URL.createObjectURL(blob), img = /^image\//.test(blob.type);
      const dl = `<button class="btn line sm" id="rqDl">내려받기</button>`;
      U.modal(`${r.name} · ${r.type}계`, `<p class="small muted">${esc(U.reqWhen(r))}</p>
        ${img ? `<img src="${url}" alt="${r.type}계" style="max-width:100%;border-radius:8px;border:1px solid var(--line)">` : `<p>${esc(r.fileName || "파일")} (${U.size(blob.size)})</p><a class="btn" href="${url}" target="_blank" rel="noopener">열기</a>`}
        <div class="row mt">${dl}</div>`);
      document.getElementById("rqDl").onclick = () => U.download(U.safeName(`${r.name}_${r.type}계_${r.date}`) + ((r.fileName || "").match(/\.\w+$/) || [""])[0], blob);
    } catch (e) { U.toast("불러오기 실패: " + e.message, "err"); }
  }

  /* ================= 공지 ================= */
  function vNotice() {
    const n = S.students.length;
    const list = S.notices.slice().sort((a, b) => b.createdAt - a.createdAt);
    const ed = editNotice ? S.notices.find((x) => x.id === editNotice) : null;
    return `<h2>공지사항</h2>
      <form class="card ${ed ? "hl" : ""}" id="ntForm"><h3>${ed ? "공지 수정" : "새 공지"}</h3>
        <label for="ntTitle">제목</label><input id="ntTitle" class="field" required value="${ed ? esc(ed.title) : ""}" ${noticeFresh ? 'data-fresh="1"' : ""}>
        <label for="ntBody">내용</label><textarea id="ntBody" rows="6" ${noticeFresh ? 'data-fresh="1"' : ""}>${ed ? esc(ed.body) : ""}</textarea>
        <div class="row mt"><label class="inline"><input type="checkbox" id="ntImp" ${ed && ed.important ? "checked" : ""} ${noticeFresh ? 'data-fresh="1"' : ""}> 중요 공지(맨 위 고정)</label><span class="grow"></span>
          ${ed ? `<button type="button" class="btn line" id="ntCancel">취소</button>` : ""}<button class="btn">${ed ? "수정 저장" : "공지 올리기"}</button></div>
        <p class="small muted">공지를 올리면 교육생 화면에 바로 표시되고, 알림을 켠 교육생 휴대폰에 알림이 갑니다. 앱이 완전히 닫혀 있으면 다음에 앱을 열 때 알립니다.</p>
      </form>
      <div class="card"><h3>공지 목록 (${list.length})</h3>
        ${list.length ? `<div class="tbl-wrap"><table><thead><tr><th>제목</th><th>올린 시각</th><th class="c">확인</th><th></th></tr></thead><tbody>
          ${list.map((x) => { const r = S.reads.filter((y) => y.noticeId === x.id).length;
            return `<tr><td>${x.important ? '<span class="pin">[중요]</span>' : ""}${esc(x.title)}</td><td class="small">${U.fmtDT(x.createdAt)}</td>
            <td class="c"><button class="btn line sm" data-reads="${x.id}">${r}/${n}명</button></td>
            <td class="right" style="white-space:nowrap"><button class="btn ghost sm" data-ned="${x.id}">수정</button><button class="btn ghost sm" data-ndel="${x.id}">삭제</button></td></tr>`; }).join("")}
        </tbody></table></div>` : `<p class="empty">공지가 없습니다.</p>`}
      </div>`;
  }
  function bNotice() {
    $("ntForm").onsubmit = async (e) => {
      e.preventDefault();
      const title = $("ntTitle").value.trim(), body = $("ntBody").value.trim(), important = $("ntImp").checked;
      if (!title) return;
      if (editNotice) {
        const cur = S.notices.find((x) => x.id === editNotice);
        await Store.set("notices", { ...cur, title, body, important, updatedAt: Date.now() });
        editNotice = null;
        U.toast("수정했습니다.", "ok");
      } else {
        await Store.set("notices", { title, body, important, createdAt: Date.now() });
        U.toast("공지를 올렸습니다.", "ok");
      }
      $("ntTitle").value = ""; $("ntBody").value = ""; $("ntImp").checked = false;
      document.activeElement && document.activeElement.blur();
      render(true);
    };
    if ($("ntCancel")) $("ntCancel").onclick = () => { editNotice = null; render(true); $("ntTitle").value = ""; $("ntBody").value = ""; $("ntImp").checked = false; };
    app.querySelectorAll("[data-ned]").forEach((b) => (b.onclick = () => { editNotice = b.dataset.ned; noticeFresh = true; render(true); noticeFresh = false; window.scrollTo(0, 0); }));
    app.querySelectorAll("[data-ndel]").forEach((b) => (b.onclick = async () => {
      const x = S.notices.find((y) => y.id === b.dataset.ndel);
      if (!confirm(`"${x.title}" 공지를 삭제할까요? 확인 기록도 함께 지워집니다.`)) return;
      await Store.delMany("reads", S.reads.filter((r) => r.noticeId === x.id).map((r) => r.id));
      await Store.del("notices", x.id);
    }));
    app.querySelectorAll("[data-reads]").forEach((b) => (b.onclick = () => showReads(b.dataset.reads)));
  }
  function showReads(nid) {
    const x = S.notices.find((y) => y.id === nid);
    const rows = studentsSorted().map((s) => ({ s, r: S.reads.find((y) => y.id === `${nid}_${s.id}`) }));
    const yes = rows.filter((o) => o.r), no = rows.filter((o) => !o.r);
    U.modal(`공지 확인 명단 — ${x.title}`, `
      <p><b>확인 ${yes.length}명</b> · 미확인 ${no.length}명</p>
      ${no.length ? `<h4>미확인</h4><p class="small">${no.map((o) => `${esc(o.s.name)}(${esc(o.s.dept)})`).join(", ")}</p>` : ""}
      <h4>확인</h4>
      ${yes.length ? `<div class="tbl-wrap"><table><thead><tr><th>분임</th><th>이름</th><th>소속과</th><th>확인 시각</th></tr></thead><tbody>
        ${yes.map((o) => `<tr><td>${o.s.group || "-"}</td><td>${esc(o.s.name)}</td><td>${esc(o.s.dept)}</td><td>${U.fmtDT(o.r.at)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted small">아직 확인한 사람이 없습니다.</p>`}
      <div class="mt"><button class="btn line sm" id="dlReads">이 공지 확인 명단 CSV</button></div>`);
    $("dlReads").onclick = () => U.downloadCSV(`${C}기_공지확인_${U.safeName(x.title)}.csv`, [["분임", "이름", "소속과", "확인여부", "확인시각"], ...rows.map((o) => [o.s.group || "", o.s.name, o.s.dept, o.r ? "확인" : "미확인", o.r ? U.fmtDT(o.r.at) : ""])]);
  }

  /* ================= 과제 ================= */
  function vTask() {
    const n = S.students.length;
    const list = S.assignments.slice().sort((a, b) => b.createdAt - a.createdAt);
    return `<h2>과제</h2>
      <form class="card" id="asForm"><h3>새 과제</h3>
        <label for="asTitle">과제명</label><input id="asTitle" class="field" required placeholder="예: 1주차 소감문">
        <label for="asDesc">안내</label><textarea id="asDesc" rows="4" placeholder="분량, 형식(HWP·PDF 등), 유의사항"></textarea>
        <label for="asDue">마감</label><input type="datetime-local" id="asDue">
        <div class="mt"><button class="btn">과제 등록</button></div>
      </form>
      <div class="card"><h3>과제 목록</h3>
        ${list.length ? `<div class="tbl-wrap"><table><thead><tr><th>과제명</th><th>마감</th><th class="c">제출</th><th></th></tr></thead><tbody>
          ${list.map((a) => { const subs = S.submissions.filter((s) => s.assignmentId === a.id);
            return `<tr><td><b>${esc(a.title)}</b></td><td class="small">${a.due ? esc(a.due.replace("T", " ")) : "-"}</td>
            <td class="c"><button class="btn line sm" data-subs="${a.id}">${subs.length}/${n}명</button></td>
            <td class="right" style="white-space:nowrap"><button class="btn sm" data-zip="${a.id}" ${subs.length ? "" : "disabled"}>ZIP 일괄 다운로드</button>
            <button class="btn ghost sm" data-aedit="${a.id}">수정</button><button class="btn ghost sm" data-adel="${a.id}">삭제</button></td></tr>`; }).join("")}
        </tbody></table></div>` : `<p class="empty">과제가 없습니다.</p>`}
      </div>`;
  }
  function bTask() {
    $("asForm").onsubmit = async (e) => {
      e.preventDefault();
      const title = $("asTitle").value.trim();
      if (!title) return;
      await Store.set("assignments", { title, desc: $("asDesc").value.trim(), due: $("asDue").value, createdAt: Date.now() });
      $("asTitle").value = ""; $("asDesc").value = ""; $("asDue").value = "";
      document.activeElement && document.activeElement.blur();
      U.toast("과제를 등록했습니다.", "ok");
      render(true);
    };
    app.querySelectorAll("[data-subs]").forEach((b) => (b.onclick = () => showSubs(b.dataset.subs)));
    app.querySelectorAll("[data-zip]").forEach((b) => (b.onclick = () => zipTask(b.dataset.zip, b)));
    app.querySelectorAll("[data-aedit]").forEach((b) => (b.onclick = () => {
      const a = S.assignments.find((x) => x.id === b.dataset.aedit);
      const m = U.modal("과제 수정", `<form id="aeForm"><label for="aeTitle">과제명</label><input id="aeTitle" class="field" value="${esc(a.title)}">
        <label for="aeDesc">안내</label><textarea id="aeDesc" rows="5">${esc(a.desc || "")}</textarea>
        <label for="aeDue">마감</label><input type="datetime-local" id="aeDue" value="${esc(a.due || "")}">
        <div class="mt"><button class="btn">저장</button></div></form>`);
      $("aeForm").onsubmit = async (e) => {
        e.preventDefault();
        await Store.set("assignments", { ...a, title: $("aeTitle").value.trim() || a.title, desc: $("aeDesc").value.trim(), due: $("aeDue").value, updatedAt: Date.now() });
        m.close();
      };
    }));
    app.querySelectorAll("[data-adel]").forEach((b) => (b.onclick = async () => {
      const a = S.assignments.find((x) => x.id === b.dataset.adel);
      const subs = S.submissions.filter((s) => s.assignmentId === a.id);
      if (!confirm(`"${a.title}" 과제를 삭제할까요? 제출물 ${subs.length}건도 함께 지워집니다.`)) return;
      for (const s of subs) if (s.fileId) await Store.delFile(s.fileId);
      await Store.delMany("submissions", subs.map((s) => s.id));
      await Store.del("assignments", a.id);
    }));
  }
  function subRows(aid) {
    return studentsSorted().map((s) => ({ s, sub: S.submissions.find((x) => x.id === `${aid}_${s.id}`) }));
  }
  function showSubs(aid) {
    const a = S.assignments.find((x) => x.id === aid);
    const rows = subRows(aid);
    const done = rows.filter((r) => r.sub).length;
    const m = U.modal(`제출 현황 — ${a.title}`, `
      <div class="row between mb"><span><b>제출 ${done}명</b> · 미제출 ${rows.length - done}명</span>
        <span><button class="btn line sm" id="subCsv">제출 현황 CSV</button> <button class="btn sm" id="subZip" ${done ? "" : "disabled"}>ZIP 일괄 다운로드</button></span></div>
      <div class="tbl-wrap"><table><thead><tr><th>분임</th><th>이름</th><th>소속과</th><th>상태</th><th>제출 시각</th><th>내용</th><th>파일</th></tr></thead><tbody>
        ${rows.map(({ s, sub }) => `<tr><td>${s.group || "-"}</td><td>${esc(s.name)}</td><td class="small">${esc(s.dept)}</td>
          <td>${U.badge(sub ? (sub.late ? "지각제출" : "제출") : "미제출")}</td><td class="small">${sub ? U.fmtDT(sub.submittedAt) : ""}</td>
          <td class="small" style="max-width:280px">${sub && sub.text ? (sub.text.length > 80 ? esc(sub.text.slice(0, 80)) + `… <button class="btn ghost sm" data-full="${sub.id}">전체</button>` : U.nl2br(sub.text)) : ""}</td>
          <td>${sub && sub.fileId ? `<button class="btn line sm" data-fdl="${sub.fileId}" data-fname="${esc(fileLabel(a, s, sub))}">${esc(sub.fileName)} (${U.size(sub.fileSize || 0)})</button>` : ""}</td></tr>`).join("")}
      </tbody></table></div>`, { wide: true });
    m.el.querySelectorAll("[data-fdl]").forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      try { const blob = await Store.getFile(b.dataset.fdl); blob ? U.download(b.dataset.fname, blob) : U.toast("파일이 없습니다.", "err"); }
      catch (e) { U.toast("내려받기 실패: " + e.message, "err"); }
      b.disabled = false;
    }));
    m.el.querySelectorAll("[data-full]").forEach((b) => (b.onclick = () => {
      const sub = S.submissions.find((x) => x.id === b.dataset.full);
      U.modal(`${sub.name} 제출 내용`, `<div class="notice-body">${U.nl2br(sub.text)}</div>`);
    }));
    $("subCsv").onclick = () => U.downloadCSV(`${C}기_과제제출_${U.safeName(a.title)}.csv`, taskCsvRows([a]));
    $("subZip").onclick = (e) => zipTask(aid, e.target);
  }
  const fileLabel = (a, s, sub) => U.safeName(`${s.group ? s.group + "분임_" : ""}${s.name}_${s.dept}_${sub.fileName}`);
  async function zipTask(aid, btn) {
    const a = S.assignments.find((x) => x.id === aid);
    const rows = subRows(aid).filter((r) => r.sub);
    // 명단에서 지워진 사람의 제출물도 포함
    S.submissions.filter((x) => x.assignmentId === aid && !rows.some((r) => r.sub.id === x.id)).forEach((x) => rows.push({ s: { name: x.name, dept: x.dept, group: 0 }, sub: x }));
    if (!rows.length) return;
    const old = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = "묶는 중…"; }
    try {
      const files = [];
      let i = 0;
      for (const { s, sub } of rows) {
        i++;
        if (btn) btn.textContent = `묶는 중… ${i}/${rows.length}`;
        const base = U.safeName(`${s.group ? s.group + "분임_" : ""}${s.name}_${s.dept}`);
        if (sub.fileId) {
          const blob = await Store.getFile(sub.fileId);
          if (blob) files.push({ name: `${base}_${U.safeName(sub.fileName)}`, data: new Uint8Array(await blob.arrayBuffer()) });
        }
        if (sub.text) files.push({ name: `${base}_제출글.txt`, data: "\ufeff" + sub.text });
      }
      files.push({ name: "_제출현황.csv", data: U.csv(taskCsvRows([a])) });
      U.download(`${C}기_${U.safeName(a.title)}_제출물.zip`, U.zip(files));
      U.toast(`${rows.length}명 제출물을 내려받았습니다.`, "ok");
    } catch (e) {
      U.toast("ZIP 만들기 실패: " + e.message, "err");
    }
    if (btn) { btn.disabled = false; btn.textContent = old; }
  }

  /* ================= 분임 게시판 ================= */
  function vBoard() {
    const gmax = groupMax();
    const posts = S.posts.filter((p) => !boardGroup || p.group === boardGroup).sort((a, b) => b.createdAt - a.createdAt);
    const cnt = (g) => S.posts.filter((p) => p.group === g).length;
    return `<h2>분임 게시판</h2>
      <div class="card"><div class="row">
        <button class="btn sm ${boardGroup ? "line" : ""}" data-bg="0">전체 ${S.posts.length}</button>
        ${Array.from({ length: gmax }, (_, i) => i + 1).map((g) => `<button class="btn sm ${boardGroup === g ? "" : "line"}" data-bg="${g}">${g}분임 ${cnt(g)}</button>`).join("")}
      </div>${gmax ? "" : `<p class="small muted mt">분임이 아직 배정되지 않았습니다.</p>`}</div>
      ${posts.length ? posts.map((p) => {
        const cm = S.comments.filter((c) => c.postId === p.id).sort((a, b) => a.createdAt - b.createdAt);
        return `<div class="post"><div class="row between"><span class="meta"><b>${p.group}분임</b> · <b>${esc(p.name)}</b> ${esc(p.dept || "")} · ${U.fmtDT(p.createdAt)}</span>
          <button class="btn ghost sm" data-pdel="${p.id}">삭제</button></div>
          <div class="body">${U.nl2br(p.body)}</div>
          ${cm.length ? `<div class="cmts">${cm.map((c) => `<div class="cmt"><b>${esc(c.name)}</b> ${U.nl2br(c.body)} <span class="small muted">${U.fmtShort(c.createdAt)}</span> <button class="btn ghost sm" data-cdel="${c.id}" aria-label="댓글 삭제">${IC("x")}</button></div>`).join("")}</div>` : ""}</div>`;
      }).join("") : `<div class="card"><p class="empty">글이 없습니다.</p></div>`}`;
  }
  function bBoard() {
    app.querySelectorAll("[data-bg]").forEach((b) => (b.onclick = () => { boardGroup = parseInt(b.dataset.bg, 10) || 0; render(true); }));
    app.querySelectorAll("[data-pdel]").forEach((b) => (b.onclick = async () => {
      if (!confirm("이 글을 삭제할까요?")) return;
      const id = b.dataset.pdel;
      await Store.delMany("comments", S.comments.filter((c) => c.postId === id).map((c) => c.id));
      await Store.del("posts", id);
    }));
    app.querySelectorAll("[data-cdel]").forEach((b) => (b.onclick = () => confirm("댓글을 삭제할까요?") && Store.del("comments", b.dataset.cdel)));
  }

  /* ================= 수업시간표 ================= */
  let ttWeek = null;
  let pdFormKey = null;
  function vTT() {
    const st = setting(), ds = U.eduDays(st), t = U.today();
    /* 교시 시간 칸: 저장된 값이 바뀌면 새 값으로 채움 (처음 불러올 때 기본값이 남지 않게) */
    const pdKey = JSON.stringify(st.periods || null), pdFr = pdKey !== pdFormKey ? ' data-fresh="1"' : "";
    pdFormKey = pdKey;
    const W = U.weeks(ds);
    if (!W.length) return `<h2>수업시간표</h2><div class="card"><p>먼저 교육일을 정해 주세요.</p>
      <div class="row"><label class="inline">시작일 <input type="date" id="ttStart"></label>
      <label class="inline">4주차 수업일 <select id="ttLast"><option value="5">월~금</option><option value="3" selected>월~수</option><option value="4">월~목</option></select></label>
      <button class="btn" id="ttMake">4주 교육일 만들기</button></div>
      <p class="small muted mt">또는 시간표 PDF를 바로 넣으면 PDF의 날짜로 교육일까지 만듭니다.</p>
      <label class="btn line sm" style="cursor:pointer">시간표 PDF 넣기<input type="file" id="ttPdf" accept="application/pdf,.pdf" hidden></label></div>`;
    if (!ttWeek || ttWeek > W.length) ttWeek = (U.weekOf(ds, t) || W[0]).no;
    const w = W[ttWeek - 1];
    const cnt = S.lessons.filter((l) => w.days.includes(l.date)).length;
    return `<h2>수업시간표</h2>
      <div class="card">
        <div class="row between mb">
          <div class="row">${W.map((x) => `<button class="btn ${x.no === ttWeek ? "" : "line"} sm" data-ttw="${x.no}">${x.no}주차</button>`).join("")}</div>
          <div class="row"><label class="btn sm" style="cursor:pointer">시간표 PDF 넣기<input type="file" id="ttPdf" accept="application/pdf,.pdf" hidden></label><button class="btn line sm" id="ttPrint">이 주 출력</button><button class="btn line sm" id="ttPaste">엑셀에서 붙여넣기</button><button class="btn line sm" id="ttCsv">CSV 받기</button></div>
        </div>
        <div class="row between"><b>${ttWeek}주차 · ${U.fmtDay(w.days[0])} ~ ${U.fmtDay(w.days[w.days.length - 1])}</b><span class="small muted">수업 ${cnt}개 · 빈칸(+)을 눌러 넣고, 수업을 눌러 고치며, 날짜를 눌러 그날 강의장을 적습니다</span></div>
        ${U.ttLegend()}
        ${U.ttTable(S.lessons, w, st, { edit: true, today: t })}
        ${ttWeek > 1 ? `<div class="row mt"><button class="btn ghost sm" id="ttCopyPrev">${ttWeek - 1}주차 시간표를 이 주로 복사</button></div>` : ""}
      </div>
      <div class="card"><h3>교시 시간</h3>
        <div class="small" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:8px">${U.periods(st).map((p) => `<span class="row" style="gap:6px"><b style="width:44px">${p.no}교시</b><input type="time" id="pd_${p.no}_f"${pdFr} value="${p.from}" style="width:135px">~<input type="time" id="pd_${p.no}_t"${pdFr} value="${p.to}" style="width:135px"></span>`).join("")}</div>
        <div class="row mt"><button class="btn line sm" id="ttPdSave">교시 시간 저장</button><span class="small muted">교시 시간은 과목별 출석 시간(시작 10분 전~30분 후) 계산에 쓰입니다.</span></div>
      </div>`;
  }
  function lessonForm(l, date, period) {
    const st = setting(), P = U.periods(st), ds = U.eduDays(st);
    l = l || { date, period, span: 1, kind: "이론" };
    const m = U.modal(l.id ? "수업 고치기" : "수업 넣기", `
      <form id="lsForm">
        <div class="row"><label class="inline">날짜 <select id="lsDate">${ds.map((d) => `<option value="${d}" ${d === l.date ? "selected" : ""}>${U.fmtDay(d)}</option>`).join("")}</select></label>
          <label class="inline">시작 <select id="lsP">${P.map((p) => `<option value="${p.no}" ${p.no === l.period ? "selected" : ""}>${p.no}교시 ${p.from}</option>`).join("")}</select></label>
          <label class="inline">연속 <select id="lsSpan">${P.map((p) => `<option value="${p.no}" ${p.no === (l.span || 1) ? "selected" : ""}>${p.no}교시</option>`).join("")}</select></label></div>
        <label for="lsTitle">과목명</label><input id="lsTitle" class="field" required value="${esc(l.title || "")}" placeholder="예: 하도급법 심결 사례">
        <label for="lsInst">강사 (소속·이름·직급)</label><input id="lsInst" class="field" value="${esc(l.instructor || "")}" placeholder="예: 기업거래심판 원준희 사무관">
        <label for="lsRoom">강의장 (그날 강의장과 다를 때만)</label><input id="lsRoom" class="field" value="${esc(l.room || "")}" placeholder="예: 2동 심판정">
        <label>구분</label><div class="row">${Object.keys(U.KIND_CLS).map((k) => `<label class="inline ${U.KIND_CLS[k]}" style="padding:4px 10px;border-radius:99px"><input type="radio" name="lsKind" value="${k}" ${k === (l.kind || "이론") ? "checked" : ""}> ${U.KIND_LABEL[k]}</label>`).join("")}</div>
        <div class="row mt"><button class="btn">저장</button>${l.id ? `<button type="button" class="btn red" id="lsDel">삭제</button>` : ""}</div>
      </form>`);
    $("lsForm").onsubmit = async (e) => {
      e.preventDefault();
      const v = { date: $("lsDate").value, period: +$("lsP").value, span: +$("lsSpan").value, title: $("lsTitle").value.trim(), instructor: $("lsInst").value.trim(), room: $("lsRoom").value.trim(), kind: (document.querySelector("[name=lsKind]:checked") || {}).value || "이론" };
      if (v.period + v.span - 1 > P.length) return U.toast(`${P.length}교시를 넘습니다. 연속 교시 수를 줄이세요.`, "err");
      const clash = S.lessons.find((x) => x.id !== l.id && x.date === v.date && x.period <= v.period + v.span - 1 && v.period <= x.period + (x.span || 1) - 1);
      if (clash) return U.toast(`같은 시간에 "${clash.title}" 수업이 있습니다.`, "err");
      await Store.set("lessons", l.id ? { ...l, ...v, id: l.id } : v);
      m.close(); U.toast("저장했습니다.", "ok");
    };
    if ($("lsDel")) $("lsDel").onclick = async () => { if (!confirm(`"${l.title}" 수업을 지울까요?`)) return; await Store.del("lessons", l.id); m.close(); };
  }
  /* 저장 전 검사: 겹치는 교시, 하루 교시 수 초과, 교육일이 아닌 날, 과목명 없음 */
  function lessonIssues(ls, replaceDays) {
    const st = setting(), P = U.periods(st).length, ds = new Set(U.eduDays(st)), out = [];
    const keep = S.lessons.filter((l) => !(replaceDays && replaceDays.has(l.date)));
    const all = [...keep.map((l) => ({ ...l, old: true })), ...ls];
    ls.forEach((l, i) => {
      const tag = `${U.fmtDay(l.date)} ${l.period}교시 "${l.title || "(과목명 없음)"}"`;
      if (!l.title) out.push(`${tag}: 과목명이 비어 있습니다.`);
      if (l.period + (l.span || 1) - 1 > P) out.push(`${tag}: ${P}교시를 넘습니다.`);
      if (!ds.has(l.date)) out.push(`${tag}: 교육일에 없는 날짜입니다.`);
      const clash = all.find((x) => x !== l && x.date === l.date && x.period <= l.period + (l.span || 1) - 1 && l.period <= x.period + (x.span || 1) - 1 && (x.old || all.indexOf(x) < all.indexOf(l)));
      if (clash) out.push(`${tag}: ${clash.old ? "기존 수업" : "같이 넣는 수업"} "${clash.title}"(${clash.period}교시)과 시간이 겹칩니다.`);
    });
    return out;
  }
  const issueBox = (iss) => iss.length ? `<div class="issue-box"><b>저장 전 확인할 점 ${iss.length}건</b><ul>${iss.slice(0, 12).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${iss.length > 12 ? `<div class="small">외 ${iss.length - 12}건</div>` : ""}<div class="small">고칠 것이 없으면 [검토 완료 후 저장]을 한 번 더 누르세요.</div></div>` : "";
  async function importPdf(file) {
    const st = setting(), ds = U.eduDays(st);
    U.toast("PDF를 읽는 중입니다…");
    let res;
    try {
      const ref = ds[0] || U.today();
      res = await U.readTimetablePdf(file, { periods: U.periods(st), year: +ref.slice(0, 4), refMonth: +ref.slice(5, 7) });
    } catch (e) { return U.toast("PDF를 읽지 못했습니다: " + e.message, "err"); }
    const L = res.lessons;
    const kinds = Object.keys(U.KIND_CLS), P = U.periods(st);
    const newDays = [...new Set(L.map((l) => l.date))].sort();
    const m = U.modal(`시간표 PDF 확인 — ${file.name}`, `
      ${res.warn.map((w) => `<p class="small" style="color:var(--bad)">${esc(w)}</p>`).join("")}
      <p class="small">PDF에서 수업 <b>${L.length}개</b>, 날짜 <b>${newDays.length}일</b>${newDays.length ? ` (${U.fmtDay(newDays[0])} ~ ${U.fmtDay(newDays[newDays.length - 1])})` : ""}을 찾았습니다. 합친 칸·줄바꿈 때문에 틀릴 수 있으니 <b>확인하고 고친 뒤</b> 넣으세요. 체크를 끄면 그 줄은 빠집니다.</p>
      ${Object.keys(res.dayRooms).length ? `<details><summary class="small">날짜별 강의장 ${Object.keys(res.dayRooms).length}일</summary><div class="small">${Object.entries(res.dayRooms).map(([d, r]) => `${U.fmtDay(d)}: <input data-pdr="${d}" value="${esc(r)}" style="width:220px">`).join("<br>")}</div></details>` : ""}
      <div class="tbl-wrap" style="max-height:52vh;overflow:auto"><table><thead><tr><th></th><th>날짜</th><th>교시</th><th>연속</th><th>과목</th><th>강사</th><th>강의장</th><th>구분</th></tr></thead><tbody>
        ${L.map((l, i) => `<tr><td><input type="checkbox" data-pi="${i}" checked></td><td class="small">${U.fmtDay(l.date)}</td>
          <td><select id="pp_${i}">${P.map((p) => `<option ${p.no === l.period ? "selected" : ""}>${p.no}</option>`).join("")}</select></td>
          <td><select id="ps_${i}">${P.map((p) => `<option ${p.no === l.span ? "selected" : ""}>${p.no}</option>`).join("")}</select></td>
          <td><input id="pt_${i}" value="${esc(l.title)}" style="width:220px"></td><td><input id="pn_${i}" value="${esc(l.instructor)}" style="width:190px"></td>
          <td><input id="pr_${i}" value="${esc(l.room)}" style="width:110px"></td>
          <td><select id="pk_${i}">${kinds.map((k) => `<option value="${k}" ${k === l.kind ? "selected" : ""}>${U.KIND_LABEL[k]}</option>`).join("")}</select></td></tr>`).join("")}
      </tbody></table></div>
      <label class="inline mt"><input type="checkbox" id="pdReplace" checked> PDF에 있는 날짜의 기존 수업은 지우고 바꾸기</label>
      ${newDays.some((d) => !ds.includes(d)) ? `<label class="inline mt"><input type="checkbox" id="pdDays" checked> 교육일에 없는 날짜 ${newDays.filter((d) => !ds.includes(d)).length}일을 교육일에 더하기</label>` : ""}
      <div id="pdIss"></div>
      <div class="row mt"><button class="btn" id="pdGo" ${L.length ? "" : "disabled"}>저장 전 검토</button></div>`, { wide: true });
    let pdSig = "";
    $("pdGo").onclick = async () => {
      const pick = L.map((l, i) => ({ ...l, period: +$(`pp_${i}`).value, span: +$(`ps_${i}`).value, title: $(`pt_${i}`).value.trim(), instructor: $(`pn_${i}`).value.trim(), room: $(`pr_${i}`).value.trim(), kind: $(`pk_${i}`).value, on: document.querySelector(`[data-pi="${i}"]`).checked }))
        .filter((l) => l.on && l.title).map(({ on, ...l }) => ({ ...l, span: Math.min(l.span, P.length - l.period + 1) }));
      const iss = lessonIssues(pick.map((l) => (($("pdDays") && $("pdDays").checked) ? { ...l, _ok: 1 } : l)), $("pdReplace").checked ? new Set(newDays) : null).filter((x) => !($("pdDays") && $("pdDays").checked && /교육일에 없는/.test(x)));
      const sig = JSON.stringify(pick) + iss.length;
      if (sig !== pdSig) { pdSig = sig; $("pdIss").innerHTML = issueBox(iss) || `<p class="small" style="color:var(--ok)">${IC("check")} 검토 결과 문제가 없습니다.</p>`; $("pdGo").textContent = "검토 완료 후 저장"; return; }
      if ($("pdReplace").checked) { const dd = new Set(newDays); await Store.delMany("lessons", S.lessons.filter((l) => dd.has(l.date)).map((l) => l.id)); }
      for (const l of pick) await Store.set("lessons", l);
      const rooms = { ...(setting().dayRooms || {}) };
      document.querySelectorAll("[data-pdr]").forEach((i) => { if (i.value.trim()) rooms[i.dataset.pdr] = i.value.trim(); });
      const days = $("pdDays") && $("pdDays").checked ? U.eduDays({ eduDays: ds.concat(newDays).join("\n") }).join("\n") : setting().eduDays;
      await Store.update("settings", "main", { dayRooms: rooms, eduDays: days });
      m.close(); U.toast(`수업 ${pick.length}개를 넣었습니다.`, "ok");
    };
  }
  function bTT() {
    $("ttPdf").onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) importPdf(f); };
    if ($("ttMake")) {
      $("ttMake").onclick = async () => {
        const d = U.fourWeeks($("ttStart").value, +$("ttLast").value);
        if (!d.length) return U.toast("시작일을 고르세요.", "err");
        await Store.update("settings", "main", { eduDays: d.join("\n") });
        U.toast(`교육일 ${d.length}일을 만들었습니다.`, "ok");
      };
      return;
    }
    const st = setting(), W = U.weeks(U.eduDays(st)), w = W[ttWeek - 1];
    app.querySelectorAll("[data-ttw]").forEach((b) => (b.onclick = () => { ttWeek = +b.dataset.ttw; render(true); }));
    app.querySelectorAll("[data-ttadd]").forEach((c) => (c.onclick = () => { const [d, p] = c.dataset.ttadd.split("|"); lessonForm(null, d, +p); }));
    app.querySelectorAll("[data-tt]").forEach((c) => (c.onclick = () => lessonForm(S.lessons.find((l) => l.id === c.dataset.tt))));
    app.querySelectorAll("[data-ttroom]").forEach((c) => (c.onclick = async () => {
      const d = c.dataset.ttroom, rooms = { ...(setting().dayRooms || {}) };
      const v = prompt(`${U.fmtDay(d)} 강의장 (예: 1동 355호, 오전/오후가 다르면 "2동 343호 / 1동 355호")`, rooms[d] || "");
      if (v === null) return;
      if (v.trim()) rooms[d] = v.trim(); else delete rooms[d];
      await Store.update("settings", "main", { dayRooms: rooms });
    }));
    $("ttPdSave").onclick = async () => {
      const p = U.periods(st).map((x) => [$(`pd_${x.no}_f`).value || x.from, $(`pd_${x.no}_t`).value || x.to]);
      await Store.update("settings", "main", { periods: p });
      U.toast("교시 시간을 저장했습니다.", "ok");
    };
    if ($("ttCopyPrev")) $("ttCopyPrev").onclick = async () => {
      const prev = W[ttWeek - 2];
      const src = S.lessons.filter((l) => prev.days.includes(l.date));
      if (!src.length) return U.toast("지난주 시간표가 비어 있습니다.", "err");
      if (S.lessons.some((l) => w.days.includes(l.date)) && !confirm("이 주에 이미 수업이 있습니다. 지우고 복사할까요?")) return;
      await Store.delMany("lessons", S.lessons.filter((l) => w.days.includes(l.date)).map((l) => l.id));
      const dow = (d) => (new Date(d + "T00:00").getDay() + 6) % 7;
      for (const l of src) { const nd = w.days.find((d) => dow(d) === dow(l.date)); if (nd) { const { id, ...rest } = l; await Store.set("lessons", { ...rest, date: nd }); } }
      U.toast("복사했습니다.", "ok");
    };
    $("ttPrint").onclick = () => {
      const m = U.modal(`${C}기 ${ttWeek}주차 수업시간표`, `<div class="row between noprint mb"><span class="small muted">가로 방향으로 출력하세요.</span><button class="btn" id="ttDoPrint">인쇄</button></div>
        <h3>${esc(st.title || "")} · ${ttWeek}주차</h3>${U.ttLegend()}${U.ttTable(S.lessons, w, st, {})}`, { wide: true });
      $("ttDoPrint").onclick = () => { document.body.classList.add("printing"); window.print(); setTimeout(() => document.body.classList.remove("printing"), 500); };
    };
    $("ttCsv").onclick = () => U.downloadCSV(`${C}기_수업시간표.csv`, [["날짜", "시작교시", "교시수", "과목", "강사", "강의장", "구분", "시간"],
      ...S.lessons.slice().sort((a, b) => a.date.localeCompare(b.date) || a.period - b.period).map((l) => [l.date, l.period, l.span || 1, l.title, l.instructor || "", l.room || (st.dayRooms || {})[l.date] || "", l.kind, U.lessonTime(l, st)])]);
    $("ttPaste").onclick = () => {
      const m = U.modal("엑셀에서 시간표 붙여넣기", `
        <p class="small">엑셀에서 아래 순서의 열을 복사해 붙여 넣으세요 (첫 줄 제목은 있어도 됩니다).</p>
        <p class="small"><code>날짜 · 시작교시 · 교시수 · 과목 · 강사 · 강의장 · 구분(이론/실습/활동/기타)</code></p>
        <p class="small muted">예) 2027-01-04 ⇥ 1 ⇥ 2 ⇥ 입소식 및 교육 안내 ⇥ 운영지원과 ⇥ 1동 355호 ⇥ 기타</p>
        <textarea id="ttTxt" rows="10" class="field" placeholder="여기에 붙여넣기"></textarea>
        <label class="inline mt"><input type="checkbox" id="ttReplace"> 붙여 넣는 날짜의 기존 수업은 지우고 바꾸기</label>
        <div id="ttIss"></div>
        <div class="row mt"><button class="btn" id="ttDoPaste">저장 전 검토</button><span class="small muted" id="ttPrev"></span></div>`, { wide: true });
      let ttSig = "";
      const resetBtn = () => { ttSig = ""; $("ttDoPaste").textContent = "저장 전 검토"; $("ttIss").innerHTML = ""; };
      $("ttTxt").oninput = () => { $("ttPrev").textContent = `${U.parseLessons($("ttTxt").value).length}개 수업 인식`; resetBtn(); };
      $("ttReplace").onchange = resetBtn;
      $("ttDoPaste").onclick = async () => {
        const ls = U.parseLessons($("ttTxt").value);
        if (!ls.length) return U.toast("인식된 수업이 없습니다. 첫 열이 날짜(YYYY-MM-DD)인지 확인하세요.", "err");
        const iss = lessonIssues(ls, $("ttReplace").checked ? new Set(ls.map((l) => l.date)) : null);
        const sig = $("ttTxt").value + $("ttReplace").checked;
        if (sig !== ttSig) { ttSig = sig; $("ttIss").innerHTML = issueBox(iss) || `<p class="small" style="color:var(--ok)">${IC("check")} 검토 결과 문제가 없습니다.</p>`; $("ttDoPaste").textContent = "검토 완료 후 저장"; return; }
        if ($("ttReplace").checked) { const dd = new Set(ls.map((l) => l.date)); await Store.delMany("lessons", S.lessons.filter((l) => dd.has(l.date)).map((l) => l.id)); }
        for (const l of ls) await Store.set("lessons", l);
        m.close(); U.toast(`${ls.length}개 수업을 넣었습니다.`, "ok");
      };
    };
  }

  /* ================= 설문조사 ================= */
  const svResp = {};
  function loadSvResp(sv, force) {
    if (!sv.csvUrl) return;
    const r = svResp[sv.id];
    if (!force && r && (r.loading || Date.now() - r.at < 60000)) return;
    svResp[sv.id] = { ...(r || {}), loading: true, at: Date.now() };
    U.fetchResponses(sv.csvUrl, force ? 0 : 60000).then((data) => { svResp[sv.id] = { data, at: Date.now() }; schedule(); })
      .catch((e) => { svResp[sv.id] = { err: e.message, at: Date.now() }; schedule(); });
  }
  const svDone = (sv, s) => { const l = S.surveyLogs.find((x) => x.id === `${sv.id}_${s.id}`); const r = svResp[sv.id] && svResp[sv.id].data; return !!(l && l.doneAt) || (r ? U.responded(r, s.name, s.dept) : false); };
  /* ---------- 교육 만족도 설문(앱) 분석 ---------- */
  let evSel = "all";
  function evData(sel) {
    const st = setting(), t = U.today();
    const days = U.eduDays(st).filter((d) => d <= t && U.evLessons(S.lessons, d).length);
    const ds = sel === "all" ? days : days.filter((d) => d === sel);
    const studs = SS().sort(U.byGroupName);
    const evs = S.surveyLogs.filter((l) => U.isEval(l) && ds.includes(l.date) && studs.some((s) => s.id === l.studentId && U.inRange(s, l.date)));
    const byDay = ds.map((d) => { const tg = studs.filter((s) => U.inRange(s, d)); const r = evs.filter((e) => e.date === d); const ids = new Set(r.map((e) => e.studentId)); return { d, n: tg.length, k: r.length, q1: U.mean(r.map((e) => e.q1)), miss: tg.filter((s) => !ids.has(s.id)) }; });
    const lessons = [];
    ds.forEach((d) => {
      const keys = new Map();
      U.evLessons(S.lessons, d).forEach((l) => keys.set(l.id, { title: l.title, instructor: l.instructor || "", period: l.period }));
      evs.filter((e) => e.date === d).forEach((e) => Object.keys(e.lessons || {}).forEach((id) => { if (!keys.has(id)) keys.set(id, { title: e.lessons[id].title, instructor: e.lessons[id].instructor, period: e.lessons[id].period }); }));
      keys.forEach((info, id) => {
        const rs = evs.filter((e) => e.date === d && e.lessons && e.lessons[id] && !e.lessons[id].skip).map((e) => e.lessons[id]);
        const items = U.EV.items.map((_, i) => U.mean(rs.map((r) => r.s && r.s[i])));
        const tc = {}; U.EV.time.forEach((x) => (tc[x] = rs.filter((r) => r.time === x).length));
        lessons.push({ d, id, ...info, k: rs.length, skip: evs.filter((e) => e.date === d && e.lessons && e.lessons[id] && e.lessons[id].skip).length, items, avg: U.mean(items), tc });
      });
    });
    const inst = {};
    lessons.forEach((L) => { const key = L.instructor || "(강사 없음)"; (inst[key] = inst[key] || { name: key, rows: [] }).rows.push(L); });
    const instList = Object.values(inst).map((x) => ({ name: x.name, n: x.rows.length, k: x.rows.reduce((s, r) => s + r.k, 0), avg: U.mean(x.rows.map((r) => r.avg)), items: U.EV.items.map((_, i) => U.mean(x.rows.map((r) => r.items[i]))) })).sort((a, b) => (b.avg || 0) - (a.avg || 0));
    const latest = {}; evs.forEach((e) => { if (!latest[e.studentId] || (e.updatedAt || 0) > (latest[e.studentId].updatedAt || 0)) latest[e.studentId] = e; });
    const prof = Object.values(latest);
    const dist = (key, opts) => opts.map((o) => [o, prof.filter((p) => p[key] === o).length]);
    const q1d = U.EV.sat.map((o, i) => [o, evs.filter((e) => e.q1 === i + 1).length]);
    return { days, ds, evs, byDay, lessons, instList, prof, dist, q1d, studs, total: byDay.reduce((a, x) => a + x.n, 0) };
  }
  function evDistHtml(title, pairs) {
    const tot = pairs.reduce((s, p) => s + p[1], 0);
    return `<div class="card"><h3>${esc(title)}</h3>${U.hbars(pairs.map(([l, v]) => ({ label: l, value: U.pct(v, tot), max: 100, text: `${v}명` })))}</div>`;
  }
  function vEval() {
    const D = evData(evSel);
    const resp = D.evs.length, rate = U.pct(resp, D.total);
    const q1 = U.mean(D.evs.map((e) => e.q1)), lav = U.mean(D.lessons.map((l) => l.avg));
    const sugs = D.evs.filter((e) => e.suggestion).sort((a, b) => a.date.localeCompare(b.date));
    const miss = D.byDay.filter((x) => x.miss.length);
    return `<div class="card"><div class="row between"><h3>교육 만족도 설문 (앱)</h3>
        <select id="evSel" class="field" style="width:auto"><option value="all">전체 기간 (${D.days.length}일)</option>${D.days.slice().reverse().map((d) => `<option value="${d}" ${d === evSel ? "selected" : ""}>${U.fmtDay(d)}</option>`).join("")}</select></div>
      <p class="small muted">교육생이 앱 <b>설문</b> 탭에서 날짜별로 작성합니다(일반적 사항 · 전반 만족도 · 수업별 강의시간과 7개 항목 · 건의사항). 작성하지 않은 날은 나중에도 작성할 수 있습니다.</p>
      <div class="stats">
        <div class="stat"><b>${resp}<small style="font-size:.9rem">/${D.total}</small></b><span>응답 (${U.pctTxt(rate)})</span></div>
        <div class="stat"><b>${U.f2(q1)}</b><span>전반 만족도 (5점)</span></div>
        <div class="stat"><b>${U.f2(lav)}</b><span>수업 평가 평균 (5점)</span></div>
      </div>
      <div class="row mt"><button class="btn" id="evXlsx">설문 결과 엑셀 받기</button><span class="small muted">통계·원자료·건의사항·미응답자를 시트별로 담습니다.</span></div>
    </div>
    ${D.days.length ? `
    <div class="card"><h3>날짜별 응답률</h3><div class="tbl-wrap"><table><thead><tr><th>날짜</th><th class="c">응답</th><th class="c">응답률</th><th class="c">전반 만족도</th><th>미응답자</th></tr></thead><tbody>
      ${D.byDay.slice().reverse().map((x) => `<tr><td>${U.fmtDay(x.d)}</td><td class="c">${x.k}/${x.n}</td><td class="c">${U.pctTxt(U.pct(x.k, x.n))}</td><td class="c">${U.f2(x.q1)}</td><td class="small">${x.miss.length ? esc(x.miss.map((s) => s.name).join(", ")) : "<span class=\"muted\">없음</span>"}</td></tr>`).join("")}
    </tbody></table></div></div>
    <div class="card"><h3>수업·강사별 평가 (5점 평균)</h3><div class="tbl-wrap"><table class="small"><thead><tr><th>날짜</th><th>교시</th><th>과목</th><th>강사</th><th class="c">응답</th>${U.EV.items.map((x) => `<th class="c">${esc(x)}</th>`).join("")}<th class="c">평균</th><th class="c">시간 적절/단축/연장</th></tr></thead><tbody>
      ${D.lessons.map((L) => `<tr><td>${U.fmtDay(L.d)}</td><td>${L.period}</td><td>${esc(L.title)}</td><td>${esc(L.instructor)}</td><td class="c">${L.k}${L.skip ? `<span class="muted">(+${L.skip}미수강)</span>` : ""}</td>${L.items.map((v) => `<td class="c">${U.f2(v)}</td>`).join("")}<td class="c"><b>${U.f2(L.avg)}</b></td><td class="c">${U.EV.time.map((x) => L.tc[x]).join(" / ")}</td></tr>`).join("") || `<tr><td colspan="14" class="empty">자료가 없습니다.</td></tr>`}
    </tbody></table></div></div>
    <div class="card"><h3>강사별 종합 평균</h3>${D.instList.length ? U.hbars(D.instList.map((x) => ({ label: `${x.name} (${x.n}회)`, value: x.avg ? (x.avg / 5) * 100 : 0, max: 100, text: U.f2(x.avg) }))) : `<p class="muted small">자료가 없습니다.</p>`}</div>
    <div class="card"><h3>항목별 평균 (전체 수업)</h3>${U.hbars(U.EV.items.map((it, i) => { const v = U.mean(D.lessons.map((l) => l.items[i])); return { label: it, value: v ? (v / 5) * 100 : 0, max: 100, text: U.f2(v) }; }))}</div>
    ${evDistHtml("1. 전반 만족도 응답 분포", D.q1d)}
    <div class="grid2">${evDistHtml("성별", D.dist("gender", U.EV.gender))}${evDistHtml("연령", D.dist("age", U.EV.age))}${evDistHtml("직급", D.dist("grade", U.GRADES).filter((p) => p[1]))}${evDistHtml("근무기간", D.dist("tenure", U.EV.tenure))}</div>
    <div class="card"><h3>4. 건의사항 (${sugs.length}건)</h3>${sugs.length ? `<ul class="list">${sugs.map((e) => `<li><span class="small muted">${U.fmtDay(e.date)} · ${esc(e.name)}</span><br>${U.nl2br(e.suggestion)}</li>`).join("")}</ul>` : `<p class="muted small">건의사항이 없습니다.</p>`}</div>` : ""}`;
  }
  function bEval() {
    if ($("evSel")) $("evSel").onchange = (e) => { evSel = e.target.value; render(true); };
    if ($("evXlsx")) $("evXlsx").onclick = () => {
      const D = evData(evSel), r2 = (x) => (x == null ? "" : Math.round(x * 100) / 100);
      const sheets = [
        { name: "날짜별 요약", rows: [["날짜", "인원", "응답", "응답률(%)", "전반만족도(5점)", "미응답자"], ...D.byDay.map((x) => [x.d, x.n, x.k, r2(U.pct(x.k, x.n)), r2(x.q1), x.miss.map((s) => s.name).join(", ")])] },
        { name: "수업·강사별", rows: [["날짜", "교시", "과목", "강사", "응답", "미수강", ...U.EV.items, "평균", ...U.EV.time.map((x) => "강의시간 " + x)], ...D.lessons.map((L) => [L.d, L.period, L.title, L.instructor, L.k, L.skip, ...L.items.map(r2), r2(L.avg), ...U.EV.time.map((x) => L.tc[x])])] },
        { name: "강사별 종합", rows: [["강사", "수업 수", "응답 합계", ...U.EV.items, "평균"], ...D.instList.map((x) => [x.name, x.n, x.k, ...x.items.map(r2), r2(x.avg)])] },
        { name: "전반만족도 분포", rows: [["응답", "인원"], ...D.q1d] },
        { name: "응답자 정보", rows: [["날짜", "이름", "소속과", "분임", "성별", "연령", "직급", "근무기간", "전반만족도(1~5)", "전반만족도", "건의사항", "제출시각"], ...D.evs.slice().sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name)).map((e) => [e.date, e.name, e.dept, e.group || "", e.gender, e.age, e.grade, e.tenure, e.q1, U.EV.sat[e.q1 - 1] || "", e.suggestion || "", U.fmtDT(e.updatedAt || e.doneAt)])] },
        { name: "원자료(수업별)", rows: [["날짜", "이름", "소속과", "교시", "과목", "강사", "미수강", "강의시간", ...U.EV.items], ...D.evs.slice().sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name)).flatMap((e) => Object.values(e.lessons || {}).sort((a, b) => a.period - b.period).map((L) => [e.date, e.name, e.dept, L.period, L.title, L.instructor, L.skip ? "예" : "", L.skip ? "" : L.time, ...U.EV.items.map((_, i) => (L.skip ? "" : L.s[i] || ""))]))] },
        { name: "건의사항", rows: [["날짜", "이름", "소속과", "건의사항"], ...D.evs.filter((e) => e.suggestion).sort((a, b) => a.date.localeCompare(b.date)).map((e) => [e.date, e.name, e.dept, e.suggestion])] },
        { name: "미응답자", rows: [["날짜", "이름", "소속과", "분임"], ...D.byDay.flatMap((x) => x.miss.map((s) => [x.d, s.name, s.dept, s.group || ""]))] },
      ];
      U.downloadXLSX(`${C}기_교육만족도설문_${evSel === "all" ? "전체" : evSel}.xlsx`, sheets);
    };
  }
  /* 오늘까지의 설문 항목: 앱 교육 만족도 설문(수업이 있는 교육일마다 1개) + 구글 설문. 통계·실적·현황이 모두 이 기준을 쓴다 */
  function svItems() {
    const t = U.today();
    const ev = days().filter((d) => d <= t && U.evLessons(S.lessons, d).length).map((d) => ({ key: "EV_" + d, date: d, app: true, title: "교육 만족도 설문(앱)", log: (s) => S.surveyLogs.find((l) => l.id === U.evId(d, s.id)), done: (s) => !!S.surveyLogs.find((l) => l.id === U.evId(d, s.id)) }));
    const g = S.surveys.filter((sv) => sv.date <= t).map((sv) => ({ key: sv.id, date: sv.date, sv, title: `${sv.title} (구글 설문)`, log: (s) => S.surveyLogs.find((l) => l.id === `${sv.id}_${s.id}`), done: (s) => svDone(sv, s) }));
    return [...ev, ...g].sort((a, b) => a.date.localeCompare(b.date) || (a.app ? -1 : 1));
  }
  function vSurvey() {
    const st = setting(), dft = st.surveyDefaults || {};
    const n = S.students.length;
    const list = S.surveys.slice().sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    list.forEach((sv) => loadSvResp(sv));
    const t = U.today();
    const its = svItems(), ds0 = days();
    const sum = (arr) => { let T = 0, D = 0; arr.forEach((x) => { const tg = SS().filter((s) => U.inRange(s, x.date)); T += tg.length; D += tg.filter((s) => x.done(s)).length; }); return { T, D, n: arr.length, r: T ? Math.round((D / T) * 1000) / 10 : 0 }; };
    const A = sum(its.filter((x) => x.app)), G = sum(its.filter((x) => !x.app));
    const card = (ttl, sub, o) => `<div class="card sv-sum"><h3>${ttl}</h3><p class="small muted">${sub}</p>
      <div class="stats"><div class="stat"><b>${o.n}</b><span>대상 일수</span></div><div class="stat"><b>${o.T}</b><span>응답 대상(연인원)</span></div><div class="stat"><b>${o.D}</b><span>응답</span></div><div class="stat"><b class="accent-t">${o.r}%</b><span>응답률</span></div></div></div>`;
    return `<h2>설문조사</h2>
      <p class="small muted">${esc(C)}기 · ${ds0.length ? `${U.fmtDay(ds0[0])} ~ ${U.fmtDay(ds0[ds0.length - 1])}` : "교육일 미등록"} · 오늘까지 · 테스트 교육생·교육 대상 기간 밖 제외</p>
      <div class="grid2">${card("내장형 일일 만족도 설문", "앱 안에서 수업별로 작성하는 설문 (시간표에 수업이 있는 날)", A)}${card("외부·별도 등록 설문", "구글 설문 등 따로 등록한 설문", G)}</div>
      ${vEval()}
      <div class="card"><div class="row between"><h3>오늘의 설문 QR</h3><button class="btn line sm" id="svQrToday">'오늘의 설문' QR 출력</button></div>
        <p class="small muted">이 QR 한 장을 매일 수업 끝에 나눠 주면, 교육생이 앱에서 찍을 때 <b>그날의 교육 만족도 설문</b>이 열립니다. (그날 구글 설문을 따로 등록했으면 구글 설문으로 넘어갑니다.)</p></div>
      <details class="mt" ${list.length ? "open" : ""}><summary><b>구글 설문지 연결 (선택)</b> <span class="small muted">— 앱 설문 대신 또는 추가로 구글 설문을 쓸 때</span></summary>
      <form class="card" id="svForm"><h3>설문 등록</h3>
        <div class="row"><label class="inline">날짜 <input type="date" id="svDate" value="${t}"></label><input id="svTitle" class="grow" placeholder="제목 (비우면 '날짜 수업 설문')"></div>
        <label for="svUrl">구글 설문지 주소 (응답자용 링크, …/viewform)</label><input id="svUrl" class="field" required placeholder="https://docs.google.com/forms/d/e/…/viewform" value="${esc(dft.formUrl || "")}">
        <details class="mt"><summary class="small">고급: 이름·소속 자동 입력, 응답 통계 연결</summary>
          <p class="small muted">구글 설문 ⋮ › <b>미리 채워진 링크 가져오기</b>에서 이름·소속 칸에 아무 값이나 넣고 링크를 복사하면 <code>entry.숫자=</code>가 보입니다. 그 <code>entry.숫자</code>를 적으면 교육생 이름·소속과가 자동으로 채워져, 응답시트에서 누가 냈는지 앱이 확인할 수 있습니다.</p>
          <div class="row"><input id="svName" placeholder="이름 칸 entry.123…" value="${esc(dft.nameEntry || "")}"><input id="svDept" placeholder="소속 칸 entry.456…" value="${esc(dft.deptEntry || "")}"></div>
          <label for="svCsv">응답 시트 CSV 주소 (선택: 통계용)</label>
          <input id="svCsv" class="field" placeholder="https://docs.google.com/spreadsheets/d/e/…/pub?output=csv" value="${esc(dft.csvUrl || "")}">
          <p class="small muted">응답 구글시트 › 파일 › 공유 › <b>웹에 게시</b> › 응답 시트 · CSV를 고르고 나온 주소를 넣으면 앱에 문항별 통계와 제출 여부가 나타납니다. <b>웹에 게시하면 주소를 아는 누구나 응답을 볼 수 있으니</b> 이름이 담긴 응답이면 주의하세요.</p>
          <label for="svSheet">응답 구글시트 주소 (선택: 관리자 바로가기용)</label><input id="svSheet" class="field" placeholder="https://docs.google.com/spreadsheets/d/…/edit" value="${esc(dft.sheetUrl || "")}">
        </details>
        <div class="row mt"><label class="inline"><input type="checkbox" id="svKeep" checked> 이 주소들을 다음 설문 기본값으로 기억</label><span class="grow"></span><button class="btn">설문 등록</button></div>
      </form>
      <div class="card"><h3>설문 목록</h3>
        ${list.length ? `<div class="tbl-wrap"><table><thead><tr><th>날짜</th><th>제목</th><th class="c">참여</th><th class="c">응답시트</th><th></th></tr></thead><tbody>
          ${list.map((sv) => { const r = svResp[sv.id]; const done = S.students.filter((s) => svDone(sv, s)).length;
            return `<tr><td>${U.fmtDay(sv.date)}${sv.date === t ? " <b>(오늘)</b>" : ""}</td><td>${esc(sv.title)}</td>
              <td class="c"><button class="btn line sm" data-svv="${sv.id}">${done}/${n}명</button></td>
              <td class="c small">${!sv.csvUrl ? '<span class="muted">미연결</span>' : r && r.data ? `응답 ${r.data.rows.length}건` : r && r.err ? '<span style="color:var(--bad)">읽기 실패</span>' : "읽는 중…"}</td>
              <td class="right" style="white-space:nowrap"><button class="btn ghost sm" data-svq="${sv.id}">QR</button><a class="btn ghost sm" href="${esc(sv.formUrl)}" target="_blank" rel="noopener">설문</a>${sv.sheetUrl ? `<a class="btn ghost sm" href="${esc(sv.sheetUrl)}" target="_blank" rel="noopener">시트</a>` : ""}<button class="btn ghost sm" data-svd="${sv.id}">삭제</button></td></tr>`; }).join("")}
        </tbody></table></div>` : `<p class="empty">등록된 구글 설문이 없습니다.</p>`}
      </div></details>`;
  }
  function bSurvey() {
    bEval();
    $("svQrToday").onclick = () => printQR("오늘의 설문 QR", [{ head: "오늘의 수업 설문", url: U.qrUrl(C, "SVY.today"), sub: "앱의 [출석 QR 찍기]로 찍으면 오늘 설문으로 이동합니다" }]);
    $("svForm").onsubmit = async (e) => {
      e.preventDefault();
      const date = $("svDate").value || U.today();
      const formUrl = $("svUrl").value.trim();
      if (!/^https:\/\/(docs\.google\.com\/forms|forms\.gle)\//.test(formUrl)) return U.toast("구글 설문지 주소(https://docs.google.com/forms/… 또는 forms.gle/…)를 넣어 주세요.", "err");
      const v = { date, title: $("svTitle").value.trim() || `${U.fmtDay(date)} 수업 설문`, formUrl, nameEntry: $("svName").value.trim(), deptEntry: $("svDept").value.trim(), csvUrl: $("svCsv").value.trim(), sheetUrl: $("svSheet").value.trim(), createdAt: Date.now() };
      await Store.set("surveys", v);
      if ($("svKeep").checked) await Store.update("settings", "main", { surveyDefaults: { formUrl: v.formUrl, nameEntry: v.nameEntry, deptEntry: v.deptEntry, csvUrl: v.csvUrl, sheetUrl: v.sheetUrl } });
      $("svTitle").value = "";
      document.activeElement && document.activeElement.blur();
      U.toast("설문을 등록했습니다.", "ok");
      render(true);
    };
    app.querySelectorAll("[data-svv]").forEach((b) => (b.onclick = () => showSurvey(b.dataset.svv)));
    app.querySelectorAll("[data-svq]").forEach((b) => (b.onclick = () => {
      const sv = S.surveys.find((x) => x.id === b.dataset.svq);
      printQR("설문 QR", [{ head: sv.title, url: U.qrUrl(C, "SVY." + sv.id), sub: "앱의 [출석 QR 찍기]로 찍으면 설문으로 이동합니다" }]);
    }));
    app.querySelectorAll("[data-svd]").forEach((b) => (b.onclick = async () => {
      const sv = S.surveys.find((x) => x.id === b.dataset.svd);
      if (!confirm(`"${sv.title}" 설문을 앱에서 삭제할까요? (구글시트 응답은 그대로 남습니다)`)) return;
      await Store.delMany("surveyLogs", S.surveyLogs.filter((l) => l.surveyId === sv.id).map((l) => l.id));
      await Store.del("surveys", sv.id);
    }));
  }
  function showSurvey(id) {
    const sv = S.surveys.find((x) => x.id === id);
    const r = svResp[sv.id];
    const rows = studentsSorted().map((s) => ({ s, l: S.surveyLogs.find((x) => x.id === `${sv.id}_${s.id}`), ok: svDone(sv, s), sheet: r && r.data ? U.responded(r.data, s.name, s.dept) : null }));
    const done = rows.filter((x) => x.ok).length;
    const m = U.modal(`설문 참여 — ${sv.title}`, `
      <div class="row between mb"><span><b>참여 ${done}명</b> · 미참여 ${rows.length - done}명${r && r.data ? ` · 응답시트 ${r.data.rows.length}건` : ""}</span>
        <span>${sv.csvUrl ? `<button class="btn line sm" id="svReload">응답 새로 읽기</button>` : ""} <button class="btn line sm" id="svCsvDl">참여 명단 CSV</button></span></div>
      ${r && r.err ? `<p class="small" style="color:var(--bad)">응답 시트를 읽지 못했습니다: ${esc(r.err)} — '웹에 게시' CSV 주소인지 확인하세요.</p>` : ""}
      ${r && r.data ? `<details open><summary><b>문항별 통계</b></summary>${U.statsHtml(U.surveyStats(r.data), true)}</details>` : sv.csvUrl ? "" : `<p class="small muted">응답 시트 CSV를 연결하면 문항별 통계가 여기에 나옵니다. 응답 원본은 구글시트에서 보세요.</p>`}
      <h4 class="mt">참여 현황 ${rows.filter((x) => !x.ok).length ? `<span class="small muted">미참여: ${rows.filter((x) => !x.ok).map((x) => esc(x.s.name)).join(", ")}</span>` : ""}</h4>
      <div class="tbl-wrap"><table><thead><tr><th>분임</th><th>이름</th><th>소속과</th><th>상태</th><th>설문 연 시각</th><th>제출 확인</th>${r && r.data ? "<th>응답시트</th>" : ""}</tr></thead><tbody>
        ${rows.map((x) => `<tr><td>${x.s.group || "-"}</td><td>${esc(x.s.name)}</td><td class="small">${esc(x.s.dept)}</td><td>${U.badge(x.ok ? "참여" : "미참여")}</td>
          <td class="small">${x.l ? U.fmtShort(x.l.openedAt) : ""}</td><td class="small">${x.l && x.l.doneAt ? U.fmtShort(x.l.doneAt) : ""}</td>${r && r.data ? `<td class="small">${x.sheet ? "있음" : "-"}</td>` : ""}</tr>`).join("")}
      </tbody></table></div>`, { wide: true });
    if ($("svReload")) $("svReload").onclick = () => { m.close(); loadSvResp(sv, true); setTimeout(() => showSurvey(id), 1500); };
    $("svCsvDl").onclick = () => U.downloadCSV(`${C}기_설문참여_${sv.date}.csv`, [["분임", "이름", "소속과", "참여여부", "설문 연 시각", "제출 확인 시각"], ...rows.map((x) => [x.s.group || "", x.s.name, x.s.dept, x.ok ? "참여" : "미참여", x.l ? U.fmtDT(x.l.openedAt) : "", x.l ? U.fmtDT(x.l.doneAt) : ""])]);
  }

  /* ================= 통계 ================= */
  const ST_KEYS = U.LST; // 수업 단위: 출석 · 지각 · 이석 · 공결 · 결석
  const ST_COLOR = Object.fromEntries(ST_KEYS);
  const WD = ["일", "월", "화", "수", "목", "금", "토"];
  let statMode = "all", statSid = "", statSort = { k: "attRate", asc: true };
  const r1 = (v) => (v == null ? "" : Math.round(v * 10) / 10);
  /* 교육생 한 명의 모든 지표 */
  function metrics(s) {
    const ds = days(), t = U.today(), past = ds.filter((d) => d <= t && U.inRange(s, d));
    const c = { 출석: 0, 지각: 0, 이석: 0, 공결: 0, 결석: 0 };
    const byDay = {};
    let total = 0, part = 0, exc = 0, nL = 0;
    past.forEach((d) => { const x = dayA(d, s.id); byDay[d] = x; x.rows.forEach((r) => { if (r.st in c) { c[r.st]++; nL++; } }); total += x.pastTotal; part += x.part; exc += x.excused; });
    const ck = S.checks.filter((x) => x.studentId === s.id && past.includes(x.date) && String(x.slot).startsWith("L_") && x.by !== "admin");
    const rq = S.requests.filter((r) => r.studentId === s.id && validReq(r));
    const tasks = S.assignments;
    const subs = S.submissions.filter((x) => x.studentId === s.id && tasks.some((a) => a.id === x.assignmentId));
    const reads = S.reads.filter((x) => x.studentId === s.id && S.notices.some((n) => n.id === x.noticeId));
    const svs = svItems().filter((x) => U.inRange(s, x.date));
    const svOk = svs.filter((x) => x.done(s));
    return {
      s, past: past.length, c, byDay, total, part, exc, nL, qrTot: ck.length,
      attRate: U.pct(part, total), fullRate: U.pct(c.출석, nL), qrRate: U.pct(c.출석 + c.지각, nL),
      leave: rq.filter((r) => r.type === "이석" && r.status === "승인").length, absReq: rq.filter((r) => r.type === "결석").length,
      reqTot: rq.length, reqWait: rq.filter((r) => r.status === "대기").length, reqOk: rq.filter((r) => r.status === "승인").length, reqNo: rq.filter((r) => r.status === "반려").length,
      sub: subs.length, subLate: subs.filter((x) => x.late).length, taskN: tasks.length, subRate: U.pct(subs.length, tasks.length),
      read: reads.length, noticeN: S.notices.length, readRate: U.pct(reads.length, S.notices.length),
      sv: svOk.length, svN: svs.length, svRate: U.pct(svOk.length, svs.length),
      posts: S.posts.filter((p) => p.studentId === s.id).length, cmts: S.comments.filter((p) => p.studentId === s.id).length,
    };
  }
  const avg = (arr) => { const v = arr.filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const rateColor = (v) => (v == null ? "#b5bdc9" : v >= 90 ? "#1b8a4c" : v >= 75 ? "#e08a00" : "#c8312e");
  function dayStats(d) {
    const p = {};
    const tg = ssOn(d);
    let total = 0, part = 0, nL = U.attLessons(setting(), S.lessons, d).length;
    tg.forEach((s) => { const x = dayA(d, s.id); x.rows.forEach((r) => { if (r.st in ST_COLOR) p[r.st] = (p[r.st] || 0) + 1; }); total += x.pastTotal; part += x.part; });
    return { p, n: tg.length, nL, total, part, rate: U.pct(part, total) };
  }
  const groupsOf = () => [...new Set(SS().map((s) => s.group || 0))].sort((a, b) => a - b);
  const gName = (g) => (g ? `${g}분임` : "미배정");
  const SCOLS = [
    ["group", "분임", (m) => m.s.group || 0, (m) => m.s.group || "-"],
    ["name", "이름", (m) => m.s.name],
    ["dept", "소속과", (m) => m.s.dept],
    ["attRate", "참여율", (m) => m.attRate, (m) => U.pctTxt(m.attRate), true],
    ["part", "참여시간", (m) => m.part, (m) => `${U.durTxt(m.part)} / ${U.durTxt(m.total)}`, true],
    ["출석", "출석", (m) => m.c.출석, null, true], ["지각", "지각", (m) => m.c.지각, null, true], ["결석", "결석", (m) => m.c.결석, null, true],
    ["이석수업", "이석", (m) => m.c.이석, null, true], ["공결", "공결", (m) => m.c.공결, null, true],
    ["leave", "이석", (m) => m.leave, null, true],
    ["subRate", "과제", (m) => m.subRate, (m) => `${m.sub}/${m.taskN}`, true],
    ["readRate", "공지확인", (m) => m.readRate, (m) => `${m.read}/${m.noticeN}`, true],
    ["svRate", "설문", (m) => m.svRate, (m) => `${m.sv}/${m.svN}`, true],
    ["posts", "글", (m) => m.posts, null, true], ["cmts", "댓글", (m) => m.cmts, null, true],
  ];
  function vStats() {
    S.surveys.forEach((sv) => sv.csvUrl && loadSvResp(sv));
    const seg = `<div class="seg">${[["all", "전체"], ["group", "분임·소속과별"], ["one", "개인별"]].map(([k, n]) => `<button data-sm="${k}" class="${statMode === k ? "on" : ""}">${n}</button>`).join("")}</div>`;
    const head = `<div class="row between mb"><h2 style="margin:0">통계</h2><div class="row">${seg}<button class="btn" id="stXlsx">엑셀로 저장 (전체)</button></div></div>`;
    if (!SS().length) return head + `<div class="card"><p class="muted">교육생이 없습니다. 가입 승인 후 통계가 쌓입니다.</p></div>`;
    if (statMode === "one") return head + vStatOne();
    if (statMode === "group") return head + vStatGroup();
    return head + vStatAll();
  }
  function vStatAll() {
    const n = SS().length, ds = days(), t = U.today(), past = ds.filter((d) => d <= t);
    const M = SS().map(metrics);
    const tot = { 출석: 0, 지각: 0, 이석: 0, 공결: 0, 결석: 0 };
    M.forEach((m) => Object.keys(tot).forEach((k) => (tot[k] += m.c[k])));
    const allL = Object.values(tot).reduce((a, b) => a + b, 0), totMin = M.reduce((a, m) => a + m.total, 0), partMin = M.reduce((a, m) => a + m.part, 0);
    const allDays = M.reduce((a, m) => a + m.past, 0), SV = svItems(), svT = M.reduce((a, m) => a + m.svN, 0), svK = M.reduce((a, m) => a + m.sv, 0), rqV = S.requests.filter(validReq);
    const kpi = [
      ["교육생", n, `${groupsOf().filter(Boolean).length}개 분임`],
      ["교육일", `${past.length}/${ds.length}`, "지난 날 / 전체"],
      ["평균 참여율", U.pctTxt(U.pct(partMin, totMin)), "참여 시간 ÷ 총 수업 시간"],
      ["1인 평균 참여", U.durTxt(n ? partMin / n : 0), `총 수업 ${U.durTxt(n ? totMin / n : 0)} (하루 최대 6시간)`],
      ["수업 출석 / 지각", `${tot.출석} / ${tot.지각}`, "수업 단위 누적"],
      ["결석 수업", tot.결석, "수업 단위 누적"],
      ["이석 / 공결 수업", `${tot.이석} / ${tot.공결}`, "승인된 신청"],
      ["과제 제출률", U.pctTxt(U.pct(S.submissions.filter((x) => S.assignments.some((a) => a.id === x.assignmentId)).length, S.assignments.length * n)), `과제 ${S.assignments.length}개`],
      ["공지 확인률", U.pctTxt(U.pct(S.reads.filter((x) => S.notices.some((a) => a.id === x.noticeId)).length, S.notices.length * n)), `공지 ${S.notices.length}개`],
      ["설문 참여율", U.pctTxt(U.pct(svK, svT)), `응답 ${svK}/${svT} · 앱 ${SV.filter((x) => x.app).length}일${SV.some((x) => !x.app) ? ` · 구글 ${SV.filter((x) => !x.app).length}개` : ""}`],
      ["이석·결석 신청", rqV.length, `대기 ${rqV.filter((r) => r.status === "대기").length}건${S.requests.length - rqV.length ? ` · 취소 ${S.requests.length - rqV.length}건 제외` : ""}`],
      ["게시글 / 댓글", `${S.posts.length} / ${S.comments.length}`, "분임 게시판"],
    ];
    const dayCols = ds.map((d) => { const x = dayStats(d); return { label: d.slice(5).replace("-", "/"), parts: x.p, title: `${U.fmtDay(d)}\n` + ST_KEYS.filter(([k]) => x.p[k]).map(([k]) => `${k} ${x.p[k]}명`).join("\n") }; });
    const dayMax = Math.max(1, ...ds.map((d) => n * U.attLessons(setting(), S.lessons, d).length));
    const wd = {};
    past.forEach((d) => { const w = new Date(d + "T00:00").getDay(); const x = dayStats(d); wd[w] = wd[w] || { p: 0, all: 0, late: 0 }; wd[w].p += x.part; wd[w].late += x.p.지각 || 0; wd[w].all += x.total; });
    const rqType = {}, rqStatus = {};
    S.requests.forEach((r) => { rqType[r.type] = (rqType[r.type] || 0) + 1; rqStatus[r.status] = (rqStatus[r.status] || 0) + 1; });
    const late = M.filter((m) => m.c.지각 + m.c.결석 > 0).sort((a, b) => (a.attRate ?? 101) - (b.attRate ?? 101) || (b.c.지각 + b.c.결석) - (a.c.지각 + a.c.결석)).slice(0, 10);
    return `
      <div class="card"><h3>한눈에 보기</h3><div class="kpi">${kpi.map(([k, v, sub]) => `<div class="stat"><b>${esc(v)}</b><span>${k}</span><small>${esc(sub)}</small></div>`).join("")}</div></div>
      <div class="grid2">
        <div class="card"><h3>수업 출석 상태 분포 <span class="small muted">(교육생 × 지난 수업 ${allL}건)</span></h3>${U.donut(ST_KEYS.map(([k, c]) => [k, tot[k], c]), U.pctTxt(U.pct(partMin, totMin)))}</div>
        <div class="card"><h3>요일별 참여율·지각</h3>${U.hbars([1, 2, 3, 4, 5, 6, 0].filter((w) => wd[w]).map((w) => ({ label: `${WD[w]}요일`, value: U.pct(wd[w].p, wd[w].all), max: 100, text: `${U.pctTxt(U.pct(wd[w].p, wd[w].all))} · 지각 ${wd[w].late}`, color: rateColor(U.pct(wd[w].p, wd[w].all)) })))}</div>
      </div>
      <div class="card"><h3>일자별 수업 출석 현황 <span class="small muted">(교육생 × 수업)</span></h3>${U.stackBars(dayCols, ST_KEYS, { max: dayMax })}</div>
      <div class="card"><h3>일자별 참여율</h3>${U.hbars(past.map((d) => { const x = dayStats(d); return { label: `${d.slice(5).replace("-", "/")} (${x.nL}개 수업)`, value: x.rate, max: 100, text: `${U.pctTxt(x.rate)} · ${U.durTxt(x.n ? x.part / x.n : 0)}/${U.durTxt(x.n ? x.total / x.n : 0)}`, color: rateColor(x.rate) }; }))}</div>
      <div class="grid2">
        <div class="card"><h3>과제별 제출률</h3>${U.hbars(S.assignments.slice().sort((a, b) => a.createdAt - b.createdAt).map((a) => { const k = S.submissions.filter((x) => x.assignmentId === a.id); const v = U.pct(k.length, n); return { label: a.title, value: v, max: 100, text: `${k.length}/${n}${k.some((x) => x.late) ? ` (지각 ${k.filter((x) => x.late).length})` : ""}`, color: rateColor(v) }; }))}</div>
        <div class="card"><h3>공지별 확인률</h3>${U.hbars(S.notices.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 15).map((x) => { const k = S.reads.filter((y) => y.noticeId === x.id).length; const v = U.pct(k, n); return { label: x.title, value: v, max: 100, text: `${k}/${n}`, color: rateColor(v) }; }))}</div>
        <div class="card"><h3>설문별 참여율</h3>${SV.length ? U.hbars(SV.map((x) => { const tg = ssOn(x.date); const k = tg.filter((s) => x.done(s)).length; const v = U.pct(k, tg.length); return { label: `${x.date.slice(5)} ${x.title}`, value: v, max: 100, text: `${k}/${tg.length}`, color: rateColor(v) }; })) : `<p class="small muted">아직 설문할 날이 없습니다.</p>`}</div>
        <div class="card"><h3>이석·결석 신청</h3>${S.requests.length ? `<div class="grid2">${U.donut(Object.entries(rqType).map(([k, v], i) => [k, v, ["#12366b", "#c8312e", "#8fb4ea"][i % 3]]), S.requests.length)}${U.donut(Object.entries(rqStatus).map(([k, v]) => [k, v, { 대기: "#e08a00", 승인: "#1b8a4c", 반려: "#c8312e", 취소: "#b5bdc9" }[k] || "#999"]))}</div>` : `<p class="small muted">신청이 없습니다.</p>`}</div>
      </div>
      <div class="card"><h3>살펴볼 교육생 <span class="small muted">(참여율 낮은 순 10명)</span></h3>
        ${late.length ? U.hbars(late.map((m) => ({ html: `<a href="#" data-one="${esc(m.s.id)}">${esc(m.s.name)}</a> <span class="small muted">${esc(m.s.dept)}</span>`, value: m.attRate || 0, max: 100, text: U.pctTxt(m.attRate), color: rateColor(m.attRate), title: ST_KEYS.map(([k]) => `${k} ${m.c[k]}`).join(" · ") }))) : `<p class="small muted">지각·결석이 없습니다.</p>`}</div>
      ${statTable(M)}`;
  }
  function statTable(M) {
    const col = SCOLS.find((c) => c[0] === statSort.k) || SCOLS[3];
    const sorted = M.slice().sort((a, b) => { const x = col[2](a), y = col[2](b); const r = typeof x === "string" ? String(x).localeCompare(String(y)) : (x ?? -1) - (y ?? -1); return statSort.asc ? r : -r; });
    return `<div class="card"><h3>교육생별 통계 <span class="small muted">(머리글을 누르면 정렬, 이름을 누르면 개인 통계)</span></h3><div class="tbl-wrap"><table class="sortable"><thead><tr>${SCOLS.map(([k, nm, , , num]) => `<th data-ss="${k}" class="${num ? "num" : ""} ${statSort.k === k ? "on" + (statSort.asc ? " asc" : "") : ""}">${nm}</th>`).join("")}</tr></thead>
      <tbody>${sorted.map((m) => `<tr>${SCOLS.map(([k, , get, show, num]) => { const v = show ? show(m) : get(m); const low = k === "attRate" && m.attRate != null && m.attRate < 80; return `<td class="${num ? "num" : ""}${low ? " low" : ""}">${k === "name" ? `<a href="#" data-one="${esc(m.s.id)}">${esc(v)}</a>` : esc(v == null ? "" : v)}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div></div>`;
  }
  function vStatGroup() {
    const M = SS().map(metrics);
    const agg = (list) => ({ n: list.length, att: avg(list.map((m) => m.attRate)), qr: avg(list.map((m) => m.qrRate)), sub: avg(list.map((m) => m.subRate)), read: avg(list.map((m) => m.readRate)), sv: avg(list.map((m) => m.svRate)),
      late: list.reduce((a, m) => a + m.c.지각, 0), abs: list.reduce((a, m) => a + m.c.결석, 0), posts: list.reduce((a, m) => a + m.posts, 0), cmts: list.reduce((a, m) => a + m.cmts, 0) });
    const G = groupsOf().map((g) => ({ k: gName(g), ...agg(M.filter((m) => (m.s.group || 0) === g)) }));
    const D = [...new Set(SS().map((s) => s.dept))].sort().map((d) => ({ k: d, ...agg(M.filter((m) => m.s.dept === d)) }));
    const bar = (list, f, fmt) => U.hbars(list.map((x) => ({ label: x.k, value: x[f], max: fmt ? undefined : 100, text: fmt ? x[f] : U.pctTxt(x[f]), color: fmt ? "var(--info)" : rateColor(x[f]) })));
    const table = (list, first) => `<div class="tbl-wrap"><table><thead><tr><th>${first}</th><th class="num">인원</th><th class="num">참여율</th><th class="num">수업출석률</th><th class="num">지각</th><th class="num">결석</th><th class="num">과제</th><th class="num">공지확인</th><th class="num">설문</th><th class="num">글</th><th class="num">댓글</th></tr></thead>
      <tbody>${list.map((x) => `<tr><td>${esc(x.k)}</td><td class="num">${x.n}</td><td class="num">${U.pctTxt(x.att)}</td><td class="num">${U.pctTxt(x.qr)}</td><td class="num">${x.late}</td><td class="num">${x.abs}</td><td class="num">${U.pctTxt(x.sub)}</td><td class="num">${U.pctTxt(x.read)}</td><td class="num">${U.pctTxt(x.sv)}</td><td class="num">${x.posts}</td><td class="num">${x.cmts}</td></tr>`).join("")}</tbody></table></div>`;
    return `
      <div class="card"><h3>분임별 비교</h3>${table(G, "분임")}</div>
      <div class="grid2">
        <div class="card"><h3>분임별 참여율</h3>${bar(G, "att")}</div>
        <div class="card"><h3>분임별 과제 제출률</h3>${bar(G, "sub")}</div>
        <div class="card"><h3>분임별 설문 참여율</h3>${bar(G, "sv")}</div>
        <div class="card"><h3>분임 게시판 활동 (글+댓글)</h3>${U.hbars(G.map((x) => ({ label: x.k, value: x.posts + x.cmts, text: `글 ${x.posts} · 댓글 ${x.cmts}` })))}</div>
      </div>
      <div class="card"><h3>소속과별 비교</h3>${table(D, "소속과")}</div>
      <div class="grid2">
        <div class="card"><h3>소속과별 인원</h3>${bar(D, "n", true)}</div>
        <div class="card"><h3>소속과별 참여율</h3>${bar(D, "att")}</div>
      </div>`;
  }
  function vStatOne() {
    const list = SS().sort(U.byGroupName);
    if (!statSid || !SS().some((s) => s.id === statSid)) statSid = list[0].id;
    const m = metrics(studentById(statSid));
    const all = SS().map(metrics);
    const A = (f) => avg(all.map((x) => x[f]));
    const ds = days(), t = U.today();
    const sel = `<select id="stOne" class="field" style="max-width:320px">${list.map((s) => `<option value="${esc(s.id)}" ${s.id === statSid ? "selected" : ""}>${s.group ? s.group + "분임 · " : ""}${esc(s.name)} (${esc(s.dept)})</option>`).join("")}</select>`;
    const cmp = [["참여율", "attRate"], ["수업 출석률", "qrRate"], ["과제 제출률", "subRate"], ["공지 확인률", "readRate"], ["설문 참여율", "svRate"]];
    const subs = S.assignments.slice().sort((a, b) => a.createdAt - b.createdAt).map((a) => ({ a, x: S.submissions.find((y) => y.id === `${a.id}_${m.s.id}`) }));
    const reqs = S.requests.filter((r) => r.studentId === m.s.id).sort((a, b) => b.createdAt - a.createdAt);
    return `
      <div class="card row between"><div class="row">${sel}<span class="small muted">${esc([m.s.dept, m.s.grade, m.s.group ? m.s.group + "분임" : ""].filter(Boolean).join(" · "))}</span></div><button class="btn line" id="stOneXlsx">이 교육생 엑셀</button></div>
      <div class="card"><h3>${esc(m.s.name)} 한눈에 보기</h3><div class="kpi">
        <div class="stat"><b>${U.pctTxt(m.attRate)}</b><span>참여율</span><small>전체 평균 ${U.pctTxt(A("attRate"))}</small></div>
        <div class="stat"><b>${U.durTxt(m.part)}</b><span>참여 시간</span><small>총 수업 ${U.durTxt(m.total)}</small></div>
        ${ST_KEYS.map(([k]) => `<div class="stat"><b>${m.c[k]}</b><span>${k}</span></div>`).join("")}
        <div class="stat"><b>${m.leave}</b><span>이석(승인)</span></div>
        <div class="stat"><b>${m.sub}/${m.taskN}</b><span>과제 제출</span><small>지각 제출 ${m.subLate}</small></div>
        <div class="stat"><b>${m.read}/${m.noticeN}</b><span>공지 확인</span></div>
        <div class="stat"><b>${m.sv}/${m.svN}</b><span>설문 참여</span></div>
        <div class="stat"><b>${m.posts} / ${m.cmts}</b><span>글 / 댓글</span></div>
      </div></div>
      <div class="grid2">
        <div class="card"><h3>수업 출석 상태</h3>${U.donut(ST_KEYS.map(([k, c]) => [k, m.c[k], c]), U.pctTxt(m.attRate))}</div>
        <div class="card"><h3>전체 평균과 비교</h3>${cmp.map(([nm, f]) => `<div class="small mb"><b>${nm}</b>${U.hbars([{ label: "본인", value: m[f], max: 100, text: U.pctTxt(m[f]), color: rateColor(m[f]) }, { label: "전체 평균", value: A(f), max: 100, text: U.pctTxt(A(f)), color: "#b5bdc9" }])}</div>`).join("")}</div>
      </div>
      <div class="card"><h3>일자별 출석</h3>${U.periodTxt(m.s) ? `<p class="small muted">교육 대상 기간 ${esc(U.periodTxt(m.s))}</p>` : ""}<div class="daystrip">${ds.filter((d) => U.inRange(m.s, d)).map((d) => { const x = dayA(d, m.s.id), r = d <= t && x.pastTotal ? U.pct(x.part, x.pastTotal) : null;
        const tip = `${U.fmtDay(d)} 참여 ${U.durTxt(x.part)} / ${U.durTxt(x.total)}\n` + x.rows.map((y) => `${U.periodLabel(y.l)} ${y.l.title}: ${y.st}${y.c ? " " + y.c.time : ""}`).join("\n");
        return `<span title="${esc(tip)}" style="background:${r == null ? "#e5e9f0" : rateColor(r)};color:${r == null ? "#8a94a3" : "#fff"}">${d.slice(5).replace("-", "/")}<br>${r == null ? "예정" : Math.round(r) + "%"}</span>`; }).join("")}</div><p class="small muted">칸 = 그날 참여율 (참여 시간 ÷ 지난 수업 시간) · 칸에 손가락/마우스를 대면 수업별 상태</p></div>
      <div class="grid2">
        <div class="card"><h3>과제</h3>${subs.length ? `<ul class="list">${subs.map(({ a, x }) => `<li class="row between"><span>${esc(a.title)}</span><span class="small">${x ? `${IC("check")} ${U.fmtDT(x.submittedAt)}${x.late ? " <b style='color:var(--warn)'>지각</b>" : ""}` : "<b style='color:var(--bad)'>미제출</b>"}</span></li>`).join("")}</ul>` : `<p class="small muted">과제가 없습니다.</p>`}</div>
        <div class="card"><h3>이석·결석 신청</h3>${reqs.length ? `<ul class="list">${reqs.map((r) => `<li>${U.badge(r.type)} ${esc(U.reqWhen(r))} <span class="small muted">${esc(r.reason || "")}</span> ${U.badge(r.status)}</li>`).join("")}</ul>` : `<p class="small muted">신청이 없습니다.</p>`}</div>
        <div class="card"><h3>공지 확인</h3>${S.notices.length ? `<ul class="list">${S.notices.slice().sort((a, b) => b.createdAt - a.createdAt).map((x) => { const r = S.reads.find((y) => y.id === `${x.id}_${m.s.id}`); return `<li class="row between"><span>${esc(x.title)}</span><span class="small">${r ? U.badge("완료", "확인 " + U.fmtDT(r.at)) : U.badge("미응답", "미확인")}</span></li>`; }).join("")}</ul>` : `<p class="small muted">공지가 없습니다.</p>`}</div>
        <div class="card"><h3>설문</h3>${(() => { const L = svItems().filter((x) => U.inRange(m.s, x.date)); return L.length ? `<ul class="list">${L.map((x) => `<li class="row between"><span>${U.fmtDay(x.date)} ${esc(x.title)}</span><span class="small">${x.done(m.s) ? U.badge("완료") : U.badge("미응답")}</span></li>`).join("")}</ul>` : `<p class="small muted">설문이 없습니다.</p>`; })()}</div>
      </div>`;
  }
  /* 엑셀 시트 */
  function statSheets() {
    const n = SS().length, ds = days(), t = U.today(), past = ds.filter((d) => d <= t);
    const list = studentsSorted(), M = list.map(metrics);
    const sum = (f) => M.reduce((a, m) => a + f(m), 0);
    const allDays = M.reduce((a, m) => a + m.past, 0), SV = svItems(), rqV = S.requests.filter(validReq);
    const summary = [["항목", "값", "설명"],
      ["기수", `${C}기`, courseTitle()], ["작성일", U.today(), ""], ["교육생 수", n, ""], ["교육일(지난 날)", past.length, `전체 ${ds.length}일`],
      ["출석 방식", "과목(수업)별", "시작 10분 전~10분 후 출석, 30분 후까지 지각, 하루 참여 최대 6시간"],
      ["평균 참여율(%)", r1(U.pct(sum((m) => m.part), sum((m) => m.total))), "참여 시간 ÷ 총 수업 시간(오늘까지)"],
      ["총 수업 시간(분, 합계)", sum((m) => m.total), "교육생별 합계"], ["참여 시간(분, 합계)", sum((m) => m.part), ""],
      ...ST_KEYS.map(([k]) => [`${k}(수업 건)`, sum((m) => m.c[k]), "누적"]),
      ["이석 승인(건)", sum((m) => m.leave), ""], ["이석·결석 신청(건)", rqV.length, `취소 ${S.requests.length - rqV.length}건 제외`],
      ["과제 수", S.assignments.length, ""], ["과제 제출률(%)", r1(U.pct(sum((m) => m.sub), S.assignments.length * n)), ""],
      ["공지 수", S.notices.length, ""], ["공지 확인률(%)", r1(U.pct(sum((m) => m.read), S.notices.length * n)), ""],
      ["설문 수(오늘까지)", SV.length, `앱 만족도 설문 ${SV.filter((x) => x.app).length}일 · 구글 설문 ${SV.filter((x) => !x.app).length}개`], ["설문 참여율(%)", r1(U.pct(sum((m) => m.sv), sum((m) => m.svN))), "응답 / 교육생별 대상 설문 합계"],
      ["테스트 교육생(집계 제외)", S.students.length - n, ""],
      ["게시글", S.posts.length, ""], ["댓글", S.comments.length, ""]];
    const person = [["분임", "이름", "소속과", "직급", "교육일수", "총수업시간(분)", "참여시간(분)", "참여율(%)", "출석(수업)", "지각(수업)", "결석(수업)", "이석(수업)", "공결(수업)", "수업출석률(%)", "이석승인", "결석신청", "신청합계", "과제제출", "과제수", "지각제출", "과제제출률(%)", "공지확인", "공지수", "공지확인률(%)", "설문참여", "설문수", "설문참여율(%)", "게시글", "댓글"],
      ...M.map((m) => [m.s.group || "", m.s.name, m.s.dept, m.s.grade || "", m.past, m.total, m.part, r1(m.attRate), m.c.출석, m.c.지각, m.c.결석, m.c.이석, m.c.공결, r1(m.qrRate), m.leave, m.absReq, m.reqTot, m.sub, m.taskN, m.subLate, r1(m.subRate), m.read, m.noticeN, r1(m.readRate), m.sv, m.svN, r1(m.svRate), m.posts, m.cmts])];
    const daily = [["날짜", "요일", "수업 수", "대상 인원", "출석(수업)", "지각(수업)", "결석(수업)", "이석(수업)", "공결(수업)", "참여율(%)", "1인 평균 참여(분)", "이석승인", "결석신청"],
      ...ds.map((d) => { const x = dayStats(d); return [d, WD[new Date(d + "T00:00").getDay()], x.nL, x.n, x.p.출석 || 0, x.p.지각 || 0, x.p.결석 || 0, x.p.이석 || 0, x.p.공결 || 0, d <= t ? r1(x.rate) : "", x.n ? Math.round(x.part / x.n) : "",
        S.requests.filter((r) => r.date === d && r.type === "이석" && r.status === "승인").length, S.requests.filter((r) => U.reqOn(r, d) && r.type === "결석" && validReq(r)).length]; })];
    const grp = (key, label) => { const keys = [...new Set(M.map(key))].sort((a, b) => (typeof a === "number" ? a - b : String(a).localeCompare(String(b))));
      return [[label, "인원", "참여율(%)", "수업출석률(%)", "지각", "결석", "이석", "공결", "과제제출률(%)", "공지확인률(%)", "설문참여율(%)", "게시글", "댓글"],
        ...keys.map((g) => { const L = M.filter((m) => key(m) === g); return [label === "분임" ? gName(g) : g, L.length, r1(avg(L.map((m) => m.attRate))), r1(avg(L.map((m) => m.qrRate))), ...["지각", "결석", "이석", "공결"].map((k) => L.reduce((a, m) => a + m.c[k], 0)), r1(avg(L.map((m) => m.subRate))), r1(avg(L.map((m) => m.readRate))), r1(avg(L.map((m) => m.svRate))), L.reduce((a, m) => a + m.posts, 0), L.reduce((a, m) => a + m.cmts, 0)]; })]; };
    const taskSum = [["과제명", "마감", "제출", "미제출", "지각제출", "제출률(%)"], ...S.assignments.slice().sort((a, b) => a.createdAt - b.createdAt).map((a) => { const k = S.submissions.filter((x) => x.assignmentId === a.id); return [a.title, (a.due || "").replace("T", " "), k.length, n - k.length, k.filter((x) => x.late).length, r1(U.pct(k.length, n))]; })];
    const noticeSum = [["공지제목", "올린시각", "확인", "미확인", "확인률(%)"], ...S.notices.slice().sort((a, b) => a.createdAt - b.createdAt).map((x) => { const k = S.reads.filter((y) => y.noticeId === x.id).length; return [x.title, U.fmtDT(x.createdAt), k, n - k, r1(U.pct(k, n))]; })];
    const svSum = [["설문일", "설문", "대상", "참여", "미참여", "참여율(%)"], ...SV.map((x) => { const tg = ssOn(x.date); const k = tg.filter((s) => x.done(s)).length; return [x.date, x.title, tg.length, k, tg.length - k, r1(U.pct(k, tg.length))]; })];
    const rqSum = [["구분", "상태", "건수"]];
    ["이석", "결석"].forEach((ty) => ["대기", "승인", "반려", "취소"].forEach((st) => rqSum.push([ty, st, S.requests.filter((r) => r.type === ty && r.status === st).length])));
    const board = [["분임", "이름", "소속과", "게시글", "댓글"], ...M.map((m) => [m.s.group || "", m.s.name, m.s.dept, m.posts, m.cmts])];
    return [
      { name: "요약", rows: summary }, { name: "교육생별 종합", rows: person }, { name: "일자별 현황", rows: daily },
      { name: "일자별 출석표", rows: reportRows("daily") }, { name: "분임별", rows: grp((m) => m.s.group || 0, "분임") }, { name: "소속과별", rows: grp((m) => m.s.dept, "소속과") },
      { name: "과제별", rows: taskSum }, { name: "과제 제출 상세", rows: taskCsvRows(S.assignments.slice().sort((a, b) => a.createdAt - b.createdAt)) },
      { name: "공지별", rows: noticeSum }, { name: "공지 확인 상세", rows: reportRows("reads") },
      { name: "설문별", rows: svSum }, { name: "설문 참여 상세", rows: reportRows("survey") },
      { name: "신청 집계", rows: rqSum }, { name: "신청 내역", rows: reportRows("requests") },
      { name: "게시판 활동", rows: board }, { name: "명단", rows: reportRows("roster") },
    ];
  }
  function oneSheets(s) {
    const m = metrics(s), ds = days(), t = U.today();
    return [
      { name: "요약", rows: [["항목", "값"], ["이름", s.name], ["소속과", s.dept], ["직급", s.grade || ""], ["분임", s.group || ""], ["교육일수(지난 날)", m.past], ["교육 대상 기간", U.periodTxt(s) || "전체"], ["총 수업 시간", U.durTxt(m.total)], ["참여 시간", U.durTxt(m.part)], ["참여율(%)", r1(m.attRate)], ...ST_KEYS.map(([k]) => [`${k}(수업)`, m.c[k]]), ["수업 출석률(%)", r1(m.qrRate)], ["이석 승인", m.leave],
        ["과제 제출", `${m.sub}/${m.taskN}`], ["지각 제출", m.subLate], ["공지 확인", `${m.read}/${m.noticeN}`], ["설문 참여", `${m.sv}/${m.svN}`], ["게시글", m.posts], ["댓글", m.cmts]] },
      { name: "수업별 출석", rows: [["날짜", "요일", "교시", "수업", "수업시간", "수업(분)", "상태", "찍은 시각", "참여(분)"], ...ds.flatMap((d) => { if (!U.inRange(s, d)) return [[d, WD[new Date(d + "T00:00").getDay()], "", "", "", "", "대상 기간 아님", "", ""]]; const x = dayA(d, s.id);
        return x.rows.map((r) => [d, WD[new Date(d + "T00:00").getDay()], U.periodLabel(r.l), r.l.title, `${r.from}~${r.to}`, r.min, r.st, r.c ? r.c.time : "", r.part]); })] },
      { name: "과제", rows: [["과제명", "마감", "제출여부", "제출시각", "지각제출", "파일명"], ...S.assignments.slice().sort((a, b) => a.createdAt - b.createdAt).map((a) => { const x = S.submissions.find((y) => y.id === `${a.id}_${s.id}`); return [a.title, (a.due || "").replace("T", " "), x ? "제출" : "미제출", x ? U.fmtDT(x.submittedAt) : "", x && x.late ? "Y" : "", x ? x.fileName || "" : ""]; })] },
      { name: "공지 확인", rows: [["공지제목", "확인여부", "확인시각"], ...S.notices.slice().sort((a, b) => a.createdAt - b.createdAt).map((x) => { const r = S.reads.find((y) => y.id === `${x.id}_${s.id}`); return [x.title, r ? "확인" : "미확인", r ? U.fmtDT(r.at) : ""]; })] },
      { name: "설문", rows: [["설문일", "설문", "참여여부"], ...svItems().filter((x) => U.inRange(s, x.date)).map((x) => [x.date, x.title, x.done(s) ? "참여" : "미참여"])] },
      { name: "신청", rows: [["신청일시", "구분", "날짜", "시작", "종료", "사유", "상태", "처리메모"], ...S.requests.filter((r) => r.studentId === s.id).sort((a, b) => a.createdAt - b.createdAt).map((r) => [U.fmtDT(r.createdAt), r.type, r.date, r.from || "", r.to || "", r.reason || "", r.status, r.adminMemo || ""])] },
      { name: "게시글", rows: [["작성시각", "구분", "내용"], ...S.posts.filter((p) => p.studentId === s.id).map((p) => [U.fmtDT(p.createdAt), "글", p.body]), ...S.comments.filter((p) => p.studentId === s.id).map((p) => [U.fmtDT(p.createdAt), "댓글", p.body])] },
    ];
  }
  async function saveXlsx(name, sheets) {
    U.toast("엑셀 파일을 만드는 중입니다…");
    try { await U.downloadXLSX(name, sheets); U.toast("엑셀로 저장했습니다.", "ok"); } catch (e) { U.toast("엑셀 저장 실패: " + e.message, "err"); }
  }
  function bStats() {
    app.querySelectorAll("[data-sm]").forEach((b) => (b.onclick = () => { statMode = b.dataset.sm; render(true); }));
    app.querySelectorAll("[data-ss]").forEach((th) => (th.onclick = () => { const k = th.dataset.ss; const num = (SCOLS.find((c) => c[0] === k) || [])[4]; statSort = { k, asc: statSort.k === k ? !statSort.asc : !num || k.endsWith("Rate") }; render(true); }));
    app.querySelectorAll("[data-one]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); statSid = a.dataset.one; statMode = "one"; render(true); window.scrollTo(0, 0); }));
    if ($("stOne")) $("stOne").onchange = (e) => { statSid = e.target.value; e.target.blur(); render(true); };
    $("stXlsx").onclick = () => saveXlsx(`${C}기_통계_${U.today().replace(/-/g, "")}.xlsx`, statSheets());
    if ($("stOneXlsx")) $("stOneXlsx").onclick = () => { const s = studentById(statSid); saveXlsx(`${C}기_${U.safeName(s.name)}_통계_${U.today().replace(/-/g, "")}.xlsx`, oneSheets(s)); };
  }

  /* ================= 실적 다운로드 ================= */
  function taskCsvRows(tasks) {
    const rows = [["과제명", "마감", "분임", "이름", "소속과", "제출여부", "제출시각", "지각제출", "제출글", "파일명", "파일크기"]];
    tasks.forEach((a) => subRows(a.id).forEach(({ s, sub }) => rows.push([a.title, (a.due || "").replace("T", " "), s.group || "", s.name, s.dept, sub ? "제출" : "미제출", sub ? U.fmtDT(sub.submittedAt) : "", sub && sub.late ? "Y" : "", sub ? sub.text || "" : "", sub ? sub.fileName || "" : "", sub && sub.fileSize ? U.size(sub.fileSize) : ""])));
    return rows;
  }
  const REPORTS = [
    ["summary", "출석 실적", "교육생별 총 수업 시간·참여 시간·참여율, 수업별 출석·지각·결석·이석·공결 수, 과제·공지·설문"],
    ["daily", "일자별 출석", "교육생 × 교육일 표 (그날 참여 시간과 수업별 상태·찍은 시각)"],
    ["requests", "신청 내역", "이석·결석 신청 전체와 처리 결과"],
    ["roster", "명단", "이름·소속과·직급·분임"],
    ["tasks", "과제 제출", "과제별 제출 여부·시각·제출글·파일명"],
    ["reads", "공지 확인", "공지별 교육생 확인 여부와 시각"],
    ["survey", "설문 참여", "날짜별 교육 만족도 설문(앱)·구글 설문의 교육생 참여 여부와 시각"],
  ];
  function reportRows(kind) {
    const list = SS().sort(U.byGroupName);
    const ds = days(), t = U.today();
    const past = ds.filter((d) => d <= t);
    if (kind === "summary") {
      const rows = [["분임", "이름", "소속과", "직급", "교육 대상 기간", "교육일수(오늘까지)", "총수업시간(분)", "참여시간(분)", "참여율(%)", "출석(수업)", "지각(수업)", "결석(수업)", "이석(수업)", "공결(수업)", "과제제출", "과제수", "공지확인", "공지수", "설문참여", "설문수"]];
      list.forEach((s) => {
        const m = metrics(s);
        const svL = svItems().filter((x) => U.inRange(s, x.date));
        rows.push([s.group || "", s.name, s.dept, s.grade || "", U.periodTxt(s) || "전체", m.past, m.total, m.part, r1(m.attRate), m.c.출석, m.c.지각, m.c.결석, m.c.이석, m.c.공결,
          S.submissions.filter((x) => x.studentId === s.id && S.assignments.some((a) => a.id === x.assignmentId)).length, S.assignments.length,
          S.reads.filter((x) => x.studentId === s.id && S.notices.some((n) => n.id === x.noticeId)).length, S.notices.length,
          svL.filter((x) => x.done(s)).length, svL.length]);
      });
      return rows;
    }
    if (kind === "daily") {
      const rows = [["분임", "이름", "소속과", ...ds]];
      list.forEach((s) => rows.push([s.group || "", s.name, s.dept, ...ds.map((d) => { if (!U.inRange(s, d)) return "대상 기간 아님"; if (d > t) return ""; const x = dayA(d, s.id);
        return `참여 ${x.part}분/${x.total}분 (` + x.rows.map((r) => `${U.periodLabel(r.l)} ${r.st}${r.c ? " " + r.c.time : ""}`).join(", ") + ")"; })]));
      return rows;
    }
    if (kind === "requests") {
      const rows = [["신청일시", "분임", "이름", "소속과", "구분", "날짜", "시작", "종료", "사유", "상태", "처리메모", "처리일시"]];
      S.requests.slice().sort((a, b) => a.createdAt - b.createdAt).forEach((r) => rows.push([U.fmtDT(r.createdAt), studentById(r.studentId).group || "", r.name, r.dept, r.type, r.date, r.from || "", r.to || "", r.reason, r.status, r.adminMemo || "", U.fmtDT(r.decidedAt)]));
      return rows;
    }
    if (kind === "survey") {
      const rows = [["설문일", "설문", "분임", "이름", "소속과", "참여여부", "설문 연 시각", "제출 시각", "마지막 수정 시각", "응답시트 확인"]];
      svItems().forEach((x) => list.filter((s) => U.inRange(s, x.date)).forEach((s) => {
        const l = x.log(s); const r = x.sv && svResp[x.sv.id] && svResp[x.sv.id].data;
        rows.push([x.date, x.title, s.group || "", s.name, s.dept, x.done(s) ? "참여" : "미참여", l && l.openedAt ? U.fmtDT(l.openedAt) : "", l ? U.fmtDT(l.doneAt) : "", l && x.app ? U.fmtDT(l.updatedAt) : "", r ? (U.responded(r, s.name, s.dept) ? "응답있음" : "응답없음") : ""]);
      }));
      return rows;
    }
    if (kind === "roster") return [["연번", "분임", "이름", "소속과", "직급", "교육 대상 기간"], ...list.map((s, i) => [i + 1, s.group || "", s.name, s.dept, s.grade || "", U.periodTxt(s) || "전체"])];
    if (kind === "tasks") return taskCsvRows(S.assignments.slice().sort((a, b) => a.createdAt - b.createdAt));
    if (kind === "reads") {
      const rows = [["공지제목", "올린시각", "분임", "이름", "소속과", "확인여부", "확인시각"]];
      S.notices.slice().sort((a, b) => a.createdAt - b.createdAt).forEach((n) => list.forEach((s) => { const r = S.reads.find((x) => x.id === `${n.id}_${s.id}`); rows.push([n.title, U.fmtDT(n.createdAt), s.group || "", s.name, s.dept, r ? "확인" : "미확인", r ? U.fmtDT(r.at) : ""]); }));
      return rows;
    }
    return [];
  }
  function vReport() {
    return `<h2>실적 다운로드</h2>
      <div class="card"><p class="small muted">모든 실적은 <b>테스트 교육생을 빼고</b>, 교육생마다 <b>교육 대상 기간</b> 안의 날만 셉니다. 취소된 이석·결석 신청은 내역에만 남고 건수에서 빠집니다.<br>CSV 파일은 엑셀에서 바로 열립니다(한글 깨짐 없음). 과제 제출물 원본은 과제 메뉴의 <b>ZIP 일괄 다운로드</b>를 쓰세요.</p>
        <ul class="list">${REPORTS.map(([k, nm, d]) => `<li class="row between"><span><b>${nm}</b><br><span class="small muted">${d}</span></span><button class="btn line" data-rep="${k}">CSV</button></li>`).join("")}</ul>
        <div class="mt row"><button class="btn" id="repXlsx">엑셀(.xlsx) 한 파일로 받기 (통계 포함 16개 시트)</button><button class="btn line" id="repAll">${REPORTS.length}종 CSV를 ZIP으로 받기</button></div>
        <p class="small muted">그래프로 보려면 <a href="#stats">통계</a> 메뉴를 쓰세요.</p>
      </div>`;
  }
  function bReport() {
    const stamp = () => U.today().replace(/-/g, "");
    app.querySelectorAll("[data-rep]").forEach((b) => (b.onclick = () => {
      const r = REPORTS.find((x) => x[0] === b.dataset.rep);
      U.downloadCSV(`${C}기_${r[1].replace(/\s/g, "")}_${stamp()}.csv`, reportRows(r[0]));
    }));
    $("repXlsx").onclick = () => saveXlsx(`${C}기_실적_통계_${stamp()}.xlsx`, statSheets());
    $("repAll").onclick = () => U.download(`${C}기_실적_${stamp()}.zip`, U.zip(REPORTS.map(([k, nm]) => ({ name: `${C}기_${nm.replace(/\s/g, "")}.csv`, data: U.csv(reportRows(k)) }))));
  }

  /* ================= 설정 ================= */
  /* 설정 칸: 저장된 값이 바뀌면(처음 불러올 때 포함) 칸을 새 값으로 채우고, 그대로면 입력 중인 내용을 둔다 */
  let stFormKey = null;
  function vSetting() {
    const st = setting();
    const ds = U.eduDays(st);
    const key = JSON.stringify([st.title || "", st.eduDays || "", st.welcome || ""]);
    const fr = key !== stFormKey ? ' data-fresh="1"' : "";
    stFormKey = key;
    const sUrl = U.studentUrl(C), aUrl = U.adminUrl(C);
    return `<h2>설정 — ${esc(C)}기</h2>
      <div class="card row between" style="border-left:4px solid ${Store.mode === "demo" ? "var(--warn)" : "var(--navy)"}"><span>현재 기수 <b>${esc(C)}기</b>${Store.mode === "demo" ? " · 체험(테스트) — 실제 운영 자료와 분리" : " · 운영 자료"}</span><span class="small muted">교육일 ${ds.length}일 · 교육생 ${S.students.length}명</span></div>
      <form class="card" id="stForm"><h3>교육 정보</h3>
        <label for="stTitle">교육 제목 (교육생 화면 맨 위)</label><input id="stTitle" class="field"${fr} value="${esc(st.title || `${U.cfg.appTitle} ${C}기`)}">
        <label>출석 방식</label>
        <p class="small">과목(수업)별 출석 · 수업 시작 10분 전~10분 후 <b>출석</b>, 30분 후까지 <b>지각</b>(찍은 뒤부터 참여 시간), 그 뒤 <b>결석</b> · 2교시 이상 수업은 시작 때 한 번 · 하루 참여 시간 최대 6시간 · 입소식·수료식·시험 등 모든 수업 포함. 출석 시간은 <a href="#tt">수업시간표</a>의 교시 시간을 따릅니다.</p>
        <label for="stDays">교육일 (${ds.length}일) — 한 줄에 하나씩 YYYY-MM-DD</label>
        <textarea id="stDays" rows="6"${fr}>${esc(ds.join("\n"))}</textarea>
        <div class="row mt small"><span>기간으로 채우기:</span><input type="date" id="stFrom"> ~ <input type="date" id="stTo">
          <label class="inline"><input type="checkbox" id="stSkip" checked> 주말 제외</label><button type="button" class="btn line sm" id="stFill">채우기</button></div>
        <label for="stWelcome">교육생 홈 안내 문구 (선택)</label><textarea id="stWelcome" rows="3"${fr} placeholder="예: 교육장 3층 대회의실, 09:00까지 출석체크 해 주세요.">${esc(st.welcome || "")}</textarea>
        <div class="mt"><button class="btn">저장</button></div>
      </form>
      <div class="card"><h3>출석 QR</h3>
        <p class="small muted">세 가지 QR을 쓸 수 있습니다. <b>만능 QR</b>은 한 장으로 교육 기간 내내, <b>날짜별 QR</b>은 그날만, <b>수업별 QR</b>은 그 수업의 출석 시간에만 쓸 수 있습니다. QR 출력·내려받기·화면 띄우기는 모두 <a href="#qr">출석 QR</a> 메뉴에서 합니다. QR이 밖으로 퍼졌으면 새로 만들어 다시 출력하세요(이전 QR은 모두 쓸 수 없게 됩니다).</p>
        <div class="row"><a class="btn" href="#qr">출석 QR 메뉴에서 출력·띄우기 ›</a><button class="btn ghost sm" id="stQrNew">QR 새로 만들기</button></div>
      </div>
      <div class="card"><h3>주소 안내</h3>
        <p class="small">교육생용: <a href="${esc(sUrl)}" target="_blank">${esc(sUrl)}</a> <button class="btn ghost sm" data-copy="${esc(sUrl)}">복사</button></p>
        <p class="small">관리자용: <a href="${esc(aUrl)}" target="_blank">${esc(aUrl)}</a> <button class="btn ghost sm" data-copy="${esc(aUrl)}">복사</button></p>
        <p class="small muted">다른 기수는 주소 끝의 <code>?c=</code> 숫자만 바꾸면 자료가 따로 관리됩니다.</p>
        <div class="row"><label class="inline">기수 이동 <input type="number" id="goCohort" min="1" value="${esc(C)}" style="width:80px"></label><button class="btn line sm" id="btnGoCohort">이동</button></div>
      </div>
      ${Store.mode === "demo" ? `<div class="card"><h3>체험 모드 도구</h3>
        <p class="small muted">이 브라우저에만 저장된 ${esc(C)}기 자료를 다룹니다.</p>
        <div class="row"><button class="btn line" id="btnSample">샘플 자료 넣기</button><button class="btn red" id="btnWipe">${esc(C)}기 자료 모두 지우기</button></div></div>` :
        `<div class="card"><h3>운영 모드</h3><p class="small">Firebase 프로젝트 <b>${esc((U.cfg.firebase || {}).projectId)}</b> · 로그인 ${esc(Store.adminEmail())}</p></div>`}`;
  }
  function bSetting() {
    $("stForm").onsubmit = (e) => {
      e.preventDefault();
      const st = setting(), daysTxt = U.eduDays({ eduDays: $("stDays").value }).join("\n");
      const v = { title: $("stTitle").value.trim(), eduDays: daysTxt, welcome: $("stWelcome").value.trim() };
      const oldD = U.eduDays(st), newD = daysTxt ? daysTxt.split("\n") : [];
      const add = newD.filter((d) => !oldD.includes(d)), del = oldD.filter((d) => !newD.includes(d));
      const ch = [];
      if (v.title !== (st.title || `${U.cfg.appTitle} ${C}기`)) ch.push(`교육 제목: ${esc(v.title)}`);
      if (add.length) ch.push(`교육일 추가 ${add.length}일 (${add.slice(0, 4).map(U.fmtMD).join(", ")}${add.length > 4 ? " …" : ""})`);
      if (del.length) ch.push(`교육일 삭제 ${del.length}일 (${del.slice(0, 4).map(U.fmtMD).join(", ")}${del.length > 4 ? " …" : ""})`);
      if (v.welcome !== (st.welcome || "")) ch.push("교육생 홈 안내 문구");
      if (!ch.length) return U.toast("바뀐 내용이 없습니다.");
      const delRec = del.length ? S.checks.filter((c) => del.includes(c.date)).length + S.attendance.filter((a) => del.includes(a.date)).length : 0;
      const m = U.modal("설정 저장 확인", `<p><b>${esc(C)}기</b> 설정을 다음과 같이 바꿉니다.</p><ul>${ch.map((x) => `<li>${x}</li>`).join("")}</ul>
        <div class="issue-box"><b>기존 기록에 미치는 영향</b><ul>
          <li>이미 찍힌 출석 기록은 지우지 않습니다.</li>
          ${del.length ? `<li>삭제하는 교육일의 기록 ${delRec}건은 남지만 출석·통계에서 빠집니다.</li>` : ""}
          ${add.length ? "<li>추가하는 교육일은 출석부·설문 대상에 들어갑니다.</li>" : ""}</ul></div>
        <div class="row mt"><span class="grow"></span><button class="btn line" data-close>취소</button><button class="btn" id="stGo">저장</button></div>`);
      $("stGo").onclick = async () => {
        try { await Store.update("settings", "main", { ...v, updatedAt: Date.now() }); } catch (er) { return U.toast("저장하지 못했습니다. " + U.errMsg(er, ""), "err"); }
        m.close(); document.activeElement && document.activeElement.blur();
        U.toast("설정을 저장했습니다.", "ok");
        render(true);
      };
    };
    $("stQrNew").onclick = async () => {
      if (!confirm("출석 QR을 새로 만듭니다. 이미 출력한 QR은 더 이상 쓸 수 없습니다. 계속할까요?")) return;
      await Store.update("settings", "main", { attToken: Math.random().toString(36).slice(2, 10) });
      U.toast("새 QR을 만들었습니다. 다시 출력하세요.", "ok");
      printAttQR(false);
    };
    $("stFill").onclick = () => {
      const d = U.rangeDays($("stFrom").value, $("stTo").value, $("stSkip").checked);
      if (!d.length) return U.toast("시작일과 종료일을 고르세요.", "err");
      $("stDays").value = U.eduDays({ eduDays: $("stDays").value + "\n" + d.join("\n") }).join("\n");
      U.toast(`${d.length}일을 넣었습니다. 저장을 눌러야 반영됩니다.`);
    };
    app.querySelectorAll("[data-copy]").forEach((b) => (b.onclick = () => navigator.clipboard.writeText(b.dataset.copy).then(() => U.toast("복사했습니다."))));
    $("btnGoCohort").onclick = () => { const v = $("goCohort").value.trim(); if (v) location.href = U.adminUrl(v); };
    if ($("btnWipe")) $("btnWipe").onclick = async () => {
      if (!confirm(`${C}기 체험 자료(명단·출석·공지·과제·게시판·설정)를 모두 지웁니다. 되돌릴 수 없습니다. 계속할까요?`)) return;
      await Store.wipeCohort();
      U.toast("지웠습니다.");
    };
    if ($("btnSample")) $("btnSample").onclick = loadSample;
  }

  async function loadSample() {
    if (S.students.length && !confirm("기존 명단에 샘플 교육생 30명을 더합니다. 계속할까요?")) return;
    const depts = ["기업거래정책과", "소비자정책과", "시장감시총괄과", "카르텔총괄과", "가맹거래조사팀", "기업집단관리과", "전자거래정책과", "하도급정책과"];
    const fam = "김이박최정강조윤장임한오서신권황안송류홍";
    const giv = ["민준", "서연", "도윤", "지우", "하준", "서윤", "시우", "하은", "주원", "지민", "예준", "수아", "건우", "지아", "현우", "다은", "우진", "채원", "선우", "유진", "연우", "소율", "정우", "윤서", "승현", "가은", "준서", "예린", "도현", "나연"];
    const studs = giv.map((g, i) => ({ name: fam[i % fam.length] + g, dept: depts[i % depts.length] }));
    const map = U.autoGroup(studs.map((s, i) => ({ ...s, id: "t" + i })), U.groupCount(studs.length));
    for (let i = 0; i < studs.length; i++) await Store.set("students", { ...studs[i], group: map["t" + i], createdAt: Date.now() });
    const t = new Date();
    const ds = U.fourWeeks(U.ymd(new Date(t.getTime() - 7 * 864e5)), 3);
    if (!U.eduDays(setting()).length) await Store.update("settings", "main", { title: `${U.cfg.appTitle} ${C}기`, eduDays: ds.join("\n"), welcome: "수업마다 시작 10분 전~10분 후에 출석 QR을 찍어 주세요. (30분 후까지는 지각)", dayRooms: Object.fromEntries(ds.map((d, i) => [d, i >= 10 && i < 15 ? "한국문화연수원" : i % 5 === 2 ? "2동 343호 / 1동 355호" : "1동 355호"])) });
    if (!S.lessons.length) {
      const L = [["공정거래법 개관", "경쟁정책과 김정책 서기관", "이론", 2], ["사건처리 절차 실무", "심판관리관실 이심판 사무관", "실습", 2], ["하도급법 심결 사례", "기업거래심판 원준희 사무관", "이론", 2], ["소비자보호법 이해", "소비자정책과 박소비 사무관", "이론", 2], ["조사 실무 실습", "카르텔조사과 최조사 사무관", "실습", 2], ["분임별 모의심의 준비", "", "활동", 2], ["전원회의 참관", "", "실습", 2], ["보도자료 작성 실습", "대변인실 정홍보 사무관", "실습", 2]];
      const days = U.eduDays({ eduDays: ds.join("\n") });
      for (let i = 0; i < days.length; i++) {
        const d = days[i];
        if (i === 0) await Store.set("lessons", { date: d, period: 1, span: 2, title: "입소식 및 교육 안내", instructor: "운영지원과", room: "", kind: "기타" });
        else if (i === days.length - 1) { await Store.set("lessons", { date: d, period: 1, span: 2, title: "객관식 2차 평가", instructor: "", room: "", kind: "기타" }); await Store.set("lessons", { date: d, period: 5, span: 2, title: "수료식", instructor: "", room: "1동 355호", kind: "기타" }); continue; }
        else { const a = L[i % L.length]; await Store.set("lessons", { date: d, period: 1, span: a[3], title: a[0], instructor: a[1], room: "", kind: a[2] }); }
        const b = L[(i + 3) % L.length], c = L[(i + 5) % L.length];
        await Store.set("lessons", { date: d, period: 3, span: 2, title: b[0], instructor: b[1], room: b[0] === "전원회의 참관" ? "2동 심판정" : "", kind: b[2] });
        await Store.set("lessons", { date: d, period: 5, span: 2, title: c[0], instructor: c[1], room: "", kind: c[2] });
      }
    }
    await Store.set("notices", { title: "신규자교육 입교를 환영합니다", body: "교육 일정과 분임 배정을 확인해 주세요.\n분임 게시판에서 자기소개를 남겨 주세요.", important: true, createdAt: Date.now() });
    await Store.set("assignments", { title: "입교 소감문", desc: "A4 1쪽 분량, HWP 또는 PDF 파일로 제출", due: U.ymd(new Date(t.getTime() + 3 * 864e5)) + "T18:00", createdAt: Date.now() });
    U.toast("샘플 자료를 넣었습니다.", "ok");
  }

  Store.isAdmin() ? start() : renderLogin();
})();
