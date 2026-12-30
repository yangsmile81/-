#!/usr/bin/perl
# 웹툰 「저울의 품격」 분야별 회차 페이지 만들기
#   webtoon/index.html(한 글자 다른 등불)의 화면·말풍선 엔진을 그대로 쓰고, 글자만 바꿔 webtoon-<분야>/index.html 생성
#   대본은 webtoon-<분야>/script.js (WEBTOON 객체), 그림은 webtoon-<분야>/panels/cover.jpg, p01.jpg ~
#   실행: github 폴더에서  perl tools/gen-toons.pl
use strict; use warnings; use utf8;
binmode STDOUT, ':utf8';
sub slurp { my $f = shift; open my $h, '<:utf8', $f or die "$f: $!"; local $/; my $s = <$h>; close $h; $s }
sub spit  { my ($f, $s) = @_; open my $h, '>:utf8', $f or die "$f: $!"; print $h $s; close $h; print "wrote $f\n" }

my @EP = (
 { id=>'multilevel',  nm=>'다단계 판매', no=>1, ep=>'부자 되는 지름길?',   tag=>'다단계 판매 웹툰',
   p=>'세 번째 낙방한 유생 도윤, 친구가 내민 150만 원짜리 화장품 세트를 꼭 사야 할까?', c=>['#4c1d95','#8b5cf6'] },
 { id=>'franchise',   nm=>'가맹사업',   no=>2, ep=>'오늘만 할인되는 계약', tag=>'가맹사업 웹툰',
   p=>'은퇴한 군관 장만복의 국밥집 꿈, 오늘 계약해야만 할인이라는데…?', c=>['#9a3412','#f97316'] },
 { id=>'advertising', nm=>'표시광고',   no=>3, ep=>'인생템의 비밀',       tag=>'표시광고 웹툰',
   p=>'크리에이터 지망생 하리가 반한 "내 돈 내산 인생템", 정말 광고가 아니었을까?', c=>['#9f1239','#f43f5e'] },
 { id=>'subcontract', nm=>'수급사업자',     no=>4, ep=>'계약서는 나중에?',    tag=>'수급사업자 웹툰',
   p=>'큰 주문을 받은 대장장이 무쇠, 계약서 없이 일부터 시작했는데…', c=>['#115e59','#14b8a6'] },
 { id=>'darkpattern', nm=>'다크패턴',   no=>5, ep=>'무료 체험의 함정',    tag=>'다크패턴 웹툰',
   p=>'바쁜 역관 서진, "첫 달 무료"라더니 한 달 뒤 날아온 결제 알림!', c=>['#3730a3','#8b5cf6'] },
 { id=>'installment', nm=>'할부거래',   no=>6, ep=>'할부의 유혹',         tag=>'할부거래 웹툰',
   p=>'떡집 복순 할매가 12개월 할부로 산 안마의자, 되돌릴 수 있을까?', c=>['#854d0e','#eab308'] },
 { id=>'installment', dir=>'installment-2', nm=>'할부거래', no=>7, ep=>'2화 · 공짜라던 안마의자', tag=>'할부거래 웹툰',
   p=>'상조만 들면 안마의자가 공짜라는데, 서류는 왜 두 장일까?', c=>['#854d0e','#eab308'] },
 { id=>'ecommerce', dir=>'ecommerce-2', nm=>'전자상거래', no=>8, ep=>'2화 · 은호 공방의 첫 주문', tag=>'전자상거래 웹툰', ai=>1,
   p=>'한지 등을 만드는 은호, 온라인 가게를 열면 무엇부터 챙겨야 할까?', c=>['#1e3a8a','#3b82f6'] },
 { id=>'multilevel', dir=>'multilevel-2', nm=>'다단계 판매', no=>9, ep=>'2화 · 수당표의 숫자', tag=>'다단계 판매 웹툰', ai=>1,
   p=>'준법담당이 된 도윤, 새 수당표의 합계가 어딘가 이상한데…?', c=>['#4c1d95','#8b5cf6'] },
 { id=>'franchise', dir=>'franchise-2', nm=>'가맹사업', no=>10, ep=>'2화 · 본부가 된 국밥집', tag=>'가맹사업 웹툰', ai=>1,
   p=>'소문난 국밥집 사장 장만복, 가맹점을 내려면 무엇부터 해야 할까?', c=>['#9a3412','#f97316'] },
 { id=>'advertising', dir=>'advertising-2', nm=>'표시광고', no=>11, ep=>'2화 · 하리의 첫 기획', tag=>'표시광고 웹툰', ai=>1,
   p=>'광고 기획자가 된 하리, 협찬 표시를 빼 달라는 부탁을 받았다!', c=>['#9f1239','#f43f5e'] },
 { id=>'subcontract', dir=>'subcontract-2', nm=>'수급사업자', no=>12, ep=>'2화 · 이번엔 내가 맡길 차례', tag=>'수급사업자 웹툰', ai=>1,
   p=>'일을 맡기는 쪽이 된 대장장이 무쇠, 무엇부터 챙겨야 할까?', c=>['#115e59','#14b8a6'] },
 { id=>'darkpattern', dir=>'darkpattern-2', nm=>'다크패턴', no=>13, ep=>'2화 · 해지 단추를 찾아라', tag=>'다크패턴 웹툰', ai=>1,
   p=>'번역 앱을 만든 서진, 해지 단추는 어디에 두어야 할까?', c=>['#3730a3','#8b5cf6'] },
);

