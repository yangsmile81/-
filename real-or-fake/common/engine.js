/* 게임 엔진 — PC·모바일 공통 (화면 배치만 각 HTML/CSS가 다름)
   body[data-mode="pc" | "mobile"] 로 버전을 구분합니다.
   평가 없음: 점수·등급·배지·정오 판정을 두지 않고, 화면을 살펴본 뒤 위험 신호와 안내를 보여 주는 체험만 해요. */
const MODE = document.body.dataset.mode || 'pc';
/* 다른 분야 게임이 이 엔진을 함께 쓰도록 문구·경로를 바꿀 수 있게 함: data.js 에서 const GAME = { base:'../real-or-fake/', ... } */
const G = Object.assign({
  base: '',
  stepLine: n => `만물장터 5단계 중 <b>‘${n}’</b>를 기억하세요!`,
  outro: '모든 화면을 살펴봤어요. 아래 다섯 단계를 기억해 두세요.'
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

/* ============ game logic (점수·등급 없음) ============ */
let idx = 0, answered = false;
const scoreEl = $('score'); if (scoreEl) scoreEl.hidden = true;   // 옛 화면 호환: 점수 자리 숨김

function show(id){
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  document.body.dataset.screen = id;
  window.scrollTo(0,0);
}
function setSlot(slotId, name, cls, label, round=false){
  const slot = $(slotId); if (!slot) return; slot.innerHTML = ''; slot.appendChild(assetEl(name, cls, label, round));
}

function render(){
  const d = Q[idx]; answered = false; sfxCancel();
  $('game').classList.remove('answered');
  $('qno').textContent = `${idx+1} / ${Q.length}`;
  $('bar').style.width = `${(idx)/Q.length*100}%`;
  $('qcat').textContent = d.cat;
  $('qtext').textContent = d.q;
  $('mock').innerHTML = d.mock;
  $('mock').classList.remove('reveal');
  $('bubble').textContent = d.hint;
  setSlot('guideSlot', 'char_guide_thinking', '', '안내 캐릭터 (생각)');
  const vs = $('villainSlot'); if (vs) vs.innerHTML = '';
  ['btnSafe','btnDanger'].forEach(b => { $(b).disabled = false; $(b).classList.remove('picked'); });
  $('feedback').className = 'feedback';
  sfx('question', {delay: 380});
}

function pick(choice){
  if (answered) return; answered = true;
  const d = Q[idx]; const isDanger = d.answer === 'danger';
  $('btnSafe').disabled = $('btnDanger').disabled = true;
  $(choice === 'safe' ? 'btnSafe' : 'btnDanger').classList.add('picked');
  $('mock').classList.add('reveal');
  $('game').classList.add('answered');

  sfx(isDanger ? 'villainCaught' : 'click');
  buzz(30);
  setSlot('guideSlot', isDanger ? 'char_guide_warning' : 'char_guide_happy', '', isDanger ? '안내 캐릭터 (주의)' : '안내 캐릭터 (기쁨)');
  $('bubble').textContent = d.hint;
  if (isDanger){
    const v = $('villainSlot'); v.innerHTML = '';
    const el = assetEl('char_villain_default', 'villain', '수법을 보여 주는 가면');
    el.style.display = 'block'; v.appendChild(el);
  }
  const tag = isDanger ? `<span class="tag" style="background:var(--bad)">위험</span>` : `<span class="tag" style="background:var(--ok)">안전</span>`;
  $('fbHead').innerHTML = `<span>이 화면은 ${isDanger ? '위험이에요' : '안전해요'}</span> ${tag}`;
  $('fbHead').prepend(assetEl(isDanger ? 'char_owl_alert' : 'char_owl_happy', 'fb-owl', isDanger ? '부엉이 (알림)' : '부엉이 (기쁨)'));
  $('fbList').className = 'fb-list' + (isDanger ? '' : ' good');
  $('fbList').innerHTML = d.flags.map(f => `<li>${f}</li>`).join('');
  const st = STEPS[d.step];
  $('fbStep').innerHTML = '';
  $('fbStep').appendChild(assetEl(st.icon, '', st.name, true));
  $('fbStep').insertAdjacentHTML('beforeend', `<span>${G.stepLine(st.name)}</span>`);
  $('feedback').className = 'feedback on';
  $('feedback').scrollTop = 0;
  $('nextBtn').innerHTML = (idx === Q.length - 1 ? '정리 보기' : '다음 화면') + (MODE === 'pc' ? ' <kbd>Enter</kbd>' : '');
}

function next(){
  if (idx < Q.length - 1){ idx++; sfx('next'); render(); window.scrollTo({top:0, behavior:'smooth'}); }
  else finish();
}

function finish(){
  $('bar').style.width = '100%'; sfxCancel();
  setSlot('badgeSlot', 'char_guide_happy', 'badge', '안내 캐릭터', true);
  $('rankName').textContent = '체험을 마쳤어요';
  const fsc = $('finalScore'); if (fsc) fsc.hidden = true;
  $('rankMsg').textContent = G.outro;
  const steps = $('steps'); steps.innerHTML = '';
  STEPS.forEach((s, i) => {
    const d = document.createElement('div');
    d.appendChild(assetEl(s.icon, '', s.name, true));
    d.insertAdjacentHTML('beforeend', `<span>${i+1}. ${s.name}</span>`);
    steps.appendChild(d);
  });
  show('result');
  sfx('tada');
}

function start(){ idx = 0; sfx('start'); render(); show('game'); }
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
