/* 앱 설치 도우미: 서비스 워커 등록 + 화면 속 '앱 설치' 버튼(설명서 버튼 옆).
   크롬이 설치 창을 띄울 수 있으면(beforeinstallprompt) 바로 띄우고, 아니면 휴대폰별 설치 방법을 안내한다.
   이미 설치한 앱으로 열었을 때(standalone)와 '다시 보지 않기'를 누른 뒤에는 버튼을 숨긴다. */
(function () {
  var base = document.currentScript.src.replace(/[^/]*$/, "");
  if ("serviceWorker" in navigator) addEventListener("load", function () { navigator.serviceWorker.register(base + "sw.js", { scope: base }).catch(function () {}); });
  var HIDE = "ftc-edu-install-hide-" + location.pathname;
  var deferred = null;
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
  var ua = navigator.userAgent;
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var samsung = /SamsungBrowser/.test(ua);
  var inApp = /KAKAOTALK|NAVER|Line\/|FBAN|FBAV|Instagram|DaumApps/i.test(ua);

  function hidden() { try { return localStorage.getItem(HIDE) === "1"; } catch (e) { return false; } }
  /* 버튼은 화면을 가리지 않도록 떠 있지 않고, 화면 속 자리(.install-slot: 설명서 버튼 옆·교육생 홈 아래)에 들어간다.
     앱이 화면을 다시 그려도 자리가 생기면 다시 채운다. */
  var canShow = false, obs = null;
  function removeBtn() { canShow = false; document.querySelectorAll(".install-btn").forEach(function (b) { b.remove(); }); }
  function fill() {
    if (!canShow) return;
    document.querySelectorAll(".install-slot").forEach(function (slot) {
      if (slot.querySelector(".install-btn")) return;
      var b = document.createElement("button");
      b.className = "btn line sm install-btn"; b.type = "button";
      b.innerHTML = (window.ICON ? window.ICON("smartphone") : "") + " 앱 설치";
      b.onclick = function () {
        if (deferred) {
          var d = deferred; deferred = null;
          d.prompt();
          d.userChoice.then(function (c) { if (c && c.outcome === "accepted") removeBtn(); }).catch(function () {});
        } else guide();
      };
      slot.appendChild(b);
    });
  }
  function show() {
    if (standalone || hidden() || !document.body) return;
    canShow = true; fill();
    if (!obs && window.MutationObserver) { obs = new MutationObserver(function () { if (canShow) fill(); }); obs.observe(document.body, { childList: true, subtree: true }); }
  }  function guide() {
    var how;
    if (inApp) how = "<p>카카오톡·네이버 등 <b>앱 안의 브라우저</b>에서는 설치할 수 없습니다.</p><ol><li>오른쪽 위(또는 아래) <b>⋮ / 공유</b> 메뉴에서 <b>다른 브라우저로 열기</b>(크롬)를 누릅니다.</li><li>크롬에서 다시 <b>앱 설치</b>를 누릅니다.</li></ol>";
    else if (ios) how = "<ol><li>사파리 아래쪽 <b>공유 버튼(□↑)</b>을 누릅니다.</li><li><b>홈 화면에 추가</b>를 누르고 <b>추가</b>를 누릅니다.</li></ol><p class='small muted'>아이폰은 사파리에서만 설치할 수 있습니다.</p>";
    else if (samsung) how = "<ol><li>아래쪽 <b>≡ 메뉴</b>를 누릅니다.</li><li><b>현재 페이지 추가 › 홈 화면</b>을 누릅니다.</li></ol>";
    else how = "<ol><li>크롬 오른쪽 위 <b>⋮ 메뉴</b>를 누릅니다.</li><li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 누르고 <b>설치</b>를 누릅니다.</li></ol><p class='small muted'>메뉴에 <b>앱 열기</b>만 보이면 이미 설치된 것입니다. 홈 화면의 아이콘으로 여세요.</p>";
    var w = document.createElement("div");
    w.className = "install-guide";
    w.innerHTML = "<div class='install-box' role='dialog' aria-modal='true'><h3>홈 화면에 앱 설치</h3>" + how +
      "<p class='small muted'>설치하면 홈 화면 아이콘으로 바로 열리고, 주소창 없이 앱처럼 쓸 수 있습니다.</p>" +
      "<div class='install-act'><button type='button' class='btn line sm' data-x='hide'>다시 보지 않기</button><button type='button' class='btn sm' data-x='close'>확인</button></div></div>";
    w.onclick = function (e) {
      var x = e.target.getAttribute && e.target.getAttribute("data-x");
      if (e.target === w || x === "close") w.remove();
      if (x === "hide") { try { localStorage.setItem(HIDE, "1"); } catch (er) {} w.remove(); removeBtn(); }
    };
    document.body.appendChild(w);
  }
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; show(); });
  addEventListener("appinstalled", removeBtn);
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", show); else show();
})();
