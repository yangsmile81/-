#!/usr/bin/perl
# 공용 페이지 내비 넣기 — 홈(index.html)을 뺀 모든 하위 HTML 페이지 맨 위에
#   <nav class="sitenav"> ← 뒤로가기 · ⌂ 메인으로 를 넣고 common/site-nav.css·js 를 연결한다.
#   사용: perl tools/site-nav.pl            (저장소 안 모든 .html)
#         perl tools/site-nav.pl a.html b.html
#   생성기(tools/gen-site.pl 등)로 페이지를 다시 만든 뒤 한 번 돌린다. 여러 번 돌려도 결과가 같다.
use strict; use warnings; use File::Find;
use Cwd 'abs_path';

my $root = $0 =~ s{[\\/]tools[\\/][^\\/]+$}{}r; $root = '.' if $root eq $0 || $root eq '';
$root = abs_path($root);
my @files = @ARGV;
unless (@files) {
  find(sub {
    return unless /\.html$/;
    my $p = $File::Find::name;
    return if $p =~ m{[\\/]\.git[\\/]};
    push @files, $p;
  }, $root);
}

sub rel_clean {
  my $p = shift;
  $p =~ s{\\}{/}g;
  $p =~ s{^\Q$root\E/?}{};
  $p =~ s{^\./}{};
  return $p;
}

sub inject_one {
  my $file = shift;
  my $rel = rel_clean($file);
  return 0 if $rel eq 'index.html';            # 홈 페이지는 그대로
  return 0 if $rel =~ m{^edu/};                 # 신규자교육 설치형 앱(별도 화면)
  return 0 if $rel =~ m{^_qa/};                  # 내부 점검 도구(배포 전 제거)
  open my $fh, '<:raw', $file or return 0;
  local $/; my $raw = <$fh>; close $fh;
  return 0 if $raw =~ /http-equiv\s*=\s*["']?refresh/i;   # 자동 이동 안내 페이지(옛 주소·옛 과목)
  my $s = $raw;
  my $orig = $s;
  # 예전에 넣은 것이 있으면 깨끗이 걷어내고 한 번만 다시 넣는다(여러 번 돌려도 같은 결과)
  $s =~ s{<link[^>]*common/site-nav\.css[^>]*>\n}{}g;
  $s =~ s{<script[^>]*common/site-nav\.js[^>]*></script>\n}{}g;
  $s =~ s{\n<nav class="sitenav[^\n]*?</nav>\n}{}g;

  # 웹툰의 예전 '‹ 목록' 알약은 공용 내비로 통합한다
  $s =~ s{\s*<a class="backbtn"[^>]*>.*?</a>}{\n}s;

  my @dirs = split m{/}, $rel; my $base = pop @dirs;
  my $depth = scalar @dirs;
  my $up = '../' x $depth; $up ||= './';
  my $rootlink = $up;

  # 뒤로가기 대체 링크: 바로 위 폴더부터 index.html 이 있는 가장 가까운 상위 폴더
  my $back = $rootlink;
  my $start = ($base eq 'index.html') ? 1 : 0;
  for my $n ($start .. $depth) {
    my @d = @dirs; splice(@d, scalar(@d) - $n) if $n;
    my $dir = join('/', @d);
    my $idx = ($dir eq '' ? 'index.html' : "$dir/index.html");
    if (-e $idx) { $back = ('../' x $n) || './'; last; }
  }

  my $extra = '';
  $extra .= ' sn-cardnews' if $rel =~ m{^cardnews/};
  $extra .= ' sn-fixed' if $rel =~ m{^(?:quiz-[a-z]+|real-or-fake|find-the-trap|chat-defense|protocol-[a-z]+)/index\.html$};

  my $nav = qq{<nav class="sitenav$extra" aria-label="페이지 이동"><a class="sn-btn sn-back" href="$back">← 뒤로가기</a><a class="sn-btn sn-home" href="$rootlink">⌂ 메인으로</a></nav>\n};
  my $css = qq{<link rel="stylesheet" href="${up}common/site-nav.css?v=2">\n};
  my $js  = qq{<script src="${up}common/site-nav.js?v=2" defer></script>\n};

  # <head> 끝에 스타일 연결
  if ($s =~ s{</head>}{$css</head>}i) { } else { return 0; }
  # <body ...> 바로 뒤에 내비
  if ($s =~ s{(<body\b[^>]*>)}{$1\n$nav}i) { } else { return 0; }
  # </body> 앞에 스크립트
  if ($s =~ s{</body>}{$js</body>}i) { } else { return 0; }

  return 0 if $s eq $orig;
  open my $out, '>:raw', $file or die "$file: $!";
  print $out $s; close $out;
  return 1;
}

my ($n, $changed) = (0, 0);
for my $f (@files) { $n++; $changed += inject_one($f) ? 1 : 0; }
print "공용 내비: ${n}개 중 ${changed}개 수정\n";
