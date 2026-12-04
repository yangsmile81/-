/* 「함정을 찾아라!」 게임 엔진 — PC·모바일 공통
   body[data-mode="pc" | "mobile"] 로 버전을 구분합니다. */
const MODE = document.body.dataset.mode || 'pc';
const $ = (id) => document.getElementById(id);

/* ============ 그림: assets/이름 → 없으면 1번 게임(real-or-fake) 그림 → 없으면 자리표시
   이름에 '|'를 넣으면 앞 이름이 없을 때 뒤 이름을 씀 (예: 'char_guide_point|char_guide_happy') */
const ASSET_DIRS = ['assets/', '../real-or-fake/assets/'];
const EXTS = ['webp', 'png'];
function assetTries(names){
  const out = [];
  names.split('|').forEach(n => ASSET_DIRS.forEach(d => EXTS.forEach(e => out.push(`${d}${n}.${e}`))));
  return out;
}
function assetEl(names, cls = '', label = '', round = false){
  const tries = assetTries(names);
  const img = document.createElement('img');
  img.alt = label || names; img.draggable = false;
  if (cls) img.className = cls;
  let i = 0;
  img.onerror = () => {
    i++;
    if (i < tries.length){ img.src = tries[i]; return; }
    const ph = document.createElement('div');
    ph.className = 'ph' + (round ? ' round' : '') + (cls ? ' ' + cls : '');
    ph.textContent = label || names.split('|')[0];
    img.replaceWith(ph);
  };
  img.src = tries[0];
  return img;
}
function fillAssets(root = document){
  root.querySelectorAll('[data-asset]').forEach(el => el.replaceWith(assetEl(el.dataset.asset, el.dataset.class || '', el.dataset.label || '', el.dataset.round === '1')));
}
function loadBg(el){
  const tries = assetTries(el.dataset.bg); let i = 0;
  const probe = new Image();
  probe.onload = () => { el.style.backgroundImage = `url(${tries[i]})`; };
  probe.onerror = () => { i++; if (i < tries.length) probe.src = tries[i]; };
  probe.src = tries[0];
}
document.querySelectorAll('[data-bg]').forEach(loadBg);
fillAssets();

