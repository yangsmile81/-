/* 메인화면 방문자수 — 가입·키 없는 공개 카운터 Abacus(abacus.jasoncameron.dev)에 숫자 두 개(오늘·누적)만 둬요.
   같은 브라우저는 하루(한국 시간) 한 번만 세고, 세었다는 날짜만 이 기기에 남겨요. 쿠키·식별값은 만들지도 보내지도 않아요.
   못 불러오면 아무것도 보이지 않아요. */
(function () {
  var box = document.getElementById('visits');
  if (!box || !window.fetch || !window.Promise) return;
  var live = location.hostname === 'yangsmile81.github.io';
  var API = 'https://abacus.jasoncameron.dev/', NS = live ? 'jeoul-pumgyeok-home' : 'jeoul-pumgyeok-test';   // 로컬 시험은 다른 카운터로
  var day = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, '');

  function call(act, key) {
    var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, 8000);
    return fetch(API + act + '/' + NS + '/' + key, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', keepalive: true, signal: c ? c.signal : undefined })
      .then(function (r) { if (!r.ok) throw r.status; return r.json(); })
      .then(function (d) { clearTimeout(t); if (typeof d.value !== 'number' || !(d.value > 0)) throw 0; return d.value; });
  }
  // 오늘 이미 셌으면 읽기만. 날짜를 먼저 적고 세므로 여러 번 새로고침해도 한 번, 실패하면 지워서 다음에 다시 셈
  function count(key, mark) {
    var fresh = false;
    try {
      if (!navigator.webdriver && localStorage.getItem(mark) !== day) { localStorage.setItem(mark, day); fresh = localStorage.getItem(mark) === day; }
    } catch (e) {}   // 저장이 막힌 브라우저는 세지 않고 숫자만 보여 줌
    return call(fresh ? 'hit' : 'get', key).catch(function () {
      if (fresh) try { localStorage.removeItem(mark); } catch (e) {}
      return 0;
    });
  }
  Promise.all([count('day-' + day, 'jeoul-visit-day'), count('total', 'jeoul-visit-total')]).then(function (n) {
    if (!n[1]) return;
    function put(label, v) {
      var s = document.createElement('span'), b = document.createElement('b');
      b.textContent = v.toLocaleString('ko-KR'); s.appendChild(document.createTextNode(label + ' ')); s.appendChild(b); box.appendChild(s);
    }
    if (n[0]) put('오늘 방문자', n[0]);
    put('누적 방문자', n[1]);
    box.hidden = false;
  });
})();
