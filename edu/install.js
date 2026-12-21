/* 앱 설치 도우미: 서비스 워커 등록 + 크롬의 설치 신호(beforeinstallprompt)를 받아 화면에 '앱 설치' 버튼을 띄운다 */
(function () {
  var base = document.currentScript.src.replace(/[^/]*$/, "");
  if ("serviceWorker" in navigator) addEventListener("load", function () { navigator.serviceWorker.register(base + "sw.js", { scope: base }).catch(function () {}); });
  var deferred = null;
  var standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  function show() {
    if (standalone || !deferred || document.getElementById("installBtn")) return;
    var b = document.createElement("button");
    b.id = "installBtn"; b.className = "install-fab"; b.type = "button";
    b.textContent = "📲 앱 설치";
    b.onclick = function () {
      deferred.prompt();
      deferred.userChoice.finally(function () { deferred = null; b.remove(); });
    };
    document.body.appendChild(b);
  }
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; if (document.body) show(); else addEventListener("DOMContentLoaded", show); });
  addEventListener("appinstalled", function () { var b = document.getElementById("installBtn"); if (b) b.remove(); });
})();