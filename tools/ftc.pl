#!/usr/bin/perl
# 「저울의 품격」 공정위 기본 과정 — ftc/index.html
#   공정위 대외교육 공통 앞단 과목: ① 공정거래위원회 조직의 이해 ② 사건처리 절차 이해 ③ 조사방법의 이해(현장·서면·진술조사)
#   내용은 공정위 누리집·공정거래법 기준(2026-12 확인). 숫자를 바꿀 때는 법령 원문을 다시 확인할 것.
#   실행: github 폴더에서  perl tools/ftc.pl
use strict; use warnings;
sub spit { my ($f, $s) = @_; mkdir 'ftc' unless -d 'ftc'; open my $h, '>:raw', $f or die "$f: $!"; print $h $s; close $h; print "wrote $f\n" }

my @SEC = (
 ['ecommerce','전자상거래','🛒','전자상거래법','온라인 쇼핑·청약철회·중고거래 사기'],
 ['multilevel','다단계 판매','🔺','방문판매법','불법 다단계·판매원 부담·재고 철회'],
 ['franchise','가맹사업','🏪','가맹사업법','정보공개서·가맹금·창업 실무'],
 ['advertising','표시광고','📣','표시광고법','뒷광고·과장 광고·실증책임'],
 ['subcontract','하도급','🏗️','하도급법','서면 계약·대금 60일·기술자료'],
 ['darkpattern','다크패턴','🕳️','전자상거래법','숨은 갱신·해지 방해·총액 표시'],
 ['installment','할부거래','💳','할부거래법','할부 철회·항변권·상조 보상'],
);
my $secs = join '', map { my ($id, $nm, $ic, $law, $d) = @$_;
  qq{<a class="sc" href="../$id/"><img src="../world/art/poster_$id.jpg" alt="" loading="lazy"><span><i>$ic $law</i><b>$nm</b><small>$d</small></span></a>} } @SEC;

