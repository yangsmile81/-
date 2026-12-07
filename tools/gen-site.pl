#!/usr/bin/perl
# 공듀 사이트 생성기: 루트 index.html + 6개 분야 폴더(index + 5개 목록 페이지)
# 실행 위치: github 폴더. 전자상거래(ecommerce/)는 손으로 관리하므로 만들지 않음.
use strict; use warnings;

sub slurp { my $f = shift; open my $h, '<:raw', $f or die "$f: $!"; local $/; my $s = <$h>; close $h; $s }
sub spit  { my ($f, $s) = @_; open my $h, '>:raw', $f or die "$f: $!"; print $h $s; close $h; print "wrote $f\n" }

my $GD = 'common/gongdu/gongdu.webp';          # 공듀 기본 이미지
my $PH = 'common/gongdu/placeholder.svg';       # 이미지가 없을 때
sub gdimg { my ($pre, $cls, $alt) = @_; $alt //= '공듀';
  qq{<img class="$cls" src="$pre$GD" alt="$alt" onerror="this.onerror=null;this.src='$pre$PH'">} }

my @CAT = (
 { k=>'game',  f=>'games',    ic=>'🎮', n=>'게임',    col=>'#ED7D31', g=>'#fdba74,#c2410c', b=>'linear-gradient(120deg,#9a3412,#ea580c 60%,#fdba74)', bic=>'★',
   tag=>'🎮 체험 교실',  sl=>'직접 해 보면 <em>쏙쏙</em> 기억나요!', ds=>'%N% 상황을 게임으로 직접 체험하며 배워요. PC·교실용과 모바일용으로 준비할게요.', go=>'게임 하러 가기 →', big=>1 },
 { k=>'toon',  f=>'webtoons', ic=>'📖', n=>'웹툰',    col=>'#7B3FC4', g=>'#c4b5fd,#5b21b6', b=>'linear-gradient(120deg,#4c1d95,#7c3aed 60%,#c4b5fd)', bic=>'❝',
   tag=>'📖 공듀 만화방', sl=>'이야기로 보는 <em>%N%</em>', ds=>'실제 사례를 바탕으로 한 세로 스크롤 웹툰으로 공듀와 함께 따라가 봐요.', go=>'웹툰 보러 가기 →', big=>1 },
 { k=>'card',  f=>'cardnews', ic=>'🗂️', n=>'카드뉴스', col=>'#1d9a8a', g=>'#5eead4,#0f766e', b=>'linear-gradient(120deg,#0f766e,#14b8a6 60%,#5eead4)', bic=>'❏',
   tag=>'🗂️ 공듀 노트',  sl=>'핵심만 <em>한 장</em>에 정리!', ds=>'꼭 알아야 할 내용만 뽑아 한 장씩 넘겨 보는 카드로 정리했어요.', go=>'카드뉴스 보기 →' },
 { k=>'video', f=>'videos',   ic=>'🎬', n=>'동영상',  col=>'#d43b5c', g=>'#fb7185,#9f1239', b=>'linear-gradient(120deg,#9f1239,#e11d48 60%,#fb7185)', bic=>'▶',
   tag=>'🎬 공듀 상영관', sl=>'<em>1분</em>이면 핵심 파악!', ds=>'공정거래위원회 공식 유튜브의 교육·홍보 영상을 모았어요.', go=>'동영상 보기 →' },
 { k=>'news',  f=>'news',     ic=>'📰', n=>'뉴스',    col=>'#1F3864', g=>'#60a5fa,#1e3a8a', b=>'linear-gradient(120deg,#1e3a8a,#2563eb 60%,#60a5fa)', bic=>'!',
   tag=>'🚨 공정거래 소식', sl=>'꼭 알아야 할 <em>%N%</em> 소식', ds=>'방송 뉴스로 보도된 공정위 제재·제도 변화 소식을 모아 전해요.', go=>'뉴스 보기 →' },
);

# ---------- 기존 전자상거래 페이지에서 카드 뽑기 ----------
my $vidT  = slurp('ecommerce/videos.html');
my $newsT = slurp('ecommerce/news.html');
my $cardT = slurp('ecommerce/cardnews.html');
my @vids  = $vidT  =~ m{(    <a class="game vid".*?\n    </a>\n)}sg;
my @news  = $newsT =~ m{(    <a class="game news".*?\n    </a>\n)}sg;
my ($dpCard) = $cardT =~ m{(    <div class="game">.*?\n    </div>\n)}s;
die "extract failed" unless @vids == 9 && @news == 6 && $dpCard;
my @dpVids = grep { />다크패턴</ } @vids;
my @mlVids = grep { />불법 다단계</ } @vids;

