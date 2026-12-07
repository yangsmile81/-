/* 공듀 공통 효과음·폰트 (전자상거래 게임과 같은 폰트·효과음)
   사용: <script src="../../common/fx/gongdu-fx.js" data-hooks="startGame:start,serve:found"></script>  (</body> 바로 앞)
   - 버튼·링크를 누르면 클릭음
   - data-hooks: 전역 함수 이름:효과음 → 그 함수가 실행될 때 효과음
   - 오른쪽 아래 🔊 버튼으로 소리 끄기/켜기 (기기에 저장) */
(function () {
  var me = document.currentScript;
  var base = me.src.replace(/[^/]*$/, '');            // .../common/fx/
  var root = base.replace(/common\/fx\/$/, '');        // 사이트 루트
  var F = root + 'real-or-fake/fonts/';

  // ---------- 폰트 ----------
  var css = ''
    + "@font-face{font-family:'Yangjin';src:url('" + F + "Yangjin.ttf') format('truetype');font-display:swap}"
    + "@font-face{font-family:'GmarketSans';src:url('" + F + "GmarketSans-Medium.ttf') format('truetype');font-weight:500;font-display:swap}"
    + "@font-face{font-family:'GmarketSans';src:url('" + F + "GmarketSans-Bold.ttf') format('truetype');font-weight:700 900;font-display:swap}"
    + "@font-face{font-family:'NanumSquareNeo';src:url('" + F + "NanumSquareNeo-Rg.ttf') format('truetype');font-weight:400;font-display:swap}"
    + "@font-face{font-family:'NanumSquareNeo';src:url('" + F + "NanumSquareNeo-Bd.ttf') format('truetype');font-weight:500 700;font-display:swap}"
    + "@font-face{font-family:'NanumSquareNeo';src:url('" + F + "NanumSquareNeo-Eb.ttf') format('truetype');font-weight:800 900;font-display:swap}"
    + "html:root{--hd:'GmarketSans','Malgun Gothic',sans-serif}"
    + "html body,html body button,html body input,html body select,html body textarea{font-family:'NanumSquareNeo','Malgun Gothic','Apple SD Gothic Neo',sans-serif}"
    + "html body h1,html body h2,html body h3,html body .logo,html body .btn,html body button{font-family:'GmarketSans','NanumSquareNeo','Malgun Gothic',sans-serif}"
    + "html body .logo{white-space:nowrap}"
    + "html body h1,html body h2,html body h3,html body p{word-break:keep-all;overflow-wrap:break-word}"
    + "#gdfx-box{position:fixed;right:0;top:50%;transform:translateY(-50%);z-index:2147483000;display:flex;flex-direction:column;gap:4px;"
    + "padding:5px 0 5px 5px;border-radius:14px 0 0 14px;background:rgba(20,28,60,.72);box-shadow:-2px 3px 12px rgba(0,0,0,.3);opacity:.82;transition:opacity .2s}"
    + "#gdfx-box:hover{opacity:1}"
    + "#gdfx-mute,#gdfx-back{display:flex;flex-direction:column;align-items:center;justify-content:center;width:40px;min-height:0!important;padding:0;margin:0;"
    + "border:0;border-radius:10px 0 0 10px;background:rgba(255,255,255,.14);color:#fff!important;text-decoration:none;cursor:pointer;line-height:1}"
    + "#gdfx-mute{height:40px;font-size:18px}"
    + "#gdfx-back{height:50px;font:700 12px 'GmarketSans','Malgun Gothic',sans-serif!important}"
    + "#gdfx-back span{font-size:22px;margin-bottom:1px}"
    + "#gdfx-tab{display:none}"
    // 좁은 화면: 평소엔 얇은 손잡이만 보이고, 누르면 펼쳐짐 (게임 화면을 가리지 않도록)
    + "@media (max-width:820px){#gdfx-box{padding:0;background:rgba(20,28,60,.55);opacity:.9}"
    + "#gdfx-box:not(.open)>#gdfx-back,#gdfx-box:not(.open)>#gdfx-mute{display:none}"
    + "#gdfx-tab{display:flex;align-items:center;justify-content:center;width:16px;height:54px;padding:0;margin:0;border:0;background:none;color:#fff;font-size:15px;line-height:1;cursor:pointer;min-height:0!important}"
    + "#gdfx-box.open{padding:5px 0 5px 5px;background:rgba(20,28,60,.8)}#gdfx-box.open>#gdfx-tab{display:none}}"
    + "@media print{#gdfx-box{display:none}}";
  // data-font="off": 폰트는 그대로 (자체 폰트가 있는 게임) / data-sfx="off": 효과음 없이 목록 버튼만
  var useFont = me.getAttribute('data-font') !== 'off', useSfx = me.getAttribute('data-sfx') !== 'off';
  if (!useFont) css = css.replace(/@font-face\{[^}]*\}|html:root\{[^}]*\}|html body,html body button[^}]*\}|html body h1,html body h2,html body h3,html body \.logo[^}]*\}/g, '');
  var st = document.createElement('style'); st.id = 'gdfx-style'; st.textContent = css;
  document.head.appendChild(st);

  // ---------- 효과음 ----------
  var FILES = { click: 'click.wav', correct: 'correct.mp3', wrong: 'wrong.wav', next: 'next.mp3', start: 'start.mp3',
    tada: 'result_tada.wav', cheer: 'result_cheer.mp3', found: 'found.wav', miss: 'miss.mp3', hint: 'hint.mp3', clear: 'clear.wav' };
  var VOL = { click: .35, next: .5, found: .55, hint: .5 };
  var bank = {}, KEY = 'gdfx-muted';
  var muted = false; try { muted = localStorage.getItem(KEY) === '1'; } catch (e) {}
  function load(k) { if (!bank[k]) { var a = new Audio(base + 'sfx/' + FILES[k]); a.preload = 'auto'; bank[k] = a; } return bank[k]; }
  var last = {};
  function play(k) {
    if (!useSfx || muted || !FILES[k]) return;
    var now = Date.now(); if (last[k] && now - last[k] < 70) return; last[k] = now;
    try { var a = load(k).cloneNode(); a.volume = VOL[k] || .7; var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  window.GDFX = { play: play };

  // 클릭음: 버튼·링크·클릭 가능한 요소
  var hooked = false;   // 같은 클릭에서 후크 효과음이 나면 클릭음은 생략
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('button,a,[role=button],[onclick],label,summary,.btn,input[type=checkbox],input[type=radio],select');
    if (!t || t.id === 'gdfx-mute') return;
    setTimeout(function () { if (!hooked) play('click'); hooked = false; }, 0);
  }, true);

  // 함수 후크
  function wrap(name, k) {
    var f = window[name]; if (typeof f !== 'function' || f.__gdfx) return false;
    var w = function () { hooked = true; play(k); setTimeout(function () { hooked = false; }, 30); return f.apply(this, arguments); };
    w.__gdfx = true; window[name] = w; return true;
  }
  var hooks = (me.getAttribute('data-hooks') || '').split(',').map(function (s) { return s.trim().split(':'); }).filter(function (p) { return p[0] && p[1]; });
  function applyHooks() { hooks.forEach(function (p) { wrap(p[0], p[1]); }); }
  applyHooks(); window.addEventListener('load', applyHooks);

  // ---------- 가독성: 13px보다 작은 글자는 13px로 (화면에 새로 그려지는 부분도) ----------
  var MIN = parseFloat(me.getAttribute('data-minfont') || '13');
  // 요소 바로 아래 글자들이 차지하는 줄 수
  var rg = document.createRange();
  function lines(e) {
    var tops = {}, n = 0;
    for (var c = e.firstChild; c; c = c.nextSibling) {
      if (c.nodeType !== 3 || !c.nodeValue.trim()) continue;
      rg.selectNodeContents(c); var rs = rg.getClientRects();
      for (var i = 0; i < rs.length; i++) { var k = Math.round(rs[i].top / 4); if (rs[i].width > 0 && !tops[k]) { tops[k] = 1; n++; } }
    }
    return n;
  }
  function fixFont(root) {
    if (!root || root.nodeType !== 1) return;
    var els = [root].concat([].slice.call(root.querySelectorAll('*')));
    for (var i = 0; i < els.length; i++) {
      var e = els[i]; if (e.closest && e.closest('svg')) continue;
      var hasText = false; for (var c = e.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.nodeValue.trim()) { hasText = true; break; }
      if (!hasText) continue;
      var fs = parseFloat(getComputedStyle(e).fontSize);
      if (!fs || fs >= MIN) continue;
      // 키웠을 때 좁은 칸에서 줄이 바뀌면, 줄바꿈이 생기지 않는 가장 큰 크기까지만 키움
      var n0 = lines(e), s = MIN;
      while (s > fs) {
        e.style.fontSize = s + 'px';
        if (!n0 || lines(e) <= n0) break;
        s -= .5;
      }
      if (s <= fs) { e.style.fontSize = ''; continue; }
      // 줄 간격이 고정(px)이라 글자가 겹쳐 보이면 넉넉하게
      var lh = parseFloat(getComputedStyle(e).lineHeight);
      if (!lh || lh < s * 1.3) e.style.lineHeight = '1.35';
    }
  }
  var pend = [], tm = 0;
  function flush() { tm = 0; var l = pend; pend = []; l.forEach(fixFont); }
  function startFont() {
    fixFont(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { for (var i = 0; i < m.addedNodes.length; i++) if (m.addedNodes[i].nodeType === 1) pend.push(m.addedNodes[i]); else if (m.addedNodes[i].nodeType === 3 && m.target.nodeType === 1) pend.push(m.target); });
      if (pend.length && !tm) tm = setTimeout(flush, 30);
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (MIN > 0) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startFont); else startFont(); }

  // 작은 버튼·입력칸은 손가락으로 누르기 쉽게 (최소 높이)
  var tap = document.createElement('style');
  tap.textContent = '@media (pointer:coarse){html body button:not(#gdfx-mute):not(.dots button):not(.nav),html body select,html body input:not([type=checkbox]):not([type=radio]):not([type=range]){min-height:38px}}';
  if (MIN > 0) document.head.appendChild(tap);

  // 소리 끄기/켜기 버튼
  function btn() {
    var box = document.createElement('div'); box.id = 'gdfx-box';
    var tab = document.createElement('button'); tab.id = 'gdfx-tab'; tab.type = 'button';
    tab.textContent = '‹'; tab.title = useSfx ? '메뉴 열기 (목록·효과음)' : '목록 버튼 열기'; tab.setAttribute('aria-label', tab.title);
    var tm2 = 0;
    tab.onclick = function () { box.classList.add('open'); clearTimeout(tm2); tm2 = setTimeout(function () { box.classList.remove('open'); }, 4000); };
    box.appendChild(tab);
    var back = me.getAttribute('data-back');
    if (back) {
      var a = document.createElement('a'); a.id = 'gdfx-back'; a.href = back; a.title = '목록으로 돌아가기';
      a.innerHTML = '<span>‹</span>목록'; box.appendChild(a);
    }
    var b = document.createElement('button'); b.id = 'gdfx-mute'; b.type = 'button';
    var set = function () { b.textContent = muted ? '🔇' : '🔊'; b.title = muted ? '효과음 켜기' : '효과음 끄기'; b.setAttribute('aria-label', b.title); };
    set(); b.onclick = function () { muted = !muted; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) {} set(); if (!muted) play('click'); };
    if (useSfx) box.appendChild(b);
    if (box.children.length < 2) return;   // 탭 말고는 보여 줄 것이 없음
    document.body.appendChild(box);
  }
  if (document.body) btn(); else document.addEventListener('DOMContentLoaded', btn);
})();
