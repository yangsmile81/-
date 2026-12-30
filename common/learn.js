/* 과목 익히기: O·X 해설 보기, 순서 정리, 상황 연습. 맞힌 개수·점수·정오 표시는 두지 않아요. 결과는 저장하지 않아요. */
(function () {
  function all(q, e) { return [].slice.call((e || document).querySelectorAll(q)); }
  function mix(box) { var c = [].slice.call(box.children); for (var i = c.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = c[i]; c[i] = c[j]; c[j] = t; } c.forEach(function (x) { box.appendChild(x); }); return c; }

  /* O·X: 어느 쪽을 눌러도 해설만 열려요. 맞음/틀림 표시와 개수 세기는 없어요. */
  var ox = document.getElementById('ox'), qs = all('.oxl li', ox);
  qs.forEach(function (li) {
    all('button', li).forEach(function (b) {
      b.addEventListener('click', function () {
        if (li.classList.contains('done')) return;
        var ex = li.querySelector('.ex');
        li.classList.add('done');
        all('button', li).forEach(function (x) { x.setAttribute('aria-disabled', 'true'); });
        b.classList.add('picked');
        ex.querySelector('b').textContent = '이 문장은 ' + (li.dataset.a === 'O' ? '맞아요' : '틀려요') + '.';
        ex.hidden = false;
      });
    });
  });

  /* 순서 정리: 누르는 대로 차례를 매기고, 다 누르면 바른 순서로 가지런히 보여 줘요. */
  var sq = document.getElementById('seq'), box = sq.querySelector('.seq'), res = sq.querySelector('.res'), again = sq.querySelector('.again'), n = 0;
  function start() {
    var c = mix(box); if (c.every(function (b, i) { return +b.dataset.n === i + 1; })) box.appendChild(c[0]);
    n = 0; res.textContent = ''; again.hidden = true;
    all('button', box).forEach(function (b) { b.className = ''; b.querySelector('.no').textContent = ''; });
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.classList.contains('good')) return;
    n++; b.classList.add('good'); b.querySelector('.no').textContent = n;
    if (n === box.children.length) {
      res.textContent = '다 골랐어요. 아래에 바른 순서로 정리해 볼게요.';
      setTimeout(function () { all('button', box).sort(function (x, y) { return x.dataset.n - y.dataset.n; }).forEach(function (x) { box.appendChild(x); }); }, 700);
      again.hidden = false;
    } else res.textContent = n + '번째로 고른 할 일을 차례로 볼게요.';
  });
  again.addEventListener('click', start); start();

  /* 상황 연습: 선택을 누르면 그 선택의 해설이 열려요. */
  var ops = document.querySelector('#sit .ops'); mix(ops);
  ops.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    b.classList.add('shown'); b.nextElementSibling.hidden = false;
  });
})();
