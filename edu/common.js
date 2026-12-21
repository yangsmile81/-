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
    const last = slots[slots.length - 1];
    if (passed.includes(last) && !done(last)) return "조퇴";
    return "출석";
  };

  /* QR 내용: 앱 주소 ?c=기수&qr=ATT.토큰 / SVY.today / SVY.설문id */
  U.appBase = () => location.href.replace(/[^/]*([?#].*)?$/, "");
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
      s.src = src; s.onload = () => res(window[globalName]); s.onerror = () => { delete libs[src]; rej(new Error("QR 기능을 불러오지 못했습니다. 인터넷 연결을 확인하세요.")); };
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
      <div style="text-align:center"><label class="btn line sm" style="display:inline-block">📷 사진 찍어서 인식<input type="file" accept="image/*" capture="environment" id="qrFile" class="hidden"></label></div>`);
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
      return `<td rowspan="${n}" class="tt-l ${U.KIND_CLS[l.kind] || "k-th"}${ed ? " click" : ""}" ${ed ? `data-tt="${l.id}"` : ""}><b>${U.esc(l.title)}</b>${l.instructor ? `<div class="small">(${U.esc(l.instructor)})</div>` : ""}${l.room ? `<div class="small tt-r">📍 ${U.esc(l.room)}</div>` : ""}</td>`;
    }
    return h + `</tbody></table></div>`;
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

  /* 급수 */
  U.GRADES = ["5급", "6급", "7급", "8급", "9급", "연구관·연구사", "기타"];

  /* 출석 상태 */
  U.STATUS = ["출석", "지각", "조퇴", "결석", "공결"];
  U.PRESENT = ["출석", "지각", "조퇴"];
  U.badge = (st) => {
    const cls = { 출석: "ok", 지각: "warn", 조퇴: "warn", 결석: "bad", 공결: "info", 대기: "wait", 승인: "ok", 반려: "bad", 취소: "mute", 미체크: "mute", 제출: "ok", 미제출: "mute", 지각제출: "warn" }[st] || "mute";
    return `<span class="badge ${cls}">${U.esc(st)}</span>`;
  };

  /* 알림 메시지 */
  U.toast = (msg, type) => {
    let box = document.getElementById("toasts");
    if (!box) { box = document.createElement("div"); box.id = "toasts"; document.body.appendChild(box); }
    const t = document.createElement("div");
    t.className = "toast " + (type || "");
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.classList.add("hide"), 3200);
    setTimeout(() => t.remove(), 3700);
  };

  /* 팝업 창 */
  U.modal = (title, html, opt = {}) => {
    const wrap = document.createElement("div");
    wrap.className = "modal-wrap";
    wrap.innerHTML = `<div class="modal ${opt.wide ? "wide" : ""}" role="dialog" aria-label="${U.esc(title)}">
      <div class="modal-head"><h3>${U.esc(title)}</h3><button class="btn ghost sm" data-close aria-label="닫기">✕</button></div>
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
        // 셋째 칸: 숫자면 분임, 글자면 급수 / 넷째 칸: 분임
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
