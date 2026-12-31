#!/usr/bin/perl
# 「저울의 품격」 신고서·분쟁조정 신청서 작성 실습 페이지 — <분야>/practice.html
#   공정위 대외교육 커리큘럼의 '대응 프로토콜(서면이의제기)', '신고서 및 분쟁조정 신청서 작성 요령(실습)',
#   지자체 과정의 '서면자료요구 실습'을 한 화면에서 연습. 입력 내용은 브라우저에만 저장(전송 없음).
#   실행: github 폴더에서  perl tools/practice.pl
use strict; use warnings;
require './tools/listpage.pl';
sub spit { my ($f, $s) = @_; open my $h, '>:raw', $f or die "$f: $!"; print $h $s; close $h; print "wrote $f\n" }

my $CONS = ['한국소비자원 피해구제', 'https://www.kca.go.kr'];
my $FTCR = ['공정위 신고(온라인 민원)', 'https://www.ftc.go.kr'];
my $KOF  = ['한국공정거래조정원 분쟁조정', 'https://www.kofair.or.kr'];

# me 나, you 상대, deal 거래 예시, viol 위반 유형, ev 증거, want 요구 예시, med [조정 기관], local 지자체 과정 여부
my @P = (
 { id=>'ecommerce', nm=>'전자상거래', law=>'전자상거래법', c1=>'#1e3a8a', c2=>'#3b82f6', me=>'소비자', you=>'판매자(통신판매업자)',
   deal=>'온라인 쇼핑몰에서 산 무선 이어폰', amt=>'159,000',
   story=>"2026. 11. 3. 쇼핑몰에서 무선 이어폰을 주문해 11. 5. 받음.\n11. 7. 게시판과 이메일로 청약철회를 요청했으나 \"포장 개봉 시 반품 불가\"라며 거절함.\n포장은 내용 확인을 위해 뜯었을 뿐 사용하지 않았음.",
   viol=>['청약철회 방해·거부','환급 지연(3영업일 초과)','거짓·과장 또는 기만적 유인','신원정보·거래조건 미표시','동의 없는 유료 전환·결제'],
   ev=>['상품 페이지·주문서 캡처','결제 내역(카드 전표)','판매자와의 채팅·문자·이메일','배송 송장','받은 상품 사진'],
   want=>'청약철회를 받아들이고 결제대금 159,000원을 환급해 주십시오.',
   med=>[$CONS, ['전자문서·전자거래분쟁조정위원회', 'https://www.ecmc.or.kr']], local=>1 },
 { id=>'multilevel', nm=>'다단계 판매', law=>'방문판매법', c1=>'#4c1d95', c2=>'#8b5cf6', me=>'소비자(판매원)', you=>'다단계판매업자',
   deal=>'판매원 가입 때 산 화장품 세트', amt=>'1,500,000',
   story=>"2026. 10. 20. 지인 권유로 판매원 등록을 하면서 \"세트를 사야 등록된다\"는 말에 150만 원 상당 화장품을 구입함.\n제품은 뜯지 않고 그대로 보관 중임.\n11. 2. 회사에 재고 철회를 요청했으나 답이 없음.",
   viol=>['등록 조건으로 연 5만 원 초과 부담 부과','청약철회 방해·거부','하위판매원 모집 의무 부과','후원수당 거짓·과장 안내','미등록 다단계 영업'],
   ev=>['계약서·판매원 등록 확인서','구매 영수증과 공제번호 문자','후원수당 지급 내역','상위판매원과의 메시지·녹음','보관 중인 제품 사진'],
   want=>'청약철회를 받아들이고 구입대금 1,500,000원을 환급해 주십시오.',
   med=>[['직접판매공제조합 소비자피해보상', 'https://www.macco.or.kr'], ['한국특수판매공제조합', 'https://www.kossa.or.kr'], $CONS], local=>1 },
 { id=>'franchise', nm=>'가맹사업', law=>'가맹사업법', c1=>'#9a3412', c2=>'#f97316', me=>'가맹점사업자', you=>'가맹본부',
   deal=>'국밥 프랜차이즈 가맹계약', amt=>'30,000,000',
   story=>"2026. 3. 2. 가맹계약을 맺음. 상담 때 \"월 순이익 천만 원\"이라는 예상 매출을 말로만 들었고 서면은 받지 못함.\n정보공개서는 계약 당일에 받음.\n개업 후 6개월 평균 매출이 안내의 40% 수준임.",
   viol=>['허위·과장 정보 제공','정보공개서 제공 후 14일 전 계약·가맹금 수령','영업지역 침해','필수품목 강제·부당한 비용 전가','부당한 계약 해지·보복조치'],
   ev=>['정보공개서·가맹계약서 원본','예상매출액 산정서(받은 경우)','본부 공지·발주 시스템 화면','담당자 문자·이메일·녹음','실제 매출 자료(POS·세금계산서)'],
   want=>'허위·과장 정보 제공으로 입은 손해를 배상하고 가맹금을 반환해 주십시오.',
   med=>[['한국공정거래조정원 가맹사업거래분쟁조정협의회', 'https://www.kofair.or.kr']] },
 { id=>'advertising', nm=>'표시광고', law=>'표시광고법', c1=>'#9f1239', c2=>'#f43f5e', me=>'소비자', you=>'광고 사업자',
   deal=>'SNS 후기를 보고 산 미백 크림', amt=>'89,000',
   story=>"2026. 11. 10. 크리에이터의 \"내 돈 내산 인생템\" 영상을 보고 크림을 구입함.\n이후 영상 설명란 맨 끝에 '업체로부터 광고비를 받았다'는 문구가 숨겨져 있음을 확인함.\n광고에서 말한 '2주 만에 미백 효과'의 근거 자료도 찾을 수 없음. 화면에는 '정가 20만 원 → 89,000원'이라며 실제로 판매한 적 없는 가격을 할인 기준으로 표시함.",
   viol=>['거짓·과장 광고','기만적 광고(중요 사실 은폐·뒷광고)','부당한 비교 광고','비방 광고'],
   ev=>['광고 화면 캡처·영상 녹화(주소·날짜 포함)','협찬 표시 위치 캡처','구매 내역','받은 상품 사진'],
   want=>'광고 내용의 근거를 제시하고, 근거가 없다면 구입대금 89,000원을 환급해 주십시오.',
   med=>[$CONS] },
 { id=>'subcontract', nm=>'수급사업자', law=>'하도급법', c1=>'#115e59', c2=>'#14b8a6', me=>'수급사업자', you=>'원사업자',
   deal=>'자동차 부품 2,000개 제조 위탁', amt=>'48,000,000',
   story=>"2026. 8. 1. 전화로 부품 2,000개 제조를 위탁받고 계약서 없이 작업을 시작함.\n9. 15. 전량 납품했으나 9. 30. \"단가를 10% 깎자\"는 이메일을 받음.\n10. 31. 현재 대금을 받지 못함.",
   viol=>['서면 미발급(작업 전 계약서 미교부)','부당한 하도급대금 결정·감액','부당 반품·위탁 취소','대금·지연이자 미지급(60일 초과)','기술자료 요구·유용','보복조치'],
   ev=>['발주 문자·이메일, 견적서','납품 확인서·거래명세서','세금계산서','단가 인하 요청 이메일·회의록','통화 녹음'],
   want=>'감액 없이 하도급대금 48,000,000원과 지연이자를 지급해 주십시오.',
   med=>[['한국공정거래조정원 하도급분쟁조정협의회', 'https://www.kofair.or.kr']] },
 { id=>'darkpattern', nm=>'다크패턴', law=>'전자상거래법', c1=>'#3730a3', c2=>'#8b5cf6', me=>'소비자', you=>'온라인 사업자',
   deal=>'영상 구독 서비스 무료 체험', amt=>'13,900',
   story=>"2026. 10. 1. '첫 달 무료' 체험에 가입함.\n유료 전환 안내 알림을 받지 못했는데 11. 1. 13,900원이 결제됨.\n해지 메뉴는 ‘설정 → 개인정보수정’ 안에 숨겨져 있었고, 해지할 때 가입에는 없던 본인인증을 새로 요구하며 설문에 답하지 않으면 넘어가지 못하게 함. 해지 버튼을 누를 때마다 할인 팝업도 반복됨.",
   viol=>['숨은 갱신(알림·동의 없는 유료 전환)','순차공개 가격책정(총액 숨기기)','특정 옵션 사전 선택','잘못된 계층구조','취소·탈퇴 방해','반복 간섭'],
   ev=>['결제·구독 내역','가입·해지 화면 녹화','받은(받지 못한) 알림 문자·이메일','고객센터 상담 기록'],
   want=>'동의 없이 결제된 13,900원을 환급하고 구독을 해지해 주십시오.',
   med=>[$CONS] },
 { id=>'installment', nm=>'할부거래', law=>'할부거래법', c1=>'#854d0e', c2=>'#eab308', me=>'소비자', you=>'할부거래업자(판매자)',
   deal=>'체험 행사에서 12개월 할부로 산 안마의자', amt=>'3,600,000',
   story=>"2026. 11. 20. 동네 체험 행사장에서 안마의자를 12개월 할부(신용카드)로 계약함.\n11. 24. 가족과 상의 후 철회하려고 전화했으나 \"설치하면 철회 불가\"라며 거절함.\n아직 설치 전임.",
   viol=>['계약서 미교부·중요 사항 누락','청약철회 방해·거부','항변권 행사 방해','상조 선수금 미보전·해약환급금 지연','미등록 선불식 할부(상조) 영업'],
   ev=>['할부계약서','카드 매출 전표','판매 당시 전단·설명 녹음','철회 요청 기록(문자·통화 내역)'],
   want=>'청약철회를 받아들이고 카드 결제를 취소해 주십시오.',
   med=>[$CONS, ['내상조 찾아줘(상조 가입 확인·보상)', 'https://www.mysangjo.or.kr']], local=>1 },
);

