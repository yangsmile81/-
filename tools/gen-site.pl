#!/usr/bin/perl
# 공듀 사이트 생성기
#   루트 index.html, 6개 분야 폴더(index + games/webtoons/cardnews/videos/news), 분야별 카드뉴스(cardnews/<분야>/)
#   실행: github 폴더에서  perl tools/gen-site.pl
#   전자상거래(ecommerce/)와 다크패턴 카드뉴스(cardnews/dark-pattern/)는 손으로 관리하므로 만들지 않음.
use strict; use warnings;

sub slurp { my $f = shift; open my $h, '<:raw', $f or die "$f: $!"; local $/; my $s = <$h>; close $h; $s }
sub spit  { my ($f, $s) = @_; open my $h, '>:raw', $f or die "$f: $!"; print $h $s; close $h; print "wrote $f\n" }
sub mkdirp { my $d = ''; for (split m{/}, shift) { $d .= "$_/"; mkdir $d unless -d $d } }

my $GI = 'common/gongdu/';   # 공듀 이미지 폴더: r_*.jpg(실사), c_*.png(만화)

my @CAT = (
 { k=>'game',  f=>'games',    ic=>'🎮', n=>'게임',    col=>'#ED7D31', g=>'#fdba74,#c2410c', b=>'linear-gradient(120deg,#9a3412,#ea580c 60%,#fdba74)', bic=>'★',
   tag=>'🎮 체험 교실',  sl=>'직접 해 보면 <em>쏙쏙</em> 기억나요!', ds=>'%N% 상황을 게임과 체험 도구로 직접 겪어 보며 배워요.', go=>'게임 하러 가기 →', big=>1 },
 { k=>'toon',  f=>'webtoons', ic=>'📖', n=>'웹툰',    col=>'#7B3FC4', g=>'#c4b5fd,#5b21b6', b=>'linear-gradient(120deg,#4c1d95,#7c3aed 60%,#c4b5fd)', bic=>'❝',
   tag=>'📖 공듀 만화방', sl=>'이야기로 보는 <em>%N%</em>', ds=>'실제 사례를 바탕으로 한 세로 스크롤 웹툰으로 공듀와 함께 따라가 봐요.', go=>'웹툰 보러 가기 →', big=>1 },
 { k=>'card',  f=>'cardnews', ic=>'🗂️', n=>'카드뉴스', col=>'#1d9a8a', g=>'#5eead4,#0f766e', b=>'linear-gradient(120deg,#0f766e,#14b8a6 60%,#5eead4)', bic=>'❏',
   tag=>'🗂️ 공듀 노트',  sl=>'핵심만 <em>한 장</em>에 정리!', ds=>'꼭 알아야 할 내용만 뽑아 한 장씩 넘겨 보는 카드로 정리했어요.', go=>'카드뉴스 보기 →' },
 { k=>'video', f=>'videos',   ic=>'🎬', n=>'동영상',  col=>'#d43b5c', g=>'#fb7185,#9f1239', b=>'linear-gradient(120deg,#9f1239,#e11d48 60%,#fb7185)', bic=>'▶',
   tag=>'🎬 공듀 상영관', sl=>'<em>짧은 영상</em>으로 핵심 파악!', ds=>'공정거래위원회 공식 유튜브 「공정거래위원회 TV」의 교육·홍보 영상을 모았어요.', go=>'동영상 보기 →' },
 { k=>'news',  f=>'news',     ic=>'📰', n=>'뉴스',    col=>'#1F3864', g=>'#60a5fa,#1e3a8a', b=>'linear-gradient(120deg,#1e3a8a,#2563eb 60%,#60a5fa)', bic=>'!',
   tag=>'🚨 공정거래 소식', sl=>'꼭 알아야 할 <em>%N%</em> 소식', ds=>'방송 뉴스로 보도된 제재 사례와 피해 주의보, 제도 변화 소식을 모았어요.', go=>'뉴스 보기 →' },
 { k=>'dict',  f=>'terms',    ic=>'📚', n=>'용어사전', sn=>'용어', col=>'#0e7490', g=>'#67e8f9,#155e75', b=>'linear-gradient(120deg,#155e75,#0891b2 60%,#67e8f9)', bic=>'가',
   tag=>'📚 공듀 사전', sl=>'어려운 말, <em>쉽게</em> 풀었어요', ds=>'%N%에서 자주 나오는 어려운 용어를 쉬운 말로 풀고, 공듀 한마디로 정리했어요.', go=>'용어사전 보기 →', own=>1 },
 { k=>'faq',   f=>'faq',      ic=>'❓', n=>'자주 묻는 질문', sn=>'FAQ', col=>'#be185d', g=>'#f9a8d4,#9d174d', b=>'linear-gradient(120deg,#9d174d,#db2777 60%,#f9a8d4)', bic=>'Q',
   tag=>'❓ 공듀 상담실', sl=>'궁금한 것, <em>공식 자료</em>로 답해요', ds=>'사람들이 실제로 많이 묻는 %N% 질문에 공정위·정부 누리집 자료로만 답했어요.', go=>'질문 보러 가기 →', own=>1 },
);
my %TERMS = %{ do './tools/terms.pl' or die "terms.pl: $@ $!" };
my %FAQ   = -e 'tools/faq.pl' ? %{ do './tools/faq.pl' or die "faq.pl: $@ $!" } : ();
sub owncnt { my ($id, $k) = @_; scalar @{ ($k eq 'dict' ? $TERMS{$id} : $FAQ{$id}) // [] } }

# ---------- 카드 만들기 ----------
my %CH = ('YTN'=>'#e60012', '연합뉴스TV'=>'#0a5bd3', 'KBS'=>'#0b3d91', 'SBS'=>'#00a0e9', 'MBC'=>'#1a1a1a');
sub vid { my ($id, $date, $len, $tag, $tc, $title, $desc) = @_; <<"V" }
    <a class="game vid" href="https://www.youtube.com/watch?v=$id" target="_blank" rel="noopener">
      <div class="thumb" style="background-image:url(https://i.ytimg.com/vi/$id/hqdefault.jpg)"><span class="play">▶</span><span class="tagb" style="background:$tc">$tag</span><span class="len">$len</span></div>
      <div class="body">
        <time>공정거래위원회 TV · $date</time>
        <h2>$title</h2>
        <p>$desc</p>
        <span class="yt">유튜브에서 보기 ↗</span>
      </div>
    </a>
V
sub news { my ($id, $ch, $date, $title, $desc) = @_; my ($k) = $ch =~ /^(\S+?)(?:\s|$)/; my $c = $CH{$k} // $CH{substr($ch,0,3)} // '#1F3864'; <<"N" }
    <a class="game news" href="https://www.youtube.com/watch?v=$id" target="_blank" rel="noopener">
      <div class="thumb" style="background-image:url(https://i.ytimg.com/vi/$id/hqdefault.jpg)"><span class="play">▶</span><span class="chn" style="background:$c">$ch</span></div>
      <div class="body">
        <time>$date</time>
        <h2>$title</h2>
        <p>$desc</p>
        <span class="yt">유튜브에서 보기 ↗</span>
      </div>
    </a>
N
sub game { my ($emo, $g, $img, $title, $desc, @links) = @_;
  my $l = ''; while (my ($t, $h, $mo) = splice @links, 0, 3) { $l .= qq{<a@{[ $mo ? ' class="mo"' : '' ]} href="$h">$t</a>} }
  <<"G" }
    <div class="game">
      <div class="thumb" style="position:relative;background:linear-gradient(135deg,$g);overflow:hidden"><span style="position:absolute;left:18px;bottom:8px;font-size:86px;line-height:1;filter:drop-shadow(0 4px 8px rgba(0,0,0,.3))">$emo</span><img src="../${GI}$img" alt="" style="position:absolute;right:6px;bottom:-4px;height:100%;filter:drop-shadow(0 6px 10px rgba(0,0,0,.3))"></div>
      <div class="body">
        <h2>$title</h2>
        <p>$desc</p>
        <div class="links">$l</div>
      </div>
    </div>
G
sub cnitem { my ($s, $title, $sub, $desc, $href) = @_; <<"C" }
    <div class="game">
      <div class="thumb" style="position:relative;background:radial-gradient(circle at 75% 80%,$s->{c2},$s->{c1} 60%,#141a3d);overflow:hidden"><span style="position:absolute;left:16px;top:16px;right:44%;font-family:Yangjin,sans-serif;color:#fff;font-size:24px;line-height:1.2;text-shadow:0 3px 0 rgba(0,0,0,.3)">$sub</span><img src="../${GI}$s->{cimg}" alt="공듀" style="position:absolute;right:4px;bottom:-4px;height:96%;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))"></div>
      <div class="body">
        <h2>$title</h2>
        <p>$desc</p>
        <div class="links"><a href="$href">🗂️ 카드뉴스 보기</a></div>
      </div>
    </div>
C

# ---------- 기존 전자상거래 페이지에서 다크패턴 자료 ----------
my $vidT  = slurp('ecommerce/videos.html');
my $newsT = slurp('ecommerce/news.html');
my $cardT = slurp('ecommerce/cardnews.html');
my @vids  = $vidT  =~ m{(    <a class="game vid".*?\n    </a>\n)}sg;
my @newsE = $newsT =~ m{(    <a class="game news".*?\n    </a>\n)}sg;
my ($dpCard) = $cardT =~ m{(    <div class="game">.*?\n    </div>\n)}s;
die "extract failed" unless @vids == 9 && @newsE == 6 && $dpCard;
my @dpVids = grep { />다크패턴</ } @vids;
my ($mlVid) = grep { />불법 다단계</ } @vids;

# ---------- 공듀 30초 쇼츠 (shorts/<id>.mp4 가 있으면 동영상 목록 맨 앞에) ----------
my %SHORT = (
 multilevel  => ['가입하려면 물건부터 사라고?', '다단계 판매원 가입비 한도와 등록 업체 확인 방법을 25초로 알려 줘요.'],
 franchise   => ['계약 전에 이 서류 받았나요?', '정보공개서를 받고 14일 숙려기간이 지나야 계약할 수 있어요.'],
 ecommerce   => ['단순 변심도 환불될까?', '온라인 쇼핑 청약철회 7일, 포장을 뜯어도 반품할 수 있는지 25초로 알려 줘요.'],
 advertising => ['그 후기, 광고였다고?', '대가를 받은 후기라면 첫 줄이나 제목에 광고임을 밝혀야 해요.'],
 subcontract => ['계약서 없이 일부터?', '하도급은 일을 시작하기 전에 서면 계약서, 대금은 받은 날부터 60일 안에!'],
 darkpattern => ['무료 체험, 언제 유료가 됐지?', '무료→유료 전환 동의와 해지 방해 금지, 다크패턴 규제를 25초로 알려 줘요.'],
 installment => ['할부로 산 물건, 취소될까?', '할부계약서를 받은 날부터 7일 안에 서면으로 청약철회할 수 있어요.'],
);
sub shortblk { my $id = shift; my $t = $SHORT{$id}; return '' unless $t && -e "shorts/$id.mp4";
  qq{    <div class="game short">\n      <video src="../shorts/$id.mp4" poster="../shorts/$id.jpg" controls playsinline preload="none"></video>\n      <div class="body"><span class="sb">🆕 공듀 30초 쇼츠</span><h2>$t->[0]</h2><p>$t->[1]</p><a class="dl" href="../shorts/$id.mp4" download>⬇ 영상 내려받기 (mp4)</a></div>\n    </div>\n} }

my $T1 = '#7B3FC4'; my $T2 = '#1d9a8a'; my $T3 = '#ED7D31';
my @S = (
 { id=>'multilevel',  nm=>'다단계 판매', ic=>'🔺', law=>'방문판매법',  c1=>'#4c1d95', c2=>'#8b5cf6', rimg=>'r_03.jpg', cimg=>'c_03.png', rcap=>'체크공듀',
   sl=>'고수익 보장? <em>그 말</em>부터 의심!', ds=>'불법 다단계·후원방문판매의 수법을 알고 피해를 막는 방법을 배워요.',
   sh=>'불법 다단계, 후원방문판매, 청약철회', chips=>['#불법다단계','#후원수당','#청약철회','#소비자피해보상보험'],
   bub=>'친구가 권한 부업, 혹시 다단계?',
   c=>{
     game=>[ game('🎲', '#c4b5fd,#4c1d95', 'c_03.png', '드림라인 다이어리 — 다단계 영업 체험 RPG',
                  '다단계 판매원이 되어 1년을 살아 보는 육성 시뮬레이션. 물건 구매, 후원수당, 재고, 사람 관계가 어떻게 바뀌는지 직접 겪어 봐요.',
                  '🎮 게임 시작 (PC·모바일)', 'rpg/', 0),
             game('🔎', '#a5b4fc,#3730a3', 'c_01.png', '다단계 바로알기',
                  '가입 권유를 받았다면? 회사 등록 확인, 후원수당 계산, 청약철회 기간 계산, 사례 퀴즈까지 한 번에 확인하는 교육 웹앱이에요.',
                  '🖥️ PC용', 'guide/pc.html', 0, '📱 모바일용', 'guide/mobile.html', 1) ],
     card=>[ cnitem({c1=>'#4c1d95',c2=>'#8b5cf6',cimg=>'c_03.png'}, '#1 불법 다단계 구별법', '부업이라더니<br>물건부터 사라고?!', '합법 다단계와 불법 피라미드를 가르는 기준, 가입 전 확인할 것과 청약철회 기간까지 (카드 7장)', '../cardnews/multilevel/') ],
     video=>[ vid('lZydkWhJ2yo','2022.11.13','10:10','다단계 기초',$T1,'방문판매법으로 알아보는 다단계의 모든 것! [공정다반사 6화]','다단계 영업의 자격, 합법 업체 확인 방법, 불법 다단계 신고와 신고 포상금 제도까지 알려 줘요.'),
              $mlVid,
              vid('VswcNSu28hQ','2022.07.08','2:15','불법 다단계',$T1,'공정위 5년차 조사관의 불법 다단계 근절 만화!','조사관이 직접 겪은 불법 다단계 사례를 만화로 보여 줘요.'),
              vid('3IpzFeNrYqc','2022.10.31','1:46','신고 방법',$T2,'불공정거래신고 어렵지 않아요! [신고 안내 영상]','공정위에 불공정거래를 신고하는 방법을 차근차근 안내해요.') ],
     news=>[ news('wpJWPXgtl-U','연합뉴스TV','2024.10.10','소프트웨어 개발한다더니…코인 판매 다단계 업체 적발','소프트웨어 개발 회사라며 투자자를 모아 코인을 판 불법 다단계 조직이 적발됐어요.'),
             news('nt3Iuv2RiLU','KBS','2022.05.10','서울시, 유망코인으로 현혹한 불법 다단계 업체 적발','유망 코인 배당을 미끼로 151억 원대 투자금을 모은 불법 다단계 업체가 검찰에 넘겨졌어요.'),
             news('WMld_phqxDU','연합뉴스TV','2021.11.29','고수익 미끼 \'가상화폐 다단계\' 판매조직 적발','고수익을 약속하며 가상화폐를 판 다단계 조직이 적발됐어요.'),
             news('PV8JNEKtySQ','연합뉴스TV','2020.05.19','"강의 듣고 나니 물품 강매"…다단계업체들 적발','무료 강의로 사람을 모은 뒤 물건을 사게 한 불법 다단계 업체들이 적발됐어요.'),
             news('wN-Hek5eHA8','YTN','2020.05.19','[경기] 불법영업 다단계판매업체·상조회사 5곳 적발','방문판매업으로 등록하고 실제로는 다단계 조직을 운영한 업체 등이 적발됐어요.') ] } },
 { id=>'franchise',   nm=>'가맹사업',   ic=>'🏪', law=>'가맹사업법',  c1=>'#9a3412', c2=>'#f97316', rimg=>'r_05.jpg', cimg=>'c_05.png', rcap=>'창업공듀',
   sl=>'계약 전, <em>정보공개서</em>부터!', ds=>'가맹점 창업 전 꼭 알아야 할 가맹본부와의 공정한 거래 규칙을 배워요.',
   sh=>'정보공개서, 가맹금 예치, 필수품목', chips=>['#정보공개서','#가맹금예치','#필수품목','#예상매출액'],
   bub=>'창업 전에 꼭 확인할 게 있어요!',
   c=>{
     game=>[ game('🍗', '#fdba74,#9a3412', 'c_05.png', '가맹점 순이익 타이쿤',
                  '업종을 골라 가게를 직접 운영해 봐요. 매출에서 로열티·재료비·임대료·배달수수료가 빠지고 남는 진짜 순이익을 체험하는 게임이에요.',
                  '🎮 게임 시작 (PC·모바일)', 'tycoon/', 0),
             game('✅', '#fde68a,#b45309', 'c_04.png', '가맹창업 체크',
                  '창업 준비 단계별 체크리스트와 계산기로 가맹 계약 전 꼭 확인할 것을 하나씩 점검해요.',
                  '🖥️ PC용', 'check/pc.html', 0, '📱 모바일용', 'check/mobile.html', 1),
             game('🧮', '#fed7aa,#c2410c', 'c_01.png', '가맹점 손익계산기 (시제품)',
                  '정보공개서 수치를 넣어 예상 매출, 비용, 손익분기점을 계산해 보는 체험 도구예요.',
                  '🧮 계산해 보기', 'calculator/', 0) ],
     card=>[ cnitem({c1=>'#9a3412',c2=>'#f97316',cimg=>'c_05.png'}, '#1 가맹 계약 전 체크 5', '도장 찍기 전<br>잠깐!', '정보공개서 14일 숙려, 가맹금 예치, 예상매출액 서면, 필수품목까지 계약 전 확인할 것 (카드 7장)', '../cardnews/franchise/') ],
     video=>[ vid('hmP358QT-Yc','2024.11.17','6:26','정보공개서',$T3,'가맹사업(프랜차이즈)의 시작! 정보공개서 필수품목 확인부터!','창업 아이템을 찾는다면 정보공개서에서 필수품목을 어떻게 확인하는지 알려 줘요.'),
              vid('Fj8xmHjxwXU','2021.11.21','1:21','제도 변화',$T2,'앞으로 직영점 운영 경험이 있는 가맹본부만 가맹사업을 할 수 있습니다 [속보입니다]','직영점을 운영해 본 가맹본부만 가맹점을 모집할 수 있도록 바뀐 제도를 소개해요.') ],
     news=>[ news('rJFl25-0_SU','연합뉴스TV','2025.11.02','예상 수익 부풀리고 물품 강매…프랭크버거 본부 과징금','가맹희망자에게 부풀린 예상 수익을 알리고 물품 구입을 강제한 가맹본부가 제재를 받았어요.'),
             news('zR9CQb-D8G8','YTN','2025.08.16','필수품목 거부했다고 고깃집에 고기 공급 중단…하남에프앤비 제재','계약서에 없던 필수품목을 강요하고, 거부한 점주에게 고기 공급을 끊은 본부가 제재를 받았어요.'),
             news('b991HzPJ498','SBS','2025.03.13','필요한 것도 아닌데 \'필수품목\'…던킨 21억 과징금','꼭 필요하지 않은 물품까지 필수품목으로 묶어 구매를 강요한 가맹본부에 과징금이 부과됐어요.'),
             news('FmK3LvU50w4','YTN','2024.09.18','비닐백·젓가락까지 본사 구입 강제…공정위, 60계치킨 제재착수','나무젓가락·비닐봉지까지 본사에서 사도록 강요한 혐의로 공정위가 제재 절차를 시작했어요.'),
             news('YpeUrzSsGFg','YTN','2023.12.01','사모펀드 프랜차이즈 갑질 논란에 공정위 "직권조사"','가맹점에 부담을 떠넘긴다는 논란에 공정위가 직권조사에 나섰어요.'),
             news('CIoMMhe2pH4','YTN','2023.05.09','이것도 필수 저것도 필수…공정위, 필수품목에 선전포고','가맹점이 본부에서 꼭 사야 하는 필수품목 제도를 공정위가 손보기로 했어요.') ] } },
 { id=>'ecommerce',   nm=>'전자상거래', ic=>'🛒', law=>'전자상거래법', c1=>'#1e3a8a', c2=>'#3b82f6', cimg=>'c_02.png',
   sh=>'온라인 쇼핑 사기, 중고거래, 청약철회', series=>'안심쇼핑 탐정단', chips=>['#청약철회','#안전결제','#중고거래','#사업자정보'],
   cnt=>{ game=>3, toon=>1, card=>1, video=>9, news=>6 } },
 { id=>'advertising', nm=>'표시광고',   ic=>'📢', law=>'표시광고법',  c1=>'#9f1239', c2=>'#f43f5e', rimg=>'r_01.jpg', cimg=>'c_01.png', rcap=>'공듀',
   sl=>'광고 속 <em>과장·거짓</em>을 가려내요', ds=>'거짓·과장·기만 광고와 뒷광고를 구별하는 똑똑한 소비자가 되어 봐요.',
   sh=>'거짓·과장 광고, 뒷광고 구별하기', chips=>['#거짓과장광고','#기만광고','#뒷광고','#부당비교'],
   bub=>'"최저가 보장" 진짜일까요?',
   c=>{
     card=>[ cnitem({c1=>'#9f1239',c2=>'#f43f5e',cimg=>'c_01.png'}, '#1 광고 똑똑하게 읽는 법', '광고는 광고라고<br>말해야죠!', '거짓·과장, 기만, 부당 비교 광고와 뒷광고 구별법, 소비자 체크리스트 (카드 7장)', '../cardnews/advertising/') ],
     video=>[ vid('v2L_WiN2QEw','2025.12.02','0:31','뒷광고',$T1,'이것도 뒷광고라고? 경제적 이해관계 표시 안내서 개정본 배포','어떤 경우에 \'광고\'·\'협찬\' 표시를 해야 하는지 바뀐 안내서를 짧게 알려 줘요.'),
              vid('c8FCMCM2-Vs','2020.08.30','0:42','뒷광고',$T1,'[속보 11화] SNS 온라인 플랫폼 유료광고 표시 심사지침 가이드라인 배포','유튜브·인스타그램 등 SNS에서 유료광고를 어떻게 표시해야 하는지 안내해요.') ],
     news=>[ news('AOn8xNj726E','KBS','2026.10.26','\'최고 성능\' 광고했지만 게임 켜면 제한…공정위, 삼성전자에 과징금 200억','게임을 켜면 성능이 제한된다는 사실을 알리지 않은 광고를 기만 광고로 판단했어요.'),
             news('AtfrVQUgBrg','SBS','2025.12.02','#내돈내산 후기도 뒷광고 된다고?…딱 한 단어만 알면 쉽다','바뀐 경제적 이해관계 표시 안내서를 쉽게 풀어 설명해요.'),
             news('u_0FQpD81Ug','YTN','2025.09.19','공정위, 인플루언서 모아 \'뒷광고\' 대행 네오프 제재','인플루언서를 동원해 광고임을 숨긴 게시물을 올린 광고대행사가 제재를 받았어요.'),
             news('Xw8VX3fFI9E','연합뉴스TV','2025.08.31','\'허위 할인율\'로 소비자 유혹…알리익스프레스 과징금 21억','실제보다 부풀린 할인율을 표시한 해외 쇼핑몰에 과징금이 부과됐어요.'),
             news('eBJSZU_xIIk','KBS','2025.06.11','테무, 소비자 기만 광고로 과징금 3억 5천만 원','당첨 가능성을 부풀린 문구로 앱 가입을 유도한 광고가 제재를 받았어요.'),
             news('GzDEE1RR8kU','SBS','2024.02.13','숨기거나 흐릿하게…SNS 뒷광고 2만 6천 건 적발','광고 표시를 숨기거나 흐리게 한 SNS 뒷광고가 대거 적발됐어요.'),
             news('0szn5SLNN_k','연합뉴스TV','2023.06.26','공정위, \'기만 광고\' 해커스에 과징금 2억8천만원','근거 없는 1위 표시 등 소비자를 속인 광고에 과징금이 부과됐어요.'),
             news('bAzg-v25l0o','연합뉴스TV','2023.05.24','공정위, 5G 속도 부풀린 이통3사에 336억 부과','5G 속도를 실제보다 부풀려 광고한 통신 3사가 제재를 받았어요.') ] } },
 { id=>'subcontract', nm=>'하도급',     ic=>'🏗️', law=>'하도급법',    c1=>'#115e59', c2=>'#14b8a6', rimg=>'r_06.jpg', cimg=>'c_06.png', rcap=>'상생공듀',
   sl=>'대금은 <em>제때</em>, 기술은 <em>안전</em>하게', ds=>'원사업자와 수급사업자가 함께 지키는 공정한 하도급 거래를 배워요.',
   sh=>'서면 발급, 대금 지급, 기술 유용 예방', chips=>['#서면발급','#하도급대금','#부당감액','#기술유용'],
   bub=>'약속한 대금, 꼭 받아야죠!',
   c=>{
     card=>[ cnitem({c1=>'#115e59',c2=>'#14b8a6',cimg=>'c_06.png'}, '#1 수급사업자 권리 지키기', '약속한 대금,<br>제때 받고 있나요?', '계약 서면, 60일 내 대금 지급, 부당 감액 금지, 기술자료 보호까지 (카드 7장)', '../cardnews/subcontract/') ],
     video=>[ vid('mQGUA1wC83k','2022.10.14','9:43','하도급 기초',$T2,'공정거래위원회가 알려주는 하도급 거래 필수 상식! [공정다반사 4화]','하도급 거래에서 꼭 알아야 할 제도와 납품단가 조정 협의를 설명해요.'),
              vid('sbSFGaDV7ag','2020.08.21','2:00','부당 특약',$T1,'만화로 배우는 공정경쟁 24화 | 불공정 하도급 부당 특약, 이런 사례가 있습니다','수급사업자에게 불리한 부당 특약 사례를 만화로 보여 줘요.'),
              vid('MwAxx8MDsjg','2020.08.20','1:34','하도급 대금',$T1,'만화로 배우는 공정경쟁 23화 | 하도급 대금, 어음으로 지급할 때…','하도급 대금을 어음으로 받을 때 알아야 할 점을 만화로 알려 줘요.'),
              vid('2RNjdUp8ejA','2023.07.31','1:48','실태조사',$T3,'2023년 하도급거래 수급사업자 실태조사를 시작합니다!','공정위가 해마다 하는 하도급거래 실태조사 참여 방법을 안내해요.'),
              vid('3o9wutYK7cU','2023.01.11','0:32','제도 변화',$T2,'2023년부터 이렇게 달라집니다 | 하도급대금 결제조건 공시제도 도입','대기업이 하도급대금 결제조건을 공시하도록 바뀐 제도를 소개해요.') ],
     news=>[ news('0W90Kid17G4','연합뉴스TV','2026.02.17','현대엔지니어링, 하도급대금 미루다 공정위 나서자 지급','공정위 조사 뒤 하도급업체에 대금과 지연이자 등 100억여 원이 지급됐어요.'),
             news('2UhnSTbS7nA','연합뉴스TV','2025.09.10','중소기업 기술탈취 때 개발비도 보상…\'한국형 증거개시\' 도입','중소기업 기술탈취를 막기 위한 새 대책이 발표됐어요.'),
             news('C3CU4LRJQDc','연합뉴스TV','2024.03.12','공정위, 하도급대금 지급보증 미비 38개 건설사 적발','하도급대금 지급보증을 하지 않은 건설사들이 적발됐어요.'),
             news('-XPY41qpgD4','KBS','2024.01.10','\'태영 발\' 유동성 위기에…공정위, 하도급 대금 지급보증 긴급 점검','건설사 위기로 하도급업체 피해가 우려되자 공정위가 긴급 점검에 나섰어요.'),
             news('DYH6R66LN50','연합뉴스TV','2024.01.02','공정위, \'하도급 대금 후려치기\' 한국엔지니어링웍스 제재','최저가 입찰액보다 대금을 일방적으로 깎은 행위가 제재를 받았어요.'),
             news('0mFBVLpEVkg','KBS','2022.04.20','"납품단가 올려달랬더니"…기술자료 빼돌린 쿠첸','단가 인상을 요구한 하도급업체의 기술자료를 경쟁업체에 넘긴 사건이에요.'),
             news('61KZSA5BWEA','SBS','2022.03.03','"하도급사 기술 훔쳐 특허" LS엠트론, 역대 최대 과징금','하도급업체 기술을 빼돌려 자기 특허로 낸 회사에 역대 최대 과징금이 부과됐어요.'),
             news('HU7z4M9tKcc','YTN','2020.11.28','\'하도급 갑질\' 대우조선해양에 과징금 153억 원 부과','하도급 대금을 부당하게 깎는 등 갑질을 한 대기업이 제재를 받았어요.') ] } },
 { id=>'darkpattern', nm=>'다크패턴',   ic=>'🕳️', law=>'전자상거래법', c1=>'#312e81', c2=>'#6366f1', rimg=>'r_02.jpg', cimg=>'c_02.png', rcap=>'소비공듀',
   sl=>'눈속임 설계, <em>클릭 전에</em> 멈춰!', ds=>'숨은 갱신, 순차공개 가격, 취소 방해처럼 소비자를 속이는 온라인 설계를 알아봐요.',
   sh=>'숨은 갱신, 순차공개 가격, 취소 방해', chips=>['#숨은갱신','#순차공개가격','#사전선택','#취소방해'],
   bub=>'그 버튼, 누르기 전에 잠깐!', c=>{ card=>[$dpCard], video=>[@dpVids], news=>[@newsE] } },
 { id=>'installment', nm=>'할부거래',   ic=>'💳', law=>'할부거래법',  c1=>'#854d0e', c2=>'#eab308', rimg=>'r_04.jpg', cimg=>'c_04.png', rcap=>'직거래공듀',
   sl=>'할부·상조, <em>내 권리</em>부터 알기', ds=>'할부 계약의 철회권·항변권과 상조(선불식 할부) 해약 환급금을 알아봐요.',
   sh=>'할부 철회·항변권, 상조 해약 환급', chips=>['#청약철회','#항변권','#상조','#해약환급금'],
   bub=>'상조 해약하면 돈 돌려받을 수 있어요?',
   c=>{
     card=>[ cnitem({c1=>'#854d0e',c2=>'#eab308',cimg=>'c_04.png'}, '#1 할부·상조 내 권리', '해지하면<br>돈 돌려받나요?', '할부 청약철회 7일, 상조 14일, 항변권, 해약환급금과 \'내 상조 찾아줘\' (카드 7장)', '../cardnews/installment/') ],
     video=>[ vid('dy00QqdEhYo','2023.06.18','0:47','제도 변화',$T2,'할부거래법 시행령·시행규칙 등 입법예고','상조업체의 선수금 통지 의무 등 할부거래법 하위 법령 개정 내용을 짧게 알려 줘요.') ],
     news=>[ news('AyhkVndq8wQ','연합뉴스TV','2025.08.10','"가전 무료혜택" 소비자 기만…공정위, 4개 상조 제재','가전제품을 공짜로 주는 것처럼 속여 상조 가입을 권한 업체들이 제재를 받았어요.'),
             news('paZvgMGi73E','MBC','2021.08.22','"복잡한 상조 해약 환급금, 쉽게 확인하세요"','공정위가 만든 상조 예상 해약환급금 계산기를 소개해요.'),
             news('v_Xx_awMqEw','YTN','2021.08.19','\'상조 해약 환급금\' 간편 계산…"곧바로 신고도 가능"','\'내 상조 찾아줘\'에서 환급금을 계산하고, 적게 받으면 바로 신고할 수 있어요.'),
             news('9CqXlniVYcM','KBS','2019.07.21','\'만기 10년 지나야 환급\' 상조상품 피해 주의보','납입이 끝나도 오래 기다려야 전액 환급되는 상조 상품에 주의하라는 보도예요.') ] } },
);
for my $s (@S) {
  $s->{cnt} //= { map { $_->{k} => scalar(@{ $s->{c}{$_->{k}} // [] }) } @CAT };
  $s->{cnt}{$_} = owncnt($s->{id}, $_) for qw(dict faq);
}

# ---------- 용어사전 · 자주 묻는 질문 페이지 본문 ----------
sub esc { my $t = shift; $t =~ s/&/&amp;/g; $t =~ s/</&lt;/g; $t =~ s/>/&gt;/g; $t =~ s/"/&quot;/g; $t }
my $OWNCSS = <<'X';
.tool{position:sticky;top:8px;z-index:5;display:flex;flex-wrap:wrap;align-items:center;gap:10px;background:rgba(14,20,52,.88);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.18);border-radius:20px;padding:12px 14px;margin:0 0 18px}
.tool input{flex:1 1 220px;min-width:0;font:inherit;font-size:16px;border:0;border-radius:12px;padding:11px 14px;background:#fff;color:#1d2433}
.tool .cnt{color:#dbe4f5;font-size:14px;white-space:nowrap}
.tool .all{font:inherit;font-size:14px;border:0;border-radius:12px;padding:10px 14px;background:#ffd34d;color:#3a2150;cursor:pointer}
.idx{display:flex;flex-wrap:wrap;gap:5px;width:100%}
.idx button{font:inherit;font-size:14px;min-width:38px;border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:6px 8px;background:rgba(255,255,255,.1);color:#fff;cursor:pointer}
.idx button.on{background:#ffd34d;color:#3a2150;border-color:#ffd34d}
.idx button:disabled{opacity:.3;cursor:default}
.terms{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}
.term{background:#fff;border-radius:20px;padding:18px 20px;box-shadow:0 8px 0 rgba(0,0,0,.22);display:flex;flex-direction:column;gap:10px}
.term h2{margin:0;font-size:21px;color:#0f2a5a;display:flex;align-items:center;gap:10px;line-height:1.3}
.term h2 .cho{flex:none;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;background:var(--cc,#0e7490);color:#fff;font-size:17px}
.term p{margin:0;font-family:"Malgun Gothic",sans-serif;font-size:16px;line-height:1.7;color:#2b3344}
.term .tip{background:#fff7d6;border-radius:12px;padding:10px 12px;font-size:15px;color:#5a4300}
.term .tip b{display:block;font-family:'GmarketSans',sans-serif;font-size:13px;color:#b45309;margin-bottom:2px}
.qas{display:flex;flex-direction:column;gap:12px;max-width:900px;margin:0 auto}
.qa{background:#fff;border-radius:18px;box-shadow:0 6px 0 rgba(0,0,0,.22);overflow:hidden}
.qa summary{list-style:none;cursor:pointer;display:flex;align-items:flex-start;gap:12px;padding:16px 18px;font-size:18px;line-height:1.45;color:#0f2a5a}
.qa summary::-webkit-details-marker{display:none}
.qa summary::after{content:"＋";margin-left:auto;flex:none;color:#be185d;font-size:20px}
.qa[open] summary::after{content:"－"}
.qa .q,.qa .a-mark{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:#be185d;color:#fff;font-size:16px}
.qa .ans{display:flex;gap:12px;padding:0 18px 16px;border-top:1px dashed #e5d3de;padding-top:14px}
.qa .a-mark{background:#0e7490}
.qa .ans div{flex:1;min-width:0}
.qa .ans p{margin:0 0 10px;font-family:"Malgun Gothic",sans-serif;font-size:16px;line-height:1.75;color:#2b3344}
.qa .src{font-size:13px!important;color:#5a6378!important;margin:6px 0 0!important}
.qa .src a{color:#0e5aa7;word-break:break-all}
.none{display:none;text-align:center;color:#dbe4f5;padding:40px 0;font-size:17px}
.note{color:#c9d3ea;font-size:13px;line-height:1.6;text-align:center;margin:22px auto 0;max-width:760px;font-family:"Malgun Gothic",sans-serif}
@media(max-width:620px){.tool{gap:8px;padding:10px}.idx{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.idx button{flex:none;min-width:34px}.term h2{font-size:19px}.qa summary{font-size:16px;padding:14px}.qa .ans{padding:12px 14px 14px}}
X
my $OWNJS = <<'X';
<script>
(function(){
  var CH='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', MAP={'ㄲ':'ㄱ','ㄸ':'ㄷ','ㅃ':'ㅂ','ㅆ':'ㅅ','ㅉ':'ㅈ'};
  function cho(s){ for(var i=0;i<s.length;i++){ var c=s.charCodeAt(i); if(c>=0xAC00&&c<=0xD7A3){ var k=CH[Math.floor((c-0xAC00)/588)]; return MAP[k]||k; } } return '#'; }
  var items=[].slice.call(document.querySelectorAll('[data-k]')), inp=document.getElementById('q'), cnt=document.getElementById('cnt'), none=document.getElementById('none'), idx=document.getElementById('idx'), cur='';
  items.forEach(function(e){ var h=e.querySelector('h2,summary'); e.dataset.c=cho(h.textContent.replace(/^Q/,'')); var b=e.querySelector('.cho'); if(b) b.textContent=e.dataset.c; });
  if(idx){ var have={}; items.forEach(function(e){have[e.dataset.c]=1;});
    ['전체'].concat('ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'.split('')).forEach(function(k){ var b=document.createElement('button'); b.type='button'; b.textContent=k; if(k==='전체') b.className='on'; else if(!have[k]) b.disabled=true;
      b.onclick=function(){ cur=k==='전체'?'':k; [].forEach.call(idx.children,function(x){x.classList.toggle('on',x===b);}); run(); }; idx.appendChild(b); }); }
  function run(){ var q=(inp.value||'').replace(/\s+/g,'').toLowerCase(), n=0;
    items.forEach(function(e){ var ok=(!q||e.dataset.k.replace(/\s+/g,'').toLowerCase().indexOf(q)>=0)&&(!cur||e.dataset.c===cur); e.style.display=ok?'':'none'; if(ok){n++; if(q&&e.tagName==='DETAILS') e.open=true;} });
    cnt.textContent=n+'개'; none.style.display=n?'none':'block'; }
  inp.addEventListener('input',run); run();
  var all=document.getElementById('all'); if(all) all.onclick=function(){ var open=all.dataset.o!=='1'; items.forEach(function(e){e.open=open;}); all.dataset.o=open?'1':''; all.textContent=open?'모두 접기':'모두 펼치기'; };
})();
</script>
X
sub ownbody {
  my ($s, $c) = @_;
  if ($c->{k} eq 'dict') {
    my @t = @{ $TERMS{$s->{id}} // [] }; return '' unless @t;
    my $h = qq{  <div class="tool"><input id="q" type="search" placeholder="🔍 용어나 뜻으로 찾기 (예: 청약철회)" aria-label="용어 검색"><span class="cnt" id="cnt"></span><div class="idx" id="idx" aria-label="첫 글자로 찾기"></div></div>\n  <div class="terms" style="--cc:$s->{c1}">\n};
    for (sort { $a->[0] cmp $b->[0] } @t) { my ($w, $d, $tip) = @$_;
      $h .= qq{    <article class="term" data-k="@{[ esc("$w $d") ]}"><h2><span class="cho"></span>$w</h2><p>$d</p>@{[ $tip ? qq{<p class="tip"><b>💡 공듀 한마디</b>$tip</p>} : '' ]}</article>\n} }
    return $h . qq{  </div>\n  <p class="none" id="none">찾는 용어가 없어요. 다른 말로 검색해 보세요.</p>\n  <p class="note">용어 풀이는 이해를 돕기 위해 쉬운 말로 줄여 쓴 것이에요. 정확한 내용은 법령(국가법령정보센터)과 공정거래위원회 누리집을 확인하세요.</p>\n};
  }
  my @f = @{ $FAQ{$s->{id}} // [] }; return '' unless @f;
  my $h = qq{  <div class="tool"><input id="q" type="search" placeholder="🔍 궁금한 내용으로 찾기 (예: 환불)" aria-label="질문 검색"><span class="cnt" id="cnt"></span><button type="button" class="all" id="all">모두 펼치기</button></div>\n  <div class="qas">\n};
  for (@f) { my ($q, $a, @src) = @$_;
    my $ap = join '', map { "<p>$_</p>" } split /\n\n/, $a;
    my $sl = join ' · ', map { my ($n, $u) = split /\|/, $_, 2; qq{<a href="$u" target="_blank" rel="noopener">$n ↗</a>} } @src;
    (my $plain = "$q $a") =~ s/<[^>]+>//g;
    $h .= qq{    <details class="qa" data-k="@{[ esc($plain) ]}"><summary><span class="q">Q</span><span>$q</span></summary><div class="ans"><span class="a-mark">A</span><div>$ap<p class="src">📎 출처: $sl</p></div></div></details>\n} }
  return $h . qq{  </div>\n  <p class="none" id="none">찾는 질문이 없어요. 다른 말로 검색해 보세요.</p>\n  <p class="note">답변은 공정거래위원회와 정부·공공기관 누리집 자료를 바탕으로 정리했어요. 법령과 제도는 바뀔 수 있으니 출처 링크에서 최신 내용을 꼭 확인하세요. 개별 사건은 1372 소비자상담센터나 공정위에 문의하세요.</p>\n};
}

my $FONTS = <<'F';
@font-face{font-family:'Yangjin';src:url('%P%real-or-fake/fonts/Yangjin.ttf') format('truetype');font-display:swap}
@font-face{font-family:'GmarketSans';src:url('%P%real-or-fake/fonts/GmarketSans-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
F
my $FOOT = <<'F';
  <footer class="foot">
    <img src="%P%common/ftc_logo.svg" alt="공정거래위원회" onerror="this.remove()">
    <div><b>조사교육과</b><span>공정거래위원회 교육 · 공듀</span></div>
  </footer>
F
sub fill { my ($t, $p) = @_; $t =~ s/%P%/$p/g; $t }
sub cntlabel { my ($k, $n) = @_; return '준비 중' unless $n; $k eq 'toon' ? "${n}화" : "${n}개" }

# ================= 루트: 공듀 메인 (밝은 테마 + 실사 공듀) =================
{
  my $tiles = ''; my ($sitems, $sslides, $nshort) = ('', '', 0);
  for my $s (@S) {
    my $tot = 0; $tot += $s->{cnt}{$_} for keys %{ $s->{cnt} };
    my $stats = join '', map { my $n = $s->{cnt}{$_->{k}}; qq{<span class="st@{[ $n ? '' : ' z' ]}" title="$_->{n}">$_->{ic}<b>$n</b><small>@{[ $_->{sn} // $_->{n} ]}</small></span>} } @CAT;
    my $band = $s->{id} eq 'ecommerce'
      ? qq{style="background-image:linear-gradient(160deg,rgba(30,58,138,.25),rgba(15,23,60,.65)),url(real-or-fake/assets/bg_title.webp)"} : '';
    my $ser = $s->{series} ? qq{<span class="ser">🔍 $s->{series}</span>} : '';
    my $flag = $tot ? '' : '<span class="prep">준비 중</span>';
    if (-e "shorts/$s->{id}.mp4" && $SHORT{$s->{id}}) {
      my $i = $nshort++;
      $sitems .= qq{    <button class="sc" data-i="$i" style="--c1:$s->{c1}"><img src="shorts/$s->{id}.jpg" alt="" loading="lazy"><span class="pl">▶</span><span class="sn">$s->{ic} $s->{nm}</span><b>$SHORT{$s->{id}}[0]</b></button>\n};
      $sslides .= qq{    <section class="sl" style="--c1:$s->{c1}"><video src="shorts/$s->{id}.mp4" poster="shorts/$s->{id}.jpg" playsinline loop preload="none"></video><div class="cap"><span>$s->{ic} $s->{nm}</span><b>$SHORT{$s->{id}}[0]</b><p>$SHORT{$s->{id}}[1]</p><a href="$s->{id}/videos.html">$s->{nm} 영상 더 보기 →</a></div><button class="snd" aria-label="소리 켜기/끄기">🔇</button></section>\n};
    }
    $tiles .= <<"T";
    <a class="sec" href="$s->{id}/" style="--c1:$s->{c1};--c2:$s->{c2}">
      <div class="band" $band><span class="emo">$s->{ic}</span><img class="bgd" src="$GI$s->{cimg}" alt=""><span class="law">$s->{law}</span>$flag$ser</div>
      <div class="sbody">
        <h3>$s->{nm}</h3>
        <p>$s->{sh}</p>
        <div class="stats">$stats</div>
        <span class="go">들어가기 →</span>
      </div>
    </a>
T
  }
  # 공듀 쇼츠: 맨 위 가로 띠(넘겨 보기) + 누르면 전체 화면 세로 피드(릴스처럼 위아래로 넘김)
  my $shortsCss = <<'CSS';
.shorts{margin:16px 0 6px}
.shorts h2{display:flex;align-items:center;gap:8px;margin:0 0 10px;color:#1F3864;font-family:'Yangjin',sans-serif;font-weight:400;font-size:22px}
.shorts h2 small{font-family:"Malgun Gothic",sans-serif;font-size:13px;color:#6b7488}
.srow{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 2px 12px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}
.sc{position:relative;flex:0 0 auto;width:150px;aspect-ratio:9/16;border:0;padding:0;border-radius:18px;overflow:hidden;cursor:pointer;scroll-snap-align:start;background:#000;box-shadow:0 6px 16px rgba(31,56,100,.22);font-family:inherit;text-align:left;transition:transform .15s}
.sc:hover{transform:translateY(-4px)}
.sc img{width:100%;height:100%;object-fit:cover;display:block}
.sc::after{content:"";position:absolute;inset:45% 0 0;background:linear-gradient(transparent,rgba(0,0,0,.78))}
.sc .pl{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.85);color:#c0306e;display:grid;place-items:center;font-size:17px;z-index:2}
.sc .sn{position:absolute;left:8px;top:8px;background:var(--c1);color:#fff;font-size:11px;border-radius:99px;padding:4px 8px;z-index:2}
.sc b{position:absolute;left:10px;right:8px;bottom:10px;color:#fff;font-size:14px;line-height:1.35;z-index:2;font-weight:400}
.feed{position:fixed;inset:0;z-index:100;background:#000;display:none}
.feed.on{display:block}
.feed .fs{height:100%;overflow-y:auto;scroll-snap-type:y mandatory;scrollbar-width:none}
.feed .fs::-webkit-scrollbar{display:none}
.sl{position:relative;height:100%;scroll-snap-align:start;scroll-snap-stop:always;display:flex;justify-content:center;align-items:center}
.sl video{height:100%;max-width:100%;aspect-ratio:9/16;object-fit:contain;background:#000}
.sl .cap{position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:min(100%,calc(100vh*9/16));padding:60px 18px 26px;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.7));pointer-events:none;font-family:"Malgun Gothic",sans-serif}
.sl .cap span{display:inline-block;background:var(--c1);border-radius:99px;padding:4px 10px;font-size:12px}
.sl .cap b{display:block;font-family:'GmarketSans',sans-serif;font-size:19px;margin:8px 0 4px}
.sl .cap p{margin:0 0 8px;font-size:13px;line-height:1.5;opacity:.9}
.sl .cap a{pointer-events:auto;color:#ffd34d;font-size:13px;text-decoration:none}
.sl .snd,.feed .x,.feed .nv{position:absolute;border:0;border-radius:50%;width:46px;height:46px;background:rgba(255,255,255,.18);color:#fff;font-size:20px;cursor:pointer;backdrop-filter:blur(4px)}
.sl .snd{right:calc(50% - min(50vw,calc(100vh*9/32)) + 12px);bottom:120px}
.feed .x{top:14px;right:14px;z-index:3;font-size:22px}
.feed .nv{right:18px;z-index:3}.feed .up{top:calc(50% - 54px)}.feed .dn{top:calc(50% + 8px)}
.feed .hint{position:absolute;left:50%;top:16px;transform:translateX(-50%);z-index:3;color:#fff;font-size:13px;background:rgba(0,0,0,.4);border-radius:99px;padding:6px 12px;font-family:"Malgun Gothic",sans-serif}
.sl .tap{position:absolute;inset:0;margin:auto;width:84px;height:84px;border-radius:50%;background:rgba(0,0,0,.45);color:#fff;font-size:34px;display:none;place-items:center;pointer-events:none}
.sl.paused .tap{display:grid}
@media(max-width:700px){.sc{width:132px}.feed .nv{display:none}.shorts h2{flex-wrap:wrap;row-gap:2px;font-size:20px}.shorts h2 small{flex-basis:100%;font-size:12px}.sl .cap{padding:24px 14px 14px}.sl .cap p{display:none}.sl .cap b{font-size:16px;margin:6px 0 2px}.sl .snd{bottom:90px;right:12px}}
CSS
  my $shortsJs = <<'JS';
(function(){
  var feed=document.getElementById('feed'),fs=feed.querySelector('.fs'),sl=[].slice.call(fs.querySelectorAll('.sl')),muted=true,cur=-1;
  function vids(){return sl.map(function(s){return s.querySelector('video')})}
  function setMute(){vids().forEach(function(v){v.muted=muted});sl.forEach(function(s){s.querySelector('.snd').textContent=muted?'🔇':'🔊'})}
  function play(i){vids().forEach(function(v,j){if(j!==i){v.pause();sl[j].classList.remove('paused')}});var v=vids()[i];if(!v)return;cur=i;v.muted=muted;if(v.preload!=='auto')v.preload='auto';var p=v.play();if(p&&p.catch)p.catch(function(){muted=true;setMute();v.play().catch(function(){})})}
  sl.forEach(function(s){var t=document.createElement('span');t.className='tap';t.textContent='▶';s.appendChild(t);
    s.querySelector('video').addEventListener('click',function(){var v=this;if(v.paused){v.play();s.classList.remove('paused')}else{v.pause();s.classList.add('paused')}});
    s.querySelector('.snd').addEventListener('click',function(e){e.stopPropagation();muted=!muted;setMute();if(!muted&&cur>=0)vids()[cur].play()})});
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting&&e.intersectionRatio>.6&&feed.classList.contains('on'))play(sl.indexOf(e.target))})},{root:fs,threshold:[.6]});
  sl.forEach(function(s){io.observe(s)});
  function go(i){if(i<0||i>=sl.length)return;fs.scrollTo({top:sl[i].offsetTop,behavior:'smooth'})}
  function open(i){feed.classList.add('on');document.body.style.overflow='hidden';muted=false;setMute();fs.scrollTop=sl[i].offsetTop;play(i)}
  function close(){feed.classList.remove('on');document.body.style.overflow='';vids().forEach(function(v){v.pause()});cur=-1}
  [].forEach.call(document.querySelectorAll('.sc'),function(b){b.addEventListener('click',function(){open(+b.dataset.i)})});
  feed.querySelector('.x').addEventListener('click',close);
  feed.querySelector('.up').addEventListener('click',function(){go(cur-1)});
  feed.querySelector('.dn').addEventListener('click',function(){go(cur+1)});
  document.addEventListener('keydown',function(e){if(!feed.classList.contains('on'))return;if(e.key==='Escape')close();else if(e.key==='ArrowDown'){e.preventDefault();go(cur+1)}else if(e.key==='ArrowUp'){e.preventDefault();go(cur-1)}});
})();
JS
  my $shortsHtml = $nshort ? <<"SH" : '';
  <section class="shorts" aria-label="공듀 30초 쇼츠">
    <h2>🎬 공듀 30초 쇼츠 <small>옆으로 넘겨 보고, 누르면 전체 화면으로 위아래로 넘겨 봐요</small></h2>
    <div class="srow">
$sitems    </div>
  </section>
SH
  my $feedHtml = $nshort ? <<"FD" : '';
<div class="feed" id="feed" role="dialog" aria-label="공듀 쇼츠 보기">
  <span class="hint">위아래로 넘겨 보세요</span>
  <button class="x" aria-label="닫기">✕</button><button class="nv up" aria-label="이전 영상">▲</button><button class="nv dn" aria-label="다음 영상">▼</button>
  <div class="fs">
$sslides  </div>
</div>
<script>
$shortsJs</script>
FD
  my $html = <<"H";
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f3eefb">
<title>공듀 — 공정거래위원회 공정거래 교육</title>
<style>
@{[ fill($FONTS, '') ]}*{box-sizing:border-box}
body{margin:0;min-height:100vh;font-family:'GmarketSans',"Malgun Gothic",sans-serif;color:#1d2433;padding:20px 16px 50px;word-break:keep-all;overflow-x:hidden;
  background:radial-gradient(ellipse at 85% 0%,#ffe1ee,transparent 45%),radial-gradient(ellipse at 0% 60%,#e3e8ff,transparent 50%),linear-gradient(180deg,#f7f2fc,#eef1fa 60%,#e8ecf8);background-attachment:fixed}
body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.5;background-image:radial-gradient(circle,rgba(224,69,123,.18) 1.2px,transparent 1.8px);background-size:38px 38px}
.wrap{max-width:1120px;margin:0 auto}
.top{display:flex;align-items:center;justify-content:space-between;gap:10px}
.top img{height:38px}
.top a{color:#1F3864;text-decoration:none;font-size:14px;background:#fff;border:1px solid #dbe1f0;border-radius:99px;padding:8px 14px;box-shadow:0 2px 0 rgba(31,56,100,.08)}
/* 히어로 */
.hero{display:grid;grid-template-columns:1.15fr 1fr;align-items:center;gap:10px;margin:0 0 26px}
.tag{display:inline-block;color:#fff;font-size:14px;letter-spacing:1px;background:#1F3864;border-radius:99px;padding:7px 16px;box-shadow:0 4px 12px rgba(31,56,100,.25)}
.logo{font-family:'Yangjin',sans-serif;font-weight:400;margin:30px 0 12px;line-height:.95;transform:rotate(-3deg);transform-origin:left;animation:logoIn .9s cubic-bezier(.3,1.5,.5,1) both}
.logo span{display:block;padding:.12em .06em;margin:-.12em 0;background-clip:text;-webkit-background-clip:text;color:transparent;
  filter:drop-shadow(.03em 0 0 #fff) drop-shadow(-.03em 0 0 #fff) drop-shadow(0 .03em 0 #fff) drop-shadow(0 -.03em 0 #fff) drop-shadow(0 .07em 0 #1F3864) drop-shadow(0 .12em .1em rgba(31,56,100,.35))}
.logo .l1{font-size:clamp(28px,4.2vw,46px);letter-spacing:.06em;line-height:1.3;padding-bottom:.25em;margin-bottom:-.3em;background-image:linear-gradient(180deg,#3b5a9a,#1F3864)}
.logo .l2{font-size:clamp(96px,15vw,170px);background-image:linear-gradient(180deg,#ffb3cf 5%,#f0609a 45%,#c0306e 80%,#7a1f63)}
.logo .cr{position:absolute;font-size:.22em;left:.1em;top:-.05em;transform:rotate(-14deg);filter:none}
.slogan{display:inline-block;font-family:'Yangjin',sans-serif;color:#fff;font-size:clamp(18px,2.4vw,25px);background:linear-gradient(90deg,#1F3864,#3b4f8f);border-radius:99px;padding:.4em 1.2em;box-shadow:0 5px 0 rgba(31,56,100,.18);animation:epIn .9s .25s cubic-bezier(.3,1.5,.5,1) both}
.slogan em{font-style:normal;color:#ffd34d}
.desc{color:#3a4256;font-size:16px;margin:16px 0 0;line-height:1.7;font-family:"Malgun Gothic",sans-serif;word-break:keep-all}
.jump{display:none;margin-top:14px;color:#fff;text-decoration:none;font-size:16px;background:linear-gradient(90deg,#f0609a,#c0306e);border-radius:99px;padding:11px 22px;box-shadow:0 4px 0 rgba(192,48,110,.25)}
#fields{scroll-margin-top:12px}
html{scroll-behavior:smooth}
.kinds{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.kinds span{background:#fff;color:#1F3864;border:1px solid #dbe1f0;border-radius:99px;padding:6px 12px;font-size:13px}
.stage{position:relative;justify-self:center;width:min(100%,440px);height:min(64vw,600px);max-height:600px}
.stage::before{content:"";position:absolute;left:8%;right:2%;top:6%;bottom:4%;border-radius:50%;background:radial-gradient(circle at 50% 45%,#ffd6e6,rgba(255,214,230,.25) 55%,transparent 72%)}
.gd{position:absolute;left:50%;bottom:0;transform:translateX(-50%);height:100%;width:auto;
  -webkit-mask-image:radial-gradient(ellipse 62% 72% at 50% 44%,#000 62%,transparent 100%);mask-image:radial-gradient(ellipse 62% 72% at 50% 44%,#000 62%,transparent 100%)}
.mini{position:absolute;right:-2%;bottom:2%;width:28%;filter:drop-shadow(0 8px 10px rgba(0,0,0,.2));animation:bob 3s ease-in-out infinite;z-index:3}
.name{position:absolute;left:4%;bottom:10%;z-index:3;background:#fff;border:2px solid #f0609a;color:#c0306e;border-radius:14px;padding:8px 14px;font-size:15px;line-height:1.35;box-shadow:0 4px 0 rgba(192,48,110,.18)}
.name small{display:block;color:#3a4256;font-size:12px;font-family:"Malgun Gothic",sans-serif}
.bubble{position:absolute;z-index:3;left:0;top:4%;background:#fff;color:#1F3864;border-radius:18px;padding:10px 15px;font-size:clamp(13px,1.5vw,16px);line-height:1.45;box-shadow:0 4px 0 rgba(31,56,100,.15)}
.bubble::after{content:"";position:absolute;right:30px;bottom:-9px;border:9px solid transparent;border-bottom:0;border-top-color:#fff}
.spark{position:absolute;z-index:1;color:#f0609a;animation:twinkle 1.8s ease-in-out infinite}
.spark.s1{right:8%;top:8%;font-size:30px}.spark.s2{left:10%;top:45%;font-size:20px;animation-delay:.9s}
\@keyframes logoIn{from{opacity:0;transform:rotate(-3deg) scale(.4)}to{opacity:1;transform:rotate(-3deg) scale(1)}}
\@keyframes epIn{from{opacity:0;transform:translateY(14px) scale(.8)}to{opacity:1;transform:none}}
\@keyframes twinkle{0%,100%{opacity:.35;transform:scale(.7) rotate(0)}50%{opacity:1;transform:scale(1.15) rotate(45deg)}}
\@keyframes bob{50%{transform:translateY(-8px)}}
/* 분야 */
.sec-title{display:flex;align-items:center;gap:12px;color:#1F3864;font-family:'Yangjin',sans-serif;font-size:25px;margin:0 0 16px}
.sec-title small{font-family:"Malgun Gothic",sans-serif;font-size:14px;color:#6b7488}
.sec-title::after{content:"";flex:1;height:2px;background:linear-gradient(90deg,#f0609a,transparent)}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.sec{display:flex;flex-direction:column;text-decoration:none;background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 8px 0 rgba(31,56,100,.12),0 12px 30px rgba(31,56,100,.1);transition:transform .15s,box-shadow .15s}
.sec:hover{transform:translateY(-6px);box-shadow:0 14px 0 rgba(31,56,100,.12),0 18px 36px rgba(31,56,100,.14)}
.band{position:relative;height:150px;background:linear-gradient(135deg,var(--c2),var(--c1));background-size:cover;background-position:center;overflow:hidden}
.band::after{content:"";position:absolute;left:-30px;top:-40px;width:130px;height:130px;border-radius:50%;background:rgba(255,255,255,.16)}
.emo{position:absolute;left:14px;bottom:10px;font-size:50px;line-height:1;filter:drop-shadow(0 4px 6px rgba(0,0,0,.3));z-index:2}
.bgd{position:absolute;right:0;bottom:-6px;height:118%;filter:drop-shadow(0 6px 10px rgba(0,0,0,.3));transition:transform .2s;z-index:1}
.sec:hover .bgd{transform:translateY(-6px) rotate(-3deg)}
.law{position:absolute;left:12px;top:12px;background:rgba(0,0,0,.35);color:#fff;border-radius:99px;padding:5px 11px;font-size:12px;z-index:2}
.prep,.ser{position:absolute;left:12px;top:42px;border-radius:99px;padding:5px 11px;font-size:12px;z-index:2}
.prep{background:#fff;color:var(--c1)}
.ser{background:#ffd34d;color:#3a2150}
.sbody{padding:16px 18px 18px;display:flex;flex-direction:column;flex:1}
.sec h3{margin:0 0 6px;color:var(--c1);font-size:24px}
.sec p{margin:0 0 12px;font-size:14px;line-height:1.55;color:#3a4256;font-family:"Malgun Gothic",sans-serif;flex:1}
.stats{display:flex;gap:4px;margin-bottom:12px}
.st{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;background:#f1f4fa;border-radius:10px;padding:6px 0;font-size:16px}
.st b{font-size:14px;color:#1F3864;line-height:1}
.st small{font-size:12px;color:#5a6378;font-family:"Malgun Gothic",sans-serif;letter-spacing:-.5px;white-space:nowrap}
.st.z{opacity:.38}
.go{display:block;text-align:center;color:#fff;border-radius:14px;padding:12px 6px;font-size:16px;background:linear-gradient(90deg,var(--c1),var(--c2))}
.help{position:relative;display:flex;flex-direction:column;justify-content:flex-start;gap:10px;background:linear-gradient(160deg,#1F3864,#2e3f7a);border-radius:24px;padding:20px;color:#fff;overflow:hidden;box-shadow:0 8px 0 rgba(31,56,100,.12)}
.help h3{margin:0;font-family:'Yangjin',sans-serif;font-weight:400;font-size:22px}
.help p{margin:0;font-size:14px;line-height:1.6;color:#dbe4f5;font-family:"Malgun Gothic",sans-serif}
.help a{position:relative;z-index:2;display:flex;align-items:center;gap:10px;text-decoration:none;color:#1F3864;background:#fff;border-radius:14px;padding:10px 14px;font-size:14px}
.help a b{font-size:20px;color:#d43b5c}
.help img{position:absolute;right:-6px;bottom:-8px;width:46%;opacity:.95}
.foot{margin:46px auto 0;padding:22px 16px 0;border-top:1px solid #d6dcec;display:flex;align-items:center;justify-content:center;gap:16px;color:#3a4256;text-align:left}
.foot img{height:52px;width:auto;background:#fff;border-radius:10px;padding:6px 10px}
.foot b{display:block;color:#1F3864;font-size:18px}
.foot span{font-size:13px;opacity:.8}
\@media(max-width:980px){.grid{grid-template-columns:repeat(2,1fr)}}
\@media(max-width:700px){
  .hero{grid-template-columns:1fr;text-align:center;margin-bottom:22px}
  .logo{transform-origin:center}.kinds{justify-content:center}
  .stage{height:430px;width:100%}
  .bubble{left:2%;top:0}
  .desc br{display:none}
  .jump{display:inline-block}
}
\@media(max-width:480px){.grid{grid-template-columns:1fr}.band{height:140px}.stage{height:370px}.desc{font-size:15px}}
$shortsCss</style>
</head>
<body>
<div class="wrap">
  <div class="top"><img src="common/ftc_logo.svg" alt="공정거래위원회" onerror="this.remove()"><a href="tel:1372">📞 1372 소비자상담</a></div>
$shortsHtml  <header class="hero">
    <div class="ttl">
      <span class="tag">⚖️ 공정위 교육 · 공정위 에듀</span>
      <h1 class="logo" style="position:relative"><span class="l1">공정위 에듀</span><span class="l2">공듀</span></h1>
      <div class="slogan">공정한 거래, <em>공듀</em>와 함께 배워요!</div>
      <p class="desc">다단계 판매부터 할부거래까지, 7가지 공정거래 분야를 <br>게임 · 웹툰 · 카드뉴스 · 동영상 · 뉴스 · 용어사전 · FAQ로 쉽고 재미있게 배워요.</p>
      <div class="kinds"><span>🎮 게임</span><span>📖 웹툰</span><span>🗂️ 카드뉴스</span><span>🎬 동영상</span><span>📰 뉴스</span><span>📚 용어사전</span><span>❓ FAQ</span></div>
      <a class="jump" href="#fields">👇 7개 분야 바로 고르기</a>
    </div>
    <div class="stage">
      <span class="bubble">안녕하세요! 저는 <b>공듀</b>예요.<br>어떤 공부부터 해 볼까요?</span>
      <span class="spark s1">✦</span><span class="spark s2">✦</span>
      <img class="gd" src="${GI}r_main.jpg" alt="공정위 교육 캐릭터 공듀">
      <span class="name">👑 공듀 <small>공정위 교육 브랜드 대표 캐릭터</small></span>
      <img class="mini" src="${GI}c_main.png" alt="">
    </div>
  </header>

  <h2 class="sec-title" id="fields">교육 분야 고르기 <small>7개 분야</small></h2>
  <div class="grid">
$tiles    <div class="help">
      <h3>🆘 피해를 입었다면</h3>
      <p>혼자 고민하지 말고<br>바로 상담하세요.</p>
      <a href="tel:1372"><b>1372</b>소비자상담센터</a>
      <a href="https://www.ftc.go.kr" target="_blank" rel="noopener"><b>⚖️</b>공정위 누리집 ↗</a>
      <img src="${GI}c_01.png" alt="">
    </div>
  </div>
@{[ fill($FOOT, '') ]}</div>
$feedHtml</body>
</html>
H
  spit('index.html', $html);
}

# ================= 분야 허브 + 목록 페이지 =================
my $nav_all = sub { my $cur = shift;
  join '', map { my $on = $_->{id} eq $cur ? ' class="on"' : ''; qq{<a$on href="../$_->{id}/">$_->{ic} $_->{nm}</a>} } @S };

for my $s (@S) {
  next if $s->{id} eq 'ecommerce';
  my $id = $s->{id}; mkdir $id unless -d $id;
  my $vars = "--c1:$s->{c1};--c2:$s->{c2}";

  # ---- 허브 ----
  my $cats = '';
  for my $c (@CAT) {
    my $n = $s->{cnt}{$c->{k}}; my $lab = cntlabel($c->{k}, $n);
    my $cls = 'cat c-' . $c->{k} . ($c->{big} ? ' big' : '') . ($n ? '' : ' empty');
    my $desc = $c->{ds}; $desc =~ s/%N%/$s->{nm}/g;
    $cats .= <<"C";
    <a class="$cls" href="$c->{f}.html">
      <div class="thumb" style="background-image:linear-gradient(135deg,$c->{g})"><span class="temo">$c->{ic}</span><img class="tgd" src="../$GI$s->{cimg}" alt=""><span class="badge@{[ $n ? '' : ' soon' ]}">$lab</span></div>
      <div class="cbody">
        <h2>$c->{ic} $c->{n}</h2>
        <p>$desc</p>
        <span class="go" style="background:@{[ $n ? $c->{col} : '#9aa3b5' ]}">@{[ $n ? $c->{go} : '⏳ 준비 중이에요' ]}</span>
      </div>
    </a>
C
  }
  my $chips = join '', map { "<span>$_</span>" } @{ $s->{chips} };
  my $hub = <<"H";
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="$s->{c1}">
<title>공듀 — $s->{nm} 교육</title>
<style>
@{[ fill($FONTS, '../') ]}*{box-sizing:border-box}
:root{$vars}
body{margin:0;min-height:100vh;font-family:'GmarketSans',"Malgun Gothic",sans-serif;color:#1d2433;padding:22px 16px 50px;word-break:keep-all;overflow-x:hidden;
  background:radial-gradient(ellipse at 80% 10%,color-mix(in srgb,var(--c2) 55%,transparent),transparent 50%),linear-gradient(160deg,#121a3e,var(--c1) 55%,#0d1430);background-attachment:fixed}
body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.3;background-image:radial-gradient(circle,rgba(255,255,255,.55) 1px,transparent 1.6px);background-size:46px 46px}
.wrap{max-width:1040px;margin:0 auto}
.home{display:inline-block;color:#fff;text-decoration:none;font-size:14px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);border-radius:99px;padding:8px 16px}
.home:hover{background:rgba(255,255,255,.24)}
.hero{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;margin:10px 0 30px;text-align:center}
.hero .ttl{grid-column:2;padding:0 6px 8px;position:relative;z-index:2}
.tag{display:inline-block;color:#fff;font-size:13px;letter-spacing:1px;background:linear-gradient(90deg,var(--c1),var(--c2));border:1px solid rgba(255,255,255,.35);border-radius:99px;padding:7px 16px;box-shadow:0 4px 12px rgba(0,0,0,.35)}
.logo{position:relative;font-family:'Yangjin',sans-serif;font-weight:400;margin:14px 0 16px;line-height:.98;font-size:clamp(52px,9vw,100px);transform:rotate(-4deg);animation:logoIn .9s cubic-bezier(.3,1.5,.5,1) both}
.logo span{display:block;padding:.12em .06em;margin:-.12em 0;background-clip:text;-webkit-background-clip:text;color:transparent;
  filter:drop-shadow(.035em 0 0 #0b1236) drop-shadow(-.035em 0 0 #0b1236) drop-shadow(0 .035em 0 #0b1236) drop-shadow(0 -.035em 0 #0b1236) drop-shadow(0 .09em 0 var(--c1)) drop-shadow(0 .14em .12em rgba(0,0,0,.45))}
.logo .l1{font-size:.5em;letter-spacing:.06em;background-image:linear-gradient(180deg,#fff 35%,#dbe4f5)}
.logo .l2{font-size:1em;margin-top:.02em;background-image:linear-gradient(180deg,#fff8c4 8%,#ffd34d 45%,#ff9a1f 75%,#ff6a3d)}
.slogan{display:inline-block;font-family:'Yangjin',sans-serif;color:#fff;font-size:clamp(17px,2.6vw,24px);background:rgba(10,16,48,.72);border:2px solid #ffd34d;border-radius:99px;padding:.35em 1.1em;box-shadow:0 4px 14px rgba(0,0,0,.35);animation:epIn .9s .25s cubic-bezier(.3,1.5,.5,1) both}
.slogan em{font-style:normal;color:#ffd34d}
.desc{color:#e5ebf7;font-size:15px;margin:12px 0 8px;line-height:1.6;font-family:"Malgun Gothic",sans-serif}
.chips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
.chips span{background:rgba(255,255,255,.16);color:#fff;border-radius:99px;padding:5px 12px;font-size:13px}
.photo{justify-self:end;position:relative;width:clamp(150px,21vw,230px);aspect-ratio:4/5;margin:0 6px 14px 0;border-radius:22px;border:6px solid #fff;background:#f3eefb center 15%/cover no-repeat;box-shadow:0 12px 0 rgba(0,0,0,.25),0 0 0 3px #ffd34d;transform:rotate(-4deg);animation:bob 3.4s ease-in-out infinite}
.photo span{position:absolute;left:50%;bottom:-16px;transform:translateX(-50%) rotate(3deg);background:#f0609a;color:#fff;font-size:14px;border-radius:99px;padding:6px 14px;white-space:nowrap;box-shadow:0 3px 0 rgba(0,0,0,.2)}
.emb{justify-self:start;position:relative;width:clamp(120px,18vw,200px);aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:clamp(60px,9vw,100px);
  background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.4),transparent 55%),linear-gradient(135deg,var(--c2),var(--c1));border:5px solid #ffd34d;box-shadow:0 10px 0 rgba(0,0,0,.25),0 0 40px color-mix(in srgb,var(--c2) 60%,transparent);margin-bottom:16px;animation:bob 3.6s ease-in-out infinite reverse}
.emb::before{content:"";position:absolute;inset:-14px;border-radius:50%;border:3px dashed rgba(255,211,77,.55);animation:spin 18s linear infinite}
.emb small{position:absolute;bottom:-14px;background:#ffd34d;color:#3a2150;font-size:13px;border-radius:99px;padding:5px 12px;white-space:nowrap}
.emb img{position:absolute;right:-30%;bottom:-12%;width:62%;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35))}
.bubble{position:absolute;left:0;top:4px;background:#fff;color:#1F3864;border-radius:16px;padding:8px 13px;font-size:clamp(12px,1.4vw,15px);box-shadow:0 4px 0 rgba(0,0,0,.25);white-space:nowrap;z-index:4}
.bubble::after{content:"";position:absolute;bottom:-8px;right:34px;border:8px solid transparent;border-bottom:0;border-top-color:#fff}
\@keyframes logoIn{from{opacity:0;transform:rotate(-4deg) scale(.4)}to{opacity:1;transform:rotate(-4deg) scale(1)}}
\@keyframes epIn{from{opacity:0;transform:translateY(14px) scale(.8)}to{opacity:1;transform:none}}
\@keyframes bob{50%{translate:0 -10px}}
\@keyframes spin{to{transform:rotate(360deg)}}
.sec-title{display:flex;align-items:center;gap:12px;color:#fff;font-family:'Yangjin',sans-serif;font-size:22px;margin:0 0 14px}
.sec-title::after{content:"";flex:1;height:2px;background:linear-gradient(90deg,rgba(255,211,77,.8),transparent)}
.cats{display:grid;grid-template-columns:repeat(6,1fr);gap:18px}
.cat{grid-column:span 2;display:flex;flex-direction:column;text-decoration:none;background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 10px 0 rgba(0,0,0,.25);transition:transform .15s,box-shadow .15s}
.cat.big{grid-column:span 3}
.cat.c-dict,.cat.c-faq{grid-column:span 3}
.cat:hover{transform:translateY(-5px);box-shadow:0 15px 0 rgba(0,0,0,.25)}
.thumb{height:170px;position:relative;overflow:hidden}
.cat.big .thumb{height:210px}
.temo{position:absolute;left:18px;bottom:6px;font-size:84px;line-height:1;opacity:.9;filter:drop-shadow(0 4px 8px rgba(0,0,0,.3))}
.tgd{position:absolute;right:10px;bottom:-4px;height:100%;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35));transition:transform .2s}
.cat:hover .tgd{transform:translateY(-6px)}
.badge{position:absolute;left:12px;top:12px;background:rgba(0,0,0,.6);color:#fff;border-radius:99px;padding:6px 13px;font-size:13px}
.badge.soon{background:#fff;color:#1F3864}
.cbody{padding:16px 20px 20px;display:flex;flex-direction:column;flex:1}
.cat h2{margin:0 0 6px;color:#1F3864;font-size:24px}
.cat p{margin:0 0 14px;font-size:14px;line-height:1.6;color:#3a4256;font-family:"Malgun Gothic",sans-serif;flex:1}
.go{display:block;text-align:center;color:#fff;border-radius:14px;padding:12px 6px;font-size:16px}
.cat.empty .go{opacity:.75}
.others{margin:34px 0 0}
.others nav{display:flex;flex-wrap:wrap;gap:8px}
.others a{color:#fff;text-decoration:none;font-size:14px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);border-radius:99px;padding:8px 14px}
.others a:hover{background:rgba(255,255,255,.24)}
.others a.on{background:#ffd34d;color:#3a2150;border-color:#ffd34d}
.foot{margin:40px auto 0;padding:22px 16px 0;border-top:1px solid rgba(255,255,255,.18);display:flex;align-items:center;justify-content:center;gap:16px;color:#dbe4f5;text-align:left}
.foot img{height:52px;width:auto;background:#fff;border-radius:10px;padding:6px 10px}
.foot b{display:block;color:#fff;font-size:18px}
.foot span{font-size:13px;opacity:.8}
\@media(max-width:820px){.cats{grid-template-columns:1fr 1fr}.cat,.cat.big{grid-column:span 1}.cat.c-news{grid-column:1/-1}}
\@media(max-width:620px){
  .hero{grid-template-columns:1fr 1fr}
  .hero .ttl{grid-column:1/-1;grid-row:1}
  .photo{justify-self:center;width:130px;margin:10px 0 18px}.emb{justify-self:center;width:110px;font-size:56px}
  .bubble{display:none}
  .cats{grid-template-columns:1fr}.cat,.cat.big,.cat.c-news{grid-column:auto}
  .thumb,.cat.big .thumb{height:160px}
}
</style>
</head>
<body>
<div class="wrap">
  <a class="home" href="../">🏠 공듀 홈 · 공정거래 교육 7개 분야</a>
  <header class="hero">
    <span class="bubble">$s->{bub}</span>
    <div class="photo" style="background-image:url(../$GI$s->{rimg})" role="img" aria-label="공듀"><span>👑 $s->{rcap}</span></div>
    <div class="ttl">
      <span class="tag">$s->{ic} $s->{law} · 공듀의 공정거래 교실</span>
      <h1 class="logo"><span class="l1">공듀와 함께 배우는</span><span class="l2">$s->{nm}</span></h1>
      <div class="slogan">$s->{sl}</div>
      <p class="desc">$s->{ds}</p>
      <div class="chips">$chips</div>
    </div>
    <div class="emb">$s->{ic}<small>$s->{law}</small><img src="../$GI$s->{cimg}" alt=""></div>
  </header>

  <h2 class="sec-title">학습 자료 열기</h2>
  <div class="cats">
$cats  </div>
  <section class="others">
    <h2 class="sec-title">다른 분야 보기</h2>
    <nav>@{[ $nav_all->($id) ]}</nav>
  </section>
@{[ fill($FOOT, '../') ]}</div>
</body>
</html>
H
  spit("$id/index.html", $hub);

  # ---- 목록 페이지 ----
  listpage($s, $_, $chips) for @CAT;
}
# 전자상거래는 허브를 손으로 관리하지만 용어사전·FAQ 페이지는 여기서 만듦
for my $s (grep { $_->{id} eq 'ecommerce' } @S) { listpage($s, $_, join '', map { "<span>$_</span>" } @{ $s->{chips} }) for grep { $_->{own} } @CAT }

sub listpage {
    my ($s, $c, $chips) = @_; my $id = $s->{id};
    my $tpl = slurp($c->{k} eq 'video' ? 'ecommerce/videos.html' : $c->{k} eq 'news' ? 'ecommerce/news.html' : 'ecommerce/cardnews.html');
    my $items = $s->{c}{$c->{k}} // [];
    my $sl = $c->{sl}; $sl =~ s/%N%/$s->{nm}/g;
    my $ds = $c->{ds}; $ds =~ s/%N%/$s->{nm}/g;
    my $banner = <<"B";
  <a class="back" href="./">← $s->{nm} 처음으로</a>
  <header class="banner" style="background:$c->{b}">
    <span class="bicon">$c->{bic}</span>
    <div class="btxt">
      <span class="btag">$s->{ic} $s->{nm} · $c->{tag}</span>
      <h1>$c->{ic} $c->{n}</h1>
      <p class="bslogan">$sl</p>
      <p class="bdesc">$ds</p>
      <div class="chips">$chips</div>
    </div>
    <img class="bch" src="../$GI$s->{cimg}" alt="공듀">
  </header>
B
    my $soon = qq{    <div class="soon"><big>$c->{ic}</big>$s->{nm} $c->{n}@{[ @$items ? ' 더' : '' ]} 준비 중이에요<br><small>공듀가 곧 가져올게요!</small></div>\n};
    my $grid = qq{  <div class="games">\n    <!-- $c->{n} 카드는 여기에 같은 모양으로 추가 -->\n} . join('', ($c->{k} eq 'video' ? shortblk($id) : ''), @$items) . $soon . qq{  </div>\n};
    if ($c->{own}) { my $b = ownbody($s, $c); $items = [1] if $b; $grid = $b ? $b . $OWNJS : qq{  <div class="games">\n$soon  </div>\n}; }
    my $t = $tpl;
    $t =~ s{<title>.*?</title>}{<title>공듀 · $s->{nm} — $c->{n}</title>}s;
    $t =~ s{<meta name="theme-color" content="[^"]*">}{<meta name="theme-color" content="$s->{c1}">};
    $t =~ s{  <a class="back" href="\./">.*?</header>\n}{$banner}s or die "banner $id $c->{k}";
    $t =~ s{  <div class="games">.*?\n  </div>\n}{$grid}s or die "grid $id $c->{k}";
    $t =~ s{  <p class="src">.*?</p>\n}{}s if !@$items || $c->{own};
    $t =~ s{</style>}{.soon small{font-size:14px;opacity:.8}\n.bch{max-height:260px;height:110%}\n@{[ $c->{own} ? $OWNCSS : '' ]}</style>};
    $t =~ s{</body>}{<script src="../common/fx/gongdu-fx.js"></script>\n</body>};
    spit("$id/$c->{f}.html", $t);
}

# ================= 분야별 카드뉴스 =================
my $dp = slurp('cardnews/dark-pattern/index.html');
my ($CSS) = $dp =~ m{<style>(.*?)</style>}s;
my ($JS)  = $dp =~ m{(<script>.*?</script>)}s;
$CSS .= <<'X';
.cv{color:#fff}
.cv .kicker{background:#fff;color:var(--c1)}
.cv .big{font-size:13.5cqw;line-height:1.1;margin-top:5cqw;text-shadow:0 .08em 0 rgba(0,0,0,.35),0 .14em .2em rgba(0,0,0,.3)}
.cv .big span{color:#ffd34d}
.cv .subt{font-size:6cqw;line-height:1.45;margin:4cqw 0 0;color:rgba(255,255,255,.92);position:relative;z-index:2}
.cv .ch{right:-4cqw;bottom:-3cqw;width:62cqw}
.cv .stamp{position:absolute;left:6cqw;bottom:7cqw;z-index:3;font-size:4.6cqw;background:#fff;color:var(--c1);border-radius:99px;padding:.6em 1.1em;box-shadow:0 1cqw 0 rgba(0,0,0,.25)}
.df{background:#fff8ec}.df .kicker{background:var(--c1);color:#fff}
.df h2{font-size:8.6cqw}
.df .six{display:grid;grid-template-columns:1fr 1fr;gap:2.4cqw;margin-top:5cqw;position:relative;z-index:2;width:70cqw}
.df .six div{display:flex;align-items:center;background:#fff;border:.6cqw solid var(--c1);border-radius:2.6cqw;padding:2.4cqw;font-size:4.6cqw;line-height:1.25}
.df .ch{right:-3cqw;bottom:-2cqw;width:34cqw}
.ty .kicker{background:var(--c1)}
.ty .law{background:var(--c1)}
.flow .arr{color:var(--c1)}
.num{background:var(--c1)}
.c7 .kicker{background:var(--c1)}
.list li::before{background:var(--c1)}
.list b{color:var(--c1)}
.c7 .ch{right:3cqw;top:9cqw;width:20cqw}
.c7 .list li{font-size:4.7cqw;padding:2.4cqw 3cqw;margin-bottom:1.8cqw}
.c8 .photo{position:absolute;right:5cqw;bottom:16cqw;width:32cqw;aspect-ratio:4/5;border-radius:4cqw;border:1.4cqw solid #fff;background:#f3eefb center 12%/cover;transform:rotate(4deg);box-shadow:0 2cqw 0 rgba(0,0,0,.25);z-index:2}
.c8 .calls{width:58cqw;gap:2.4cqw;margin-top:4.4cqw}
.c8 .end{display:none}
.c8 .calls a{font-size:4.2cqw;padding:2.6cqw 3.4cqw}
.c8 .calls a b{font-size:7cqw;min-width:2.4em}
X
$CSS =~ s{url\(\.\./\.\./real-or-fake/assets/bg_title\.webp\)}{url(../../real-or-fake/assets/bg_title.webp)};

my %CN = (
 multilevel => { t=>'불법 다단계 구별법', hd=>'공듀 카드뉴스 · 다단계 판매',
   cover=>['🔺 다단계 판매 #1', '부업이라더니<br><span>물건부터 사라고?!</span>', '합법 다단계와 불법 피라미드,<br>가입 전에 이것만은 확인하세요', 'c_03.png'],
   def=>['다단계 판매가 뭐예요?', '판매원이 판매원을 모집해<br>3단계 이상 이어지는 판매', '합법 다단계는 <em>시·도에 등록</em>하고 <em>소비자피해보상보험</em>에 가입해야 해요.',
         ['등록 업체?','피해보상보험?','가입비 1만원 이하','청약철회 가능'], 'c_main.png'],
   pts=>[ ['확인 ① 등록·보험', '등록 안 된 업체는<br>불법 다단계!', [['🔎','공정위 누리집<br>업체 조회'],['📄','등록증<br>확인'],['🛡️','피해보상<br>보험 확인']], '공정위 누리집의 <b>다단계판매사업자 정보</b>에서 등록·보험 가입 여부를 꼭 조회하세요.', 'c_03.png'],
          ['확인 ② 가입 조건', '가입하려면 물건부터<br>사라고 한다면?', [['💰','가입비·교육비'],['📦','물건 사재기'],['🏦','대출 권유','bad']], '가입비는 <b>1만 원</b>까지, 교육비·물품 등 부담은 모두 합쳐 <b>연 5만 원</b>을 넘으면 안 돼요.', 'c_02.png'],
          ['확인 ③ 수당·환불', '"월 천만 원 보장"은<br>거짓말일 가능성 커요', [['📈','고수익<br>보장','bad'],['➜',''],['⚖️','후원수당은<br>매출의 35% 이내']], '산 물건은 소비자는 <b>14일</b>, 판매원은 <b>3개월</b> 안에 청약철회할 수 있어요.', 'c_04.png'] ],
   chk=>['가입 전, <b>등록·보험</b> 조회하기', '<b>고수익 보장</b>은 일단 의심하기', '가입 조건 <b>물건 구매</b>는 거절', '<b>합숙·대출</b> 권유는 바로 그만', '계약서·영수증 <b>보관</b>하기'],
   calls=>[['1372','소비자상담센터<br>상담·피해구제','tel:1372'],['112','불법 피라미드·사기<br>경찰 신고','tel:112'],['공정위','다단계판매사업자<br>정보 조회 ↗','https://www.ftc.go.kr']] },
 franchise => { t=>'가맹 계약 전 체크 5', hd=>'공듀 카드뉴스 · 가맹사업',
   cover=>['🏪 가맹사업 #1', '도장 찍기 전<br><span>잠깐!</span>', '가맹점 창업,<br>계약 전에 꼭 확인할 5가지', 'c_05.png'],
   def=>['가맹사업이 뭐예요?', '본부의 상표·노하우로<br>내 가게를 여는 창업', '돈이 많이 드는 만큼 <em>계약 전 정보</em>를 꼼꼼히 받아 보는 게 가장 중요해요.',
         ['정보공개서','가맹금 예치','예상매출액','필수품목'], 'c_main.png'],
   pts=>[ ['확인 ① 정보공개서', '받고 나서<br>14일은 꼭 따져 보기', [['📘','정보공개서<br>받기'],['➜',''],['🗓️','14일 지난 뒤<br>계약']], '정보공개서를 준 날부터 <b>14일</b>이 지나기 전엔 가맹금을 받거나 계약하면 안 돼요.', 'c_01.png'],
          ['확인 ② 가맹금 예치', '가맹금은 본부 통장 말고<br>예치기관으로', [['💰','가맹금'],['➜',''],['🏦','은행 등<br>예치기관']], '가맹금은 <b>예치기관에 맡겼다가</b> 영업을 시작하거나 2개월이 지나면 본부에 넘어가요.', 'c_05.png'],
          ['확인 ③ 매출·필수품목', '"하루 매출 100만 원"<br>근거 있나요?', [['📊','예상매출액<br>서면 확인'],['🏬','인근 가맹점<br>10곳 현황'],['📦','계약서에 없는<br>필수품목','bad']], '예상매출액은 <b>서면</b>으로 받고, 계약서에 없는 물품 구입 강요는 <b>위반</b>이에요.', 'c_04.png'] ],
   chk=>['정보공개서 받고 <b>14일</b> 검토하기', '<b>폐점률·평균매출</b> 다른 브랜드와 비교', '예상매출액은 <b>서면</b>으로 받기', '가맹금은 <b>예치기관</b>에 내기', '인근 가맹점 <b>직접 방문</b>해 묻기'],
   calls=>[['조정원','한국공정거래조정원<br>가맹 분쟁조정','tel:15881490'],['가맹','가맹사업거래 누리집<br>정보공개서 조회 ↗','https://franchise.ftc.go.kr'],['공정위','불공정 행위<br>신고 ↗','https://www.ftc.go.kr']] },
 advertising => { t=>'광고 똑똑하게 읽는 법', hd=>'공듀 카드뉴스 · 표시광고',
   cover=>['📢 표시광고 #1', '광고는 광고라고<br><span>말해야죠!</span>', '거짓·과장 광고와 뒷광고,<br>똑똑하게 가려내는 법', 'c_01.png'],
   def=>['부당한 광고란?', '소비자를 속이거나<br>헷갈리게 하는 광고', '표시광고법은 아래 4가지를 <em>부당한 표시·광고</em>로 금지해요.',
         ['거짓·과장','기만','부당 비교','비방'], 'c_main.png'],
   pts=>[ ['주의 ① 거짓·과장', '"업계 1위·최저가"<br>근거가 있나요?', [['🏆','1위·최초<br>최고 표현'],['➜',''],['📑','객관적<br>근거 필요']], '광고한 내용은 사업자가 <b>사실임을 증명</b>할 수 있어야 해요.', 'c_02.png'],
          ['주의 ② 기만 광고', '중요한 조건은<br>작게, 흐리게?', [['✨','크게:<br>혜택'],['🔍','작게:<br>제한 조건','bad'],['🙅','숨기면<br>위반']], '소비자 선택에 중요한 사실을 <b>숨기거나 알아보기 어렵게</b> 하면 기만 광고예요.', 'c_03.png'],
          ['주의 ③ 뒷광고', '돈 받고 쓴 후기,<br>표시 안 하면 위반!', [['📱','SNS 후기'],['➜',''],['🏷️','"광고"·"협찬"<br>맨 앞에 표시']], '대가를 받은 추천·후기는 <b>제목이나 첫 부분</b>에 경제적 이해관계를 밝혀야 해요.', 'c_04.png'] ],
   chk=>['<b>"광고"·"협찬"</b> 표시 있는지 보기', '<b>1위·최저가</b> 근거 확인하기', '<b>작은 글씨</b> 조건까지 읽기', '할인 전 <b>원래 가격</b> 비교하기', '후기 <b>한두 개</b>만 믿지 않기'],
   calls=>[['1372','소비자상담센터<br>상담·피해구제','tel:1372'],['공정위','부당 광고<br>신고 ↗','https://www.ftc.go.kr']] },
 subcontract => { t=>'수급사업자 권리 지키기', hd=>'공듀 카드뉴스 · 하도급',
   cover=>['🏗️ 하도급 #1', '약속한 대금,<br><span>제때 받고 있나요?</span>', '수급사업자가 꼭 알아야 할<br>하도급 거래 기본 권리', 'c_06.png'],
   def=>['하도급이 뭐예요?', '큰 회사가 맡긴 일을<br>중소기업이 대신 하는 것', '제조·수리·건설·용역을 <em>원사업자</em>가 <em>수급사업자</em>에게 맡기는 거래예요.',
         ['계약 서면','60일 내 대금','부당 감액 금지','기술자료 보호'], 'c_main.png'],
   pts=>[ ['권리 ① 계약 서면', '일 시작 전에<br>계약서부터!', [['📝','서면<br>받기'],['➜',''],['🔧','작업<br>시작']], '원사업자는 수급사업자가 <b>일을 시작하기 전에</b> 계약 내용을 적은 서면을 줘야 해요.', 'c_06.png'],
          ['권리 ② 대금 지급', '물건 받은 날부터<br>60일 안에 대금', [['📦','납품'],['➜',''],['💵','60일 안에<br>지급']], '늦으면 <b>지연이자</b>를 줘야 하고, 원가가 오르면 <b>대금 조정</b>을 요청할 수 있어요.', 'c_05.png'],
          ['권리 ③ 감액·기술', '대금 깎기, 기술 가져가기<br>모두 금지!', [['✂️','부당 감액','bad'],['↩️','부당 반품','bad'],['💡','기술자료<br>요구','bad']], '정당한 이유 없이 <b>기술자료를 요구</b>하면 안 되고, 필요하면 <b>서면</b>으로 요청해야 해요.', 'c_03.png'] ],
   chk=>['<b>계약 서면</b> 받기 전엔 시작 X', '구두 지시는 <b>문자·메일</b>로 확인', '납품일·<b>대금 지급일</b> 기록하기', '기술자료는 <b>비밀유지계약</b> 후 서면으로', '주고받은 자료 <b>모두 보관</b>'],
   calls=>[['조정원','한국공정거래조정원<br>하도급 분쟁조정','tel:15881490'],['공정위','하도급 위반<br>신고 ↗','https://www.ftc.go.kr']] },
 installment => { t=>'할부·상조 내 권리', hd=>'공듀 카드뉴스 · 할부거래',
   cover=>['💳 할부거래 #1', '해지하면<br><span>돈 돌려받나요?</span>', '할부·상조 가입자가<br>꼭 알아야 할 내 권리', 'c_04.png'],
   def=>['할부거래가 뭐예요?', '값을 나눠 내는<br>할부, 미리 내는 상조', '<em>할부</em>는 2개월 넘게 3번 이상 나눠 내는 것, <em>상조</em>는 미리 나눠 내고 나중에 서비스를 받는 거예요.',
         ['청약철회','항변권','해약환급금','선수금 보전'], 'c_main.png'],
   pts=>[ ['권리 ① 청약철회', '마음이 바뀌었다면<br>기간 안에 철회!', [['💳','할부<br>7일 이내'],['🕊️','상조<br>14일 이내'],['✉️','서면(내용증명)<br>으로']], '계약서를 받은 날부터 할부는 <b>7일</b>, 상조(선불식 할부)는 <b>14일</b> 안에 철회할 수 있어요.', 'c_04.png'],
          ['권리 ② 항변권', '물건이 안 오면<br>남은 할부금 거절', [['📦','미배송·하자','bad'],['➜',''],['🛑','카드사에<br>지급 거절 요청']], '신용카드 할부는 <b>20만 원 이상</b>일 때 남은 할부금 지급을 거절할 수 있어요.', 'c_02.png'],
          ['권리 ③ 상조 해약', '해약하면 정해진<br>환급금을 받아요', [['🧾','해약 신청'],['➜',''],['💰','고시 기준<br>환급금']], '<b>"내 상조 찾아줘"</b>에서 가입 상조를 찾고 예상 해약환급금을 미리 계산해 보세요.', 'c_01.png'] ],
   chk=>['계약서 꼭 <b>받아 두기</b>', '할부 <b>7일</b> · 상조 <b>14일</b> 기억하기', '상조 업체 <b>등록·선수금 보전</b> 확인', '해약환급금 <b>미리 계산</b>해 보기', '<b>"가전 무료"</b> 결합상품 조건 확인'],
   calls=>[['1372','소비자상담센터<br>상담·피해구제','tel:1372'],['상조','내 상조 찾아줘<br>가입·환급금 조회 ↗','https://www.mysangjo.or.kr'],['공정위','할부거래 위반<br>신고 ↗','https://www.ftc.go.kr']] },
);

for my $s (@S) {
  my $d = $CN{$s->{id}} or next;
  my $n = 7; my $i = 0; my $P = '../../' . $GI;
  my $hd = sub { $i++; qq{<div class="hd"><b>$d->{hd}</b><span>$i / $n</span></div>} };
  my @cards;
  my ($ck, $cb, $cs, $ci) = @{ $d->{cover} };
  push @cards, qq{    <section class="card cv" style="background:radial-gradient(circle at 70% 80%,$s->{c2} 0,$s->{c1} 50%,#141a3d 90%)">\n      @{[ $hd->() ]}\n      <span class="kicker">$ck</span>\n      <div class="big">$cb</div>\n      <p class="subt">$cs</p>\n      <span class="spark" style="left:72cqw;top:22cqw;position:absolute;color:#ffd34d;font-size:7cqw">✦</span>\n      <img class="ch" src="$P$ci" alt="공듀">\n      <span class="stamp">옆으로 넘겨 보세요 →</span>\n    </section>\n};
  my ($dk, $dh, $dt, $dg, $di) = @{ $d->{def} }; my $k = 0;
  my $grid = join '', map { $k++; qq{<div><span class="num">$k</span>$_</div>} } @$dg;
  push @cards, qq{    <section class="card df">\n      @{[ $hd->() ]}\n      <span class="kicker">$dk</span>\n      <h2>$dh</h2>\n      <p class="txt" style="width:74cqw">$dt</p>\n      <div class="six">$grid</div>\n      <img class="ch" src="$P$di" alt="공듀">\n    </section>\n};
  for my $p (@{ $d->{pts} }) {
    my ($pk, $ph, $flow, $law, $pi) = @$p;
    my $fl = join '', map { my ($e, $t, $bad) = @$_; $t eq '' ? qq{<div class="arr">$e</div>} : qq{<div class="box@{[ $bad ? ' bad' : '' ]}"><span style="font-size:8cqw;display:block">$e</span>$t</div>} } @$flow;
    push @cards, qq{    <section class="card ty">\n      @{[ $hd->() ]}\n      <span class="kicker">$pk</span>\n      <h2>$ph</h2>\n      <div class="flow" style="width:72cqw">$fl</div>\n      <img class="ch" src="$P$pi" alt="공듀">\n      <div class="law">⚖️ $law</div>\n    </section>\n};
  }
  my $li = join '', map { "<li><span>$_</span></li>" } @{ $d->{chk} };
  push @cards, qq{    <section class="card c7">\n      @{[ $hd->() ]}\n      <span class="kicker">공듀 체크리스트</span>\n      <h2>이것만은<br>꼭 지켜요!</h2>\n      <ul class="list" style="width:88cqw">$li</ul>\n      <img class="ch" src="${P}c_main.png" alt="공듀">\n    </section>\n};
  my $ca = join '', map { my ($b, $t, $h) = @$_; my $ext = $h =~ /^http/ ? ' target="_blank" rel="noopener"' : ''; qq{<a href="$h"$ext><b>$b</b>$t</a>} } @{ $d->{calls} };
  push @cards, qq{    <section class="card c8">\n      @{[ $hd->() ]}\n      <span class="kicker">도움이 필요하면</span>\n      <h2>혼자 고민하지 말고<br>바로 도움 받기!</h2>\n      <div class="calls">$ca</div>\n      <div class="photo" style="background-image:url(${P}r_main.jpg)"></div>\n      <p class="end">공정위 교육 · 공듀<br>공정거래위원회 조사교육과</p>\n    </section>\n};
  my $cards = join "\n", @cards;
  mkdirp("cardnews/$s->{id}");
  spit("cardnews/$s->{id}/index.html", <<"H");
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="$s->{c1}">
<title>카드뉴스 · $d->{t} — 공듀 $s->{nm}</title>
<style>
:root{--c1:$s->{c1};--c2:$s->{c2}}$CSS</style>
</head>
<body>
<div class="top"><a href="../../$s->{id}/cardnews.html">← 카드뉴스 목록</a><span>공듀 카드뉴스 · $s->{nm} #1</span></div>

<div class="viewer">
  <button class="nav prev" aria-label="이전 카드">‹</button>
  <div class="track" id="track">

$cards
  </div>
  <button class="nav next" aria-label="다음 카드">›</button>
</div>
<div class="dots" id="dots"></div>
<p class="hint">← → 키 또는 옆으로 밀어서 넘겨요</p>

$JS
<script src="../../common/fx/gongdu-fx.js"></script>
</body>
</html>
H
}
