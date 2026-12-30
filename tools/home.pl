# 루트 메인 — 드라마 홍보 누리집 「저울의 품격 시즌 1 · 기울어진 장터」
# gen-site.pl 이 require 해서 home_html(...) 을 부름. 세계관·인물 설정은 world/세계관.md 기준
use strict; use warnings;

our @EP = qw(ecommerce multilevel franchise advertising subcontract darkpattern installment);
# 섹션별 서브 주인공: 이름, 나이, 설정, 교육 대상, 대사, 에피소드 제목, 줄거리
our %HERO = (
  ecommerce   => ['단비', 17, '장터 소녀 탐정 · 부엉이 ‘부엉’과 함께', '10~20대 온라인·중고거래 이용자', '싸다고 바로 사면 안 돼요. 먼저 확인!',
                  '한 글자 다른 등불', '한결국 만물장터 등불 골목, 오늘만 반값이라던 가짜 가게. 단비와 공듀가 가짜 안전결제 링크의 꼬리를 밟는다.'],
  multilevel  => ['도윤', 24, '과거 시험에 세 번 떨어진 유생', '20대 대학생·취업준비생', '한 달에 천 냥… 진짜일까?',
                  '부자 되는 지름길?', '판매원이 되려면 물건부터 사라는 친구. 윤결이 도윤에게 ‘숫자로 따지는 법’을 가르친다.'],
  franchise   => ['장만복', 52, '은퇴한 포도청 군관 · 국밥 주막 창업 준비', '40~50대 퇴직·예비 창업자', '평생 모은 돈, 이번엔 제대로!',
                  '오늘만 할인되는 계약', '오늘 계약해야 할인이라는 본부 직원. 공듀가 만복과 함께 두꺼운 정보공개서를 펼친다.'],
  advertising => ['하리', 19, '환영구슬 크리에이터 지망생', '10대 후반~20대 SNS 이용자', '내 돈 내산이라잖아요!',
                  '인생템의 비밀', '반짝이는 후기 속에 숨은 한 줄. 하리와 공듀가 환영 광고의 정체를 밝힌다.'],
  subcontract => ['무쇠', 38, '작은 대장간 공방 주인', '소규모 제조 중소기업 대표', '계약서도 쇠처럼 단단히.',
                  '계약서는 나중에?', '큰 상단의 급한 주문, 계약서는 나중에? 윤결이 무쇠의 공방을 지킬 서면을 건넨다.'],
  darkpattern => ['서진', 31, '사역원 역관 · 어느새 구독 일곱 개', '30대 바쁜 직장인 (구독 서비스 이용자)', '다음, 다음, 확인… 어라?',
                  '무료 체험의 함정', '무료 체험이 끝나자 날아온 결제 알림. 공듀가 서진의 손을 잡고 구독 미로를 빠져나온다.'],
  installment => ['복순 할매', 68, '떡집 할머니', '60~70대 고령층 (할부·상조)', '자식들한테 짐이 되긴 싫어서…',
                  '할부의 유혹', '열두 달이면 괜찮다는 안마의자와 끝없는 할부 사슬. 공듀와 윤결이 할매의 7일을 지킨다.'],
);

our %AUD = (
  ecommerce => 'consumer starter business', multilevel => 'consumer starter', franchise => 'starter business',
  advertising => 'consumer starter business', subcontract => 'business', darkpattern => 'consumer business', installment => 'consumer business',
);

our %WHY = (
  ecommerce   => '온라인 쇼핑 사기를 알아보고, 청약철회로 안전하게 거래하는 법을 배워요.',
  multilevel  => '합법 다단계와 불법 피라미드를 구별하고, 수당 구조를 숫자로 따져 보는 법을 배워요.',
  franchise   => '정보공개서와 가맹계약서에서 꼭 볼 항목을 짚고, 창업 위험을 줄이는 법을 배워요.',
  advertising => '뒷광고와 과장 광고를 가려내고, 올바르게 알리는 광고 기준을 배워요.',
  subcontract => '서면 계약, 제때 받는 대금, 기술자료 보호까지 수급사업자의 권리를 배워요.',
  darkpattern => '숨은 결제와 해지 방해를 알아채고, 구독을 안전하게 관리하는 법을 배워요.',
  installment => '할부 철회와 상조 해약처럼 계약한 뒤에도 지킬 수 있는 권리를 배워요.',
);

