# 섹션 허브 — 「저울의 품격」 과정 상세 페이지 (A안 디자인 기준)
#   경로 → 과정 소개 → 1분 개요(overview.pl) → 대상·목표 → 공통 과목 1~5 → 대상별 과목 6~ (curriculum.pl) → 참고 자료 → 다른 과정
#   gen-site.pl 이 require 해서 hub_html(...) 을 부름
use strict; use warnings;
our $BRAND  = '저울의 품격';
our $BRANDH = '저울<em>의</em> 품격';
my %OV = %{ do './tools/overview.pl' or die "overview.pl: $@ $!" };
my %CU = %{ do "./tools/curriculum.pl" or die "curriculum.pl: $@ $!" };
my $NCOMMON = 5;   # 앞의 다섯 과목은 공통(5단계 흐름), 그다음부터 대상별
# 표시 과목 번호 n → 주소 번호(learn-N.html). 옛 6번(법적 대응) 페이지는 learn-5.html로 안내하므로 6번부터는 주소가 하나씩 큼
sub hub_learn_url { my $n = shift; 'learn-' . ($n <= 5 ? $n : $n + 1) . '.html' }

sub hub_html {
  my %a = @_; my $s = $a{s}; my @S = @{ $a{S} }; my $id = $s->{id};
  my $h = $main::HERO{$id}; my $o = $OV{$id} or die "overview $id";
  my $c = $s->{cnt};
  my $toon = $id eq 'ecommerce' ? '../webtoon/' : "../webtoon-$id/";
  my $hasShort = -e "shorts/$id.mp4";

  my $steps = join '', map { my $i = $_ + 1; my ($t, $d) = @{ $o->{steps}[$_] };
    qq{<li><span class="n">$i</span><b>$t</b><small>$d</small></li>} } 0 .. $#{ $o->{steps} };
  my $must = join '', map { my ($t, $d) = @$_; qq{<div class="must"><h3>$t</h3><p>$d</p></div>} } @{ $o->{must} };
  my $flags = join '', map { qq{<li>$_</li>} } @{ $o->{flags} };
  my $help = join '', map { my ($n, $u, $d) = @$_; my $ext = $u =~ /^http/ ? ' target="_blank" rel="noopener"' : '';
    qq{<a href="$u"$ext><b>$n</b><span>$d</span></a>} } @{ $o->{help} };

  # 교육과정: curriculum.pl 의 모듈을 순서대로 (공정위 대외교육 커리큘럼 흐름)
  my $cu = $CU{$id} or die "curriculum $id";
  my %LK = (toon => $toon, card => 'cardnews.html', game => 'games.html', terms => 'terms.html', faq => 'faq.html',
            news => 'news.html', video => 'videos.html', card2 => "../cardnews/$id-2/", practice => 'practice.html', overview => '#overview', ftc => '../ftc/',
            short => $hasShort ? "../shorts/$id.mp4" : 'videos.html');
  my @mods = @{ $cu->{mods} };
  my ($common, $target) = ('', ''); my (@trk, %seen);
  for my $i (0 .. $#mods) {
    my $m = $mods[$i]; my $n = $i + 1; my $un = $n <= 5 ? $n : $n + 1;   # $un: 과목 자료(쇼츠·카드뉴스·익히기 주소)의 주소 번호
    my $pts = join '', map { qq{<li>$_</li>} } @{ $m->{p} };
    my $acts = '';
    for my $x (@{ $m->{a} }) {
      my ($lab, $k) = @$x; my ($kk, $hash) = split /#/, $k, 2; my $href = $LK{$kk} // $k; $href .= "#$hash" if $hash;
      my $vattr = $kk eq 'short' && $hasShort ? qq{ data-video="../shorts/$id.mp4" data-poster="../shorts/$id.jpg"} . (-e "$id/captions/$id.vtt" ? qq{ data-caption="captions/$id.vtt"} : '') : '';
      my $cls = $acts ? 'go sub' : 'go';
      $acts .= qq{<a class="$cls" href="$href"$vattr>$lab</a>};
    }
    # 과목별 26초 쇼츠 (사례·위반 유형·법적 대응·대상별 과목은 c-<아이디>, 대응 프로토콜은 <아이디>-2)
    my $sf = $n == 1 ? "" : lesson_short($id, $un);
    if ($sf && -e "shorts/$sf.mp4" && !grep { $_->[1] eq 'short' } @{ $m->{a} }) {
      my $cls = $acts ? 'go sub' : 'go';
      my $cf = -e "$id/captions/$sf.vtt" ? qq{ data-caption="captions/$sf.vtt"} : '';
      $acts .= qq{<a class="$cls" href="../shorts/$sf.mp4" data-video="../shorts/$sf.mp4" data-poster="../shorts/$sf.jpg"$cf>26초 쇼츠</a>};
    }
    $acts .= qq{<a class="go sub" href="../cardnews/$id-s$un/">카드뉴스</a>} if lesson_has_card($id, $un) && $acts !~ />카드뉴스</;
    $acts = qq{<a class="go" href="@{[ hub_learn_url($n) ]}">과목 익히기</a>} . ($acts =~ s{class="go"}{class="go sub"}r);
    my $isT = $n > $NCOMMON; my $trk = $m->{trk} // '공통';
    push @trk, $trk if $isT && !$seen{$trk}++;
    my $for = $isT ? qq{<p class="for">$trk</p>} : '';
    my $th = -e "$id/art/step_" . sprintf('%02d', $n) . '.jpg'
      ? qq{        <img class="thumb" src="art/step_@{[ sprintf '%02d', $n ]}.jpg?v=2" alt="$m->{t} 삽화" width="800" height="450" loading="lazy" decoding="async">\n} : '';
    my $li = <<"J";
      <li class="step" id="s$n" data-trk="$trk">
$th        <p class="no"><b>@{[ sprintf '%02d', $n ]}</b>$m->{m}</p>
        <h3>$m->{t}</h3>
        $for<p class="aim">$m->{d}</p>
        <ul class="pts">$pts</ul>
        <div class="acts">$acts</div>
      </li>
J
    if ($isT) { $target .= $li } else { $common .= $li }
  }
  my $nmods = scalar @mods; my $nt = $nmods - $NCOMMON; my $first = $NCOMMON + 1;
  my $chead = $id eq 'subcontract' ? '수급사업자가 꼭 알아야 할 기본 과목' : '누구나 알아야 할 공통 과목';
  my $tf = join '', map { my $t = $_; my $k = grep { ($_->{trk} // '') eq $t } @mods[$NCOMMON .. $#mods];
    qq{<button type="button" data-t="$t" aria-pressed="false">$t <span class="cnt">$k</span></button>} } @trk;
  my $pick = join '', map { qq{<a href="#target" data-pick="$_">$_</a>} } @trk;

  my $more = '';
  for (['toon', '웹툰', 'webtoons.html', '이야기로 보는 웹툰 — 유혹·위기·규약·반격·에필로그 다섯 막'], ['kit', '실무자료', 'kits.html', '과목별 점검표·서식 키트·사례집·연습 카드'], ['video', '공정위 영상', 'videos.html', '공정거래위원회 TV의 교육·홍보 영상'], ['news', '뉴스로 보는 실제 사례', 'news.html', '방송 뉴스로 보도된 제재 사례와 피해 주의보']) {
    my ($k, $t, $u, $d) = @$_; my $n = $c->{$k} // 0; next unless $n;
    $more .= qq{<a class="more" href="$u"><b>$t <span class="cnt">$n</span></b><small>$d</small></a>};
  }
  my $epnav = join '', map { my $x = $_; my ($t) = grep { $_->{id} eq $x } @S;
    $t && $x ne $id ? qq{<a href="../$x/"><img src="../world/art/symbol_$x.jpg?v=s1" alt="" loading="lazy"><b>$t->{nm}</b></a>} : '' } @main::EP;

  return <<"H";
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#F7F5F0">
<title>$s->{nm}, 처음이세요? — $BRAND</title>
<meta name="description" content="$s->{nm}의 기본부터 꼭 알아야 할 권리까지, 웹툰·쇼츠·카드뉴스·게임으로 차근차근 배워요.">
<style>
$a{fonts}\@font-face{font-family:'East Sea Dokdo';src:url('../fonts/EastSeaDokdo-Regular.ttf') format('truetype');font-display:swap}
\@font-face{font-family:'MaruBuri';src:url('../real-or-fake/fonts/MaruBuri-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
:root{--paper:#F7F5F0;--card:#FFFFFF;--line:#D8D2C7;--ink:#172333;--ink2:#526071;--jok:#1F3864;--jok2:#172B4D;--gold:#805C23;--goldline:#B78B43;--focus:#005FCC;--red:#A3322B;--ease:cubic-bezier(.2,.7,.2,1);--pad:clamp(20px,4vw,48px)}
*{box-sizing:border-box}
img{max-width:100%}
html{background:var(--paper);scroll-behavior:smooth}
body{margin:0;background:var(--paper);color:var(--ink);font-family:"Malgun Gothic",sans-serif;font-size:18px;line-height:1.7;word-break:keep-all;overflow-wrap:anywhere}
main,.foot{overflow-wrap:anywhere}
main *,.foot *{min-width:0}
a{color:inherit}
a:focus-visible,button:focus-visible,summary:focus-visible,input:focus-visible{outline:2px solid var(--focus);outline-offset:3px}
.skip{position:absolute;left:8px;top:-60px;z-index:99;background:var(--jok);color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700;transition:top .15s}
.skip:focus{top:8px}
.resume{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-top:16px;padding:14px 20px;background:var(--card);border:1px solid var(--jok);border-radius:12px;font-size:16px}
.resume[hidden]{display:none !important}
.resume strong{color:var(--jok)}
.resume a{display:inline-flex;align-items:center;min-height:44px;color:var(--jok);font-weight:700;text-underline-offset:4px}
.resume button{font:inherit;font-size:14px;min-height:40px;padding:0 12px;border:1px solid var(--line);border-radius:8px;background:var(--card);cursor:pointer}
section[id]{scroll-margin-top:80px}
.cnt{font-variant-numeric:tabular-nums;opacity:.75;margin-left:2px}

/* 상단 바 */
.bar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:24px;height:64px;padding:0 var(--pad);background:rgba(247,245,240,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.brand{font-family:'East Sea Dokdo','Yangjin',sans-serif;font-size:32px;line-height:1;text-decoration:none;color:var(--ink);white-space:nowrap;flex:0 1 auto;min-width:0}
.brand em{font-style:normal;color:var(--jok)}
.bar .links{display:flex;gap:24px;margin-left:auto}
.bar .links a{font-size:15px;color:var(--ink2);text-decoration:none}
.bar .links a:hover{color:var(--ink);text-decoration:underline;text-underline-offset:4px}
.call{display:inline-flex;align-items:center;justify-content:center;min-height:40px;text-decoration:none;font-size:14px;line-height:1.3;text-align:center;border:1px solid var(--line);background:var(--card);border-radius:8px;padding:4px 12px;white-space:nowrap;flex:0 1 auto;min-width:0}

/* 과정 소개 */
.wrap{max-width:1280px;margin:0 auto;padding-left:var(--pad);padding-right:var(--pad)}
.crumb{padding-top:24px;font-size:15px;color:var(--ink2)}
.crumb ol{list-style:none;display:flex;flex-wrap:wrap;margin:0;padding:0}
.crumb li+li::before{content:"/";margin:0 8px;color:var(--goldline)}
.hero{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);align-items:center;gap:clamp(32px,5vw,72px);padding-top:32px}
h1,h2{font-family:'MaruBuri',serif;font-weight:700;color:var(--ink)}
h1{font-size:clamp(34px,4vw,48px);line-height:1.3;margin:0 0 20px}
.def{margin:0 0 16px;max-width:620px}
.law{margin:0 0 28px;font-size:16px;color:var(--gold)}
.cta{display:flex;flex-wrap:wrap;gap:12px}
.btn,.go{font-family:'GmarketSans',sans-serif;font-size:16px;line-height:1.4;text-decoration:none;display:inline-flex;align-items:center;min-height:48px;border-radius:8px;border:1px solid var(--jok);background:var(--jok);color:#fff;transition:background-color .2s var(--ease),border-color .2s var(--ease)}
.btn{padding:12px 24px}
.go{padding:10px 16px}
.btn:hover,.go:hover{background:var(--jok2)}
.btn.sub,.go.sub{background:var(--card);color:var(--jok);border-color:var(--line)}
.btn.sub:hover,.go.sub:hover{border-color:var(--jok)}
.art{margin:0}
.art img{display:block;width:100%;aspect-ratio:1/1;object-fit:cover;object-position:50% 20%;border-radius:12px;background:#ECE7DD}
.art figcaption{margin-top:12px;font-size:16px;color:var(--ink2);line-height:1.6}
.art figcaption b{color:var(--ink)}
.art q{display:block;font-family:'MaruBuri',serif;font-size:18px;color:var(--jok)}

/* 공통 구역 */
.sec{padding-top:80px}
.sh{margin-bottom:24px}
.sh h2{font-size:clamp(26px,2.6vw,32px);line-height:1.35;margin:0 0 8px}
.sh p{margin:0;color:var(--ink2);max-width:720px}

/* 1분 개요 */
.flow{list-style:none;margin:0 0 24px;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--line);border-radius:12px;background:var(--card);overflow:hidden}
.flow li{padding:24px}
.flow li+li{border-left:1px solid var(--line)}
.flow .n{font-family:'MaruBuri',serif;font-weight:700;font-size:20px;color:var(--gold)}
.flow b{display:block;font-size:18px}
.flow small{display:block;color:var(--ink2);font-size:16px;line-height:1.6}
.ov{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:24px;align-items:start}
.musts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 32px;padding:24px;background:var(--card);border:1px solid var(--line);border-radius:12px}
.must h3,.flags h3,.help h3{margin:0 0 4px;font-size:18px;line-height:1.5}
.must p{margin:0;font-size:16px;color:var(--ink2)}
.side{display:grid;gap:24px}
.flags,.help{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:24px}
.flags{border-color:#DDB9B4}
.flags h3{color:var(--red)}
.flags ul,.pts{margin:0;padding-left:20px}
.flags li{font-size:16px}
.flags li::marker{color:var(--red)}
.help a{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 12px;min-height:48px;font-size:16px;text-decoration:none;border-top:1px solid var(--line)}
.help a:first-of-type{border-top:0}
.help a b,.help a span{min-width:0}
.help a span{color:var(--jok)}
.help a:hover b{text-decoration:underline;text-underline-offset:4px}

/* 대상과 목표 */
.goal{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px;padding-top:32px;margin-top:80px;border-top:1px solid var(--goldline)}
.goal h2{font-size:20px;margin:0 0 4px}
.goal p{margin:0}
.pick{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:0 24px;font-size:16px}
.pick a{display:inline-flex;align-items:center;min-height:48px;color:var(--jok);text-underline-offset:4px}

/* 과목 */
.journey{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
.step{display:flex;flex-direction:column;min-width:0;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:24px;scroll-margin-top:80px}
.step[hidden]{display:none}
.step .thumb{display:block;width:100%;aspect-ratio:16/9;height:auto;object-fit:cover;object-position:50% 40%;border-radius:10px;margin:0 0 18px;background:#ECE7DD}
.no{display:flex;align-items:baseline;gap:8px;margin:0 0 4px;font-size:16px;color:var(--ink2)}
.no b{font-family:'MaruBuri',serif;font-size:24px;line-height:1.3;color:var(--gold)}
.step h3{margin:0 0 8px;font-family:'GmarketSans',sans-serif;font-weight:700;font-size:22px;line-height:1.4}
.for{margin:0 0 8px;font-size:16px;font-weight:700;color:var(--jok)}
.aim{margin:0 0 16px}
.pts{margin-bottom:24px;font-size:16px;color:var(--ink2)}
.pts li+li{margin-top:6px}
.pts li::marker{color:var(--goldline)}
.acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;min-width:0}
.acts a{max-width:100%;white-space:normal}
.tf{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 24px}
.tf button{font:inherit;font-size:16px;min-height:48px;padding:0 16px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink2);cursor:pointer}
.tf button:hover{border-color:var(--jok);color:var(--jok)}
.tf button[aria-pressed="true"]{background:var(--jok);border-color:var(--jok);color:#fff}

/* 참고 자료 · 다른 과정 */
.mores{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:24px}
.more{display:block;text-decoration:none;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:24px}
.more:hover,.eps a:hover{border-color:var(--jok)}
.more b{display:block;font-size:18px;color:var(--jok)}
.more small{font-size:16px;color:var(--ink2)}
.eps{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px}
.eps a{display:block;text-decoration:none;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.eps img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;object-position:50% 55%;background:#ECE7DD}
.eps b{display:block;padding:12px 16px;font-size:16px}
.foot{margin-top:80px;padding:40px 16px;border-top:1px solid var(--line);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:16px;color:var(--ink2)}
.foot img{height:44px;width:auto;background:#fff;border:1px solid var(--line);border-radius:8px;padding:6px 10px}
.foot b{color:var(--ink);font-size:16px}

/* 쇼츠 창 */
.vbox{position:fixed;inset:0;z-index:80;display:none;align-items:center;justify-content:center;background:rgba(23,35,51,.9)}
.vbox.on{display:flex}
.vbox video{max-height:86vh;max-width:92vw;aspect-ratio:9/16;border-radius:12px;background:#000}
.vbox button{position:absolute;right:16px;top:16px;min-height:48px;padding:0 20px;font:inherit;font-size:16px;color:var(--ink);background:#fff;border:0;border-radius:8px;cursor:pointer}
.vbox button:focus-visible{outline-color:#fff}

\@media(max-width:1023px){
  .ov{grid-template-columns:1fr}
  .flow{grid-template-columns:repeat(2,minmax(0,1fr))}
  .flow li:nth-child(3){border-left:0}.flow li:nth-child(n+3){border-top:1px solid var(--line)}
  .eps{grid-template-columns:repeat(3,minmax(0,1fr))}
}
\@media(max-width:760px){
  body{font-size:17px}
  .bar{gap:12px}.bar .links{display:none}.call{margin-left:auto}
  .hero{grid-template-columns:minmax(0,1fr);gap:24px;padding-top:20px}.art{order:-1}.art img{aspect-ratio:16/9;object-position:50% 10%}
  .sec{padding-top:48px}.goal{margin-top:48px}
  .journey,.goal,.musts{grid-template-columns:minmax(0,1fr)}
  .musts{gap:20px}
  .tf{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.tf button{padding:8px 12px;line-height:1.4;min-width:0;overflow-wrap:anywhere}
  .foot{margin-top:48px}
}
\@media(max-width:479px){
  .flow{grid-template-columns:minmax(0,1fr)}.flow li{padding:16px 20px}.flow li+li{border-left:0;border-top:1px solid var(--line)}
  .step,.musts,.flags,.help,.more{padding:20px}
  .bar{gap:10px;padding:0 16px}.brand{font-size:27px}.call{font-size:12px;padding:4px 9px;min-height:36px;max-width:62vw}
  .eps{grid-template-columns:1fr 1fr}
}
\@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}
</style>
</head>
<body>
<a class="skip" href="#main">본문 바로가기</a>
<nav class="bar" aria-label="주 메뉴">
  <a class="brand" href="../">$BRANDH</a>
  <div class="links"><a href="#overview">1분 개요</a><a href="#journey">만물장터 과목</a><a href="#target">대상별 과목</a><a href="../search.html">비춤경 찾기(통합검색)</a></div>
  <a class="call" href="tel:1372">일삼칠이 신문고 · 1372 상담</a>
</nav>
<nav class="crumb wrap" aria-label="현재 위치"><ol><li><a href="../">홈</a></li><li><a href="../#cast">만물장터(교육과정)</a></li><li aria-current="page">$s->{nm}</li></ol></nav>
<main id="main">
<header class="hero wrap">
  <div class="copy">
    <h1>$s->{nm},<br>처음이세요?</h1>
    <p class="def">$o->{def}</p>
    <p class="law">관련 법 · $s->{law}</p>
    <div class="cta"><a class="btn" href="#journey">교육과정 시작</a><a class="btn sub" href="#overview">1분 개요부터</a></div>
  </div>
  <figure class="art"><img src="../world/art/poster_$id.jpg?v=p2" alt="$s->{nm} 과정의 주인공 $h->[0]"><figcaption><q>$h->[4]</q><b>$h->[0]</b> $h->[1]세 · $h->[2]</figcaption></figure>
</header>

<div class="wrap"><div class="resume" id="resumeSlot" data-root="../" hidden></div></div>
<section class="sec wrap" id="overview">
  <div class="sh"><h2>1분 개요</h2><p>$s->{nm}의 큰 그림부터 잡아요. 단계마다 내 권리가 있어요.</p></div>
  <ol class="flow">$steps</ol>
  <div class="ov">
    <div class="musts">$must</div>
    <div class="side">
      <div class="flags"><h3>이런 말을 들으면 멈추세요</h3><ul>$flags</ul></div>
      <div class="help"><h3>도움받는 곳</h3>$help</div>
    </div>
  </div>
</section>

<div class="wrap"><div class="goal">
  <div><h2>교육 대상</h2><p>$cu->{who}</p></div>
  <div><h2>교육 목표</h2><p>$cu->{goal}</p></div>
  <div class="pick"><b>나에게 맞는 과목 바로 가기</b>$pick</div>
</div></div>

<section class="sec wrap" id="journey">
  <div class="sh"><h2>$chead</h2><p>개론부터 사례, 위반 유형, 대응, 신고·조정 실습까지 다섯 과목이에요. 온라인 과정이라 순서와 속도는 자유예요.</p></div>
  <ol class="journey">
$common  </ol>
</section>

<section class="sec wrap" id="target">
  <div class="sh"><h2>나에게 필요한 대상별 과목</h2><p>공통 과목에 이어 배우는 $nt과목이에요. 내 상황에 맞는 대상을 골라 보세요.</p></div>
  <div class="tf" id="tf" role="group" aria-label="대상별 과목 보기"><button type="button" data-t="" aria-pressed="true">전체 <span class="cnt">$nt</span></button>$tf</div>
  <ol class="journey" start="$first">
$target  </ol>
</section>

@{[ $more ? qq{<section class="sec wrap"><div class="sh"><h2>더 알아보는 참고 자료</h2></div><div class="mores">$more</div></section>} : '' ]}

<section class="sec wrap">
  <div class="sh"><h2>다른 교육과정</h2></div>
  <nav class="eps" aria-label="다른 교육과정">$epnav</nav>
</section>
</main>
$a{foot}
<div class="vbox" id="vbox" role="dialog" aria-modal="true" aria-label="쇼츠 보기"><button type="button">닫기</button><video controls playsinline></video></div>
<script>
(function(){
  var each=function(q,f){[].forEach.call(document.querySelectorAll(q),f)};
  var vb=document.getElementById('vbox'),vv=vb.querySelector('video'),x=vb.querySelector('button'),from=null;
  function closeV(){if(!vb.classList.contains('on'))return;vv.pause();vb.classList.remove('on');if(from)from.focus()}
  x.onclick=closeV;vb.onclick=function(e){if(e.target===vb)closeV()};
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeV()});
  each('.go[data-video]',function(a){a.addEventListener('click',function(e){
    e.preventDefault();from=a;vv.src=a.dataset.video;vv.poster=a.dataset.poster||'';
    [].slice.call(vv.querySelectorAll('track')).forEach(function(t){t.remove()});
    if(a.dataset.caption){var tr=document.createElement('track');tr.kind='captions';tr.srclang='ko';tr.label='한국어';tr.src=a.dataset.caption;vv.appendChild(tr)}
    vb.classList.add('on');x.focus();vv.play().catch(function(){})})});
  function pick(t){
    each('#tf button',function(b){b.setAttribute('aria-pressed',String(b.dataset.t===t))});
    each('#target .step',function(s){s.hidden=!!t&&s.dataset.trk!==t})}
  each('#tf button',function(b){b.onclick=function(){pick(b.dataset.t)}});
  each('[data-pick]',function(a){a.addEventListener('click',function(){pick(a.dataset.pick)})});
})();
</script>
<script src="../common/resume.js?v=1" defer></script>
</body>
</html>
H
}
1;
