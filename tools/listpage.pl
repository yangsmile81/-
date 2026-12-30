# 안쪽 목록 페이지 틀 (A안) — gen-site.pl 이 require. 모양은 common/list.css 한 곳에서 관리
use strict; use warnings;
our $LISTV = "a6";                     # list.css 를 고치면 올림(캐시 갱신)
our $BRANDL = '저울<em>의</em> 품격';
my @KINDS = (["learn", "과목 익히기"], ['webtoons', '웹툰'], ['cardnews', '카드뉴스'], ['games', '게임'], ['videos', '동영상'], ['news', '뉴스'],
             ['terms', '용어사전'], ['faq', '자주 묻는 질문'], ['kits', '실무자료'], ['practice', '작성 실습']);
my %KH = (webtoons => '웹툰으로 보는 %N%', cardnews => '%N% 카드뉴스', games => '%N% 게임과 체험 도구', videos => '%N% 동영상', news => '%N% 뉴스',
          terms => '%N% 용어사전', faq => '%N%, 자주 묻는 질문', kits => '%N% 실무자료');
my %KD = (webtoons => '실제 사례를 바탕으로 만든 세로로 넘겨 보는 웹툰이에요.',
          cardnews => '꼭 알아야 할 내용만 골라 한 장씩 넘겨 보는 카드로 정리했어요.',
          games    => '거래 상황을 직접 겪어 보며 배워요. 설치나 가입 없이 바로 시작할 수 있어요.',
          videos   => '15~25초 쇼츠로 핵심을 익히고, 「공정거래위원회 TV」 영상으로 자세히 알아봐요.',
          news     => '방송 뉴스로 보도된 제재 사례와 피해 주의보, 제도 변화 소식이에요.',
          terms    => '어려운 용어를 쉬운 말로 풀었어요. 첫 글자를 고르거나 검색해서 찾아보세요.',
          faq      => '많이 묻는 질문에 공정거래위원회와 정부 누리집 자료로 답했어요.',
          kits     => '점검표, 서식, 사례집을 화면에서 바로 쓰고 인쇄할 수 있어요.');

sub acts  { my $l = ''; while (my ($t, $h) = splice @_, 0, 2) { $l .= sprintf '<a class="go%s%s" href="%s">%s</a>', ($l ? ' sub' : ''), ($t =~ m{^PC} ? ' pc' : $t =~ m{^모바일} ? ' mo' : ''), $h, $t } $l }

# ---------- 자료 카드 ----------
sub ytcard { my ($id, $kind, $len, $title, $desc, $lv) = @_; $lv //= 'h2';
  my $l = $len ? qq{<span class="len">$len</span>} : '';
  qq{    <a class="item yt" href="https://www.youtube.com/watch?v=$id" target="_blank" rel="noopener"><span class="pic"><img src="https://i.ytimg.com/vi/$id/hqdefault.jpg" alt="" loading="lazy">$l</span><div class="tx"><p class="kind">$kind</p><$lv>$title</$lv><p class="d">$desc</p><span class="ext">유튜브에서 보기 ↗</span></div></a>\n} }
sub vid  { my ($id, $date, $len, $tag, $tc, $title, $desc) = @_; ytcard($id, "$tag · $date", $len, $title, $desc, 'h3') }
sub news { my ($id, $ch, $date, $title, $desc) = @_; ytcard($id, "$ch · $date", '', $title, $desc) }

my %GM = (rpg => '육성 게임', guide => '교육 도구', tycoon => '경영 게임', check => '점검 도구', calculator => '계산 도구',
          'real-or-fake' => '상황 체험 · 10개', 'find-the-trap' => '찾기 체험 · 함정 25개', 'chat-defense' => '대화 체험 · 대화 5개');
