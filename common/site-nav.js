/* 공용 페이지 내비: ← 뒤로가기는 사이트 안에서 들어온 경우에만 history.back(),
   새 탭·인앱 웹뷰처럼 이전 기록이 없으면 링크에 적힌 상위 페이지로 안전하게 이동합니다. */
(function () {
  var btns = document.querySelectorAll('.sitenav .sn-back');
  Array.prototype.forEach.call(btns, function (a) {
    a.addEventListener('click', function (e) {
      var same = false;
      try { same = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (err) {}
      if (history.length > 1 && same) {
        e.preventDefault();
        history.back();
      }
    });
  });
})();
