/* 공용 페이지 내비: ← 뒤로가기는 사이트 안에서 들어온 경우에만 history.back(),
   새 탭·인앱 웹뷰처럼 이전 기록이 없으면 링크에 적힌 상위 페이지로 안전하게 이동합니다.
   긴 글에서는 위쪽 버튼이 화면 밖으로 나가면 왼쪽 아래에 같은 버튼을 띄웁니다. */
(function () {
  /* 콘텐츠 누적 조회수(상단 바 오른쪽·쇼츠)는 common/visits.js 가 맡음 */
  var me = document.currentScript;
  if (me) { var vs = document.createElement('script'); vs.src = new URL('visits.js?v=2', me.src).href; document.head.appendChild(vs); }

  function bind(a) {
    a.addEventListener('click', function (e) {
      var same = false;
      try { same = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (err) {}
      if (history.length > 1 && same) {
        e.preventDefault();
        history.back();
      }
    });
  }
  var nav = document.querySelector('.sitenav');
  Array.prototype.forEach.call(document.querySelectorAll('.sitenav .sn-back'), bind);

  /* 게임은 아래쪽에 조작 버튼이 있어 겹치지 않게 띄우지 않음 */
  var game = /\/(protocol-|quiz-|real-or-fake|find-the-trap|chat-defense|multilevel\/(rpg|guide)|franchise\/(tycoon|check|calculator))/.test(location.pathname);
  if (!nav || game || !('IntersectionObserver' in window)) return;
  var box = document.createElement('nav');
  box.className = 'sn-float';
  box.setAttribute('aria-label', '페이지 이동 (아래쪽)');
  var back = nav.querySelector('.sn-back'), home = nav.querySelector('.sn-home');
  if (back) { var b = document.createElement('a'); b.className = 'sn-back'; b.href = back.href; b.textContent = '← 뒤로'; bind(b); box.appendChild(b); }
  if (home) { var h = document.createElement('a'); h.href = home.href; h.textContent = '⌂ 메인'; box.appendChild(h); }
  document.body.appendChild(box);
  new IntersectionObserver(function (es) {
    box.classList.toggle('on', !es[es.length - 1].isIntersecting);
  }).observe(nav);
})();
