# 과목별 보강 자료 — 익히기 페이지(<분야>/learn-N.html), 익히기 목록(<분야>/learn.html), 과목별 카드뉴스 자료
#   gen-site.pl 이 require. 내용은 tools/lessons/<분야>.pl
#   { terms => [[용어, 풀이, 공듀 한마디]…], faq => [[질문, 답, 출처…]…],
#     s => { 과목번호 => { t=>[용어 이름…], f=>[질문에 들어 있는 말…],
#       card => { t 제목, big 표지, sub 설명, def=>[작은 제목, 제목, 글, [네 칸]], p=>[[작은 제목, 제목, 흐름, 법 설명]×3], c=>[점검 5] },
#       ox => ['O|문장|해설'…5], seq => [안내, 단계 4개], sit => [상황, 'O|선택|해설', 'X|…', 'X|…'] } } }
#   흐름 글: ' → ' 화살표, ' + ' 칸 나눔, 앞의 ! 는 나쁜 칸
use strict; use warnings;
our ($S, $L, $BANG, $GA, $EC, $HA, $HAL);
$S = sub { my $n = $_[1] // '공정위 자주 묻는 질문'; "소비자24 · $n|https://www.consumer.go.kr/user/bbs/consumer/380/940/bbsDataView/$_[0].do" };
$L = sub { "국가법령정보센터 · $_[0]|https://www.law.go.kr/법령/$_[1]" };
$BANG = sub { $L->("방문판매법 $_[0]", '방문판매등에관한법률') };
$GA   = sub { $L->("가맹사업법 $_[0]", '가맹사업거래의공정화에관한법률') };
$EC   = sub { $L->("전자상거래법 $_[0]", '전자상거래등에서의소비자보호에관한법률') };
$HA   = sub { $L->("하도급법 $_[0]", '하도급거래공정화에관한법률') };
$HAL  = sub { $L->("할부거래법 $_[0]", '할부거래에관한법률') };
our @LIDS = qw(ecommerce multilevel franchise advertising subcontract darkpattern installment);
our %LS = map { my $d = do "./tools/lessons/$_.pl" or die "lessons $_: $@ $!"; ($_ => $d) } @LIDS;
my %LCU = %{ do './tools/curriculum.pl' or die "curriculum: $@ $!" };

# 과목별 26초 쇼츠 (사례·위반 유형·신고 실습·법적 대응·대상별 과목은 c-<분야>-<이름>, 대응 프로토콜은 <분야>-2)
my %XS = ('ecommerce:7' => 'senior', 'ecommerce:8' => 'teen', 'ecommerce:9' => 'seller',
  'multilevel:7' => 'numbers', 'multilevel:8' => 'refuse', 'multilevel:9' => 'leader', 'multilevel:10' => 'comply', 'multilevel:11' => 'detect',
  'franchise:7' => 'startup', 'franchise:8' => 'disclosure', 'franchise:9' => 'hq', 'franchise:10' => 'counsel',
  'advertising:7' => 'shop', 'advertising:8' => 'creator', 'advertising:9' => 'agency', 'advertising:10' => 'watch',
  'subcontract:7' => 'first', 'subcontract:8' => 'prime', 'subcontract:9' => 'counsel', 'darkpattern:7' => 'selfcheck', 'darkpattern:8' => 'design',
  'installment:7' => 'mysangjo', 'installment:8' => 'compare', 'installment:9' => 'rights', 'installment:10' => 'comply', 'installment:11' => 'counsel');
sub lesson_short { my ($id, $n) = @_; my $suf = $XS{"$id:$n"} // { 2 => 'case', 3 => 'types', 5 => 'practice' }->{$n};
  my $f = $suf ? "c-$id-$suf" : $n == 4 ? "$id-2" : $id; -e "shorts/$f.mp4" ? $f : '' }
# 영상 속 말과 핵심 세 가지를 글로 (소리나 화면 없이도 같은 내용을 볼 수 있게)
my %TALK = do './tools/short-talk.pl'; my %PTS = %{ do './tools/short-points.pl' };
sub lesson_script { my ($sh, $id) = @_; my @t = @{ $TALK{$sh} || [] }; my @p = @{ $PTS{$sh} || [] }; utf8::encode($_) for @p; return '' unless @t || @p;
  my $ec = ($id // '') eq 'ecommerce';
  my $cap = grep { /^화면 글/ } @t; my $h = '';
  $h .= '<p class="lh">' . ($cap ? ($ec ? '쇼츠 화면 자막' : '화면에 나오는 글') : ($ec ? '쇼츠 대사' : '나누는 말')) . '</p><ul class="talk">' . join('', map { my ($w, $s) = split /\|/, $_, 2; $cap ? "<li>$s</li>" : "<li><b>$w</b> $s</li>" } @t) . '</ul>' if @t;
  $h .= '<p class="lh">핵심 세 가지</p><ol>' . join('', map { my ($b, $s) = split /\|/, $_, 2; "<li><b>$b</b> $s</li>" } @p[2..4]) . '</ol>' if @p;
  $ec ? qq{<details class="lscript lsubt"><summary>@{[ @t ? '쇼츠 자막·대본 보기' : '쇼츠 해설·핵심 정리 보기' ]}</summary><p class="lsub">@{[ @t ? '영상의 화면 자막과 대사를 글로 옮긴 것이에요. 소리나 화면 없이도 같은 내용을 볼 수 있어요.' : '영상에서 전하는 핵심 내용을 글로 옮긴 것이에요. 소리나 화면 없이도 같은 내용을 볼 수 있어요.' ]}</p>$h</details>}
      : qq{<details class="lscript"><summary>영상 내용 글로 보기</summary>$h</details>} }
# 표준 차시 본문 — ① 공듀의 물음 → ② 백면·꼬리의 수법 → ③ 윤결의 조문 풀이 → ④ 현실 정보 상자 (std 자료가 있는 과목만)
our $STD_CHECKED = '2026-12-30';
sub lesson_story { my ($id, $n) = @_; my $st = $LS{$id}{std}{$n} or return '';
  my $P = sub { join '', map { "<p>$_</p>" } @{ $_[0] || [] } };
  my $sc = $st->{scene}; my $tr = $st->{trick}; my $lw = $st->{law}; my $in = $st->{info};
  my $chk = $in->{checked} || $STD_CHECKED;
  my $signs = join '', map { "<li>$_</li>" } @{ $tr->{signs} || [] };
  my @rl = @{ $lw->{rules} || [] };
  my $rdiv = sub { '<div><dt>' . $_[0][0] . '</dt><dd>' . $_[0][1] . '</dd></div>' };
  my $rule1 = @rl ? '<dl class="lrule">' . $rdiv->($rl[0]) . '</dl>' : '';
  my @rl2 = @rl > 1 ? @rl[1 .. $#rl] : ();
  my $rules2 = @rl2 ? qq{      <details class="lpdetail"><summary>조문 자세히 보기 · 나머지 @{[ scalar @rl2 ]}가지</summary><dl class="lrule">} . join('', map { $rdiv->($_) } @rl2) . qq{</dl></details>\n} : '';
  my $acts = $st->{acts} ? qq{  <aside class="lacts">\n    <p class="lstd-kick">오늘 익힐 행동 3가지</p>\n    <ol>} . join('', map { "<li>$_</li>" } @{ $st->{acts} }) . qq{</ol>\n  </aside>\n} : '';
  my $pledge = $st->{pledge} ? qq{  <p class="lpledge"><span class="lstd-kick">공듀의 오늘 꼭 할 행동 한 가지</span><b>“$st->{pledge}”</b></p>\n} : '';
  my $laws = join '', map { '<li><b>' . $_->[0] . ' ' . $_->[1] . '</b> <a href="' . $_->[2] . '" target="_blank" rel="noopener">원문 보기 ↗</a></li>' } @{ $in->{laws} || [] };
  my $wins = join '', map { my ($nm, $u, $tx) = @$_; my $ext = $u =~ /^https?:/ ? ' target="_blank" rel="noopener"' : '';
    "<li><b>$nm</b> <a href=\"$u\"$ext>$tx ↗</a></li>" } @{ $in->{windows} || [] };
  my $pts = $in->{points} ? qq{    <p class="ldates"><b>전자상거래 등에서의 소비자보호 지침(2026.12.31. 시행)</b></p>\n    <dl class="lrule" style="margin-bottom:14px">} . join('', map { $rdiv->($_) } @{ $in->{points} }) . qq{</dl>\n} : '';
  my ($artf, $artalt) = $st->{art} ? @{ $st->{art} } : ();
  my $art = $artf ? qq{  <figure class="lart"><img src="$artf" width="1280" height="720" alt="$artalt" loading="lazy"></figure>\n} : '';
  return <<"S";
<section class="lstory wrap" aria-labelledby="h-story">
  <p class="lstd-kick">표준 차시 · $st->{kicker}</p>
  <h2 id="h-story">$st->{title}</h2>
$art$acts  <ol class="lparts">
    <li class="lpart scene">
      <span class="pn" aria-hidden="true">1</span>
      <h3>공듀의 물음</h3>
      <div class="lstd-t">@{[ $P->($sc->{p}) ]}</div>
      <p class="lq">$sc->{q}</p>
    </li>
    <li class="lpart trick">
      <span class="pn" aria-hidden="true">2</span>
      <h3>백면·꼬리의 수법</h3>
      <div class="lstd-t">@{[ $P->($tr->{p}) ]}</div>
      <p class="lstd-sub">이런 신호가 보이면 결제를 멈춰요</p>
      <ul class="lsigns">$signs</ul>
    </li>
    <li class="lpart law">
      <span class="pn" aria-hidden="true">3</span>
      <h3>윤결의 조문 풀이</h3>
      <div class="lstd-t">@{[ $P->($lw->{p}) ]}</div>
      $rule1
$rules2    </li>
  </ol>
  <aside class="linfo" aria-labelledby="h-info">
    <p class="lstd-kick">④ 현실 정보 상자</p>
    <h3 id="h-info">근거 법령과 확인 창구</h3>
    <ul class="llaws">$laws</ul>
    <p class="ldates"><b>공포·시행</b> $in->{dates}</p>
$pts    <ul class="lwins">$wins</ul>
    <p class="lnote"><b>검토일</b> $chk · $in->{note}</p>
  </aside>
$pledge</section>
S
}
sub lesson_story_text { my ($id, $n) = @_; my $st = $LS{$id}{std}{$n} or return ();
  my $strip = sub { my $t = shift // ''; $t =~ s/<[^>]+>//g; $t };
  my @o = ($st->{title}, $st->{kicker});
  push @o, map { $strip->($_) } @{ $st->{scene}{p} }; push @o, $strip->($st->{scene}{q});
  push @o, map { $strip->($_) } @{ $st->{trick}{p} }; push @o, map { $strip->($_) } @{ $st->{trick}{signs} };
  push @o, map { $strip->($_) } @{ $st->{acts} || [] }; push @o, $strip->($st->{pledge}) if $st->{pledge};
  push @o, map { $strip->($_) } @{ $st->{law}{p} }; push @o, map { $strip->($_->[0]) . ' ' . $strip->($_->[1]) } @{ $st->{law}{rules} };
  push @o, map { $_->[0] . ' ' . $_->[1] . ' 국가법령정보센터' } @{ $st->{info}{laws} };
  push @o, $st->{info}{dates}; push @o, '전자상거래 등에서의 소비자보호 지침(2026.12.31. 시행)', map { $_->[0] . ' ' . $_->[1] } @{ $st->{info}{points} } if $st->{info}{points}; push @o, map { $_->[0] } @{ $st->{info}{windows} }; push @o, $st->{info}{note};
  return @o; }
sub lesson_nums { sort { $a <=> $b } grep { $_ != 6 } keys %{ $LS{$_[0]}{s} } }   # 옛 6과목(법적 대응) 제외 — 5단계 흐름
# 주소 번호(learn-N.html) ↔ 표시 번호: 1~5는 같고, 옛 7번부터는 표시 번호를 하나 당김(주소는 유지)
sub lesson_disp { my $un = shift; $un <= 5 ? $un : $un - 1 }
sub lesson_mod { my ($id, $un) = @_; $LCU{$id}{mods}[$un <= 5 ? $un - 1 : $un - 2] }
sub lesson_has_card { my ($id, $n) = @_; $LS{$id}{s}{$n}{card} ? 1 : 0 }

# 용어·질문을 원래 목록에 더함 (같은 이름은 한 번만)
sub lesson_merge { my ($T, $F) = @_;
  for my $id (@LIDS) {
    my %h = map { $_->[0] => 1 } @{ $T->{$id} }; push @{ $T->{$id} }, grep { !$h{$_->[0]}++ } @{ $LS{$id}{terms} };
    my %q = map { $_->[0] => 1 } @{ $F->{$id} }; push @{ $F->{$id} }, grep { !$q{$_->[0]}++ } @{ $LS{$id}{faq} };
  } }

# 카드뉴스 자료로 바꿈
sub lesson_flow { my $t = shift; my @o;
  for my $g (split / → /, $t) { push @o, ['➜', ''] if @o;
    for my $x (split / \+ /, $g) { my $bad = $x =~ s/^!//; my ($e, $r) = utf8_emoji($x); push @o, [$e, $r, $bad ? 'bad' : ()] } }
  \@o }
sub utf8_emoji { my $x = shift; $x =~ /^((?:[\xE2\xF0][\x80-\xBF]{2,3}(?:\xEF\xB8\x8F)?)+)(.*)$/s && $1 !~ /^\xE2\x80/ ? ($1, $2) : ('📌', $x) }
sub lesson_card { my ($s, $n, $calls) = @_; my $id = $s->{id}; my $c = $LS{$id}{s}{$n}{card} or return;
  my @im = qw(c_01.png c_02.png c_03.png c_04.png c_05.png); my $k = $n;
  my $dn = lesson_disp($n);
  return { t => $c->{t}, hd => "공듀 카드뉴스 · $s->{nm} ${dn}과목",
    cover => ["📘 $s->{nm} ${dn}과목", $c->{big}, $c->{sub}, $s->{cimg} // 'c_01.png'],
    def => [@{ $c->{def} }, 'c_main.png'],
    pts => [map { [$_->[0], $_->[1], lesson_flow($_->[2]), $_->[3], $im[$k++ % 5]] } @{ $c->{p} }],
    chk => $c->{c}, calls => [@$calls, ['익히기', '문제로 확인하기', "../../$id/learn-$n.html"]] } }

# 익히기 페이지
sub _plain { my $t = shift; $t =~ s/<[^>]+>//g; $t }
sub lesson_page { my ($s, $n, $T, $F, $foot) = @_; my $id = $s->{id}; my $x = $LS{$id}{s}{$n}; my $m = lesson_mod($id, $n) or die "mod $id $n"; my $dn = lesson_disp($n);
  my $terms = join '', map { my $w = $_; my ($e) = grep { $_->[0] eq $w } @{ $T->{$id} }; die "용어 없음 $id $n: $w\n" unless $e;
    qq{<div class="lt"><dt>$e->[0]</dt><dd>$e->[1]</dd></div>} } @{ $x->{t} };
  my $faq = join '', map { my $k = $_; my ($e) = grep { $_->[0] =~ /$k/ } @{ $F->{$id} }; die "질문 없음 $id $n: $k\n" unless $e;
    my ($q, $a, @src) = @$e; my $p = join '', map { "<p>$_</p>" } split /\n\n/, $a;
    my $sl = join ' · ', map { my ($nm, $u) = split /\|/, $_, 2; qq{<a href="$u" target="_blank" rel="noopener">$nm ↗</a>} } @src;
    qq{    <details class="qa"><summary>$q</summary><div class="ans">$p<p class="src">출처: $sl</p></div></details>\n} } @{ $x->{f} };
  my $i = 0; my $ox = join '', map { my ($a, $q, $e) = split /\|/, $_, 3; $i++;
    qq{      <li data-a="$a"><p class="q">$q</p><div class="oxb"><button type="button" data-v="O" aria-label="맞아요">O</button><button type="button" data-v="X" aria-label="아니에요">X</button></div><p class="ex" hidden><b></b> $e</p></li>\n} } @{ $x->{ox} };
  my $extra = $x->{extra} ? $x->{extra} : '';
  my ($sq, @st) = @{ $x->{seq} }; my $j = 0; my $seq = join '', map { $j++; qq{<button type="button" data-n="$j"><span class="no"></span>$_</button>} } @st;
  my ($sit, @op) = @{ $x->{sit} }; my $ops = join '', map { my ($a, $q, $e) = split /\|/, $_, 3;
    qq{<li><button type="button" data-v="$a">$q</button><p class="ex" hidden>$e</p></li>} } @op;
  my $sh = lesson_short($id, $n); my $len = $sh =~ /^c-|-2$/ ? 26 : 25;
  my $trk = $sh && -e "$id/captions/$sh.vtt" ? qq{<track kind="captions" srclang="ko" label="한국어" src="captions/$sh.vtt">} : '';
  my $video = $sh ? qq{  <div class="lvw"><video class="lv" src="../shorts/$sh.mp4" poster="../shorts/$sh.jpg" controls playsinline preload="none" aria-label="$m->{t} $len초 쇼츠">$trk</video>} . lesson_script($sh, $id) . "</div>\n" : '';
  my $story = lesson_story($id, $n); my $termh = $story ? '꼭 알아 둘 말' : '먼저 알아 둘 말';
  my @nx; my @all = lesson_nums($id);
  my $prev = $n == 7 ? 5 : $n - 1; my $next = $n == 5 ? 7 : $n + 1;
  push @nx, qq{<a class="go sub" href="learn-$prev.html">이전 과목</a>} if $n > 1;
  push @nx, qq{<a class="go sub" href="../cardnews/$id-s$n/">카드뉴스 보기</a>} if $x->{card};
  push @nx, qq{<a class="go sub" href="./#s$dn">과목 설명으로</a>};
  push @nx, qq{<a class="go" href="learn-$next.html">다음 과목 익히기</a>} if $n < $all[-1];
  my $body = $story . <<"B";
<section class="list wrap learn">
  <div class="ltop">
  <div>
  <h2>$termh</h2>
  <dl class="lterms">$terms</dl>
  </div>
$video  </div>
  <section class="lbox" id="ox" aria-labelledby="h-ox">
    <h2 id="h-ox">맞으면 O, 아니면 X — 해설 보기</h2>
    <p class="lead">문장을 읽고 O나 X를 누르면 해설이 열려요.</p>
    <ol class="oxl">
$ox    </ol>
    <p class="res" role="status" hidden></p>
  </section>
  <section class="lbox" id="seq" aria-labelledby="h-seq">
    <h2 id="h-seq">순서를 생각하며 눌러 보세요</h2>
    <p class="lead">$sq</p>
    <div class="seq">$seq</div>
    <p class="res" role="status"></p>
    <button type="button" class="go sub again" hidden>다시 하기</button>
  </section>
  <section class="lbox" id="sit" aria-labelledby="h-sit">
    <h2 id="h-sit">이럴 땐 어떻게 할까요?</h2>
    <p class="lead">$sit</p>
    <p class="lead">선택을 누르면 해설을 볼 수 있어요.</p>
    <ul class="ops">$ops</ul>
  </section>
$extra  <h2>더 궁금하다면</h2>
  <div class="qas">
$faq  </div>
  <p class="note">2026년 12월 법령을 바탕으로, 이해를 돕기 위해 쉬운 말로 줄여 쓴 내용이에요. 법령과 제도는 바뀔 수 있으니 실제 사건에서는 국가법령정보센터와 공정거래위원회 누리집을 확인하세요.</p>
  <div class="lnext">@{[ join '', @nx ]}</div>
</section>
B
  shell(title => "$m->{t} 익히기 · $s->{nm}", desc => _plain($m->{d}), h1 => $m->{t}, lead => "$dn과목 · $m->{d}",
    crumb => [[$s->{nm}, './'], ['과목 익히기', 'learn.html'], "$dn과목"], kinds => kinds($id, 'learn'), foot => $foot, body => $body,
    js => qq{<script src="../common/learn.js?v=2"></script>\n}) }

# 익히기 목록
sub lesson_index { my ($s, $foot) = @_; my $id = $s->{id};
  my $li = sub { join '', map { my $n = $_; my $dn = lesson_disp($n); my $m = lesson_mod($id, $n); my $trk = $dn > 5 ? qq{<small>$m->{trk}</small>} : '';
    qq{    <li><a href="learn-$n.html"><span class="no">$dn</span><span><b>$m->{t}</b>$trk<span class="d">$m->{d}</span></span></a></li>\n} } @_ };
  my @n = lesson_nums($id); my $a = $li->(grep { lesson_disp($_) <= 5 } @n); my $b = $li->(grep { lesson_disp($_) > 5 } @n);
  my $ecstd = $id eq 'ecommerce' ? 1 : 0;
  shell(title => "$s->{nm} 과목 익히기", desc => $s->{nm} . ($ecstd ? ' 과목마다 표준 차시 이야기 본문과 용어 풀이, O·X 해설, 순서 정리, 상황 연습으로 배운 내용을 짚어 봐요.' : ' 과목마다 용어 풀이와 O·X 해설, 순서 정리, 상황 연습으로 배운 내용을 짚어 봐요.'), h1 => "$s->{nm} 과목 익히기",
    lead => $ecstd ? '과목마다 표준 차시(공듀의 물음 → 백면·꼬리의 수법 → 윤결의 조문 풀이 → 현실 정보 상자)와 용어 풀이, O·X 해설, 순서 정리, 상황 연습이 있어요. 점수나 등급은 매기지 않아요. 한 과목에 10~15분쯤 걸려요.' : '과목마다 용어 풀이와 O·X 해설, 순서 정리, 상황 연습이 있어요. 점수나 등급은 매기지 않아요. 한 과목에 5분쯤 걸려요.',
    crumb => [[$s->{nm}, './'], '과목 익히기'], kinds => kinds($id, 'learn'), foot => $foot, js => '',
    body => qq{<section class="list wrap">\n  <h2>공통 과목</h2>\n  <ul class="lidx">\n$a  </ul>\n  <h2 class="gap">나에게 맞는 과목</h2>\n  <ul class="lidx">\n$b  </ul>\n  <p class="next"><a class="go sub" href="./#journey">$s->{nm} 과정으로 돌아가기</a></p>\n</section>}) }
1;
