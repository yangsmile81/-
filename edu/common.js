/* 교육생·관리자 화면 공통 도구 */
(function () {
  const U = {};
  const CFG = window.EDU_CONFIG || {};
  const p2 = (n) => String(n).padStart(2, "0");
  const WD = "일월화수목금토";

  U.cfg = CFG;
  U.cohort = function () {
    const p = new URLSearchParams(location.search).get("c") || "";
    return p.replace(/[^0-9A-Za-z_-]/g, "") || String(CFG.defaultCohort || 5);
  };
  U.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  U.nl2br = (s) => U.esc(s).replace(/\n/g, "<br>");
  U.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  U.ymd = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  U.today = () => U.ymd(new Date());
  U.hm = (d = new Date()) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
  U.fmtDT = (ms) => (ms ? `${U.ymd(new Date(ms))} ${U.hm(new Date(ms))}` : "");
  U.fmtShort = (ms) => { if (!ms) return ""; const d = new Date(ms); return `${d.getMonth() + 1}.${d.getDate()} ${U.hm(d)}`; };
  U.fmtDay = (s) => {
    if (!s) return "";
    const [y, m, d] = s.split("-").map(Number);
    return `${m}월 ${d}일(${WD[new Date(y, m - 1, d).getDay()]})`;
  };
  U.fmtMD = (s) => { if (!s) return ""; const [y, m, d] = s.split("-").map(Number); return `${m}.${d}(${WD[new Date(y, m - 1, d).getDay()]})`; };
  U.norm = (s) => String(s || "").replace(/\s+/g, "").toLowerCase();
  U.size = (b) => (b < 1024 ? b + "B" : b < 1048576 ? Math.round(b / 1024) + "KB" : (b / 1048576).toFixed(1) + "MB");
  U.safeName = (s) => String(s || "").replace(/[\\/:*?"<>|\r\n\t]+/g, "_").trim().slice(0, 80) || "파일";

  /* 교육일 */
  U.eduDays = (st) => {
    const t = (st && st.eduDays) || "";
    return [...new Set(t.split(/[\s,]+/).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)))].sort();
  };
  U.rangeDays = (from, to, skipWeekend) => {
    const out = [];
    if (!from || !to) return out;
    const [y1, m1, d1] = from.split("-").map(Number), [y2, m2, d2] = to.split("-").map(Number);
    const a = new Date(y1, m1 - 1, d1), b = new Date(y2, m2 - 1, d2);
    for (let d = a; d <= b && out.length < 400; d.setDate(d.getDate() + 1)) {
      if (skipWeekend && (d.getDay() === 0 || d.getDay() === 6)) continue;
      out.push(U.ymd(d));
    }
    return out;
  };

  U.addDays = (s, n) => { const [y, m, d] = s.split("-").map(Number); return U.ymd(new Date(y, m - 1, d + n)); };

  /* 이석·결석 신청: 결석은 여러 날(dates), 이석은 하루(date) */
  U.reqDates = (r) => (Array.isArray(r.dates) && r.dates.length ? r.dates : [r.date]);
  U.reqOn = (r, d) => U.reqDates(r).includes(d);
  U.reqWhen = (r) => {
    const ds = U.reqDates(r);
    if (r.type === "결석") return ds.length > 1 ? `${U.fmtMD(ds[0])} ~ ${U.fmtMD(ds[ds.length - 1])} (${ds.length}일)` : U.fmtDay(ds[0]);
    const ls = (r.lessons || []).map((l) => l.title).filter(Boolean);
    return `${U.fmtDay(r.date)} · ${r.from}~${r.to}${ls.length ? ` · ${ls.join(", ")}` : ""}`;
  };
  /* 사진은 긴 변 1600px JPEG로 줄여 올린다(그 밖의 파일은 그대로) */
  U.shrinkImage = async (file, max = 1600) => {
    if (!/^image\/(jpeg|png|webp|heic|heif)/i.test(file.type) || file.size < 400 * 1024) return file;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
      cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
      const blob = await new Promise((res) => cv.toBlob(res, "image/jpeg", 0.82));
      if (!blob || blob.size >= file.size) return file;
      return new File([blob], (file.name || "photo").replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
    } catch (e) { return file; }
  };

  /* 교육생별 교육 대상 기간(중도 참여·중도 종료). from/to가 없으면 교육 전체 기간이 대상 */
  U.inRange = (s, d) => !!s && (!s.from || d >= s.from) && (!s.to || d <= s.to);
  U.periodTxt = (s) => (s && (s.from || s.to) ? `${s.from ? U.fmtMD(s.from) : "처음"} ~ ${s.to ? U.fmtMD(s.to) : "끝"}` : "");
  /* Firebase 오류를 한글 안내로 */
  U.errMsg = (e, fallback = "처리하지 못했습니다.") => {
    const code = String((e && (e.code || e.message)) || "");
    const M = [
      [/invalid-credential|wrong-password|user-not-found|invalid-login/, "이메일 또는 비밀번호가 맞지 않습니다. 로그인 정보를 확인해 주세요. 문제가 계속되면 교육 담당자에게 문의해 주세요."],
      [/invalid-email/, "이메일 형식이 올바르지 않습니다."],
      [/too-many-requests/, "로그인 시도가 너무 많습니다. 잠시 뒤 다시 시도해 주세요."],
      [/user-disabled/, "사용이 중지된 계정입니다. 교육 담당자에게 문의해 주세요."],
      [/network-request-failed|unavailable|offline|Failed to fetch|NetworkError/i, "인터넷 연결이 불안정합니다. 연결을 확인한 뒤 다시 시도해 주세요."],
      [/permission-denied|insufficient permissions/i, "권한이 없어 처리하지 못했습니다. 다시 로그인하거나 교육 담당자에게 문의해 주세요."],
      [/deadline-exceeded|timeout/i, "응답이 늦어 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요."],
      [/quota|resource-exhausted/i, "오늘 사용할 수 있는 양을 넘었습니다. 교육 담당자에게 문의해 주세요."],
    ];
    const hit = M.find(([re]) => re.test(code));
    return hit ? hit[1] : `${fallback} 잠시 뒤 다시 시도해 주세요.`;
  };
  /* ---------- 개인 확인 번호(교육생 본인 확인) ----------
     keys/{keyId}: 이름·소속과로 교육생을 찾는 색인(studentId, salt) · pins/{studentId}: 번호의 해시(관리자만 읽음)
     members/{기기uid}: 이 기기가 어느 교육생인지(번호가 맞을 때만 만들 수 있음 — 보안 규칙이 검사) */
  U.sha256 = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  U.keyId = (c, name, dept) => U.sha256(`key|${c}|${U.norm(name)}|${U.norm(dept)}`).then((h) => h.slice(0, 40));
  U.pinHash = (salt, pin) => U.sha256(`pin|${salt}|${pin}`);
  U.newSalt = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join("");
  U.validPin = (p) => /^\d{4,6}$/.test(p || "");
  /* ---------- 과목(수업)별 출석 (5기부터) ----------
     · 출석 단위 = 시간표의 수업 하나(이어지는 교시는 하나). 입소식·수료식·시험 등 모든 수업 포함
     · 수업 시작 10분 전 ~ 10분 후에 찍으면 출석, 30분 후까지는 지각, 그 뒤는 결석
     · 2교시 이상 수업도 시작할 때 한 번만 찍는다
     · 하루 판정 없이 참여 시간만 계산: 출석 = 수업 시간 전체, 지각 = 찍은 시각 ~ 수업 끝. 하루 최대 6시간 */
  U.ATT = { before: 10, ok: 10, late: 30, cap: 360 };
  U.LST = [["출석", "#1b8a4c"], ["지각", "#e08a00"], ["이석", "#2a6fd6"], ["공결", "#6a3fc8"], ["결석", "#c8312e"]];
  U.toMin = (hm) => { const [h, m] = String(hm || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
  U.fromMin = (n) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  U.durTxt = (n) => { n = Math.max(0, Math.round(n || 0)); const h = Math.floor(n / 60), m = n % 60; return h && m ? `${h}시간 ${m}분` : h ? `${h}시간` : `${m}분`; };
  U.lessonSlot = (l) => "L_" + l.id;
  /* 그날 출석 대상 수업(시간 순): {l, from, to, min, win:[열림, 정상끝, 지각끝]} */
  U.attLessons = (st, lessons, d) => U.lessonsOn(lessons, d).map((l) => {
    const [a, b] = U.lessonTime(l, st).split("~");
    if (!/^\d{1,2}:\d{2}$/.test(a || "") || !/^\d{1,2}:\d{2}$/.test(b || "")) return null;
    const f = U.toMin(a), t = U.toMin(b);
    return { l, from: a, to: b, min: Math.max(0, t - f), win: [U.fromMin(Math.max(0, f - U.ATT.before)), U.fromMin(f + U.ATT.ok), U.fromMin(f + U.ATT.late)] };
  }).filter(Boolean);
  /* 지금 찍으면 어느 수업에 기록되는지 (only: 특정 수업만) */
  U.lessonFor = (st, lessons, d, hm = U.hm(), only) => {
    const L = U.attLessons(st, lessons, d).filter((x) => !only || x.l.id === only);
    const hit = L.filter((x) => hm >= x.win[0] && hm <= x.win[2]).sort((a, b) => Math.abs(U.toMin(a.from) - U.toMin(hm)) - Math.abs(U.toMin(b.from) - U.toMin(hm)))[0];
    return hit ? { ...hit, late: hm > hit.win[1] } : null;
  };
  const lvHit = (r, x) => (Array.isArray(r.lessons) && r.lessons.some((y) => y.id === x.l.id)) || (r.from && r.to && r.from < x.to && r.to > x.from);
  /* 한 사람의 하루: ctx = {st, lessons, checks(그날 본인 것), leaves(승인 이석), absent(승인 결석), today, now} */
  U.dayAtt = (d, ctx) => {
    const today = ctx.today || U.today(), now = ctx.now || U.hm();
    const rows = U.attLessons(ctx.st, ctx.lessons, d).map((x) => {
      const c = (ctx.checks || []).find((k) => k.slot === "L_" + x.l.id);
      let st, part = 0;
      if (c) { const late = c.late || c.time > x.win[1]; st = late ? "지각" : "출석"; part = late ? Math.max(0, U.toMin(x.to) - Math.max(U.toMin(x.from), U.toMin(c.time))) : x.min; }
      else if (ctx.absent) st = "공결";
      else if ((ctx.leaves || []).some((r) => lvHit(r, x))) st = "이석";
      else if (d < today || (d === today && now > x.win[2])) st = "결석";
      else if (d === today && now >= x.win[0]) st = "지금";
      else st = "예정";
      return { ...x, c, st, part: Math.min(part, x.min) };
    });
    const sum = (f) => Math.min(U.ATT.cap, rows.reduce((a, r) => a + f(r), 0));
    const past = rows.filter((r) => r.st !== "예정" && r.st !== "지금");
    return { rows, total: sum((r) => r.min), part: sum((r) => r.part), excused: sum((r) => (r.st === "이석" || r.st === "공결" ? r.min : 0)), pastTotal: Math.min(U.ATT.cap, past.reduce((a, r) => a + r.min, 0)) };
  };
  /* 수업별 QR: ATT.{날짜}~{수업id}.{토큰} — 그 수업의 출석 시간에만 인정 */
  U.lessonCode = (token, d, lid) => `ATT.${d}~${lid}.${U.dayToken(token, d + "~" + lid)}`;
  /* 하루 세 번 QR 출석 시간대 */
  U.DEFAULT_SLOTS = [
    { key: "am", name: "오전", from: "08:50", to: "09:10" },
    { key: "pm", name: "오후", from: "12:50", to: "13:10" },
    { key: "end", name: "종료", from: "17:00", to: "17:20" },
  ];
  U.slots = (st) => {
    const s = (st && st.slots) || {};
    return U.DEFAULT_SLOTS.map((d) => ({ ...d, from: (s[d.key] && s[d.key].from) || d.from, to: (s[d.key] && s[d.key].to) || d.to }));
  };
  U.currentSlot = (st, hm = U.hm()) => U.slots(st).find((s) => hm >= s.from && hm <= s.to) || null;
  /* 시간대 밖에 찍은 경우(만능 QR): 다음 시간대 시작 전까지는 앞 시간대로 본다
     예) ~12:49 오전, 12:50~16:59 오후, 17:00~ 종료 */
  U.slotFor = (st, hm = U.hm()) => {
    const sl = U.slots(st);
    let r = sl[0];
    sl.forEach((s) => { if (hm >= s.from) r = s; });
    return r;
  };
  const overlaps = (r, slot) => r.from && r.to && r.from <= slot.to && r.to >= slot.from;
  /*
   * 하루 출석 판정
   *  ctx: { st(settings), att(관리자 기록), checks(그날 그 사람 QR 체크 배열), leaves(승인된 이석), absent(승인된 결석), today, now }
   *  - 관리자가 상태를 정했으면 그 상태
   *  - 결석 승인 → 공결
   *  - 오전 체크 있음: 지난 시간대를 모두 찍었으면 출석, 종료 체크가 빠졌으면 조퇴
   *  - 오전 체크 없이 오후·종료만 → 지각
   *  - 아무것도 없음 → 미체크 (지난 날)  / 이석 승인된 시간대는 빠져도 인정
   */
  U.judge = (date, ctx) => {
    if (ctx.att && ctx.att.status) return ctx.att.status;
    if (ctx.absent) return "공결";
    const today = ctx.today || U.today(), now = ctx.now || U.hm();
    if (date > today) return "";
    const slots = U.slots(ctx.st);
    const done = (s) => (ctx.checks || []).some((c) => c.slot === s.key) || (ctx.leaves || []).some((r) => overlaps(r, s));
    const passed = slots.filter((s) => date < today || now > s.to);
    const any = slots.some((s) => (ctx.checks || []).some((c) => c.slot === s.key));
    if (!any) return date === today && now < slots[0].from ? "" : "미체크";
    if (!done(slots[0])) return "지각";
    /* 오전 시간대가 지나서 찍은 오전 체크(만능 QR)는 지각 */
    if (!(ctx.leaves || []).some((r) => overlaps(r, slots[0])) && (ctx.checks || []).some((c) => c.slot === slots[0].key && c.late)) return "지각";
    const last = slots[slots.length - 1];
    if (passed.includes(last) && !done(last)) return "조퇴";
    return "출석";
  };

  /* QR 내용: 앱 주소 ?c=기수&qr=ATT.토큰 / SVY.today / SVY.설문id */
  U.appBase = () => location.href.replace(/([?#].*)?$/, "").replace(/[^/]*$/, "").replace(/admin\/$/, ""); // 교육생 앱 주소(관리자 앱은 admin/ 폴더)
  U.studentUrl = (c) => `${U.appBase()}index.html?c=${encodeURIComponent(c)}`;
  /* ---------- 교육 만족도 설문(앱 안에서 작성) ----------
     응답은 surveyLogs 컬렉션에 EV_날짜_교육생id 문서로 저장(kind: "eval") — 교육생이 쓸 수 있는 기존 규칙을 그대로 씀 */
  U.EV = {
    items: ["내용전달성", "강사의 전문성", "업무활용도", "교안구성도", "질의응답·소통", "실습효과", "강의시간"],
    scale: ["매우 부정적", "부정적", "보통", "긍정적", "매우 긍정적"],
    sat: ["전혀 그렇지 않다", "대체로 그렇지 않다", "보통이다", "대체로 그렇다", "매우 그렇다"],
    gender: ["남", "여"],
    age: ["29세 이하", "30~39세", "40~49세", "50세 이상"],
    tenure: ["6개월 미만", "6개월~1년 미만", "1~3년 미만", "3~5년 미만", "5~10년 미만", "10년 이상"],
    time: ["적절", "단축 필요", "연장 필요"],
  };
  U.evId = (d, sid) => `EV_${d}_${sid}`;
  U.isEval = (l) => l && l.kind === "eval";
  /* 그날 평가할 수업: 입소식·평가·수료식 같은 '기타'는 뺀다 */
  U.evLessons = (lessons, d) => lessons.filter((l) => l.date === d && l.kind !== "기타" && l.title).sort((a, b) => a.period - b.period);
  U.mean = (a) => { const v = a.filter((x) => typeof x === "number" && x > 0); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
  U.f2 = (x) => (x == null ? "-" : (Math.round(x * 100) / 100).toFixed(2));
  /* 기관 표시: 공정거래위원회 공식 로고(원본 SVG, 비율·색 그대로) + 조사교육담당관실 */
  U.orgBrand = (cls) => `<div class="${cls}"><img class="org-logo" src="${U.appBase()}ftc-logo.svg" alt="공정거래위원회" width="247" height="59"><span class="org-unit">조사교육담당관실</span></div>`;
  U.manualFoot = (kind) => `<div class="manual-foot"><a class="btn line sm" href="${U.appBase()}manual/${kind}-manual.pdf?v=20261225b" download="신규자교육_${kind === "admin" ? "관리자" : "교육생"}_사용설명서.pdf">${window.ICON ? window.ICON("book-open") : ""} 사용설명서 (PDF)</a><span class="install-slot"></span></div>`; // 화면 하단 설명서 버튼 + 앱 설치 버튼 자리(install.js가 채움)
  U.adminUrl = (c) => `${U.appBase()}admin/?c=${encodeURIComponent(c)}`;
  /* 날짜별 출석 코드: ATT.날짜.일일토큰 (그날 QR만 인정) */
  U.dayToken = (token, date) => {
    let h1 = 0x811c9dc5, h2 = 5381;
    const s = `${token}|${date}`;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
      h2 = (Math.imul(h2, 33) + c) >>> 0;
    }
    return (h1.toString(36) + h2.toString(36)).slice(0, 10);
  };
  U.attCode = (token, date) => `ATT.${date}.${U.dayToken(token, date)}`;
  U.qrUrl = (c, code) => `${U.appBase()}?c=${encodeURIComponent(c)}&qr=${encodeURIComponent(code)}`;
  U.parseQR = (text) => {
    const t = String(text || "").trim();
    try { const u = new URL(t); const q = u.searchParams.get("qr"); if (q) return { code: q, c: u.searchParams.get("c") || "" }; } catch (e) {}
    if (/^(ATT|SVY)\./.test(t)) return { code: t, c: "" };
    return null;
  };

  /* 외부 라이브러리(필요할 때만 불러옴) */
  const libs = {};
  U.loadLib = (src, globalName) => {
    if (window[globalName]) return Promise.resolve(window[globalName]);
    if (!libs[src]) libs[src] = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.onload = () => res(window[globalName]); s.onerror = () => { delete libs[src]; rej(new Error("필요한 도구를 불러오지 못했습니다. 인터넷 연결을 확인하세요.")); };
      document.head.appendChild(s);
    });
    return libs[src];
  };
  U.JSQR = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js";
  U.QRGEN = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js";
  U.qrSvg = async (text, cell = 6) => {
    const qrcode = await U.loadLib(U.QRGEN, "qrcode");
    const q = qrcode(0, "M"); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: cell, margin: 2, scalable: true });
  };

  /* 인쇄·공유용 QR 이미지(PNG, A4 비율 1240×1754) */
  U.qrPng = async (text, { top = "", head = "", sub = "", foot = "" } = {}) => {
    const qrcode = await U.loadLib(U.QRGEN, "qrcode");
    const q = qrcode(0, "M"); q.addData(text); q.make();
    const W = 1240, H = 1754, cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    const font = (px, w = 400) => `${w} ${px}px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif`;
    const wrap = (s, px, w, y, color, lh = 1.45, maxW = W - 160) => {
      g.font = font(px, w); g.fillStyle = color;
      String(s).split("\n").forEach((para) => {
        let line = "";
        for (const ch of para) { if (g.measureText(line + ch).width > maxW && line) { g.fillText(line, W / 2, y); y += px * lh; line = ch; } else line += ch; }
        if (line) { g.fillText(line, W / 2, y); y += px * lh; }
      });
      return y;
    };
    let y = 150;
    if (top) y = wrap(top, 40, 400, y, "#555") + 20;
    if (head) y = wrap(head, 96, 800, y + 60, "#13315c") + 20;
    const n = q.getModuleCount(), size = 900, cell = Math.floor(size / (n + 4)), qs = cell * (n + 4), x0 = (W - qs) / 2, y0 = y + 10;
    g.fillStyle = "#000";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(x0 + (c + 2) * cell, y0 + (r + 2) * cell, cell, cell);
    y = y0 + qs + 70;
    if (sub) y = wrap(sub, 34, 400, y, "#333") + 10;
    if (foot) wrap(foot, 26, 400, Math.max(y, H - 90), "#999");
    return await new Promise((res) => cv.toBlob(res, "image/png"));
  };

  /* QR 스캔: 카메라 실시간 인식 + 사진 찍어 인식 */
  async function decodeCanvas(canvas) {
    if ("BarcodeDetector" in window) {
      try { const d = new BarcodeDetector({ formats: ["qr_code"] }); const r = await d.detect(canvas); if (r[0]) return r[0].rawValue; } catch (e) {}
    }
    const jsQR = await U.loadLib(U.JSQR, "jsQR");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const r = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
    return r ? r.data : null;
  }
  U.scanQR = (title = "QR 코드 찍기") => new Promise((resolve) => {
    let stream = null, stop = false, done = false;
    const m = U.modal(title, `
      <div style="position:relative;background:#000;border-radius:10px;overflow:hidden;aspect-ratio:1/1;max-width:420px;margin:0 auto">
        <video id="qrVideo" playsinline muted style="width:100%;height:100%;object-fit:cover"></video>
        <div style="position:absolute;inset:18%;border:3px solid rgba(255,255,255,.85);border-radius:14px"></div>
      </div>
      <p class="small muted mt" id="qrMsg" style="text-align:center">종이의 QR 코드를 네모 안에 맞춰 주세요.</p>
      <div style="text-align:center"><label class="btn line sm">${window.ICON ? window.ICON("camera") : ""} 사진 찍어서 인식<input type="file" accept="image/*" capture="environment" id="qrFile" class="hidden"></label></div>`);
    const finish = (val) => {
      if (done) return; done = true; stop = true;
      if (stream) stream.getTracks().forEach((t) => t.stop());
      m.close(); resolve(val);
    };
    m.el.addEventListener("click", (e) => { if (e.target === m.el || e.target.closest("[data-close]")) finish(null); });
    const msg = (t) => { const el = document.getElementById("qrMsg"); if (el) el.textContent = t; };
    const canvas = document.createElement("canvas");
    const video = document.getElementById("qrVideo");
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (stop) return stream.getTracks().forEach((t) => t.stop());
        video.srcObject = stream; await video.play();
        const tick = async () => {
          if (stop) return;
          if (!document.body.contains(m.el)) return finish(null);
          if (video.videoWidth) {
            const w = Math.min(640, video.videoWidth), h = Math.round((video.videoHeight * w) / video.videoWidth);
            canvas.width = w; canvas.height = h;
            canvas.getContext("2d", { willReadFrequently: true }).drawImage(video, 0, 0, w, h);
            try { const v = await decodeCanvas(canvas); if (v) return finish(v); } catch (e) { msg(e.message); }
          }
          setTimeout(tick, 250);
        };
        tick();
      } catch (e) {
        msg("카메라를 열 수 없습니다. 아래 [사진 찍어서 인식]을 눌러 주세요.");
      }
    })();
    document.getElementById("qrFile").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      msg("인식 중…");
      try {
        const bmp = await createImageBitmap(f);
        const w = Math.min(1200, bmp.width), h = Math.round((bmp.height * w) / bmp.width);
        canvas.width = w; canvas.height = h; canvas.getContext("2d", { willReadFrequently: true }).drawImage(bmp, 0, 0, w, h);
        const v = await decodeCanvas(canvas);
        v ? finish(v) : msg("QR을 찾지 못했습니다. QR이 크게 나오게 다시 찍어 주세요.");
      } catch (er) { msg("인식 실패: " + er.message); }
    };
  });

  /* 구글 설문 */
  U.formLink = (sv, me) => {
    let url = sv.formUrl || "";
    const add = [];
    if (sv.nameEntry && me) add.push(`${sv.nameEntry}=${encodeURIComponent(me.name)}`);
    if (sv.deptEntry && me) add.push(`${sv.deptEntry}=${encodeURIComponent(me.dept)}`);
    if (add.length) url += (url.includes("?") ? "&" : "?") + "usp=pp_url&" + add.join("&");
    return url;
  };
  U.parseCSV = (text) => {
    const rows = []; let row = [], cell = "", q = false;
    text = String(text || "").replace(/^\ufeff/, "");
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => c !== ""));
  };
  const csvCache = {};
  U.fetchResponses = async (csvUrl, maxAge = 60000) => {
    const c = csvCache[csvUrl];
    if (c && Date.now() - c.at < maxAge) return c.data;
    const res = await fetch(csvUrl, { cache: "no-store" });
    if (!res.ok) throw new Error("응답 시트를 읽지 못했습니다 (" + res.status + ")");
    const rows = U.parseCSV(await res.text());
    const head = rows[0] || [];
    const find = (re) => head.findIndex((h) => re.test(h));
    const data = { head, rows: rows.slice(1), nameCol: find(/이름|성명/), deptCol: find(/소속|부서|과$/), timeCol: find(/타임스탬프|timestamp/i) };
    csvCache[csvUrl] = { at: Date.now(), data };
    return data;
  };
  U.responded = (data, name, dept) => !!(data && data.nameCol >= 0 && data.rows.some((r) => U.norm(r[data.nameCol]) === U.norm(name) && (data.deptCol < 0 || U.norm(r[data.deptCol]) === U.norm(dept))));
  /* 문항별 통계: 숫자(척도)면 평균·분포, 선택형이면 응답 수 */
  U.surveyStats = (data) => {
    const skip = new Set([data.nameCol, data.deptCol, data.timeCol]);
    return data.head.map((h, i) => {
      if (skip.has(i)) return null;
      const vals = data.rows.map((r) => (r[i] || "").trim()).filter(Boolean);
      if (!vals.length) return { q: h, type: "empty", n: 0 };
      if (vals.every((v) => /^-?\d+(\.\d+)?$/.test(v))) {
        const nums = vals.map(Number); const dist = {};
        nums.forEach((n) => (dist[n] = (dist[n] || 0) + 1));
        return { q: h, type: "num", n: nums.length, avg: nums.reduce((a, b) => a + b, 0) / nums.length, dist };
      }
      const textLike = /건의|의견|자유|소감|하고\s*싶은|바라는|개선|기타|이유|서술/.test(h) || vals.some((v) => v.length > 40);
      if (textLike) return { q: h, type: "text", n: vals.length, samples: vals.slice(-5) };
      const cnt = {};
      vals.forEach((v) => v.split(/,\s+/).forEach((x) => (cnt[x] = (cnt[x] || 0) + 1)));
      const keys = Object.keys(cnt);
      if (keys.length > Math.max(8, vals.length * 0.6)) return { q: h, type: "text", n: vals.length, samples: vals.slice(-5) };
      return { q: h, type: "choice", n: vals.length, counts: keys.sort((a, b) => cnt[b] - cnt[a]).map((k) => [k, cnt[k]]) };
    }).filter(Boolean);
  };
  U.statsHtml = (stats, showText) => stats.map((s) => {
    const esc = U.esc;
    if (s.type === "num") {
      const max = Math.max(...Object.values(s.dist));
      return `<div class="post"><b>${esc(s.q)}</b><div class="small muted">응답 ${s.n} · 평균 <b>${s.avg.toFixed(2)}</b></div>
        ${Object.keys(s.dist).sort((a, b) => a - b).map((k) => `<div class="row small"><span style="width:28px">${esc(k)}</span><span class="bar" style="width:${Math.max(4, (s.dist[k] / max) * 70)}%"></span>${s.dist[k]}</div>`).join("")}</div>`;
    }
    if (s.type === "choice") {
      const max = s.counts[0][1];
      return `<div class="post"><b>${esc(s.q)}</b><div class="small muted">응답 ${s.n}</div>
        ${s.counts.slice(0, 8).map(([k, v]) => `<div class="row small"><span style="min-width:90px">${esc(k)}</span><span class="bar" style="width:${Math.max(4, (v / max) * 55)}%"></span>${v}</div>`).join("")}</div>`;
    }
    if (s.type === "text") return `<div class="post"><b>${esc(s.q)}</b><div class="small muted">서술형 응답 ${s.n}건</div>${showText ? s.samples.map((v) => `<div class="small">· ${esc(v)}</div>`).join("") : ""}</div>`;
    return "";
  }).join("");

  /* 수업시간표: 하루 6교시, 주차(월~금) */
  U.DEFAULT_PERIODS = [["09:10", "10:10"], ["10:20", "11:20"], ["13:10", "14:00"], ["14:10", "15:00"], ["15:10", "16:00"], ["16:10", "17:00"]];
  U.periods = (st) => {
    const p = st && Array.isArray(st.periods) && st.periods.length ? st.periods : U.DEFAULT_PERIODS;
    return p.map((x, i) => ({ no: i + 1, from: x[0], to: x[1] }));
  };
  U.KINDS = { 이론: "info", 실습: "ok", 활동: "warn", 기타: "mute" };
  U.KIND_LABEL = { 이론: "이론과목", 실습: "실습과목", 활동: "교육생 활동", 기타: "기타" };
  const mondayOf = (d) => { const [y, m, dd] = d.split("-").map(Number); const x = new Date(y, m - 1, dd); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return U.ymd(x); };
  U.weeks = (days) => {
    const map = {};
    days.forEach((d) => (map[mondayOf(d)] = map[mondayOf(d)] || []).push(d));
    return Object.keys(map).sort().map((k, i) => ({ no: i + 1, monday: k, days: map[k].sort() }));
  };
  U.weekOf = (days, d) => U.weeks(days).find((w) => w.days.includes(d) || w.monday === mondayOf(d)) || null;
  U.lessonsOn = (lessons, d) => lessons.filter((l) => l.date === d).sort((a, b) => a.period - b.period);
  U.lessonTime = (l, st) => { const p = U.periods(st); const a = p[l.period - 1], b = p[Math.min(p.length, l.period + (l.span || 1) - 1) - 1]; return a && b ? `${a.from}~${b.to}` : ""; };
  U.periodLabel = (l) => (l.span > 1 ? `${l.period}~${l.period + l.span - 1}교시` : `${l.period}교시`);
  /* 시간표 붙여넣기: 날짜 · 시작교시 · 교시수 · 과목 · 강사 · 강의장 · 구분 */
  U.parseLessons = (text) => String(text || "").split(/\r?\n/).map((l) => l.split("\t").map((x) => x.trim())).filter((p) => /^\d{4}[-.]\d{1,2}[-.]\d{1,2}/.test(p[0] || "")).map((p) => {
    const [y, m, d] = p[0].replace(/\.$/, "").split(/[-.]/).map(Number);
    const kind = Object.keys(U.KINDS).find((k) => (p[6] || "").includes(k)) || "이론";
    return { date: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, period: Math.max(1, parseInt(p[1], 10) || 1), span: Math.max(1, parseInt(p[2], 10) || 1), title: p[3] || "", instructor: p[4] || "", room: p[5] || "", kind };
  }).filter((l) => l.title);

  U.KIND_CLS = { 이론: "k-th", 실습: "k-pr", 활동: "k-ac", 기타: "k-etc" };
  U.ttLegend = () => `<div class="tt-legend small">${Object.keys(U.KIND_CLS).map((k) => `<span class="${U.KIND_CLS[k]}">${U.KIND_LABEL[k]}</span>`).join("")}</div>`;
  const toMin = (h) => { const [a, b] = String(h).split(":").map(Number); return a * 60 + b; };
  /* 주간 시간표 표: 교시가 이어지는 수업은 칸을 합쳐 그림 */
  U.ttTable = (lessons, week, st, opt = {}) => {
    const P = U.periods(st), rooms = (st && st.dayRooms) || {};
    const rows = [];
    P.forEach((p, i) => {
      rows.push({ p: p.no });
      if (P[i + 1] && toMin(P[i + 1].from) - toMin(p.to) >= 40) rows.push({ lunch: `${p.to}~${P[i + 1].from}` });
    });
    const rowOf = (no) => rows.findIndex((r) => r.p === no);
    const cols = week.days.map((d) => {
      const ls = U.lessonsOn(lessons, d), cover = {};
      ls.forEach((l) => { const a = rowOf(l.period), b = rowOf(Math.min(P.length, l.period + (l.span || 1) - 1)); if (a < 0) return; for (let r = a; r <= b; r++) cover[r] = r === a ? { l, n: b - a + 1 } : "skip"; });
      return { d, cover };
    });
    const ed = !!opt.edit;
    let h = `<div class="tbl-wrap"><table class="tt"><thead><tr><th class="tt-p">교시</th>${cols.map(({ d }) => `<th class="${d === opt.today ? "tt-today" : ""}${ed ? " click" : ""}" ${ed ? `data-ttroom="${d}"` : ""}>${U.fmtDay(d)}<div class="tt-room">${U.esc(rooms[d] || (ed ? "+ 강의장" : ""))}</div></th>`).join("")}</tr></thead><tbody>`;
    rows.forEach((r, ri) => {
      if (r.lunch) {
        h += `<tr class="tt-lunch"><td class="tt-p">점심<div class="small">${r.lunch}</div></td>${cols.map((c) => (c.cover[ri] === "skip" ? "" : c.cover[ri] ? cell(c, ri) : `<td></td>`)).join("")}</tr>`;
        return;
      }
      const p = P[r.p - 1];
      h += `<tr><td class="tt-p"><b>${r.p}</b><div class="small">${p.from}<br>${p.to}</div></td>${cols.map((c) => (c.cover[ri] === "skip" ? "" : c.cover[ri] ? cell(c, ri) : `<td class="tt-empty${ed ? " click" : ""}" ${ed ? `data-ttadd="${c.d}|${r.p}"` : ""}>${ed ? "+" : ""}</td>`)).join("")}</tr>`;
    });
    function cell(c, ri) {
      const { l, n } = c.cover[ri];
      return `<td rowspan="${n}" class="tt-l ${U.KIND_CLS[l.kind] || "k-th"}${ed ? " click" : ""}" ${ed ? `data-tt="${l.id}"` : ""}><b>${U.esc(l.title)}</b>${l.instructor ? `<div class="small">(${U.esc(l.instructor)})</div>` : ""}${l.room ? `<div class="small tt-r">${window.ICON ? window.ICON("map-pin") : ""} ${U.esc(l.room)}</div>` : ""}</td>`;
    }
    return h + `</tbody></table></div>`;
  };
  /* ---------- 시간표 PDF 읽기 (글자가 든 PDF) ----------
     날짜 머리(11.23.)로 열을, 교시 시각(09:10)으로 줄을 찾고, 글자 위치로 칸을 정한다.
     합친 칸은 글자가 칸 한가운데 놓이므로, 위아래 빈 교시와 묶어 가운데가 가장 잘 맞는 범위로 본다. */
  U.PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
  U.guessKind = (t) => /입소식|수료식|평가|시험|이동|오리엔테이션|안내|휴식/.test(t) ? "기타" : /모의심의|분임|토론|발표|과제|활동|팀/.test(t) ? "활동" : /실습|참관|작성|실무|연습|견학/.test(t) ? "실습" : "이론";
  const isRoom = (s) => /\d\s*동|\d{3}\s*호|심판정|연수원|강당|회의실|교육장/.test(s);
  U.splitLessonText = (text) => {
    let t = text.replace(/\s+/g, " ").trim(), instructor = "", room = "";
    const par = [];
    const person = /(사무관|서기관|주무관|조사관|과장|국장|교수|위원|자문관|변호사|팀장|연구관|연구사|강사|대표|원장|실장|부장|박사|회계사|노무사)(\s|,|$)/;
    const org = /^[^\s,]{2,12}(과|실|팀|관|국|처|청|센터|사무소|협회|공단|연수원)$/;
    const pars = [];
    t.replace(/[(（]([^()（）]*)[)）]/g, (all, x) => { pars.push({ all, x: x.trim() }); return all; });
    pars.forEach((p) => { p.type = isRoom(p.x) && !person.test(p.x) && p.x.length < 25 ? "room" : person.test(p.x) ? "person" : org.test(p.x) ? "org" : ""; });
    const hasPerson = pars.some((p) => p.type === "person");
    let extra = "";
    pars.forEach((p) => {
      if (p.type === "room") { room = room ? room + ", " + p.x : p.x; t = t.replace(p.all, " "); }
      else if (p.type === "person" || (p.type === "org" && !hasPerson)) {
        let who = p.x;
        /* "(일반불공정행위, 이동원 교수)" → 부제는 과목명에, 사람은 강사에 */
        const parts = who.split(/\s*,\s*/);
        if (parts.length > 1 && !person.test(parts[0] + " ") && !org.test(parts[0])) { extra += " (" + parts.slice(0, -1).join(", ") + ")"; who = parts[parts.length - 1]; }
        if (!instructor.split(", ").includes(who)) instructor = instructor ? instructor + ", " + who : who;
        t = t.replace(p.all, " ");
      }
    });
    t = (t + extra).replace(/\s+/g, " ").replace(/\s+,/g, ",").replace(/^[,\s]+|[,\s]+$/g, "").trim();
    return { title: t, instructor, room };
  };
  /* PDF 그림 정보에서 표의 가로줄(h)과 색칠된 칸(f)을 뽑음. 좌표는 위에서 아래로 */
  async function pdfGraphics(lib, page, vp) {
    const O = lib.OPS, out = { h: [], f: [], v: [] };
    let ops;
    try { ops = await page.getOperatorList(); } catch (e) { return out; }
    const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
    let ctm = [1, 0, 0, 1, 0, 0], fill = "#000000", strokeC = "#000000";
    const stack = [];
    let pend = { rects: [], segs: [] };
    const pt = (x, y) => { const X = ctm[0] * x + ctm[2] * y + ctm[4], Y = ctm[1] * x + ctm[3] * y + ctm[5]; const v = vp.convertToViewportPoint(X, Y); return [v[0], v[1]]; };
    const hex = (a) => (typeof a[0] === "string" ? a[0] : "#" + Array.from(a.slice(0, 3)).map((v) => Math.round((v > 1 ? v : v * 255)).toString(16).padStart(2, "0")).join("")).toLowerCase();
    const white = (c) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) & 255) > 245 && ((n >> 8) & 255) > 245 && (n & 255) > 245; };
    const colored = (c) => { const n = parseInt(c.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return Math.max(r, g, b) - Math.min(r, g, b) > 90; };
    let lineC = "#000000";
    const addH = (xa, xb, y) => colored(lineC) || out.h.push({ x1: Math.min(xa, xb), x2: Math.max(xa, xb), y });
    const addV = (ya, yb, x) => colored(lineC) || out.v.push({ y1: Math.min(ya, yb), y2: Math.max(ya, yb), x });
    const paint = (isFill, isStroke) => {
      pend.rects.forEach(([x1, y1, x2, y2]) => {
        const w = x2 - x1, h = y2 - y1;
        lineC = isFill && (h <= 3 || w <= 3) ? fill : strokeC;
        if (isFill && h <= 3 && w > 5) addH(x1, x2, (y1 + y2) / 2);
        else if (isFill && w <= 3 && h > 5) addV(y1, y2, (x1 + x2) / 2);
        else if (isFill && w > 8 && h > 8 && !white(fill)) out.f.push({ x1, y1, x2, y2, color: fill });
        if (isStroke && w > 5) { addH(x1, x2, y1); addH(x1, x2, y2); addV(y1, y2, x1); addV(y1, y2, x2); }
      });
      lineC = strokeC;
      if (isStroke) pend.segs.forEach(([a, b]) => { if (Math.abs(a[1] - b[1]) < 1.5 && Math.abs(a[0] - b[0]) > 5) addH(a[0], b[0], (a[1] + b[1]) / 2); else if (Math.abs(a[0] - b[0]) < 1.5 && Math.abs(a[1] - b[1]) > 5) addV(a[1], b[1], (a[0] + b[0]) / 2); });
      pend = { rects: [], segs: [] };
    };
    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i], a = ops.argsArray[i];
      if (fn === O.save) stack.push([ctm, fill, strokeC]);
      else if (fn === O.restore) { const s = stack.pop(); if (s) [ctm, fill, strokeC] = s; }
      else if (fn === O.setStrokeRGBColor || fn === O.setStrokeGray || fn === O.setStrokeColor) { try { strokeC = hex(a.length === 1 && typeof a[0] === "number" ? [a[0], a[0], a[0]] : a); } catch (e) {} }
      else if (fn === O.transform) ctm = mul(ctm, a);
      else if (fn === O.setFillRGBColor || fn === O.setFillGray || fn === O.setFillColor) { try { fill = hex(a.length === 1 && typeof a[0] === "number" ? [a[0], a[0], a[0]] : a); } catch (e) {} }
      else if (fn === O.constructPath) {
        const [sub, co] = a; let k = 0, cur = null;
        sub.forEach((op) => {
          if (op === O.rectangle) { const [x, y, w, h] = co.slice(k, k + 4); k += 4; const p1 = pt(x, y), p2 = pt(x + w, y + h); pend.rects.push([Math.min(p1[0], p2[0]), Math.min(p1[1], p2[1]), Math.max(p1[0], p2[0]), Math.max(p1[1], p2[1])]); }
          else if (op === O.moveTo) { cur = pt(co[k], co[k + 1]); k += 2; }
          else if (op === O.lineTo) { const p = pt(co[k], co[k + 1]); k += 2; if (cur) pend.segs.push([cur, p]); cur = p; }
          else if (op === O.curveTo) k += 6; else if (op === O.curveTo2 || op === O.curveTo3) k += 4;
        });
      }
      else if (fn === O.fill || fn === O.eoFill) paint(true, false);
      else if (fn === O.stroke || fn === O.closeStroke) paint(false, true);
      else if (fn === O.fillStroke || fn === O.eoFillStroke || fn === O.closeFillStroke || fn === O.closeEOFillStroke) paint(true, true);
      else if (fn === O.endPath) pend = { rects: [], segs: [] };
    }
    /* 겹치는 가로줄 합치기 */
    out.h.sort((p, q) => p.y - q.y || p.x1 - q.x1);
    const hs = [];
    out.h.forEach((l) => { const m = hs.find((o) => Math.abs(o.y - l.y) < 1.2 && l.x1 <= o.x2 + 2 && l.x2 >= o.x1 - 2); if (m) { m.x1 = Math.min(m.x1, l.x1); m.x2 = Math.max(m.x2, l.x2); } else hs.push({ ...l }); });
    out.h = hs;
    return out;
  }
  U.readTimetablePdf = async (file, opt = {}) => {
    const lib = await U.loadLib(U.PDFJS, "pdfjsLib");
    lib.GlobalWorkerOptions.workerSrc = U.PDFJS.replace("pdf.min.js", "pdf.worker.min.js");
    const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const P = opt.periods || U.periods(null);
    const year0 = opt.year || new Date().getFullYear();
    const lessons = [], dayRooms = {}, warn = [], legendItems = [];
    for (let pg = 1; pg <= pdf.numPages; pg++) {
      const page = await pdf.getPage(pg), vp = page.getViewport({ scale: 1 });
      const tc = await page.getTextContent();
      const G = await pdfGraphics(lib, page, vp);
      tc.items.forEach((it) => { if (/^\s*(이론\s*과목|실습\s*과목|교육생\s*활동(\s*과목)?)\s*$/.test(it.str)) legendItems.push({ it: { s: it.str, x: it.transform[4], y: vp.height - it.transform[5] - Math.abs(it.transform[3]) / 2 }, G }); });
      let items = tc.items.filter((it) => it.str && it.str.trim()).map((it) => {
        const h = Math.abs(it.transform[3]) || Math.abs(it.transform[0]) || 8;
        return { s: it.str, x: it.transform[4], w: it.width || it.str.length * h * 0.9, y: vp.height - it.transform[5] - h / 2, h };
      });
      /* 같은 줄에서 붙어 있는 조각 합치기 */
      items.sort((a, b) => a.y - b.y || a.x - b.x);
      const merged = [];
      items.forEach((it) => {
        const m = merged.find((o) => Math.abs(o.y - it.y) < Math.max(o.h, it.h) * 0.45 && it.x - (o.x + o.w) < Math.max(o.h, it.h) * 0.6 && it.x - (o.x + o.w) > -o.h);
        if (m) { const gap = it.x - (m.x + m.w); m.s += (gap > m.h * 0.25 ? " " : "") + it.s; m.w = it.x + it.w - m.x; }
        else merged.push({ ...it });
      });
      items = merged;
      /* 날짜 머리 */
      const dates = items.filter((it) => /^\s*\(?\s*(\d{1,2})\s*[.\/월]\s*(\d{1,2})\s*[.일]?\s*\.?\s*(\(?[월화수목금토일]\)?)?\s*$/.test(it.s) || /^\s*(\d{1,2})\s*\.\s*(\d{1,2})\s*\.\s*\(?[월화수목금]/.test(it.s))
        .map((it) => { const m = it.s.match(/(\d{1,2})\s*[.\/월]\s*(\d{1,2})/); return { ...it, mo: +m[1], da: +m[2], cx: it.x + it.w / 2 }; })
        .filter((d) => d.mo >= 1 && d.mo <= 12 && d.da >= 1 && d.da <= 31);
      if (!dates.length) continue;
      /* 날짜 머리 줄별로 표 하나씩 */
      const heads = [];
      dates.forEach((d) => { const g = heads.find((x) => Math.abs(x.y - d.y) < 12); if (g) g.cols.push(d); else heads.push({ y: d.y, cols: [d] }); });
      heads.sort((a, b) => a.y - b.y);
      heads.forEach((hd, hi) => {
        const yTop = hd.y, yBot = hi + 1 < heads.length ? heads[hi + 1].y - 5 : Infinity;
        const cols = hd.cols.sort((a, b) => a.cx - b.cx);
        const colW = cols.length > 1 ? (cols[cols.length - 1].cx - cols[0].cx) / (cols.length - 1) : 120;
        const leftEdge = cols[0].cx - colW / 2;
        const ymd = (c) => { let y = year0; if (opt.refMonth && c.mo < opt.refMonth - 6) y++; return `${y}-${String(c.mo).padStart(2, "0")}-${String(c.da).padStart(2, "0")}`; };
        /* 교시 줄 찾기: 왼쪽 칸의 시작 시각 */
        const inT = (it) => it.y > yTop + 3 && it.y < yBot;
        const left = items.filter((it) => inT(it) && it.x + it.w <= leftEdge + 8);
        const anchors = [];
        P.forEach((p) => {
          const hit = left.filter((it) => it.s.replace(/\s/g, "").includes(p.from.replace(/^0/, "")) && it.s.replace(/\s/g, "").indexOf(p.from.replace(/^0/, "")) <= 1).sort((a, b) => a.y - b.y)[0]
            || left.filter((it) => new RegExp(`^${p.no}\\s*교시`).test(it.s.trim())).sort((a, b) => a.y - b.y)[0];
          const lab = left.filter((it) => new RegExp(`^${p.no}\\s*교시`).test(it.s.trim())).sort((a, b) => a.y - b.y)[0];
          if (hit) anchors.push({ no: p.no, y: lab && lab !== hit && Math.abs(lab.y - hit.y) < hit.h * 2.5 ? (lab.y + hit.y) / 2 : hit.y });
        });
        if (anchors.length < 2) { warn.push(`${pg}쪽: 교시 시각(09:10 등)을 찾지 못해 이 표를 건너뜀`); return; }
        anchors.sort((a, b) => a.y - b.y);
        /* 교시 높이 맞추기: 시각 글자가 칸 가운데라고 보고, 칸 경계는 이웃 시각과의 중간 */
        const lunchIt = left.find((it) => /점심|중식|오찬/.test(it.s));
        const bands = anchors.map((a, i) => {
          const prev = anchors[i - 1], next = anchors[i + 1];
          let top = prev ? (prev.y + a.y) / 2 : a.y - ((next ? next.y - a.y : 30) / 2);
          let bot = next ? (a.y + next.y) / 2 : a.y + ((prev ? a.y - prev.y : 30) / 2);
          if (lunchIt && prev && lunchIt.y > prev.y && lunchIt.y < a.y) top = (lunchIt.y + a.y) / 2;
          if (lunchIt && next && lunchIt.y > a.y && lunchIt.y < next.y) bot = (a.y + lunchIt.y) / 2;
          return { no: a.no, top, bot, mid: a.y };
        });
        const tableBot = bands[bands.length - 1].bot;
        /* 강의장(날짜 머리 아래 줄) */
        const firstTop = bands[0].top;
        const colOf = (x) => { let best = -1, bd = Infinity; cols.forEach((c, i) => { const d = Math.abs(c.cx - x); if (d < bd) { bd = d; best = i; } }); return bd <= colW * 0.62 ? best : -1; };
        items.filter((it) => it.y > yTop + 3 && it.y < firstTop && it.x > leftEdge - 4 && !dates.includes(it)).forEach((it) => {
          const s = it.s.trim();
          if (!isRoom(s)) return;
          /* 여러 날에 걸친 강의장(합친 칸)은 덮는 날짜 모두에 */
          let cis = cols.map((c, i) => i).filter((i) => cols[i].cx >= it.x - 4 && cols[i].cx <= it.x + it.w + 4);
          if (!cis.length) { const ci = colOf(it.x + it.w / 2); if (ci < 0) return; cis = [ci]; }
          const vBetween = (xa, xb) => G.v.some((l) => l.x > Math.min(xa, xb) + 2 && l.x < Math.max(xa, xb) - 2 && l.y1 <= it.y + 1 && l.y2 >= it.y - 1);
          if (G.v.length) {
            while (cis[0] > 0 && !vBetween(cols[cis[0] - 1].cx, cols[cis[0]].cx)) cis.unshift(cis[0] - 1);
            while (cis[cis.length - 1] < cols.length - 1 && !vBetween(cols[cis[cis.length - 1]].cx, cols[cis[cis.length - 1] + 1].cx)) cis.push(cis[cis.length - 1] + 1);
          }
          cis.forEach((ci) => { const d = ymd(cols[ci]); dayRooms[d] = dayRooms[d] ? dayRooms[d] + " " + s : s; });
        });
        /* 본문 글자를 열별로 모아 덩어리(칸)로 묶기. 표의 가로줄이 있으면 그것으로 칸을 나눈다 */
        const bandOf = (y) => { const b = bands.find((bd) => y >= bd.top && y < bd.bot); return b ? bands.indexOf(b) : -1; };
        const nearBand = (y) => { const i = bandOf(y); return i >= 0 ? i : bands.reduce((a, bd, k) => (Math.abs(bd.mid - y) < Math.abs(bands[a].mid - y) ? k : a), 0); };
        cols.forEach((c, ci) => {
          const x1 = c.cx - colW * 0.3, x2 = c.cx + colW * 0.3;
          const lineBetween = (ya, yb) => G.h.some((l) => l.y > ya + 1 && l.y < yb - 1 && l.x1 <= x1 && l.x2 >= x2);
          const its = items.filter((it) => it.y >= firstTop && it.y <= tableBot && it.x + it.w > leftEdge && colOf(it.x + it.w / 2) === ci && !/^(점심|중식)/.test(it.s.trim())).sort((a, b) => a.y - b.y || a.x - b.x);
          const blocks = [];
          its.forEach((it) => {
            const b = blocks[blocks.length - 1];
            let join = false;
            if (b) {
              const gap = it.y - b.y2, last = b.lines[b.lines.length - 1].s.trim();
              if (G.h.length) join = !lineBetween(b.y2, it.y);
              else join = gap < it.h * 1.5 && (bandOf(it.y) === bandOf(b.y2) || /^[(（]/.test(it.s.trim()) || !/[)）]$/.test(last));
            }
            if (join) { b.lines.push(it); b.y2 = it.y; } else blocks.push({ lines: [it], y1: it.y, y2: it.y });
          });
          const used = new Set();
          blocks.forEach((b) => {
            const yc = (b.y1 + b.y2) / 2;
            const occ = (k) => blocks.some((o) => o !== b && bandOf((o.y1 + o.y2) / 2) === k) || used.has(k);
            let a0 = Math.min(nearBand(b.y1), nearBand(yc)), z0 = Math.max(nearBand(b.y2), nearBand(yc));
            if (G.h.length) {
              /* 가로줄이 없는 동안 위아래로 넓힘 */
              while (a0 > 0 && !occ(a0 - 1) && !lineBetween(bands[a0 - 1].mid, Math.min(bands[a0].mid, b.y1))) a0--;
              while (z0 < bands.length - 1 && !occ(z0 + 1) && !lineBetween(Math.max(bands[z0].mid, b.y2), bands[z0 + 1].mid)) z0++;
            } else {
              /* 줄 정보가 없으면: 글자 덩어리 가운데가 가장 잘 맞는 빈 교시 범위 */
              let best = [a0, z0], bestD = Math.abs((bands[a0].top + bands[z0].bot) / 2 - yc);
              for (let a = a0; a >= 0; a--) {
                if (a < a0 && occ(a)) break;
                for (let z = z0; z < bands.length; z++) {
                  if (z > z0 && occ(z)) break;
                  const dd = Math.abs((bands[a].top + bands[z].bot) / 2 - yc);
                  if (dd < bestD - 2) { bestD = dd; best = [a, z]; }
                }
              }
              [a0, z0] = best;
            }
            for (let k = a0; k <= z0; k++) used.add(k);
            const sp = U.splitLessonText(b.lines.map((l) => l.s.trim()).join(" "));
            if (!sp.title) return;
            const fill = G.f.find((r) => r.x1 <= c.cx && r.x2 >= c.cx && r.y1 <= yc && r.y2 >= yc);
            lessons.push({ date: ymd(c), period: bands[a0].no, span: bands[z0].no - bands[a0].no + 1, ...sp, kind: U.guessKind(sp.title), color: fill ? fill.color : "" });
          });
        });
      });
    }
    /* 시간표의 색 범례(이론과목·실습과목·교육생 활동 과목)가 있으면 그 색으로 구분 */
    const legend = {};
    legendItems.forEach(({ it, G }) => {
      const k = /실습/.test(it.s) ? "실습" : /활동/.test(it.s) ? "활동" : /이론/.test(it.s) ? "이론" : "";
      const r = G.f.filter((r) => r.y1 <= it.y + 2 && r.y2 >= it.y - 2 && r.x2 <= it.x + 6).sort((a, b) => b.x2 - a.x2)[0];
      if (k && r) legend[r.color] = k;
    });
    const hasLegend = legendItems.length >= 2;
    lessons.forEach((l) => {
      if (!hasLegend) return;
      const k = l.color && legend[l.color];
      if (U.guessKind(l.title) === "기타" && (!k || k === "이론")) l.kind = "기타";
      else if (k) l.kind = k;
      else if (!l.color) l.kind = U.guessKind(l.title) === "기타" ? "기타" : "이론";
    });
    /* 같은 바탕색끼리 구분을 맞춤 (범례가 없을 때) */
    const byColor = {};
    lessons.filter((l) => l.color).forEach((l) => (byColor[l.color] = byColor[l.color] || []).push(l));
    Object.values(byColor).forEach((g) => {
      const cnt = {}; g.forEach((l) => { if (l.kind !== "기타") cnt[l.kind] = (cnt[l.kind] || 0) + 1; });
      const k = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
      if (!hasLegend && k && g.length > 1) g.forEach((l) => { if (l.kind !== "기타") l.kind = k; });
    });
    lessons.forEach((l) => delete l.color);
    lessons.sort((a, b) => a.date.localeCompare(b.date) || a.period - b.period);
    if (!lessons.length) warn.push("수업을 하나도 찾지 못했습니다. 글자가 든 PDF인지(스캔 이미지가 아닌지) 확인하세요.");
    return { lessons, dayRooms, warn };
  };

  /* 4주 교육일 만들기: 시작 월요일부터 4주, 주말 빼고 (마지막 주 요일 수 지정 가능) */
  U.fourWeeks = (start, lastWeekDays = 5) => {
    if (!start) return [];
    const [y, m, d] = start.split("-").map(Number); const s = new Date(y, m - 1, d);
    s.setDate(s.getDate() - ((s.getDay() + 6) % 7));
    const out = [];
    for (let w = 0; w < 4; w++) for (let k = 0; k < (w === 3 ? lastWeekDays : 5); k++) { const x = new Date(s); x.setDate(s.getDate() + w * 7 + k); out.push(U.ymd(x)); }
    return out;
  };

  /* 직급 */
  U.GRADES = ["5급", "6급", "7급", "8급", "9급", "전문임기제 다급", "전문임기제 나급", "전문임기제 가급", "연구관·연구사", "기타"];
  /* 호칭: 5급은 사무관, 6~9급은 조사관(공정위). 그 밖의 직급은 호칭 없이 "OOO님" */
  U.TITLES = { "5급": "사무관", "6급": "조사관", "7급": "조사관", "8급": "조사관", "9급": "조사관", "전문임기제 나급": "사무관", "전문임기제 다급": "조사관", "전문임기제 라급": "조사관", "전문임기제 마급": "조사관" };
  U.title = (grade) => U.TITLES[String(grade || "").trim()] || "";
  U.honor = (name, grade) => `${name} ${U.title(grade)}님`.replace(" 님", "님");

  /* 출석 상태 */
  U.STATUS = ["출석", "지각", "조퇴", "결석", "공결"];
  U.PRESENT = ["출석", "지각", "조퇴"];
  /* 상태 배지: 색만으로 구분하지 않도록 아이콘 + 글자. 용어 통일(완료·승인 대기·미응답·반려·예정·마감) */
  U.ST_CLS = { 이석: "excuse", 공결: "excuse", 지금: "info", "진행 중": "info", 예정: "mute", 마감: "mute", 출석: "ok", 지각: "warn", 조퇴: "warn", 결석: "bad", 대기: "wait", "승인 대기": "wait", 승인: "ok", 완료: "ok", 반려: "bad", 취소: "mute", 미체크: "mute", 제출: "ok", 미제출: "warn", 미응답: "warn", 지각제출: "warn", 오류: "bad" };
  U.ST_LABEL = { 대기: "승인 대기", 지금: "진행 중", 제출: "완료", 미체크: "예정" };
  U.ST_IC = { ok: "check", warn: "clock", wait: "clock", bad: "circle-x", info: "info" };
  U.badge = (st, label) => {
    const cls = U.ST_CLS[st] || "mute", ic = U.ST_IC[cls];
    return `<span class="badge ${cls}">${ic && window.ICON ? window.ICON(ic) : ""}${U.esc(label || U.ST_LABEL[st] || st)}</span>`;
  };
  /* 확인 창: 버튼 두 개(+선택 입력). 결과는 Promise로 {value} 또는 null(취소) */
  U.ask = (opt) => new Promise((resolve) => {
    const inp = opt.input;
    const m = U.modal(opt.title, `${opt.html || ""}
      ${inp ? `<label for="askIn">${U.esc(inp.label)}${inp.required ? ' <span class="req">*</span>' : ""}</label><textarea id="askIn" placeholder="${U.esc(inp.placeholder || "")}" style="min-height:80px">${U.esc(inp.value || "")}</textarea><p class="err-msg" id="askErr"></p>` : ""}
      <div class="row mt" style="justify-content:flex-end"><button type="button" class="btn line" id="askNo">${U.esc(opt.cancel || "취소")}</button><button type="button" class="btn ${opt.okCls || ""}" id="askOk">${U.esc(opt.ok || "확인")}</button></div>`);
    let done = false;
    const fin = (v) => { if (done) return; done = true; m.close(); resolve(v); };
    const obs = new MutationObserver(() => { if (!document.body.contains(m.el)) { obs.disconnect(); fin(null); } });
    obs.observe(document.body, { childList: true });
    m.el.querySelector("#askNo").onclick = () => fin(null);
    m.el.querySelector("#askOk").onclick = () => {
      const v = inp ? m.el.querySelector("#askIn").value.trim() : "";
      if (inp && inp.required && !v) { m.el.querySelector("#askErr").textContent = inp.requiredMsg || "내용을 입력해 주세요."; m.el.querySelector("#askIn").focus(); return; }
      fin({ value: v });
    };
    setTimeout(() => (m.el.querySelector(inp ? "#askIn" : "#askOk") || {}).focus && m.el.querySelector(inp ? "#askIn" : "#askOk").focus(), 30);
  });

  /* 알림 메시지 */
  U.toast = (msg, type) => {
    let box = document.getElementById("toasts");
    if (!box) { box = document.createElement("div"); box.id = "toasts"; document.body.appendChild(box); }
    const t = document.createElement("div");
    t.className = "toast " + (type || "");
    t.textContent = msg;
    box.appendChild(t);
    const ms = Math.min(9000, 2600 + String(msg).length * 45);
    setTimeout(() => t.classList.add("hide"), ms);
    setTimeout(() => t.remove(), ms + 500);
  };

  /* 팝업 창 */
  U.modal = (title, html, opt = {}) => {
    const wrap = document.createElement("div");
    wrap.className = "modal-wrap";
    wrap.innerHTML = `<div class="modal ${opt.wide ? "wide" : ""}" role="dialog" aria-label="${U.esc(title)}">
      <div class="modal-head"><h3>${U.esc(title)}</h3><button class="btn ghost sm" data-close aria-label="닫기">${window.ICON ? window.ICON("x") : "닫기"}</button></div>
      <div class="modal-body">${html}</div></div>`;
    const close = () => { wrap.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    wrap.addEventListener("click", (e) => { if (e.target === wrap || e.target.closest("[data-close]")) close(); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(wrap);
    return { el: wrap, close };
  };

  /* 내려받기 */
  U.download = (name, data, type) => {
    const blob = data instanceof Blob ? data : new Blob([data], { type: type || "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  };
  U.csv = (rows) => {
    const cell = (v) => {
      const s = v == null ? "" : String(v);
      return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return "\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  };
  U.downloadCSV = (name, rows) => U.download(name, U.csv(rows), "text/csv;charset=utf-8");

  /* 엑셀(.xlsx) 저장: sheets = [{ name, rows: [[머리글...], [값...]...] }] — 여러 시트 한 파일 */
  U.XLSX = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
  U.downloadXLSX = async (name, sheets) => {
    const X = await U.loadLib(U.XLSX, "XLSX");
    const wb = X.utils.book_new();
    const used = new Set();
    sheets.forEach((sh) => {
      let nm = String(sh.name || "Sheet").replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Sheet";
      while (used.has(nm)) nm = nm.slice(0, 28) + "_" + used.size;
      used.add(nm);
      const rows = sh.rows && sh.rows.length ? sh.rows : [["자료 없음"]];
      const ws = X.utils.aoa_to_sheet(rows);
      const n = Math.max(...rows.map((r) => r.length));
      ws["!cols"] = Array.from({ length: n }, (_, c) => ({ wch: Math.min(40, Math.max(6, ...rows.slice(0, 200).map((r) => String(r[c] == null ? "" : r[c]).replace(/[^\x00-\xff]/g, "aa").length + 1))) }));
      if (rows.length > 1) ws["!autofilter"] = { ref: X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length - 1, c: n - 1 } }) };
      ws["!freeze"] = { xSplit: 0, ySplit: 1 };
      X.utils.book_append_sheet(wb, ws, nm);
    });
    X.writeFile(wb, name, { compression: true });
  };

  /* 간단 그래프(외부 도구 없이 HTML로) */
  const pctTxt = (v) => (v == null || isNaN(v) ? "-" : Math.round(v * 10) / 10 + "%");
  U.pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);
  U.pctTxt = pctTxt;
  /* 가로 막대: items [{ label, value, max, text, color, sub }] */
  U.hbars = (items, opt = {}) => {
    if (!items.length) return `<p class="small muted">자료가 없습니다.</p>`;
    const mx = opt.max || Math.max(1, ...items.map((i) => i.max || i.value || 0));
    return `<div class="hbars">${items.map((i) => {
      const w = Math.max(0, Math.min(100, ((i.value || 0) / (i.max || mx)) * 100));
      return `<div class="hb"${i.title ? ` title="${U.esc(i.title)}"` : ""}><span class="hb-l">${i.html || U.esc(i.label)}</span><span class="hb-t"><i style="width:${w}%;background:${i.color || "var(--info)"}"></i></span><span class="hb-v">${U.esc(i.text != null ? i.text : i.value)}</span></div>`;
    }).join("")}</div>`;
  };
  /* 세로 누적 막대: cols [{ label, parts: {키: 값}, title }], keys [[키, 색]] */
  U.stackBars = (cols, keys, opt = {}) => {
    if (!cols.length) return `<p class="small muted">자료가 없습니다.</p>`;
    const mx = opt.max || Math.max(1, ...cols.map((c) => keys.reduce((s, [k]) => s + (c.parts[k] || 0), 0)));
    return `<div class="sbars-wrap"><div class="sbars" style="--n:${cols.length}">${cols.map((c) => {
      const tot = keys.reduce((s, [k]) => s + (c.parts[k] || 0), 0);
      const tip = c.title || `${c.label}\n` + keys.filter(([k]) => c.parts[k]).map(([k]) => `${k} ${c.parts[k]}`).join("\n");
      return `<div class="sb" title="${U.esc(tip)}"><div class="sb-col">${keys.map(([k, col]) => c.parts[k] ? `<i style="height:${(c.parts[k] / mx) * 100}%;background:${col}"></i>` : "").join("")}</div><div class="sb-n">${opt.showTotal === false ? "" : tot || ""}</div><div class="sb-l">${U.esc(c.label)}</div></div>`;
    }).join("")}</div></div>${U.legend(keys)}`;
  };
  U.legend = (keys) => `<div class="lg">${keys.map(([k, col]) => `<span><i style="background:${col}"></i>${U.esc(k)}</span>`).join("")}</div>`;
  /* 도넛: parts [[이름, 값, 색]] */
  U.donut = (parts, center) => {
    const tot = parts.reduce((s, p) => s + (p[1] || 0), 0);
    let acc = 0;
    const grad = tot ? parts.filter((p) => p[1]).map(([, v, col]) => { const a = acc; acc += (v / tot) * 360; return `${col} ${a}deg ${acc}deg`; }).join(",") : "#e5e9f0 0deg 360deg";
    return `<div class="donut-wrap"><div class="donut" style="background:conic-gradient(${grad})"><div>${center != null ? center : tot}</div></div>
      <div class="lg col">${parts.map(([k, v, col]) => `<span><i style="background:${col}"></i>${U.esc(k)} <b>${v}</b>${tot ? ` <small class="muted">${pctTxt((v / tot) * 100)}</small>` : ""}</span>`).join("")}</div></div>`;
  };

  /* ZIP 만들기 (압축 없이 묶기, 한글 파일명 UTF-8) */
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  U.crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  U.zip = (files) => {
    const enc = new TextEncoder();
    const now = new Date();
    const dtime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const ddate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const parts = [], central = [];
    let offset = 0;
    const used = new Set();
    files.forEach((f) => {
      let name = f.name, i = 2;
      while (used.has(name)) { name = f.name.replace(/(\.[^./]*)?$/, (m) => ` (${i})${m || ""}`); i++; }
      used.add(name);
      const nb = enc.encode(name);
      const data = typeof f.data === "string" ? enc.encode(f.data) : f.data;
      const crc = U.crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, dtime, true); h.setUint16(12, ddate, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true); h.setUint16(28, 0, true);
      parts.push(h.buffer, nb, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, dtime, true); c.setUint16(14, ddate, true); c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nb.length, true);
      c.setUint32(42, offset, true);
      central.push(c.buffer, nb);
      offset += 30 + nb.length + data.length;
    });
    const cdSize = central.reduce((s, b) => s + b.byteLength, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, cdSize, true); e.setUint32(16, offset, true);
    return new Blob([...parts, ...central, e.buffer], { type: "application/zip" });
  };

  /* 명단 붙여넣기: "이름<TAB>소속과[<TAB>분임]" 또는 쉼표 구분 */
  U.parseRoster = (text) =>
    String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
      let p;
      if (l.includes("\t")) p = l.split("\t");
      else if (l.includes(",")) p = l.split(",");
      else p = [l.split(/\s+/)[0], l.split(/\s+/).slice(1).join(" ")];
      return p.map((x) => x.trim());
    }).filter((p) => p[0] && !/^(번호|연번|no\.?)$/i.test(p[0]) && !/^(이름|성명)$/.test(p[0]))
      .map((p) => {
        // 첫 칸이 번호면 건너뜀
        if (/^\d+$/.test(p[0]) && p.length >= 3) p = p.slice(1);
        // 셋째 칸: 숫자면 분임, 글자면 직급 / 넷째 칸: 분임
        const third = (p[2] || "").trim();
        const isNum = /^\d+$/.test(third);
        return { name: p[0], dept: p[1] || "", grade: isNum ? "" : third, group: isNum ? parseInt(third, 10) : parseInt(p[3], 10) || 0 };
      }).filter((r) => r.name && !/^(이름|성명)$/.test(r.name));

  /* 분임 자동 배정: 5~6명, 과가 섞이도록 */
  U.groupCount = (n) => {
    if (n <= 0) return 0;
    let g = Math.ceil(n / 6);
    if (n / g < 5) g = Math.max(1, Math.floor(n / 5));
    return g;
  };
  U.autoGroup = (students, g) => {
    g = Math.max(1, g || U.groupCount(students.length));
    const cap = Math.ceil(students.length / g);
    const byDept = {};
    students.slice().sort(() => Math.random() - 0.5).forEach((s) => (byDept[s.dept || "-"] = byDept[s.dept || "-"] || []).push(s));
    const order = [];
    Object.keys(byDept).sort((a, b) => byDept[b].length - byDept[a].length).forEach((d) => order.push(...byDept[d]));
    const groups = Array.from({ length: g }, () => ({ size: 0, dept: {} }));
    const res = {};
    order.forEach((s) => {
      const d = s.dept || "-";
      let best = 0, bestKey = null;
      groups.forEach((gr, i) => {
        const k = [gr.size >= cap ? 1 : 0, gr.dept[d] || 0, gr.size, Math.random()];
        if (!bestKey || k[0] < bestKey[0] || (k[0] === bestKey[0] && (k[1] < bestKey[1] || (k[1] === bestKey[1] && (k[2] < bestKey[2] || (k[2] === bestKey[2] && k[3] < bestKey[3])))))) { best = i; bestKey = k; }
      });
      groups[best].size++; groups[best].dept[d] = (groups[best].dept[d] || 0) + 1;
      res[s.id] = best + 1;
    });
    return res;
  };

  U.byName = (a, b) => (a.name || "").localeCompare(b.name || "", "ko");
  U.byGroupName = (a, b) => (a.group || 999) - (b.group || 999) || U.byName(a, b);

  /* 다시 그릴 때 입력 중인 값 보존 */
  U.keepInputs = (root, renderFn) => {
    const vals = {};
    root.querySelectorAll("input[id],textarea[id],select[id]").forEach((el) => {
      if (el.type === "file") return;
      vals[el.id] = el.type === "checkbox" ? el.checked : el.value;
    });
    const act = document.activeElement && root.contains(document.activeElement) ? document.activeElement.id : null;
    const sel = act && document.activeElement.selectionStart != null ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
    renderFn();
    Object.keys(vals).forEach((id) => {
      const el = document.getElementById(id);
      if (!el || el.dataset.fresh) return;
      if (el.tagName === "SELECT" && ![...el.options].some((o) => o.value === vals[id])) return; // 없는 값(자료 오기 전 빈 값 등)은 되살리지 않음
      if (el.type === "checkbox") el.checked = vals[id]; else el.value = vals[id];
    });
    if (act) {
      const el = document.getElementById(act);
      if (el) { el.focus(); if (sel && el.setSelectionRange) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) {} }
    }
  };
  U.hasPendingFile = (root) => [...root.querySelectorAll("input[type=file]")].some((f) => f.files && f.files.length);

  window.U = U;
})();