sub home_html {
  my %a = @_; my @S = @{ $a{S} }; my %S = map { $_->{id} => $_ } @S;
  my ($cast, $eps) = ('', '');
  my $n = 0;
  for my $id (@EP) {
    my $s = $S{$id} or next; my $h = $HERO{$id}; $n++;
    my $ep = sprintf 'EP.%02d', $n;
    my $c = $s->{cnt} // {};
    my @chips = grep { $_ } map { my ($k, $l) = @$_; ($c->{$k} // 0) ? "<span>$l $c->{$k}</span>" : '' }
      (['game', '🎮 게임'], ['toon', '📖 웹툰'], ['card', '🗂️ 카드뉴스'], ['video', '🎬 영상'], ['news', '📰 뉴스']);
    $cast .= <<"C";
      <a class="hero-card" href="$id/" data-aud="$AUD{$id}">
        <div class="ph"><img src="world/art/symbol_$id.jpg?v=s1" alt="" loading="lazy"></div>
        <div class="info">
          <h3>$s->{nm}</h3>
          <p class="why">$WHY{$id}</p>
          <p class="aud">권장 대상 · $h->[3]</p>
          <span class="go">교육과정 보기 →</span>
        </div>
      </a>
C
    $eps .= <<"E";
      <a class="ep-card" href="$id/" style="--c1:$s->{c1};--c2:$s->{c2}">
        <img src="world/art/poster_$id.jpg?v=p2" alt="" loading="lazy">
        <div class="shade"></div>
        <div class="txt">
          <span class="no">$ep</span>
          <span class="law">$s->{ic} $s->{nm} · $s->{law}</span>
          <h3>$h->[5]</h3>
          <p>$h->[6]</p>
          <div class="chips">@{[ join '', @chips ]}</div>
          <span class="watch">▶ 지금 보기</span>
        </div>
      </a>
E
  }
  my $shorts = $a{nshort} ? <<"SH" : '';
  <section class="band-sec" id="shorts">
    <div class="sec-head"><span class="kicker">쇼츠</span><h2>30초 예고편</h2><p>옆으로 넘겨 보고, 누르면 전체 화면으로 위아래로 넘겨 봐요.</p></div>
    <div class="srow">
$a{sitems}    </div>
  </section>
SH
  my $hasTr = -e 'shorts/trailer.mp4';
  my $trailer = $hasTr ? '<a class="btn ghost" href="#trailer">▶ 예고편 보기</a>' : $a{nshort} ? '<button class="btn ghost" id="playTrailer">▶ 쇼츠 보기</button>' : '';
  my $trSec = $hasTr ? qq{<section class="trailer" id="trailer" aria-label="시즌 1 예고편">\n  <video src="shorts/trailer.mp4?v=20261230c" poster="shorts/trailer.jpg" controls playsinline preload="none"></video>\n</section>\n} : '';
  my $FONTS = $a{fonts};
  return <<"H";
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f6f2ea">
<title>저울의 품격 — 꼭 알아야 할 공정거래 | 공정거래 교육 오리지널</title>
<meta name="description" content="공정거래위원회가 만든 무료 온라인 교육 플랫폼입니다. 일상 속 소비자부터 창업을 준비하는 예비 사업자, 공정한 거래를 만들어가는 사업자까지, 누구나 생활과 경제활동에 꼭 필요한 공정거래 지식을 다양한 콘텐츠로 쉽고 재미있게 배워보세요.">
<meta property="og:title" content="저울의 품격 — 꼭 알아야 할 공정거래">
<meta property="og:image" content="world/art/og.jpg?v=20261224">
<link rel="preload" as="font" type="font/ttf" href="fonts/EastSeaDokdo-Regular.ttf" crossorigin>
<link rel="preload" as="image" href="world/art/hero_still.jpg?v=1" media="(min-width:701px)">
<link rel="preload" as="image" href="world/art/hero_still_m.jpg?v=1" media="(max-width:700px)">
<style>
${FONTS}\@font-face{font-family:'East Sea Dokdo';src:url('fonts/EastSeaDokdo-Regular.ttf') format('truetype');font-display:swap}
\@font-face{font-family:'MaruBuri';src:url('real-or-fake/fonts/MaruBuri-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
/* 한지 톤: 미색 바탕, 먹색 글씨, 쪽빛 강조 하나, 금빛은 작은 글씨에만 */
:root{--paper:#F7F5F0;--card:#FFFFFF;--line:#D8D2C7;--ink:#172333;--ink2:#526071;--ink3:#5E6A79;--jok:#1F3864;--jok2:#172B4D;--gold:#805C23;--goldline:#B78B43;--focus:#005FCC;--ease:cubic-bezier(.2,.7,.2,1)}
*{box-sizing:border-box}
html{scroll-behavior:smooth;background:var(--paper)}
body{margin:0;color:var(--ink);font-family:"Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere;line-height:1.6;overflow-x:hidden;background:var(--paper)}
a{color:inherit}
a:focus-visible,button:focus-visible,summary:focus-visible,input:focus-visible{outline:2px solid var(--focus);outline-offset:3px}
.skip{position:absolute;left:8px;top:-64px;z-index:99;background:var(--jok);color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700;transition:top .15s}
.skip:focus{top:8px}
.resume{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:14px 20px;background:var(--card);border:1px solid var(--jok);border-radius:12px;font-size:16px}
.resume[hidden]{display:none !important}
.resume strong{color:var(--jok)}
.resume a{display:inline-flex;align-items:center;min-height:44px;color:var(--jok);font-weight:700;text-underline-offset:4px}
.resume button{font:inherit;font-size:14px;min-height:40px;padding:0 12px;border:1px solid var(--line);border-radius:8px;background:var(--card);cursor:pointer}
$a{shortsCss}
/* 상단 바 */
.nav{position:fixed;inset:0 0 auto;z-index:50;display:flex;align-items:center;gap:24px;height:64px;padding:0 clamp(16px,4vw,48px);transition:background-color .25s var(--ease),box-shadow .25s var(--ease)}
.nav.solid{background:rgba(246,242,234,.92);backdrop-filter:blur(8px);box-shadow:0 1px 0 var(--line)}
.nav .brand{font-family:'East Sea Dokdo','Yangjin',sans-serif;font-size:32px;line-height:1;text-decoration:none;color:var(--ink);white-space:nowrap}
.nav .brand em{font-style:normal;color:var(--jok)}
.nav .links{display:flex;gap:24px;margin-left:auto}
.nav .links a{text-decoration:none;font-size:14px;color:var(--ink2);transition:color .2s}
.nav .links a:hover{color:var(--ink)}
.nav .call{display:inline-flex;align-items:center;gap:6px;text-decoration:none;font-size:13px;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:8px;padding:8px 12px;white-space:nowrap}
.nav .links a{font-size:16px;font-weight:700;color:var(--ink)}.nav .links a:hover{color:var(--jok)}
\@media (min-width:761px){.nav:not(.solid){background:rgba(250,247,240,.94);box-shadow:0 1px 0 var(--line)}.hero{margin-top:64px}}
\@media (max-width:1100px) and (min-width:761px){.nav{gap:16px}.nav .links{gap:18px}.nav .links a{font-size:15px;white-space:nowrap}}
\@media (max-width:760px){.nav:not(.solid) .call{position:absolute;right:12px;top:calc(min(118vw,620px) - 88px)}}
/* 히어로: 왼쪽 글, 오른쪽 액자 그림 */
.hero{position:relative;display:flex;align-items:center;min-height:min(calc(100vh - 64px),960px);padding:64px clamp(20px,6vw,96px) 80px;overflow:hidden;isolation:isolate}
.hero picture{position:absolute;inset:0;z-index:-2;display:block;background:#e9e2d4}
.hero::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(246,242,234,.96) 0,rgba(246,242,234,.86) 28%,rgba(246,242,234,.3) 46%,rgba(246,242,234,0) 58%),linear-gradient(0deg,#f6f2ea 0,rgba(246,242,234,0) 16%)}
\@media (max-width:1280px) and (min-width:761px){.hero::before{background:linear-gradient(90deg,rgba(246,242,234,.97) 0,rgba(246,242,234,.88) 38%,rgba(246,242,234,.35) 50%,rgba(246,242,234,0) 60%),linear-gradient(0deg,#f6f2ea 0,rgba(246,242,234,0) 16%)}.hero .kv{object-position:85% 0}}
.hero .kv{width:100%;height:100%;object-fit:cover;object-position:72% 0;display:block}
.hero .copy{position:relative;max-width:540px}
.hero .kvv{position:absolute;inset:0;opacity:0;transition:opacity .9s ease}.hero .kvv.on{opacity:1}
.hero .say{position:absolute;right:clamp(20px,4vw,64px);bottom:19%;z-index:1;width:min(44vw,600px);margin:0;text-align:center;font-family:'MaruBuri',serif;font-weight:700;font-size:clamp(18px,1.7vw,24px);line-height:1.5;color:#fff;text-shadow:0 1px 3px rgba(20,14,8,.9),0 0 16px rgba(20,14,8,.65);opacity:0;transition:opacity .3s ease;pointer-events:none}
.hero .say.on{opacity:1}.hero .say b{display:block;font-size:.72em;color:#f3dca6}
.hero .vbtn{position:absolute;right:clamp(16px,4vw,48px);bottom:24px;z-index:2;display:flex;gap:8px}.hero .vbtn[hidden]{display:none}
.hero .vbtn button{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border:1px solid var(--line);border-radius:8px;background:rgba(255,253,248,.88);color:var(--ink);font:inherit;font-size:13px;cursor:pointer}
.hero .vbtn button:hover{background:#fffdf8}.hero .vbtn button:focus-visible{outline:2px solid var(--jok);outline-offset:2px}
\@media (max-width:1100px) and (min-width:701px){.hero{display:block;min-height:0;padding:0 0 48px}.hero picture{position:relative;height:56vw}.hero picture::after{content:"";position:absolute;inset:auto 0 0;height:22%;background:linear-gradient(0deg,#f6f2ea,rgba(246,242,234,0))}.hero::before{display:none}.hero .copy{max-width:720px;margin:-24px clamp(20px,6vw,64px) 0}.hero .say{right:3vw;width:46vw;bottom:auto;top:calc(56vw - 200px)}.hero .vbtn{bottom:auto;top:calc(56vw - 96px)}.hero .scroll{display:none}}
.badge{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--gold)}
.badge::before{content:"";width:24px;height:1px;background:currentColor}
.title{font-family:'East Sea Dokdo','Yangjin',sans-serif;font-weight:400;margin:20px 0 24px;line-height:1;white-space:nowrap;display:flex;width:fit-content;flex-direction:column;align-items:center;font-size:clamp(64px,6.8vw,100px);color:var(--ink)}
.title .word{position:relative;isolation:isolate;letter-spacing:-.01em}.title .scale{position:absolute;left:50%;top:52%;z-index:-1;width:auto;height:1.45em;transform:translate(-50%,-50%);opacity:.32;pointer-events:none}
.title .sub{display:flex;align-items:center;gap:.9em;align-self:stretch;margin-top:.45em;font-family:'MaruBuri',serif;font-weight:700;font-size:.15em;letter-spacing:.32em;color:var(--gold)}.title .sub::before,.title .sub::after{content:"";flex:1;height:1px;background:currentColor;opacity:.55}
.title small{display:block;font-size:.2em;letter-spacing:.12em;line-height:1.4;margin-bottom:.45em;color:var(--jok);font-family:'MaruBuri',serif;font-weight:700}
.season{font-family:'MaruBuri',serif;font-size:clamp(18px,2vw,24px);color:var(--ink);margin:0 0 16px}
.season b{color:var(--gold);font-weight:700;margin-right:8px}
.purpose{font-size:clamp(16px,1.5vw,18px);line-height:1.75;color:var(--ink);margin:0 0 20px}
.logline{font-size:clamp(15px,1.4vw,17px);line-height:1.8;color:var(--ink2);margin:0 0 20px}
.logline br{display:none}
.meta{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:13px;color:var(--ink3);margin-bottom:28px}
.meta span{display:inline-flex;align-items:center;gap:6px}
.meta .age{border:1px solid var(--ink3);border-radius:4px;padding:0 6px;color:var(--ink2)}
.btns{display:flex;flex-wrap:wrap;gap:12px}
.btn{font:inherit;font-family:'GmarketSans',sans-serif;font-size:16px;border:1px solid transparent;border-radius:8px;min-height:48px;padding:12px 24px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:8px;transition:background-color .2s var(--ease),border-color .2s var(--ease),transform .1s}
.btn:active{transform:scale(.98)}
.btn.gold{background:var(--jok);color:#fff}
.btn.gold:hover{background:var(--jok2)}
.btn.ghost{background:var(--card);color:var(--ink);border-color:var(--line)}
.btn.ghost:hover{border-color:rgba(43,36,26,.28)}
.scroll{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);font-size:12px;color:var(--ink3)}
/* 예고편 */
.trailer{max-width:1200px;margin:0 auto;padding:0 clamp(18px,5vw,72px) clamp(48px,6vw,80px)}
.trailer video{display:block;width:100%;aspect-ratio:16/9;border-radius:16px;background:#1f1b16;box-shadow:0 24px 48px -28px rgba(43,36,26,.5)}
/* 공통 섹션 */
main{position:relative}
section[id],header[id]{scroll-margin-top:80px}
.band-sec{padding:clamp(72px,9vw,128px) clamp(18px,5vw,72px);max-width:1440px;margin:0 auto}
.sec-head{margin-bottom:40px}
.kicker{font-size:13px;color:var(--gold)}
.sec-head h2{font-family:'MaruBuri',serif;font-weight:700;font-size:clamp(28px,3.6vw,44px);line-height:1.3;margin:8px 0 12px;color:var(--ink)}
.sec-head p{margin:0;color:var(--ink2);font-size:16px;line-height:1.7;max-width:640px}
/* 왜 배워야 할까 */
.whys{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.whyc{border:1px solid var(--line);border-radius:12px;padding:28px 24px;background:var(--card)}
.whyc .num{font-family:'MaruBuri',serif;font-size:28px;color:var(--jok)}
.whyc h3{font-family:'GmarketSans',sans-serif;font-weight:500;font-size:19px;color:var(--ink);margin:8px 0;line-height:1.45}
.whyc p{margin:0;color:var(--ink2);line-height:1.75;font-size:15px}
.chem{margin:24px 0 0;padding:20px 24px;border-left:3px solid var(--jok);background:var(--card);border-radius:0 12px 12px 0;color:var(--ink2);line-height:1.8;font-size:15px}
.chem b{color:var(--jok)}
/* 일곱 개의 장터 */
.aud-filter{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 24px}
.aud-filter button{font:inherit;font-size:16px;min-height:48px;padding:0 20px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink2);cursor:pointer;transition:background-color .2s var(--ease),color .2s var(--ease),border-color .2s var(--ease)}
.aud-filter button:hover{border-color:var(--jok);color:var(--jok)}
.aud-filter button[aria-pressed="true"]{background:var(--jok);border-color:var(--jok);color:#fff}
.aud-filter .cnt{font-variant-numeric:tabular-nums;opacity:.75;margin-left:2px}
.cast-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:24px}
.hero-card{display:flex;flex-direction:column;text-decoration:none;color:inherit;border-radius:12px;overflow:hidden;background:var(--card);border:1px solid var(--line);transition:border-color .2s var(--ease),box-shadow .2s var(--ease)}
.hero-card[hidden]{display:none}
.hero-card:hover{border-color:var(--jok);box-shadow:0 12px 28px -20px rgba(23,35,51,.45)}
.hero-card .ph{aspect-ratio:4/3;overflow:hidden;background:#ECE7DD}
.hero-card .ph img{width:100%;height:100%;object-fit:cover;object-position:50% 55%;display:block}
.hero-card .info{display:flex;flex-direction:column;flex:1;padding:20px 24px 24px}
.hero-card h3{margin:0 0 8px;font-family:'GmarketSans',sans-serif;font-weight:700;font-size:22px;color:var(--ink);line-height:1.35}
.hero-card .why{margin:0 0 12px;font-size:16px;line-height:1.7;color:var(--ink)}
.hero-card .aud{margin:0 0 20px;color:var(--ink2);font-size:15px;line-height:1.6}
.hero-card .go{margin-top:auto;font-family:'GmarketSans',sans-serif;font-size:16px;color:var(--jok)}
.hero-card:hover .go{text-decoration:underline;text-underline-offset:4px}
/* 배우는 방법 */
.how{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,1fr);gap:12px;counter-reset:h}
.how li{position:relative;counter-increment:h;border-radius:12px;padding:24px 20px 20px;background:var(--card);border:1px solid var(--line)}
.how li::before{content:counter(h);display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;border:1px solid var(--jok);color:var(--jok);font-size:14px;margin-bottom:12px;font-variant-numeric:tabular-nums}
.how b{display:block;font-family:'GmarketSans',sans-serif;font-weight:500;font-size:18px;color:var(--ink)}
.how span{display:block;color:var(--gold);font-size:13.5px;margin:4px 0 8px}
.how small{color:var(--ink2);font-size:13.5px;line-height:1.6}
.ftc3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.ftc3 a{display:block;text-decoration:none;color:inherit;border-radius:12px;padding:24px;background:var(--card);border:1px solid var(--line);transition:border-color .2s var(--ease)}
.ftc3 a:hover{border-color:rgba(31,66,119,.4)}
.ftc3 .no{font-size:13px;color:var(--gold)}
.ftc3 h3{font-family:'GmarketSans',sans-serif;font-weight:500;font-size:20px;color:var(--ink);margin:8px 0}
.ftc3 p{margin:0 0 12px;color:var(--ink2);font-size:15px;line-height:1.7}
.ftc3 ul{margin:0 0 12px;padding-left:18px;color:var(--ink2);font-size:14px;line-height:1.8}
.ftc3 em{font-style:normal;color:var(--jok);font-size:14px}
/* 안내자(그림 카드는 그림 위에 글을 얹으므로 아래쪽만 어둡게) */
.leads{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.lead-card{position:relative;border-radius:16px;overflow:hidden;min-height:520px;background:#2a2520;isolation:isolate}
.lead-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 18%;z-index:-2}
.lead-card::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,rgba(24,20,16,.88) 10%,rgba(24,20,16,.2) 50%,rgba(24,20,16,0) 70%)}
.lead-card .in{position:absolute;left:0;right:0;bottom:0;padding:24px}
.lead-card .tag{font-size:13px;color:#e8d3a6}
.lead-card h3{font-family:'Yangjin',sans-serif;font-weight:400;font-size:36px;margin:4px 0;color:#fff}
.lead-card p{margin:4px 0 0;font-size:15px;line-height:1.7;color:#ece6dc}
.lead-card q{display:block;margin-top:12px;font-family:'MaruBuri',serif;color:#fff;font-size:17px}
/* 쇼츠 */
.srow{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 2px 16px;scrollbar-width:thin;scrollbar-color:#cfc6b6 transparent}
.sc{position:relative;flex:0 0 auto;width:188px;aspect-ratio:9/16;border:0;padding:0;border-radius:16px;overflow:hidden;cursor:pointer;scroll-snap-align:start;background:#2a2520;font-family:inherit;text-align:left;box-shadow:0 16px 32px -24px rgba(43,36,26,.6);transition:box-shadow .2s var(--ease)}
.sc:hover{box-shadow:0 20px 36px -20px rgba(43,36,26,.7)}
.sc img{width:100%;height:100%;object-fit:cover;display:block}
.sc::after{content:"";position:absolute;inset:50% 0 0;background:linear-gradient(transparent,rgba(24,20,16,.8))}
.sc .pl{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);width:48px;height:48px;border-radius:50%;background:rgba(255,253,248,.92);color:var(--jok);display:grid;place-items:center;font-size:18px;z-index:2}
.sc .sn{position:absolute;left:10px;top:10px;background:rgba(255,253,248,.94);color:var(--ink);font-size:11px;border-radius:6px;padding:3px 8px;z-index:2}
.sc b{position:absolute;left:12px;right:12px;bottom:12px;color:#fff;font-size:14px;line-height:1.4;z-index:2;font-weight:400}
/* 신문고: 쪽빛 띠 하나 */
.sinmungo{margin:0 auto;max-width:calc(1440px - 2*clamp(18px,5vw,72px));border-radius:20px;padding:clamp(28px,4vw,48px);display:grid;grid-template-columns:1fr auto;gap:24px;align-items:center;background:var(--jok);color:#fff}
.sinmungo .kicker{color:#e8d3a6}
.sinmungo h2{font-family:'MaruBuri',serif;color:#fff;font-size:clamp(24px,3vw,34px);margin:8px 0}
.sinmungo p{margin:0;color:#dfe6f2;line-height:1.7}
.sinmungo .acts{display:flex;flex-wrap:wrap;gap:12px}
.sinmungo .btn.gold{background:#fff;color:var(--jok)}
.sinmungo .btn.gold:hover{background:#eef2f8}
.sinmungo .btn.ghost{background:transparent;color:#fff;border-color:rgba(255,255,255,.4)}
.sinmungo .btn.ghost:hover{border-color:#fff}
.foot{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px 16px;padding:48px 16px 40px;color:var(--ink3);text-align:left}
.foot img{height:44px;width:auto;background:#fff;border-radius:8px;padding:6px 10px;border:1px solid var(--line)}
.foot b{display:block;color:var(--ink);font-size:16px}
.foot span{font-size:13px}
.visits{flex-basis:100%;display:flex;justify-content:center;gap:8px 20px;margin:4px 0 0;font-size:13px;color:var(--ink3)}.visits[hidden]{display:none}
.visits span+span{position:relative}.visits span+span::before{content:"";position:absolute;left:-10px;top:.45em;width:1px;height:.8em;background:var(--line)}
.visits b{display:inline;margin-left:2px;font-size:13px;color:var(--ink2);font-variant-numeric:tabular-nums}
/* 나타나기: 짧게 한 번 */
.rv{opacity:1}
\@media (prefers-reduced-motion:reduce){.rv{opacity:1;transform:none;transition:none}}
\@media(max-width:1279px){.cast-grid{grid-template-columns:repeat(3,1fr)}}
\@media(max-width:1023px){.cast-grid{grid-template-columns:1fr 1fr}}
\@media(max-width:1100px){.how{grid-template-columns:repeat(3,1fr)}.leads{grid-template-columns:1fr 1fr}}
\@media(max-width:900px){.ftc3{grid-template-columns:1fr}}
\@media(max-width:760px){
  .nav .links{display:none}.nav .call{margin-left:auto}
  .hero{display:block;min-height:0;padding:0 0 40px}
  .hero picture{position:relative;height:min(118vw,620px)}.hero picture::after{content:"";position:absolute;inset:auto 0 0;height:40%;background:linear-gradient(0deg,#f6f2ea,rgba(246,242,234,0))}.hero::before{display:none}.hero .kv{object-position:50% 20%}.hero .copy{margin:-48px 20px 0}
  .title{font-size:clamp(46px,13.5vw,60px);display:flex}
  .logline br{display:none}
  .hero .say{right:16px;left:16px;width:auto;bottom:auto;top:calc(min(118vw,620px) - 215px);font-size:18px}.hero .vbtn{right:12px;bottom:auto;top:calc(min(118vw,620px) - 136px)}.hero .vbtn button{min-height:40px;padding:0 12px}
  .scroll{display:none}
  .whys{grid-template-columns:1fr}
  .how{grid-template-columns:1fr 1fr}
  .leads{grid-template-columns:1fr}.lead-card{min-height:440px}
  .sinmungo{grid-template-columns:1fr;margin:0 20px}
  .sc{width:148px}
}
\@media(max-width:639px){.cast-grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<a class="skip" href="#main">본문 바로가기</a>
<nav class="nav" id="nav">
  <div class="links"><a href="#cast">만물장터(교육과정)</a><a href="#how">교육 흐름</a><a href="#why">왜 배워야 할까</a><a href="characters/">등장인물</a><a href="search.html">비춤경 찾기(통합검색)</a>@{[ $a{nshort} ? '<a href="#shorts">쇼츠</a>' : '' ]}</div>
  <a class="call" href="tel:1372">일삼칠이 신문고 · 1372 상담</a>
</nav>

<header class="hero" id="top">
  <picture>
    <source media="(max-width:700px)" srcset="world/art/hero_still_m.jpg?v=1">
    <img class="kv" src="world/art/hero_still.jpg?v=1" alt="저울의 품격 — 공듀와 윤결, 일곱 개의 장터 주인공들">
    <video class="kv kvv" muted loop playsinline preload="none" data-w="world/art/hero.mp4?v=1" data-m="world/art/hero_m.mp4?v=1" aria-label="공듀와 윤결이 인사를 나누는 짧은 영상"></video>
  </picture>
  <div class="copy">
    <span class="badge">공정거래위원회 교육 오리지널 시리즈</span>
    <h1 class="title"><small>꼭 알아야 할 공정거래</small><span class="word"><img class="scale" src="world/art/scale.png?v=3" alt="" width="480" height="269">저울의 품격</span><span class="sub">시즌 1 · 기울어진 장터</span></h1>
    <p class="purpose">공정거래위원회가 만든 무료 온라인 교육 플랫폼입니다. 일상 속 소비자부터 창업을 준비하는 예비 사업자, 공정한 거래를 만들어가는 사업자까지, 누구나 생활과 경제활동에 꼭 필요한 공정거래 지식을 다양한 콘텐츠로 쉽고 재미있게 배워보세요.</p>
    <p class="logline">기울어진 장터에 저울을 바로 세우는 사람들. <br>공주 공듀와 호위조사관 윤결이 일곱 장터를 돌며 <br>사고팔고 계약하는 모두가 알아야 할 공정의 규칙을 하나씩 밝혀 갑니다.</p>
    <div class="meta"><span class="age">전체</span><span>7개의 장터</span><span>웹툰 · 쇼츠 · 카드뉴스 · 게임</span><span>무료</span></div>
    <div class="btns"><a class="btn gold" href="#cast">나에게 맞는 장터 찾기</a>$trailer<a class="btn ghost" href="characters/">등장인물 소개</a></div>
  </div>
  <p class="say" aria-hidden="true"></p>
  <div class="vbtn" hidden><button type="button">소리 켜기</button><button type="button">영상 멈춤</button></div>
  <span class="scroll">아래로 내려 보기</span>
</header>
$trSec
<main id="main">
  <div class="resume" id="resumeSlot" data-root="" hidden style="max-width:1224px;margin:80px auto 0"></div>
  <section class="band-sec" id="cast" style="padding-top:clamp(32px,5vw,88px)">
    <div class="sec-head rv"><span class="kicker">일곱 과정</span><h2>일곱 개의 교육과정</h2><p>나와 가장 가까운 분야부터 골라 보세요. 과정마다 1분 개요와 함께 개론부터 신고 실습까지 이어지는 교육과정이 준비되어 있어요.</p></div>
    <div class="aud-filter" role="group" aria-label="대상별 과정 보기">@{[ join q{}, map { my ($k,$l)=@$_; my $c = $k eq q{all} ? scalar(@EP) : scalar(grep { (q{ }.$AUD{$_}.q{ }) =~ / $k / } @EP); qq{<button type="button" data-f="$k" aria-pressed="} . ($k eq q{all} ? q{true} : q{false}) . qq{">$l <span class="cnt">$c</span></button>} } ([q{all},q{전체}],[q{consumer},q{소비자}],[q{starter},q{창업 준비자}],[q{business},q{사업자}]) ]}</div>
    <div class="cast-grid" id="castGrid">
$cast    </div>
  </section>

  <section class="band-sec" id="how" style="padding-top:0">
    <div class="sec-head rv"><span class="kicker">배우는 순서</span><h2>모든 과정은<br>이 순서로 배워요</h2><p>공정위 교육과정의 흐름 그대로. 과목마다 그 내용을 가장 잘 전하는 콘텐츠가 붙어 있어요.</p></div>
    <ol class="how rv">
      <li><b>개론</b><span>1분 개요 · 쇼츠 · 카드뉴스</span><small>법이 지켜 주는 권리와 기본 규칙을 한눈에</small></li>
      <li><b>분쟁 사례</b><span>웹툰 · 뉴스</span><small>주인공과 함께 실제 사례를 따라가며 쟁점 짚기</small></li>
      <li><b>법위반 유형</b><span>게임</span><small>실제 같은 상황에서 위반인지 직접 판단하기</small></li>
      <li><b>대응 프로토콜</b><span>체크리스트 · FAQ</span><small>서면 이의제기와 증거 수집·보존 방법</small></li>
      <li><b>신고·조정 실습</b><span>작성 실습</span><small>내용증명·신고서·분쟁조정 신청서 직접 써 보기</small></li>
    </ol>
  </section>

  <section class="band-sec" id="why" style="padding-top:0">
    <div class="sec-head rv"><span class="kicker">왜 배울까</span><h2>왜 공정거래를<br>배워야 할까요?</h2><p>우리는 매일 사고, 팔고, 계약하고, 광고합니다. 소비자든 창업을 준비하는 사람이든 사업자든, 거래하는 모두에게 공정거래의 규칙이 필요해요.</p></div>
    <div class="whys">
      <div class="whyc rv"><span class="num">01</span><h3>소비자에게는 지킬 권리가 있습니다</h3><p>청약철회, 계약서를 받을 권리, 정확한 광고 정보처럼 법이 보장한 권리를 알면 더 현명하게 거래할 수 있어요.</p></div>
      <div class="whyc rv"><span class="num">02</span><h3>창업 전에 확인할 것이 있습니다</h3><p>가맹 정보공개서, 다단계 수당 구조, 할부·상조 계약 조건처럼 계약 전에 볼 것을 알면 준비가 달라져요.</p></div>
      <div class="whyc rv"><span class="num">03</span><h3>사업자에게는 지킬 규칙이 있습니다</h3><p>서면 계약, 제때 주는 대금, 바른 표시·광고. 규칙을 알면 공정하게 거래하고 분쟁도 미리 막을 수 있어요.</p></div>
    </div>
    <p class="chem rv"><b>공정거래란?</b> 파는 사람과 사는 사람, 큰 기업과 작은 기업이 같은 규칙 아래에서 정직하게 거래하는 것. 「저울의 품격」은 그 규칙을 이야기로 쉽게 풀어 드립니다.</p>
  </section>

  <section class="band-sec" id="leads" style="padding-top:0">
    <div class="sec-head rv"><span class="kicker">안내자</span><h2>장터의 안내자</h2><p>사람을 보는 공주와 규칙을 보는 조사관. 둘이 모든 이야기에서 여러분 곁을 지켜요.</p></div>
    <div class="leads">
      <article class="lead-card rv"><img src="world/art/poster_gongdu.jpg?v=p2" alt="공듀" loading="lazy"><div class="in"><span class="tag">공주 · 호기심 많은 소비자</span><h3>공듀</h3><p>궁 밖의 삶이 궁금해 신분을 숨기고 장터에 나왔어요. 잘 믿고 잘 속지만, 배운 건 끝까지 기억하고 남을 도와요.</p><q>잠깐! 이거… 진짜일까?</q></div></article>
      <article class="lead-card rv"><img src="world/art/poster_yungyeol.jpg?v=p2" alt="호위조사관 윤결" loading="lazy"><div class="in"><span class="tag">호위조사관 · 규칙의 수호자</span><h3>윤결</h3><p>공듀를 몰래 지키는 공정청 조사관. 말수는 적지만 법 조항과 숫자를 정확히 짚어 줘요.</p><q>증거부터 남기십시오.</q></div></article>
      <article class="lead-card villain rv"><img src="world/art/poster_villain.jpg?v=p2" alt="흰 탈을 쓴 상단주 백면" loading="lazy"><div class="in"><span class="tag">저울을 기울이는 자</span><h3>백면</h3><p>장터마다 얼굴을 바꿔 새 속임수를 파는 가면상단의 주인. 그 수법이 곧 여러분이 조심해야 할 수법이에요.</p><q>싸고 좋은 게 있는데… 오늘만이야.</q></div></article>
      <article class="lead-card villain rv"><img src="world/art/poster_kkori.jpg?v=2" alt="보랏빛 두건을 쓴 검은 고양이 도깨비 꼬리" loading="lazy"><div class="in"><span class="tag">백면의 심부름꾼</span><h3>꼬리</h3><p>보랏빛 두건을 쓴 검은 고양이 도깨비. 재빠르지만 늘 한 끗씩 허술해서 꼭 증거를 흘려요.</p><q>시키신 대로 했는데… 또 들켰습니까?</q></div></article>
    </div>
  </section>
$shorts
  <section class="sinmungo rv">
    <div><span class="kicker">일삼칠이 신문고</span><h2>장터에서 억울한 일을 당했다면</h2><p>혼자 고민하지 말고 바로 상담하세요. 증거(화면 캡처, 계약서, 대화)는 꼭 남겨 두세요.</p></div>
    <div class="acts"><a class="btn gold" href="tel:1372">1372 소비자상담센터</a><a class="btn ghost" href="https://www.ftc.go.kr" target="_blank" rel="noopener">공정위 누리집 ↗</a></div>
  </section>
</main>
@{[ $a{foot} =~ s{(\s*</footer>)}{\n    <p class="visits" id="visits" hidden></p>$1}r ]}
$a{feedHtml}<script>
(function(){
  var nav=document.getElementById('nav');function sc(){nav.classList.toggle('solid',scrollY>40)}addEventListener('scroll',sc,{passive:true});sc();
  // 첫 화면: 사진 위에 같은 구도의 대화 영상을 겹쳐 계속 반복. 처음엔 소리 없이 자막과 함께, 소리는 단추로
  (function(){
    var h=document.getElementById('top'),v=h.querySelector('.kvv'),say=h.querySelector('.say'),box=h.querySelector('.vbtn'),sb=box.children[0],pb=box.children[1];
    var L=[[1,3.2,'공듀','어서 오세요! 만물장터예요.'],[3.9,6.5,'윤결','거래 전엔, 규칙부터 살피십시오.'],[7.95,10.4,'공듀','걱정 마세요. 우리가 알려 드릴게요!'],[11.25,13.8,'윤결','자, 공정한 거래를 시작하시죠.']];
    var calm=matchMedia('(prefers-reduced-motion:reduce)').matches||(navigator.connection&&navigator.connection.saveData),hold=calm,cur=-1;
    function lab(){box.hidden=false;sb.textContent=v.muted?'소리 켜기':'소리 끄기';pb.textContent=hold?'영상 재생':'영상 멈춤'}
    function go(){if(!v.src)v.src=matchMedia('(max-width:700px)').matches?v.dataset.m:v.dataset.w;var p=v.play();if(p)p.catch(function(e){if(e.name==='NotAllowedError'){hold=true;lab()}})}
    function cap(){var t=v.currentTime,n=-1;for(var i=0;i<L.length;i++)if(t>=L[i][0]&&t<L[i][1])n=i;if(n===cur)return;cur=n;say.classList.toggle('on',n>=0);if(n>=0){say.textContent='';var b=document.createElement('b');b.textContent=L[n][2];say.appendChild(b);say.appendChild(document.createTextNode(L[n][3]))}}
    // 자막을 두 사람 한가운데(영상 너비의 70.3%)에 맞춤
    function mid(){var s=say.style;if(innerWidth<=760){s.left=s.right=s.transform='';return}var W=v.clientWidth,w=Math.max(W,v.clientHeight*16/9),p=parseFloat(getComputedStyle(v).objectPosition)/100;s.left=(W-w)*p+w*.703+'px';s.right='auto';s.transform='translateX(-50%)'}
    mid();addEventListener('resize',mid);
    v.muted=true;
    v.addEventListener('playing',function(){v.classList.add('on');lab()});v.addEventListener('timeupdate',cap);
    sb.addEventListener('click',function(){if(v.muted){v.muted=false;v.volume=1;if(v.src)v.currentTime=0;hold=false;go()}else v.muted=true;lab()});
    pb.addEventListener('click',function(){hold=!hold;if(hold)v.pause();else go();lab()});
    if(calm)lab();
    new IntersectionObserver(function(e){if(e[e.length-1].isIntersecting){if(!hold)go()}else v.pause()},{threshold:.15}).observe(h);
  })();
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}})},{threshold:.12});
  [].forEach.call(document.querySelectorAll('.rv,.ep-card'),function(el){if(el.classList.contains('ep-card'))el.classList.add('rv');io.observe(el)});
  [].forEach.call(document.querySelectorAll('.aud-filter button'),function(b){b.addEventListener('click',function(){var f=b.dataset.f;[].forEach.call(document.querySelectorAll('.aud-filter button'),function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});[].forEach.call(document.querySelectorAll('#castGrid .hero-card'),function(c){c.hidden=!(f==='all'||(' '+c.dataset.aud+' ').indexOf(' '+f+' ')>=0)})})});
  var t=document.getElementById('playTrailer'),f=document.querySelector('.sc');if(t&&f)t.addEventListener('click',function(){f.click()});
})();
</script>
<script src="common/resume.js?v=1" defer></script>
<script src="common/visits.js?v=2" defer></script>
</body>
</html>
H
}
1;
