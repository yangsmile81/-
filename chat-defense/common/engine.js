/* 「사기 채팅을 막아라!」 게임 엔진 — PC·모바일 공통
   body[data-mode="pc" | "mobile"] 로 버전을 구분합니다. */
const MODE = document.body.dataset.mode || 'pc';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ============ 그림: assets → 2번 게임 → 1번 게임 그림 순서로 찾고, 없으면 자리표시
   이름에 '|'를 넣으면 앞 이름이 없을 때 뒤 이름을 씀 */
const ASSET_DIRS = ['assets/', '../find-the-trap/assets/', '../real-or-fake/assets/'];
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
function setSlot(id, names, cls, label, round){ const el = $(id); if (!el) return; el.innerHTML = ''; el.appendChild(assetEl(names, cls, label, round)); }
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
  click:'click.wav', start:'start.mp3', next:'next.mp3', msgIn:'msg_in.mp3', msgOut:'msg_out.mp3',
  ok:'found.wav', bad:'miss.mp3', clear:'clear.wav', perfect:'perfect.mp3', villainLaugh:'villain_laugh.mp3',
  tada:'result_tada.wav', cheer:'result_cheer.mp3', tryAgain:'result_try.mp3'
};
const SFX_VOL = { click:.5, start:.6, next:.45, msgIn:.45, msgOut:.35, ok:.7, bad:.55, clear:.6, perfect:.6, villainLaugh:.5, tada:.6, cheer:.45, tryAgain:.6 };
const sfxBank = {};
for (const [k, f] of Object.entries(SFX_FILES)){ const a = new Audio(`sfx/${f}`); a.preload = 'auto'; sfxBank[k] = a; }
let muted = localStorage.getItem('sfxMuted') === '1';
let sfxPending = [];
const sfxLive = new Set();
function sfxStopAll(){ sfxPending.forEach(clearTimeout); sfxPending = []; sfxLive.forEach(a => a.pause()); sfxLive.clear(); }
function sfx(name, {delay = 0, maxMs = 0} = {}){
  if (muted || !sfxBank[name]) return null;
  const a = sfxBank[name].cloneNode(); a.volume = SFX_VOL[name] ?? .6;
  const play = () => {
    if (muted) return;
    sfxLive.add(a); a.onended = () => sfxLive.delete(a);
    a.play().catch(() => {});
    if (maxMs) setTimeout(() => { const t = setInterval(() => { a.volume = Math.max(0, a.volume - .05); if (a.volume <= 0){ a.pause(); sfxLive.delete(a); clearInterval(t); } }, 50); }, maxMs);
  };
  if (delay) sfxPending.push(setTimeout(play, delay)); else play();
  return a;
}
function setMute(m){
  muted = m; localStorage.setItem('sfxMuted', m ? '1' : '0');
  $('muteBtn').textContent = m ? '🔇' : '🔊'; $('muteBtn').title = m ? '효과음 켜기' : '효과음 끄기';
  if (m) sfxStopAll();
}
function buzz(pattern){ if (MODE === 'mobile' && !muted && navigator.vibrate) navigator.vibrate(pattern); }

/* ============ 배경음악 (2번 게임 bgm 폴더를 같이 씀 · CC0, MintoDog / OpenGameArt) ============ */
const BGM_FILES = { title: '../find-the-trap/bgm/title.mp3', game: '../find-the-trap/bgm/ingame.mp3' };
const BGM_VOL = { title: .28, game: .18 };
const bgmEls = {};
let bgmOff = localStorage.getItem('bgmOff') === '1', bgmWant = null, bgmCur = null;
function bgmEl(k){ if (!bgmEls[k]){ const a = new Audio(BGM_FILES[k]); a.loop = true; a.volume = BGM_VOL[k]; bgmEls[k] = a; } return bgmEls[k]; }
function bgmSync(){
  for (const [k, a] of Object.entries(bgmEls)) if (bgmOff || k !== bgmWant) a.pause();
  if (bgmOff || !bgmWant) return;
  const a = bgmEl(bgmWant);
  if (bgmCur !== bgmWant){ a.currentTime = 0; bgmCur = bgmWant; }
  if (a.paused) a.play().catch(() => {});
}
function bgm(k){ bgmWant = k; bgmSync(); }
function setBgmOff(off){
  bgmOff = off; localStorage.setItem('bgmOff', off ? '1' : '0');
  const b = $('bgmBtn'); if (b){ b.classList.toggle('off', off); b.title = off ? '배경음악 켜기' : '배경음악 끄기'; }
  bgmSync();
}
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, bgmSync, {once: true, capture: true}));