for my $job ((map { [$_, 0] } @P), [$P[0], 1]) { my ($p, $off) = @$job;
  my $id = $p->{id};
  my $esc = sub { my $s = shift; $s =~ s/&/&amp;/g; $s =~ s/</&lt;/g; $s =~ s/>/&gt;/g; $s =~ s/"/&quot;/g; $s };
  my $viol = join '', map { qq{<label><input type="checkbox" name="viol" value="@{[ $esc->($_) ]}"> $_</label>} } @{ $p->{viol} };
  my $ev   = join '', map { qq{<label><input type="checkbox" name="ev" value="@{[ $esc->($_) ]}" checked> $_</label>} } @{ $p->{ev} };
  my $med  = join '', map { qq{<a href="$_->[1]" target="_blank" rel="noopener">$_->[0] ↗</a>} } @{ $p->{med} };
  my $story = $esc->($p->{story}); my $want = $esc->($p->{want});
  my $medn = $esc->($p->{med}[0][0]);
  my $localTab = $off ? qq{<button type="button" data-t="req" class="on">서면자료요구서 <small>지자체 담당자</small></button>} : '';
  my $offCss = $off ? <<'OC' : '';
/* 공무원 과정: 단순한 밝은 문서형 */
:root{--c1:#1F3864;--c2:#1F3864;--gold:#1F3864;--ink:#f7f7fa;--card:#fff;--line:#dcdbe6;--sub:#555b75}
body{color:#1f2340;font-family:"Malgun Gothic",sans-serif}
.bar{background:#fff;border-bottom:1px solid #dcdbe6}
.brand{font-family:inherit;font-weight:800;font-size:17px;color:#1f2340}.brand em{color:#1F3864}
.top h1,.top small,legend,label span,.f span{font-family:inherit;color:#1f2340}
.top p{color:#555b75}.safe{color:#2e7d4f}
.tabs button{font-family:inherit;color:#fff;background:#1F3864;border-radius:6px}
.tip ol{background:#fff;border:1px solid #dcdbe6;border-left:3px solid #1F3864;border-radius:6px;color:#1f2340}
form{border:1px solid #dcdbe6;border-radius:8px;color:#1f2340}
.f input,.f textarea{color:#1f2340;background:#fff;border:1px solid #c9c8d6}
.tools button,.tools a{font-family:inherit;background:#1F3864;color:#fff;border-radius:6px}
.tools .ghost{background:#fff;color:#1F3864;border:1px solid #1F3864}
.where{border:1px solid #dcdbe6}.where b{color:#1f2340}
OC
  my $pubTabs = $off ? "" : qq{  <button type="button" data-t="obj" class="on">① 서면 이의제기 <small>내용증명</small></button>
  <button type="button" data-t="rep">② 공정위 신고서</button>
  <button type="button" data-t="med">③ 분쟁조정·피해구제 신청서</button>};
  my $sim = (!$off && ($id eq 'ecommerce' || $id eq 'darkpattern' || $id eq 'advertising' || $id eq 'franchise' || $id eq 'installment' || $id eq 'multilevel' || $id eq 'subcontract'));
  my $simBadge = $sim ? qq{<span class="sim">가상 자료 예시 · 실제 신고/제출 아님</span>} : '';
  my $simNote = $sim ? qq{  <p class="simnote"><b>가상 자료 예시 · 실제 신고/제출 아님.</b> 왼쪽 칸의 이름·거래 내용·금액은 모두 교육용으로 지어낸 예시예요. 여기에 적은 내용은 이 기기(브라우저)에만 남고 어디에도 전송되지 않으며, 실제 신고·조정 신청 문서가 아니에요.</p>\n} : '';
  my $simFlag = $sim ? qq{  <p class="simflag">가상 자료 예시 · 실제 신고/제출 아님 — 연습용 모의 문서</p>\n} : '';
  my $noteTxt = $sim ? qq{<b>가상 자료 예시로 만든 모의 문서예요 · 실제 신고/제출 아님.</b> 실제 제출은 각 기관의 정식 양식(온라인 민원)을 이용하고, 법률 판단이 필요하면 전문가와 상담하세요.} : qq{교육용 연습 문서예요. 실제 제출은 각 기관의 정식 양식(온라인 민원)을 이용하고, 법률 판단이 필요하면 전문가와 상담하세요.};
  my $html = <<"H";
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0d0b14">
<title>@{[ $off ? "서면자료요구서 작성 실습 — 공무원·지자체 담당자 과정" : "$p->{nm} 신고서·분쟁조정 신청서 작성 실습 — 저울의 품격" ]}</title>
<meta name="description" content="$p->{nm} 피해를 입었을 때 쓰는 서면 이의제기(내용증명), 공정위 신고서, 분쟁조정 신청서를 직접 써 보는 실습 도구예요.">
<style>
\@font-face{font-family:'Yangjin';src:url('../real-or-fake/fonts/Yangjin.ttf') format('truetype');font-display:swap}
\@font-face{font-family:'GmarketSans';src:url('../real-or-fake/fonts/GmarketSans-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
\@font-face{font-family:'MaruBuri';src:url('../real-or-fake/fonts/MaruBuri-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
*{box-sizing:border-box}
:root{--c1:$p->{c1};--c2:$p->{c2};--gold:#e9c47c;--ink:#0d0b14;--card:#17131f;--line:rgba(255,255,255,.1);--sub:#b8b0c8}
html{background:var(--ink)}
body{margin:0;font-family:"Malgun Gothic",sans-serif;color:#f1edf8;word-break:keep-all;line-height:1.6}
a{color:inherit}
.bar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:14px;padding:10px clamp(14px,4vw,40px);background:rgba(13,11,20,.9);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.brand{font-family:'Yangjin',sans-serif;font-size:19px;text-decoration:none;color:#fff;white-space:nowrap}
.brand em{font-style:normal;color:var(--gold)}
.bar .back{margin-left:auto;font-size:13.5px;text-decoration:none;border:1px solid var(--line);border-radius:99px;padding:6px 12px}
.top{max-width:1240px;margin:0 auto;padding:28px clamp(14px,4vw,40px) 6px}
.top small{color:var(--gold);letter-spacing:.2em;font-size:12px}
.top h1{font-family:'MaruBuri',serif;font-size:clamp(24px,3.4vw,36px);margin:6px 0 6px}
.top p{margin:0;color:var(--sub);max-width:820px}
.safe{display:inline-block;margin-top:10px;font-size:13px;color:#7ee2a8;border:1px solid rgba(126,226,168,.35);border-radius:8px;padding:4px 10px}
.sim{display:inline-block;margin:10px 0 0 6px;font-size:13.5px;font-weight:700;color:#2b1a00;background:#ffd66b;border:1px solid #d99a00;border-radius:8px;padding:4px 12px}
.simnote{max-width:860px;margin:10px 0 0;padding:10px 14px;font-size:14px;line-height:1.6;color:#ffe9b8;background:rgba(255,214,107,.12);border:1px solid rgba(255,214,107,.45);border-radius:10px}
.simflag{margin:0 0 8px;padding:8px 12px;font-size:14px;font-weight:700;color:#2b1a00;background:#ffd66b;border-radius:8px;text-align:center}
.tabs{max-width:1240px;margin:18px auto 0;padding:0 clamp(14px,4vw,40px);display:flex;flex-wrap:wrap;gap:8px}
.tabs button{font-family:'GmarketSans',sans-serif;font-size:15px;color:#fff;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:11px 16px;cursor:pointer}
.tabs button small{font-family:"Malgun Gothic",sans-serif;font-size:11.5px;color:var(--gold);margin-left:4px}
.tabs button.on{background:linear-gradient(90deg,var(--c1),var(--c2));border-color:transparent}
.tip{max-width:1240px;margin:12px auto 0;padding:0 clamp(14px,4vw,40px)}
.tip ol{margin:0;padding:14px 18px 14px 36px;background:rgba(233,196,124,.08);border:1px solid rgba(233,196,124,.3);border-radius:14px;font-size:14.5px;color:#f3e6c8}
.grid{max-width:1240px;margin:14px auto 0;padding:0 clamp(14px,4vw,40px) 40px;display:grid;grid-template-columns:420px 1fr;gap:18px;align-items:start}
form{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px}
fieldset{border:0;margin:0 0 14px;padding:0}
legend{font-family:'GmarketSans',sans-serif;font-size:15px;color:var(--gold);margin-bottom:8px}
.f{display:block;margin-bottom:10px}
.f span{display:block;font-size:13px;color:var(--sub);margin-bottom:3px}
.f input,.f textarea{width:100%;font:inherit;font-size:14.5px;color:#fff;background:#221c2e;border:1px solid var(--line);border-radius:10px;padding:9px 11px}
.f textarea{min-height:110px;resize:vertical}
.two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.cks{display:grid;gap:6px}
.cks label{font-size:14px;display:flex;gap:7px;align-items:flex-start;cursor:pointer}
.cks input{margin-top:4px;accent-color:var(--c2)}
[data-only]{display:none}
.paper-wrap{position:sticky;top:64px}
.tools{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}
.tools button,.tools a{font-family:'GmarketSans',sans-serif;font-size:14px;color:#fff;background:linear-gradient(90deg,var(--c1),var(--c2));border:0;border-radius:10px;padding:10px 16px;cursor:pointer;text-decoration:none}
.tools .ghost{background:transparent;border:1px solid rgba(255,255,255,.3)}
.paper{background:#fffdf7;color:#1d1a16;border-radius:6px;padding:clamp(22px,4vw,46px);box-shadow:0 20px 50px rgba(0,0,0,.45);font-family:"Batang","MaruBuri",serif;font-size:15px;line-height:1.85;min-height:600px;white-space:normal}
.paper h2{text-align:center;font-size:24px;letter-spacing:.3em;margin:0 0 24px}
.paper h3{font-size:15.5px;margin:18px 0 6px;border-bottom:1px solid #d8cfbf;padding-bottom:3px}
.paper table{width:100%;border-collapse:collapse;margin:6px 0 10px;font-size:14.5px}
.paper th,.paper td{border:1px solid #bfb39d;padding:6px 9px;text-align:left;vertical-align:top}
.paper th{background:#f3ecdd;width:22%;font-weight:700}
.paper .pre{white-space:pre-wrap}
.paper .sign{text-align:right;margin-top:26px}
.paper .blank{color:#b3261e;background:#fdecea;border-radius:3px;padding:0 3px}
.where{margin-top:12px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;font-size:14px}
.where b{display:block;color:#fff;margin-bottom:6px}
.where a{display:inline-block;margin:3px 8px 3px 0;color:var(--gold)}
.note{margin-top:10px;font-size:12.5px;color:var(--sub)}
\@media(max-width:960px){.grid{grid-template-columns:1fr}.paper-wrap{position:static}}
\@media print{body{background:#fff}.bar,.top,.tabs,.tip,form,.tools,.where,.note{display:none!important}.grid{display:block;padding:0}.paper{box-shadow:none;min-height:0;padding:0}}
$offCss</style>
</head>
<body>
<nav class="bar"><a class="brand" href="../">저울<em>의</em> 품격</a><span style="font-size:13px;color:var(--sub)">@{[ $off ? "공무원 과정" : "$p->{nm}" ]} · 작성 실습</span><a class="back" href="@{[ $off ? "./" : "./#journey" ]}">← @{[ $off ? "공무원 과정으로" : "교육과정으로" ]}</a></nav>
<header class="top">
  <small>교육과정 · 실습</small>
  <h1>@{[ $off ? "지자체 담당자 · 서면자료요구서 작성 실습" : "$p->{nm} 신고서·분쟁조정 신청서 작성 실습" ]}</h1>
  <p>@{[ $off ? "위임사무를 맡은 지자체 담당자가 사업자에게 보낼 서면자료요구서를 직접 써 보는 연습장이에요. 왼쪽 칸을 채우면 오른쪽에 문서가 만들어져요. <!--" : "" ]}공정위 교육과정의 「대응 프로토콜」과 「신고서·분쟁조정 신청서 작성 요령」을 직접 해 보는 연습장이에요. 왼쪽 칸을 채우면 오른쪽에 문서가 바로 만들어져요. 예시가 미리 들어 있으니 내 상황으로 바꿔 보세요.@{[ $off ? "-->" : "" ]}</p>
  <span class="safe">입력한 내용은 이 기기 안에만 저장되고 어디에도 보내지 않아요.</span>
$simBadge
$simNote
</header>
<div class="tabs" id="tabs">
$pubTabs
  $localTab
</div>
<div class="tip"><ol id="tip"></ol></div>
<div class="grid">
<form id="f" autocomplete="off">
  <fieldset data-for="obj rep med">
    <legend>나 ($p->{me})</legend>
    <div class="two"><label class="f"><span>이름 또는 상호</span><input name="me" value="홍길동"></label><label class="f"><span>연락처</span><input name="mephone" value="010-0000-0000"></label></div>
    <label class="f"><span>주소</span><input name="meaddr" value="세종특별자치시 다솜3로 95"></label>
  </fieldset>
  <fieldset data-for="obj rep med">
    <legend>상대방 ($p->{you})</legend>
    <div class="two"><label class="f"><span>상호(회사 이름)</span><input name="you" value="○○상사"></label><label class="f"><span>대표자</span><input name="youceo" value=""></label></div>
    <label class="f"><span>주소·연락처 (모르면 누리집 주소라도)</span><input name="youaddr" value=""></label>
  </fieldset>
  <fieldset data-for="obj rep med">
    <legend>거래와 경위</legend>
    <div class="two"><label class="f"><span>거래 내용</span><input name="deal" value="$p->{deal}"></label><label class="f"><span>금액(원)</span><input name="amt" value="$p->{amt}"></label></div>
    <label class="f"><span>날짜별 경위 (한 줄에 하나씩, 날짜부터)</span><textarea name="story">$story</textarea></label>
  </fieldset>
  <fieldset data-for="obj rep med">
    <legend>문제가 되는 행위 (해당하는 것 모두)</legend>
    <div class="cks">$viol</div>
  </fieldset>
  <fieldset data-for="obj med">
    <legend>요구 사항</legend>
    <label class="f"><textarea name="want" style="min-height:70px">$want</textarea></label>
    <label class="f" data-only="obj"><span>회신 기한 (받은 날부터 며칠)</span><input name="due" value="7" inputmode="numeric"></label>
  </fieldset>
  <fieldset data-for="obj rep med">
    <legend>증거 자료</legend>
    <div class="cks">$ev</div>
    <label class="f" style="margin-top:8px"><span>그 밖의 자료</span><input name="evx" value=""></label>
  </fieldset>
  <fieldset data-for="req">
    <legend>서면자료요구서 (지자체 담당자 실습)</legend>
    <div class="two"><label class="f"><span>요구 기관</span><input name="org" value="○○시 경제정책과"></label><label class="f"><span>담당자·연락처</span><input name="officer" value="주무관 김○○ (044-000-0000)"></label></div>
    <label class="f"><span>받는 사업자</span><input name="target" value="○○상사 대표자 귀하"></label>
    <label class="f"><span>근거 법 조항</span><input name="basis" value="$p->{law} 및 같은 법 시행령의 관련 조항"></label>
    <label class="f"><span>요구 사유 (위반 혐의)</span><textarea name="reason" style="min-height:70px">소비자 민원에 따르면 귀사가 청약철회 요청을 거부한 사실이 있어, 법 위반 여부를 확인하고자 합니다.</textarea></label>
    <label class="f"><span>대상 기간</span><input name="period" value="2026. 1. 1. ~ 2026. 11. 30."></label>
    <label class="f"><span>제출할 자료 (한 줄에 하나씩)</span><textarea name="items">1. 대상 기간 청약철회 접수·처리 현황\n2. 소비자에게 알린 거래조건(화면 캡처 포함)\n3. 해당 민원 건의 처리 경위서</textarea></label>
    <div class="two"><label class="f"><span>제출 기한</span><input name="ddl" value="2026. 12. 24.(목)"></label><label class="f"><span>제출 방법</span><input name="how" value="전자우편 또는 방문 제출"></label></div>
  </fieldset>
</form>
<div class="paper-wrap">
$simFlag  <div class="tools"><button type="button" id="copy">글자 복사</button><button type="button" id="print" class="ghost">인쇄·PDF 저장</button><button type="button" id="reset" class="ghost">예시로 되돌리기</button></div>
  <article class="paper" id="paper"></article>
  <div class="where" id="where"></div>
  <p class="note">$noteTxt</p>
</div>
</div>
<footer style="display:flex;align-items:center;justify-content:center;gap:16px;padding:24px;color:#efeaf8;font-size:16px;font-weight:700;border-top:1px solid var(--line)"><img src="../common/ftc_logo.svg" alt="공정거래위원회" style="height:44px;width:auto;background:#fff;border-radius:8px;padding:6px 10px">조사교육담당관실<a href="../officials/" style="font-size:13px;font-weight:400;color:inherit;opacity:.7;text-decoration:underline;text-underline-offset:3px">공무원·지자체 담당자 과정</a></footer>
<script>
(function(){
var LAW='$p->{law}', ME='$p->{me}', YOU='$p->{you}', MEDN='$medn', KEY='jeoul-practice-$id';
var MED='$med', FTC='<a href="https://www.ftc.go.kr" target="_blank" rel="noopener">공정위 누리집 → 민원·신고 ↗</a>';
var TIPS={
 obj:['상대에게 무엇이 문제이고 무엇을 해 달라는지 분명히 적어요. 감정 표현보다 날짜와 사실 위주로!','회신 기한을 정하고, 지키지 않으면 신고·분쟁조정을 하겠다고 알려요.','중요한 건 우체국 내용증명으로 보내면 보낸 날짜와 내용이 공식 기록으로 남아요.'],
 rep:['신고서에는 신고인·피신고인 정보, 위반 사실, 날짜별 경위, 증거 목록이 꼭 들어가야 해요.','추측보다 확인된 사실을 쓰고, 증거마다 무엇을 보여 주는지 짝지어 두면 조사가 빨라져요.','신고했다는 이유로 불이익을 주는 것도 법 위반이에요. 그런 일이 생기면 그것도 함께 신고해요.'],
 med:['분쟁조정은 비용이 들지 않고 빠르게 해결할 수 있어요. 조정이 성립하면 재판상 화해와 같은 효력이 있어요.','신청 취지에는 받고 싶은 결과(환급액, 배상액 등)를 숫자로 적어요.','조정 기관: '+MEDN+' 등'],
 req:['요구 사유(위반 혐의), 대상 기간, 제출 자료, 기한을 구체적으로 적어야 사업자가 정확히 낼 수 있어요.','법적 근거 조항을 밝히고, 필요한 범위를 넘는 자료는 요구하지 않아요.','받은 자료는 목록으로 정리해 사건 기록에 남겨요.']};
var f=document.getElementById('f'), paper=document.getElementById('paper'), tab='obj', DEF={};
[].forEach.call(f.elements,function(e){if(e.name)DEF[e.name+(e.type==='checkbox'?'|'+e.value:'')]=e.type==='checkbox'?e.checked:e.value});
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function v(n){var e=f.elements[n];return e?e.value.trim():''}
function b(n,ph){var x=v(n);return x?esc(x):'<span class="blank">'+(ph||'(빈칸)')+'</span>'}
function cks(n){return [].filter.call(f.querySelectorAll('input[name='+n+']'),function(e){return e.checked}).map(function(e){return e.value})}
function today(){var d=new Date();return d.getFullYear()+'. '+(d.getMonth()+1)+'. '+d.getDate()+'.'}
function list(a,num){return a.length?a.map(function(x,i){return (num?(i+1)+'. ':'· ')+esc(x)}).join('<br>'):'<span class="blank">(선택 없음)</span>'}
function evs(){var a=cks('ev');if(v('evx'))a.push(v('evx'));return a}
function party(t1,t2){return '<table><tr><th>'+t1+'</th><td>'+b('me')+' (연락처 '+b('mephone')+')<br>'+b('meaddr')+'</td></tr><tr><th>'+t2+'</th><td>'+b('you')+(v('youceo')?' (대표자 '+esc(v('youceo'))+')':'')+'<br>'+b('youaddr','(주소·연락처)')+'</td></tr></table>'}
function render(){
  var vio=cks('viol'), h='';
  if(tab==='obj'){
    h='<h2>내 용 증 명</h2>'+party('발신인<br>('+ME+')','수신인<br>('+YOU+')')+
      '<p><b>제목: '+b('deal')+' 관련 이의제기 및 요청</b></p>'+
      '<h3>1. 거래 내용</h3><p>'+b('deal')+' (금액 '+b('amt')+'원)</p>'+
      '<h3>2. 문제가 된 사실</h3><p class="pre">'+b('story')+'</p>'+
      '<h3>3. 이의제기 이유</h3><p>위 행위는 '+(vio.length?vio.map(esc).join(', '):'<span class="blank">(문제 행위 선택)</span>')+'에 해당하여 「'+LAW+'」에 위반될 소지가 있습니다.</p>'+
      '<h3>4. 요청 사항</h3><p class="pre">'+b('want')+'</p>'+
      '<p>이 서면을 받은 날부터 <b>'+b('due')+'일</b> 이내에 서면으로 회신해 주시기 바랍니다. 기한 안에 조치가 없으면 공정거래위원회 신고 및 분쟁조정 신청 등 필요한 절차를 진행하겠습니다.</p>'+
      '<h3>붙임</h3><p>'+list(evs(),1)+'</p><p class="sign">'+today()+'<br>발신인 '+b('me')+' (서명)</p>';
  } else if(tab==='rep'){
    h='<h2>신 고 서</h2><p style="text-align:center;margin-top:-14px">('+esc(LAW)+' 위반 행위 신고)</p>'+party('신고인','피신고인')+
      '<h3>1. 위반 행위 유형</h3><p>'+list(vio)+'</p>'+
      '<h3>2. 위반 사실 (날짜별 경위)</h3><p>거래 내용: '+b('deal')+' / 금액 '+b('amt')+'원</p><p class="pre">'+b('story')+'</p>'+
      '<h3>3. 피해 내용</h3><p>위 행위로 신고인은 '+b('amt')+'원 상당의 피해를 입었습니다.</p>'+
      '<h3>4. 증거 자료</h3><p>'+list(evs(),1)+'</p>'+
      '<p>위와 같이 「'+esc(LAW)+'」 위반 행위를 신고하오니 조사하여 주시기 바랍니다.</p><p class="sign">'+today()+'<br>신고인 '+b('me')+' (서명)<br><br><b>공정거래위원회 귀중</b></p>';
  } else if(tab==='med'){
    h='<h2>분쟁조정 신청서</h2>'+party('신청인','피신청인')+
      '<h3>1. 신청 취지</h3><p class="pre">'+b('want')+'</p>'+
      '<h3>2. 분쟁의 경위</h3><p>거래 내용: '+b('deal')+' / 금액 '+b('amt')+'원</p><p class="pre">'+b('story')+'</p>'+
      '<h3>3. 다툼이 되는 쟁점</h3><p>'+list(vio)+'</p>'+
      '<h3>4. 첨부 서류</h3><p>'+list(evs(),1)+'</p><p class="sign">'+today()+'<br>신청인 '+b('me')+' (서명)<br><br><b>'+esc(MEDN)+' 귀중</b></p>';
  } else {
    h='<h2>자 료 제 출 요 구 서</h2><table><tr><th>수신</th><td>'+b('target')+'</td></tr><tr><th>발신</th><td>'+b('org')+'</td></tr><tr><th>근거</th><td>'+b('basis')+'</td></tr><tr><th>요구 사유</th><td class="pre">'+b('reason')+'</td></tr><tr><th>대상 기간</th><td>'+b('period')+'</td></tr></table>'+
      '<h3>제출할 자료</h3><p class="pre">'+b('items')+'</p>'+
      '<table><tr><th>제출 기한</th><td>'+b('ddl')+'</td></tr><tr><th>제출 방법</th><td>'+b('how')+'</td></tr><tr><th>담당자</th><td>'+b('officer')+'</td></tr></table>'+
      '<p>정당한 사유 없이 자료를 제출하지 않거나 거짓 자료를 제출하면 관련 법에 따라 과태료 등 불이익을 받을 수 있습니다.</p><p class="sign">'+today()+'<br>'+b('org')+'</p>';
  }
  paper.innerHTML=h;
  document.getElementById('where').innerHTML = tab==='obj' ? '<b>어떻게 보내나요?</b>우체국 창구나 인터넷우체국의 <a href="https://service.epost.go.kr" target="_blank" rel="noopener">내용증명 ↗</a>으로 보내면 보낸 날짜와 내용이 공식 기록으로 남아요.' :
    tab==='rep' ? '<b>어디에 내나요?</b>'+FTC+' 우편·방문 제출도 할 수 있어요. 상담은 <a href="tel:1372">1372 소비자상담센터</a>.' :
    tab==='med' ? '<b>어디에 신청하나요?</b>'+MED : '<b>참고</b>요구서는 기관 공문 양식에 맞춰 시행하고, 사건 기록에 남겨요.';
  try{var d={};[].forEach.call(f.elements,function(e){if(e.name)d[e.name+(e.type==='checkbox'?'|'+e.value:'')]=e.type==='checkbox'?e.checked:e.value});localStorage.setItem(KEY,JSON.stringify(d));saved("이 기기에 저장했어요.")}catch(e){saved("저장하지 못했어요. 창을 닫기 전에 복사하거나 인쇄해 두세요.")}
}
function saved(t){var s=document.getElementById("saved");if(s)s.textContent=t}
function load(d){[].forEach.call(f.elements,function(e){if(!e.name)return;var k=e.name+(e.type==='checkbox'?'|'+e.value:'');if(k in d){if(e.type==='checkbox')e.checked=d[k];else e.value=d[k]}})}
function setTab(t){tab=t;[].forEach.call(document.querySelectorAll('#tabs button'),function(x){x.classList.toggle('on',x.dataset.t===t);x.setAttribute('aria-pressed',String(x.dataset.t===t))});
  [].forEach.call(f.querySelectorAll('fieldset'),function(fs){fs.style.display=(' '+fs.dataset.for+' ').indexOf(' '+t+' ')>=0?'':'none'});
  [].forEach.call(f.querySelectorAll('[data-only]'),function(x){x.style.display=x.dataset.only===t?'block':'none'});
  document.getElementById('tip').innerHTML=TIPS[t].map(function(x){return '<li>'+x+'</li>'}).join('');render()}
try{var sv=JSON.parse(localStorage.getItem(KEY)||'null');if(sv)load(sv)}catch(e){}
f.addEventListener('input',render);f.addEventListener('change',render);
[].forEach.call(document.querySelectorAll('#tabs button'),function(x){x.onclick=function(){setTab(x.dataset.t)}});
document.getElementById('copy').onclick=function(){var t=paper.innerText;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){alertOk()},function(){var r=document.createRange();r.selectNodeContents(paper);var s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand('copy');alertOk()})};
function alertOk(){var bt=document.getElementById('copy');bt.textContent='복사했어요';setTimeout(function(){bt.textContent='글자 복사'},1600)}
document.getElementById('print').onclick=function(){window.print()};
document.getElementById('reset').onclick=function(){load(DEF);render()};
setTab(document.querySelector('[data-t=obj]')?'obj':'req');
})();
</script>
</body>
</html>
H
  $html = public_page($html, $p) unless $off;
  spit($off ? "officials/request.html" : "$id/practice.html", $html);
}

# 공개 과정용: 같은 입력칸·문서·동작을 A안 틀(common/list.css)에 얹음
sub public_page {
  my ($h, $p) = @_;
  my ($tabs) = $h =~ m{(<div class="tabs" id="tabs">.*?</div>)}s; my ($grid) = $h =~ m{(<div class="grid">.*?)<footer}s; my ($js) = $h =~ m{(<script>.*?</script>)}s; my ($foot) = '';
  die "practice $p->{id}" unless $tabs && $grid && $js;
  $tabs =~ s{(?:①|②|③) }{}g; $grid =~ s/<div class="grid">/<div class="work">/; $grid =~ s/ class="ghost"/ class="go sub"/g; $grid =~ s/id="copy"/id="copy" class="go"/;
  $grid =~ s{</form>}{  <a class="go toview" href="#paper">작성한 문서 보기</a>\n</form>};
  my $css = <<'X';
.prac{padding-top:32px}
.safe{margin:0 0 20px;font-size:16px;color:var(--ink2)}.safe b{color:#1D6B3A}
.tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:1px solid var(--jok);border-radius:8px;overflow:hidden}
.tabs button{font:inherit;font-size:16px;font-weight:700;line-height:1.4;min-height:56px;padding:8px 12px;border:0;background:var(--card);color:var(--jok);cursor:pointer}
.tabs button+button{border-left:1px solid var(--jok)}
.tabs button:focus-visible{outline-offset:-4px}
.tabs button.on{background:var(--jok);color:#fff}
.tabs button.on:focus-visible{outline-color:#fff}
.tabs small{font-size:15px;font-weight:400}
.tip ol{margin:20px 0 0;padding:0 0 0 24px;font-size:16px}
.tip li::marker{color:var(--gold);font-weight:700}
.work{display:grid;grid-template-columns:minmax(0,440px) minmax(0,1fr);gap:24px;align-items:start;margin-top:32px}
form{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:24px}
fieldset{border:0;margin:0 0 28px;padding:0;min-width:0}
legend{padding:0;font-family:'GmarketSans',sans-serif;font-weight:700;font-size:18px;margin-bottom:12px}
.f{display:block;margin-bottom:12px}
.f span{display:block;font-size:15px;color:var(--ink2);margin-bottom:4px}
.f input,.f textarea{width:100%;min-height:48px;font:inherit;font-size:16px;color:var(--ink);background:#fff;border:1px solid #8A929C;border-radius:8px;padding:10px 12px}
.f textarea{min-height:152px;resize:vertical}
.two{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:end}
.cks label{display:flex;gap:12px;align-items:flex-start;padding:8px 0;min-height:44px;font-size:16px;cursor:pointer}
.cks input{flex:none;width:22px;height:22px;margin:3px 0 0;accent-color:var(--jok)}
[data-only]{display:none}
.toview{display:none}
.tools{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}
.paper{scroll-margin-top:80px;background:#fff;border:1px solid var(--line);border-radius:4px;box-shadow:0 2px 12px rgba(23,35,51,.08);padding:clamp(20px,4vw,48px);font-family:"Batang",serif;font-size:16px;line-height:1.85;min-height:600px}
.paper h2{text-align:center;font-size:26px;letter-spacing:.2em;margin:0 0 24px}
.paper h3{font-size:17px;margin:20px 0 8px;border-bottom:1px solid var(--line);padding-bottom:4px}
.paper table{width:100%;table-layout:fixed;border-collapse:collapse;margin:8px 0 12px}
.paper th,.paper td{border:1px solid #BFB8AA;overflow-wrap:anywhere;padding:8px 10px;text-align:left;vertical-align:top}
.paper th{background:var(--paper);width:116px}
.paper .pre{white-space:pre-wrap}
.paper .sign{text-align:right;margin-top:28px}
.paper .blank{color:var(--red);background:#FBECEA;padding:0 4px}
.where{margin-top:16px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px 24px;font-size:16px}
.where b{display:block}
.where a{display:inline-flex;align-items:center;min-height:32px;margin-right:12px;color:var(--jok);text-underline-offset:4px}
.sim{display:inline-block;margin:10px 0 0 6px;font-size:14px;font-weight:700;color:#2b1a00;background:#ffd66b;border:1px solid #d99a00;border-radius:8px;padding:4px 12px}
.simnote{margin:10px 0 0;padding:10px 14px;font-size:15px;line-height:1.6;color:#4a3400;background:#FFF5D6;border:1px solid #d99a00;border-radius:10px}
.simflag{margin:0 0 8px;padding:8px 12px;font-size:15px;font-weight:700;color:#2b1a00;background:#ffd66b;border-radius:8px;text-align:center}
@media(max-width:960px){.work{grid-template-columns:minmax(0,1fr)}.toview{display:flex;position:sticky;bottom:12px}.f input,.f textarea,.cks input{scroll-margin-bottom:88px}}
@media(max-width:680px){form{padding:20px}.tabs button{font-size:15px;padding:8px 6px}.tabs small{display:block}.tools .go{flex:1 1 100%}}
@media print{body{background:#fff}.bar,.crumb,.head,.safe,.tabs,.tip,form,.tools,.where,.note,.next,.foot{display:none!important}.prac{padding:0}.work{display:block;margin:0}.paper{border:0;box-shadow:none;min-height:0;padding:0}}
X
  my $sim = ($p->{id} eq 'ecommerce' || $p->{id} eq 'darkpattern' || $p->{id} eq 'advertising' || $p->{id} eq 'franchise' || $p->{id} eq 'installment' || $p->{id} eq 'multilevel' || $p->{id} eq 'subcontract');
  my $simBadge = $sim ? qq{<span class="sim">가상 자료 예시 · 실제 신고/제출 아님</span>} : '';
  my $simNote = $sim ? qq{<p class="simnote"><b>가상 자료 예시 · 실제 신고/제출 아님.</b> 왼쪽 칸의 이름·거래 내용·금액은 모두 교육용으로 지어낸 예시예요. 여기에 적은 내용은 이 기기(브라우저)에만 남고 어디에도 전송되지 않으며, 실제 신고·조정 신청 문서가 아니에요.</p>\n} : '';
  my $t = "$p->{nm} 신고서 작성 실습";
  my $ft = qq{  <footer class="foot">\n    <img src="../common/ftc_logo.svg" alt="공정거래위원회">\n    <b>조사교육담당관실</b>\n    <a href="../officials/" style="font-size:15px;color:inherit;text-underline-offset:4px">공무원·지자체 담당자 과정</a>\n  </footer>\n};
  shell(css => $css, title => $t, h1 => $t, desc => "$p->{nm} 피해를 입었을 때 쓰는 이의제기 서면, 공정위 신고서, 분쟁조정 신청서를 직접 써 보는 실습 도구예요.",
    lead => '이의제기 서면, 공정위 신고서, 분쟁조정 신청서를 써 보는 연습장이에요. 칸을 채우면 문서가 바로 만들어져요. 예시가 미리 들어 있으니 내 상황으로 바꿔 보세요.', crumb => [[$p->{nm}, './'], '작성 실습'], kinds => kinds($p->{id}, 'practice'),
    foot => $ft, js => $js,
    body => qq{<section class="prac wrap">\n<p class="safe">입력한 내용은 이 기기 안에만 저장되고 어디에도 보내지 않아요. <b id="saved"></b></p>\n$simBadge\n$simNote\n$tabs\n<div class="tip"><ol id="tip"></ol></div>\n$grid<p class="next"><a class="go sub" href="./#journey">$p->{nm} 과정으로 돌아가기</a></p>\n</section>});
}
