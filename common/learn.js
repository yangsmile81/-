/* 과목 익히기: O·X 문제, 순서 맞추기, 상황 연습. 결과는 저장하지 않아요. */
(function () {
  function all(q, e) { return [].slice.call((e || document).querySelectorAll(q)); }
  function mix(box) { var c = [].slice.call(box.children); for (var i = c.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = c[i]; c[i] = c[j]; c[j] = t; } c.forEach(function (x) { box.appendChild(x); }); return c; }

  var ox = document.getElementById('ox'), done = 0, ok = 0, qs = all('.oxl li', ox);
  qs.forEach(function (li) {
    all('button', li).forEach(function (b) {
      b.addEventListener('click', function () {
        if (li.classList.contains('done')) return;
        var good = b.dataset.v === li.dataset.a, ex = li.querySelector('.ex');
        li.classList.add('done'); b.classList.add(good ? 'good' : 'bad');
        all('button', li).forEach(function (x) { x.setAttribute('aria-disabled', 'true'); if (x.dataset.v === li.dataset.a) x.classList.add('good'); });
        ex.querySelector('b').textContent = good ? '맞혔어요.' : '정답은 ' + li.dataset.a + '예요.';
        ex.hidden = false; done++; if (good) ok++;
        ox.querySelector('.res').textContent = done === qs.length ? qs.length + '문제 가운데 ' + ok + '문제를 맞혔어요.' : '';
      });
    });
  });

  var sq = document.getElementById('seq'), box = sq.querySelector('.seq'), res = sq.querySelector('.res'), again = sq.querySelector('.again'), step = 1;
  function start() {
    var c = mix(box); if (c.every(function (b, i) { return +b.dataset.n === i + 1; })) box.appendChild(c[0]);
    step = 1; res.textContent = ''; again.hidden = true;
    all('button', box).forEach(function (b) { b.className = ''; b.querySelector('.no').textContent = ''; });
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.classList.contains('good')) return;
    all('.bad', box).forEach(function (x) { x.classList.remove('bad'); });
    if (+b.dataset.n === step) {
      b.classList.add('good'); b.querySelector('.no').textContent = step; step++;
      if (step > box.children.length) {
        all('button', box).sort(function (x, y) { return x.dataset.n - y.dataset.n; }).forEach(function (x) { box.appendChild(x); });
        res.textContent = '순서를 모두 맞혔어요.'; again.hidden = false;
      } else res.textContent = '맞아요. 다음 순서를 골라 보세요.';
    } else { b.classList.add('bad'); res.textContent = '그보다 먼저 할 일이 있어요.'; }
  });
  again.addEventListener('click', start); start();

  var ops = document.querySelector('#sit .ops'); mix(ops);
  ops.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    b.classList.add(b.dataset.v === 'O' ? 'good' : 'bad'); b.nextElementSibling.hidden = false;
  });
})();