/* ============ 게임 상태 ============ */
const TOTAL = EPISODES.reduce((n, e) => n + e.steps.length, 0);
const SHIELDS = 3;
let ei = 0, sti = 0, prevOk = true, okCount = 0, epBad = 0, epLog = [], allLog = new Map();
let phase = 'idle';      // idle | playing | choose | feedback | summary
let run = 0;             // 진행 번호: 처음으로/다시 시작하면 늘려서 남은 예약 작업을 무시
let fast = false;        // 채팅 화면을 누르면 남은 메시지를 빨리 보여줌
let lastSide = '';
function setPhase(p){ phase = p; document.body.dataset.phase = p; }
let curChoices = [], lastChoice = null;

function show(id){
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  document.body.dataset.screen = id;
}
function say(text, ch){ if ($('bubble')) $('bubble').textContent = text; if (ch) setSlot('guideSlot', ch, 'guide-img', '안내 캐릭터'); }
function scrollChat(){ const c = $('chat'); requestAnimationFrame(() => { c.scrollTop = c.scrollHeight; }); }
const wait = (ms) => new Promise(r => setTimeout(r, ms));

/* ---------- 메시지 그리기 ---------- */
function bubbleHtml(m){
  if (typeof m === 'string') return `<div class="b">${esc(m)}</div>`;
  if (m.link) return `<div class="b card"><div class="c-top"><b>🔗 ${esc(m.link.t)}</b><span class="u">${esc(m.link.u)}</span><span class="c-sub">${esc(m.link.d)}</span></div></div>`;
  if (m.acc)  return `<div class="b card"><div class="c-row"><span class="c-ico">🏦</span><div><b style="font-size:13px;color:#6b7280">입금 계좌</b><div style="font-size:14px;font-weight:800">${esc(m.acc)}</div></div></div></div>`;
  if (m.img)  return `<div class="b card"><div class="c-img">${esc(m.img)}</div>${m.sub ? `<div class="c-top">${esc(m.sub)}</div>` : ''}</div>`;
  if (m.file) return `<div class="b card"><div class="c-row"><span class="c-ico">📎</span><div><b style="font-size:14px">${esc(m.file)}</b><span class="c-sub">${esc(m.size || '')} · 설치 파일</span></div></div><span class="c-btn">내려받기</span></div>`;
  if (m.mail) return `<div class="b card mail"><div class="c-top"><span class="c-from">보낸 사람: ${esc(m.mail.from)}</span><b style="margin-top:4px">✉️ ${esc(m.mail.t)}</b><span style="display:block;font-size:13px;margin-top:4px">${esc(m.mail.b)}</span></div><span class="c-btn">${esc(m.mail.btn)}</span></div>`;
  return '';
}
function addThem(m){
  const c = $('chat');
  if (m && m.sys){ c.insertAdjacentHTML('beforeend', `<div class="sysline">${esc(m.sys)}</div>`); lastSide = 'sys'; return; }
  const ep = EPISODES[ei];
  const hide = lastSide === 'them' ? ' hide' : '';
  c.insertAdjacentHTML('beforeend', `<div class="msg them"><span class="av${hide}">${ep.avatar}</span>${bubbleHtml(m)}</div>`);
  lastSide = 'them';
}
function addMe(choice, ok){
  const c = $('chat'); const mark = ok ? ' good' : ' bad';
  if (choice.act) c.insertAdjacentHTML('beforeend', `<div class="act${mark}">${esc(choice.act)}</div>`);
  else c.insertAdjacentHTML('beforeend', `<div class="msg me${mark}">${bubbleHtml(choice.say)}</div>`);
  lastSide = 'me';
}
function typingOn(){
  const ep = EPISODES[ei];
  $('chat').insertAdjacentHTML('beforeend', `<div class="typing" id="typing"><span class="av">${ep.avatar}</span><span class="dots3"><i></i><i></i><i></i></span></div>`);
  scrollChat();
}
function typingOff(){ const t = $('typing'); if (t) t.remove(); }

