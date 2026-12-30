#!/usr/bin/perl
# 등장인물 소개 페이지 characters/index.html 만들기
#   인물 설정은 world/세계관.md 와 tools/home.pl 의 %HERO 기준. gen-site.pl 이 끝날 때 함께 실행됨
use strict; use warnings; use utf8;
binmode STDOUT, ':utf8';
our %HERO; require './tools/home.pl';
use Encode qw(decode_utf8);
for my $v (values %HERO) { $_ = decode_utf8($_) for @$v }   # home.pl 은 바이트 문자열이라 글자로 바꿈

my @SEC = (
  [ecommerce   => '전자상거래',   '#1f4277', '사기 전에 판매자 정보와 결제 방법을 확인하고, 7일 안에 청약철회하는 법'],
  [multilevel  => '다단계',       '#5b3a7a', '등록된 업체인지, 수당은 실제로 얼마인지 숫자로 따져 보는 법'],
  [franchise   => '가맹사업',     '#8a5f1f', '정보공개서를 읽고 예상 매출과 필수품목을 계약 전에 확인하는 법'],
  [advertising => '표시광고',     '#a33b3b', '광고와 후기를 구별하고, 광고라면 분명히 밝히는 법'],
  [subcontract => '수급사업자',   '#3d5a3a', '일 시작 전에 서면 계약을 받고, 대금을 제때 받는 법'],
  [darkpattern => '다크패턴',     '#2f5d6b', '숨은 결제와 해지 방해를 알아보고, 공정한 화면을 고르는 법'],
  [installment => '할부거래·상조', '#6b4a2f', '할부 철회·항변권과 상조 납입금 보호를 확인하는 법'],
);
my %PAIR = (
  ecommerce   => '공듀와 언니·동생 같은 탐정 콤비. 단비가 앞서 뛰면 공듀가 따라가고, 윤결이 둘을 수습해요.',
  multilevel  => '같은 유생 출신인 윤결에게 ‘숫자로 따지는 법’을 배워요.',
  franchise   => '딸 같은 공듀가 정보공개서를 한 장씩 함께 읽어 줘요.',
  advertising => '공듀와 둘 다 환영구슬 단골. 후기를 같이 보며 광고 표시를 찾아내요.',
  subcontract => '말보다 망치가 앞서는 장인과 서류의 달인 윤결. “계약서도 쇠처럼 단단히.”',
  darkpattern => '일 잘하는 바쁜 언니와 여유로운 공주. 함께 비춤경 구독 미로를 빠져나와요.',
  installment => '손녀·손자 같은 공듀와 윤결이 떡을 얻어먹으며 상조 규약을 알려 드려요.',
);

my %REL = (ecommerce => '공듀와 탐정 콤비', multilevel => '윤결과 같은 유생 출신', franchise => '공듀와 부녀 같은 사이',
  advertising => '공듀와 환영구슬 단골', subcontract => '윤결과 장인·서류 콤비', darkpattern => '공듀와 언니·동생', installment => '두 사람의 할매');
my ($cards, $rel) = ('', '');
for (@SEC) {
  my ($id, $nm, $c, $learn) = @$_;
  my $h = $HERO{$id};
  $rel .= qq{      <a href="#p-$id"><span class="av" style="background-image:url(../world/art/poster_$id.jpg?v=p2);--c:$c"></span><b>$h->[0]</b><small>$nm · $REL{$id}</small></a>\n};
  $cards .= <<"C";
    <article class="pc" id="p-$id" style="--c:$c">
      <img src="../world/art/poster_$id.jpg?v=p2" alt="$h->[0]" width="900" height="1206" loading="lazy">
      <div class="in">
        <span class="field">$nm 장터</span>
        <h3>$h->[0] <small>$h->[1]세</small></h3>
        <p class="set">$h->[2]</p>
        <q>$h->[4]</q>
        <dl>
          <dt>이 장터에서 배우는 것</dt><dd>$learn</dd>
          <dt>함께하는 사람</dt><dd>$PAIR{$id}</dd>
          <dt>이런 분께 꼭</dt><dd>$h->[3]</dd>
        </dl>
        <a class="go" href="../$id/">$nm 과정 보러 가기</a>
      </div>
    </article>
C
}