/* ============ 효과음 (sfx 폴더) ============ */
const SFX_FILES = {
  click:'click.wav', start:'start.mp3', next:'next.mp3',
  found:'found.wav', miss:'miss.mp3', hint:'hint.mp3', tick:'tick.mp3',
  clear:'clear.wav', perfect:'perfect.mp3', timeup:'timeup.mp3', villainLaugh:'villain_laugh.mp3',
  tada:'result_tada.wav', cheer:'result_cheer.mp3', tryAgain:'result_try.mp3'
};
const SFX_VOL = { click:.5, start:.6, next:.45, found:.7, miss:.55, hint:.6, tick:.45, clear:.6, perfect:.6, timeup:.45, villainLaugh:.55, tada:.6, cheer:.45, tryAgain:.6 };
const sfxBank = {};
for (const [k, f] of Object.entries(SFX_FILES)){ const a = new Audio(`sfx/${f}`); a.preload = 'auto'; sfxBank[k] = a; }
let muted = localStorage.getItem('sfxMuted') === '1';
let sfxPending = [];
const sfxLive = new Set();
function sfxCancel(){ sfxPending.forEach(clearTimeout); sfxPending = []; }
function sfxStopAll(){ sfxCancel(); sfxLive.forEach(a => a.pause()); sfxLive.clear(); }
function sfx(name, {delay = 0, maxMs = 0} = {}){
  if (muted || !sfxBank[name]) return null;
  const a = sfxBank[name].cloneNode(); a.volume = SFX_VOL[name] ?? .6;
  const play = () => {
    if (muted) return;
    sfxLive.add(a); a.onended = () => sfxLive.delete(a);
    a.play().catch(() => {});
    if (maxMs){ // 긴 소리는 maxMs 뒤에 부드럽게 줄이며 멈춤
      setTimeout(() => { const t = setInterval(() => { a.volume = Math.max(0, a.volume - .05); if (a.volume <= 0){ a.pause(); sfxLive.delete(a); clearInterval(t); } }, 50); }, maxMs);
    }
  };
  if (delay) sfxPending.push(setTimeout(play, delay)); else play();
  return a;
}
function setMute(m){
  muted = m; localStorage.setItem('sfxMuted', m ? '1' : '0');
  $('muteBtn').textContent = m ? '🔇' : '🔊'; $('muteBtn').title = m ? '효과음 켜기' : '효과음 끄기';
  if (m) sfxStopAll();
}
/* ============ 배경음악 (bgm 폴더 · CC0, MintoDog / OpenGameArt) ============ */
const BGM_FILES = { title: 'bgm/title.mp3', game: 'bgm/ingame.mp3' };
const BGM_VOL = { title: .28, game: .2 };
const bgmEls = {};
let bgmOff = localStorage.getItem('bgmOff') === '1', bgmWant = null, bgmCur = null;
function bgmEl(k){
  if (!bgmEls[k]){ const a = new Audio(BGM_FILES[k]); a.loop = true; a.volume = BGM_VOL[k]; bgmEls[k] = a; }
  return bgmEls[k];
}
function bgmSync(){
  for (const [k, a] of Object.entries(bgmEls)) if (bgmOff || k !== bgmWant) a.pause();
  if (bgmOff || !bgmWant) return;
  const a = bgmEl(bgmWant);
  if (bgmCur !== bgmWant){ a.currentTime = 0; bgmCur = bgmWant; }
  if (a.paused) a.play().catch(() => {}); // 첫 클릭 전에는 브라우저가 막음 → 아래 첫 입력 때 다시 시도
}
function bgm(k){ bgmWant = k; bgmSync(); }
function setBgmOff(off){
  bgmOff = off; localStorage.setItem('bgmOff', off ? '1' : '0');
  const b = $('bgmBtn'); if (!b) return;
  b.classList.toggle('off', off); b.title = off ? '배경음악 켜기' : '배경음악 끄기';
  bgmSync();
}
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, bgmSync, {once: true, capture: true}));

function buzz(pattern){ if (MODE === 'mobile' && !muted && navigator.vibrate) navigator.vibrate(pattern); }

/* ============ 게임 상태 ============ */
const TOTAL = STAGES.reduce((n, s) => n + s.traps.length, 0);
const HINTS = 3, PENALTY = 3;
let si = 0, totalFound = 0, hintsLeft = HINTS, found = new Set(), foundLog = new Set();
let playing = false, endAt = 0, timerId = 0, tickAudio = null, fakeTimerId = 0;

function show(id){
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  document.body.dataset.screen = id;
  window.scrollTo(0, 0);
}
function setSlot(slotId, name, cls, label, round = false){
  const slot = $(slotId); if (!slot) return;
  slot.innerHTML = ''; slot.appendChild(assetEl(name, cls, label, round));
}
function say(text, face){
  $('bubble').textContent = text;
  if (face) setSlot('guideSlot', face, 'guide-img', '안내 캐릭터');
}
function stageTraps(){ return STAGES[si].traps; }
function trapEls(i){ return $('mock').querySelectorAll(`.trap[data-t="${i}"]`); }

function updateHud(){
  const st = STAGES[si], n = st.traps.length;
  $('stageNo').textContent = `${si + 1} / ${STAGES.length}`;
  $('foundCount').textContent = `${found.size} / ${n}`;
  $('score').textContent = `찾은 함정 ${totalFound}`;
  $('hintBtn').querySelector('b').textContent = hintsLeft;
  $('hintBtn').disabled = !playing || hintsLeft <= 0;
  const dots = $('dots'); dots.innerHTML = '';
  for (let i = 0; i < n; i++) dots.insertAdjacentHTML('beforeend', `<i class="${i < found.size ? 'on' : ''}"></i>`);
}
function updateTimer(){
  const st = STAGES[si];
  const left = Math.max(0, (endAt - performance.now()) / 1000);
  $('timeText').textContent = Math.ceil(left);
  $('timeBar').style.width = `${left / st.time * 100}%`;
  const hurry = left <= 10;
  $('timer').classList.toggle('hurry', hurry);
  if (hurry && !tickAudio && playing) tickAudio = sfx('tick');
  if (left <= 0 && playing) endStage(false);
}

