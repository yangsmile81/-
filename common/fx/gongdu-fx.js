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
    + "#gdfx-mute{position:fixed;right:12px;bottom:12px;z-index:2147483000;width:42px;height:42px;border-radius:50%;border:2px solid rgba(255,255,255,.7);"
    + "background:rgba(20,28,60,.75);color:#fff;font-size:19px;line-height:1;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.35);opacity:.75}"
    + "#gdfx-mute:hover{opacity:1}"
    + "@media print{#gdfx-mute{display:none}}";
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
    if (muted || !FILES[k]) return;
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

  // 소리 끄기/켜기 버튼
  function btn() {
    var b = document.createElement('button'); b.id = 'gdfx-mute'; b.type = 'button';
    var set = function () { b.textContent = muted ? '🔇' : '🔊'; b.title = muted ? '효과음 켜기' : '효과음 끄기'; };
    set(); b.onclick = function () { muted = !muted; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) {} set(); if (!muted) play('click'); };
    document.body.appendChild(b);
  }
  if (document.body) btn(); else document.addEventListener('DOMContentLoaded', btn);
})();
