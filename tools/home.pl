# 루트 메인 — 드라마 홍보 누리집 「저울의 품격 시즌 1 · 기울어진 장터」
# gen-site.pl 이 require 해서 home_html(...) 을 부름. 세계관·인물 설정은 world/세계관.md 기준
use strict; use warnings;

our @EP = qw(ecommerce multilevel franchise advertising subcontract darkpattern installment);
# 섹션별 서브 주인공: 이름, 나이, 설정, 교육 대상, 대사, 에피소드 제목, 줄거리
our %HERO = (
  ecommerce   => ['단비', 17, '장터 소녀 탐정 · 부엉이 ‘부엉’과 함께', '10~20대 온라인·중고거래 이용자', '싸다고 바로 사면 안 돼요. 먼저 확인!',
                  '30만 원의 유혹', '시세 반값 태블릿, 메신저로 옮기자는 판매자. 단비와 공듀가 가짜 가게의 꼬리를 밟는다.'],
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

our %WHY = (
  ecommerce   => '반값 물건, 메신저 결제 유도… 온라인 쇼핑 사기는 누구에게나 일어나요.',
  multilevel  => '“부업으로 월 천만 원”이라는 말에 사회 초년생이 빚을 지기도 해요.',
  franchise   => '평생 모은 퇴직금이 부풀린 예상 매출 한마디에 사라질 수 있어요.',
  advertising => '광고인 줄 모르고 믿은 후기 하나가 내 선택을 바꿔요.',
  subcontract => '계약서 없이 시작한 일은 대금을 못 받아도 증명하기 어려워요.',
  darkpattern => '무료 체험이 끝나면 조용히 결제되는 구독, 해지 버튼은 숨어 있어요.',
  installment => '“한 달에 커피 몇 잔 값” 할부와 상조 계약이 노후 자금을 묶어요.',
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
      <a class="hero-card" href="$id/" style="--c1:$s->{c1};--c2:$s->{c2}">
        <div class="ph"><img src="world/art/poster_$id.jpg" alt="$h->[0]" loading="lazy"><span class="pill">$s->{ic} $s->{nm}</span></div>
        <div class="info">
          <p class="why">$WHY{$id}</p>
          <p class="aud">🎯 꼭 필요한 분 · $h->[3]</p>
          <p class="role">주인공 <b>$h->[0]</b> · $h->[2]</p>
          <span class="go">$s->{nm} 배우러 가기 →</span>
        </div>
      </a>
C
    $eps .= <<"E";
      <a class="ep-card" href="$id/" style="--c1:$s->{c1};--c2:$s->{c2}">
        <img src="world/art/poster_$id.jpg" alt="" loading="lazy">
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
    <div class="sec-head"><span class="kicker">SHORTS</span><h2>30초 예고편</h2><p>옆으로 넘겨 보고, 누르면 전체 화면으로 위아래로 넘겨 봐요.</p></div>
    <div class="srow">
$a{sitems}    </div>
  </section>
SH
  my $trailer = $a{nshort} ? '<button class="btn ghost" id="playTrailer">▶ 30초 쇼츠 보기</button>' : '';
  my $FONTS = $a{fonts};
  return <<"H";
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#08060f">
<title>저울의 품격 — 알면 지키고, 모르면 당한다 | 공정거래 교육 오리지널</title>
<meta name="description" content="온라인 쇼핑부터 다단계, 가맹 창업, 광고, 하도급, 다크패턴, 할부까지. 웹툰·쇼츠·카드뉴스·게임으로 공정한 거래를 배우는 공정거래위원회 교육 오리지널.">
<meta property="og:title" content="저울의 품격 — 알면 지키고, 모르면 당한다">
<meta property="og:image" content="world/art/keyvisual_m.jpg">
<link rel="preload" as="image" href="world/art/keyvisual.jpg" media="(min-width:701px)">
<link rel="preload" as="image" href="world/art/keyvisual_m.jpg" media="(max-width:700px)">
<style>
${FONTS}\@font-face{font-family:'MaruBuri';src:url('real-or-fake/fonts/MaruBuri-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
*{box-sizing:border-box}
html{scroll-behavior:smooth;background:#08060f}
body{margin:0;color:#efeaf8;font-family:"Malgun Gothic",sans-serif;word-break:keep-all;overflow-x:hidden;background:#08060f}
a{color:inherit}
:root{--gold:#e9c47c;--gold2:#b8893a;--lav:#b9a2ff;--ink:#08060f}
$a{shortsCss}
/* 상단 바 */
.nav{position:fixed;inset:0 0 auto;z-index:50;display:flex;align-items:center;gap:22px;padding:14px clamp(16px,4vw,48px);transition:background .3s,backdrop-filter .3s}
.nav.solid{background:rgba(8,6,15,.82);backdrop-filter:blur(10px);box-shadow:0 1px 0 rgba(255,255,255,.06)}
.nav .brand{font-family:'Yangjin',sans-serif;font-size:20px;text-decoration:none;color:#fff;letter-spacing:.02em;white-space:nowrap}
.nav .brand em{font-style:normal;color:var(--gold)}
.nav .links{display:flex;gap:20px;margin-left:auto}
.nav .links a{text-decoration:none;font-size:14px;color:#d8d0ea;letter-spacing:.08em}
.nav .links a:hover{color:#fff}
.nav .call{text-decoration:none;font-size:13px;border:1px solid rgba(233,196,124,.6);color:var(--gold);border-radius:99px;padding:7px 14px;white-space:nowrap}
/* 히어로 */
.hero{position:relative;height:100vh;min-height:620px;max-height:1100px;overflow:hidden;display:flex;align-items:flex-end}
.hero picture,.hero .kv{position:absolute;inset:0;width:100%;height:100%}
.hero .kv{object-fit:cover;object-position:50% 30%;animation:kb 26s ease-in-out infinite alternate;transform-origin:60% 40%}
\@keyframes kb{from{transform:scale(1.04)}to{transform:scale(1.16) translate(-1.5%,1%)}}
.hero::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,rgba(8,6,15,.92) 0%,rgba(8,6,15,.55) 34%,rgba(8,6,15,0) 62%),linear-gradient(0deg,#08060f 2%,rgba(8,6,15,0) 40%),linear-gradient(180deg,rgba(8,6,15,.6),rgba(8,6,15,0) 18%)}
.hero .copy{position:relative;z-index:2;padding:0 clamp(18px,5vw,72px) clamp(54px,9vh,110px);max-width:760px}
.badge{display:inline-flex;align-items:center;gap:8px;font-size:13px;letter-spacing:.18em;color:var(--gold);text-transform:uppercase}
.badge::before{content:"";width:34px;height:1px;background:var(--gold)}
.title{font-family:'Yangjin',sans-serif;font-weight:400;margin:14px 0 6px;line-height:1.02;font-size:clamp(54px,8.4vw,118px);
  background:linear-gradient(180deg,#fff 30%,#e7dcff 62%,#c7a6ff);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 6px 24px rgba(120,80,220,.45))}
.title small{display:block;font-size:.42em;letter-spacing:.06em;margin-bottom:.12em;-webkit-text-fill-color:#e9c47c;color:var(--gold)}
.season{font-family:'MaruBuri',serif;font-size:clamp(20px,2.4vw,30px);color:#fff;margin:0 0 16px;letter-spacing:.04em}
.season b{color:var(--gold);font-weight:700;margin-right:10px}
.logline{font-size:clamp(15px,1.5vw,18px);line-height:1.8;color:#ddd5ee;margin:0 0 18px;max-width:560px}
.meta{display:flex;flex-wrap:wrap;gap:8px 14px;font-size:13px;color:#b9b0cc;margin-bottom:24px}
.meta span{display:inline-flex;align-items:center;gap:6px}
.meta .age{border:1px solid #b9b0cc;border-radius:4px;padding:1px 6px;color:#fff}
.btns{display:flex;flex-wrap:wrap;gap:12px}
.btn{font:inherit;font-family:'GmarketSans',sans-serif;font-size:16px;border:0;border-radius:8px;padding:14px 26px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:8px;transition:transform .15s,filter .15s}
.btn:hover{transform:translateY(-2px);filter:brightness(1.08)}
.btn.gold{background:linear-gradient(180deg,#f5d79b,var(--gold2));color:#1a1206}
.btn.ghost{background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.35);backdrop-filter:blur(6px)}
.scroll{position:absolute;left:50%;bottom:18px;z-index:2;transform:translateX(-50%);font-size:11px;letter-spacing:.3em;color:#a99fc0;animation:fl 2s ease-in-out infinite}
\@keyframes fl{50%{transform:translate(-50%,6px)}}
/* 공통 섹션 */
main{position:relative}
.band-sec{padding:clamp(70px,10vw,130px) clamp(18px,5vw,72px);max-width:1400px;margin:0 auto}
.sec-head{margin-bottom:38px}
.kicker{font-size:12px;letter-spacing:.35em;color:var(--gold)}
.sec-head h2{font-family:'MaruBuri',serif;font-size:clamp(30px,4vw,50px);margin:10px 0 10px;color:#fff;letter-spacing:.02em}
.sec-head p{margin:0;color:#b9b0cc;font-size:16px;line-height:1.7;max-width:640px}
/* 스토리 */
.story{display:grid;grid-template-columns:1.1fr 1fr;gap:clamp(30px,5vw,70px);align-items:center}
.story .lead{font-family:'MaruBuri',serif;font-size:clamp(20px,2.2vw,28px);line-height:1.75;color:#fff;margin:0 0 20px}
.story .lead em{font-style:normal;color:var(--gold)}
.story .body{color:#c9c0dc;line-height:1.9;font-size:16px;margin:0}
.lexicon{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.lex{border:1px solid rgba(233,196,124,.22);border-radius:14px;padding:18px 18px 16px;background:linear-gradient(160deg,rgba(185,162,255,.08),rgba(255,255,255,.02))}
.lex b{display:block;font-family:'MaruBuri',serif;font-size:21px;color:#fff;margin-bottom:2px}
.lex i{font-style:normal;font-size:12px;color:var(--gold);letter-spacing:.06em}
.lex p{margin:8px 0 0;font-size:14px;line-height:1.6;color:#b9b0cc}
/* 메인 인물 */
.leads{display:grid;grid-template-columns:1fr 1fr 0.9fr;gap:18px}
.lead-card{position:relative;border-radius:18px;overflow:hidden;min-height:520px;background:#14101f;isolation:isolate}
.lead-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 18%;z-index:-2;transition:transform .8s}
.lead-card:hover img{transform:scale(1.05)}
.lead-card::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,rgba(8,6,15,.96) 8%,rgba(8,6,15,.2) 55%,rgba(8,6,15,0))}
.lead-card .in{position:absolute;left:0;right:0;bottom:0;padding:26px}
.lead-card .tag{font-size:12px;letter-spacing:.2em;color:var(--gold)}
.lead-card h3{font-family:'Yangjin',sans-serif;font-weight:400;font-size:40px;margin:6px 0 4px;color:#fff}
.lead-card h3 small{font-family:"Malgun Gothic",sans-serif;font-size:15px;color:#cfc6e2;margin-left:8px}
.lead-card p{margin:6px 0 0;font-size:15px;line-height:1.7;color:#d2c9e4}
.lead-card q{display:block;margin-top:12px;font-family:'MaruBuri',serif;color:#fff;font-size:17px}
.lead-card.villain h3{color:#d9c6ff}
.chem{margin:22px 0 0;padding:18px 22px;border-left:3px solid var(--gold);background:rgba(233,196,124,.06);border-radius:0 12px 12px 0;color:#ddd5ee;line-height:1.8;font-size:15px}
.chem b{color:var(--gold)}
/* 일곱 사람 */
.cast-row{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(250px,1fr);gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:14px;scrollbar-width:thin;scrollbar-color:#3a2f55 transparent}
.hero-card{scroll-snap-align:start;text-decoration:none;border-radius:16px;overflow:hidden;background:#120e1c;border:1px solid rgba(255,255,255,.06);transition:transform .2s,border-color .2s}
.hero-card:hover{transform:translateY(-6px);border-color:rgba(233,196,124,.5)}
.hero-card .ph{aspect-ratio:3/3.4;overflow:hidden;position:relative}
.hero-card .ph img{width:100%;height:100%;object-fit:cover;object-position:50% 62%;transform:scale(1.25);transform-origin:50% 75%;transition:transform .6s}
.hero-card:hover .ph img{transform:scale(1.32)}
.hero-card .ph::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#120e1c,transparent 45%)}
.hero-card .info{padding:2px 18px 20px}
.hero-card .ep{font-size:12px;letter-spacing:.12em;color:var(--gold)}
.hero-card h3{font-family:'Yangjin',sans-serif;font-weight:400;font-size:28px;margin:6px 0 2px;color:#fff}
.hero-card h3 small{font-family:"Malgun Gothic",sans-serif;font-size:13px;color:#a99fc0;margin-left:4px}
.hero-card .role{margin:0;color:#c9c0dc;font-size:14px}
.hero-card .quote{margin:10px 0;font-family:'MaruBuri',serif;font-size:16px;color:#fff;line-height:1.5}
.hero-card .aud{margin:0;font-size:12.5px;color:#9f95b8;border-top:1px solid rgba(255,255,255,.08);padding-top:10px}
/* 에피소드 */
.ep-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.ep-card{position:relative;aspect-ratio:3/4;border-radius:16px;overflow:hidden;text-decoration:none;isolation:isolate;box-shadow:0 20px 40px rgba(0,0,0,.4)}
.ep-card:first-child{grid-column:span 2;grid-row:span 2;aspect-ratio:auto}
.ep-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2;transition:transform .8s}
.ep-card:hover img{transform:scale(1.06)}
.ep-card .shade{position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,rgba(8,6,15,.97) 12%,rgba(8,6,15,.35) 50%,rgba(8,6,15,0) 75%)}
.ep-card .txt{position:absolute;left:0;right:0;bottom:0;padding:20px}
.ep-card .no{font-family:'MaruBuri',serif;font-size:14px;color:var(--gold);letter-spacing:.12em}
.ep-card .law{display:inline-block;margin-left:8px;font-size:12px;color:#fff;background:linear-gradient(90deg,var(--c1),var(--c2));border-radius:99px;padding:3px 10px}
.ep-card h3{font-family:'Yangjin',sans-serif;font-weight:400;font-size:26px;margin:8px 0 6px;color:#fff;line-height:1.2}
.ep-card:first-child h3{font-size:clamp(30px,3.2vw,44px)}
.ep-card p{margin:0 0 10px;font-size:13.5px;line-height:1.6;color:#d2c9e4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.ep-card .chips{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:12px}
.ep-card .chips span{font-size:11.5px;color:#e8e1f6;background:rgba(255,255,255,.12);border-radius:5px;padding:3px 7px}
.ep-card .watch{font-family:'GmarketSans',sans-serif;font-size:14px;color:#1a1206;background:var(--gold);border-radius:6px;padding:8px 14px;display:inline-block;opacity:0;transform:translateY(8px);transition:.25s}
.ep-card:hover .watch,.ep-card:focus .watch{opacity:1;transform:none}
/* 쇼츠 */
.srow{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 2px 14px;scrollbar-width:thin;scrollbar-color:#3a2f55 transparent}
.sc{position:relative;flex:0 0 auto;width:190px;aspect-ratio:9/16;border:0;padding:0;border-radius:14px;overflow:hidden;cursor:pointer;scroll-snap-align:start;background:#000;font-family:inherit;text-align:left;transition:transform .2s;box-shadow:0 14px 30px rgba(0,0,0,.45)}
.sc:hover{transform:translateY(-6px)}
.sc img{width:100%;height:100%;object-fit:cover;display:block}
.sc::after{content:"";position:absolute;inset:45% 0 0;background:linear-gradient(transparent,rgba(0,0,0,.85))}
.sc .pl{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.6);backdrop-filter:blur(4px);color:#fff;display:grid;place-items:center;font-size:18px;z-index:2}
.sc .sn{position:absolute;left:10px;top:10px;background:var(--c1);color:#fff;font-size:11px;border-radius:99px;padding:4px 9px;z-index:2}
.sc b{position:absolute;left:12px;right:10px;bottom:12px;color:#fff;font-size:14px;line-height:1.4;z-index:2;font-weight:400}
/* 왜 배워야 할까 */
.whys{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.whyc{border:1px solid rgba(233,196,124,.22);border-radius:18px;padding:26px 24px;background:linear-gradient(160deg,rgba(185,162,255,.09),rgba(255,255,255,.02))}
.whyc .num{font-family:'MaruBuri',serif;font-size:34px;color:var(--gold)}
.whyc h3{font-family:'GmarketSans',sans-serif;font-size:20px;color:#fff;margin:8px 0 8px;line-height:1.4}
.whyc p{margin:0;color:#c9c0dc;line-height:1.75;font-size:15px}
/* 일곱 개의 장터 */
.cast-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.hero-card{display:flex;flex-direction:column}
.cast-grid .hero-card:first-child{grid-column:span 2}
.cast-grid .hero-card:first-child .ph{aspect-ratio:auto;height:min(46vw,380px)}
.cast-grid .hero-card:first-child .ph img{object-position:50% 28%;transform:none}
.hero-card .pill{position:absolute;left:12px;top:12px;z-index:2;font-size:13px;color:#fff;background:linear-gradient(90deg,var(--c1),var(--c2));border-radius:99px;padding:5px 12px;box-shadow:0 4px 12px rgba(0,0,0,.4)}
.hero-card .info{display:flex;flex-direction:column;flex:1}
.hero-card .why{margin:0 0 10px;font-family:'MaruBuri',serif;font-size:16.5px;line-height:1.6;color:#fff}
.hero-card .aud{border:0;padding:0;margin:0 0 6px;color:var(--gold);font-size:13px}
.hero-card .role{font-size:13px;color:#a99fc0;margin:0 0 14px}
.hero-card .role b{color:#fff}
.hero-card .go{margin-top:auto;text-align:center;font-family:'GmarketSans',sans-serif;font-size:14.5px;color:#1a1206;background:var(--gold);border-radius:8px;padding:10px}
/* 배우는 방법 */
.how{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(6,1fr);gap:12px;counter-reset:h}
.ftc3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.ftc3 a{display:block;text-decoration:none;color:inherit;border-radius:18px;padding:24px 22px;background:linear-gradient(160deg,rgba(79,123,217,.16),rgba(255,255,255,.02));border:1px solid rgba(120,160,255,.28);transition:transform .2s,border-color .2s}
.ftc3 a:hover{transform:translateY(-4px);border-color:var(--gold)}
.ftc3 .no{font-size:12px;letter-spacing:.15em;color:var(--gold)}
.ftc3 h3{font-family:'GmarketSans',sans-serif;font-size:21px;color:#fff;margin:6px 0 8px}
.ftc3 p{margin:0 0 10px;color:#c9c0dc;font-size:15px;line-height:1.7}
.ftc3 ul{margin:0 0 12px;padding-left:18px;color:#e4def0;font-size:14px;line-height:1.8}
.ftc3 em{font-style:normal;color:var(--gold);font-size:14px}
.how li{position:relative;counter-increment:h;border-radius:16px;padding:22px 18px 18px;background:#14101f;border:1px solid rgba(255,255,255,.07)}
.how li::before{content:counter(h);display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--gold);color:#1a1206;font-weight:700;margin-bottom:10px}
.how b{display:block;font-family:'GmarketSans',sans-serif;font-size:19px;color:#fff}
.how span{display:block;color:var(--gold);font-size:14px;margin:2px 0 6px}
.how small{color:#b9b0cc;font-size:13.5px;line-height:1.6}
\@media(max-width:1100px){.cast-grid{grid-template-columns:1fr 1fr}.how{grid-template-columns:repeat(3,1fr)}}
\@media(max-width:900px){.ftc3{grid-template-columns:1fr}}
\@media(max-width:760px){.whys{grid-template-columns:1fr}.cast-grid{grid-template-columns:1fr 1fr;gap:10px}.how{grid-template-columns:1fr 1fr}.hero-card .why{font-size:14.5px}.hero-card .role{display:none}}
\@media(max-width:420px){.cast-grid{grid-template-columns:1fr}.cast-grid .hero-card:first-child{grid-column:auto}}
/* 신문고 */
.sinmungo{margin:0 clamp(18px,5vw,72px) 0;border-radius:22px;padding:clamp(28px,4vw,48px);display:grid;grid-template-columns:1fr auto;gap:24px;align-items:center;
  background:linear-gradient(110deg,rgba(8,6,15,.92),rgba(8,6,15,.55)),url(world/art/poster_villain.jpg) center 30%/cover;border:1px solid rgba(233,196,124,.25)}
.sinmungo h2{font-family:'MaruBuri',serif;color:#fff;font-size:clamp(24px,3vw,36px);margin:8px 0 8px}
.sinmungo p{margin:0;color:#c9c0dc;line-height:1.7}
.sinmungo .acts{display:flex;flex-wrap:wrap;gap:10px}
.foot{display:flex;align-items:center;justify-content:center;gap:16px;padding:46px 16px 40px;color:#9f95b8;text-align:left}
.foot img{height:46px;width:auto;background:#fff;border-radius:8px;padding:6px 10px}
.foot b{display:block;color:#efeaf8;font-size:16px}
.foot span{font-size:13px}
/* 나타나기 */
.rv{opacity:0;transform:translateY(30px);transition:opacity .9s,transform .9s}
.rv.on{opacity:1;transform:none}
\@media (prefers-reduced-motion:reduce){.hero .kv{animation:none}.rv{opacity:1;transform:none;transition:none}}
\@media(max-width:1100px){.ep-grid{grid-template-columns:repeat(3,1fr)}.ep-card:first-child{grid-column:span 3;aspect-ratio:16/10}.leads{grid-template-columns:1fr 1fr}.lead-card.villain{grid-column:span 2;min-height:380px}}
\@media(max-width:760px){
  .nav .links{display:none}.nav .call{margin-left:auto}
  .hero{display:block;height:auto;min-height:0;max-height:none}
  .hero picture{position:relative;display:block;height:min(68vh,560px);overflow:hidden}
  .hero .kv{position:absolute;object-position:44% 30%}
  .hero::before{bottom:auto;height:min(68vh,560px);background:linear-gradient(0deg,#08060f 2%,rgba(8,6,15,0) 34%),linear-gradient(180deg,rgba(8,6,15,.6),rgba(8,6,15,0) 18%)}
  .hero .copy{margin-top:-70px;padding:0 20px 44px}
  .title{font-size:clamp(46px,14vw,64px)}
  .logline br{display:none}
  .scroll{display:none}
  .story{grid-template-columns:1fr}.lexicon{grid-template-columns:1fr 1fr}
  .leads{grid-template-columns:1fr}.lead-card{min-height:440px}.lead-card.villain{grid-column:auto}
  .ep-grid{grid-template-columns:1fr 1fr;gap:12px}.ep-card:first-child{grid-column:span 2}
  .ep-card .law{display:table;margin:6px 0 0;font-size:11px}
  .ep-card h3{font-size:20px}.ep-card p{display:none}.ep-card .watch{opacity:1;transform:none;padding:6px 10px;font-size:12px}.ep-card .txt{padding:14px}
  .sinmungo{grid-template-columns:1fr}
  .sc{width:150px}
}
\@media(max-width:420px){.lexicon{grid-template-columns:1fr}.ep-card .chips{display:none}}
</style>
</head>
<body>
<nav class="nav" id="nav">
  <a class="brand" href="#top">저울<em>의</em> 품격</a>
  <div class="links"><a href="#why">왜 배워야 할까</a><a href="#ftc">공정위 기본 과정</a><a href="#cast">일곱 개의 과정</a><a href="#how">교육 흐름</a>@{[ $a{nshort} ? '<a href="#shorts">쇼츠</a>' : '' ]}</div>
  <a class="call" href="tel:1372">📞 1372 신문고</a>
</nav>

<header class="hero" id="top">
  <picture>
    <source media="(max-width:700px)" srcset="world/art/keyvisual_m.jpg">
    <img class="kv" src="world/art/keyvisual.jpg" alt="저울의 품격 — 공듀와 윤결, 일곱 개의 장터 주인공들">
  </picture>
  <div class="copy">
    <span class="badge">공정거래 교육 오리지널</span>
    <h1 class="title"><small>알면 지키고, 모르면 당한다</small>저울의<br>품격</h1>
    <p class="season"><b>시즌 1</b>기울어진 장터</p>
    <p class="logline">공정이 무너진 장터, 저울을 바로 세우는 사람들. <br>공주 공듀와 호위조사관 윤결이 속임수에 걸려든 일곱 사람과 함께 <br>우리 모두의 거래를 지키는 법을 찾아 나섭니다.</p>
    <div class="meta"><span class="age">전체</span><span>7개의 장터</span><span>웹툰 · 쇼츠 · 카드뉴스 · 게임</span><span>무료</span></div>
    <div class="btns"><a class="btn gold" href="#cast">▶ 나에게 맞는 장터 찾기</a>$trailer</div>
  </div>
  <span class="scroll">SCROLL</span>
</header>

<main>
  <section class="band-sec" id="why">
    <div class="sec-head rv"><span class="kicker">WHY</span><h2>왜 공정거래를<br>배워야 할까요?</h2><p>우리는 매일 사고, 팔고, 계약하고, 광고를 봅니다. 저울이 기울어지는 순간은 생각보다 가까이에 있어요.</p></div>
    <div class="whys">
      <div class="whyc rv"><span class="num">01</span><h3>거래는 매일, 속임수도 매일 바뀝니다</h3><p>온라인 쇼핑, 구독, 할부, 창업 계약까지 거래의 모양이 빠르게 바뀌고, 속이는 수법도 함께 새로워져요.</p></div>
      <div class="whyc rv"><span class="num">02</span><h3>피해는 대부분 ‘몰라서’ 생깁니다</h3><p>청약철회 기간, 계약서 받을 권리, 광고 표시 의무처럼 법이 보장한 권리도 모르면 쓸 수 없어요.</p></div>
      <div class="whyc rv"><span class="num">03</span><h3>미리 알면 막을 수 있습니다</h3><p>피해를 되돌리는 것보다 처음부터 속지 않는 것이 훨씬 쉬워요. 핵심 몇 가지만 알아도 충분합니다.</p></div>
    </div>
    <p class="chem rv"><b>공정거래란?</b> 파는 사람과 사는 사람, 큰 기업과 작은 기업이 같은 규칙 아래에서 정직하게 거래하는 것. 「저울의 품격」은 그 규칙을 이야기로 쉽게 풀어 드립니다.</p>
  </section>

  <section class="band-sec" id="ftc" style="padding-top:0">
    <div class="sec-head rv"><span class="kicker">BASIC COURSE</span><h2>먼저, 공정위는<br>어떻게 일할까요?</h2><p>모든 교육과정의 공통 기본 과목이에요. 누가 조사하고 누가 판단하는지, 신고한 사건이 어떤 길을 거치는지 알면 분야별 내용이 쉽게 들어와요.</p></div>
    <div class="ftc3 rv">
      <a href="ftc/#org"><span class="no">과목 1</span><h3>공정위 조직의 이해</h3><p>위원 9명이 함께 판단하는 합의제 준사법기관. 조사는 사무처의 심사관이, 판단은 전원회의·소회의가 해요.</p><ul><li>위원회 9명 · 전원회의 / 소회의</li><li>사무처 · 지방사무소 5곳</li><li>조정원 · 소비자원 · 지자체와 협업</li></ul><em>자세히 →</em></a>
      <a href="ftc/#proc"><span class="no">과목 2</span><h3>사건처리 절차 이해</h3><p>신고·직권인지 → 사전 검토 → 조사 → 심사보고서 → 심의 → 의결 → 이의신청·행정소송.</p><ul><li>결과: 시정조치·과징금·고발 / 경고 / 무혐의</li><li>불복: 30일 안에 이의신청 또는 서울고법 소송</li><li>피해 회복은 분쟁조정·손해배상으로 따로</li></ul><em>자세히 →</em></a>
      <a href="ftc/#inv"><span class="no">과목 3</span><h3>조사방법의 이해</h3><p>사업장을 찾아가는 현장조사, 자료를 받는 서면조사, 이야기를 듣는 진술조사.</p><ul><li>현장조사: 조사공문 제시 · 변호인 참여</li><li>서면조사: 자료제출요구 · 거짓 제출 제재</li><li>진술조사: 진술조서 확인 후 서명</li></ul><em>자세히 →</em></a>
    </div>
  </section>

  <section class="band-sec" id="cast" style="padding-top:0">
    <div class="sec-head rv"><span class="kicker">7 COURSES</span><h2>일곱 개의 교육과정</h2><p>나와 가장 가까운 분야부터 골라 보세요. 과정마다 1분 개요와 함께 개론부터 신고 실습까지 이어지는 교육과정이 준비되어 있어요.</p></div>
    <div class="cast-grid rv">
$cast    </div>
  </section>

  <section class="band-sec" id="how" style="padding-top:0">
    <div class="sec-head rv"><span class="kicker">CURRICULUM</span><h2>모든 과정은<br>이 순서로 배워요</h2><p>공정위 교육과정의 흐름 그대로. 과목마다 그 내용을 가장 잘 전하는 콘텐츠가 붙어 있어요.</p></div>
    <ol class="how rv">
      <li><b>개론</b><span>1분 개요 · 쇼츠 · 카드뉴스</span><small>법이 지켜 주는 권리와 기본 규칙을 한눈에</small></li>
      <li><b>분쟁 사례</b><span>웹툰 · 뉴스</span><small>주인공과 함께 속을 뻔하며 실제 사례 따라가기</small></li>
      <li><b>법위반 유형</b><span>게임</span><small>실제 같은 상황에서 위반인지 직접 판단하기</small></li>
      <li><b>대응 프로토콜</b><span>체크리스트 · FAQ</span><small>서면 이의제기와 증거 수집·보존 방법</small></li>
      <li><b>신고·조정 실습</b><span>작성 실습</span><small>내용증명·신고서·분쟁조정 신청서 직접 써 보기</small></li>
      <li><b>법적 대응</b><span>용어사전</span><small>손해배상·가처분·소액심판 등 마지막 수단</small></li>
    </ol>
  </section>

  <section class="band-sec" id="leads" style="padding-top:0">
    <div class="sec-head rv"><span class="kicker">GUIDES</span><h2>장터의 안내자</h2><p>사람을 보는 공주와 규칙을 보는 조사관. 둘이 모든 이야기에서 여러분 곁을 지켜요.</p></div>
    <div class="leads">
      <article class="lead-card rv"><img src="world/art/poster_gongdu.jpg" alt="공듀" loading="lazy"><div class="in"><span class="tag">공주 · 호기심 많은 소비자</span><h3>공듀</h3><p>궁 밖의 삶이 궁금해 신분을 숨기고 장터에 나왔어요. 잘 믿고 잘 속지만, 배운 건 끝까지 기억하고 남을 도와요.</p><q>잠깐! 이거… 진짜일까?</q></div></article>
      <article class="lead-card rv"><img src="world/art/poster_yungyeol.jpg" alt="호위조사관 윤결" loading="lazy"><div class="in"><span class="tag">호위조사관 · 규칙의 수호자</span><h3>윤결</h3><p>공듀를 몰래 지키는 공정청 조사관. 말수는 적지만 법 조항과 숫자를 정확히 짚어 줘요.</p><q>증거부터 남기십시오.</q></div></article>
      <article class="lead-card villain rv"><img src="world/art/poster_villain.jpg" alt="백면과 꼬리" loading="lazy"><div class="in"><span class="tag">저울을 기울이는 자</span><h3>백면 &amp; 꼬리</h3><p>장터마다 얼굴을 바꿔 새 속임수를 파는 가면상단. 이들의 수법이 곧 여러분이 조심해야 할 수법이에요.</p><q>싸고 좋은 게 있는데… 오늘만이야.</q></div></article>
    </div>
  </section>
$shorts
  <section class="sinmungo rv">
    <div><span class="kicker">일삼칠이 신문고</span><h2>장터에서 억울한 일을 당했다면</h2><p>혼자 고민하지 말고 바로 상담하세요. 증거(화면 캡처, 계약서, 대화)는 꼭 남겨 두세요.</p></div>
    <div class="acts"><a class="btn gold" href="tel:1372">📞 1372 소비자상담센터</a><a class="btn ghost" href="https://www.ftc.go.kr" target="_blank" rel="noopener">⚖️ 공정위 누리집 ↗</a></div>
  </section>
</main>
$a{foot}
$a{feedHtml}<script>
(function(){
  var nav=document.getElementById('nav');function sc(){nav.classList.toggle('solid',scrollY>40)}addEventListener('scroll',sc,{passive:true});sc();
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}})},{threshold:.12});
  [].forEach.call(document.querySelectorAll('.rv,.ep-card'),function(el){if(el.classList.contains('ep-card'))el.classList.add('rv');io.observe(el)});
  var t=document.getElementById('playTrailer'),f=document.querySelector('.sc');if(t&&f)t.addEventListener('click',function(){f.click()});
})();
</script>
</body>
</html>
H
}
1;
