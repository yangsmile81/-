/* 교육생 화면 */
(async function () {
  const C = U.cohort();
  const SKEY = "ftc-edu-student-" + C;
  const COLS = ["settings", "students", "attendance", "requests", "notices", "reads", "assignments", "submissions", "posts", "comments", "checks", "surveys", "surveyLogs", "lessons"];
  const S = {};
  COLS.forEach((c) => (S[c] = []));
  const app = document.getElementById("app");
  const esc = U.esc;
  let rq = { type: "이석", date: "", dateTo: "", lessons: [], from: "", to: "", reason: "" };
  let resp = {}, redoOpen = {}, me = null, tab = "home", noticeOpen = null, pending = false, knownNotices = null, rafId = 0, evOpen = null, ev = null;

  const setting = () => S.settings.find((x) => x.id === "main") || {};
  const courseTitle = () => setting().title || `${U.cfg.appTitle} ${C}기`;
  const QKEY = "ftc-edu-qr-" + C;
  // 종이 QR을 휴대폰 기본 카메라로 찍어 들어온 경우(?qr=...) 로그인 뒤 처리
  (() => { const q = new URLSearchParams(location.search).get("qr"); if (q) { sessionStorage.setItem(QKEY, q); history.replaceState(null, "", location.pathname + "?c=" + encodeURIComponent(C) + location.hash); } })();
  const days = () => U.eduDays(setting());
  const isEduDay = (d) => { const ds = days(); return ds.length ? ds.includes(d) : true; };

  try {
    await Store.init(C, { role: "student" });
  } catch (e) {
    app.innerHTML = `<div class="login-box"><div class="card"><h3>연결 오류</h3><p>${esc(e.message)}</p></div></div>`;
    return;
  }

  S.settings = await Store.list("settings");
  S.students = await Store.list("students");
  document.title = courseTitle();
  const UPKEY = "ftc-edu-signup-" + C;
  let signupOff = null;
  const REM = "ftc-edu-remember-" + C; // 로그인 정보 저장(이름·소속과, 저장 여부)
  let rem = {};
  try { rem = JSON.parse(localStorage.getItem(REM) || "{}"); } catch (e) { rem = {}; }
  try { me = JSON.parse(localStorage.getItem(SKEY) || sessionStorage.getItem(SKEY) || "null"); } catch (e) { me = null; }
  if (me && !S.students.find((s) => s.id === me.id)) me = null;

  /* ---------- 로그인 · 가입 신청 ---------- */
  function enter(st, keep = rem.keep !== false) {
    if (signupOff) { signupOff(); signupOff = null; }
    me = { id: st.id, name: st.name, dept: st.dept };
    localStorage.removeItem(SKEY); sessionStorage.removeItem(SKEY);
    (keep ? localStorage : sessionStorage).setItem(SKEY, JSON.stringify(me));
    rem = keep ? { keep: true, name: st.name, dept: st.dept } : { keep: false };
    localStorage.setItem(REM, JSON.stringify(rem));
    localStorage.removeItem(UPKEY);
    start();
  }
  function shell(inner) {
    app.innerHTML = `${modeBanner()}<div class="login-box">
        <div class="logo-line"><div class="k">${esc(courseTitle())}</div></div>${inner}
        <p class="small muted" style="text-align:center">${esc(C)}기 · <a href="${U.adminUrl(C)}">관리자</a></p>${U.manualFoot("student")}</div>`;
  }
  function deptList() {
    const depts = [...new Set(S.students.map((s) => s.dept).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko"));
    return `<datalist id="deptList">${depts.map((d) => `<option value="${esc(d)}">`).join("")}</datalist>`;
  }
  const findSignup = (list, name, dept) => list.filter((x) => U.norm(x.name) === U.norm(name) && U.norm(x.dept) === U.norm(dept)).sort((a, b) => b.createdAt - a.createdAt)[0];

  function renderLogin(msg, mode) {
    const signup = mode === "signup";
    shell(`
      <div class="row mb" style="justify-content:center">
        <button class="btn sm ${signup ? "line" : ""}" id="tabLogin">로그인</button>
        <button class="btn sm ${signup ? "" : "line"}" id="tabSignup">가입 신청</button>
      </div>
      <form class="card" id="loginForm" autocomplete="on">
        <label for="lgName">이름</label>
        <input id="lgName" name="name" class="field" required autocomplete="name" placeholder="홍길동" value="${esc(rem.name || "")}">
        <label for="lgDept">소속과</label>
        <input id="lgDept" name="dept" class="field" required list="deptList" placeholder="예: 기업거래정책과" value="${esc(rem.dept || "")}">${deptList()}
        ${signup ? "" : `<label class="check mt"><input type="checkbox" id="lgKeep" ${rem.keep !== false ? "checked" : ""}><span>로그인 정보 저장<span class="muted">이름·소속과를 기억하고, 다음부터 바로 들어갑니다</span></span></label>`}
        ${signup ? `<label for="lgGrade">직급</label>
        <select id="lgGrade" class="field" required><option value="">선택하세요</option>${U.GRADES.map((g) => `<option>${g}</option>`).join("")}</select>` : ""}
        ${msg ? `<p class="small" style="color:var(--bad)">${esc(msg)}</p>` : ""}
        <button class="btn big mt" type="submit">${signup ? "가입 신청하기" : "들어가기"}</button>
        <p class="small muted mt">${signup ? "가입을 신청하면 교육 담당자가 확인·승인한 뒤 이용할 수 있습니다." : "처음이면 [가입 신청]을 먼저 해 주세요. 승인된 뒤에는 이름·소속과로 들어갑니다."}</p>
      </form>`);
    document.getElementById("tabLogin").onclick = () => renderLogin("", "login");
    document.getElementById("tabSignup").onclick = () => renderLogin("", "signup");
    document.getElementById("loginForm").onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById("lgName").value.trim(), dept = document.getElementById("lgDept").value.trim();
      S.students = await Store.list("students");
      const hit = S.students.find((s) => U.norm(s.name) === U.norm(name) && U.norm(s.dept) === U.norm(dept));
      if (!signup) {
        if (hit) return enter(hit, document.getElementById("lgKeep").checked);
        const sg = findSignup(await Store.list("signups"), name, dept);
        if (sg && sg.status === "대기") { localStorage.setItem(UPKEY, sg.id); return renderPending(sg); }
        if (sg && sg.status === "반려") return renderLogin(`가입 신청이 반려되었습니다${sg.adminMemo ? ` (사유: ${sg.adminMemo})` : ""}. 담당자에게 문의하거나 다시 신청해 주세요.`, "login");
        return renderLogin("승인된 교육생 명단에 없습니다. 처음이면 [가입 신청]을 해 주세요.", "login");
      }
      const grade = document.getElementById("lgGrade").value;
      if (!name || !dept || !grade) return;
      if (hit) return renderLogin("이미 승인된 교육생입니다. [로그인]으로 들어가세요.", "login");
      const prev = findSignup(await Store.list("signups"), name, dept);
      if (prev && prev.status === "대기") { localStorage.setItem(UPKEY, prev.id); return renderPending(prev); }
      try {
        const sg = await Store.set("signups", { name, dept, grade, status: "대기", createdAt: Date.now() });
        localStorage.setItem(UPKEY, sg.id);
        renderPending(sg);
      } catch (er) { renderLogin("신청 실패: " + er.message, "signup"); }
    };
  }

  function renderPending(sg) {
    const show = (x) => {
      if (!x) { localStorage.removeItem(UPKEY); return renderLogin("", "signup"); }
      if (x.status === "승인" && x.studentId) {
        const st = S.students.find((s) => s.id === x.studentId);
        if (st) return enter(st);
        Store.list("students").then((l) => { S.students = l; const s2 = l.find((s) => s.id === x.studentId); if (s2) enter(s2); });
        return;
      }
      if (x.status === "반려") {
        shell(`<div class="card"><h3>가입 신청이 반려되었습니다</h3>
          <p>${esc(x.name)} · ${esc(x.dept)} · ${esc(x.grade)}</p>${x.adminMemo ? `<p class="small">사유: ${esc(x.adminMemo)}</p>` : ""}
          <button class="btn mt" id="reApply">다시 신청하기</button></div>`);
        document.getElementById("reApply").onclick = () => { localStorage.removeItem(UPKEY); if (signupOff) { signupOff(); signupOff = null; } renderLogin("", "signup"); };
        return;
      }
      shell(`<div class="card checkin"><div class="big-st">⏳ 승인 대기 중</div>
        <p>${esc(x.name)} · ${esc(x.dept)} · ${esc(x.grade)}</p>
        <p class="small muted">${U.fmtDT(x.createdAt)} 신청 · 교육 담당자가 승인하면 이 화면에서 바로 시작됩니다.</p>
        <button class="btn line sm mt" id="cancelSignup">다른 이름으로 신청하기</button></div>`);
      document.getElementById("cancelSignup").onclick = () => { localStorage.removeItem(UPKEY); if (signupOff) { signupOff(); signupOff = null; } renderLogin("", "signup"); };
    };
    show(sg);
    if (!signupOff) signupOff = Store.subscribe("signups", (list) => show(list.find((x) => x.id === sg.id)));
  }

  function modeBanner() {
    return Store.mode === "demo" ? `<div class="mode-banner">체험 모드입니다. 자료가 이 브라우저에만 저장됩니다.</div>` : "";
  }

  /* ---------- 시작·실시간 연동 ---------- */
  const loaded = new Set();
  function start() {
    COLS.forEach((col) =>
      Store.subscribe(col, (list) => {
        S[col] = list;
        loaded.add(col);
        if (loaded.size === COLS.length && sessionStorage.getItem(QKEY)) { const q = sessionStorage.getItem(QKEY); sessionStorage.removeItem(QKEY); setTimeout(() => handleCode(q), 300); }
        if (col === "notices" || col === "reads") { if (loaded.has("reads") && loaded.has("notices")) detectNewNotices(); updateBadge(); }
        if (col === "students") {
          const cur = list.find((s) => s.id === me.id);
          if (!cur && list.length) return logout();
          if (cur) me = { ...me, ...cur };
        }
        schedule();
      })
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
      U.toast(fresh.length > 1 ? `📢 새 공지 ${fresh.length}건: ${fresh[fresh.length - 1].title}` : "📢 새 공지: " + fresh[0].title);
      fresh.forEach((n) => sysNotify(n));
      if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(200);
    }
    knownNotices = new Set(ids);
    try { localStorage.setItem(NKEY, JSON.stringify(ids)); } catch (e) {}
  }
  function sysNotify(n) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const opt = { body: n.title, tag: "notice-" + n.id, icon: "icon-192.png", badge: "icon-192.png", data: { url: `${U.studentUrl(C)}#notice` } };
    const fallback = () => { try { new Notification((n.important ? "📌 " : "📢 ") + "새 공지사항", opt); } catch (e) {} };
    if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then((r) => r ? r.showNotification((n.important ? "📌 " : "📢 ") + "새 공지사항", opt) : fallback()).catch(fallback);
    else fallback();
  }
  function updateBadge() { // 홈 화면에 설치한 앱 아이콘에 안 읽은 공지 수 표시(지원하는 휴대폰만)
    if (!navigator.setAppBadge || !me) return;
    const k = unreadCount();
    (k ? navigator.setAppBadge(k) : navigator.clearAppBadge()).catch(() => {});
  }

  function logout() {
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
  const dayStatus = (d) => U.judge(d, { st: setting(), att: myAtt(d), checks: myChecks(d), leaves: myLeaves(d), absent: approvedReq(d, "결석") });
  const myLog = (sid) => S.surveyLogs.find((l) => l.id === `${sid}_${me.id}`);
  const surveyDone = (sv) => { const l = myLog(sv.id); return !!(l && l.doneAt) || (resp[sv.id] && U.responded(resp[sv.id].data, me.name, me.dept)); };
  const todaySurvey = () => S.surveys.filter((s) => s.date === U.today()).sort((a, b) => b.createdAt - a.createdAt)[0];
  function slotCards(d) {
    const now = U.hm(), t = U.today(), ch = myChecks(d), lv = myLeaves(d);
    return `<div class="slots">${U.slots(setting()).map((s) => {
      const c = ch.find((x) => x.slot === s.key);
      const ex = lv.some((r) => r.from <= s.to && r.to >= s.from);
      const live = d === t && now >= s.from && now <= s.to;
      const missed = !c && !ex && (d < t || (d === t && now > s.to));
      return `<div class="slot ${c ? "ok" : live ? "now" : missed ? "miss" : ""}"><b>${s.name}</b>${s.from}~${s.to}<div>${c ? "✓ " + esc(c.time) : ex ? "이석" : live ? "지금 출석" : missed ? "미출석" : "예정"}</div></div>`;
    }).join("")}</div>`;
  }

  /* ---------- 그리기 ---------- */
  function render(force) {
    if (!me) return;
    if (!force && busy()) { pending = true; return; }
    pending = false;
    const un = unreadCount(), todo = todoAssign().length;
    document.title = (un ? `(${un}) ` : "") + courseTitle();
    const tabs = [
      ["home", "🏠", "홈", 0],
      ["att", "✅", "출석", 0],
      ["tt", "📅", "시간표", 0],
      ["notice", "📢", "공지", un],
      ["survey", "📋", "설문", evTodo().length + (todaySurvey() && !surveyDone(todaySurvey()) ? 1 : 0)],
      ["task", "📝", "과제", todo],
      ["group", "👥", "분임", 0],
    ];
    const body = { home: viewHome, att: viewAtt, tt: viewTT, survey: viewSurvey, notice: viewNotice, task: viewTask, group: viewGroup }[tab] || viewHome;
    U.keepInputs(app, () => {
      app.innerHTML = `
        <div class="topbar"><div class="title grow">${esc(courseTitle())}<div class="who">${esc(me.name)} · ${esc(me.dept)}${me.group ? ` · ${me.group}분임` : ""}</div></div>
          <button class="btn sm" id="btnOut">나가기</button></div>
        ${modeBanner()}
        <main class="s-main">${body()}${U.manualFoot("student")}</main>
        <nav class="tabbar">${tabs.map(([k, ic, nm, cnt]) => `<button data-tab="${k}" class="${tab === k ? "on" : ""}"><span class="ic">${ic}</span>${nm}${cnt ? `<span class="cnt">${cnt}</span>` : ""}</button>`).join("")}</nav>`;
    });
    bind();
  }

  function viewHome() {
    const t = U.today(), st = setting();
    let check;
    if (!isEduDay(t)) {
      const next = days().find((d) => d > t);
      check = `<div class="big-st muted">오늘은 교육일이 아닙니다</div>${next ? `<div class="muted">다음 교육일: ${U.fmtDay(next)}</div>` : ""}`;
    } else if (approvedReq(t, "결석")) {
      check = `<div class="big-st">${U.badge("공결")}</div><div class="muted">결석 신청이 승인되었습니다</div>`;
    } else {
      const ds = dayStatus(t), cur = U.currentSlot(st);
      check = `${ds ? `<div>${U.badge(ds)}</div>` : ""}${slotCards(t)}
        <button class="btn big" id="btnScan">📷 QR 찍고 ${cur ? cur.name + " 출석" : "출석·설문"}</button>
        <p class="small muted mt">교실의 출석 QR을 찍으면 기록됩니다. 휴대폰 기본 카메라로 찍어도 됩니다.</p>`;
    }
    const lv = approvedReq(t, "이석");
    const sv = todaySurvey();
    if (sv) loadResp(sv);
    const un = sortedNotices().filter((n) => !isRead(n.id));
    const todo = todoAssign();
    const canNotify = "Notification" in window && Notification.permission === "default";
    return `
      ${st.welcome ? `<div class="card hl notice-body">${U.nl2br(st.welcome)}</div>` : ""}
      <div class="card checkin">
        <div class="muted">${U.fmtDay(t)}</div>
        ${check}
        ${lv ? `<p class="small mt">이석 승인: ${esc(lv.from)}~${esc(lv.to)}</p>` : ""}
      </div>
      ${todayLessons(t)}
      ${(() => { const td = evTodo(), today = td.includes(t); if (!td.length) return ""; return `<div class="card hl row between"><span>📝 <b>${today ? "오늘의 교육 만족도 설문" : "작성하지 않은 설문"}</b>${today ? "" : ` ${td.length}일`}<br><span class="small muted">${today ? "교육이 끝나면 수업별로 작성해 주세요." : "설문 탭에서 날짜를 골라 작성할 수 있습니다."}</span></span><button class="btn sm" data-evopen="${today ? t : td[td.length - 1]}">작성하기</button></div>`; })()}
      ${sv ? `<div class="card ${surveyDone(sv) ? "" : "hl"} row between"><span>📋 <b>오늘의 설문</b> ${esc(sv.title)}<br><span class="small muted">수업이 끝나면 참여해 주세요.</span></span>
        ${surveyDone(sv) ? U.badge("참여") : `<button class="btn sm" data-svy="${sv.id}">참여하기</button>`}</div>` : ""}
      ${canNotify ? `<div class="card row between"><span>🔔 새 공지가 올라오면 휴대폰 알림으로 알려 드립니다.<br><span class="small muted">앱을 열어 두었거나 다시 열 때 알립니다.</span></span><button class="btn line sm" id="btnNotify">알림 켜기</button></div>` : ""}
      <div class="card">
        <div class="row between"><h3>공지사항</h3><a href="#notice" class="small">전체 보기</a></div>
        ${un.length ? `<ul class="list">${un.slice(0, 4).map((n) => `<li class="click" data-notice="${n.id}"><span class="dot"></span>${n.important ? '<span class="pin">[중요]</span>' : ""}${esc(n.title)} <span class="small muted">${U.fmtShort(n.createdAt)}</span></li>`).join("")}</ul>` : `<p class="muted small">새 공지가 없습니다.</p>`}
      </div>
      <div class="card">
        <div class="row between"><h3>제출할 과제</h3><a href="#task" class="small">과제 보기</a></div>
        ${todo.length ? `<ul class="list">${todo.map((a) => `<li>${esc(a.title)} <span class="small muted">${a.due ? "마감 " + esc(a.due.replace("T", " ")) : ""}</span></li>`).join("")}</ul>` : `<p class="muted small">남은 과제가 없습니다.</p>`}
      </div>
      <div class="card"><h3>내 분임</h3>${me.group ? `<p><b>${me.group}분임</b> <a href="#group" class="small">게시판 가기</a></p>` : `<p class="muted small">아직 배정되지 않았습니다.</p>`}</div>`;
  }

  /* ---------- 수업시간표 ---------- */
  let ttWeek = null, ttMode = "day";
  function lessonRows(d, mark) {
    const st = setting(), ls = U.lessonsOn(S.lessons, d), now = U.hm(), room = (st.dayRooms || {})[d];
    if (!ls.length) return `<p class="muted small">등록된 수업이 없습니다.</p>`;
    return `${room ? `<div class="small mb">🏫 강의장: <b>${esc(room)}</b></div>` : ""}${ls.map((l) => {
      const [a, b] = U.lessonTime(l, st).split("~");
      const cls = mark ? (now >= a && now < b ? " now" : now >= b ? " past" : "") : "";
      return `<div class="lesson ${U.KIND_CLS[l.kind] || "k-th"}${cls}"><div class="lt"><b>${U.periodLabel(l)}</b><br>${a}~${b}</div>
        <div><b>${esc(l.title)}</b>${cls === " now" ? ` <span class="badge info">진행 중</span>` : ""}${l.instructor ? `<div class="small">${esc(l.instructor)}</div>` : ""}${l.room ? `<div class="small">📍 ${esc(l.room)}</div>` : ""}</div></div>`;
    }).join("")}`;
  }
  function todayLessons(t) {
    if (!isEduDay(t) || !S.lessons.some((l) => l.date === t)) return "";
    return `<div class="card"><div class="row between"><h3>📅 오늘 수업</h3><a href="#tt" class="small">주간 시간표</a></div>${lessonRows(t, true)}</div>`;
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
      ${ttMode === "week" ? `<div class="card">${U.ttTable(S.lessons, w, st, { today: t })}<p class="small muted mt">표가 넓으면 옆으로 밀어 보세요.</p></div>`
        : w.days.map((d) => `<div class="card ${d === t ? "hl" : ""}"><h3>${U.fmtDay(d)}${d === t ? " · 오늘" : ""}</h3>${lessonRows(d, d === t)}</div>`).join("")}`;
  }

  function viewAtt() {
    const ds = days();
    const t = U.today();
    const cnt = {};
    ds.forEach((d) => { const s = dayStatus(d); if (s) cnt[s] = (cnt[s] || 0) + 1; });
    const leaves = myReqs().filter((r) => r.type === "이석" && r.status === "승인");
    const reqs = myReqs();
    return `
      <div class="card">
        <h3>내 출석 현황</h3>
        <div class="stats">${["출석", "지각", "조퇴", "결석", "공결"].map((k) => `<div class="stat"><b>${cnt[k] || 0}</b><span>${k}</span></div>`).join("")}<div class="stat"><b>${leaves.length}</b><span>이석</span></div></div>
        ${ds.length ? `<div class="days mt"><div class="dr dh"><span>교육일</span><span>판정</span>${U.slots(setting()).map((s) => `<span class="c">${s.name}</span>`).join("")}</div>
          ${ds.map((d) => { const a = myAtt(d); const s = dayStatus(d); const lv = leaves.filter((r) => r.date === d); const ch = myChecks(d);
            const note = [(a && a.memo) || "", ...lv.map((r) => `이석 ${r.from}~${r.to}`)].filter(Boolean).join(" · ");
            return `<div class="dr${d === t ? " today" : ""}${d > t ? " future" : ""}"><span>${U.fmtMD(d)}</span><span>${s ? U.badge(s) : '<span class="muted small">예정</span>'}</span>
              ${U.slots(setting()).map((sl) => { const c = ch.find((x) => x.slot === sl.key); return `<span class="c small">${c ? `<span class="tick${c.late ? " late" : ""}">${esc(c.time)}</span>` : d < t || (d === t && U.hm() > sl.to) ? '<span class="muted">-</span>' : ""}</span>`; }).join("")}
              ${note ? `<span class="note small muted">${esc(note)}</span>` : ""}</div>`; }).join("")}
        </div>
        <p class="small muted">판정: 세 번 모두 찍으면 출석 · 오전을 놓치면 지각 · 종료를 놓치면 조퇴 (승인된 이석 시간대는 빠져도 인정)</p>` : `<p class="muted small mt">교육 일정이 아직 등록되지 않았습니다.</p>`}
        <button class="btn mt" id="btnScan">📷 QR 찍고 출석</button>
      </div>
      ${reqFormHtml()}
      <div class="card">
        <h3>내 신청 내역</h3>
        ${reqs.length ? `<ul class="list">${reqs.map((r) => `<li>
          <div class="row between"><span>${U.badge(r.status)} <b>${esc(r.type)}</b> ${esc(U.reqWhen(r))}</span>
          ${r.status === "대기" ? `<button class="btn line sm" data-cancel="${r.id}">취소</button>` : ""}</div>
          <div class="small muted">${esc(r.reason)}${r.fileId ? ` · <a href="#" data-rqfile="${r.id}">📎 ${esc(r.fileName || "첨부")}</a>` : ""}${r.adminMemo ? ` · 담당자: ${esc(r.adminMemo)}` : ""}</div></li>`).join("")}</ul>` : `<p class="muted small">신청 내역이 없습니다.</p>`}
      </div>`;
  }

  /* 이석·결석 신청 양식 (입력 중인 내용은 rq에 보관해 화면이 새로 그려져도 유지) */
  function reqFormHtml() {
    const t = U.today();
    if (!rq.date) rq.date = t;
    const ab = rq.type === "결석";
    const ls = U.lessonsOn(S.lessons, rq.date), st = setting();
    const quick = [["오늘 하루", 0], ["오늘~내일", 1], ["오늘~모레", 2]];
    return `<form class="card" id="reqForm">
        <h3>이석·결석 신청</h3>
        <div class="row">
          <label class="inline"><input type="radio" name="rqType" value="이석" ${ab ? "" : "checked"}> 이석 (수업 일부)</label>
          <label class="inline"><input type="radio" name="rqType" value="결석" ${ab ? "checked" : ""}> 결석 (하루 이상)</label>
        </div>
        ${ab ? `
        <label>결석 기간</label>
        <div class="row small mb">${quick.map(([k, n]) => `<button type="button" class="btn sm ${rq.date === t && (rq.dateTo || t) === U.addDays(t, n) ? "" : "line"}" data-rqq="${n}">${k}</button>`).join("")}</div>
        <div class="row slot-row"><input type="date" id="rqDate" data-fresh="1" value="${rq.date}" aria-label="시작일"> ~ <input type="date" id="rqDateTo" data-fresh="1" value="${rq.dateTo || rq.date}" aria-label="종료일"></div>
        <p class="small muted">${(() => { const n = absentDays().length; return n ? `교육일 ${n}일이 결석 신청됩니다.` : "이 기간에는 교육일이 없습니다."; })()}</p>`
        : `
        <label for="rqDate">날짜</label>
        <input type="date" id="rqDate" data-fresh="1" value="${rq.date}" required>
        <label>이석하는 수업 ${ls.length ? "(여러 개 고를 수 있습니다)" : ""}</label>
        ${ls.length ? `<div class="pick-list">${ls.map((l) => `<label class="check"><input type="checkbox" data-rql="${l.id}" ${rq.lessons.includes(l.id) ? "checked" : ""}><span>${esc(U.periodLabel(l))} ${esc(l.title || "")}<span class="muted">${esc(U.lessonTime(l, st))}${l.instructor ? " · " + esc(l.instructor) : ""}</span></span></label>`).join("")}</div>
          <p class="small muted">수업을 고르면 이석 시각이 자동으로 채워집니다. 필요하면 고쳐 쓰세요.</p>`
          : `<p class="small muted">이 날짜에 등록된 수업이 없습니다. 이석 시각을 직접 넣어 주세요.</p>`}
        <div class="row mt slot-row"><input type="time" id="rqFrom" data-fresh="1" value="${rq.from}" aria-label="시작 시각"> ~ <input type="time" id="rqTo" data-fresh="1" value="${rq.to}" aria-label="종료 시각"></div>`}
        <label for="rqReason">사유</label>
        <textarea id="rqReason" data-fresh="1" required placeholder="예: 병원 진료, 부서 긴급 업무 등">${esc(rq.reason)}</textarea>
        <label for="rqFile">${ab ? "결석계" : "이석계"} 사진·파일 (선택)</label>
        <input type="file" id="rqFile" accept="image/*,application/pdf" class="field">
        <p class="small muted">서류를 휴대폰으로 찍어 올리면 됩니다. 사진은 자동으로 줄여서 올립니다.</p>
        <button class="btn mt" type="submit">신청하기</button>
      </form>`;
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
        <button class="btn sm" id="btnScan">📷 설문 QR 찍기</button></div>
        <p class="small muted">매일 수업이 끝나면 나눠 드리는 종이의 QR을 찍거나 아래 [참여하기]를 누르세요. 응답은 구글 설문(구글시트)에 저장됩니다.</p></div>
      ${list.length ? list.map((sv) => {
        const ok = surveyDone(sv), r = resp[sv.id], n = S.students.length;
        const parts = S.surveyLogs.filter((l) => (l.surveyId === sv.id || String(l.id).startsWith(sv.id + "_")) && l.doneAt).length;
        const cnt = r && r.data ? r.data.rows.length : parts;
        return `<div class="card ${!ok && sv.date === U.today() ? "hl" : ""}">
          <div class="row between"><h3>${esc(sv.title.includes(U.fmtDay(sv.date)) ? sv.title : U.fmtDay(sv.date) + " · " + sv.title)}</h3>${U.badge(ok ? "참여" : "미참여")}</div>
          <div class="small muted">참여 ${cnt}명${n ? ` / ${n}명 (${Math.round((cnt / n) * 100)}%)` : ""}</div>
          ${ok ? "" : `<button class="btn mt" data-svy="${sv.id}">참여하기</button>`}
          ${r && r.data ? `<details class="mt"><summary class="small">결과 통계 보기</summary>${U.statsHtml(U.surveyStats(r.data), false)}</details>` : ""}
        </div>`;
      }).join("") : ""}`;
  }

  /* ---------- 교육 만족도 설문(앱) ---------- */
  const EVK = `ftc-edu-ev-${C}`, $ = (id) => document.getElementById(id);
  const evDays = () => U.eduDays(setting()).filter((d) => d <= U.today() && U.evLessons(S.lessons, d).length);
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
    evOpen = d;
  }
  function evSaveDraft() { if (ev && !myEval(ev.date)) try { localStorage.setItem(EVK + "-" + ev.date, JSON.stringify(ev)); } catch (e) {} }
  function evRadio(name, opts, cur, cls = "", vals) {
    return `<div class="ev-opts ${cls}">${opts.map((o, i) => { const v = vals ? vals[i] : o; return `<label class="ev-opt"><input type="radio" name="${name}" value="${esc(v)}" ${String(cur) === String(v) ? "checked" : ""}><span>${esc(o)}</span></label>`; }).join("")}</div>`;
  }
  function evFormHtml() {
    const d = evOpen, st = setting(), old = myEval(d);
    const ids = Object.keys(ev.lessons).sort((a, b) => ev.lessons[a].period - ev.lessons[b].period);
    return `<form id="evForm" class="ev-form" novalidate>
      <div class="row between"><h2>교육 만족도 설문</h2><button type="button" class="btn line sm" id="evBack">← 목록</button></div>
      <div class="card hl"><b>신규자교육 ${esc(C)}기 ${(() => { const w = U.weekOf(U.eduDays(st), d); return w ? `(${w.no}주차)` : ""; })()}</b> · ${U.fmtDay(d)}
        <p class="small muted">교육과정 운영에 대한 의견을 객관적으로 응답해 주세요. 응답은 교육 개선에만 쓰입니다.${old ? "<br><b>이미 제출한 설문입니다. 고친 뒤 다시 제출하면 바뀝니다.</b>" : ""}</p></div>
      <div class="card" data-evsec="info"><h3>일반적 사항</h3>
        <div class="ev-q">성별</div>${evRadio("gender", U.EV.gender, ev.gender)}
        <div class="ev-q">연령</div>${evRadio("age", U.EV.age, ev.age)}
        <div class="ev-q">직급</div><select name="grade" class="field">${["", ...U.GRADES].map((g) => `<option value="${esc(g)}" ${g === ev.grade ? "selected" : ""}>${g ? esc(g) : "선택"}</option>`).join("")}</select>
        <div class="ev-q">근무기간</div>${evRadio("tenure", U.EV.tenure, ev.tenure)}
        <p class="small muted">일반적 사항은 한 번 고르면 다음 설문에 미리 채워집니다.</p></div>
      <div class="card" data-evsec="q1"><h3>1. 오늘 교육 내용에 대하여 전반적으로 만족하십니까?</h3>${evRadio("q1", U.EV.sat, ev.q1, "ev-col", [1, 2, 3, 4, 5])}</div>
      <h3 class="mt">2·3. 수업별 평가</h3>
      <p class="small muted">수업마다 강의 시간이 적절했는지와 7개 항목을 골라 주세요. <b>1 매우 부정적 · 2 부정적 · 3 보통 · 4 긍정적 · 5 매우 긍정적</b></p>
      ${ids.map((id) => { const L = ev.lessons[id]; return `<div class="card ev-lesson ${L.skip ? "skip" : ""}" data-evsec="L_${id}">
        <div><b>${L.period}${L.span > 1 ? "~" + (L.period + L.span - 1) : ""}교시 ${esc(L.title)}</b>${L.instructor ? `<div class="small muted">${esc(L.instructor)}</div>` : ""}</div>
        <label class="check mt"><input type="checkbox" data-evskip="${id}" ${L.skip ? "checked" : ""}> 이 수업은 듣지 않았어요 (이석·결석 등)</label>
        ${L.skip ? "" : `<div class="ev-q">강의 시간</div>${evRadio("t_" + id, U.EV.time, L.time)}
          ${U.EV.items.map((it, i) => `<div class="ev-item"><span>${esc(it)}</span>${evRadio(`s_${id}_${i}`, ["1", "2", "3", "4", "5"], L.s[i] || "", "ev-scale", [1, 2, 3, 4, 5])}</div>`).join("")}`}
      </div>`; }).join("")}
      <div class="card"><h3>4. 개선을 위한 건의사항</h3><textarea id="evSug" name="suggestion" class="field" rows="4" placeholder="자유롭게 적어 주세요 (선택)">${esc(ev.suggestion || "")}</textarea></div>
      <button class="btn big" type="submit">${old ? "고쳐서 다시 제출" : "설문 제출"}</button>
    </form>`;
  }
  function bindEval() {
    const f = $("evForm"); if (!f) return;
    const rerender = () => { const y = scrollY; f.outerHTML = evFormHtml(); bindEval(); scrollTo(0, y); };
    $("evBack").onclick = () => { evOpen = null; ev = null; render(true); scrollTo(0, 0); };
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
    f.onsubmit = async (e) => {
      e.preventDefault();
      ev.suggestion = $("evSug").value.trim();
      const miss = [];
      if (!ev.gender || !ev.age || !ev.grade || !ev.tenure) miss.push("info");
      if (!ev.q1) miss.push("q1");
      Object.keys(ev.lessons).forEach((id) => { const L = ev.lessons[id]; if (!L.skip && (!L.time || L.s.some((x) => !x))) miss.push("L_" + id); });
      f.querySelectorAll(".ev-miss").forEach((x) => x.classList.remove("ev-miss"));
      if (miss.length) {
        miss.forEach((k) => { const x = f.querySelector(`[data-evsec="${k}"]`); x && x.classList.add("ev-miss"); });
        const first = f.querySelector(".ev-miss"); first && first.scrollIntoView({ behavior: "smooth", block: "start" });
        return U.toast(`아직 고르지 않은 항목이 있습니다 (${miss.length}곳). 빨간 테두리를 확인하세요.`, "err");
      }
      const old = myEval(ev.date), now = Date.now();
      const doc = { ...ev, id: U.evId(ev.date, me.id), kind: "eval", studentId: me.id, name: me.name, dept: me.dept, group: me.group || "", doneAt: (old && old.doneAt) || now, updatedAt: now };
      try { await Store.set("surveyLogs", doc); } catch (er) { return U.toast("제출 실패: " + er.message, "err"); }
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
      <div class="card"><h3>📝 교육 만족도 설문</h3>
        <p class="small muted">매일 교육이 끝나면 그날 수업별로 작성해 주세요. 작성하지 못한 날은 나중에라도 작성할 수 있고, 제출한 설문도 고칠 수 있습니다.</p>
        ${days.length ? `<p>내 작성 <b>${done}</b> / ${days.length}일${done < days.length ? ` · <span style="color:var(--bad)">미작성 ${days.length - done}일</span>` : " · 모두 작성했습니다 👍"}</p>
        <ul class="list">${days.map((d) => { const m = myEval(d), k = U.evLessons(S.lessons, d).length; return `<li class="row between ${!m ? "ev-todo" : ""}"><span>${U.fmtDay(d)}${d === t ? " <b>(오늘)</b>" : ""}<br><span class="small muted">수업 ${k}개${m ? " · " + U.fmtDT(m.updatedAt || m.doneAt) + " 제출" : ""}</span></span>
          ${m ? `<span class="row">${U.badge("참여")}<button class="btn line sm" data-evopen="${d}">보기·수정</button></span>` : `<button class="btn sm" data-evopen="${d}">작성하기</button>`}</li>`; }).join("")}</ul>`
        : `<p class="empty">아직 설문할 교육일이 없습니다. 교육일에 시간표가 등록되면 여기에 나타납니다.</p>`}
      </div>
      ${viewGSurvey()}`;
  }

  /* 설문 열기: 구글 설문으로 이동하고 참여 기록 */
  function openSurvey(sv) {
    if (!sv) return U.toast("오늘 등록된 설문이 없습니다.", "err");
    const url = U.formLink(sv, me);
    const m = U.modal("📋 " + sv.title, `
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
    if (!code.startsWith("ATT.")) return U.toast("이 교육의 QR이 아닙니다.", "err");
    const st = setting();
    const t = U.today();
    const [, qd, qt] = code.split(".");
    if (!st.attToken || !qt || qt !== U.dayToken(st.attToken, qd)) return U.toast("유효하지 않은 출석 QR입니다. 최신 QR인지 확인하세요.", "err");
    if (qd === "ALL" && st.allQrOff) return U.toast("만능 출석 QR은 지금 쓰지 않습니다. 오늘 날짜의 QR을 찍어 주세요.", "err");
    if (qd !== "ALL" && qd !== t) return U.toast(`이 QR은 ${U.fmtDay(qd)} 출석용입니다. 오늘 날짜의 QR을 찍어 주세요.`, "err");
    if (!isEduDay(t)) return U.toast("오늘은 교육일이 아닙니다.", "err");
    const time = U.hm();
    /* 날짜별 QR은 정해진 시간대에만. 만능 QR은 아무 때나 찍을 수 있고, 시간대 밖이면 가까운 시간대로 기록(늦으면 '늦음' 표시) */
    let slot = U.currentSlot(st), late = false;
    if (!slot && qd === "ALL") { slot = U.slotFor(st, time); late = time > slot.to; }
    if (!slot) return U.toast("지금은 출석 시간이 아닙니다. " + U.slots(st).map((s) => `${s.name} ${s.from}~${s.to}`).join(", "), "err");
    if (myChecks(t).some((c) => c.slot === slot.key)) return U.toast(`${slot.name} 출석은 이미 기록되었습니다.`);
    try {
      await Store.set("checks", { id: `${t}_${me.id}_${slot.key}`, date: t, studentId: me.id, slot: slot.key, time, at: Date.now(), by: "self", ...(late ? { late: true } : {}) });
      U.toast(`✅ ${slot.name} 출석 완료 (${time})${late ? ` · ${slot.name} 시간대(${slot.from}~${slot.to})가 지나 늦게 찍은 것으로 기록` : ""}`, "ok");
      if (navigator.vibrate) navigator.vibrate(100);
    } catch (e) { U.toast("출석 실패: " + e.message, "err"); }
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
        return `<button class="btn ghost sm" id="btnBack">← 목록</button>
          <div class="card mt"><h2>${n.important ? '<span class="pin">[중요]</span>' : ""}${esc(n.title)}</h2>
          <div class="small muted mb">${U.fmtDT(n.createdAt)}${n.updatedAt ? " (수정됨)" : ""}</div>
          <div class="notice-body">${U.nl2br(n.body)}</div></div>`;
      }
      noticeOpen = null;
    }
    const list = sortedNotices();
    return `<h2>공지사항</h2>
      <div class="card">${list.length ? `<ul class="list">${list.map((n) => `<li class="click" data-notice="${n.id}">
        ${isRead(n.id) ? "" : '<span class="dot" title="안 읽음"></span>'}${n.important ? '<span class="pin">[중요]</span>' : ""}<b>${esc(n.title)}</b>
        <div class="small muted">${U.fmtDT(n.createdAt)}</div></li>`).join("")}</ul>` : `<p class="empty">공지가 없습니다.</p>`}</div>`;
  }

  function viewTask() {
    const list = S.assignments.slice().sort((a, b) => (a.due || "9").localeCompare(b.due || "9") || a.createdAt - b.createdAt);
    const max = U.cfg.maxFileMB || 10;
    return `<h2>과제 제출</h2>
      ${list.length ? list.map((a) => {
        const s = mySub(a.id);
        const over = a.due && new Date(a.due) < new Date();
        return `<div class="card ${s ? "" : "hl"}">
          <div class="row between"><h3>${esc(a.title)}</h3>${s ? U.badge(s.late ? "지각제출" : "제출") : U.badge("미제출")}</div>
          ${a.due ? `<div class="small ${over && !s ? "" : "muted"}" ${over && !s ? 'style="color:var(--bad)"' : ""}>마감 ${esc(a.due.replace("T", " "))}${over ? " (마감 지남)" : ""}</div>` : ""}
          ${a.desc ? `<div class="notice-body mt">${U.nl2br(a.desc)}</div>` : ""}
          ${s ? `<div class="post mt"><div class="meta">제출 ${U.fmtDT(s.submittedAt)}</div>${s.text ? `<div class="body">${U.nl2br(s.text)}</div>` : ""}
            ${s.fileId ? `<button class="btn line sm" data-dl="${s.fileId}" data-name="${esc(s.fileName)}">📎 ${esc(s.fileName)} (${U.size(s.fileSize || 0)})</button>` : ""}</div>` : ""}
          ${s ? `<details class="mt redo" data-a="${a.id}" ${redoOpen[a.id] ? "open" : ""}><summary class="small">다시 제출하기 (덮어쓰기)</summary>` : ""}
          <form data-submit="${a.id}" class="mt">
            <label for="tx_${a.id}">${s ? "새 제출 내용" : "제출 내용"}</label>
            <textarea id="tx_${a.id}" placeholder="글로 제출하거나 아래에 파일을 붙이세요"></textarea>
            <label for="fl_${a.id}">파일 (${max}MB까지, HWP·PDF·워드·엑셀·사진 등)</label>
            <input type="file" id="fl_${a.id}" class="field">
            <div class="mt"><button class="btn" type="submit">${s ? "다시 제출" : "제출하기"}</button></div>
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
            ${c.studentId === me.id ? `<button class="btn ghost sm" data-delcmt="${c.id}">✕</button>` : ""}</div>`).join("")}
            <form class="row mt" data-cmt="${p.id}"><input id="cm_${p.id}" class="grow" placeholder="댓글" required><button class="btn sm" type="submit">등록</button></form>
          </div></div>`;
      }).join("") : `<div class="card"><p class="empty">첫 글을 남겨 보세요.</p></div>`}`;
  }

  /* ---------- 동작 ---------- */
  function go(t) { if (location.hash === "#" + t) { tab = t; noticeOpen = null; render(true); } else location.hash = t; }

  function bind() {
    const $ = (id) => document.getElementById(id);
    $("btnOut").onclick = () => { if (confirm("로그아웃할까요?")) logout(); };
    app.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => go(b.dataset.tab)));
    app.querySelectorAll("[data-ttw]").forEach((b) => (b.onclick = () => { ttWeek = +b.dataset.ttw; render(true); }));
    app.querySelectorAll("[data-ttm]").forEach((b) => (b.onclick = () => { ttMode = b.dataset.ttm; render(true); }));
    app.querySelectorAll("[data-notice]").forEach((li) => (li.onclick = () => openNotice(li.dataset.notice)));

    app.querySelectorAll("#btnScan").forEach((b) => (b.onclick = scan));
    app.querySelectorAll("[data-svy]").forEach((b) => (b.onclick = () => openSurvey(S.surveys.find((s) => s.id === b.dataset.svy))));
    app.querySelectorAll("[data-evopen]").forEach((b) => (b.onclick = () => { evStart(b.dataset.evopen); if (tab !== "survey") { tab = "survey"; history.replaceState(null, "", "#survey"); } render(true); scrollTo(0, 0); }));
    bindEval();
    if ($("btnNotify")) $("btnNotify").onclick = () => Notification.requestPermission().then((p) => { U.toast(p === "granted" ? "알림을 켰습니다." : "알림이 허용되지 않았습니다."); render(true); });
    if ($("btnBack")) $("btnBack").onclick = () => { noticeOpen = null; render(true); };

    // 신청
    const rf = $("reqForm");
    if (rf) {
      const rerender = () => { rf.outerHTML = reqFormHtml(); bind(); };
      rf.querySelectorAll("[name=rqType]").forEach((r) => (r.onchange = () => { rq.type = r.value; if (rq.type === "결석") rq.dateTo = rq.dateTo || rq.date; rerender(); }));
      rf.querySelectorAll("[data-rqq]").forEach((b) => (b.onclick = () => { const t = U.today(); rq.date = t; rq.dateTo = U.addDays(t, +b.dataset.rqq); rerender(); }));
      $("rqDate").onchange = (e) => { rq.date = e.target.value; if (rq.type === "이석") rq.lessons = []; else if (!rq.dateTo || rq.dateTo < rq.date) rq.dateTo = rq.date; rerender(); };
      if ($("rqDateTo")) $("rqDateTo").onchange = (e) => { rq.dateTo = e.target.value; rerender(); };
      rf.querySelectorAll("[data-rql]").forEach((c) => (c.onchange = () => {
        rq.lessons = c.checked ? [...new Set([...rq.lessons, c.dataset.rql])] : rq.lessons.filter((x) => x !== c.dataset.rql);
        fillLeaveTimes(); $("rqFrom").value = rq.from; $("rqTo").value = rq.to;
      }));
      if ($("rqFrom")) { $("rqFrom").oninput = (e) => (rq.from = e.target.value); $("rqTo").oninput = (e) => (rq.to = e.target.value); }
      $("rqReason").oninput = (e) => (rq.reason = e.target.value);
      rf.onsubmit = async (e) => {
        e.preventDefault();
        const type = rq.type, reason = $("rqReason").value.trim(), file = $("rqFile").files[0];
        const max = (U.cfg.maxFileMB || 10) * 1024 * 1024;
        if (!rq.date || !reason) return U.toast("날짜와 사유를 입력하세요.", "err");
        let extra;
        if (type === "결석") {
          const ds = absentDays();
          if (!ds.length) return U.toast("결석 기간에 교육일이 없습니다. 날짜를 확인하세요.", "err");
          extra = { date: ds[0], dates: ds, from: "", to: "", lessons: [] };
        } else {
          const from = $("rqFrom").value, to = $("rqTo").value;
          if (!from || !to || from >= to) return U.toast("이석할 수업을 고르거나 시작·종료 시각을 바르게 입력하세요.", "err");
          const lessons = U.lessonsOn(S.lessons, rq.date).filter((l) => rq.lessons.includes(l.id)).map((l) => ({ id: l.id, period: l.period, span: l.span || 1, title: l.title || "" }));
          extra = { date: rq.date, from, to, lessons };
        }
        if (file && file.size > max * 3) return U.toast(`파일이 너무 큽니다 (${U.size(file.size)}).`, "err");
        const btn = rf.querySelector("button[type=submit]");
        btn.disabled = true; btn.textContent = file ? "올리는 중…" : "신청 중…";
        try {
          let fileMeta = {};
          if (file) {
            const f2 = await U.shrinkImage(file);
            if (f2.size > max) throw new Error(`파일이 너무 큽니다 (${U.size(f2.size)}). ${U.cfg.maxFileMB || 10}MB 이하로 올려 주세요.`);
            const fileId = await Store.putFile(f2, { name: f2.name, studentId: me.id, kind: "request" });
            fileMeta = { fileId, fileName: f2.name, fileSize: f2.size, fileType: f2.type };
          }
          await Store.set("requests", { studentId: me.id, name: me.name, dept: me.dept, type, ...extra, reason, ...fileMeta, status: "대기", createdAt: Date.now() });
          rq = { type, date: U.today(), dateTo: "", lessons: [], from: "", to: "", reason: "" };
          document.activeElement && document.activeElement.blur();
          U.toast("신청했습니다. 담당자 승인을 기다려 주세요.", "ok");
          render(true);
        } catch (er) { U.toast("신청 실패: " + er.message, "err"); btn.disabled = false; btn.textContent = "신청하기"; }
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
      U.toast("제출 실패: " + e.message, "err");
      btn.disabled = false; btn.textContent = "제출하기";
    }
  }

  async function downloadFile(id, name) {
    try {
      const b = await Store.getFile(id);
      if (!b) return U.toast("파일을 찾을 수 없습니다.", "err");
      U.download(name || "file", b);
    } catch (e) { U.toast("내려받기 실패: " + e.message, "err"); }
  }

  if (me) start();
  else {
    const upId = localStorage.getItem(UPKEY);
    const sg = upId ? await Store.get("signups", upId).catch(() => null) : null;
    sg ? renderPending(sg) : renderLogin();
  }
})();
