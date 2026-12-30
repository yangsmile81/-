/* 이어 보기 책갈피 — 마지막으로 읽은 과목 한 곳과 위치만 이 기기에 저장해요. 점수·진도율·완료 표시는 없어요. */
(function () {
  var K = 'jeoul-last-read';
  function get() { try { var d = JSON.parse(localStorage.getItem(K) || 'null'); return d && d.u ? d : null; } catch (e) { return null; } }
  function set(d) { try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) {} }

  var path = location.pathname;
  var m = path.match(/\/([a-z]+)\/(learn-\d+\.html)$/);
  var isLesson = !!(m && document.querySelector('.learn'));

  if (isLesson) {
    var u = m[1] + '/' + m[2];
    var title = (document.title || '').replace(/\s*—\s*저울의 품격.*$/, '').replace(/\s*익히기\s*·\s*/, ' · ');
    var saved = get();
    var restoreY = /[?&]resume=1/.test(location.search) && saved && saved.u === u ? saved.y : 0;
    if (restoreY) { addEventListener('load', function () { setTimeout(function () { window.scrollTo(0, restoreY); }, 60); }); }
    var t = 0;
    function save() { set({ u: u, t: title, y: Math.round(window.scrollY || 0), ts: Date.now() }); }
    addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(save, 400); }, { passive: true });
    addEventListener('pagehide', save);
    save();
  }

  var slot = document.getElementById('resumeSlot');
  if (!slot) return;
  var d = get();
  if (!d) { slot.hidden = true; return; }
  var root = slot.getAttribute('data-root') || '';
  var here = isLesson ? (m[1] + '/' + m[2]) : '';
  if (d.u === here) { slot.hidden = true; return; }
  slot.hidden = false;
  slot.innerHTML = '';
  var b = document.createElement('strong'); b.textContent = '이어 보기 · 책갈피';
  var a = document.createElement('a');
  a.href = root + d.u + (d.y > 40 ? '?resume=1' : '');
  a.textContent = d.t || d.u;
  var x = document.createElement('button'); x.type = 'button'; x.textContent = '지우기';
  x.onclick = function () { try { localStorage.removeItem(K); } catch (e) {} slot.hidden = true; };
  slot.appendChild(b); slot.appendChild(a); slot.appendChild(x);
})();
