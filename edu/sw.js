/* 앱 설치용 서비스 워커: 화면(페이지)만 항상 새로 받고, 인터넷이 끊기면 안내를 보여 준다. 데이터·파일은 건드리지 않는다. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;text-align:center;padding:60px 20px;color:#333"><h2>인터넷에 연결되어 있지 않습니다</h2><p>연결을 확인한 뒤 다시 열어 주세요.</p><button onclick="location.reload()" style="padding:12px 20px;font-size:16px">다시 시도</button></body>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});