my $html = <<'H';
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0d0b14">
<title>공정위 기본 과정 — 조직·사건처리 절차·조사방법 | 저울의 품격</title>
<meta name="description" content="공정거래위원회는 어떤 조직이고, 사건은 어떻게 처리되며, 조사는 어떻게 하는지 — 모든 교육과정의 공통 기본 과목이에요.">
<style>
@font-face{font-family:'Yangjin';src:url('../real-or-fake/fonts/Yangjin.ttf') format('truetype');font-display:swap}
@font-face{font-family:'GmarketSans';src:url('../real-or-fake/fonts/GmarketSans-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
@font-face{font-family:'MaruBuri';src:url('../real-or-fake/fonts/MaruBuri-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
*{box-sizing:border-box}
:root{--gold:#e9c47c;--ink:#0d0b14;--card:#17131f;--line:rgba(255,255,255,.1);--sub:#b8b0c8;--c1:#1F3864;--c2:#4f7bd9}
html{background:var(--ink);scroll-behavior:smooth}
body{margin:0;font-family:"Malgun Gothic",sans-serif;color:#f1edf8;word-break:keep-all;line-height:1.7}
a{color:inherit}
.bar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:16px;padding:10px clamp(14px,4vw,40px);background:rgba(13,11,20,.9);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.brand{font-family:'Yangjin',sans-serif;font-size:19px;text-decoration:none;color:#fff;white-space:nowrap}
.brand em{font-style:normal;color:var(--gold)}
.bar nav{display:flex;gap:4px;margin-left:auto;overflow-x:auto}
.bar nav a{font-size:13.5px;text-decoration:none;padding:6px 11px;border-radius:99px;white-space:nowrap;color:var(--sub)}
.bar nav a:hover{color:#fff;background:rgba(255,255,255,.07)}
.hero{max-width:1100px;margin:0 auto;padding:clamp(34px,6vw,70px) clamp(16px,4vw,40px) 10px}
.hero small{color:var(--gold);letter-spacing:.25em;font-size:12px}
.hero h1{font-family:'MaruBuri',serif;font-size:clamp(30px,4.6vw,52px);line-height:1.25;margin:10px 0 14px}
.hero p{font-size:clamp(15px,1.5vw,18px);color:#ddd5ea;max-width:760px;margin:0}
.lessons{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:24px}
.lessons a{display:block;text-decoration:none;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px}
.lessons a:hover{border-color:rgba(233,196,124,.5)}
.lessons i{font-style:normal;font-size:12px;color:var(--gold)}
.lessons b{display:block;font-family:'GmarketSans',sans-serif;font-size:18px;color:#fff;margin:2px 0}
.lessons span{font-size:13.5px;color:var(--sub)}
.sec{max-width:1100px;margin:0 auto;padding:clamp(44px,6vw,80px) clamp(16px,4vw,40px) 0}
.sh{margin-bottom:20px}
.sh .tag{font-size:12px;letter-spacing:.25em;color:var(--gold)}
.sh h2{font-family:'MaruBuri',serif;font-size:clamp(25px,3.2vw,36px);margin:4px 0 6px;color:#fff}
.sh p{margin:0;color:var(--sub);max-width:780px}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px}
.card h3{margin:0 0 6px;font-size:17px;color:#fff;font-family:'GmarketSans',sans-serif}
.card p,.card li{font-size:14.5px;color:#d8d0e6}
.card p{margin:0}
.card ul{margin:6px 0 0;padding-left:18px}
.big{font-family:'MaruBuri',serif;font-size:40px;color:var(--gold);line-height:1.1}
/* 조직도 */
.org{display:grid;gap:10px;justify-items:center;margin:6px 0 18px}
.org .box{background:linear-gradient(135deg,var(--c1),var(--c2));border-radius:14px;padding:12px 20px;text-align:center;min-width:240px}
.org .box b{display:block;font-size:17px}
.org .box small{color:#dbe6ff;font-size:13px}
.org .row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.org .sub{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 16px;text-align:center}
.org .sub b{display:block;font-size:15px;color:#fff}
.org .sub small{font-size:12.5px;color:var(--sub)}
.org .ln{width:2px;height:16px;background:rgba(255,255,255,.25)}
/* 절차 */
.flow{list-style:none;margin:0;padding:0;display:grid;gap:10px;counter-reset:f}
.flow li{position:relative;display:grid;grid-template-columns:54px 1fr;gap:14px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px}
.flow li::before{counter-increment:f;content:counter(f);display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:linear-gradient(135deg,var(--c1),var(--c2));font:700 18px 'GmarketSans',sans-serif}
.flow li:not(:last-child)::after{content:"";position:absolute;left:39px;bottom:-11px;width:2px;height:12px;background:var(--gold)}
.flow b{display:block;font-size:17px;color:#fff}
.flow b em{font-style:normal;font-size:12px;color:#1a1206;background:var(--gold);border-radius:99px;padding:2px 8px;margin-left:6px;vertical-align:2px}
.flow p{margin:2px 0 0;font-size:14.5px;color:#d8d0e6}
.res{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}
.res div{border-radius:14px;padding:14px 16px;background:rgba(79,123,217,.12);border:1px solid rgba(79,123,217,.35)}
.res b{display:block;color:#fff}
.res span{font-size:14px;color:#d8d0e6}
.note{margin-top:14px;font-size:14px;color:#f3e6c8;background:rgba(233,196,124,.08);border:1px solid rgba(233,196,124,.3);border-radius:14px;padding:14px 16px}
.quiz{margin-top:16px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px}
.quiz h3{margin:0 0 10px;font-size:16px;color:var(--gold)}
.q{margin-bottom:12px}
.q p{margin:0 0 6px;color:#fff;font-size:15px}
.q button{font:inherit;font-size:14px;color:#fff;background:#221c2e;border:1px solid var(--line);border-radius:10px;padding:7px 14px;margin:0 6px 6px 0;cursor:pointer}
.q button.ok{background:#1f6f4a;border-color:#7ee2a8}
.q button.no{background:#7a2330;border-color:#f19aa6}
.q .ex{display:none;font-size:13.5px;color:#cfe9da;margin-top:2px}
.q.done .ex{display:block}
/* 섹션 */
.secs{display:grid;grid-template-columns:repeat(7,1fr);gap:10px}
.sc{position:relative;display:block;aspect-ratio:3/4.4;border-radius:14px;overflow:hidden;text-decoration:none}
.sc img{width:100%;height:100%;object-fit:cover;object-position:50% 28%;transition:transform .5s}
.sc:hover img{transform:scale(1.06)}
.sc::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.92),transparent 60%)}
.sc span{position:absolute;left:10px;right:8px;bottom:10px;z-index:2;line-height:1.3}
.sc i{font-style:normal;display:block;font-size:11px;color:var(--gold)}
.sc b{display:block;font-size:16px;color:#fff;margin:2px 0}
.sc small{font-size:11.5px;color:#d8d0e6}
.foot{margin:60px auto 0;padding:26px 16px 34px;border-top:1px solid var(--line);text-align:center;color:#9f95b8;font-size:13px}
@media(max-width:900px){.lessons,.cards,.res{grid-template-columns:1fr}.secs{grid-template-columns:repeat(4,1fr)}}
@media(max-width:560px){.secs{grid-template-columns:repeat(2,1fr)}.bar nav{display:none}}
</style>
</head>
<body>
<header class="bar"><a class="brand" href="../">저울<em>의</em> 품격</a><nav><a href="#org">1 조직</a><a href="#proc">2 사건처리 절차</a><a href="#inv">3 조사방법</a><a href="#secs">분야별 과정</a></nav></header>

<section class="hero">
  <small>공통 기본 과정</small>
  <h1>공정거래위원회,<br>어떻게 일하나요?</h1>
  <p>모든 분야 교육과정의 첫 세 과목이에요. 공정위가 어떤 조직인지, 신고한 사건이 어떤 길을 거쳐 결론이 나는지, 조사는 어떻게 하는지 알면 분야별 내용이 훨씬 쉽게 이해돼요.</p>
  <div class="lessons">
    <a href="#org"><i>과목 1 · 강의</i><b>공정위 조직의 이해</b><span>위원회·사무처·지방사무소와 소관 법률</span></a>
    <a href="#proc"><i>과목 2 · 강의</i><b>사건처리 절차 이해</b><span>신고부터 의결·불복까지 7단계</span></a>
    <a href="#inv"><i>과목 3 · 강의</i><b>조사방법의 이해</b><span>현장조사 · 서면조사 · 진술조사</span></a>
  </div>
</section>

<section class="sec" id="org">
  <div class="sh"><span class="tag">과목 1</span><h2>공정거래위원회 조직의 이해</h2><p>공정위는 국무총리 소속의 중앙행정기관이면서, 여러 위원이 함께 판단하는 <b>합의제 준사법기관</b>이에요. 조사하는 사람과 판단하는 사람이 나뉘어 있는 것이 핵심이에요.</p></div>
  <div class="org">
    <div class="box"><b>위원회 (위원 9명)</b><small>위원장 · 부위원장 · 상임위원 3명 · 비상임위원 4명</small></div>
    <div class="row"><div class="sub"><b>전원회의</b><small>위원 9명 · 중요한 사건과 규칙</small></div><div class="sub"><b>소회의</b><small>상임위원을 포함한 위원 3명 · 일반 사건</small></div></div>
    <div class="ln"></div>
    <div class="box" style="background:linear-gradient(135deg,#3b2a63,#7b5cc4)"><b>사무처</b><small>사건을 조사하고 정책을 만드는 실무 조직</small></div>
    <div class="row"><div class="sub"><b>정책 부서</b><small>법·제도 개선, 교육·홍보</small></div><div class="sub"><b>조사 부서</b><small>사건 조사 → 심사보고서 작성 (심사관)</small></div><div class="sub"><b>지방사무소 5곳</b><small>서울 · 부산 · 광주 · 대전 · 대구</small></div></div>
  </div>
  <div class="cards">
    <div class="card"><div class="big">9명</div><h3>위원회</h3><p>상임위원 5명(위원장·부위원장 포함)과 비상임위원 4명. 위원 임기는 3년이고 한 번 연임할 수 있어요. 사건의 최종 판단(의결)을 해요.</p></div>
    <div class="card"><div class="big">조사 ≠ 판단</div><h3>심사관과 위원회</h3><p>사무처의 심사관이 조사해서 심사보고서를 내면, 위원회가 심사관과 피심인(조사받은 사업자) 양쪽 말을 듣고 법원처럼 판단해요.</p></div>
    <div class="card"><div class="big">함께 일하는 곳</div><h3>관련 기관</h3><ul><li>한국공정거래조정원 — 가맹·하도급 등 분쟁조정</li><li>한국소비자원 — 소비자 피해구제</li><li>시·도, 시·군·구 — 방문판매·할부·전자상거래 일부 사무(위임사무)</li></ul></div>
  </div>
  <div class="note"><b>공정위가 맡은 주요 법률</b> — 공정거래법, 하도급법, 가맹사업법, 대규모유통업법, 대리점법, 표시광고법, 약관법, 전자상거래법, 방문판매법, 할부거래법 등. 이 사이트의 일곱 과정은 이 가운데 생활과 가까운 분야를 다뤄요.</div>
</section>

<section class="sec" id="proc">
  <div class="sh"><span class="tag">과목 2</span><h2>공정위 사건처리 절차 이해</h2><p>신고서 한 장이 어떤 길을 거쳐 결론이 나는지 따라가 봐요. 신고인이라면 단계마다 무엇을 준비할지, 사업자라면 어떤 기회가 있는지 보여요.</p></div>
  <ol class="flow">
    <li><div><b>사건의 시작 <em>신고 · 직권인지</em></b><p>피해자·경쟁사 등의 신고로 시작하거나, 공정위가 언론 보도·실태조사 등으로 스스로 알게 되어(직권인지) 시작해요.</p></div></li>
    <li><div><b>사전 검토</b><p>법 적용 대상인지, 조사할 필요가 있는지 먼저 살펴요. 대상이 아니면 심사하지 않고 끝낼 수 있어요.</p></div></li>
    <li><div><b>조사 <em>심사관</em></b><p>현장조사·서면조사·진술조사로 사실관계와 증거를 모아요. (과목 3)</p></div></li>
    <li><div><b>심사보고서 작성·송부</b><p>심사관이 위반 사실과 조치 의견을 담은 심사보고서를 위원회에 올리고, 피심인에게도 보내 서면으로 의견을 낼 기회를 줘요.</p></div></li>
    <li><div><b>심의 <em>전원회의 · 소회의</em></b><p>법정처럼 심사관과 피심인이 각자 주장을 펴고, 위원들이 질문하며 판단해요. 필요하면 신고인 등 참고인의 의견도 들어요.</p></div></li>
    <li><div><b>의결</b><p>위원들이 합의해 결론을 내고 의결서를 보내요.</p></div></li>
    <li><div><b>불복 <em>이의신청 · 행정소송</em></b><p>처분을 받은 사업자는 처분 통지를 받은 날부터 30일 안에 공정위에 이의신청을 하거나, 30일 안에 서울고등법원에 행정소송을 낼 수 있어요.</p></div></li>
  </ol>
  <div class="res">
    <div><b>⚖️ 시정조치 · 과징금 · 고발</b><span>위반이 인정되면 위반 행위를 멈추고 고치게 하고(시정명령), 돈으로 제재하거나(과징금) 검찰에 고발해요.</span></div>
    <div><b>⚠️ 경고</b><span>위반 정도가 가벼우면 경고로 끝낼 수 있어요.</span></div>
    <div><b>📁 무혐의 · 심의절차 종료</b><span>위반이 아니거나 판단하기 어려우면 사건을 끝내요.</span></div>
  </div>
  <div class="note"><b>피해를 돌려받으려면?</b> 공정위의 시정조치는 위반 행위를 바로잡는 것이고, 내 손해를 직접 돌려주지는 않아요. 피해 회복은 <b>분쟁조정</b>(한국공정거래조정원·한국소비자원)이나 <b>손해배상 소송</b>으로 따로 진행해요. 사업자가 스스로 피해구제 방안을 내고 공정위가 받아들이는 <b>동의의결</b> 제도도 있어요.</div>
  <div class="quiz" data-q>
    <h3>✔ 1분 확인 문제</h3>
    <div class="q"><p>Q1. 공정위에서 사건을 조사하는 사람과 최종 판단하는 사람은 같다?</p><button data-a="0">O</button><button data-a="1">X</button><div class="ex">정답 X — 사무처의 심사관이 조사하고, 위원회(전원회의·소회의)가 판단해요.</div></div>
    <div class="q"><p>Q2. 공정위가 과징금을 매기면 그 돈이 피해자에게 돌아간다?</p><button data-a="0">O</button><button data-a="1">X</button><div class="ex">정답 X — 과징금은 국고로 들어가요. 피해 회복은 분쟁조정이나 손해배상 소송으로 해요.</div></div>
  </div>
</section>

<section class="sec" id="inv">
  <div class="sh"><span class="tag">과목 3</span><h2>공정위 조사방법에 대한 이해</h2><p>조사는 크게 세 가지 방법으로 해요. 지자체 담당자의 서면자료요구도 같은 원리예요.</p></div>
  <div class="cards">
    <div class="card"><div class="big">🏢</div><h3>현장조사</h3><p>조사공무원이 사업장을 직접 방문해 서류·전산 자료를 확인하고 모아요.</p><ul><li>조사 목적·기간·대상 위반 혐의와 범위를 적은 <b>조사공문</b>을 먼저 보여 줘요.</li><li>원칙적으로 정규 근무시간 안에 해요.</li><li>사업자는 변호인의 참여를 요청할 수 있어요.</li><li>조사를 방해하거나 자료를 숨기면 제재를 받아요.</li></ul></div>
    <div class="card"><div class="big">📄</div><h3>서면조사</h3><p>자료제출요구서나 질의서를 보내 서면으로 자료와 답변을 받아요.</p><ul><li>요구 사유, 대상 기간, 제출 자료, 기한을 구체적으로 적어요.</li><li>정당한 이유 없이 내지 않거나 거짓 자료를 내면 과태료 대상이 돼요.</li><li>여러 사업자의 실태를 한꺼번에 살피는 서면실태조사도 있어요.</li></ul></div>
    <div class="card"><div class="big">🗣️</div><h3>진술조사</h3><p>당사자나 이해관계인, 참고인에게 출석을 요청해 이야기를 듣고 기록해요.</p><ul><li>진술 내용은 진술조서로 남기고, 본인이 읽어 본 뒤 서명해요.</li><li>사업자 측은 변호인과 함께할 수 있어요.</li><li>신고인도 사실관계 확인을 위해 진술을 요청받을 수 있어요.</li></ul></div>
  </div>
  <div class="note"><b>신고인이라면 이렇게 준비해요</b> — 날짜별 경위표, 증거마다 무엇을 보여 주는지 적은 목록, 원본 보관. 각 분야 교육과정의 <b>「작성 실습」</b>에서 신고서와 증거 목록을 직접 만들어 볼 수 있어요.</div>
  <div class="quiz" data-q>
    <h3>✔ 1분 확인 문제</h3>
    <div class="q"><p>Q1. 현장조사를 나온 조사공무원은 조사공문을 보여 줘야 한다?</p><button data-a="1">O</button><button data-a="0">X</button><div class="ex">정답 O — 조사 목적·기간·위반 혐의와 범위를 적은 공문을 보여 줘야 해요.</div></div>
    <div class="q"><p>Q2. 서면 자료 요구에 거짓 자료를 내도 불이익은 없다?</p><button data-a="0">O</button><button data-a="1">X</button><div class="ex">정답 X — 거짓 자료 제출이나 정당한 이유 없는 미제출은 과태료 등 제재 대상이에요.</div></div>
  </div>
</section>

<section class="sec" id="secs">
  <div class="sh"><span class="tag">분야별 과정</span><h2>이제 분야별 과정으로</h2><p>과정마다 개론 → 분쟁 사례 → 위반 유형 → 대응 프로토콜 → 신고·분쟁조정 작성 실습 → 법적 대응 순서로 배워요.</p></div>
  <div class="secs">%SECS%</div>
</section>
<footer class="foot">공정거래위원회 조사교육과 · 저울의 품격 · 내용은 공정위 누리집과 법령 기준이며, 개별 사건의 법률 판단은 전문가와 상담하세요.</footer>
<script>
[].forEach.call(document.querySelectorAll('.q'),function(q){[].forEach.call(q.querySelectorAll('button'),function(b){b.onclick=function(){
  if(q.classList.contains('done'))return;q.classList.add('done');b.classList.add(b.dataset.a==='1'?'ok':'no');
  [].forEach.call(q.querySelectorAll('button'),function(x){if(x.dataset.a==='1')x.classList.add('ok')})}})});
</script>
</body>
</html>
H
$html =~ s/%SECS%/$secs/;
spit('ftc/index.html', $html);