/* 상대 메시지를 하나씩 '입력 중…' 뒤에 보여줌 */
async function playThem(list){
  const my = run;
  for (const m of list){
    const len = typeof m === 'string' ? m.length : 40;
    typingOn();
    await wait(fast ? 150 : Math.min(1500, 520 + len * 16));
    if (my !== run) return false;
    typingOff(); addThem(m); sfx('msgIn'); scrollChat();
    await wait(fast ? 80 : 260);
    if (my !== run) return false;
  }
  return true;
}

/* ============ 진행 ============ */
function renderEpisode(){
  const ep = EPISODES[ei];
  run++; fast = false; setPhase('idle');
  sti = 0; prevOk = true; epBad = 0; epLog = []; lastSide = '';
  $('epNo').textContent = `${ei + 1} / ${EPISODES.length}`;
  $('epName').textContent = ep.name;
  $('appName').textContent = ep.app;
  $('whoName').textContent = ep.who;
  $('whoSub').textContent = ep.whoSub;
  $('whoAv').textContent = ep.avatar;
  $('chatApp').classList.toggle('sms', ep.kind === 'sms');
  $('chat').innerHTML = `<div class="sysline">${ep.kind === 'sms' ? '오늘' : '처음 대화하는 상대입니다'}</div>`;
  $('choices').hidden = true; $('choices').innerHTML = '';
  $('fb').hidden = true;
  $('summary').classList.remove('on');
  document.body.classList.remove('ep-over');
  updateHud();
  say('대화를 잘 읽고, 수상한 신호가 보이면 안전한 답장을 골라요!', 'char_guide_thinking');
  $('introNo').textContent = `대화 ${ei + 1}`;
  $('introName').textContent = ep.name;
  $('introApp').innerHTML = `<span>${ep.avatar}</span>${esc(ep.app)} · ${esc(ep.who)}`;
  $('introMission').textContent = ep.mission;
  setSlot('introIcon', ep.icon, 'intro-icon', ep.name, true);
  $('intro').classList.add('on');
}
function updateHud(){
  const sh = $('shield'); sh.innerHTML = '';
  for (let i = 0; i < SHIELDS; i++){ const el = document.createElement('i'); if (i < epBad) el.className = 'broken'; sh.appendChild(el); }
  $('score').textContent = `막은 사기 ${okCount}`;
  if ($('stepNo')) $('stepNo').textContent = `${Math.min(sti + 1, EPISODES[ei].steps.length)} / ${EPISODES[ei].steps.length}`;
}
function beginEpisode(){
  if (!$('intro').classList.contains('on')) return;
  $('intro').classList.remove('on'); sfx('click');
  runStep();
}
async function runStep(){
  const step = EPISODES[ei].steps[sti];
  setPhase('playing'); fast = false; updateHud();
  const list = (sti > 0 && !prevOk && step.themBad) ? step.themBad : step.them;
  const okDone = await playThem(list);
  if (!okDone) return;
  showChoices();
}
function showChoices(){
  const step = EPISODES[ei].steps[sti];
  curChoices = step.choices.map(c => c).sort(() => Math.random() - .5);
  const box = $('choices'); box.innerHTML = '';
  if ($('choicesHead')) box.insertAdjacentHTML('beforeend', `<div class="choices-head">💬 어떻게 답할까요?</div>`);
  curChoices.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'choice';
    b.innerHTML = `<span class="k">${i + 1}</span><span class="${c.act ? 't-act' : ''}">${esc(c.act || c.say)}</span>`;
    b.onclick = () => choose(i);
    box.appendChild(b);
  });
  box.hidden = false; setPhase('choose');
  say('수상한 신호가 있나요? 안전한 답을 골라 봐요.', 'char_guide_thinking');
  scrollChat();
  if (MODE === 'mobile') setTimeout(scrollChat, 350);
}
async function choose(i){
  if (phase !== 'choose') return;
  const c = curChoices[i]; if (!c) return;
  setPhase('feedback-wait'); lastChoice = c;
  $('choices').hidden = true;
  addMe(c, c.ok); sfx(c.act ? 'click' : 'msgOut'); scrollChat();
  const step = EPISODES[ei].steps[sti];
  epLog.push(c.ok); allLog.set(`${ei}-${sti}`, c.ok);
  if (c.ok){ okCount++; sfx('ok', {delay: 250}); buzz(30); }
  else { epBad++; sfx('bad', {delay: 250}); buzz([70, 50, 70]); }
  updateHud();
  if (!c.ok){ const s = $('shield').children[epBad - 1]; if (s) s.classList.add('hit'); }
  const my = run;
  await wait(500); if (my !== run) return;
  if (c.r && c.r.length){ const done = await playThem(c.r); if (!done) return; }
  showFeedback(step, c);
}
function showFeedback(step, c){
  const fb = $('fb'); const okC = step.choices.find(x => x.ok);
  const last = sti === EPISODES[ei].steps.length - 1;
  fb.className = 'fb ' + (c.ok ? 'good' : 'bad');
  $('fbChar').innerHTML = ''; $('fbChar').appendChild(assetEl(c.ok ? 'char_guide_point|char_guide_happy' : 'char_guide_warning', 'fb-char', '안내 캐릭터'));
  $('fbTitle').textContent = c.ok ? '안전하게 막았어요!' : '위험해요!';
  $('fbCoach').textContent = c.c;
  $('fbFlag').textContent = '🚩 사기 신호: ' + step.flag;
  $('fbWhy').textContent = step.why;
  $('fbSafe').hidden = c.ok;
  if (!c.ok) $('fbSafe').innerHTML = `<b>안전한 답</b> · ${esc(okC.act || okC.say)}`;
  $('fbBtn').innerHTML = (last ? '대화 정리 보기' : '다음 메시지 보기') + (MODE === 'pc' ? ' <kbd>Enter</kbd>' : '');
  fb.hidden = false; setPhase('feedback');
  say(c.ok ? '좋아요! 이렇게 막는 거예요.' : '괜찮아요, 어떤 신호였는지 같이 볼까요?', c.ok ? 'char_guide_point|char_guide_happy' : 'char_guide_warning');
  if (MODE === 'mobile'){ fb.scrollTop = 0; }
}
function fbNext(){
  if (phase !== 'feedback') return;
  $('fb').hidden = true; sfx('click');
  prevOk = lastChoice ? lastChoice.ok : true;
  sti++;
  if (sti < EPISODES[ei].steps.length) runStep();
  else endEpisode();
}
function endEpisode(){
  setPhase('summary'); document.body.classList.add('ep-over');
  const ep = EPISODES[ei];
  let head;
  if (epBad === 0){ head = `<span class="sum-title ok">사기 차단 성공!</span><span class="sum-sub">사기 신호 ${ep.steps.length}개를 모두 알아채고 막았어요.</span>`; sfx('perfect'); }
  else if (epBad === 1){ head = `<span class="sum-title mid">아슬아슬 방어!</span><span class="sum-sub">${ep.steps.length}번 중 ${ep.steps.length - 1}번 막았어요. 놓친 신호를 확인해요.</span>`; sfx('clear'); }
  else { head = `<span class="sum-title bad">사기 피해 발생!</span><span class="sum-sub">${ep.steps.length}번 중 ${ep.steps.length - epBad}번 막았어요. 아래 신호를 꼭 기억해요.</span>`; sfx('villainLaugh', {delay: 200}); }
  $('sumHead').innerHTML = head;
  setSlot('sumChar', epBad === 0 ? 'char_guide_happy' : epBad === 1 ? 'char_guide_warning' : 'char_villain_trap|char_villain_default', 'sum-char', epBad >= 2 ? '사기꾼 고양이' : '안내 캐릭터');
  const list = $('sumList'); list.innerHTML = '';
  ep.steps.forEach((st, i) => {
    const ok = epLog[i];
    list.insertAdjacentHTML('beforeend', `<li class="tcard${ok ? '' : ' missed'}"><span class="no">${ok ? '✓' : '!'}</span><div><b>${esc(st.flag)}<em>${ok ? '막음' : '놓침'}</em></b><p>${esc(st.why)}</p></div></li>`);
  });
  $('nextBtn').innerHTML = (ei === EPISODES.length - 1 ? '결과 보기' : '다음 대화') + (MODE === 'pc' ? ' <kbd>Enter</kbd>' : '');
  say(epBad === 0 ? '완벽해요! 다음 대화도 이렇게!' : '놓친 신호를 같이 정리해 봐요.', epBad === 0 ? 'char_guide_happy' : 'char_guide_warning');
  setTimeout(() => { if (phase === 'summary'){ $('summary').classList.add('on'); $('summary').scrollTop = 0; } }, 700);
}
function nextEpisode(){
  if (!$('summary').classList.contains('on')) return;
  if (ei < EPISODES.length - 1){ ei++; sfx('next'); renderEpisode(); window.scrollTo({top:0}); }
  else finish();
}