my $tpl = slurp('webtoon/index.html');
for my $e (@EP) {
  my $t = $tpl; my $id = $e->{id}; my $dir = $e->{dir} // $id; my ($c1, $c2) = @{ $e->{c} };
  $t =~ s{<title>.*?</title>}{<title>저울의 품격 · $e->{nm} 편 — $e->{ep}</title>}s;
  $t =~ s{href="\.\./ecommerce/webtoons\.html"}{href="../$id/webtoons.html"};
  $t =~ s{linear-gradient\(160deg,#2a2f6b,#5b3c8f 55%,#f08a24\)}{linear-gradient(160deg,$c1,$c2)};
  $t =~ s{<span class="tag">.*?</span>}{<span class="tag">$e->{tag}</span>};
  $t =~ s{<h1 class="logo">.*?</h1>}{<h1 class="logo"><span class="l1">저울의</span><span class="l2">품격</span></h1>}s;
  $t =~ s{<div class="ep"><b>.*?</b>.*?</div>}{<div class="ep"><b>$e->{nm} 편</b>$e->{ep}</div>};
  $t =~ s{(<div class="ep">.*?</div>\s*)<p>.*?</p>}{$1<p>$e->{p}</p>}s;
  $t =~ s{<h2>[^<]*만물장터[^<]*약속</h2>}{<h2>$e->{nm} 핵심 수칙 3</h2>};
  $t =~ s{<p class="lead">.*?</p>}{<p class="lead">공듀처럼 당황하지 않도록, 이것만 기억해요!</p>};
  $t =~ s{<div class="calls">.*?</div>}{<div class="calls">
      <a href="tel:1372"><b>1372</b><span>소비자상담센터</span></a>
      <a href="https://www.ftc.go.kr" target="_blank" rel="noopener"><b>공정위</b><span>누리집 신고·정보공개 ↗</span></a>
    </div>}s;
  my $prevbtn = ($id eq 'ecommerce' && $dir eq 'ecommerce-2') ? qq{\n      <a class="btn" href="../webtoon/">← 이전 화 · 한 글자 다른 등불</a>} : '';
  $t =~ s{<div class="btns">.*?</div>}{<div class="btns">$prevbtn
      <a class="btn alt" href="../$id/games.html">게임으로 연습하기 ▶</a>
      <a class="btn" href="../$id/">$e->{nm} 처음으로</a>
    </div>}s;
  $t =~ s{<p class="credit">.*?</p>}{<p class="credit">그림: ChatGPT 이미지 생성 · 대본·편집: 공정위 에듀 공듀 · 법 내용은 공정위 누리집·법령 원문 기준</p>};
  $t =~ s{const PARTS = \{.*?\};}{const PARTS = WEBTOON.parts || {};}s or die "parts $id";
  $t =~ s{그림: ChatGPT 이미지 생성}{그림: AI 이미지 생성} if $e->{ai};
  $t =~ s{</style>}{.panel{padding-top:15%;background:#fff}\n\@media(max-width:560px){.panel{padding-top:21%}}\n</style>} if $e->{ai};   # 말풍선이 얼굴을 가리지 않게 컷 위에 자리를 둠
  # 캐릭터별 말풍선 색 (공듀 연보라, 호위조사관 남색 계열)
  $t =~ s{</style>}{.who-gongdu.say,.who-gongdu.shout,.who-gongdu.think{background:#f6eeff}.who-gongdu.say::after{background:#f6eeff}
.who-guard.say{background:#e8eef9;border-color:#1F3864}.who-guard.say::after{background:#e8eef9;border-color:#1F3864}
.who-hero.say,.who-hero.shout,.who-hero.think{background:#fff6dc}.who-hero.say::after{background:#fff6dc}
</style>};
  mkdir "webtoon-$dir" unless -d "webtoon-$dir";
  mkdir "webtoon-$dir/panels" unless -d "webtoon-$dir/panels";
  spit("webtoon-$dir/index.html", $t);
}