sub game { my ($emo, $g, $img, $title, $desc, @l) = @_; my @a;
  while (my ($t, $h) = splice @l, 0, 3) { $t =~ s/^.*?(?=PC|모바일|게임|계산)//; push @a, $t, $h }
  my ($k) = $a[1] =~ m{^(?:\.\./)?([\w-]+)/} or die "game $title"; die "shot $k" unless -e "common/shots/$k.jpg";
  my $m = $GM{$k} // ($k =~ /^quiz/ ? '상황 체험 · 10개' : '대응 연습 게임');
  qq{    <article class="item"><span class="pic"><img src="../common/shots/$k.jpg" alt="$title 시작 화면" loading="lazy"></span><div class="tx"><p class="kind">$m</p><h2>$title</h2><p class="d">$desc</p><div class="acts">@{[ acts(@a) ]}</div></div></article>\n} }

sub cover { my ($src, $alt, $kind, $title, $desc, $lab, $href) = @_;
  qq{    <article class="item cover"><span class="pic"><img src="$src" alt="$alt" loading="lazy"@{[ $src =~ m{webtoon-(?!installment)\w+-2/} ? q( style="object-position:50% 100%") : q() ]}></span><div class="tx"><p class="kind">$kind</p><h2>$title</h2><p class="d">$desc</p><div class="acts">@{[ acts($lab, $href) ]}</div></div></article>\n} }
sub split_len { my $d = shift; my $n = ''; $n = $1 if $d =~ s/\s*\(((?:카드 )?\d+[^()]*)\)\s*$//; ($d, $n) }
sub toonitem { my ($id, $ep, $desc, $dir) = @_; $dir //= $id; my $w = $dir eq 'ecommerce' ? 'webtoon' : "webtoon-$dir";
  my ($d, $n) = split_len($desc); cover("../$w/panels/cover.jpg", '웹툰 표지', join(' · ', grep { $_ } '웹툰', $n), $ep, $d, '웹툰 보기', "../$w/") }
sub cnitem { my ($s, $title, $sub, $desc, $href) = @_; my ($k) = $href =~ m{cardnews/([\w-]+)/}; die "card $k" unless -e "common/shots/card-$k.jpg" || $ENV{NOSHOT};
  my ($d, $n) = split_len($desc); $n =~ s/^카드 //; $title =~ s/^#(\d+) //; my $no = $1; $n ||= '7장';
  cover("../common/shots/card-$k.jpg", '카드뉴스 표지', ($k =~ m{-s\d+$} ? "${no}과목 카드뉴스 · $n" : "카드뉴스 $no편 · $n"), $title, $d, '카드뉴스 보기', $href) }
sub kititem { my ($k, $tyn) = @_;
  qq{    <article class="item"><div class="tx"><p class="kind">$tyn · $k->{trk}</p><h2>$k->{t}</h2><p class="d">$k->{d}</p><div class="acts">@{[ acts("$tyn 열기", "kit/$k->{s}.html") ]}</div></div></article>\n} }
sub shortitem { my ($id, $t, $fld) = @_; my $s = $id =~ /^c-|-2$/ ? 26 : 25;
  my $k = $id =~ /^c-/ ? '과목 쇼츠' : $id =~ /-2$/ ? '대응 쇼츠' : '핵심 쇼츠';
  my $trk = $fld && -e "$fld/captions/$id.vtt" ? qq{<track kind="captions" srclang="ko" label="한국어" src="captions/$id.vtt">} : '';
  qq{    <article class="item"><video src="../shorts/$id.mp4" poster="../shorts/$id.jpg" controls playsinline preload="none" aria-label="$t->[0]">$trk</video><div class="tx"><p class="kind">$k · $s초</p><h3>$t->[0]</h3><p class="d">$t->[1]</p><a class="dl" href="../shorts/$id.mp4" download>영상 내려받기</a></div></article>\n} }

# ---------- 공통 틀 (작성 실습·실무자료도 함께 씀) ----------
sub kinds { my ($id, $cur, $up) = @_; $up //= '';
  my $li = join '', map { my ($f, $n) = @$_; sprintf '<li><a href="%s%s.html"%s>%s</a></li>', $up, $f, ($f eq $cur ? ' aria-current="page"' : ''), $n } @KINDS;
  qq{<nav class="kinds" aria-label="같은 과정의 다른 자료"><ul>$li</ul></nav>} }
my $KJS = q{<script>(function(){var a=document.querySelector('.kinds a[aria-current]'),u=a&&a.closest('ul');if(u)u.scrollLeft=a.offsetLeft-u.offsetLeft-(u.clientWidth-a.offsetWidth)/2})();</script>};
sub shell { my %a = @_; my $r = $a{root} // '../'; my $css = $a{css} ? "<style>\n$a{css}</style>\n" : '';
  my @c = @{ $a{crumb} }; my $last = pop @c;
  my $crumb = join '', (map { qq{<li><a href="$_->[1]">$_->[0]</a></li>} } ['홈', $r], ['만물장터(교육과정)', "$r#cast"], @c), qq{<li aria-current="page">$last</li>};
  return <<"H" }
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#F7F5F0">
<title>$a{title} — 저울의 품격</title>
<meta name="description" content="$a{desc}">
<link rel="stylesheet" href="${r}common/list.css?v=$LISTV">
$css</head>
<body>
<a class="skip" href="#main">본문 바로가기</a>
<nav class="bar" aria-label="주 메뉴"><a class="brand" href="$r">$BRANDL</a><a class="srch" href="${r}search.html">비춤경 찾기(통합검색)</a><a class="call" href="tel:1372">일삼칠이 신문고 · 1372 상담</a></nav>
<nav class="crumb wrap" aria-label="현재 위치"><ol>$crumb</ol></nav>
<div class="wrap"><div class="resume" id="resumeSlot" data-root="$r" hidden></div></div>
<main id="main">
<header class="head wrap">
  <h1>$a{h1}</h1>
  <p>$a{lead}</p>
  $a{kinds}
</header>
$a{body}
</main>
$a{foot}$KJS<script src="${r}common/resume.js?v=1" defer></script>
$a{js}</body>
</html>
H

sub list_html { my %a = @_; my ($s, $f) = @a{qw(s f)}; my $nm = $s->{nm};
  (my $h1 = $KH{$f}) =~ s/%N%/$nm/g; my @it = @{ $a{items} }; my $body;
  if ($a{own}) { $body = $a{own} }
  elsif ($f eq 'videos') {
    $body = qq{  <h2>핵심만 보는 쇼츠</h2>\n  <div class="shorts">\n$a{shorts}  </div>\n  <h2>공정거래위원회 TV</h2>\n  <div class="grid@{[ @it == 2 || @it == 4 ? ' two' : '' ]}">\n} . join('', @it) . "  </div>\n";
  } else {
    my $c = $f =~ /webtoons|cardnews/ ? ' two covers' : @it == 2 || @it == 4 ? ' two' : '';
    $body = qq{  <div class="grid$c">\n} . join('', @it) . "  </div>\n" . ($a{extra} // '');
  }
  my $src = $f eq 'videos' ? '공정거래위원회 공식 유튜브 채널 「공정거래위원회 TV」 영상으로 연결됩니다.' : $f eq 'news' ? '각 방송사 공식 유튜브 채널의 보도 영상으로 연결됩니다. 영상 저작권은 해당 방송사에 있습니다.' : '';
  $body .= qq{  <p class="note">$src</p>\n} if $src && @it;
  shell(title => $h1, desc => $KD{$f}, h1 => $h1, lead => $KD{$f}, crumb => [[$nm, './'], (grep { $_->[0] eq $f } @KINDS)[0][1]],
        kinds => kinds($s->{id}, $f), foot => $a{foot}, js => $a{js} // '',
        body => qq{<section class="list wrap">\n$body  <p class="next"><a class="go sub" href="./#journey">$nm 과정으로 돌아가기</a></p>\n</section>}) }

# 전자상거래 웹툰 — 다섯 막(유혹 → 위기 → 규약 → 반격 → 에필로그) 안내와 회차 이동
sub ecom_toon_extra {
  return <<'E';
<section class="wt5" id="wt5" aria-labelledby="wt5h">
  <p class="wtk">이야기로 읽는 다섯 막</p>
  <h2 id="wt5h">유혹 → 위기 → 규약 → 반격 → 에필로그</h2>
  <p>전자상거래 웹툰은 다섯 막의 흐름으로 이어져요. 과목의 다섯 단계와 꼭 1:1로 맞추지 않고, 이야기를 읽는 뼈대로만 써요.</p>
  <ol class="wt5l">
    <li><b>1막 · 유혹</b><span>반값·특가처럼 솔깃한 제안이 손님을 부릅니다.</span></li>
    <li><b>2막 · 위기</b><span>주인공이 그 함정에 함께 걸려들 뻔해요.</span></li>
    <li><b>3막 · 규약</b><span>윤결과 탐정이 지켜야 할 규칙(규약)을 쉽게 알려 줘요.</span></li>
    <li><b>4막 · 반격</b><span>주인공이 기록과 질문으로 스스로 함정을 밝혀내요.</span></li>
    <li><b>5막 · 에필로그</b><span>꼬리는 도망가고, 백면의 그림자가 다음 장터를 노려요.</span></li>
  </ol>
  <div class="wt2">
    <article><h3>제1화 「한 글자 다른 등불」</h3><p><b>유혹</b> 오늘만 반값, 은은 등불 상회 → <b>위기</b> 가짜 안전결제 링크와 봉인 스티커 → <b>규약</b> 윤결의 조문 풀이 → <b>반격</b> 기록·철회·일삼칠이 신문고 → <b>에필로그</b> 세 가지 약속, 그리고 그림자</p></article>
    <article><h3>제2화 「은호 공방의 첫 주문」</h3><p><b>유혹</b> 온라인 가게의 첫 주문 → <b>위기</b> “뜯었는데 반품?” → <b>규약</b> 판매자 정보 표시와 3영업일 환급 → <b>반격</b> 날짜를 세어 환급하고 거짓 후기 거절 → <b>에필로그</b> 다시 찾아온 손님</p></article>
  </div>
  <nav class="wtseq" aria-label="웹툰 회차 이동">
    <a class="go" href="../webtoon/">제1화 「한 글자 다른 등불」 보기</a>
    <a class="go sub" href="../webtoon-ecommerce-2/">제2화 「은호 공방의 첫 주문」 보기</a>
  </nav>
</section>
E
}
1;
