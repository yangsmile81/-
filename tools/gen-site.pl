#!/usr/bin/perl
# 공듀 사이트 생성기
#   루트 index.html, 6개 분야 폴더(index + games/webtoons/cardnews/videos/news), 분야별 카드뉴스(cardnews/<분야>/)
#   실행: github 폴더에서  perl tools/gen-site.pl
#   전자상거래(ecommerce/)와 다크패턴 카드뉴스(cardnews/dark-pattern/)는 손으로 관리하므로 만들지 않음.
use strict; use warnings; our %LS;
require './tools/icons.pl';   # 이모지 → 선 아이콘
END { unless ($?) { system($^X, 'tools/characters.pl'); system($^X, 'tools/keep-phrases.pl'); system($^X, 'tools/site-nav.pl') } }   # 마지막에 줄바꿈 다듬기(뜻 덩어리 묶기) · 공용 상단 내비 넣기

sub slurp { my $f = shift; open my $h, '<:raw', $f or die "$f: $!"; local $/; my $s = <$h>; close $h; $s }
sub spit  { my ($f, $s) = @_; $s = iconize($s) if $f =~ /\.html$/; open my $h, '>:raw', $f or die "$f: $!"; print $h $s; close $h; print "wrote $f\n" }
sub mkdirp { my $d = ''; for (split m{/}, shift) { $d .= "$_/"; mkdir $d unless -d $d } }

my $GI = 'common/gongdu/';   # 공듀 이미지 폴더: r_*.jpg(실사), c_*.png(만화)

