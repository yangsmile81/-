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