my $html = <<"H";
<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>작품 소개 — 저울의 품격 | 공정거래 교육 오리지널</title>
<meta name="description" content="공주 공듀와 호위조사관 윤결, 그리고 일곱 장터의 사람들. 「저울의 품격」 등장인물 소개.">
<link rel="icon" href="data:,">
<link rel="preload" as="font" type="font/ttf" href="../fonts/EastSeaDokdo-Regular.ttf" crossorigin>
<style>
\@font-face{font-family:'East Sea Dokdo';src:url('../fonts/EastSeaDokdo-Regular.ttf') format('truetype');font-display:swap}
\@font-face{font-family:'MaruBuri';src:url('../real-or-fake/fonts/MaruBuri-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
:root{--paper:#f6f2ea;--card:#fffdf8;--line:rgba(43,36,26,.10);--ink:#1f1b16;--ink2:#575046;--ink3:#867d70;--jok:#1f4277;--gold:#8a5f1f}
*{box-sizing:border-box}
html{background:var(--paper)}
body{margin:0;color:var(--ink);font-family:"Malgun Gothic",sans-serif;line-height:1.65;word-break:keep-all;overflow-wrap:break-word}
a{color:inherit}
a:focus-visible{outline:2px solid var(--jok);outline-offset:3px}
.top{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:16px;height:56px;padding:0 clamp(16px,4vw,48px);background:rgba(246,242,234,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.top a{text-decoration:none;font-size:14px;color:var(--ink2)}
.top a:hover{color:var(--ink)}
.top .home{margin-right:auto}
.wrap{max-width:1160px;margin:0 auto;padding:0 clamp(16px,4vw,48px)}
header.head{padding:56px 0 40px;text-align:center}
.head small{display:block;font-family:'MaruBuri',serif;font-weight:700;color:var(--jok);letter-spacing:.12em;font-size:15px}
.head h1{position:relative;display:inline-block;isolation:isolate;margin:8px 0 4px;font-family:'East Sea Dokdo',sans-serif;font-weight:400;font-size:clamp(64px,9vw,112px);line-height:1}
.head h1 img{position:absolute;left:50%;top:52%;z-index:-1;height:1.45em;width:auto;transform:translate(-50%,-50%);opacity:.32}
.head .sub{display:flex;align-items:center;gap:14px;max-width:420px;margin:12px auto 0;font-family:'MaruBuri',serif;font-weight:700;font-size:15px;letter-spacing:.32em;color:var(--gold)}
.head .sub::before,.head .sub::after{content:"";flex:1;height:1px;background:currentColor;opacity:.55}
.head p{max-width:620px;margin:20px auto 0;color:var(--ink2)}
section{padding:40px 0}
.sh{margin:0 0 24px}
.sh span{font-size:13px;color:var(--gold);letter-spacing:.08em}
.sh h2{margin:4px 0 6px;font-family:'MaruBuri',serif;font-size:clamp(24px,3vw,32px);line-height:1.3}
.sh p{margin:0;color:var(--ink2)}
.leads{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.lc{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden}
.lc img{width:100%;height:100%;object-fit:cover;display:block;aspect-ratio:900/1206}
.lc .in{padding:24px}
.tag{font-size:13px;color:var(--gold)}
.lc h3{margin:4px 0 8px;font-family:'MaruBuri',serif;font-size:28px;line-height:1.2}
.lc h3 small,.pc h3 small{font-size:14px;font-weight:400;color:var(--ink3);margin-left:4px}
.lc p{margin:0 0 12px;color:var(--ink2);font-size:15px}
q{display:block;margin:12px 0;padding-left:12px;border-left:2px solid var(--gold);font-family:'MaruBuri',serif;font-weight:700;color:var(--ink);quotes:"“" "”"}
.duo{margin-top:24px;padding:20px 24px;background:var(--card);border:1px solid var(--line);border-radius:16px;text-align:center;color:var(--ink2)}
.duo b{color:var(--ink)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:24px}
.pc{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden}
.pc img{width:100%;height:auto;aspect-ratio:3/2.6;object-fit:cover;object-position:50% 18%;display:block}
.pc .in{display:flex;flex-direction:column;flex:1;padding:20px 24px 24px}
.field{align-self:flex-start;padding:2px 10px;border-radius:999px;font-size:12px;color:#fff;background:var(--c)}
.pc h3{margin:10px 0 2px;font-family:'MaruBuri',serif;font-size:24px;line-height:1.25}
.set{margin:0;color:var(--ink2);font-size:14px}
dl{margin:4px 0 16px;font-size:14px}
dt{margin-top:10px;font-size:12px;color:var(--ink3)}
dd{margin:2px 0 0;color:var(--ink)}
.go{margin-top:auto;align-self:flex-start;padding:8px 14px;border-radius:10px;font-size:14px;text-decoration:none;color:#fff;background:var(--c);transition:filter .2s}
.go:hover{filter:brightness(1.1)}
.villain{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,7fr);background:#1f1b16;color:#efe7da;border-radius:16px;overflow:hidden}
.villain img{width:100%;height:100%;object-fit:cover;display:block;aspect-ratio:900/1206}
.villain .in{padding:32px}
.villain h3{margin:4px 0 12px;font-family:'MaruBuri',serif;font-size:28px}
.villain p{color:#cfc5b5;margin:0 0 12px}
.villain .tag{color:#d9b36a}
.villain q{color:#efe7da;border-color:#d9b36a}
.villain ul{margin:12px 0 0;padding-left:18px;color:#cfc5b5;font-size:14px}
.bad{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.bad .villain{grid-template-columns:minmax(0,5fr) minmax(0,6fr)}
.bad .villain .in{padding:24px}
#kkori img{object-position:34% 20%}
.top .links{display:flex;gap:16px;overflow-x:auto;white-space:nowrap}
.two{display:grid;grid-template-columns:minmax(0,6fr) minmax(0,5fr);gap:32px;align-items:start}
.lead{margin:0;font-size:17px;line-height:1.85}
.pts{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.pts li{padding:16px 20px;background:var(--card);border:1px solid var(--line);border-radius:12px}
.pts b{display:block;font-family:'MaruBuri',serif}
.pts span{font-size:14px;color:var(--ink2)}
.syn{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:32px;align-items:center}
.syn img{width:100%;border-radius:16px;display:block;aspect-ratio:16/10;object-fit:cover;object-position:62% 30%}
.syn p{margin:0 0 14px;line-height:1.9}
.terms{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px}
.terms div{padding:18px 20px;background:var(--card);border:1px solid var(--line);border-radius:12px}
.terms b{display:block;font-family:'MaruBuri',serif;font-size:18px}
.terms span{display:block;font-size:14px;color:var(--ink2);margin:4px 0 8px}
.terms em{font-style:normal;font-size:12px;color:var(--gold)}
.terms em::before{content:"현실에서는 "}
.rel{padding:32px 24px;background:var(--card);border:1px solid var(--line);border-radius:16px;text-align:center}
.rel b{display:block;font-family:'MaruBuri',serif;margin-top:6px}
.rel small{display:block;font-size:12px;color:var(--ink3)}
.av{display:inline-block;width:72px;height:72px;border-radius:50%;background-size:cover;background-position:50% 18%;border:3px solid var(--c,var(--gold))}
.av.big{width:112px;height:112px;border-color:var(--jok)}
.rv-top .av{border-color:#1f1b16}
.arrow{margin:16px auto;padding:6px 14px;display:inline-block;font-size:13px;color:var(--ink2);border:1px dashed rgba(43,36,26,.25);border-radius:999px}
.rv-mid{display:flex;justify-content:center;align-items:center;gap:20px}
.rv-mid .link{min-width:120px;padding:8px 0;border-top:2px solid var(--gold);border-bottom:2px solid var(--gold);font-size:14px;color:var(--gold);font-weight:700}
.rv-bot{display:grid;grid-template-columns:repeat(7,1fr);gap:12px}
.rv-bot a{text-decoration:none}
.rv-bot a:hover b{color:var(--jok)}
\@media (max-width:860px){.two,.syn{grid-template-columns:1fr}.rv-bot{grid-template-columns:repeat(4,1fr)}}
\@media (max-width:520px){.rv-bot{grid-template-columns:repeat(2,1fr)}.av.big{width:88px;height:88px}.rv-mid{gap:10px}.rv-mid .link{min-width:84px;font-size:13px}.top .home{font-size:13px}}
\@media (max-width:860px){.bad,.bad .villain{grid-template-columns:1fr}}
footer{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px 16px;padding:48px 16px 56px;border-top:1px solid var(--line)}
footer img{height:44px;width:auto;background:#fff;border-radius:8px;padding:6px 10px;border:1px solid var(--line)}
footer b{font-size:16px;color:var(--ink)}
\@media (max-width:860px){.leads{grid-template-columns:1fr}.villain{grid-template-columns:1fr}.villain img{aspect-ratio:4/3;object-position:50% 25%}}
\@media (max-width:520px){.lc{grid-template-columns:1fr}.lc img{aspect-ratio:4/3;object-position:50% 20%}.grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<a class="skip" href="#intent" style="position:absolute;left:8px;top:-70px;z-index:99;background:#1F3864;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700" onfocus="this.style.top='8px'" onblur="this.style.top='-70px'">본문 바로가기</a>
<nav class="top" aria-label="이동"><a class="home" href="../">← 저울의 품격 홈</a><span class="links"><a href="#intent">기획의도</a><a href="#synopsis">시놉시스</a><a href="#world">세계관</a><a href="#map">인물관계도</a><a href="#leads">등장인물</a></span></nav>
<div class="wrap">
<header class="head">
  <small>작품 소개</small>
  <h1><img src="../world/art/scale.png?v=3" alt="" width="480" height="269">저울의 품격</h1>
  <div class="sub">시즌 1 · 기울어진 장터</div>
  <p>거울 한 장으로 무엇이든 사고파는 나라 한결국. 공주 공듀와 호위조사관 윤결이 일곱 장터의 사람들과 함께 우리가 꼭 알아야 할 공정거래의 규칙을 하나씩 밝혀 갑니다.</p>
</header>

<section id="intent">
  <div class="sh"><span>기획의도</span><h2>공정거래는 우리 모두의 규칙입니다</h2></div>
  <div class="two">
    <p class="lead">공정거래는 큰 기업만의 이야기가 아닙니다. 물건을 사는 소비자, 창업을 준비하는 예비 사업자, 이미 거래를 하고 있는 사업자 모두가 알아야 할 생활 속 규칙입니다. 「저울의 품격」은 어렵고 딱딱한 법을 드라마처럼 따라가며 자연스럽게 익히도록 만든 공정거래위원회의 교육 오리지널 시리즈입니다.</p>
    <ul class="pts">
      <li><b>이야기로 배웁니다</b><span>인물의 선택을 따라가다 보면 법의 원칙이 저절로 남습니다.</span></li>
      <li><b>정답은 실제 법 그대로</b><span>장터 규약은 모두 실제 법과 같습니다. 웹툰도 게임도 정답은 하나입니다.</span></li>
      <li><b>나에게 맞는 과정</b><span>소비자, 창업 준비, 사업자. 자리에 맞는 장터부터 시작하면 됩니다.</span></li>
    </ul>
  </div>
</section>

<section id="synopsis">
  <div class="sh"><span>시놉시스</span><h2>기울어진 장터, 저울을 바로 세우는 사람들</h2></div>
  <div class="syn">
    <img src="../world/art/keyvisual.jpg?v=20261224" alt="한옥 장터에 선 공듀와 윤결" loading="lazy">
    <div>
      <p>거울 한 장, 비춤경으로 무엇이든 사고파는 나라 한결국. 장터가 커질수록 저울을 슬쩍 기울이는 자들도 늘어난다. 얼굴을 바꾸며 장터마다 규칙을 어기는 거래를 퍼뜨리는 가면상단이다.</p>
      <p>궁 밖 백성의 삶이 궁금했던 막내 공주 공듀는 신분을 숨기고 만물장터로 나선다. 그 뒤를 공정청의 원칙주의 조사관 윤결이 그림자처럼 지킨다.</p>
      <p>온라인 장터의 소녀 탐정 단비, 다단계 설명회에 마음이 흔들리는 유생 도윤, 국밥 주막 가맹점을 꿈꾸는 퇴직 군관 장만복, 크리에이터를 꿈꾸는 하리, 큰 상단의 주문을 받은 대장간 주인 무쇠, 구독 미로에 갇힌 역관 서진, 상조 가입을 고민하는 떡집 복순 할매.</p>
      <p>두 사람은 일곱 장터에서 이들을 만나 장터 규약, 곧 우리가 꼭 알아야 할 공정거래를 하나씩 밝혀 간다. 사람을 보는 공주와 규칙을 보는 조사관이 함께할 때, 기울어진 저울은 다시 바로 선다.</p>
    </div>
  </div>
</section>

<section id="world">
  <div class="sh"><span>세계관</span><h2>한결국 — 거울 속 장터의 나라</h2><p>조선을 닮은 상상의 나라. 이름은 낯설어도 모두 우리 곁에 있는 것들이에요.</p></div>
  <div class="terms">
    <div><b>비춤경</b><span>손바닥만 한 거울. 장터 구경, 전서, 환영을 본다</span><em>스마트폰</em></div>
    <div><b>만물장터</b><span>비춤경 속에 펼쳐지는 끝없는 밤 장터</span><em>온라인 쇼핑몰·앱</em></div>
    <div><b>환영구슬</b><span>사람들이 자기 모습을 비춰 올리는 구슬 무대</span><em>누리소통망·영상 채널</em></div>
    <div><b>공정청</b><span>장터의 규칙을 지키는 관청. 조사관이 규칙 위반을 밝힌다</span><em>공정거래위원회</em></div>
    <div><b>일삼칠이 신문고</b><span>억울한 백성 누구나 두드릴 수 있는 북</span><em>1372 소비자상담센터</em></div>
    <div><b>장터 규약</b><span>공정청이 지키는 약속. 이야기 속 정답은 언제나 실제 법과 같다</span><em>공정거래 관련 법</em></div>
  </div>
</section>

<section id="map">
  <div class="sh"><span>인물관계도</span><h2>한눈에 보는 인물 관계</h2></div>
  <div class="rel">
    <div class="rv-top"><span class="av" style="background-image:url(../world/art/poster_villain.jpg?v=p2)"></span><span class="av" style="background-image:url(../world/art/poster_kkori.jpg?v=2);margin-left:12px"></span><b>가면상단</b><small>백면 · 꼬리</small></div>
    <div class="arrow">규칙을 어기는 거래로 장터를 흔든다 ↕ 맞선다</div>
    <div class="rv-mid">
      <div><span class="av big" style="background-image:url(../world/art/poster_gongdu.jpg?v=p2)"></span><b>공듀</b><small>사람을 보는 공주</small></div>
      <div class="link">비밀 호위<br><small>티격태격 버디</small></div>
      <div><span class="av big" style="background-image:url(../world/art/poster_yungyeol.jpg?v=p2)"></span><b>윤결</b><small>규칙을 보는 조사관</small></div>
    </div>
    <div class="arrow">일곱 장터에서 만나 함께 규칙을 밝힌다</div>
    <div class="rv-bot">
$rel    </div>
  </div>
</section>

<section id="leads">
  <div class="sh"><span>안내자</span><h2>장터의 안내자</h2><p>사람을 보는 공주와 규칙을 보는 조사관. 모든 이야기에서 둘이 함께해요.</p></div>
  <div class="leads">
    <article class="lc"><img src="../world/art/poster_gongdu.jpg?v=p2" alt="공듀" loading="lazy"><div class="in">
      <span class="tag">한결국의 막내 공주</span><h3>공듀 <small>19세</small></h3>
      <p>궁 밖 백성의 삶이 궁금해 신분을 숨기고 장터에 나왔어요. 호기심 많고 사람을 잘 믿는, 우리와 같은 눈높이의 소비자예요.</p>
      <p>배운 것은 끝까지 기억하고, 장터에서 만난 사람들에게 꼭 나눠요.</p>
      <q>잠깐! 이거… 진짜일까?</q>
    </div></article>
    <article class="lc"><img src="../world/art/poster_yungyeol.jpg?v=p2" alt="호위조사관 윤결" loading="lazy"><div class="in">
      <span class="tag">공정청 호위조사관</span><h3>윤결 <small>27세</small></h3>
      <p>장터의 규칙을 지키는 공정청 조사관이자 공듀의 비밀 호위. 말수는 적지만 법 조항과 숫자를 정확히 짚어 줘요.</p>
      <p>겉은 차가워도 백성의 일에는 누구보다 뜨거워요. 어려운 규약을 쉽고 바르게 풀어 주는 사람이에요.</p>
      <q>규약에 따르면—</q>
    </div></article>
  </div>
  <p class="duo">공듀는 <b>사람</b>을 보고, 윤결은 <b>규칙</b>을 봅니다. 둘이 함께해야 장터의 저울이 바로 섭니다.</p>
</section>

<section id="seven">
  <div class="sh"><span>일곱 장터</span><h2>장터의 일곱 사람</h2><p>소비자, 창업을 준비하는 사람, 사업을 하는 사람. 저마다의 자리에서 꼭 알아야 할 공정거래를 배워요.</p></div>
  <div class="grid">
$cards  </div>
</section>

<section id="villain">
  <div class="sh"><span>맞서는 자들</span><h2>저울을 기울이는 자들</h2></div>
  <div class="bad">
  <article class="villain"><img src="../world/art/poster_villain.jpg?v=p2" alt="흰 탈을 쓴 상단주 백면" loading="lazy"><div class="in">
    <span class="tag">가면상단의 상단주</span><h3>백면</h3>
    <p>흰 탈로 얼굴을 가린 상단주예요. 얼굴도 이름도 바꾸며 장터마다 규칙을 어기는 거래를 퍼뜨리고, 시즌 내내 정체가 드러나지 않아요.</p>
    <q>싸고 좋은 게 있는데… 오늘만이야.</q>
  </div></article>
  <article class="villain" id="kkori"><img src="../world/art/poster_kkori.jpg?v=2" alt="보랏빛 두건을 쓴 검은 고양이 도깨비 꼬리" loading="lazy"><div class="in">
    <span class="tag">백면의 심부름꾼</span><h3>꼬리</h3>
    <p>보랏빛 두건을 쓴 검은 고양이 도깨비예요. 백면의 심부름으로 장터를 누비지만, 늘 한 끗씩 허술해서 꼭 증거를 흘리고 도망가요.</p>
    <q>시키신 대로 했는데… 또 들켰습니까?</q>
  </div></article>
  </div>
  <p class="duo">이들이 쓰는 수법은 모두 <b>실제 법이 금지하는 행위</b>예요. 수법을 알아 두면 규칙을 지키는 쪽이 어디인지 바로 보여요.</p>
</section>
</div>
<footer><img src="../common/ftc_logo.svg" alt="공정거래위원회"><b>조사교육담당관실</b><a href="../officials/" style="font-size:13px;color:inherit;opacity:.7;text-decoration:underline;text-underline-offset:3px">공무원·지자체 담당자 과정</a></footer>
</body>
</html>
H

mkdir 'characters' unless -d 'characters';
open my $fh, '>:utf8', 'characters/index.html' or die $!; print $fh $html; close $fh;
print "wrote characters/index.html\n";
