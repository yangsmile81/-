#!/usr/bin/perl
# 줄바꿈 다듬기: 뜻이 한 덩어리인 말(일곱 가지, 7일 안에, 생활 속, 할 수 …)이 줄 끝에서 갈라지지 않게
# 사이의 띄어쓰기를 줄바꿈 없는 공백(U+00A0)으로 바꾸고, 제목은 줄 길이를 고르게(text-wrap:balance) 맞춘다.
# 사용: perl tools/keep-phrases.pl            (저장소 안 모든 .html)
#       perl tools/keep-phrases.pl a.html b.html
# 여러 번 돌려도 결과가 같다. 태그·속성·<script>·<style> 안은 건드리지 않는다.
use strict; use warnings; use utf8;
use File::Find;
binmode STDOUT, ':utf8';
my $root = $0 =~ s{[\\/]tools[\\/][^\\/]+$}{}r; $root = '.' if $root eq $0;
my @files = @ARGV;
find(sub { push @files, $File::Find::name if /\.html$/ && $File::Find::name !~ m{[\\/]\.git[\\/]} }, $root) unless @files;

my $NB = "\x{a0}";
my $NUM = qr/(?:\d[\d,.]*|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스무|몇|여러|수십|수백|수천)/;
my $UNIT = qr/(?:가지|개월|개|명|곳|번째|번|살|일|달|해|년|주|시간|분|초|원|만|억|천|편|화|종|건|단계|배|차례|권|장|줄|쪽|회|대|점|퍼센트|%|세트|통|켤레|벌)/;
my $DEP = qr/(?:수|것|때|중|속|안|후|전|뒤|앞|등|및|간|번째|만큼|대로|뿐|채|척|듯)/;
my $CSS = '<style id="keep-phrases">h1,h2,h3,.kicker{text-wrap:balance}p,li,dd,td,figcaption,small{text-wrap:pretty}body{word-break:keep-all;overflow-wrap:break-word}</style>';

sub fix_text {
  my $t = shift;
  return $t unless $t =~ /[가-힣]/;
  1 while $t =~ s/(?<![\S])($NUM) +($UNIT)(?![가-힣A-Za-z]{3})/$1$NB$2/g;   # 일곱 가지, 7 일, 30 만
  1 while $t =~ s/(만|억|천) +(원)/$1$NB$2/g;                               # 만 원
  1 while $t =~ s/([가-힣A-Za-z0-9]) +($DEP)(?=[가-힣]{0,2}(?:[\s,.·…!?)」』”’]|$))/$1$NB$2/g;  # 생활 속, 할 수, 7일 안
  1 while $t =~ s/(수) +(있|없)/$1$NB$2/g;                                   # 수 있어요
  # 조사·어미가 붙지 않은 명사는 바로 뒤 낱말과 한 덩어리로(거래 피해를, 신고 실습까지). 두 낱말씩만, 너무 길면 묶지 않음
  my @w = split /( +)/, $t;
  for (my $i = 0; $i + 2 <= $#w; $i += 2) {
    my ($a, $b) = ($w[$i], $w[$i + 2]);
    next unless $a =~ /[가-힣]{2,}$/ && $a !~ /[\x{a0}]/ && $b =~ /^[가-힣]/;
    next if $a =~ /(?:은|는|이|가|을|를|의|에|서|로|와|과|도|만|께|며|면|니|다|요|죠|지|게|해|아|어|여|든|나|야|랑|던|는데|한|할|된|될|인|일|운|른|은|던|며|라|자|듯|처럼|보다|까지|부터|마다|에게|한테)$/;
    next if length($a) + length($b) > 11;
    $w[$i + 1] = $NB; $i += 2;   # 묶은 뒤 낱말은 다음 묶음의 앞이 되지 않게 건너뜀
  }
  $t = join '', @w;
  $t;
}

my ($n, $changed) = (0, 0);
for my $f (@files) {
  open my $fh, '<:raw', $f or next; local $/; my $raw = <$fh>; close $fh;
  my $s = eval { my $x = $raw; utf8::decode($x) or die; $x } // next;
  my $orig = $s;
  my @p = split /(<script\b.*?<\/script>|<style\b.*?<\/style>|<!--.*?-->|<[^>]*>)/si, $s;
  for my $i (0 .. $#p) { next if $p[$i] =~ /^</; $p[$i] = fix_text($p[$i]); }
  $s = join '', @p;
  $s =~ s{</head>}{$CSS</head>}i unless $s =~ /id="keep-phrases"/;
  $n++;
  next if $s eq $orig;
  utf8::encode($s);
  open my $out, '>:raw', $f or die "$f: $!"; print $out $s; close $out; $changed++;
}
print "줄바꿈 다듬기: ${n}개 중 ${changed}개 수정\n";
