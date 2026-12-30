/* 방문자수·콘텐츠 조회수 — 가입·키 없는 공개 카운터 Abacus(abacus.jasoncameron.dev)에 숫자만 둬요.
   · 메인화면: 오늘·누적 방문자수(맨 아래)      · 콘텐츠 페이지: 누적 조회수(상단 바 오른쪽)
   · 쇼츠·예고편: 영상마다 따로, 재생을 시작했을 때 셈
   같은 브라우저는 콘텐츠마다 하루(한국 시간) 한 번만 세고, 오늘 센 표시만 이 기기에 남겨요(다음 날 지워짐).
   쿠키·식별값은 만들지도 보내지도 않아요. 못 불러오면 아무것도 보이지 않아요.
   하위 페이지에는 common/site-nav.js 가 이 파일을 불러와요. */
(function () {
  if (!window.fetch || !window.Promise) return;
  var me = document.currentScript, root = me ? new URL('..', me.src).pathname : '/-/';
  var live = location.hostname === 'yangsmile81.github.io', T = live ? '' : '-test';   // 로컬 시험은 다른 카운터로
  var API = 'https://abacus.jasoncameron.dev/', HOME = 'jeoul-pumgyeok-' + (live ? 'home' : 'test'), VIEWS = 'jeoul-pumgyeok-views' + T;
  var day = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, '');

  /* 오늘 센 표시 */
  function single(name) {
    return { has: function () { return localStorage.getItem(name) === day; }, set: function () { localStorage.setItem(name, day); }, del: function () { localStorage.removeItem(name); } };
  }
  function viewed(key) {
    function load() { var o = null; try { o = JSON.parse(localStorage.getItem('jeoul-views')); } catch (e) {} return o && o.d === day && o.k ? o : { d: day, k: {} }; }
    function save(o) { localStorage.setItem('jeoul-views', JSON.stringify(o)); }
    return { has: function () { return load().k[key] === 1; }, set: function () { var o = load(); o.k[key] = 1; save(o); }, del: function () { var o = load(); delete o.k[key]; save(o); } };
  }

  function call(act, ns, key) {
    var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, 8000);
    return fetch(API + act + '/' + ns + '/' + key, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', keepalive: true, signal: c ? c.signal : undefined })
      .then(function (r) { if (!r.ok) throw r.status; return r.json(); })
      .then(function (d) { clearTimeout(t); if (typeof d.value !== 'number' || !(d.value > 0)) throw 0; return d.value; });
  }
  // 오늘 이미 셌으면(또는 mark 가 없으면) 읽기만. 표시를 먼저 적고 세므로 새로고침을 거듭해도 한 번, 실패하면 지워서 다음에 다시 셈.
  // 교실처럼 한 인터넷 회선에서 몰려 잠시 거절(429)되면 간격을 두고 두 번까지 다시 시도
  function count(ns, key, mark, left) {
    var fresh = false;
    try { if (mark && !navigator.webdriver && !mark.has()) { mark.set(); fresh = mark.has(); } } catch (e) {}   // 저장이 막힌 브라우저는 세지 않음
    return call(fresh ? 'hit' : 'get', ns, key).catch(function (e) {
      if (fresh) try { mark.del(); } catch (x) {}
      left = left === undefined ? 2 : left;
      if (e !== 429 || !left) return 0;
      return new Promise(function (ok) { setTimeout(ok, (left === 2 ? 4000 : 12000) + Math.random() * 10000); }).then(function () { return count(ns, key, mark, left - 1); });
    });
  }
  function num(v) { var b = document.createElement('b'); b.textContent = v.toLocaleString('ko-KR'); return b; }
  function label(el, v) { el.textContent = '조회 '; el.title = '누적 조회수'; el.appendChild(num(v)); }

  /* 메인화면 방문자수 */
  var box = document.getElementById('visits');
  if (box) Promise.all([count(HOME, 'day-' + day, single('jeoul-visit-day')), count(HOME, 'total', single('jeoul-visit-total'))]).then(function (n) {
    if (!n[1]) return;
    function put(t, v) { var s = document.createElement('span'); s.textContent = t + ' '; s.appendChild(num(v)); box.appendChild(s); }
    if (n[0]) put('오늘 방문자', n[0]);
    put('누적 방문자', n[1]);
    box.hidden = false;
  });

  var css = document.createElement('style');
  css.textContent = '.sitenav .sn-views{margin-left:auto;padding-left:8px;font-size:13px;font-weight:400;color:#526071;white-space:nowrap}.sn-views b,.vw b{display:inline;font-weight:700;font-size:inherit;font-variant-numeric:tabular-nums}' +
    '.vw{font-size:13px;line-height:21px;color:#526071;text-align:right}p.vw{margin:6px 2px 0}.trailer p.vw{margin-bottom:-27px}.item .vw{font-size:inherit;color:inherit}.vbox .vw{position:absolute;left:16px;top:28px;color:#fff;font-size:14px}';
  document.head.appendChild(css);

  /* 페이지 하나가 콘텐츠 하나인 것: 과정 소개·과목·웹툰·카드뉴스·게임·FAQ·용어사전·뉴스·실무자료·실습 */
  var rel = location.pathname.slice(root.length).replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '').replace(/\/$/, '');
  var nav = document.querySelector('.sitenav');
  var menu = !rel || /^(search|[a-z]+\/(learn|cardnews|webtoons|games|videos|kits))$/.test(rel);   // 목록·찾기 화면은 세지 않음
  if (nav && !menu) {
    var game = rel.replace(/\/(pc|mobile)$/, '');   // PC판·모바일판은 같은 콘텐츠
    var pick = game === rel && /^(quiz-|protocol-|real-or-fake$|find-the-trap$|chat-defense$)/.test(rel);   // 게임 버전 선택 화면은 보여 주기만
    var key = game.replace(/\//g, '.');
    count(VIEWS, key, pick ? null : viewed(key)).then(function (v) {
      if (!v) return;
      var s = document.createElement('span'); s.className = 'sn-views'; label(s, v); nav.appendChild(s);
    });
  }

  /* 쇼츠·예고편: 화면 가까이 오면 숫자를 읽고, 재생을 시작하면 셈 */
  function clip(v) { var m = /shorts\/([\w-]+)\.mp4/.exec(v.currentSrc || v.src || ''); return m ? 'short.' + m[1] : ''; }
  function show(v, key, n) {
    if (!n || clip(v) !== key || (v._vk === key && v._vn > n)) return;
    v._vk = key; v._vn = n;
    if (!v._vw) {
      var item = v.closest('.item'), kind = item && item.querySelector('.kind'), el = document.createElement(kind || v.closest('.vbox') ? 'span' : 'p');
      el.className = 'vw'; v._vw = el;
      if (kind) { kind.appendChild(document.createTextNode(' · ')); kind.appendChild(el); } else v.parentNode.insertBefore(el, v.nextSibling);
    }
    label(v._vw, n); v._vw.hidden = false;
  }
  document.addEventListener('loadstart', function (e) { var v = e.target; if (v._vw && clip(v) !== v._vk) v._vw.hidden = true; }, true);   // 팝업에서 다른 영상으로 바뀔 때
  document.addEventListener('playing', function (e) {
    var v = e.target, key = v.tagName === 'VIDEO' ? clip(v) : '';
    if (!key || v._played === key) return;
    v._played = key;
    count(VIEWS, key, viewed(key)).then(function (n) { show(v, key, n); });
  }, true);
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var v = e.target, key = clip(v); io.unobserve(v);
        if (key && v._played !== key) count(VIEWS, key, null).then(function (n) { show(v, key, n); });
      });
    }, { rootMargin: '200px' });
    Array.prototype.forEach.call(document.querySelectorAll('video[src*="shorts/"]'), function (v) { io.observe(v); });
  }
})();
