# 섹션 허브 — 「저울의 품격」 교육과정형 페이지
#   맨 위: 처음 온 사람을 위한 1분 개요(overview.pl) → 교육과정(curriculum.pl: 개론→사례→위반유형→대응→신고 실습→법적 대응) → 더 알아보기
#   gen-site.pl 이 require 해서 hub_html(...) 을 부름
use strict; use warnings;
our $BRAND  = '저울의 품격';
our $BRANDH = '저울<em>의</em> 품격';
my %OV = %{ do './tools/overview.pl' or die "overview.pl: $@ $!" };
my %CU = %{ do "./tools/curriculum.pl" or die "curriculum.pl: $@ $!" };

my %KTY = (check=>'🧰 점검표', form=>'🧰 서식', cases=>'🧰 사례집', cards=>'🧰 연습 카드', calc=>'🧰 계산기');
sub ctype { my ($id, $k) = @_;
  if ($k =~ m{^(?:\.\./(\w+)/)?kit/(\w+)\.html}) { my $sid = $1 // $id; my ($x) = grep { $_->{s} eq $2 } @{ $main::KIT{$sid} // [] }; return $x ? $KTY{$x->{ty}} : '🧰 실무자료' }
  my %m = (overview=>'📋 1분 개요', short=>'🎬 쇼츠', card=>'🗂️ 카드뉴스', card2=>'🗂️ 카드뉴스', toon=>'📖 웹툰', news=>'📰 뉴스', video=>'🎬 강의 영상',
            game=>'🎮 게임', practice=>'✍️ 작성 실습', terms=>'📚 용어사전', faq=>'❓ FAQ', ftc=>'🏛️ 공무원 과정');
  my ($kk) = split /#/, $k; return $m{$kk} if $m{$kk};
  return '🔗 공식 누리집' if $k =~ /^https?:/;
  return '🧮 계산기' if $k =~ /calculator/;
  '🎮 게임·체험' }
sub hub_html {
  my %a = @_; my $s = $a{s}; my @S = @{ $a{S} }; my $id = $s->{id};
  my $h = $main::HERO{$id}; my $o = $OV{$id} or die "overview $id";
  my ($epn) = grep { $main::EP[$_] eq $id } 0 .. $#main::EP; my $ep = sprintf 'EP.%02d', $epn + 1;
  my $c = $s->{cnt};
  my $toon = $id eq 'ecommerce' ? '../webtoon/' : "../webtoon-$id/";
  my $hasShort = -e "shorts/$id.mp4";

  my $steps = join '', map { my $i = $_ + 1; my ($t, $d) = @{ $o->{steps}[$_] };
    qq{<li><span class="n">$i</span><b>$t</b><small>$d</small></li>} } 0 .. $#{ $o->{steps} };
  my $must = join '', map { my ($t, $d) = @$_; qq{<div class="must"><b>$t</b><p>$d</p></div>} } @{ $o->{must} };
  my $flags = join '', map { qq{<li>$_</li>} } @{ $o->{flags} };
  my $help = join '', map { my ($n, $u, $d) = @$_; my $ext = $u =~ /^http/ ? ' target="_blank" rel="noopener"' : '';
    qq{<a href="$u"$ext><b>$n</b><span>$d</span></a>} } @{ $o->{help} };

  # 교육과정: curriculum.pl 의 모듈을 순서대로 (공정위 대외교육 커리큘럼 흐름)
  my $cu = $CU{$id} or die "curriculum $id";
  my %LK = (toon => $toon, card => 'cardnews.html', game => 'games.html', terms => 'terms.html', faq => 'faq.html',
            news => 'news.html', video => 'videos.html', card2 => "../cardnews/$id-2/", practice => 'practice.html', overview => '#overview', ftc => '../ftc/',
            short => $hasShort ? "../shorts/$id.mp4" : 'videos.html');
  my $journey = '';
  my @mods = @{ $cu->{mods} };
  for my $i (0 .. $#mods) {
    my $m = $mods[$i]; my $n = $i + 1;
    my $pts = join '', map { qq{<li>$_</li>} } @{ $m->{p} };
    my $acts = '';
    for my $x (@{ $m->{a} }) {
      my ($lab, $k) = @$x; my ($kk, $hash) = split /#/, $k, 2; my $href = $LK{$kk} // $k; $href .= "#$hash" if $hash;
      my $vattr = $kk eq 'short' && $hasShort ? qq{ data-video="../shorts/$id.mp4" data-poster="../shorts/$id.jpg"} : '';
      my $cls = $acts ? 'go sub' : 'go';
      $acts .= qq{<a class="$cls" href="$href" data-step="$n"$vattr>$lab</a>};
    }
    my %ty; my @ty;
    for my $x (@{ $m->{a} }) { my $k = $x->[1]; my $c = ctype($id, $k); push @ty, $c unless $ty{$c}++ }
    my $tys = join '', map { qq{<span>$_</span>} } @ty;
    my $trk = $m->{trk} // '공통';
    my $mk = $m->{m} =~ /실습/ ? ' lab' : $m->{m} =~ /사례/ ? ' case' : '';
    $journey .= <<"J";
      <li class="step$mk" data-n="$n" data-trk="$trk">
        <div class="no"><b>@{[ sprintf '%02d', $n ]}</b><span>$m->{m}</span></div>
        <div class="txt">
          <div class="meta"><span class="stage">과목 $n</span><span class="trk">👥 $trk</span></div>
          <h3>$m->{t}</h3>
          <p>$m->{d}</p>
          <ul class="pts">$pts</ul>
          <div class="tys"><small>콘텐츠</small>$tys</div>
          <div class="acts">$acts<label class="chk"><input type="checkbox" data-step="$n"> 학습 완료</label></div>
        </div>
      </li>
J
  }
  my $nmods = scalar @mods;
  my $tf = join '', map { qq{<button data-t="$_">$_</button>} } @{ $cu->{tracks} // [] };
  $tf = $tf ? qq{<div class="tf" id="tf"><small>대상별로 보기</small><button data-t="" class="on">전체</button>$tf</div>} : '';
  my $more = '';
  for (['kit', '🧰', '실무자료', 'kits.html', '과목별 점검표·서식 키트·사례집·연습 카드'], ['video', '🎬', '공정위 영상', 'videos.html', '공정거래위원회 TV의 교육·홍보 영상'], ['news', '📰', '뉴스로 보는 실제 사례', 'news.html', '방송 뉴스로 보도된 제재 사례와 피해 주의보']) {
    my ($k, $ic, $t, $u, $d) = @$_; my $n = $c->{$k} // 0; next unless $n;
    $more .= qq{<a class="more" href="$u"><span class="ic">$ic</span><span><b>$t <i>$n</i></b><small>$d</small></span><em>→</em></a>};
  }
  my $epnav = join '', map { my $x = $main::EP[$_]; my ($t) = grep { $_->{id} eq $x } @S; my $on = $x eq $id ? ' class="on"' : '';
    $t ? sprintf(qq{<a$on href="../%s/"><img src="../world/art/poster_%s.jpg" alt="" loading="lazy"><span><b>EP.%02d</b>%s</span></a>}, $x, $x, $_ + 1, $t->{nm}) : '' } 0 .. $#main::EP;

  return <<"H";
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0d0b14">
<title>$s->{nm}, 처음이세요? — $BRAND $ep</title>
<meta name="description" content="$s->{nm}의 기본부터 꼭 알아야 할 권리까지, 웹툰·쇼츠·카드뉴스·게임으로 차근차근 배워요.">
<style>
$a{fonts}\@font-face{font-family:'MaruBuri';src:url('../real-or-fake/fonts/MaruBuri-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
*{box-sizing:border-box}
:root{--c1:$s->{c1};--c2:$s->{c2};--gold:#e9c47c;--ink:#0d0b14;--card:#17131f;--line:rgba(255,255,255,.09);--sub:#b8b0c8}
html{background:var(--ink);scroll-behavior:smooth}
body{margin:0;font-family:"Malgun Gothic",sans-serif;color:#f1edf8;word-break:keep-all;overflow-x:hidden;line-height:1.6}
a{color:inherit}
.bar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:14px;padding:10px clamp(14px,4vw,40px);background:rgba(13,11,20,.88);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.brand{font-family:'Yangjin',sans-serif;font-size:19px;text-decoration:none;color:#fff;white-space:nowrap}
.brand em{font-style:normal;color:var(--gold)}
.bar .here{font-size:13px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.prog{margin-left:auto;display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--sub);white-space:nowrap}
.prog .track{width:90px;height:6px;border-radius:9px;background:#2a2436;overflow:hidden}
.prog .track i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--c2),var(--gold));transition:width .5s}
.call{text-decoration:none;font-size:13px;border:1px solid rgba(233,196,124,.6);color:var(--gold);border-radius:99px;padding:6px 12px;white-space:nowrap}

/* 1. 첫 화면 */
.hero{position:relative;display:grid;grid-template-columns:1.05fr .95fr;align-items:center;gap:20px;max-width:1200px;margin:0 auto;padding:clamp(28px,5vw,60px) clamp(16px,4vw,40px) 10px}
.hero .copy{position:relative;z-index:2;min-width:0}
.hero>*{min-width:0}
.kick{display:inline-flex;gap:8px;align-items:center;font-size:13px;color:var(--gold);letter-spacing:.08em}
.kick i{font-style:normal;color:#fff;background:linear-gradient(90deg,var(--c1),var(--c2));border-radius:99px;padding:3px 11px;letter-spacing:0}
h1{font-family:'Yangjin',sans-serif;font-weight:400;font-size:clamp(38px,5.6vw,72px);line-height:1.12;margin:12px 0 14px;color:#fff}
h1 em{font-style:normal;background:linear-gradient(90deg,#fff,var(--gold));-webkit-background-clip:text;background-clip:text;color:transparent}
.def{font-size:clamp(16px,1.6vw,19px);line-height:1.85;color:#e4def0;margin:0 0 18px;max-width:600px}
.law{display:inline-block;font-size:13px;color:var(--sub);border:1px solid var(--line);border-radius:8px;padding:4px 10px;margin-bottom:22px}
.cta{display:flex;flex-wrap:wrap;gap:10px}
.btn{font-family:'GmarketSans',sans-serif;font-size:16px;text-decoration:none;border-radius:12px;padding:14px 22px;display:inline-flex;align-items:center;gap:8px;transition:transform .15s,filter .15s}
.btn:hover{transform:translateY(-2px);filter:brightness(1.08)}
.btn.gold{background:linear-gradient(180deg,#f5d79b,#c99a48);color:#1a1206}
.btn.ghost{border:1px solid rgba(255,255,255,.3);color:#fff;background:rgba(255,255,255,.06)}
.hero .art{position:relative;border-radius:22px;overflow:hidden;aspect-ratio:4/5;max-height:560px;width:100%;box-shadow:0 30px 60px rgba(0,0,0,.5)}
.hero .art img{width:100%;height:100%;object-fit:cover;object-position:50% 25%}
.hero .art::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(13,11,20,.85),transparent 45%)}
.hero .art figcaption{position:absolute;left:18px;right:18px;bottom:16px;z-index:2;font-size:14px;color:#e4def0}
.hero .art figcaption b{display:block;font-family:'MaruBuri',serif;font-size:19px;color:#fff;margin-bottom:2px}

/* 공통 섹션 */
.sec{max-width:1200px;margin:0 auto;padding:clamp(40px,6vw,72px) clamp(16px,4vw,40px) 0}
.sh{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:20px}
.sh h2{font-family:'MaruBuri',serif;font-size:clamp(24px,3vw,34px);margin:0;color:#fff}
.sh .tag{font-size:12px;letter-spacing:.25em;color:var(--gold)}
.sh p{flex-basis:100%;margin:2px 0 0;color:var(--sub)}

/* 2. 1분 개요 */
.flow{list-style:none;margin:0 0 22px;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:10px;counter-reset:f}
.flow li{position:relative;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 16px 14px}
.flow li:not(:last-child)::after{content:"›";position:absolute;right:-12px;top:50%;transform:translateY(-50%);z-index:2;width:22px;height:22px;border-radius:50%;background:var(--gold);color:#1a1206;font:700 17px/21px sans-serif;text-align:center}
.flow .n{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,var(--c1),var(--c2));font-weight:700;font-size:13px;margin-bottom:8px}
.flow b{display:block;font-size:17px;color:#fff}
.flow small{color:var(--sub);font-size:13.5px}
.ov{display:grid;grid-template-columns:1.6fr 1fr;gap:16px}
.musts{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.must{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--c2);border-radius:14px;padding:16px 18px}
.must b{display:block;font-size:17px;color:#fff;margin-bottom:4px}
.must p{margin:0;font-size:14.5px;color:#d3cbe2;line-height:1.7}
.side{display:flex;flex-direction:column;gap:12px}
.flags{background:linear-gradient(160deg,rgba(229,72,77,.16),rgba(229,72,77,.05));border:1px solid rgba(229,72,77,.4);border-radius:14px;padding:16px 18px}
.flags h3,.help h3{margin:0 0 8px;font-size:16px;color:#fff}
.flags ul{margin:0;padding:0;list-style:none;display:grid;gap:7px}
.flags li{font-size:14.5px;color:#ffd9da;padding-left:24px;position:relative}
.flags li::before{content:"";position:absolute;left:2px;top:.5em;width:8px;height:8px;border-radius:2px;background:#dc2626}
.help{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
.help a{display:flex;justify-content:space-between;gap:10px;text-decoration:none;padding:9px 0;border-top:1px solid var(--line)}
.help a:first-of-type{border-top:0}
.help a b{font-size:14.5px;color:#fff}
.help a span{font-size:13px;color:var(--gold);white-space:nowrap}

/* 3. 교육과정 */
.goal{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px}
.goal div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 18px}
.goal small{display:block;font-size:12px;letter-spacing:.2em;color:var(--gold);margin-bottom:4px}
.goal p{margin:0;font-size:15px;color:#e4def0}
.journey{list-style:none;margin:0;padding:0;display:grid;gap:14px;position:relative;counter-reset:m}
.journey::before{content:"";position:absolute;left:46px;top:30px;bottom:30px;width:2px;background:linear-gradient(var(--c2),rgba(233,196,124,.2))}
.step{position:relative;display:grid;grid-template-columns:92px 1fr;background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;transition:border-color .2s}
.step:hover{border-color:rgba(233,196,124,.45)}
.step .no{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;padding-top:20px;gap:6px}
.step .no b{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,var(--c1),var(--c2));font-family:'GmarketSans',sans-serif;font-size:19px;color:#fff;box-shadow:0 0 0 5px var(--card)}
.step .no span{font-size:12px;color:var(--sub);background:var(--card);padding:0 4px}
.step.case .no b{background:linear-gradient(135deg,#7c3aed,#c084fc)}
.step.lab .no b{background:linear-gradient(135deg,#b45309,var(--gold));color:#1a1206}
.meta{display:flex;gap:8px;align-items:center;margin-bottom:6px}
.trk{font-size:12.5px;color:var(--sub)}
.tys{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 10px}
.step .tys small{font-size:12px;color:var(--sub);margin-right:2px}
.step .tys span{font-size:12.5px;border:1px solid rgba(233,196,124,.35);background:rgba(233,196,124,.08);border-radius:99px;padding:2px 10px;color:#f3e7cf}
.tf{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 16px}
.tf small{color:var(--sub);font-size:13px;margin-right:4px}
.tf button{font:inherit;font-size:13.5px;border:1px solid var(--line);background:var(--card);color:inherit;border-radius:99px;padding:6px 13px;cursor:pointer}
.tf button.on{background:var(--gold);color:#1a1206;border-color:var(--gold);font-weight:700}
.step.hide{display:none}
.stage{font-size:12px;font-weight:700;letter-spacing:.06em;color:#1a1206;background:var(--gold);border-radius:99px;padding:3px 10px}
.min{font-size:12.5px;color:var(--sub)}
.step .txt{padding:18px 22px 18px 4px}
.step h3{margin:0 0 4px;font-size:20px;color:#fff;font-family:'GmarketSans',sans-serif}
.step p{margin:0 0 10px;color:#d3cbe2;font-size:15px}
.pts{margin:0 0 14px;padding:0;list-style:none;display:grid;gap:6px}
.pts li{position:relative;padding-left:18px;font-size:14.5px;color:#e4def0;line-height:1.65}
.pts li::before{content:"";position:absolute;left:3px;top:.62em;width:7px;height:7px;border-radius:50%;background:var(--c2)}
.acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.go{font-family:'GmarketSans',sans-serif;font-size:15px;text-decoration:none;color:#fff;background:linear-gradient(90deg,var(--c1),var(--c2));border-radius:10px;padding:10px 18px;cursor:pointer}
.go.sub{background:transparent;border:1px solid rgba(255,255,255,.3)}
.chk{margin-left:auto;font-size:13.5px;color:var(--sub);display:flex;align-items:center;gap:6px;cursor:pointer}
.chk input{width:18px;height:18px;accent-color:#7ee2a8}
.step.ok{border-color:rgba(126,226,168,.45)}
.step.ok .chk{color:#7ee2a8;font-weight:700}
.step.ok .stage{background:#7ee2a8}
.finish{display:none;margin-top:16px;text-align:center;padding:22px;border-radius:18px;background:linear-gradient(120deg,var(--c1),var(--c2));font-family:'MaruBuri',serif;font-size:20px;color:#fff}
.finish.on{display:block}

/* 4. 더 알아보기 */
.mores{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.more{display:flex;align-items:center;gap:14px;text-decoration:none;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
.more:hover{border-color:rgba(233,196,124,.45)}
.more .ic{font-size:30px}
.more b{display:block;color:#fff;font-size:16px}
.more b i{font-style:normal;font-size:12px;color:var(--gold);margin-left:4px}
.more small{color:var(--sub);font-size:13.5px}
.more em{margin-left:auto;font-style:normal;color:var(--gold);font-size:20px}

/* 5. 다른 섹션 */
.eps{display:grid;grid-template-columns:repeat(7,1fr);gap:10px}
.eps a{position:relative;display:block;aspect-ratio:3/4;border-radius:14px;overflow:hidden;text-decoration:none;border:2px solid transparent}
.eps a img{width:100%;height:100%;object-fit:cover;object-position:50% 30%;transition:transform .5s}
.eps a:hover img{transform:scale(1.06)}
.eps a::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.85),transparent 55%)}
.eps a span{position:absolute;left:10px;right:8px;bottom:8px;z-index:2;font-size:14px;color:#fff;font-weight:700;line-height:1.3}
.eps a span b{display:block;font-family:'MaruBuri',serif;font-size:11.5px;color:var(--gold)}
.eps a.on{border-color:var(--gold)}
.foot{margin:56px auto 0;padding:26px 16px 34px;border-top:1px solid var(--line);display:flex;align-items:center;justify-content:center;gap:16px;color:#9f95b8}
.foot img{height:46px;width:auto;background:#fff;border-radius:8px;padding:6px 10px}
.foot b{display:block;color:#efeaf8;font-size:16px}
.foot span{font-size:13px}

/* 쇼츠 창 */
.vbox{position:fixed;inset:0;z-index:80;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.88)}
.vbox.on{display:flex}
.vbox video{max-height:88vh;max-width:94vw;aspect-ratio:9/16;border-radius:14px;background:#000}
.vbox button{position:absolute;right:18px;top:14px;font-size:26px;color:#fff;background:none;border:0;cursor:pointer}

\@media(max-width:900px){
  .hero{grid-template-columns:1fr}.hero .art{order:-1;aspect-ratio:16/11;max-height:none}
  .flow{grid-template-columns:1fr 1fr}.flow li:nth-child(2)::after{display:none}
  .ov{grid-template-columns:1fr}.eps{grid-template-columns:repeat(4,1fr)}
  .prog .lab{display:none}
}
\@media(max-width:620px){
  .bar .here{display:none}.prog .track{width:60px}
  .musts{grid-template-columns:1fr}.mores{grid-template-columns:1fr}
  .journey::before{display:none}
  .step{grid-template-columns:1fr}.step .no{flex-direction:row;padding:16px 18px 0;justify-content:flex-start}.step .no b{width:42px;height:42px;font-size:16px}.step .txt{padding:10px 18px 18px}
  .goal{grid-template-columns:1fr}.chk{margin-left:0;flex-basis:100%}
  .step:hover{transform:none}
  .eps{grid-template-columns:repeat(3,1fr)}
}
</style>
</head>
<body>
<nav class="bar">
  <a class="brand" href="../">$BRANDH</a>
  <span class="here">$ep · $s->{ic} $s->{nm}</span>
  <span class="prog" title="학습 진행도"><span class="lab">학습 진행</span><span class="track"><i id="pbar"></i></span><b id="ptxt">0/$nmods</b></span>
  <a class="call" href="tel:1372">📞 1372</a>
</nav>

<header class="hero">
  <div class="copy">
    <span class="kick">$ep <i>$s->{ic} $s->{nm}</i></span>
    <h1><em>$s->{nm}</em>,<br>처음이세요?</h1>
    <p class="def">$o->{def}</p>
    <span class="law">📘 관련 법 · $s->{law}</span>
    <div class="cta"><a class="btn gold" href="#journey">▶ 교육과정 시작</a><a class="btn ghost" href="#overview">1분 개요부터</a></div>
  </div>
  <figure class="art"><img src="../world/art/poster_$id.jpg" alt="$h->[0]와 공듀, 윤결"><figcaption><b>이번 이야기의 주인공 · $h->[0]</b>$h->[0] $h->[1]세 · $h->[2] — “$h->[4]”</figcaption></figure>
</header>

<section class="sec" id="overview">
  <div class="sh"><span class="tag">1분 개요</span><h2>큰 그림부터 잡아요</h2><p>$s->{nm}는 이렇게 흘러가요. 단계마다 내 권리가 있어요.</p></div>
  <ol class="flow">$steps</ol>
  <div class="ov">
    <div class="musts">$must</div>
    <div class="side">
      <div class="flags"><h3>이런 말을 들으면 멈추세요</h3><ul>$flags</ul></div>
      <div class="help"><h3>도움받는 곳</h3>$help</div>
    </div>
  </div>
</section>

<section class="sec" id="journey">
  <div class="sh"><span class="tag">교육과정</span><h2>$s->{nm} 교육과정 · $nmods과목</h2><p>공통 과목(개론 → 사례 → 위반 유형 → 대응 → 신고 실습 → 법적 대응)에 대상별 과목을 더했어요. 과목마다 그 내용에 맞는 콘텐츠(영상·웹툰·게임·점검표·서식·사례집)로 바로 이어져요. 온라인 과정이라 순서와 속도는 자유예요.</p></div>
  <div class="goal"><div><small>교육 대상</small><p>$cu->{who}</p></div><div><small>교육 목표</small><p>$cu->{goal}</p></div></div>
$tf
  <ol class="journey">
$journey  </ol>
  <div class="finish" id="finish">🎉 $s->{nm} 교육과정을 모두 마쳤어요! 이제 스스로 지키고 대응할 수 있어요.</div>
</section>

@{[ $more ? qq{<section class="sec"><div class="sh"><span class="tag">더 알아보기</span><h2>실무자료 · 실제 사례 · 공식 영상</h2></div><div class="mores">$more</div></section>} : '' ]}

<section class="sec">
  <div class="sh"><span class="tag">다른 이야기</span><h2>일곱 개의 장터</h2></div>
  <nav class="eps">$epnav</nav>
</section>
$a{foot}
<div class="vbox" id="vbox"><button aria-label="닫기">✕</button><video controls playsinline></video></div>
<script>
(function(){
  var KEY='jeoul-cu-$id', steps=[].slice.call(document.querySelectorAll('.step')), got={};
  try{got=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
  function paint(){var n=0;steps.forEach(function(s){var ok=!!got[s.dataset.n];s.classList.toggle('ok',ok);var c=s.querySelector('.chk input');if(c)c.checked=ok;if(ok)n++});
    document.getElementById('pbar').style.width=(n/steps.length*100)+'%';document.getElementById('ptxt').textContent=n+'/'+steps.length;
    document.getElementById('finish').classList.toggle('on',n===steps.length)}
  function mark(n,v){if(v===false)delete got[n];else got[n]=1;try{localStorage.setItem(KEY,JSON.stringify(got))}catch(e){}paint()}
  var vb=document.getElementById('vbox'),vv=vb.querySelector('video');
  function closeV(){vv.pause();vb.classList.remove('on')}
  vb.querySelector('button').onclick=closeV;vb.onclick=function(e){if(e.target===vb)closeV()};
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeV()});
  [].forEach.call(document.querySelectorAll('.chk input'),function(c){c.addEventListener('change',function(){mark(c.dataset.step,c.checked)})});
  [].forEach.call(document.querySelectorAll('.go'),function(a){a.addEventListener('click',function(e){
    if(a.dataset.video){e.preventDefault();vv.src=a.dataset.video;vv.poster=a.dataset.poster||'';vb.classList.add('on');vv.play().catch(function(){})}
  })});
  var tf=document.getElementById('tf');if(tf)[].forEach.call(tf.querySelectorAll('button'),function(b){b.onclick=function(){
    [].forEach.call(tf.querySelectorAll('button'),function(x){x.classList.toggle('on',x===b)});
    steps.forEach(function(s){var t=s.dataset.trk;s.classList.toggle('hide',!!b.dataset.t&&t!==b.dataset.t&&t!=='공통')})}});
  paint();
})();
</script>
</body>
</html>
H
}
1;
