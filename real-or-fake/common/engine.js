/* 게임 엔진 — PC·모바일 공통 (화면 배치만 각 HTML/CSS가 다름)
   body[data-mode="pc" | "mobile"] 로 버전을 구분합니다. */
const MODE = document.body.dataset.mode || 'pc';
/* 다른 분야 게임이 이 엔진을 함께 쓰도록 문구·경로를 바꿀 수 있게 함: data.js 에서 const GAME = { base:'../real-or-fake/', ... } */
const G = Object.assign({
  base: '',
  okDanger: '정답! 사기를 정확히 잡아냈어요!', okSafe: '정답! 안전한 거래를 잘 구별했어요!',
  badDanger: '앗, 이건 사기였어요! 빨간 표시를 확인해 봐요.', badSafe: '이건 안전한 경우였어요. 초록 표시를 봐요.',
  stepLine: n => `안심쇼핑 5단계 중 <b>‘${n}’</b>를 기억하세요!`,
  ranks: [[9, 'badge_gold', '안심쇼핑 마스터', '사기꾼도 도망갈 실력이에요! 주변 사람들에게도 오늘 배운 방법을 알려 주세요.'],
          [6, 'badge_silver', '똑똑한 소비자', '잘했어요! 틀린 문제의 위험 신호를 한 번 더 확인하면 완벽해요.'],
          [0, 'badge_bronze', '새내기 탐정', '괜찮아요, 지금부터 시작이에요! 아래 안심쇼핑 5단계를 꼭 기억해 주세요.']]
}, typeof GAME === 'object' ? GAME : {});

/* ============ asset loader: assets/<name>.webp → .png → placeholder ============ */
const EXTS = ['webp','png'];
function assetEl(name, cls='', label='', round=false){
  const img = document.createElement('img');
  img.alt = label || name;
  if (cls) img.className = cls;
  let i = 0;
  img.onerror = () => {
    i++;
    if (i < EXTS.length) { img.src = `${G.base}assets/${name}.${EXTS[i]}`; return; }
    const ph = document.createElement('div');
    ph.className = 'ph' + (round ? ' round' : '') + (cls ? ' ' + cls : '');
    ph.textContent = label ? `${label}\n(${name})` : name;
    ph.style.whiteSpace = 'pre-line';
    img.replaceWith(ph);
  };
  img.src = `${G.base}assets/${name}.${EXTS[0]}`;
  return img;
}
function fillAssets(root=document){
  root.querySelectorAll('[data-asset]').forEach(el => {
    const node = assetEl(el.dataset.asset, el.dataset.class || '', el.dataset.label || '');
    el.replaceWith(node);
  });
}
function loadBg(el){
  const name = el.dataset.bg; let i = 0;
  const probe = new Image();
  probe.onload = () => { el.style.backgroundImage = `url(${G.base}assets/${name}.${EXTS[i]})`; };
  probe.onerror = () => { i++; if (i < EXTS.length) probe.src = `${G.base}assets/${name}.${EXTS[i]}`; };
  probe.src = `${G.base}assets/${name}.${EXTS[0]}`;
}
document.querySelectorAll('[data-bg]').forEach(loadBg);
fillAssets();

/* ============ sound effects: game/sfx (바꾸려면 파일만 교체하거나 아래 표 수정) ============ */
const $ = (id) => document.getElementById(id);
const SFX_FILES = {
  click:'click.wav', start:'start.mp3', question:'question.mp3', next:'next.mp3',
  correct:'correct.mp3', wrong:'wrong.wav', villainCaught:'villain_caught.mp3', villainLaugh:'villain_laugh.mp3',
  tada:'result_tada.wav', cheer:'result_cheer.mp3', tryAgain:'result_try.mp3'
};
const SFX_VOL = { click:.5, start:.6, question:.5, next:.45, correct:.7, wrong:.5, villainCaught:.7, villainLaugh:.6, tada:.6, cheer:.45, tryAgain:.6 };
const sfxBank = {};
for (const [k, f] of Object.entries(SFX_FILES)){ const a = new Audio(`${G.base}sfx/${f}`); a.preload = 'auto'; sfxBank[k] = a; }
let muted = localStorage.getItem('sfxMuted') === '1';
let sfxPending = [];
function sfxCancel(){ sfxPending.forEach(clearTimeout); sfxPending = []; }
function sfx(name, {delay = 0, maxMs = 0} = {}){
  if (muted || !sfxBank[name]) return;
  const play = () => {
    if (muted) return;
    const a = sfxBank[name].cloneNode(); a.volume = SFX_VOL[name] ?? .6;
    a.play().catch(() => {});
    if (maxMs){ // 긴 소리는 maxMs 뒤에 부드럽게 줄이며 멈춤
      setTimeout(() => { const t = setInterval(() => { a.volume = Math.max(0, a.volume - .05); if (a.volume <= 0){ a.pause(); clearInterval(t); } }, 60); }, maxMs);
    }
  };
  if (delay) sfxPending.push(setTimeout(play, delay)); else play();  // 지연된 소리만 화면이 바뀌면 취소됨
}
function setMute(m){ muted = m; localStorage.setItem('sfxMuted', m ? '1' : '0'); $('muteBtn').textContent = m ? '🔇' : '🔊'; $('muteBtn').title = m ? '효과음 켜기' : '효과음 끄기'; }
function buzz(pattern){ if (MODE === 'mobile' && !muted && navigator.vibrate) navigator.vibrate(pattern); }

/* ============ game logic ============ */
let idx = 0, score = 0, answered = false;

function show(id){
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  document.body.dataset.screen = id;
  window.scrollTo(0,0);
}
function setSlot(slotId, name, cls, label, round=false){
  const slot = $(slotId); slot.innerHTML = ''; slot.appendChild(assetEl(name, cls, label, round));
}