/* ============ 스테이지 ============ */
function renderStage(){
  const st = STAGES[si];
  sfxStopAll(); tickAudio = null; playing = false; clearInterval(timerId);
  found = new Set();
  document.body.classList.remove('stage-over');
  $('game').classList.remove('over');
  $('stageName').textContent = st.name;
  $('mission').textContent = st.mission;
  $('mock').innerHTML = st.mock;
  $('mock').querySelectorAll('.trap').forEach(el => { el.dataset.n = +el.dataset.t + 1; });
  $('foundList').innerHTML = '';
  $('summary').classList.remove('on');
  endAt = performance.now() + st.time * 1000;
  updateTimer(); updateHud();
  say('어디에 함정이 숨어 있을까? 수상한 곳을 콕 눌러 봐요!', 'char_guide_thinking');
  // 스테이지 소개 카드
  $('introNo').textContent = `STAGE ${si + 1}`;
  $('introName').textContent = st.name;
  $('introMission').textContent = st.mission;
  setSlot('introIcon', `${st.icon}|icon_step2_check`, 'intro-icon', st.name, true);
  $('intro').classList.add('on');
  startFakeTimer();
}
function beginStage(){
  if (!$('intro').classList.contains('on')) return;
  $('intro').classList.remove('on');
  sfx('click');
  playing = true;
  endAt = performance.now() + STAGES[si].time * 1000;
  timerId = setInterval(updateTimer, 100);
  updateHud();
}
function startFakeTimer(){ // 문제 화면 속 가짜 마감 타이머: 0이 되면 다시 10분으로 돌아감
  clearInterval(fakeTimerId);
  let s = 597;
  fakeTimerId = setInterval(() => {
    const b = document.querySelector('#mock .fake-timer b'); if (!b) return;
    s = s <= 0 ? 599 : s - 1;
    b.textContent = `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }, 1000);
}

function markMiss(e, msg){
  endAt -= PENALTY * 1000;
  sfx('miss'); buzz([70, 50, 70]);
  const wrap = $('mockWrap'), r = wrap.getBoundingClientRect(), k = r.width / wrap.offsetWidth || 1;
  const x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
  const m = document.createElement('div'); m.className = 'miss-x';
  m.style.left = x + 'px'; m.style.top = y + 'px';
  m.innerHTML = `<b>✕</b><span>-${PENALTY}초</span>`;
  wrap.appendChild(m); setTimeout(() => m.remove(), 900);
  toast(msg, 'miss');
  updateTimer();
}

function onMockTap(e){
  if (!playing) return;
  const t = e.target.closest('.trap');
  if (t && $('mock').contains(t)){
    const i = +t.dataset.t;
    if (found.has(i)){ toast(`이미 찾은 함정이에요: ${stageTraps()[i].name}`, 'info'); return; }
    return foundTrap(i);
  }
  const ok = e.target.closest('[data-ok]');
  if (ok && $('mock').contains(ok)) return markMiss(e, `여긴 괜찮아요. ${ok.dataset.ok}`);
  markMiss(e, '여긴 함정이 아니에요. 다시 찾아봐요!');
}

function foundTrap(i){
  found.add(i); totalFound++; foundLog.add(si + '-' + i);
  const tr = stageTraps()[i];
  trapEls(i).forEach(el => { el.classList.remove('hinted'); el.classList.add('found'); });
  sfx('found'); buzz(35);
  $('foundList').prepend(addCard(i, true, true));
  toast(`<b>찾았다! ${tr.name}</b>${tr.why}`, 'found');
  const left = stageTraps().length - found.size;
  say(left ? `좋아요! ‘${tr.name}’ 발견! 함정이 ${left}개 더 있어요.` : '전부 찾았어요! 대단해요!', 'char_guide_point|char_guide_happy');
  updateHud();
  if (!left) setTimeout(() => endStage(true), 700);
}

function addCard(i, ok, animate){
  const tr = stageTraps()[i];
  const li = document.createElement('li');
  li.className = 'tcard ' + (ok ? 'ok' : 'missed') + (animate ? ' pop' : '');
  li.innerHTML = `<span class="no">${i + 1}</span><div><b>${tr.name}${ok ? '' : ' <em>못 찾음</em>'}</b><p>${tr.why}</p></div>`;
  return li;
}

function useHint(){
  if (!playing || hintsLeft <= 0) return;
  const i = stageTraps().findIndex((_, k) => !found.has(k));
  if (i < 0) return;
  hintsLeft--; sfx('hint');
  const els = trapEls(i);
  els.forEach(el => { el.classList.remove('hinted'); void el.offsetWidth; el.classList.add('hinted'); });
  if (els[0]) els[0].scrollIntoView({behavior:'smooth', block:'center'});
  setTimeout(() => els.forEach(el => el.classList.remove('hinted')), 2600);
  say('반짝이는 곳을 잘 살펴봐요! 돋보기 힌트는 아껴 써요.', 'char_owl_happy');
  updateHud();
}

function endStage(all){
  if (!playing) return;
  playing = false; clearInterval(timerId);
  if (tickAudio){ tickAudio.pause(); tickAudio = null; }
  $('hintBtn').disabled = true;
  clearTimeout(toastT); $('toast').classList.remove('on');
  document.body.classList.add('stage-over');
  $('game').classList.add('over');
  const traps = stageTraps();
  traps.forEach((_, i) => { if (!found.has(i)) trapEls(i).forEach(el => el.classList.add('missed')); });
  const left = Math.max(0, Math.ceil((endAt - performance.now()) / 1000));
  if (all){ sfx(left >= 20 ? 'perfect' : 'clear'); buzz([50, 40, 90]); }
  else { sfx('timeup', {maxMs: 1400}); sfx('villainLaugh', {delay: 1100}); buzz([200]); }
  // 정리 카드
  $('sumHead').innerHTML = all
    ? `<span class="sum-title ok">완벽해요!</span><span class="sum-sub">함정 ${traps.length}개를 모두 찾았어요 · 남은 시간 ${left}초</span>`
    : `<span class="sum-title bad">시간 종료!</span><span class="sum-sub">${traps.length}개 중 ${found.size}개를 찾았어요. 놓친 함정은 점선으로 보여요.</span>`;
  setSlot('sumChar', all ? 'char_guide_happy' : 'char_villain_trap|char_villain_default', 'sum-char', all ? '안내 캐릭터 (기쁨)' : '사기꾼 고양이');
  const list = $('sumList'); list.innerHTML = '';
  traps.forEach((_, i) => list.appendChild(addCard(i, found.has(i), false)));
  $('nextBtn').innerHTML = (si === STAGES.length - 1 ? '결과 보기' : '다음 스테이지') + (MODE === 'pc' ? ' <kbd>Enter</kbd>' : '');
  say(all ? '이 화면의 함정은 모두 잡았어요!' : '놓친 함정을 같이 확인해 봐요.', all ? 'char_guide_happy' : 'char_guide_warning');
  setTimeout(() => { $('summary').classList.add('on'); $('summary').scrollTop = 0; }, all ? 300 : 900);
}

function nextStage(){
  if (!$('summary').classList.contains('on')) return;
  if (si < STAGES.length - 1){ si++; sfx('next'); renderStage(); window.scrollTo({top:0}); }
  else finish();
}

/* ============ 알림 토스트 ============ */
let toastT = 0;
function toast(html, kind){
  const el = $('toast');
  el.className = 'toast on ' + kind;
  el.innerHTML = html;
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('on'), kind === 'found' ? 3600 : 2200);
}

/* ============ 결과 ============ */
function finish(){
  sfxStopAll(); clearInterval(fakeTimerId);
  const ratio = totalFound / TOTAL;
  let badge, name, msg;
  if (ratio >= .88){ badge = 'badge_gold'; name = '함정 사냥 마스터'; msg = '숨은 함정을 거의 다 찾아냈어요! 이제 어떤 쇼핑 화면도 꼼꼼히 볼 수 있겠죠? 가족과 친구에게도 알려 주세요.'; }
  else if (ratio >= .6){ badge = 'badge_silver'; name = '눈썰미 탐정'; msg = '잘했어요! 놓친 함정 유형을 한 번 더 확인하면 완벽해요.'; }
  else { badge = 'badge_bronze'; name = '견습 탐정'; msg = '함정은 눈에 잘 안 띄게 숨어 있어요. 아래 수칙을 기억하고 다시 도전해 봐요!'; }
  setSlot('badgeSlot', badge, 'badge', '결과 배지', true);
  $('rankName').textContent = name;
  $('finalScore').innerHTML = `${totalFound}<small> / ${TOTAL}</small>`;
  $('rankMsg').textContent = msg;
  const rules = $('rules'); rules.innerHTML = '';
  RULES.forEach(r => {
    const d = document.createElement('div');
    d.appendChild(assetEl(r.icon, '', r.t, true));
    d.insertAdjacentHTML('beforeend', `<b>${r.t}</b><span>${r.d}</span>`);
    rules.appendChild(d);
  });
  const dex = $('dex'); if (dex){ dex.innerHTML = '';
    STAGES.forEach((st, s) => st.traps.forEach((t, i) => dex.insertAdjacentHTML('beforeend', `<span class="${foundLog.has(s + '-' + i) ? 'on' : ''}">${t.name}</span>`)));
  }
  show('result');
  bgm(null); setTimeout(() => { if ($('result').classList.contains('on')) bgm('title'); }, ratio >= .88 ? 5200 : 2600);
  if (ratio >= .88){ sfx('tada'); sfx('cheer', {delay: 700, maxMs: 4500}); buzz([60, 40, 60, 40, 120]); }
  else if (ratio >= .6) sfx('tada');
  else sfx('tryAgain');
}

function start(){
  si = 0; totalFound = 0; hintsLeft = HINTS; foundLog = new Set();
  sfx('start'); show('game'); renderStage(); bgm('game');
}
function home(){ sfxStopAll(); playing = false; clearInterval(timerId); clearInterval(fakeTimerId); sfx('click'); show('title'); bgm('title'); }

$('startBtn').onclick = start;
$('retryBtn').onclick = start;
$('homeBtn').onclick = home;
$('quitBtn').onclick = home;
$('introGo').onclick = beginStage;
$('hintBtn').onclick = useHint;
$('nextBtn').onclick = nextStage;
$('mock').addEventListener('click', onMockTap);
$('muteBtn').onclick = () => { setMute(!muted); sfx('click'); };
setMute(muted);
if ($('bgmBtn')) $('bgmBtn').onclick = () => { setBgmOff(!bgmOff); sfx('click'); };
setBgmOff(bgmOff); bgm('title');
document.body.dataset.screen = 'title';
document.addEventListener('keydown', e => {
  const k = e.key;
  if ($('title').classList.contains('on')){ if (k === 'Enter' || k === ' '){ e.preventDefault(); start(); } return; }
  if (!$('game').classList.contains('on')) return;
  if (k === 'Enter' || k === ' '){
    if ($('intro').classList.contains('on')){ e.preventDefault(); beginStage(); }
    else if ($('summary').classList.contains('on')){ e.preventDefault(); nextStage(); }
  } else if (k === 'h' || k === 'H' || k === 'ㅗ') useHint();
});