my @CAT = (
 { k=>'game',  f=>'games',    ic=>'🎮', n=>'게임',    col=>'#ED7D31', g=>'#fdba74,#c2410c', b=>'linear-gradient(120deg,#9a3412,#ea580c 60%,#fdba74)', bic=>'★',
   tag=>'🎮 체험 교실',  sl=>'직접 해 보면 <em>쏙쏙</em> 기억나요!', ds=>'%N% 상황을 게임과 체험 도구로 직접 겪어 보며 배워요.', go=>'게임 하러 가기 →', big=>1 },
 { k=>'toon',  f=>'webtoons', ic=>'📖', n=>'웹툰',    col=>'#7B3FC4', g=>'#c4b5fd,#5b21b6', b=>'linear-gradient(120deg,#4c1d95,#7c3aed 60%,#c4b5fd)', bic=>'❝',
   tag=>'📖 공듀 만화방', sl=>'이야기로 보는 <em>%N%</em>', ds=>'실제 사례를 바탕으로 한 세로 스크롤 웹툰으로 공듀와 함께 따라가 봐요.', go=>'웹툰 보러 가기 →', big=>1 },
 { k=>'card',  f=>'cardnews', ic=>'🗂️', n=>'카드뉴스', col=>'#1d9a8a', g=>'#5eead4,#0f766e', b=>'linear-gradient(120deg,#0f766e,#14b8a6 60%,#5eead4)', bic=>'❏',
   tag=>'🗂️ 공듀 노트',  sl=>'핵심만 <em>한 장</em>에', ds=>'꼭 알아야 할 내용만 골라 한 장씩 넘겨 보는 카드로 만들었어요.', go=>'카드뉴스 보기 →' },
 { k=>'kit',   f=>'kits',     ic=>'🧰', n=>'실무자료', col=>'#475569', g=>'#cbd5e1,#334155', b=>'linear-gradient(120deg,#1e293b,#475569 60%,#94a3b8)', bic=>'✓',
   tag=>'🧰 공듀 자료실', sl=>'바로 쓰는 <em>점검표·서식</em>', ds=>'%N% 교육과정 과목별 점검표·서식 키트·사례집·연습 카드예요. 대상별로 골라 쓰고 인쇄할 수 있어요.', go=>'자료 보러 가기 →' },
 { k=>'video', f=>'videos',   ic=>'🎬', n=>'동영상',  col=>'#d43b5c', g=>'#fb7185,#9f1239', b=>'linear-gradient(120deg,#9f1239,#e11d48 60%,#fb7185)', bic=>'▶',
   tag=>'🎬 공듀 상영관', sl=>'<em>짧은 영상</em>으로 핵심 파악!', ds=>'공정거래위원회 공식 유튜브 「공정거래위원회 TV」의 교육·홍보 영상을 모았어요.', go=>'동영상 보기 →' },
 { k=>'news',  f=>'news',     ic=>'📰', n=>'뉴스',    col=>'#1F3864', g=>'#60a5fa,#1e3a8a', b=>'linear-gradient(120deg,#1e3a8a,#2563eb 60%,#60a5fa)', bic=>'!',
   tag=>'🚨 공정거래 소식', sl=>'꼭 알아야 할 <em>%N%</em> 소식', ds=>'방송 뉴스로 보도된 제재 사례와 피해 주의보, 제도 변화 소식을 모았어요.', go=>'뉴스 보기 →' },
 { k=>'dict',  f=>'terms',    ic=>'📚', n=>'용어사전', sn=>'용어', col=>'#0e7490', g=>'#67e8f9,#155e75', b=>'linear-gradient(120deg,#155e75,#0891b2 60%,#67e8f9)', bic=>'가',
   tag=>'📚 공듀 사전', sl=>'어려운 말, <em>쉽게</em> 풀었어요', ds=>'%N%에서 자주 나오는 어려운 용어를 쉬운 말로 풀고, 공듀 한마디로 정리했어요.', go=>'용어사전 보기 →', own=>1 },
 { k=>'faq',   f=>'faq',      ic=>'❓', n=>'자주 묻는 질문', sn=>'FAQ', col=>'#be185d', g=>'#f9a8d4,#9d174d', b=>'linear-gradient(120deg,#9d174d,#db2777 60%,#f9a8d4)', bic=>'Q',
   tag=>'❓ 공듀 상담실', sl=>'궁금한 것, <em>공식 자료</em>로 답해요', ds=>'사람들이 실제로 많이 묻는 %N% 질문에 공정위·정부 누리집 자료로만 답했어요.', go=>'질문 보러 가기 →', own=>1 },
);
our %KIT; require './tools/kits.pl';   # 실무자료 데이터(%KIT)와 kit_build
my %TERMS =%{ do './tools/terms.pl' or die "terms.pl: $@ $!" };
# 교육과정 공통 용어(대응 프로토콜·신고 실습·법적 대응) — 모든 분야 용어사전 끝에 붙임
my @CTERMS = (
 ['내용증명', '어떤 내용의 편지를 언제 누구에게 보냈는지 우체국이 공식으로 증명해 주는 우편이에요. 서면 이의제기를 할 때 많이 써요.', '보내기 전에 같은 내용을 3부 준비해요. 한 부는 내가, 한 부는 우체국이 보관해요.'],
 ['서면 이의제기', '상대방의 요구나 조치에 동의하지 않는다는 뜻과 내가 원하는 것을 글로 남겨 보내는 거예요.', '말로 한 항의는 나중에 증명하기 어려워요. 날짜가 남는 문자·이메일·내용증명으로!'],
 ['분쟁조정', '재판 대신 조정 기관이 양쪽 이야기를 듣고 합의안을 내서 다툼을 끝내는 제도예요. 비용이 들지 않고 빨라요.', '조정이 성립하면 재판상 화해와 같은 효력이 있어요.'],
 ['심사관', '공정위 사무처에서 사건을 조사하고 심사보고서를 써서 위원회에 올리는 사람이에요.', '조사하는 심사관과 판단하는 위원회는 서로 나뉘어 있어요.'],
 ['동의의결', '조사받는 사업자가 스스로 위반 상태를 고치고 피해구제 방안을 내면, 공정위가 이를 받아들여 사건을 끝내는 제도예요.', '피해자가 비교적 빨리 구제받을 수 있는 길이에요.'],
);
for my $k (keys %TERMS) { my %has = map { $_->[0] => 1 } @{ $TERMS{$k} }; push @{ $TERMS{$k} }, grep { !$has{$_->[0]} } @CTERMS }   # 분야 용어에 같은 제목이 있으면 공통 용어는 빼기
my %FAQ   = -e 'tools/faq.pl' ? %{ do './tools/faq.pl' or die "faq.pl: $@ $!" } : ();
# 교육과정 공통 FAQ (사건처리 절차·피해 회복)
my @CFAQ = (
 ['공정위에 신고하면 제 돈도 돌려받을 수 있나요?',
  "공정위의 <b>시정조치·과징금</b>은 위반 행위를 바로잡고 제재하는 것이고, 과징금은 국고로 들어가요. 내 손해를 직접 돌려주지는 않아요.\n\n피해를 회복하려면 <b>분쟁조정</b>(한국공정거래조정원·한국소비자원 등)이나 <b>피해구제</b>를 신청해요. 이 사이트 각 과정의 <b>작성 실습</b>에서 분쟁조정 신청서를 연습해 볼 수 있어요.",
  '공정거래위원회 누리집|https://www.ftc.go.kr'],
 ['신고한 뒤에는 어떤 절차로 처리되나요?',
  "신고가 들어오면 <b>사전 검토</b>를 거쳐 사무처 <b>심사관</b>이 조사(현장·서면·진술조사)하고, 위반이 의심되면 <b>심사보고서</b>를 위원회에 올려요. 위원회(전원회의·소회의)가 심의해 <b>시정조치·과징금·고발, 경고, 무혐의</b> 등으로 의결해요.\n\n자세한 흐름은 <b>공정위 기본 과정</b> 페이지에서 볼 수 있어요.",
  '공정거래위원회 사건처리 안내|https://www.ftc.go.kr'],
);
push @{ $FAQ{$_} }, @CFAQ for keys %FAQ;
require "./tools/lessons.pl"; lesson_merge(\%TERMS, \%FAQ);   # 과목별 용어·질문 보강
sub owncnt { my ($id, $k) = @_; scalar @{ ($k eq 'dict' ? $TERMS{$id} : $FAQ{$id}) // [] } }

require './tools/listpage.pl';   # 카드·목록 틀
# ---------- 전자상거래 자료 (다크패턴·다단계 과정도 일부를 함께 씀) ----------
my @ecVids = (
  vid('osiXW4oLgFM', '2024.03.12', '4:15', '다크패턴', '', '눈속임 상술 \'다크패턴\' 이제 그만!… 소비자 보호를 위해 공정위가 함께합니다', '다크패턴의 주요 유형과 실태조사 결과, 소비자 피해 사례, 법 개정으로 달라지는 점을 정리했어요.'),
  vid('YUady3Ddf6E', '2024.03.22', '0:51', '다크패턴', '', '6가지 다크패턴 행위, 이제 전자상거래법 개정으로 금지됩니다!', '금지되는 다크패턴 6가지를 1분 안에 짧게 알려 줘요.'),
  vid('HN_X91fzvbo', '2023.06.19', '4:36', '다크패턴', '', '다크패턴 이야기 | 공정라디오 5화', '공정위 담당 사무관이 직접 들려주는 다크패턴 이야기예요.'),
  vid('2m1ujWQrSwE', '2023.04.26', '0:59', '다크패턴', '', '소비자 낚는 눈속임 상술 이제 그만! [키득키득 EP.08]', '공정위가 발표한 온라인 다크패턴 소비자 보호 방안을 짧게 소개해요.'),
  vid('x49Q1GABqYo', '2023.05.15', '5:23', '온라인 쇼핑', '', '[전자상거래법 교육 소비자편] 소비자 피해 사례', '온라인으로 산 물건에 문제가 있을 때, 청약철회부터 피해 대응 방법까지 알려 줘요.'),
  vid('2pvzvHwGSuk', '2022.11.02', '2:05', '신고·피해구제', '', '소비자 피해를 입었다면? 신고 가능 여부를 확인하세요!', '어떤 불공정 행위를 신고할 수 있는지 사례로 알아봐요.'),
  vid('2mA2xrQKHeo', '2022.08.11', '1:58', '불법 다단계', '', '공정위 5년차 조사관의 불법 다단계 근절 만화! [어쨌든 출근 2화]', '불법 다단계 피해 예방 3단계: 의심하고, 확인하고, 신고하자!'),
  vid('Sd5PCt0nMCA', '2020.08.19', '1:26', '해외쇼핑', '', '만화로 배우는 공정경쟁 19화 | 해외쇼핑 소비자 피해 사례', '해외 쇼핑몰에서 물건을 살 때 생길 수 있는 피해를 만화로 보여 줘요.'),
  vid('T5G-5_dkgto', '2020.08.18', '1:48', '온라인 쇼핑', '', '만화로 배우는 공정경쟁 18화 | 잘못된 상품 반송, 비용은 누가?', '주문과 다른 상품이 왔을 때 반송비는 누가 내야 하는지 만화로 알려 줘요.'),
);
my @newsE = (
  news('yh7npMVtR6Q', '연합뉴스TV', '2025.12.01', '"꼼수 가격 근절" 쿠팡 등 온라인몰 28개사 자율규약', '쿠팡·네이버 등 28개 온라인몰이 다크패턴을 막는 자율규약을 도입했어요. 공정위가 시행을 발표했어요.'),
  news('pnqzZ53sWVo', 'SBS 8뉴스', '2025.10.23', '"싸네?" 클릭했다가… 배송비만 4만 원, 이제 싹 막는다', '결제 단계에서 붙는 추가 비용, 어려운 해지 등 다크패턴을 막기 위해 공정위가 구체적인 기준을 마련했어요.'),
  news('r_8zF4JuiHg', 'YTN', '2025.05.08', '[팩트추적] "무료라더니 슬쩍 결제" 눈속임 상술 다크패턴', '6가지 다크패턴을 금지한 개정 전자상거래법 시행 뒤에도 눈속임 상술이 여전한지 추적했어요.'),
  news('juzBK3j9wM4', 'KBS 9시 뉴스', '2024.12.02', '"멤버십 중도해지 방해 혐의"… 쿠팡 등에 공정위 제재 절차 착수', '한 달을 채우기 전엔 멤버십 해지가 안 되게 한 쿠팡·네이버·컬리에 공정위가 제재 절차를 시작했어요.'),
  news('kmSRep_jmhs', 'YTN', '2023.11.06', '\'반값\' 알고 보니 눈속임… 온라인 다크패턴 속지 마세요', '표시된 가격보다 실제 결제 금액이 더 비싼 사례 등, 온라인 다크패턴에 속지 않는 방법을 알려 줘요.'),
  news('JzswUwXUHvs', 'YTN', '2023.08.01', '\'슬그머니 유료 전환 안 돼\'… 정부, 다크패턴 가이드라인', '몰래 유료로 바뀌는 결제, 복잡한 해지 등을 바로잡도록 공정위가 자율관리 가이드라인을 내놨어요.'),
);
my $dpCard = cnitem({}, '#1 구독 함정 다크패턴 6가지', '', '무료체험 후 몰래 유료 전환, 결제 직전 추가 요금, 숨은 해지 버튼까지. 2025년부터 금지된 눈속임 설계 6가지와 대처법 (카드 8장)', '../cardnews/dark-pattern/');
my @ecGames = (
  game('', '', '', '진짜일까? 가짜일까?', '광고·문자·중고거래·결제 화면 10개를 보고 안전한지 위험한지 고르는 사기 구별 게임 (약 5분)', 'PC용', '../real-or-fake/pc.html', 0, '모바일용', '../real-or-fake/mobile.html', 1),
  game('', '', '', '함정을 찾아라!', '쇼핑몰·결제·구독 해지·후기·해외직구·숙소 예약 화면 6개에 숨은 함정 25개를 콕 집어내는 숨은그림찾기 게임 (약 7분)', 'PC용', '../find-the-trap/pc.html', 0, '모바일용', '../find-the-trap/mobile.html', 1),
  game('', '', '', '사기 채팅을 막아라!', '중고거래·SNS 공구·택배 문자·고객센터 사칭·판매자 사기, 사기꾼과의 대화 5개에서 안전한 답장을 골라 사기 신호 15개를 막는 채팅 시뮬레이션 (약 8분)', 'PC용', '../chat-defense/pc.html', 0, '모바일용', '../chat-defense/mobile.html', 1),
);
my @ecToons = ( toonitem('ecommerce', '제1화 「한 글자 다른 등불」', '한결국 만물장터 등불 골목에 뜬 ‘오늘만 반값’ 광고. 가짜 가게 ‘은은 등불 상회’와 가짜 안전결제 링크에 맞서 공듀·단비·부엉·윤결이 장터 규약(전자상거래법)으로 해결해요. (40컷 · 약 5분)'),
       toonitem('ecommerce', '제2화 「은호 공방의 첫 주문」', '한지 등을 만드는 은호가 온라인 가게를 열었어요. 판매자 정보 표시부터 3영업일 환급, 거짓 후기를 쓰지 않는 약속까지 따라가요. (8컷 · 세로 스크롤)', 'ecommerce-2') );
my @dpVids = grep { />다크패턴 ·/ } @ecVids;
my ($mlVid) = grep { />불법 다단계 ·/ } @ecVids;
die "ecommerce items" unless @dpVids && $mlVid;

# ---------- 공듀 30초 쇼츠 (shorts/<id>.mp4 가 있으면 동영상 목록 맨 앞에) ----------
my %SHORT = (
 multilevel  => ['가입하려면 물건부터 사라고?', '다단계 판매원 가입비 한도와 등록 업체 확인 방법을 25초로 알려 줘요.'],
 franchise   => ['계약 전에 이 서류 받았나요?', '정보공개서를 받고 14일 숙려기간이 지나야 계약할 수 있어요.'],
 ecommerce   => ['단순 변심도 환불될까?', '온라인 쇼핑 청약철회 7일, 포장을 뜯어도 반품할 수 있는지 25초로 알려 줘요.'],
 advertising => ['그 후기, 광고였다고?', '대가를 이미 받았거나 앞으로 받기로 한 후기라면 첫 줄이나 제목에 광고임을 밝혀야 해요.'],
 subcontract => ['계약서 없이 일부터?', '하도급은 일을 시작하기 전에 서면 계약서, 대금은 받은 날부터 60일 안에!'],
 darkpattern => ['무료 체험, 언제 유료가 됐지?', '무료→유료 전환 동의와 해지 방해 금지, 다크패턴 규제를 25초로 알려 줘요.'],
 installment => ['할부로 산 물건, 취소될까?', '할부계약서를 받은 날부터 7일 안에 서면으로 청약철회할 수 있어요.'],
 "multilevel-2"  => ['권유를 거절했다면, 다음은?', '자료를 챙기고 서면으로 남기는 다단계 피해 대응을 26초로 보여 줘요.'],
 "franchise-2"   => ['가맹 분쟁, 서류부터 모아요', '계약서·영수증을 모아 분쟁조정을 신청하는 흐름을 26초로 보여 줘요.'],
 "ecommerce-2"   => ['파손 상품, 이렇게 대응해요', '사진으로 증거를 남기고 신고·조정을 신청하는 흐름을 26초로 보여 줘요.'],
 "advertising-2" => ['속았다면 화면부터 캡처!', '광고 화면을 캡처하고 공정위에 신고하는 흐름을 26초로 보여 줘요.'],
 "subcontract-2" => ['대금을 못 받았다면?', '세금계산서·납품 증빙을 모아 신고·조정을 신청하는 흐름을 26초로 보여 줘요.'],
 "darkpattern-2" => ['몰래 결제됐다면 캡처 후 해지', '결제·해지 화면을 증거로 남기고 해지·신고하는 흐름을 26초로 보여 줘요.'],
 "installment-2" => ['철회는 내용증명으로!', '7일 안에 서면(내용증명)으로 청약철회하는 흐름을 26초로 보여 줘요.'],
);
my %CSUF = (case=>['주요 분쟁 사례', '실제로 많이 생기는 분쟁과 해결 기준을 26초로 짚어 줘요.'], types=>['주요 법위반 유형', '꼭 기억할 법위반 유형을 26초로 정리해 줘요.'], startup=>['창업 실무', '사업자등록·근로계약·손익 계산 등 개업 전 할 일을 26초로 보여 줘요.'], counsel=>['분쟁 상담', '상담 현장에서 먼저 짚을 점과 조정 연계를 26초로 보여 줘요.'], leader=>['리더 판매원의 책임', '리더 판매원이 하면 안 되는 금지행위를 26초로 알려 줘요.'], design=>['공정한 화면 설계', '해지·선택 화면을 공정하게 만드는 원칙을 26초로 보여 줘요.'], practice=>['신고서·신청서 작성', '어디에 먼저 상담하고 무엇을 신청하는지 26초로 알려 줘요.'],
 senior=>['광고·문자 사기 막기', '택배 문자 속 링크 대신 카드 뒷면 번호로 확인하는 습관을 26초로 보여 줘요.'], teen=>['안전한 중고·굿즈 거래', '따로 보낸 안전결제 링크를 의심하는 법을 26초로 보여 줘요.'], seller=>['온라인 판매자 의무', '반품 환급 기한과 판매자 정보 표시를 26초로 알려 줘요.'],
 numbers=>['가입 전 숫자로 판단하기', '말보다 공개된 숫자로 판단하는 법을 26초로 보여 줘요.'], refuse=>['권유 거절과 피해 구제', '거절하는 말과 14일 청약철회를 26초로 보여 줘요.'], detect=>['신종 수법 판별', '등록 조회와 돈의 흐름으로 가려내는 법을 26초로 보여 줘요.'], comply=>['준법 실무', '업체 실무자가 꼭 지킬 기준을 26초로 알려 줘요.'],
 disclosure=>['정보공개서 실물 읽기', '가맹점 수 변화와 평균 매출부터 보는 법을 26초로 알려 줘요.'], hq=>['가맹본부 준법 실무', '판촉비 동의와 정보공개서 변경 등록을 26초로 알려 줘요.'],
 shop=>['팔리는 광고, 걸리지 않는 광고', '“1위” 표현에 필요한 근거를 26초로 알려 줘요.'], creator=>['광고 표시 제대로 하기', '제품만 받아도 광고 표시가 필요한 까닭을 26초로 보여 줘요.'], agency=>['광고 기획 준법 점검', '후기 이벤트를 기획할 때 지킬 점을 26초로 알려 줘요.'], watch=>['광고 판별 훈련', '표시·근거·가격, 세 가지 확인법을 26초로 보여 줘요.'],
 first=>['하도급 거래 첫걸음', '작업 전 계약서와 대금 60일 기한을 26초로 알려 줘요.'], prime=>['하도급 준법 실무', '기술자료를 요구할 때 필요한 서면을 26초로 알려 줘요.'], selfcheck=>['다크패턴 자율 점검', '총가격 표시와 유료 전환 안내를 26초로 점검해요.'],
 mysangjo=>['내 상조 지키기', '「내 상조 찾아줘」로 가입 내역을 확인하는 법을 26초로 보여 줘요.'], compare=>['가입 전 비교 요령', '결합상품 계약서를 따로 확인하는 법을 26초로 보여 줘요.'], rights=>['할부 권리 행사', '판매점과 카드사 양쪽에 철회를 알리는 법을 26초로 보여 줘요.']);

sub shortblk { my $b = shift; my @c = map { "c-$b-$_" } grep { -e "shorts/c-$b-$_.mp4" } qw(case types practice startup senior teen seller numbers refuse leader comply detect disclosure hq shop creator agency watch first prime selfcheck mysangjo compare rights counsel design);
  for (@c) { my ($k) = /-(\w+)$/; $SHORT{$_} //= $CSUF{$k} }
  join '', map { short1($_, $b) } ($b, "$b-2", @c) }
sub short1 { my ($id, $fld) = @_; my $t = $SHORT{$id}; $t && -e "shorts/$id.mp4" ? shortitem($id, $t, $fld) : '' }

my $T1 = '#7B3FC4'; my $T2 = '#1d9a8a'; my $T3 = '#ED7D31';
my @S = (
 { id=>'multilevel',  nm=>'다단계 판매', ic=>'🔺', law=>'방문판매법',  c1=>'#4c1d95', c2=>'#8b5cf6', rimg=>'r_03.jpg', cimg=>'c_03.png', rcap=>'체크공듀',
   sl=>'고수익 보장? <em>그 말</em>부터 의심!', ds=>'불법 다단계·후원방문판매의 수법을 알고 피해를 막는 방법을 배워요.',
   sh=>'불법 다단계, 후원방문판매, 청약철회', chips=>['#불법다단계','#후원수당','#청약철회','#소비자피해보상보험'],
   bub=>'친구가 권한 부업, 혹시 다단계?',
   c=>{
     toon=>[ toonitem('multilevel', '다단계 판매 편 · 부자 되는 지름길?', '150만 원어치를 사야 판매원이 된다는 친구. 판매원 부담 한도와 불법 유형을 알고, 14일 철회 내용증명과 공제조합 보상 신청까지 따라가요. (24컷)'),
       toonitem('multilevel', '다단계 판매 편 2화 · 수당표의 숫자', '준법담당이 된 도윤이 새 수당표를 계산해 봐요. 수당 한도 35%, 기준 변경 3개월 전 통지, 상품 가격 200만 원을 배워요. (8컷 · 세로 스크롤)', 'multilevel-2') ], game=>[ game('🎲', '#c4b5fd,#4c1d95', 'c_03.png', '꿈사다리 일기 — 다단계 영업 체험 역할 놀이',
                  '다단계 판매원이 되어 1년을 살아 보는 육성 시뮬레이션. 물건 구매, 후원수당, 재고, 사람 관계가 어떻게 바뀌는지 직접 겪어 봐요.',
                  '🎮 게임 시작 (PC·모바일)', 'rpg/', 0),
             game('🔎', '#a5b4fc,#3730a3', 'c_01.png', '다단계 바로알기',
                  '가입 권유를 받았다면? 회사 등록 확인, 후원수당 계산, 청약철회 기간 계산, 사례 퀴즈까지 한 번에 확인하는 교육 웹앱이에요.',
                  '🖥️ PC용', 'guide/pc.html', 0, '📱 모바일용', 'guide/mobile.html', 1),
             game("", "", "", "진짜일까? 가짜일까? — 다단계 편",
                  "부업 권유, 가입 조건, 재고 반품, 후원수당… 상황 10개를 보고 바른 안내인지 위험한 권유인지 골라 봐요.",
                  "PC용", "../quiz-multilevel/pc.html", 0, "모바일용", "../quiz-multilevel/mobile.html", 1) ],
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
     toon=>[ toonitem('franchise', '가맹사업 편 · 오늘만 할인되는 계약', '은퇴 군관 만복의 국밥집 꿈. 정보공개서 14일 숙려, 부풀린 예상매출을 가려내고, 이웃 점주의 분쟁조정과 창업 실무(세법·노동법)까지 배워요. (24컷)'),
       toonitem('franchise', '가맹사업 편 2화 · 본부가 된 국밥집', '가맹점을 내주게 된 장만복. 정보공개서 등록과 14일, 가맹금 예치, 점주 동의까지 본부가 챙길 일을 차례로 배워요. (8컷 · 세로 스크롤)', 'franchise-2') ], game=>[ game('🍗', '#fdba74,#9a3412', 'c_05.png', '가맹점 순이익 키우기',
                  '업종을 골라 가게를 직접 운영해 봐요. 매출에서 로열티·재료비·임대료·배달수수료가 빠지고 남는 진짜 순이익을 체험하는 게임이에요.',
                  '🎮 게임 시작 (PC·모바일)', 'tycoon/', 0),
             game('✅', '#fde68a,#b45309', 'c_04.png', '가맹창업 체크',
                  '창업 준비 단계별 체크리스트와 계산기로 가맹 계약 전 꼭 확인할 것을 하나씩 점검해요.',
                  '🖥️ PC용', 'check/pc.html', 0, '📱 모바일용', 'check/mobile.html', 1),
             game('🧮', '#fed7aa,#c2410c', 'c_01.png', '가맹점 손익계산기 (시제품)',
                  '정보공개서 수치를 넣어 예상 매출, 비용, 손익분기점을 계산해 보는 체험 도구예요.',
                  '🧮 계산해 보기', 'calculator/', 0),
             game("", "", "", "진짜일까? 가짜일까? — 가맹사업 편",
                  "정보공개서, 가맹금, 필수품목, 계약 해지… 창업 전후 상황 10개를 보고 본부의 안내가 바른지 골라 봐요.",
                  "PC용", "../quiz-franchise/pc.html", 0, "모바일용", "../quiz-franchise/mobile.html", 1) ],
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
   sh=>'온라인 쇼핑 사기, 중고거래, 청약철회', series=>'공듀와 호위조사관', chips=>['#청약철회','#안전결제','#중고거래','#사업자정보'],
   c=>{ game=>[@ecGames], toon=>[@ecToons], card=>[$dpCard], video=>[@ecVids], news=>[@newsE] } },
 { id=>'advertising', nm=>'표시광고',   ic=>'📢', law=>'표시광고법',  c1=>'#9f1239', c2=>'#f43f5e', rimg=>'r_01.jpg', cimg=>'c_01.png', rcap=>'공듀',
   sl=>'광고 속 <em>과장·거짓</em>을 가려내요', ds=>'거짓·과장·기만 광고와 뒷광고를 구별하는 똑똑한 소비자가 되어 봐요.',
   sh=>'거짓·과장 광고, 뒷광고 구별하기', chips=>['#거짓과장광고','#기만광고','#뒷광고','#부당비교'],
   bub=>'"최저가 보장" 진짜일까요?',
   c=>{
     toon=>[ toonitem('advertising', '표시광고 편 · 인생템의 비밀', '‘내돈내산’ 후기가 협찬 광고였다면? 부당 광고 4유형을 알고, 화면 녹화로 증거를 남겨 근거 요청·신고·피해구제까지 해 봐요. (24컷)'),
       toonitem('advertising', '표시광고 편 2화 · 하리의 첫 기획', '광고 기획자가 된 하리가 체험단 안내문을 새로 써요. 대가 표시와 게시물 점검, 광고 전 근거 자료까지 배워요. (8컷 · 세로 스크롤)', 'advertising-2') ], game=>[ game('📢', '#fda4af,#9f1239', 'c_01.png', '진짜일까? 가짜일까? — 표시광고 편',
                  '뒷광고, 가짜 할인, 근거 없는 1위… 광고 화면 10개를 보고 문제없는 광고인지 부당한 광고인지 골라 봐요.',
                  '🖥️ PC용', '../quiz-advertising/pc.html', 0, '📱 모바일용', '../quiz-advertising/mobile.html', 1) ], card=>[ cnitem({c1=>'#9f1239',c2=>'#f43f5e',cimg=>'c_01.png'}, '#1 광고 똑똑하게 읽는 법', '광고는 광고라고<br>말해야죠!', '거짓·과장, 기만, 부당 비교 광고와 뒷광고 구별법, 소비자 체크리스트 (카드 7장)', '../cardnews/advertising/') ],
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
 { id=>'subcontract', nm=>'수급사업자',     ic=>'🏗️', law=>'하도급법',    c1=>'#115e59', c2=>'#14b8a6', rimg=>'r_06.jpg', cimg=>'c_06.png', rcap=>'상생공듀',
   sl=>'대금은 <em>제때</em>, 기술은 <em>안전</em>하게', ds=>'원사업자와 수급사업자가 함께 지키는 공정한 하도급 거래를 배워요.',
   sh=>'서면 발급, 대금 지급, 기술 유용 예방', chips=>['#서면발급','#하도급대금','#부당감액','#기술유용'],
   bub=>'약속한 대금, 꼭 받아야죠!',
   c=>{
     toon=>[ toonitem('subcontract', '수급사업자 편 · 계약서는 나중에?', '계약서 없이 시작한 큰 주문, 납품 뒤 단가를 깎자고 한다면? 위탁 내용 확인 요청, 서면 이의제기, 분쟁조정까지. (24컷)'),
       toonitem('subcontract', '수급사업자 편 2화 · 이번엔 내가 맡길 차례', '일을 맡기는 쪽이 된 무쇠. 작업 전 서면, 10일 안 검사, 60일 안 대금까지 좋은 거래의 순서를 배워요. (8컷 · 세로 스크롤)', 'subcontract-2') ], game=>[ game('🏗️', '#5eead4,#115e59', 'c_06.png', '진짜일까? 가짜일까? — 수급사업자 편',
                  '계약서 없는 주문, 늦은 대금, 기술자료 요구… 부품 회사 사장님이 되어 하도급 거래 10개를 판단해 봐요.',
                  '🖥️ PC용', '../quiz-subcontract/pc.html', 0, '📱 모바일용', '../quiz-subcontract/mobile.html', 1) ], card=>[ cnitem({c1=>'#115e59',c2=>'#14b8a6',cimg=>'c_06.png'}, '#1 수급사업자 권리 지키기', '약속한 대금,<br>제때 받고 있나요?', '계약 서면, 60일 내 대금 지급, 부당 감액 금지, 기술자료 보호까지 (카드 7장)', '../cardnews/subcontract/') ],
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
   bub=>'그 버튼, 누르기 전에 잠깐!', c=>{ toon=>[ toonitem('darkpattern', '다크패턴 편 · 무료 체험의 함정', '첫 달 무료라더니 몰래 결제! 숨은 해지·사전 선택 같은 눈속임을 알고, 화면 녹화·해지 요청·환불과 신고까지 따라가요. (24컷)'),
       toonitem('darkpattern', '다크패턴 편 2화 · 해지 단추를 찾아라', '번역 앱을 만든 서진이 화면을 다시 그려요. 총금액 먼저 보여 주기, 유료 전환 동의, 쉬운 해지를 배워요. (8컷 · 세로 스크롤)', 'darkpattern-2') ], game=>[ game('🕳️', '#a5b4fc,#312e81', 'c_02.png', '진짜일까? 가짜일까? — 다크패턴 편',
                  '숨은 갱신, 미리 체크된 칸, 해지 방해… 앱·쇼핑 화면 10개에서 눈속임 설계를 찾아봐요.',
                  '🖥️ PC용', '../quiz-darkpattern/pc.html', 0, '📱 모바일용', '../quiz-darkpattern/mobile.html', 1) ], card=>[$dpCard], video=>[@dpVids], news=>[@newsE] } },
 { id=>'installment', nm=>'할부거래',   ic=>'💳', law=>'할부거래법',  c1=>'#854d0e', c2=>'#eab308', rimg=>'r_04.jpg', cimg=>'c_04.png', rcap=>'직거래공듀',
   sl=>'할부·상조, <em>내 권리</em>부터 알기', ds=>'할부 계약의 철회권·항변권과 상조(선불식 할부) 해약 환급금을 알아봐요.',
   sh=>'할부 철회·항변권, 상조 해약 환급', chips=>['#청약철회','#항변권','#상조','#해약환급금'],
   bub=>'상조 해약하면 돈 돌려받을 수 있어요?',
   c=>{
     toon=>[ toonitem('installment', '할부거래 편 · 할부의 유혹', '12개월 할부로 산 안마의자, 7일 안에 판매자와 카드사에 서면 철회! 항변권과 상조 보상 신청까지 배워요. (24컷)'),
       toonitem('installment', '할부거래 편 2화 · 공짜라던 안마의자', '“상조만 들면 가전이 공짜”? 알고 보니 서류가 두 장. 결합상품의 별도 할부 계약을 가려내고, 상조 14일·할부 7일 철회와 가족과 함께하는 가입 전 비교까지. (8컷 · 세로 스크롤)', 'installment-2') ], game=>[ game('💳', '#fde68a,#854d0e', 'c_04.png', '진짜일까? 가짜일까? — 할부거래 편',
                  '할부 철회, 카드사 항변, 상조 해약 환급… 상황 10개를 보고 업체의 안내가 맞는지 골라 봐요.',
                  '🖥️ PC용', '../quiz-installment/pc.html', 0, '📱 모바일용', '../quiz-installment/mobile.html', 1) ], card=>[ cnitem({c1=>'#854d0e',c2=>'#eab308',cimg=>'c_04.png'}, '#1 할부·상조 내 권리', '해지하면<br>돈 돌려받나요?', '할부 청약철회 7일, 상조 14일, 항변권, 해약환급금과 \'내 상조 찾아줘\' (카드 7장)', '../cardnews/installment/') ],
     video=>[ vid('dy00QqdEhYo','2023.06.18','0:47','제도 변화',$T2,'할부거래법 시행령·시행규칙 등 입법예고','상조업체의 선수금 통지 의무 등 할부거래법 하위 법령 개정 내용을 짧게 알려 줘요.') ],
     news=>[ news('AyhkVndq8wQ','연합뉴스TV','2025.08.10','"가전 무료혜택" 소비자 기만…공정위, 4개 상조 제재','가전제품을 공짜로 주는 것처럼 속여 상조 가입을 권한 업체들이 제재를 받았어요.'),
             news('paZvgMGi73E','MBC','2021.08.22','"복잡한 상조 해약 환급금, 쉽게 확인하세요"','공정위가 만든 상조 예상 해약환급금 계산기를 소개해요.'),
             news('v_Xx_awMqEw','YTN','2021.08.19','\'상조 해약 환급금\' 간편 계산…"곧바로 신고도 가능"','\'내 상조 찾아줘\'에서 환급금을 계산하고, 적게 받으면 바로 신고할 수 있어요.'),
             news('9CqXlniVYcM','KBS','2019.07.21','\'만기 10년 지나야 환급\' 상조상품 피해 주의보','납입이 끝나도 오래 기다려야 전액 환급되는 상조 상품에 주의하라는 보도예요.') ] } },
);
# 카드뉴스 #2 (대응·신고 가이드) 분야별 내용: [증거, 서면, 신고·조정, 조정 기관 짧은 이름, 체크리스트 5, 도움 연락처]
my $C1372 = ['1372', '소비자상담센터<br>상담·피해구제', 'tel:1372'];
my $CFTC  = ['공정위', '위반 행위<br>신고 ↗', 'https://www.ftc.go.kr'];
my $CKOF  = ['조정원', '한국공정거래조정원<br>분쟁조정 ↗', 'https://www.kofair.or.kr'];
our %CN2 = (
 ecommerce => ['상품 페이지·주문서·결제 내역을 <b>날짜가 보이게</b> 캡처하고, 판매자와의 채팅·문자를 지우지 마세요.',
   '받은 날부터 <b>7일</b> 안에 게시판·이메일·내용증명처럼 <b>기록이 남는 방법</b>으로 철회를 알려요.',
   '1372 상담 → 한국소비자원 <b>피해구제</b>, 위반 행위는 <b>공정위 신고</b>, 사기는 <b>경찰</b>에 신고해요.', '소비자원<br>피해구제',
   ['주문·결제 화면 <b>캡처</b>', '철회는 <b>7일 안에 서면</b>으로', '판매자 <b>신원정보</b> 저장', '1372 → <b>소비자원 피해구제</b>', '사기 의심이면 <b>경찰 신고</b>'], [$C1372, $CFTC]],
 multilevel => ['계약서, 구매 영수증, <b>공제번호 문자</b>, 후원수당 내역, 상위판매원과의 대화를 모아 두세요.',
   '소비자는 <b>14일</b>, 판매원 재고는 <b>3개월</b> 안에 <b>내용증명</b>으로 철회를 알려요.',
   '회사가 안 돌려주면 <b>공제조합 소비자피해보상</b>을 신청하고, 불법 영업은 <b>공정위·시도</b>에 신고해요.', '공제조합<br>보상 신청',
   ['<b>공제번호</b> 문자 보관', '물건은 <b>뜯지 말고</b> 보관', '철회는 <b>내용증명</b>으로', '<b>등록 회사</b>인지 공정위에서 조회', '안 되면 <b>공제조합</b> 보상 신청'], [$C1372, ['조합', '직접판매공제조합<br>보상 신청 ↗', 'https://www.macco.or.kr'], ['조합', '특수판매공제조합<br>보상 신청 ↗', 'https://www.kossa.or.kr'], $CFTC]],
 franchise => ['정보공개서·계약서 원본, <b>예상매출액 산정서</b>, 본부 공지·발주 화면, 담당자 문자·녹음을 모아요.',
   '부당한 요구에는 <b>동의하지 않는다</b>는 뜻과 요구사항을 서면으로 보내요. 신고를 이유로 한 <b>보복도 위반</b>이에요.',
   '한국공정거래조정원 <b>가맹 분쟁조정</b>(비용 없음), 법 위반은 <b>공정위 신고</b>로 이어 가요.', '조정원<br>분쟁조정',
   ['본부 연락은 <b>문자·이메일</b>로', '예상 매출은 <b>서면</b>으로 받기', '부당 요구엔 <b>서면 이의제기</b>', '조정원 <b>분쟁조정</b> 신청', '신고를 이유로 한 <b>보복조치</b>도 신고'], [$CKOF, ['가맹', '가맹사업거래 누리집<br>정보공개서 조회 ↗', 'https://franchise.ftc.go.kr'], $CFTC]],
 advertising => ['광고는 금방 지워져요. <b>화면 녹화</b>·캡처에 <b>주소와 날짜</b>, 협찬 표시 위치까지 남겨요.',
   '판매자에게 광고 내용의 <b>근거</b>와 환불을 서면으로 요청해요.',
   '부당 광고는 <b>공정위 신고</b>, 환불은 1372·<b>한국소비자원 피해구제</b>로. 사업자는 고의·과실이 없어도 배상 책임이 있어요.', '소비자원<br>피해구제',
   ['광고 화면 <b>바로 녹화</b>', '<b>협찬 표시</b> 위치 기록', '구매 내역 <b>보관</b>', '근거 요청은 <b>서면</b>으로', '<b>공정위 신고</b> + 소비자원 피해구제'], [$C1372, $CFTC]],
 subcontract => ['발주 문자·이메일, 견적서, <b>납품 확인서</b>, 세금계산서, 단가 인하 요청 기록을 모아요.',
   '계약서가 없으면 위탁 내용 <b>확인 요청</b>을 서면으로! <b>15일</b> 안에 답이 없으면 그대로 위탁한 것으로 추정돼요.',
   '한국공정거래조정원 <b>하도급 분쟁조정</b>, 법 위반은 <b>공정위 신고</b>. 신고를 이유로 거래를 끊으면 <b>보복조치</b>예요.', '조정원<br>분쟁조정',
   ['구두 지시는 <b>문자·메일로 확인</b>', '<b>위탁 내용 확인 요청</b> 보내기', '감액엔 <b>서면 이의제기</b>', '조정원 <b>분쟁조정</b> 신청', '<b>보복조치</b>도 위반이에요'], [$CKOF, $CFTC]],
 darkpattern => ['결제·구독 내역, 가입·해지 과정 <b>화면 녹화</b>, 받지 못한 알림, 고객센터 상담 기록을 남겨요.',
   '앱 안 해지 메뉴와 고객센터에 <b>해지·환불</b>을 글로 요청하고 <b>해지 완료 화면</b>도 캡처해요.',
   '환불은 1372·<b>한국소비자원 피해구제</b>, 다크패턴은 <b>공정위 신고</b>. 앱 마켓 환불 절차도 함께 써요.', '소비자원<br>피해구제',
   ['무료 체험 <b>종료일</b> 달력에', '결제 전 <b>총액·체크 칸</b> 확인', '해지 과정 <b>화면 녹화</b>', '<b>해지 완료</b> 화면 캡처', '1372 + <b>공정위 신고</b>'], [$C1372, $CFTC]],
 installment => ['할부계약서, <b>카드 매출 전표</b>, 행사 전단·설명 녹음, 철회 요청 기록을 모아요.',
   '할부는 <b>7일</b>(상조 14일) 안에 판매자와 <b>카드사 양쪽</b>에 내용증명으로 알려요.',
   '상조 폐업은 <b>공제조합·은행 보상</b> 신청, 피해구제는 <b>한국소비자원</b>, 위반은 <b>공정위·시도</b>에 신고해요.', '소비자원·<br>공제조합',
   ['계약서·카드 전표 <b>보관</b>', '철회는 <b>판매자+카드사</b>에', '항변권은 카드사에 <b>서면</b>으로', '<b>내상조 찾아줘</b>로 가입 확인', '폐업 소식엔 <b>보상 기한</b> 확인'], [$C1372, ['상조', '내 상조 찾아줘<br>가입·보상 조회 ↗', 'https://www.mysangjo.or.kr'], $CFTC]],
);
for my $s (@S) {   # 「대응 미션」 게임 (tools/protocol-game.pl 이 protocol-<분야>/ 를 만듦)
  next unless $s->{c};
  push @{ $s->{c}{game} }, game('🛡️', "$s->{c2},$s->{c1}", $s->{cimg}, "대응 미션 — $s->{nm} 편",
    '피해를 입었다면? 쓸모 있는 증거 4개 고르기 → 서면 대응 → 도움 기관 연결까지, 교육과정 대응 단계를 게임으로 연습해요.',
    '🖥️ PC용', "../protocol-$s->{id}/pc.html", 0, '📱 모바일용', "../protocol-$s->{id}/mobile.html", 1);
}
for my $s (@S) {
  next unless $CN2{$s->{id}} && $s->{c};
  push @{ $s->{c}{card} }, cnitem({c1=>$s->{c1}, c2=>$s->{c2}, cimg=>$s->{cimg}}, '#2 피해를 입었다면 — 대응·신고 가이드', '당했다면<br>이렇게!',
    '증거 모으기 → 서면 이의제기 → 신고·분쟁조정까지, 교육과정 대응 단계를 카드 7장으로 정리했어요.', "../cardnews/$s->{id}-2/");
}
for my $s (@S) {   # 과목별 카드뉴스 목록
  for my $n (grep { lesson_has_card($s->{id}, $_) } lesson_nums($s->{id})) { my $c = $LS{$s->{id}}{s}{$n}{card};
    (my $d = "$c->{sub}") =~ s{<br>}{ }g;
    push @{ $s->{c}{card} }, cnitem({}, '#' . lesson_disp($n) . " $c->{t}", "", $d, "../cardnews/$s->{id}-s$n/") }
}
for my $s (@S) {
  $s->{cnt} //= { map { $_->{k} => scalar(@{ $s->{c}{$_->{k}} // [] }) } @CAT };
  $s->{cnt}{$_} = owncnt($s->{id}, $_) for qw(dict faq);
  $s->{cnt}{kit} = scalar @{ $KIT{$s->{id}} // [] };
}

# ---------- 용어사전 · 자주 묻는 질문 페이지 본문 ----------
sub esc { my $t = shift; $t =~ s/&/&amp;/g; $t =~ s/</&lt;/g; $t =~ s/>/&gt;/g; $t =~ s/"/&quot;/g; $t }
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
    my $h = qq{  <div class="tool"><input id="q" type="search" placeholder="용어나 뜻으로 찾기 (예: 청약철회)" aria-label="용어 검색"><span class="cnt" id="cnt"></span><div class="idx" id="idx" aria-label="첫 글자로 찾기"></div></div>\n  <div class="terms">\n};
    my $ti = 0;
    for (sort { $a->[0] cmp $b->[0] } @t) { my ($w, $d, $tip) = @$_; $ti++;
      $h .= qq{    <article class="term" id="t-$ti" data-k="@{[ esc("$w $d") ]}"><h2>$w</h2><p>$d</p>@{[ $tip ? qq{<p class="tip"><b>공듀 한마디</b>$tip</p>} : '' ]}</article>\n} }
    return $h . qq{  </div>\n  <p class="none" id="none">찾는 용어가 없어요. 다른 말로 검색해 보세요.</p>\n  <p class="note">용어 풀이는 이해를 돕기 위해 쉬운 말로 줄여 쓴 것이에요. 정확한 내용은 법령(국가법령정보센터)과 공정거래위원회 누리집을 확인하세요.</p>\n};
  }
  my @f = @{ $FAQ{$s->{id}} // [] }; return '' unless @f;
  my $h = qq{  <div class="tool"><input id="q" type="search" placeholder="궁금한 내용으로 찾기 (예: 환불)" aria-label="질문 검색"><span class="cnt" id="cnt"></span><button type="button" class="go sub" id="all">모두 펼치기</button></div>\n  <div class="qas">\n};
  my $qi = 0;
  for (@f) { my ($q, $a, @src) = @$_; $qi++;
    my $ap = join '', map { "<p>$_</p>" } split /\n\n/, $a;
    my $sl = join ' · ', map { my ($n, $u) = split /\|/, $_, 2; qq{<a href="$u" target="_blank" rel="noopener">$n ↗</a>} } @src;
    (my $plain = "$q $a") =~ s/<[^>]+>//g;
    $h .= qq{    <details class="qa" id="q-$qi" data-k="@{[ esc($plain) ]}"><summary>$q</summary><div class="ans">$ap<p class="src">출처: $sl</p></div></details>\n} }
  return $h . qq{  </div>\n  <p class="none" id="none">찾는 질문이 없어요. 다른 말로 검색해 보세요.</p>\n  <p class="note">답변은 공정거래위원회와 정부·공공기관 누리집 자료를 바탕으로 정리했어요. 법령과 제도는 바뀔 수 있으니 출처 링크에서 최신 내용을 꼭 확인하세요. 개별 사건은 1372 소비자상담센터나 공정위에 문의하세요.</p>\n};
}

my $FONTS = <<'F';
@font-face{font-family:'Yangjin';src:url('%P%real-or-fake/fonts/Yangjin.ttf') format('truetype');font-display:swap}
@font-face{font-family:'GmarketSans';src:url('%P%real-or-fake/fonts/GmarketSans-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
F
my $FOOT = <<'F';
  <footer class="foot">
    <img src="%P%common/ftc_logo.svg" alt="공정거래위원회" onerror="this.remove()">
    <b>조사교육담당관실</b>
    <a href="%P%officials/" style="font-size:13px;color:inherit;opacity:.7;text-decoration:underline;text-underline-offset:3px">공무원·지자체 담당자 과정</a>
  </footer>
F
sub fill { my ($t, $p) = @_; $t =~ s/%P%/$p/g; $t }
my $KITS = kit_build(\@S, fill($FOOT, '../../'));   # <분야>/kit/*.html + 목록 카드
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
    for my $sid ($s->{id}, "$s->{id}-2") { next unless -e "shorts/$sid.mp4" && $SHORT{$sid};
      my $i = $nshort++;
      $sitems .= qq{    <button class="sc" data-i="$i" style="--c1:$s->{c1}"><img src="shorts/$sid.jpg" alt="" loading="lazy"><span class="pl">▶</span><span class="sn">$s->{ic} $s->{nm}</span><b>$SHORT{$sid}[0]</b></button>\n};
      $sslides .= qq{    <section class="sl" style="--c1:$s->{c1}"><video src="shorts/$sid.mp4" poster="shorts/$sid.jpg" playsinline loop preload="none"></video><div class="cap"><span>$s->{ic} $s->{nm}</span><b>$SHORT{$sid}[0]</b><p>$SHORT{$sid}[1]</p><a href="$s->{id}/videos.html">$s->{nm} 영상 더 보기 →</a></div><button class="snd" aria-label="소리 켜기/끄기">🔇</button></section>\n};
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
  function setMute(){vids().forEach(function(v){v.muted=muted});sl.forEach(function(s){s.querySelector('.snd').innerHTML=muted?'@@MUTE@@':'@@SOUND@@'})}
  function play(i){vids().forEach(function(v,j){if(j!==i){v.pause();sl[j].classList.remove('paused')}});var v=vids()[i];if(!v)return;cur=i;v.muted=muted;if(v.preload!=='auto')v.preload='auto';var p=v.play();if(p&&p.catch)p.catch(function(){muted=true;setMute();v.play().catch(function(){})})}
  sl.forEach(function(s){var t=document.createElement('span');t.className='tap';t.innerHTML='@@PLAY@@';s.appendChild(t);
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
  $shortsJs =~ s/@@(MUTE|SOUND|PLAY)@@/icon_js(lc $1)/ge;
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
  require './tools/home.pl';
  my $html = home_html(S => \@S, fonts => fill($FONTS, ''), foot => fill($FOOT, ''), shortsCss => $shortsCss, sitems => '', nshort => 0, feedHtml => '');   # 쇼츠는 홈에 따로 모으지 않고 각 교육과정 안에서만
  spit('index.html', $html);
}

# ================= 분야 허브 + 목록 페이지 =================
my $nav_all = sub { my $cur = shift;
  join '', map { my $on = $_->{id} eq $cur ? ' class="on"' : ''; qq{<a$on href="../$_->{id}/">$_->{ic} $_->{nm}</a>} } @S };

for my $s (@S) {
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
      <div class="thumb" style="--tg:$c->{g}"><span class="temo">$c->{ic}</span><span class="badge@{[ $n ? '' : ' soon' ]}">$lab</span></div>
      <div class="cbody">
        <h2>$c->{ic} $c->{n}</h2>
        <p>$desc</p>
        <span class="go">@{[ $n ? $c->{go} : '⏳ 준비 중이에요' ]}</span>
      </div>
    </a>
C
  }
  my $chips = join '', map { "<span>$_</span>" } @{ $s->{chips} };
  my $h = $main::HERO{$id} // ['공듀', 19, '', '', '', $s->{nm}, $s->{ds}];
  my ($epn) = grep { $main::EP[$_] eq $id } 0 .. $#main::EP; my $ep = sprintf 'EP.%02d', ($epn // 0) + 1;
  my $epnav = join '', map { my $x = $main::EP[$_]; my ($t) = grep { $_->{id} eq $x } @S; my $on = $x eq $id ? ' class="on"' : '';
    $t ? sprintf(qq{<a$on href="../%s/"><b>EP.%02d</b> %s</a>}, $x, $_ + 1, $t->{nm}) : '' } 0 .. $#main::EP;
  require "./tools/hub.pl";
  my $hub = hub_html(s => $s, S => \@S, fonts => fill($FONTS, "../"), foot => fill($FOOT, "../"));
  spit("$id/index.html", $hub);

  spit("$id/learn.html", lesson_index($s, fill($FOOT, "../")));
  spit("$id/learn-$_.html", lesson_page($s, $_, \%TERMS, \%FAQ, fill($FOOT, "../"))) for lesson_nums($id);
  spit("$id/learn-6.html", lesson_retired($s, fill($FOOT, "../")));   # 옛 6과목(법적 대응) 주소 → ⑤ 신고·조정 실습으로 안내

  # ---- 목록 페이지 ----
  listpage($s, $_, $chips) for @CAT;
}

sub listpage {
  my ($s, $c) = @_; my $k = $c->{k};
  my $items = ($k eq 'kit' ? $KITS->{$s->{id}} : $s->{c}{$k}) // [];
  spit("$s->{id}/$c->{f}.html", list_html(s => $s, f => $c->{f}, items => $items, shorts => $k eq 'video' ? shortblk($s->{id}) : '',
    extra => ($k eq 'toon' && $s->{id} eq 'ecommerce') ? ecom_toon_extra() : '',
    foot => fill($FOOT, '../'), $c->{own} ? (own => ownbody($s, $c), js => $OWNJS) : ()));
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
.skip{position:absolute;left:8px;top:-80px;z-index:99;background:#fff;color:#1F3864;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700}
.skip:focus{top:8px}
.card:focus-visible,.nav:focus-visible{outline:3px solid #005FCC;outline-offset:3px}
X
$CSS =~ s{url\(\.\./\.\./real-or-fake/assets/bg_title\.webp\)}{url(../../real-or-fake/assets/bg_title.webp)};

my %CN = (
 multilevel => { t=>'불법 다단계 구별법', hd=>'공듀 카드뉴스 · 다단계 판매',
   cover=>['🔺 다단계 판매 #1', '부업이라더니<br><span>물건부터 사라고?!</span>', '합법 다단계와 불법 피라미드,<br>가입 전에 이것만은 확인하세요', 'c_03.png'],
   def=>['다단계 판매가 뭐예요?', '판매원이 판매원을 모집해<br>3단계 이상 이어지는 판매', '합법 다단계는 <em>공정위 또는 시·도에 등록</em>하고 <em>소비자피해보상보험</em>에 가입해야 해요.',
         ['등록 업체?','피해보상보험?','가입비 1만원 이하','청약철회 가능'], 'c_main.png'],
   pts=>[ ['확인 ① 등록·보험', '등록 안 된 업체는<br>불법 다단계!', [['🔎','공정위 누리집<br>업체 조회'],['📄','등록증<br>확인'],['🛡️','피해보상<br>보험 확인']], '공정위 누리집의 <b>다단계판매사업자 정보</b>에서 등록·보험 가입 여부를 꼭 조회하세요.', 'c_03.png'],
          ['확인 ② 가입 조건', '가입하려면 물건부터<br>사라고 한다면?', [['💰','가입비·교육비'],['📦','물건 사재기'],['🏦','대출 권유','bad']], '가입비는 <b>1만 원</b>까지, 교육비·물품 등 부담은 모두 합쳐 <b>연 5만 원</b>을 넘으면 안 돼요.', 'c_02.png'],
          ['확인 ③ 수당·환불', '"월 천만 원 보장"은<br>거짓말일 가능성 커요', [['📈','고수익<br>보장','bad'],['➜',''],['⚖️','후원수당은<br>판매원 공급가<br>합계의 35% 이내']], '산 물건은 소비자는 <b>14일</b>, 판매원은 <b>3개월</b> 안에 청약철회할 수 있어요.', 'c_04.png'] ],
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
          ['주의 ③ 뒷광고', '돈 받고 쓴 후기,<br>표시 안 하면 위반!', [['📱','SNS 후기'],['➜',''],['🏷️','"광고"·"협찬"<br>맨 앞에 표시']], '대가를 이미 받았거나 앞으로 받기로 한 추천·후기는 <b>제목이나 첫 부분</b>에 경제적 이해관계를 밝혀야 해요.', 'c_04.png'] ],
   chk=>['<b>"광고"·"협찬"</b> 표시 있는지 보기', '<b>1위·최저가</b> 근거 확인하기', '<b>작은 글씨</b> 조건까지 읽기', '할인 전 <b>원래 가격</b> 비교하기', '후기 <b>한두 개</b>만 믿지 않기'],
   calls=>[['1372','소비자상담센터<br>상담·피해구제','tel:1372'],['공정위','부당 광고<br>신고 ↗','https://www.ftc.go.kr']] },
 subcontract => { t=>'수급사업자 권리 지키기', hd=>'공듀 카드뉴스 · 수급사업자',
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

for my $s (@S) { my $d = $CN{$s->{id}} or next; cnpage($s, $d, "cardnews/$s->{id}", 1) }
for my $s (@S) { for my $n (lesson_nums($s->{id})) { my $d = lesson_card($s, $n, $CN2{$s->{id}}[5]) or next; cnpage($s, $d, "cardnews/$s->{id}-s$n", lesson_disp($n) . '과목') } }
for my $s (@S) { my $d = cn2($s) or next; cnpage($s, $d, "cardnews/$s->{id}-2", 2) }

# 카드뉴스 #2 — 교육과정 4~6과목(대응 프로토콜 → 신고·분쟁조정 → 법적 대응)을 7장으로
sub cn2 {
  my $s = shift; my $x = $CN2{$s->{id}} or return;
  my ($ev, $obj, $rep, $med, $chk, $calls) = @$x;
  return { t => '피해를 입었다면 — 대응·신고 가이드', hd => "공듀 카드뉴스 · $s->{nm} #2",
    cover => ["🛡️ $s->{nm} #2", '당했다면<br><span>이렇게!</span>', '증거 → 서면 → 신고·조정<br>3단계 대응법', $s->{cimg}],
    def => ['대응 3단계', '기록하고, 알리고,<br>도움받기', '말로 다투면 남는 게 없어요. <em>증거</em>를 모으고 <em>서면</em>으로 알린 뒤 <em>신고·조정</em>으로 이어 가요.',
            ['증거 모으기', '서면 이의제기', '신고', '분쟁조정'], 'c_main.png'],
    pts => [ ['1단계 · 증거', '사라지기 전에<br>모아 두기', [['📸','화면<br>캡처'],['🧾','계약서<br>영수증'],['💬','대화<br>기록']], $ev, 'c_02.png'],
             ['2단계 · 서면', '말 대신<br>날짜 남는 글로', [['✍️','요구사항<br>적기'],['➜',''],['📮','내용증명<br>보내기']], $obj, 'c_03.png'],
             ['3단계 · 신고·조정', '혼자 말고<br>기관과 함께', [['⚖️','공정위<br>신고'],['🤝',$med],['📞','1372<br>상담']], $rep, 'c_01.png'] ],
    chk => $chk,
    calls => [ @$calls, ['실습', '신고서·조정 신청서<br>직접 써 보기', "../../$s->{id}/practice.html"] ] };
}

sub cnpage {
  my ($s, $d, $dir, $no) = @_;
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
  push @cards, qq{    <section class="card c8">\n      @{[ $hd->() ]}\n      <span class="kicker">도움이 필요하면</span>\n      <h2>혼자 고민하지 말고<br>바로 도움 받기!</h2>\n      <div class="calls">$ca</div>\n      <div class="photo" style="background-image:url(${P}r_main.jpg)"></div>\n      <p class="end">공정위 교육 · 공듀<br>공정거래위원회 조사교육담당관실</p>\n    </section>\n};
  my $cards = join "\n", @cards;
  mkdirp($dir);
  spit("$dir/index.html", <<"H");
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
<a class="skip" href="#track">본문 바로가기</a>
<div class="top"><a href="../../$s->{id}/cardnews.html">← 카드뉴스 목록</a><span>공듀 카드뉴스 · $s->{nm} @{[ $no =~ m{과목} ? $no : "#$no" ]}</span></div>

<div class="viewer">
  <button class="nav prev" aria-label="이전 카드">‹</button>
  <main class="track" id="track">

$cards
  </main>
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

# 옛 6과목(법적 대응) 페이지 자리 — ⑤ 신고·조정 실습(learn-5.html)으로 자연스럽게 안내
sub lesson_retired { my ($s, $foot) = @_; my $id = $s->{id}; my $nm = $s->{nm};
  return <<"R";
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=learn-5.html">
<link rel="canonical" href="learn-5.html">
<title>과목 안내가 바뀌었어요 — $nm · 저울의 품격</title>
<style>
body{margin:0;background:#F7F5F0;color:#172333;font-family:"Malgun Gothic",sans-serif;line-height:1.7;display:grid;place-items:center;min-height:100vh;padding:24px}
main{max-width:560px;background:#fff;border:1px solid #D8D2C7;border-radius:12px;padding:28px}
h1{font-size:22px;margin:0 0 8px;color:#1F3864}
a{color:#1F3864;font-weight:700}
a:focus-visible{outline:2px solid #005FCC;outline-offset:3px}
</style>
</head>
<body>
<main id="main">
<h1>$nm 과정은 다섯 단계 흐름으로 바뀌었어요</h1>
<p>이 과목(법적 대응)은 교육과정에서 빠졌어요. 이어서 <b>⑤ 신고·조정 실습</b> 과목으로 안내할게요.</p>
<p><a href="learn-5.html">⑤ 신고·조정 실습으로 바로 가기 →</a></p>
</main>
<script>location.replace('learn-5.html');</script>
</body>
</html>
R
}

# ================= 정적 통합검색 (비춤경 찾기) — search-index.json + search.html =================
{
  require JSON::PP; require Encode;
  my $dec = sub { my $x = shift; return '' unless defined $x; return $x if utf8::is_utf8($x); return Encode::decode('UTF-8', $x) };
  my $strip = sub { my $t = shift // ''; $t =~ s{https?://\S+}{ }g; $t =~ s/ \| / /g; $t =~ s/<br\s*\/?>|\n/ /g; $t =~ s/<[^>]+>//g; $t =~ s/&nbsp;/ /g; $t =~ s/&amp;/&/g; $t =~ s/&lt;/</g; $t =~ s/&gt;/>/g; $t =~ s/&quot;/"/g; $t =~ s/\s+/ /g; $t =~ s/^\s+|\s+$//g; return $t };
  my %CU = %{ do './tools/curriculum.pl' or die "curriculum: $@ $!" };
  my @idx;
  my ($nL, $nT, $nF) = (0, 0, 0);
  my $K_L = "\x{acfc}\x{baa9}"; my $K_T = "\x{c6a9}\x{c5b4}"; my $K_F = 'FAQ';
  my $LBL_L = "\x{acfc}\x{baa9}";
  for my $s (@S) { my $id = $s->{id};
    for my $n (lesson_nums($id)) { my $mod = lesson_mod($id, $n); my $x = $LS{$id}{s}{$n} or next; my $dn = lesson_disp($n);
      my @tx = ($mod->{d}, @{ $mod->{p} || [] }, @{ $x->{t} || [] });
      push @tx, map { (split /\|/, $_, 3)[1] } @{ $x->{ox} || [] };
      push @tx, map { (split /\|/, $_, 3)[1] } @{ $x->{sit} || [] };
      push @tx, @{ $x->{seq} || [] };
      push @tx, lesson_story_text($id, $n);   # 표준 차시 본문(전자상거래 8과목)도 검색에 포함
      push @idx, { k => $K_L, t => "${dn}" . $K_L . " \x{b7} " . $dec->($mod->{t}), c => $dec->($s->{nm}), u => "$id/learn-$n.html", d => $dec->($strip->(join(' ', grep { defined } @tx))) };
      $nL++;
    }
    my @tt = sort { $a->[0] cmp $b->[0] } @{ $TERMS{$id} // [] }; my $ti = 0;
    for my $e (@tt) { $ti++;
      push @idx, { k => $K_T, t => $dec->($e->[0]), c => $dec->($s->{nm}), u => "$id/terms.html#t-$ti", d => $dec->($strip->("$e->[1] $e->[2]")) };
      $nT++;
    }
    my @ff = @{ $FAQ{$id} // [] }; my $qi = 0;
    for my $e (@ff) { $qi++;
      push @idx, { k => $K_F, t => $dec->($strip->($e->[0])), c => $dec->($s->{nm}), u => "$id/faq.html#q-$qi", d => $dec->($strip->(join(' ', @{$e}[1 .. $#$e]))) };
      $nF++;
    }
  }
  open my $jh, '>:raw', 'search-index.json' or die "search-index.json: $!";
  print $jh JSON::PP->new->utf8->canonical->encode({ v => 1, n => scalar(@idx), counts => { $K_L => $nL, $K_T => $nT, $K_F => $nF }, items => \@idx });
  close $jh; print "wrote search-index.json ($nL lessons, $nT terms, $nF faq)\n";
  open my $sh, '>:raw', 'search.html' or die "search.html: $!";
  print $sh search_html(); close $sh; print "wrote search.html\n";
}
sub search_html {
  my $SH = <<'HTML';
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#F7F5F0">
<title>비춤경 찾기(통합검색) — 저울의 품격</title>
<meta name="description" content="저울의 품격 통합검색. 61개 과목과 용어사전, 자주 묻는 질문을 상황 문장으로 찾아보세요.">
<link rel="stylesheet" href="common/list.css?v=@@LISTV@@">
<style>
.srch-hero{padding-top:32px}
.srch-hero h1{font-size:clamp(30px,4vw,44px)}
.srch-hero p{color:var(--ink2);max-width:760px}
.box{margin-top:24px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px}
.box label{display:block;font-weight:700;margin-bottom:8px}
.box input{width:100%;min-height:52px;font:inherit;font-size:18px;padding:10px 14px;border:2px solid var(--jok);border-radius:10px;background:#fff;color:var(--ink)}
.filters{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.filters button{font:inherit;font-size:15px;min-height:44px;padding:0 14px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--jok);cursor:pointer}
.filters button[aria-pressed="true"]{background:var(--jok);color:#fff;border-color:var(--jok)}
.cnt{margin-top:10px;color:var(--ink2);font-size:15px}
.hits{list-style:none;margin:20px 0 0;padding:0;display:grid;gap:12px}
.hits li{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 20px}
.hits .meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:14px;color:var(--ink2)}
.hits .kind{background:var(--jok);color:#fff;border-radius:99px;padding:2px 10px;font-size:13px}
.hits a{font-family:'MaruBuri',serif;font-weight:700;font-size:19px;color:var(--ink);text-decoration:none;display:inline-block;margin:6px 0}
.hits a:hover{text-decoration:underline;text-underline-offset:4px}
.hits p{margin:0;color:var(--ink2);font-size:16px}
.hits mark{background:#FFE9A8;color:inherit;padding:0 1px}
.empty{color:var(--ink2);margin-top:20px}
.note{margin-top:28px;color:var(--ink2);font-size:15px}
</style>
</head>
<body>
<a class="skip" href="#main">본문 바로가기</a>
<nav class="bar" aria-label="주 메뉴"><a class="brand" href="./">저울<em>의</em> 품격</a><a class="srch" href="index.html#cast">만물장터(교육과정)</a><a class="call" href="tel:1372">일삼칠이 신문고 · 1372 상담</a></nav>
<nav class="crumb wrap" aria-label="현재 위치"><ol><li><a href="./">홈</a></li><li aria-current="page">비춤경 찾기</li></ol></nav>
<main id="main">
<header class="head wrap srch-hero">
  <h1>비춤경 찾기 <small style="font-size:.55em;font-weight:400;color:var(--jok)">(통합검색)</small></h1>
  <p>61개 과목과 용어사전, 자주 묻는 질문(FAQ)을 한 번에 찾아요. 상황 문장으로 검색하거나, 세계관 이름(만물장터·일삼칠이 신문고·비춤경)과 현실 용어(교육과정·1372 상담·환불) 모두로 찾을 수 있어요.</p>
</header>
<section class="wrap list" style="padding-bottom:56px">
  <div class="box">
    <label for="q">찾고 싶은 말이나 상황을 적어 보세요</label>
    <input id="q" type="search" placeholder="예: 환불 거절, 가맹 계약 전 서류, 포장 뜯었는데 반품" autocomplete="off">
    <div class="filters" id="filters" role="group" aria-label="자료 종류 고르기">
      <button type="button" data-k="" aria-pressed="true">전체 <span id="cAll"></span></button>
      <button type="button" data-k="과목" aria-pressed="false">과목 <span id="cL"></span></button>
      <button type="button" data-k="용어" aria-pressed="false">용어사전 <span id="cT"></span></button>
      <button type="button" data-k="FAQ" aria-pressed="false">FAQ <span id="cF"></span></button>
    </div>
    <div class="cnt" id="cnt" role="status" aria-live="polite">색인을 불러오는 중이에요…</div>
  </div>
  <ul class="hits" id="hits"></ul>
  <p class="empty" id="empty" hidden>찾는 내용이 없어요. 다른 말로 다시 찾아보거나, 아래 교육과정에서 골라 보세요.</p>
  <p class="note">검색 결과는 이 사이트에 실린 과목·용어·질문만 대상으로 해요. 자세한 법령은 국가법령정보센터와 공정거래위원회 누리집에서 확인하세요.</p>
  <p class="next"><a class="go sub" href="index.html#cast">만물장터 교육과정으로 돌아가기</a></p>
</section>
</main>
<footer class="foot">
  <img src="common/ftc_logo.svg" alt="공정거래위원회" onerror="this.remove()">
  <b>조사교육담당관실</b>
</footer>
<script>
(function(){
  var idx=null, items=[], kind='', q='', E=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var inp=document.getElementById('q'), hits=document.getElementById('hits'), cnt=document.getElementById('cnt'), empty=document.getElementById('empty'), fb=document.getElementById('filters');
  var norm=function(s){return String(s).toLowerCase().replace(/\s+/g,'')};
  var hay=function(it){return norm(it.k+' '+it.t+' '+it.c+' '+it.d)};
  function mark(text,toks){ var out=E(text); if(!toks.length) return out;
    toks.forEach(function(t){ if(!t) return; out=out.split(E(t)).join('<mark>'+E(t)+'</mark>'); });
    return out; }
  function run(){
    q=(inp.value||'').trim(); var qq=q; [['만물장터','교육과정'],['일삼칠이 신문고','1372 상담'],['일삼칠이신문고','1372'],['비춤경','통합검색'],['장터 규약','법령'],['공정청','공정위']].forEach(function(p){ qq=qq.split(p[0]).join(p[1]); }); var toks=qq?qq.split(/\s+/).filter(Boolean):[]; var nt=toks.map(norm);
    var list=items.filter(function(it){ if(kind&&it.k!==kind) return false; if(!nt.length) return false; var h=hay(it); return nt.every(function(t){return h.indexOf(t)>=0}); });
    list=list.slice(0,80);
    hits.innerHTML=list.map(function(it){
      var d=it.d.length>150?it.d.slice(0,150)+'…':it.d;
      return '<li><div class="meta"><span class="kind">'+E(it.k)+'</span><span>'+E(it.c)+'</span></div><a href="'+E(it.u)+'">'+mark(it.t,toks)+'</a><p>'+mark(d,toks)+'</p></li>';
    }).join('');
    if(!q){ cnt.textContent='과목 '+idx.counts['과목']+'개 · 용어 '+idx.counts['용어']+'개 · FAQ '+idx.counts['FAQ']+'개를 찾아볼 수 있어요. 검색어를 입력해 보세요.'; empty.hidden=true; return; }
    cnt.textContent=(kind?kind+' 안에서 ':'')+'“'+q+'” 검색 결과 '+list.length+'건'+(list.length>=80?' (앞 80건만 보여요)':'');
    empty.hidden=list.length>0;
  }
  function load(){
    fetch('search-index.json').then(function(r){return r.json()}).then(function(d){ idx=d; items=d.items||[];
      document.getElementById('cAll').textContent=d.counts['과목']+d.counts['용어']+d.counts['FAQ'];
      document.getElementById('cL').textContent=d.counts['과목']; document.getElementById('cT').textContent=d.counts['용어']; document.getElementById('cF').textContent=d.counts['FAQ'];
      var m=location.search.match(/[?&]q=([^&]*)/); if(m){ inp.value=decodeURIComponent(m[1].replace(/\+/g,' ')); }
      run();
    }).catch(function(){ cnt.textContent='색인을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'; });
  }
  for(var i=0;i<fb.children.length;i++){ fb.children[i].onclick=function(){ kind=this.dataset.k; for(var j=0;j<fb.children.length;j++) fb.children[j].setAttribute('aria-pressed',String(fb.children[j]===this)); run(); }; }
  inp.addEventListener('input',run);
  load();
})();
</script>
</body>
</html>
HTML
  my $lv = $main::LISTV || "a3"; $SH =~ s/\@\@LISTV\@\@/$lv/;
  return $SH;
}