my @S = (
 { id=>'multilevel',  nm=>'다단계 판매', ic=>'🔺', law=>'방문판매법',  c1=>'#4c1d95', c2=>'#8b5cf6',
   sl=>'고수익 보장? <em>그 말</em>부터 의심!', ds=>'불법 다단계·후원방문판매의 수법을 알고 피해를 막는 방법을 배워요.',
   sh=>'불법 다단계, 후원방문판매, 청약철회', chips=>['#불법다단계','#후원수당','#청약철회','#소비자피해보상보험'],
   bub=>'친구가 권한 부업, 혹시 다단계?', c=>{ video=>[@mlVids] } },
 { id=>'franchise',   nm=>'가맹사업',   ic=>'🏪', law=>'가맹사업법',  c1=>'#9a3412', c2=>'#f97316',
   sl=>'계약 전, <em>정보공개서</em>부터!', ds=>'가맹점 창업 전 꼭 알아야 할 가맹본부와의 공정한 거래 규칙을 배워요.',
   sh=>'정보공개서, 가맹금 예치, 불공정 계약', chips=>['#정보공개서','#가맹금예치','#필수품목','#영업지역'],
   bub=>'창업 전에 꼭 확인할 게 있어요!', c=>{} },
 { id=>'ecommerce',   nm=>'전자상거래', ic=>'🛒', law=>'전자상거래법', c1=>'#1e3a8a', c2=>'#3b82f6',
   sh=>'온라인 쇼핑 사기, 중고거래, 청약철회', series=>'안심쇼핑 탐정단',
   cnt=>{ game=>3, toon=>1, card=>1, video=>9, news=>6 } },
 { id=>'advertising', nm=>'표시광고',   ic=>'📢', law=>'표시광고법',  c1=>'#9f1239', c2=>'#f43f5e',
   sl=>'광고 속 <em>과장·거짓</em>을 가려내요', ds=>'거짓·과장·기만 광고와 뒷광고를 구별하는 똑똑한 소비자가 되어 봐요.',
   sh=>'거짓·과장 광고, 뒷광고 구별하기', chips=>['#거짓과장광고','#기만광고','#뒷광고','#부당비교'],
   bub=>'"최저가 보장" 진짜일까요?', c=>{} },
 { id=>'subcontract', nm=>'하도급',     ic=>'🏗️', law=>'하도급법',    c1=>'#115e59', c2=>'#14b8a6',
   sl=>'대금은 <em>제때</em>, 기술은 <em>안전</em>하게', ds=>'원사업자와 수급사업자가 함께 지키는 공정한 하도급 거래를 배워요.',
   sh=>'대금 미지급, 부당 감액, 기술 유용 예방', chips=>['#하도급대금','#부당감액','#기술유용','#서면발급'],
   bub=>'약속한 대금, 꼭 받아야죠!', c=>{} },
 { id=>'darkpattern', nm=>'다크패턴',   ic=>'🕳️', law=>'전자상거래법', c1=>'#312e81', c2=>'#6366f1',
   sl=>'눈속임 설계, <em>클릭 전에</em> 멈춰!', ds=>'숨은 갱신, 순차공개 가격, 취소 방해처럼 소비자를 속이는 온라인 설계를 알아봐요.',
   sh=>'숨은 갱신, 순차공개 가격, 취소 방해', chips=>['#숨은갱신','#순차공개가격','#사전선택','#취소방해'],
   bub=>'그 버튼, 누르기 전에 잠깐!', c=>{ card=>[$dpCard], video=>[@dpVids], news=>[@news] } },
 { id=>'installment', nm=>'할부거래',   ic=>'💳', law=>'할부거래법',  c1=>'#854d0e', c2=>'#eab308',
   sl=>'할부·상조, <em>내 권리</em>부터 알기', ds=>'할부 계약의 철회권·항변권과 상조(선불식 할부) 해약 환급금을 알아봐요.',
   sh=>'할부 철회·항변권, 상조 해약 환급', chips=>['#청약철회','#항변권','#상조','#해약환급금'],
   bub=>'상조 해약하면 돈 돌려받을 수 있어요?', c=>{} },
);
for my $s (@S) { next if $s->{cnt}; $s->{cnt} = { map { $_->{k} => scalar(@{ $s->{c}{$_->{k}} // [] }) } @CAT } }

my $FONTS = <<'F';
@font-face{font-family:'Yangjin';src:url('%P%real-or-fake/fonts/Yangjin.ttf') format('truetype');font-display:swap}
@font-face{font-family:'GmarketSans';src:url('%P%real-or-fake/fonts/GmarketSans-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
F
my $FOOT = <<'F';
  <footer class="foot">
    <img src="%P%common/ftc_logo.svg" alt="공정거래위원회" onerror="this.remove()">
    <div><b>조사교육과</b><span>공정거래위원회 교육 · 공듀</span></div>
  </footer>
F
sub fill { my ($t, $p) = @_; $t =~ s/%P%/$p/g; $t }
sub cntlabel { my ($k, $n) = @_; return '준비 중' unless $n; $k eq 'toon' ? "${n}화" : "${n}개" }

# ================= 루트: 공듀 메인 =================
{
  my $tiles = '';
  for my $s (@S) {
    my $tot = 0; $tot += $s->{cnt}{$_} for keys %{ $s->{cnt} };
    my $stats = join '', map { my $n = $s->{cnt}{$_->{k}}; qq{<span class="st@{[ $n ? '' : ' z' ]}" title="$_->{n}">$_->{ic}<b>$n</b></span>} } @CAT;
    my $band = $s->{id} eq 'ecommerce'
      ? qq{style="--c1:$s->{c1};--c2:$s->{c2};background-image:linear-gradient(160deg,rgba(30,58,138,.35),rgba(15,23,60,.75)),url(real-or-fake/assets/bg_title.webp)"}
      : qq{style="--c1:$s->{c1};--c2:$s->{c2}"};
    my $ser = $s->{series} ? qq{<span class="ser">🔍 $s->{series}</span>} : '';
    my $flag = $tot ? '' : '<span class="prep">준비 중</span>';
    $tiles .= <<"T";
    <a class="sec" href="$s->{id}/" style="--c1:$s->{c1};--c2:$s->{c2}">
      <div class="band" $band><span class="emo">$s->{ic}</span><span class="law">$s->{law}</span>$flag$ser</div>
      <div class="sbody">
        <h3>$s->{nm}</h3>
        <p>$s->{sh}</p>
        <div class="stats">$stats</div>
        <span class="go">들어가기 →</span>
      </div>
    </a>
T
  }
  my $html = <<"H";
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#14204a">
<title>공듀 — 공정거래위원회 공정거래 교육</title>
<style>
@{[ fill($FONTS, '') ]}*{box-sizing:border-box}
body{margin:0;min-height:100vh;font-family:'GmarketSans',"Malgun Gothic",sans-serif;color:#1d2433;padding:22px 16px 50px;word-break:keep-all;overflow-x:hidden;
  background:radial-gradient(ellipse at 78% 12%,rgba(255,211,77,.22),transparent 45%),radial-gradient(ellipse at 10% 80%,rgba(99,102,241,.35),transparent 50%),linear-gradient(160deg,#14204a,#1F3864 45%,#0f1a3d);background-attachment:fixed}
body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.35;
  background-image:radial-gradient(circle,rgba(255,255,255,.55) 1px,transparent 1.6px);background-size:46px 46px}
.wrap{max-width:1120px;margin:0 auto}
.top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}
.top img{height:38px;background:#fff;border-radius:10px;padding:5px 9px}
.top a{color:#fff;text-decoration:none;font-size:14px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);border-radius:99px;padding:8px 14px}
/* 히어로 */
.hero{display:grid;grid-template-columns:1.25fr 1fr;align-items:center;gap:10px;margin:6px 0 34px}
.tag{display:inline-block;color:#fff;font-size:14px;letter-spacing:1px;background:linear-gradient(90deg,#2563eb,#7c3aed);border-radius:99px;padding:7px 16px;box-shadow:0 4px 12px rgba(0,0,0,.35)}
.logo{font-family:'Yangjin',sans-serif;font-weight:400;margin:14px 0 14px;line-height:.95;transform:rotate(-3deg);transform-origin:left;margin-top:34px!important;animation:logoIn .9s cubic-bezier(.3,1.5,.5,1) both}
.logo span{display:block;padding:.12em .06em;margin:-.12em 0;background-clip:text;-webkit-background-clip:text;color:transparent;
  filter:drop-shadow(.03em 0 0 #0b1236) drop-shadow(-.03em 0 0 #0b1236) drop-shadow(0 .03em 0 #0b1236) drop-shadow(0 -.03em 0 #0b1236) drop-shadow(0 .08em 0 #1d4ed8) drop-shadow(0 .13em .12em rgba(0,0,0,.45))}
.logo .l1{font-size:clamp(28px,4.4vw,48px);line-height:1.3;padding-bottom:.25em;margin-bottom:-.3em;letter-spacing:.06em;background-image:linear-gradient(180deg,#fff 35%,#bfdbfe)}
.logo .l2{font-size:clamp(96px,15vw,170px);background-image:linear-gradient(180deg,#fff8c4 8%,#ffd34d 45%,#ff9a1f 78%,#ff6a3d)}
.slogan{display:inline-block;font-family:'Yangjin',sans-serif;color:#fff;font-size:clamp(18px,2.4vw,25px);background:rgba(10,16,48,.7);border:2px solid #ffd34d;border-radius:99px;padding:.35em 1.1em;box-shadow:0 4px 14px rgba(0,0,0,.35);animation:epIn .9s .25s cubic-bezier(.3,1.5,.5,1) both}
.slogan em{font-style:normal;color:#ffd34d}
.desc{color:#dbe4f5;font-size:16px;margin:14px 0 0;line-height:1.7;font-family:"Malgun Gothic",sans-serif}
.kinds{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.kinds span{background:rgba(255,255,255,.14);color:#fff;border-radius:99px;padding:6px 12px;font-size:13px}
.stage{position:relative;justify-self:center;width:min(100%,420px);aspect-ratio:1/1.05;display:flex;align-items:flex-end;justify-content:center}
.stage::before{content:"";position:absolute;inset:8% 4% 2%;border-radius:50%;background:radial-gradient(circle at 50% 45%,rgba(255,236,150,.55),rgba(255,180,60,.18) 45%,transparent 70%)}
.stage::after{content:"";position:absolute;left:14%;right:14%;bottom:0;height:9%;border-radius:50%;background:rgba(0,0,0,.35);filter:blur(6px)}
.gd{position:relative;z-index:2;max-height:100%;max-width:92%;filter:drop-shadow(0 12px 18px rgba(0,0,0,.45));animation:bob 3.2s ease-in-out infinite}
.bubble{position:absolute;z-index:3;left:-4%;top:6%;background:#fff;color:#1F3864;border-radius:18px;padding:10px 15px;font-size:clamp(13px,1.5vw,16px);line-height:1.45;box-shadow:0 4px 0 rgba(0,0,0,.25)}
.bubble::after{content:"";position:absolute;right:26px;bottom:-9px;border:9px solid transparent;border-bottom:0;border-top-color:#fff}
.spark{position:absolute;z-index:1;color:#fff6b0;text-shadow:0 0 12px #ffd34d;animation:twinkle 1.8s ease-in-out infinite}
.spark.s1{right:6%;top:10%;font-size:34px}.spark.s2{left:8%;bottom:30%;font-size:22px;animation-delay:.9s}
\@keyframes logoIn{from{opacity:0;transform:rotate(-3deg) scale(.4)}to{opacity:1;transform:rotate(-3deg) scale(1)}}
\@keyframes epIn{from{opacity:0;transform:translateY(14px) scale(.8)}to{opacity:1;transform:none}}
\@keyframes twinkle{0%,100%{opacity:.35;transform:scale(.7) rotate(0)}50%{opacity:1;transform:scale(1.15) rotate(45deg)}}
\@keyframes bob{50%{transform:translateY(-10px)}}
/* 분야 */
.sec-title{display:flex;align-items:center;gap:12px;color:#fff;font-family:'Yangjin',sans-serif;font-size:24px;margin:0 0 16px}
.sec-title small{font-family:"Malgun Gothic",sans-serif;font-size:14px;color:#c9d3ea}
.sec-title::after{content:"";flex:1;height:2px;background:linear-gradient(90deg,rgba(255,211,77,.8),transparent)}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.sec{display:flex;flex-direction:column;text-decoration:none;background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 10px 0 rgba(0,0,0,.25);transition:transform .15s,box-shadow .15s}
.sec:hover{transform:translateY(-6px);box-shadow:0 16px 0 rgba(0,0,0,.25)}
.band{position:relative;height:132px;background:linear-gradient(135deg,var(--c2),var(--c1));background-size:cover;background-position:center;overflow:hidden}
.band::after{content:"";position:absolute;right:-30px;top:-30px;width:130px;height:130px;border-radius:50%;background:rgba(255,255,255,.14)}
.emo{position:absolute;left:16px;bottom:8px;font-size:64px;line-height:1;filter:drop-shadow(0 4px 6px rgba(0,0,0,.35));transition:transform .2s}
.sec:hover .emo{transform:scale(1.12) rotate(-6deg)}
.law{position:absolute;right:12px;bottom:12px;background:rgba(0,0,0,.35);color:#fff;border-radius:99px;padding:5px 11px;font-size:12px}
.prep{position:absolute;left:12px;top:12px;background:#fff;color:var(--c1);border-radius:99px;padding:5px 11px;font-size:12px}
.ser{position:absolute;left:12px;top:12px;background:#ffd34d;color:#3a2150;border-radius:99px;padding:5px 11px;font-size:12px}
.sbody{padding:16px 18px 18px;display:flex;flex-direction:column;flex:1}
.sec h3{margin:0 0 6px;color:var(--c1);font-size:24px}
.sec p{margin:0 0 12px;font-size:14px;line-height:1.55;color:#3a4256;font-family:"Malgun Gothic",sans-serif;flex:1}
.stats{display:flex;gap:4px;margin-bottom:12px}
.st{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;background:#f1f4fa;border-radius:10px;padding:6px 0;font-size:16px}
.st b{font-size:13px;color:#1F3864}
.st.z{opacity:.38}
.go{display:block;text-align:center;color:#fff;border-radius:14px;padding:12px 6px;font-size:16px;background:linear-gradient(90deg,var(--c1),var(--c2))}
.help{display:flex;flex-direction:column;justify-content:center;gap:10px;background:rgba(255,255,255,.1);border:2px dashed rgba(255,255,255,.35);border-radius:24px;padding:20px;color:#fff}
.help h3{margin:0;font-family:'Yangjin',sans-serif;font-weight:400;font-size:22px}
.help p{margin:0;font-size:14px;line-height:1.6;color:#dbe4f5;font-family:"Malgun Gothic",sans-serif}
.help a{display:flex;align-items:center;gap:10px;text-decoration:none;color:#1F3864;background:#fff;border-radius:14px;padding:10px 14px;font-size:14px}
.help a b{font-size:20px;color:#d43b5c}
.foot{margin:46px auto 0;padding:22px 16px 0;border-top:1px solid rgba(255,255,255,.18);display:flex;align-items:center;justify-content:center;gap:16px;color:#dbe4f5;text-align:left}
.foot img{height:52px;width:auto;background:#fff;border-radius:10px;padding:6px 10px}
.foot b{display:block;color:#fff;font-size:18px}
.foot span{font-size:13px;opacity:.8}
\@media(max-width:980px){.grid{grid-template-columns:repeat(2,1fr)}}
\@media(max-width:700px){
  .hero{grid-template-columns:1fr;text-align:center;margin-bottom:26px}
  .logo{transform-origin:center}.kinds{justify-content:center}
  .stage{width:min(80%,300px);grid-row:2}
  .bubble{left:auto;right:-6%;top:2%}
}
\@media(max-width:480px){.grid{grid-template-columns:1fr}.band{height:110px}.emo{font-size:54px}}
</style>
</head>
<body>
<div class="wrap">
  <div class="top"><img src="common/ftc_logo.svg" alt="공정거래위원회" onerror="this.remove()"><a href="tel:1372">📞 1372 소비자상담</a></div>
  <header class="hero">
    <div class="ttl">
      <span class="tag">⚖️ 공정거래위원회 공정거래 교육</span>
      <h1 class="logo"><span class="l1">공정위 에듀</span><span class="l2">공듀</span></h1>
      <div class="slogan">공정한 거래, <em>공듀</em>와 함께 배워요!</div>
      <p class="desc">다단계 판매부터 할부거래까지, 7가지 공정거래 분야를<br>게임 · 웹툰 · 카드뉴스 · 동영상 · 뉴스로 쉽고 재미있게 배워요.</p>
      <div class="kinds"><span>🎮 게임</span><span>📖 웹툰</span><span>🗂️ 카드뉴스</span><span>🎬 동영상</span><span>📰 뉴스</span></div>
    </div>
    <div class="stage">
      <span class="bubble">안녕하세요! 저는 <b>공듀</b>예요.<br>어떤 공부부터 해 볼까요?</span>
      <span class="spark s1">✦</span><span class="spark s2">✦</span>
      @{[ gdimg('', 'gd', '공정위 교육 캐릭터 공듀') ]}
    </div>
  </header>

  <h2 class="sec-title">교육 분야 고르기 <small>7개 분야</small></h2>
  <div class="grid">
$tiles    <div class="help">
      <h3>🆘 피해를 입었다면</h3>
      <p>혼자 고민하지 말고 바로 상담하세요.</p>
      <a href="tel:1372"><b>1372</b>소비자상담센터</a>
      <a href="https://www.ftc.go.kr" target="_blank" rel="noopener"><b>⚖️</b>공정거래위원회 홈페이지 ↗</a>
    </div>
  </div>
@{[ fill($FOOT, '') ]}</div>
</body>
</html>
H
  spit('index.html', $html);
}

# ================= 분야 허브 + 목록 페이지 =================
my $nav_all = sub { my $cur = shift;
  join '', map { my $on = $_->{id} eq $cur ? ' class="on"' : ''; qq{<a$on href="../$_->{id}/">$_->{ic} $_->{nm}</a>} } @S };

for my $s (@S) {
  next if $s->{id} eq 'ecommerce';
  my $id = $s->{id}; mkdir $id unless -d $id;
  my $vars = "--c1:$s->{c1};--c2:$s->{c2}";

  # ---- 허브 ----
  my $cats = '';
  for my $c (@CAT) {
    my $n = $s->{cnt}{$c->{k}}; my $lab = cntlabel($c->{k}, $n);
    my $cls = 'cat c-' . $c->{k} . ($c->{big} ? ' big' : '') . ($n ? '' : ' empty');
    my $desc = $c->{ds}; $desc =~ s/%N%/$s->{nm}/g;
    $cats .= <<"C";
    <a class="$cls" href="$c->{f}.html">
      <div class="thumb" style="background-image:linear-gradient(135deg,$c->{g})"><span class="temo">$c->{ic}</span>@{[ gdimg('../', 'tgd', '') ]}<span class="badge@{[ $n ? '' : ' soon' ]}">$lab</span></div>
      <div class="cbody">
        <h2>$c->{ic} $c->{n}</h2>
        <p>$desc</p>
        <span class="go" style="background:$c->{col}">$c->{go}</span>
      </div>
    </a>
C
  }
  my $chips = join '', map { "<span>$_</span>" } @{ $s->{chips} };
  my $hub = <<"H";
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="$s->{c1}">
<title>공듀 — $s->{nm} 교육</title>
<style>
@{[ fill($FONTS, '../') ]}*{box-sizing:border-box}
:root{$vars}
body{margin:0;min-height:100vh;font-family:'GmarketSans',"Malgun Gothic",sans-serif;color:#1d2433;padding:22px 16px 50px;word-break:keep-all;overflow-x:hidden;
  background:radial-gradient(ellipse at 80% 10%,color-mix(in srgb,var(--c2) 55%,transparent),transparent 50%),linear-gradient(160deg,#121a3e,var(--c1) 55%,#0d1430);background-attachment:fixed}
body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.3;background-image:radial-gradient(circle,rgba(255,255,255,.55) 1px,transparent 1.6px);background-size:46px 46px}
.wrap{max-width:1040px;margin:0 auto}
.home{display:inline-block;color:#fff;text-decoration:none;font-size:14px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);border-radius:99px;padding:8px 16px}
.home:hover{background:rgba(255,255,255,.24)}
.hero{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;margin:10px 0 30px;text-align:center}
.hero .ttl{grid-column:2;padding:0 6px 8px;position:relative;z-index:2}
.tag{display:inline-block;color:#fff;font-size:13px;letter-spacing:1px;background:linear-gradient(90deg,var(--c1),var(--c2));border:1px solid rgba(255,255,255,.35);border-radius:99px;padding:7px 16px;box-shadow:0 4px 12px rgba(0,0,0,.35)}
.logo{position:relative;font-family:'Yangjin',sans-serif;font-weight:400;margin:14px 0 16px;line-height:.98;font-size:clamp(52px,9vw,100px);transform:rotate(-4deg);animation:logoIn .9s cubic-bezier(.3,1.5,.5,1) both}
.logo span{display:block;padding:.12em .06em;margin:-.12em 0;background-clip:text;-webkit-background-clip:text;color:transparent;
  filter:drop-shadow(.035em 0 0 #0b1236) drop-shadow(-.035em 0 0 #0b1236) drop-shadow(0 .035em 0 #0b1236) drop-shadow(0 -.035em 0 #0b1236) drop-shadow(0 .09em 0 var(--c1)) drop-shadow(0 .14em .12em rgba(0,0,0,.45))}
.logo .l1{font-size:.5em;letter-spacing:.06em;background-image:linear-gradient(180deg,#fff 35%,#dbe4f5)}
.logo .l2{font-size:1em;margin-top:.02em;background-image:linear-gradient(180deg,#fff8c4 8%,#ffd34d 45%,#ff9a1f 75%,#ff6a3d)}
.slogan{display:inline-block;font-family:'Yangjin',sans-serif;color:#fff;font-size:clamp(17px,2.6vw,24px);background:rgba(10,16,48,.72);border:2px solid #ffd34d;border-radius:99px;padding:.35em 1.1em;box-shadow:0 4px 14px rgba(0,0,0,.35);animation:epIn .9s .25s cubic-bezier(.3,1.5,.5,1) both}
.slogan em{font-style:normal;color:#ffd34d}
.desc{color:#e5ebf7;font-size:15px;margin:12px 0 8px;line-height:1.6;font-family:"Malgun Gothic",sans-serif}
.chips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
.chips span{background:rgba(255,255,255,.16);color:#fff;border-radius:99px;padding:5px 12px;font-size:13px}
.ch{display:block;filter:drop-shadow(0 10px 16px rgba(0,0,0,.5));pointer-events:none}
.ch.guide{justify-self:end;width:clamp(130px,22vw,250px);animation:bob 3.2s ease-in-out infinite}
.emb{justify-self:start;position:relative;width:clamp(120px,18vw,200px);aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:clamp(60px,9vw,100px);
  background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.4),transparent 55%),linear-gradient(135deg,var(--c2),var(--c1));border:5px solid #ffd34d;box-shadow:0 10px 0 rgba(0,0,0,.25),0 0 40px color-mix(in srgb,var(--c2) 60%,transparent);margin-bottom:16px;animation:bob 3.6s ease-in-out infinite reverse}
.emb::before{content:"";position:absolute;inset:-14px;border-radius:50%;border:3px dashed rgba(255,211,77,.55);animation:spin 18s linear infinite}
.emb small{position:absolute;bottom:-14px;background:#ffd34d;color:#3a2150;font-size:13px;border-radius:99px;padding:5px 12px;white-space:nowrap}
.bubble{position:absolute;left:0;top:4px;background:#fff;color:#1F3864;border-radius:16px;padding:8px 13px;font-size:clamp(12px,1.4vw,15px);box-shadow:0 4px 0 rgba(0,0,0,.25);white-space:nowrap;z-index:4}
.bubble::after{content:"";position:absolute;bottom:-8px;right:34px;border:8px solid transparent;border-bottom:0;border-top-color:#fff}
\@keyframes logoIn{from{opacity:0;transform:rotate(-4deg) scale(.4)}to{opacity:1;transform:rotate(-4deg) scale(1)}}
\@keyframes epIn{from{opacity:0;transform:translateY(14px) scale(.8)}to{opacity:1;transform:none}}
\@keyframes bob{50%{transform:translateY(-10px)}}
\@keyframes spin{to{transform:rotate(360deg)}}
.sec-title{display:flex;align-items:center;gap:12px;color:#fff;font-family:'Yangjin',sans-serif;font-size:22px;margin:0 0 14px}
.sec-title::after{content:"";flex:1;height:2px;background:linear-gradient(90deg,rgba(255,211,77,.8),transparent)}
.cats{display:grid;grid-template-columns:repeat(6,1fr);gap:18px}
.cat{grid-column:span 2;display:flex;flex-direction:column;text-decoration:none;background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 10px 0 rgba(0,0,0,.25);transition:transform .15s,box-shadow .15s}
.cat.big{grid-column:span 3}
.cat:hover{transform:translateY(-5px);box-shadow:0 15px 0 rgba(0,0,0,.25)}
.thumb{height:170px;position:relative;overflow:hidden}
.cat.big .thumb{height:210px}
.temo{position:absolute;left:18px;bottom:6px;font-size:84px;line-height:1;opacity:.9;filter:drop-shadow(0 4px 8px rgba(0,0,0,.3))}
.tgd{position:absolute;right:10px;bottom:-4px;height:104%;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))}
.badge{position:absolute;left:12px;top:12px;background:rgba(0,0,0,.6);color:#fff;border-radius:99px;padding:6px 13px;font-size:13px}
.badge.soon{background:#fff;color:#1F3864}
.cbody{padding:16px 20px 20px;display:flex;flex-direction:column;flex:1}
.cat h2{margin:0 0 6px;color:#1F3864;font-size:24px}
.cat p{margin:0 0 14px;font-size:14px;line-height:1.6;color:#3a4256;font-family:"Malgun Gothic",sans-serif;flex:1}
.go{display:block;text-align:center;color:#fff;border-radius:14px;padding:12px 6px;font-size:16px}
.cat.empty .go{opacity:.75}
.others{margin:34px 0 0}
.others nav{display:flex;flex-wrap:wrap;gap:8px}
.others a{color:#fff;text-decoration:none;font-size:14px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);border-radius:99px;padding:8px 14px}
.others a:hover{background:rgba(255,255,255,.24)}
.others a.on{background:#ffd34d;color:#3a2150;border-color:#ffd34d}
.foot{margin:40px auto 0;padding:22px 16px 0;border-top:1px solid rgba(255,255,255,.18);display:flex;align-items:center;justify-content:center;gap:16px;color:#dbe4f5;text-align:left}
.foot img{height:52px;width:auto;background:#fff;border-radius:10px;padding:6px 10px}
.foot b{display:block;color:#fff;font-size:18px}
.foot span{font-size:13px;opacity:.8}
\@media(max-width:820px){.cats{grid-template-columns:1fr 1fr}.cat,.cat.big{grid-column:span 1}.cat.c-news{grid-column:1/-1}}
\@media(max-width:620px){
  .hero{grid-template-columns:1fr 1fr}
  .hero .ttl{grid-column:1/-1;grid-row:1}
  .ch.guide{width:130px;justify-self:center}.emb{justify-self:center;width:110px;font-size:56px}
  .bubble{display:none}
  .cats{grid-template-columns:1fr}.cat,.cat.big,.cat.c-news{grid-column:auto}
  .thumb,.cat.big .thumb{height:160px}
}
</style>
</head>
<body>
<div class="wrap">
  <a class="home" href="../">🏠 공듀 홈 · 공정거래 교육 7개 분야</a>
  <header class="hero">
    <span class="bubble">$s->{bub}</span>
    @{[ gdimg('../', 'ch guide', '공듀') ]}
    <div class="ttl">
      <span class="tag">$s->{ic} $s->{law} · 공듀의 공정거래 교실</span>
      <h1 class="logo"><span class="l1">공듀와 함께 배우는</span><span class="l2">$s->{nm}</span></h1>
      <div class="slogan">$s->{sl}</div>
      <p class="desc">$s->{ds}</p>
      <div class="chips">$chips</div>
    </div>
    <div class="emb">$s->{ic}<small>$s->{law}</small></div>
  </header>

  <h2 class="sec-title">학습 자료 열기</h2>
  <div class="cats">
$cats  </div>
  <section class="others">
    <h2 class="sec-title">다른 분야 보기</h2>
    <nav>@{[ $nav_all->($id) ]}</nav>
  </section>
@{[ fill($FOOT, '../') ]}</div>
</body>
</html>
H
  spit("$id/index.html", $hub);

  # ---- 목록 페이지 5종 ----
  for my $c (@CAT) {
    my $tpl = slurp($c->{k} eq 'video' ? 'ecommerce/videos.html' : $c->{k} eq 'news' ? 'ecommerce/news.html' : 'ecommerce/cardnews.html');
    my $items = $s->{c}{$c->{k}} // [];
    my $sl = $c->{sl}; $sl =~ s/%N%/$s->{nm}/g;
    my $ds = $c->{ds}; $ds =~ s/%N%/$s->{nm}/g;
    my $banner = <<"B";
  <a class="back" href="./">← $s->{nm} 처음으로</a>
  <header class="banner" style="background:$c->{b}">
    <span class="bicon">$c->{bic}</span>
    <div class="btxt">
      <span class="btag">$s->{ic} $s->{nm} · $c->{tag}</span>
      <h1>$c->{ic} $c->{n}</h1>
      <p class="bslogan">$sl</p>
      <p class="bdesc">$ds</p>
      <div class="chips">$chips</div>
    </div>
    @{[ gdimg('../', 'bch', '공듀') ]}
  </header>
B
    my $soon = qq{    <div class="soon"><big>$c->{ic}</big>$s->{nm} $c->{n}@{[ @$items ? ' 더' : '' ]} 준비 중이에요<br><small>공듀가 곧 가져올게요!</small></div>\n};
    my $grid = qq{  <div class="games">\n    <!-- $c->{n} 카드는 여기에 같은 모양으로 추가 -->\n} . join('', @$items) . $soon . qq{  </div>\n};
    my $t = $tpl;
    $t =~ s{<title>.*?</title>}{<title>공듀 · $s->{nm} — $c->{n}</title>}s;
    $t =~ s{<meta name="theme-color" content="[^"]*">}{<meta name="theme-color" content="$s->{c1}">};
    $t =~ s{  <a class="back" href="\./">.*?</header>\n}{$banner}s or die "banner $id $c->{k}";
    $t =~ s{  <div class="games">.*?\n  </div>\n}{$grid}s or die "grid $id $c->{k}";
    $t =~ s{  <p class="src">.*?</p>\n}{}s unless @$items;
    $t =~ s{</style>}{.soon small{font-size:14px;opacity:.8}\n.bch{max-height:280px}\n</style>};
    spit("$id/$c->{f}.html", $t);
  }
}
