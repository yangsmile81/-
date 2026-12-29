#!/usr/bin/perl
# 「진짜일까? 가짜일까?」 분야별 편 만들기 — real-or-fake/ 의 pc·mobile·index.html 을 복사해 quiz-<분야>/ 에 씀
# 그림·글꼴·효과음·엔진은 ../real-or-fake/ 것을 함께 쓰고, 문제는 quiz-<분야>/data.js 에 따로 둠
# 실행: github 폴더에서  perl tools/gen-games.pl
use strict; use warnings;

my %G = (
  multilevel => {
    nm => "다단계 판매", steps => "다단계 바로 알기 5단계",
    lead => "부업 권유, 가입 조건, 후원수당…<br>합법과 불법을 가려내는 눈을 길러 봐요!",
    hot => "피해가 의심되면 <b>1372</b> 소비자상담센터 · 불법 피라미드는 <b>112</b>나 공정위에 신고",
    calls => [["tel:1372", "1372", "소비자상담센터"], ["tel:112", "112", "경찰 신고"], ["https://www.ftc.go.kr", "공정위", "사업자 조회"]] },
  franchise => {
    nm => "가맹사업", steps => "든든한 창업 5단계",
    lead => "정보공개서, 가맹금, 필수품목…<br>계약 전후에 꼭 확인할 것을 찾아봐요!",
    hot => "가맹 분쟁은 <b>한국공정거래조정원</b>에 조정 신청 · 법 위반은 <b>공정거래위원회</b>에 신고",
    calls => [["https://www.kofair.or.kr", "조정원", "분쟁조정<br>신청"], ["https://franchise.ftc.go.kr", "조회", "정보공개서"], ["https://www.ftc.go.kr", "공정위", "신고·상담"]] },
  advertising => {
    nm => '표시광고', steps => '광고 똑똑이 5단계',
    lead => '뒷광고, 과장 광고, 가짜 할인…<br>광고 속 함정을 찾아내는 눈을 길러 봐요!',
    hot => '피해가 의심되면 <b>1372</b> 소비자상담센터 · 부당한 광고는 <b>국민신문고</b>로 공정위에 신고',
    calls => [['tel:1372', '1372', '소비자상담센터'], ['https://www.epeople.go.kr', '신고', '국민신문고<br>(공정위)'], ['https://www.ftc.go.kr', '공정위', '누리집']] },
  darkpattern => {
    nm => '다크패턴', steps => '다크패턴 피하기 5단계',
    lead => '숨은 갱신, 미리 체크된 칸, 해지 방해…<br>눈속임 화면을 찾아내 봐요!',
    hot => '피해가 의심되면 <b>1372</b> 소비자상담센터 · 다크패턴은 <b>국민신문고</b>로 공정위에 신고',
    calls => [['tel:1372', '1372', '소비자상담센터'], ['https://www.epeople.go.kr', '신고', '국민신문고<br>(공정위)'], ['https://www.ftc.go.kr', '공정위', '누리집']] },
  subcontract => {
    nm => '하도급', steps => '공정 하도급 5단계',
    lead => '계약서, 대금, 기술자료…<br>사장님이 되어 불공정 하도급을 찾아내 봐요!',
    hot => '하도급법 위반은 <b>공정거래위원회</b>에 신고 · 분쟁은 <b>한국공정거래조정원</b>에 조정 신청',
    calls => [['https://www.ftc.go.kr', '공정위', '신고·상담'], ['https://www.kofair.or.kr', '조정원', '분쟁조정<br>신청'], ['https://www.epeople.go.kr', '신고', '국민신문고']] },
  installment => {
    nm => '할부거래', steps => '안심 할부 5단계',
    lead => '할부 철회, 카드사 항변, 상조 해약…<br>내 권리를 지키는 눈을 길러 봐요!',
    hot => '피해가 의심되면 <b>1372</b> 소비자상담센터 · 상조 조회·환급금 계산은 <b>내상조 찾아줘</b>',
    calls => [['tel:1372', '1372', '소비자상담센터'], ['https://www.mysangjo.or.kr', '조회', '내상조<br>찾아줘'], ['https://www.ftc.go.kr', '공정위', '누리집']] },
);

sub slurp { my $f = shift; open my $h, '<:raw', $f or die "$f: $!"; local $/; <$h> }
sub spit  { my ($f, $t) = @_; open my $h, '>:raw', $f or die "$f: $!"; print $h $t; close $h }
sub must  { my ($t, $re, $to, $f) = @_; $$t =~ s/$re/$to/g or die "바꿀 곳 없음: $f $re\n" }

for my $id (sort keys %G) {
  my $g = $G{$id}; my $dir = "quiz-$id"; -d $dir or mkdir $dir or die $!;
  -f "$dir/data.js" or die "$dir/data.js 가 없어요\n";
  for my $f (qw(pc.html mobile.html index.html)) {
    my $t = slurp("real-or-fake/$f");  $t =~ s/\xC2\xA0/ /g;   # 줄바꿈 다듬기로 붙은 빈칸 되돌림
    must(\$t, qr{href="common/core\.css"}, 'href="../real-or-fake/common/core.css"', $f);
    $t =~ s{url\(assets/}{url(../real-or-fake/assets/}g;   # mobile 은 배경을 엔진이 넣음
    $t =~ s{<title>진짜일까\? 가짜일까\? — }{<title>진짜일까? 가짜일까? $g->{nm} 편 — };
    if ($f eq 'index.html') {
      must(\$t, qr{<p class="sub">}, qq{<p class="sub" style="margin-bottom:6px">$g->{nm} 편</p>\n  <p class="sub">}, $f);
      must(\$t, qr{결과 화면에서 1372 · 112 · 118 바로 전화}, '결과 화면에서 상담·신고 바로 연결', $f);
    } else {
      must(\$t, qr{src="common/data\.js"}, 'src="data.js"', $f);
      must(\$t, qr{src="common/engine\.js"}, 'src="../real-or-fake/common/engine.js"', $f);
      must(\$t, qr{data-back="\.\./ecommerce/games\.html"}, qq{data-back="../$id/games.html"}, $f);
      must(\$t, qr{안심쇼핑 탐정단 · 전자상거래 소비자교육}, "저울의 품격 · $g->{nm} 교육", $f);
      must(\$t, qr{광고, 문자, 중고거래 채팅, 결제 화면…<br>사기를 찾아내는 눈을 길러 봐요!}, $g->{lead}, $f);
      must(\$t, qr{꼭 기억해요! 안심쇼핑 5단계}, "꼭 기억해요! $g->{steps}", $f);
      if ($f eq 'pc.html') {
        must(\$t, qr{<div class="hotline">.*?</div>}, qq{<div class="hotline">$g->{hot}</div>}, $f);
      } else {
        my $c = join "\n", map { my ($h, $b, $l) = @$_; my $x = $h =~ /^http/ ? ' target="_blank" rel="noopener"' : '';
          qq{        <a class="call" href="$h"$x><b>$b</b>$l</a>} } @{ $g->{calls} };
        $t =~ s{(<div class="calls">\n).*?(\n      </div>)}{$1$c$2}s or die "calls 없음: $f\n";
        must(\$t, qr{번호를 누르면 바로 전화를 걸 수 있어요\.}, '누르면 바로 전화하거나 누리집으로 이동해요.', $f);
      }
    }
    spit("$dir/$f", $t);
  }
  print "$dir: pc·mobile·index 완료\n";
}