/* ============ 결과 ============ */
function finish(){
  run++; sfxStopAll(); setPhase('idle');
  const ratio = okCount / TOTAL;
  let badge, name, msg;
  if (ratio >= .87){ badge = 'badge_gold'; name = '사기 채팅 철벽 수비수'; msg = '거의 모든 사기 신호를 알아챘어요! 어떤 메시지가 와도 침착하게 막을 수 있겠죠? 가족과 친구에게도 알려 주세요.'; }
  else if (ratio >= .6){ badge = 'badge_silver'; name = '든든한 방어 탐정'; msg = '잘했어요! 놓친 사기 신호만 한 번 더 기억하면 완벽해요.'; }
  else { badge = 'badge_bronze'; name = '수습 방어 탐정'; msg = '사기꾼은 친절하고 급하게 다가와요. 아래 습관을 기억하고 다시 도전해 봐요!'; }
  setSlot('badgeSlot', badge, 'badge', '결과 배지', true);
  $('rankName').textContent = name;
  $('finalScore').innerHTML = `${okCount}<small> / ${TOTAL}</small>`;
  $('rankMsg').textContent = msg;
  const rules = $('rules'); rules.innerHTML = '';
  RULES.forEach(r => {
    const d = document.createElement('div');
    d.appendChild(assetEl(r.icon, '', r.t, true));
    d.insertAdjacentHTML('beforeend', `<b>${esc(r.t)}</b><span>${esc(r.d)}</span>`);
    rules.appendChild(d);
  });
  const dex = $('dex'); dex.innerHTML = '';
  EPISODES.forEach((ep, e) => ep.steps.forEach((st, s) => dex.insertAdjacentHTML('beforeend', `<span class="${allLog.get(e + '-' + s) ? 'on' : ''}">${esc(st.flag)}</span>`)));
  show('result');
  bgm(null); setTimeout(() => { if ($('result').classList.contains('on')) bgm('title'); }, ratio >= .87 ? 5200 : 2600);
  if (ratio >= .87){ sfx('tada'); sfx('cheer', {delay: 700, maxMs: 4500}); buzz([60, 40, 60, 40, 120]); }
  else if (ratio >= .6) sfx('tada');
  else sfx('tryAgain');
}

function start(){
  ei = 0; okCount = 0; allLog = new Map();
  sfx('start'); show('game'); renderEpisode(); bgm('game');
}
function home(){ run++; sfxStopAll(); setPhase('idle'); sfx('click'); show('title'); bgm('title'); }

$('startBtn').onclick = start;
$('retryBtn').onclick = start;
$('homeBtn').onclick = home;
$('quitBtn').onclick = home;
$('introGo').onclick = beginEpisode;
$('fbBtn').onclick = fbNext;
$('nextBtn').onclick = nextEpisode;
$('chat').addEventListener('click', () => { if (phase === 'playing') fast = true; });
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
    if ($('intro').classList.contains('on')){ e.preventDefault(); beginEpisode(); }
    else if (phase === 'feedback'){ e.preventDefault(); fbNext(); }
    else if ($('summary').classList.contains('on')){ e.preventDefault(); nextEpisode(); }
    else if (phase === 'playing'){ e.preventDefault(); fast = true; }
  }
  if (phase === 'choose' && /^[1-3]$/.test(k)) choose(+k - 1);
});