function render(){
  const d = Q[idx]; answered = false; sfxCancel();
  $('game').classList.remove('answered');
  $('qno').textContent = `${idx+1} / ${Q.length}`;
  $('bar').style.width = `${(idx)/Q.length*100}%`;
  $('score').textContent = `점수 ${score}`;
  $('qcat').textContent = d.cat;
  $('qtext').textContent = d.q;
  $('mock').innerHTML = d.mock;
  $('mock').classList.remove('reveal');
  $('bubble').textContent = d.hint;
  setSlot('guideSlot', 'char_guide_thinking', '', '안내 캐릭터 (생각)');
  $('villainSlot').innerHTML = '';
  ['btnSafe','btnDanger'].forEach(b => { $(b).disabled = false; $(b).classList.remove('picked'); });
  $('feedback').className = 'feedback';
  sfx('question', {delay: 380});
}

function pick(choice){
  if (answered) return; answered = true;
  const d = Q[idx]; const ok = choice === d.answer;
  if (ok) score++;
  $('score').textContent = `점수 ${score}`;
  $('btnSafe').disabled = $('btnDanger').disabled = true;
  $(choice === 'safe' ? 'btnSafe' : 'btnDanger').classList.add('picked');
  $('mock').classList.add('reveal');
  $('game').classList.add('answered');

  const isDanger = d.answer === 'danger';
  sfx(ok ? 'correct' : 'wrong');
  buzz(ok ? 40 : [90, 60, 90]);
  if (isDanger) sfx(ok ? 'villainCaught' : 'villainLaugh', {delay: 550});
  setSlot('guideSlot', ok ? 'char_guide_happy' : 'char_guide_warning', '', ok ? '안내 캐릭터 (기쁨)' : '안내 캐릭터 (경고)');
  $('bubble').textContent = ok ? (isDanger ? G.okDanger : G.okSafe)
                               : (isDanger ? G.badDanger : G.badSafe);
  if (isDanger){
    const v = $('villainSlot'); v.innerHTML = '';
    const el = assetEl(ok ? 'char_villain_caught' : 'char_villain_default', 'villain', ok ? '사기꾼 (들킴)' : '사기꾼 (기본)');
    el.style.display = 'block'; v.appendChild(el);
  }
  const tag = isDanger ? `<span class="tag" style="background:var(--bad)">위험</span>` : `<span class="tag" style="background:var(--ok)">안전</span>`;
  $('fbHead').innerHTML = `<span>${ok ? '정답이에요!' : '아쉬워요!'}</span> ${tag}`;
  $('fbHead').prepend(assetEl(ok ? 'char_owl_happy' : 'char_owl_alert', 'fb-owl', ok ? '부엉이 (기쁨)' : '부엉이 (놀람)'));
  $('fbList').className = 'fb-list' + (isDanger ? '' : ' good');
  $('fbList').innerHTML = d.flags.map(f => `<li>${f}</li>`).join('');
  const st = STEPS[d.step];
  $('fbStep').innerHTML = '';
  $('fbStep').appendChild(assetEl(st.icon, '', st.name, true));
  $('fbStep').insertAdjacentHTML('beforeend', `<span>${G.stepLine(st.name)}</span>`);
  $('feedback').className = 'feedback on ' + (ok ? 'right' : 'wrong');
  $('feedback').scrollTop = 0;
  $('nextBtn').innerHTML = (idx === Q.length - 1 ? '결과 보기' : '다음 문제') + (MODE === 'pc' ? ' <kbd>Enter</kbd>' : '');
}

function next(){
  if (idx < Q.length - 1){ idx++; sfx('next'); render(); window.scrollTo({top:0, behavior:'smooth'}); }
  else finish();
}

function finish(){
  $('bar').style.width = '100%'; sfxCancel();
  let badge, name, msg;
  [, badge, name, msg] = G.ranks.find(r => score >= r[0]);
  setSlot('badgeSlot', badge, 'badge', '결과 배지', true);
  $('rankName').textContent = name;
  $('finalScore').textContent = `${score} / ${Q.length}`;
  $('rankMsg').textContent = msg;
  const steps = $('steps'); steps.innerHTML = '';
  STEPS.forEach((s, i) => {
    const d = document.createElement('div');
    d.appendChild(assetEl(s.icon, '', s.name, true));
    d.insertAdjacentHTML('beforeend', `<span>${i+1}. ${s.name}</span>`);
    steps.appendChild(d);
  });
  show('result');
  if (score >= 9){ sfx('tada'); sfx('cheer', {delay: 700, maxMs: 4500}); buzz([60,40,60,40,120]); }
  else if (score >= 6) sfx('tada');
  else sfx('tryAgain');
}

function start(){ idx = 0; score = 0; sfx('start'); render(); show('game'); }
$('startBtn').onclick = start;
$('retryBtn').onclick = start;
$('homeBtn').onclick = () => { sfxCancel(); sfx('click'); show('title'); };
$('btnSafe').onclick = () => pick('safe');
$('btnDanger').onclick = () => pick('danger');
$('nextBtn').onclick = next;
$('muteBtn').onclick = () => { setMute(!muted); sfx('click'); };
setMute(muted);
document.body.dataset.screen = 'title';
document.addEventListener('keydown', e => {
  if ($('title').classList.contains('on') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); start(); return; }
  if (!$('game').classList.contains('on')) return;
  if (!answered && (e.key === '1' || e.key === 'ArrowLeft')) pick('safe');
  else if (!answered && (e.key === '2' || e.key === 'ArrowRight')) pick('danger');
  else if (answered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); }
});
