#!/usr/bin/perl
# 「대응 미션」 게임 생성기 — 교육과정 4과목(대응 프로토콜)·5과목(신고·분쟁조정)을 게임으로
#   만드는 파일: protocol-<분야>/index.html(버전 선택), pc.html(1600×900 무대), mobile.html
#   1단계 증거 고르기(8장 중 4장) → 2단계 서면 대응 → 3단계 도움 기관 연결 → 대응 3단계 정리 (점수·등급 없음)
#   폰트·효과음은 real-or-fake/ 것을 함께 씀.  실행: perl tools/protocol-game.pl
use strict; use warnings; use utf8;
binmode STDOUT, ':utf8';

my %G = (
 ecommerce => { nm=>'전자상거래', c1=>'#1e3a8a', c2=>'#3b82f6', img=>'c_02.png',
   story=>'온라인 쇼핑몰에서 산 패딩이 사진과 전혀 달라요. 판매자는 "단순 변심은 환불 불가"라며 버티는 중!',
   good=>['주문·결제 화면 캡처','판매자와 나눈 채팅 기록','쇼핑몰 사업자 정보 캡처','배송 조회·수령일 기록'],
   bad=>['판매자 말만 믿고 기록 안 하기','화가 나서 채팅방 나가기','상품 상자 바로 버리기','전화로만 항의하기'],
   qs=>[['청약철회는 언제까지 할 수 있을까요?',['받은 날부터 3일','받은 날부터 7일','받은 날부터 30일'],1,'계약내용에 관한 서면을 받은 날(서면보다 상품을 늦게 받았다면 상품을 받은 날)부터 7일 안에 철회할 수 있어요. 표시·광고와 다르면 받은 날부터 3개월 이내이면서 안 날부터 30일 이내에 철회할 수 있어요.'],
        ['철회는 어떻게 알리는 게 좋을까요?',['전화로 말하기','게시판·이메일·내용증명처럼 기록이 남게','상품만 그냥 반송'],1,'나중에 다툼이 생기면 "언제 알렸는지"가 중요해요. 기록이 남는 방법으로!'],
        ['판매자가 끝까지 환불을 안 해 줘요. 어디에 도움을 청할까요?',['1372 소비자상담센터 → 한국소비자원','동네 주민센터','택배 회사'],0,'1372 상담 후 한국소비자원 피해구제를 신청할 수 있어요.'],
        ['돈만 받고 연락이 끊긴 사기 쇼핑몰이라면?',['경찰(사이버범죄 신고)','공정위만','기다리기'],0,'사기는 범죄예요. 경찰에 신고하고, 쇼핑몰 정보는 공정위에도 알려요.']] },
 multilevel => { nm=>'다단계 판매', c1=>'#4c1d95', c2=>'#8b5cf6', img=>'c_03.png',
   story=>'"판매원 되려면 150만 원어치 사야 해." 친구 말에 산 화장품, 되돌리고 싶어요!',
   good=>['계약서와 구매 영수증','공제번호가 적힌 문자','후원수당·구매 내역','상위판매원과 나눈 대화'],
   bad=>['물건을 뜯어 써 보기','단톡방 조용히 나가기','영수증 버리기','말로만 "취소할게요"'],
   qs=>[['다단계로 산 물건, 소비자는 언제까지 철회할 수 있을까요?',['7일','14일','1년'],1,'계약서를 받은 날부터 14일 안에 철회할 수 있어요.'],
        ['판매원이 떠안은 재고는 언제까지 돌려줄 수 있을까요?',['3개월 이내','1주일 이내','돌려줄 수 없음'],0,'판매원은 계약을 체결한 날부터 3개월 안에 재고를 반환할 수 있어요(훼손 등 예외 있음).'],
        ['회사가 환불을 안 해 줘요. 어디에 신청할까요?',['공제조합 소비자피해보상','은행 창구','상위판매원'],0,'등록 다단계 회사는 공제조합에 가입돼 있어 피해보상을 신청할 수 있어요.'],
        ['등록도 안 된 회사가 가입비를 받는다면?',['공정위·시도 신고, 사기면 경찰','친구에게만 말하기','계속 지켜보기'],0,'미등록 다단계·불법 피라미드는 신고 대상이에요.']] },
 franchise => { nm=>'가맹사업', c1=>'#9a3412', c2=>'#f97316', img=>'c_05.png',
   story=>'"하루 매출 100만 원 보장!" 그 말 믿고 연 가게, 매출은 절반도 안 되고 본부는 비싼 필수품목만 강요해요.',
   good=>['정보공개서·계약서 원본','예상매출액 산정서(서면)','본부 공지·발주 화면 캡처','담당자 문자·통화 녹음'],
   bad=>['구두 약속만 믿기','녹음 파일 지우기','계약서 사본 안 받기','전화로만 항의하기'],
   qs=>[['정보공개서를 받은 뒤 계약까지 최소 며칠을 기다려야 할까요?',['3일','7일','14일'],2,'정보공개서를 받은 날부터 14일이 지나야 가맹금을 받거나 계약할 수 있어요.'],
        ['가맹금은 어디에 내야 안전할까요?',['본부 대표 개인 통장','은행 등 예치기관','영업 담당자에게 현금'],1,'가맹금은 예치기관에 맡겼다가 영업 시작 등 조건이 되면 본부로 넘어가요.'],
        ['본부와 다툼이 생기면 비용 없이 어디서 조정받을까요?',['한국공정거래조정원 가맹 분쟁조정','세무서','상가 관리사무소'],0,'한국공정거래조정원에서 가맹 분쟁조정을 무료로 받을 수 있어요.'],
        ['신고했다고 본부가 물품 공급을 끊었어요.',['보복조치로 공정위에 신고','참고 넘어가기','계약 바로 해지'],0,'신고를 이유로 한 불이익(보복조치)은 그 자체로 위반이에요.']] },
 advertising => { nm=>'표시광고', c1=>'#9f1239', c2=>'#f43f5e', img=>'c_01.png',
   story=>'"내돈내산 인생템!" 후기 보고 산 크림, 알고 보니 협찬 광고에 효과도 과장이었어요.',
   good=>['광고 화면 녹화(주소·날짜 보이게)','협찬 표시 위치 캡처','구매 내역·영수증','판매자에게 보낸 근거 요청 글'],
   bad=>['나중에 찾아보면 되겠지','후기 내용만 기억해 두기','광고 계정 차단만 하기','구매 영수증 지우기'],
   qs=>[['"업계 1위" 광고, 사실임을 증명해야 하는 쪽은?',['소비자','광고한 사업자','광고 모델'],1,'광고 내용이 사실이라는 걸 증명할 책임은 사업자에게 있어요.'],
        ['돈 받고 쓴 후기, "광고" 표시는 어디에?',['제목이나 첫 부분','본문 맨 아래','댓글'],0,'경제적 이해관계는 소비자가 바로 알 수 있게 제목·첫 부분에 밝혀야 해요.'],
        ['부당 광고를 발견했어요. 어디에 신고할까요?',['공정거래위원회','구청 위생과','통신사'],0,'부당한 표시·광고는 공정위 신고 대상이에요.'],
        ['환불을 받고 싶다면?',['1372 → 한국소비자원 피해구제','광고 모델 SNS에 댓글','포기하기'],0,'1372 상담 후 한국소비자원 피해구제를 신청해요.']] },
 subcontract => { nm=>'수급사업자', c1=>'#115e59', c2=>'#14b8a6', img=>'c_06.png',
   story=>'계약서 없이 "일단 만들어"라던 원사업자. 납품하고 나니 "단가 20% 깎자"고 해요!',
   good=>['발주 문자·이메일','납품 확인서·인수증','세금계산서·견적서','단가 인하 요청 기록'],
   bad=>['전화 지시만 따르기','견적서 버리기','"알겠습니다" 구두 동의','메신저 대화 삭제'],
   qs=>[['계약서를 안 줘요. 먼저 할 일은?',['위탁 내용 확인 요청을 서면으로','그냥 일 시작','전화로 부탁'],0,'확인 요청에 15일 안에 답이 없으면 요청한 내용대로 위탁한 것으로 추정돼요.'],
        ['하도급 대금은 물건을 받은 날부터 며칠 안에?',['30일','60일','90일'],1,'목적물을 받은 날부터 60일 안에 지급해야 하고, 늦으면 지연이자가 붙어요.'],
        ['원사업자와 다툼, 어디서 조정받을까요?',['한국공정거래조정원 하도급 분쟁조정','동네 은행','상공회의소'],0,'한국공정거래조정원 하도급 분쟁조정을 신청할 수 있어요.'],
        ['신고했다고 거래를 끊겠다고 해요.',['보복조치로 공정위 신고','합의서에 서명','거래처 바꾸기'],0,'신고를 이유로 한 거래 정지·물량 축소는 보복조치예요. 손해는 최대 3배까지 배상 청구할 수 있어요.']] },
 darkpattern => { nm=>'다크패턴', c1=>'#312e81', c2=>'#6366f1', img=>'c_02.png',
   story=>'"첫 달 무료" 구독, 해지 버튼은 꼭꼭 숨어 있고 어느새 유료 결제가 됐어요.',
   good=>['카드·앱 결제 내역','가입·해지 과정 화면 녹화','해지 완료 화면 캡처','고객센터 상담 기록'],
   bad=>['앱만 지우면 해지된다고 믿기','결제 알림 꺼 두기','카드 내역 안 보기','상담 기록 안 남기기'],
   qs=>[['앱을 삭제하면 구독도 해지될까요?',['네, 자동 해지','아니요, 해지 절차를 따로 해야 해요','한 달 뒤 해지'],1,'앱 삭제와 구독 해지는 별개예요. 해지 완료 화면까지 확인하세요.'],
        ['무료 체험이 유료로 바뀌기 전, 사업자가 해야 할 일은?',['아무것도 안 해도 됨','미리 알리고 동의받기','결제 후 알리기'],1,'유료 전환·가격 인상은 전환·증액일 전 30일 이내에 소비자에게 알리고 동의를 받아야 해요.'],
        ['몰래 결제된 돈을 돌려받고 싶다면?',['1372 → 한국소비자원 피해구제','앱 리뷰에 별점 1개','포기하기'],0,'1372 상담과 소비자원 피해구제, 앱 마켓 환불 절차를 함께 써요.'],
        ['숨은 해지 버튼 같은 눈속임 설계를 신고하려면?',['공정거래위원회','방송통신위원회만','경찰서'],0,'다크패턴은 전자상거래법 위반으로 공정위에 신고할 수 있어요.']] },
 installment => { nm=>'할부거래', c1=>'#854d0e', c2=>'#eab308', img=>'c_04.png',
   story=>'체험관에서 덜컥 12개월 할부로 산 안마의자. 집에 와서 보니 너무 비싸요!',
   good=>['할부계약서','카드 매출 전표','행사 전단·설명 녹음','철회 내용증명 사본'],
   bad=>['계약서 안 받고 오기','말로만 "취소할게요"','판매자에게만 알리기','전단 버리기'],
   qs=>[['할부 계약, 언제까지 철회할 수 있을까요?',['3일','7일','30일'],1,'계약서를 받은 날부터 7일 안에 철회할 수 있어요(상조는 계약서를 받은 날부터 14일, 계약서를 못 받았다면 계약일부터 3개월).'],
        ['철회 사실은 누구에게 알려야 할까요?',['판매자만','판매자와 카드사 모두','카드사만'],1,'카드 할부라면 판매자와 함께 카드사에도 서면으로 알려야 결제가 멈춰요.'],
        ['물건이 안 왔는데 할부금이 나가요. 카드사에 할 수 있는 것은?',['항변권(남은 할부금 지급 거절)','이자 감면 요청만','아무것도 없음'],0,'20만 원 이상 카드 할부라면 남은 할부금 지급을 거절하는 항변권을 쓸 수 있어요.'],
        ['가입한 상조회사가 문을 닫았다면?',['공제조합·은행에 피해보상 신청','상조회사 사무실 앞에서 기다리기','포기하기'],0,'선수금을 보전한 공제조합·은행에 기한 안에 보상을 신청해요.']] },
);

my @ORDER = qw(ecommerce multilevel franchise advertising subcontract darkpattern installment);

sub esc { my $s = shift; $s =~ s/\\/\\\\/g; $s =~ s/'/\\'/g; $s }
sub jarr { '[' . join(',', map { "'" . esc($_) . "'" } @{ $_[0] }) . ']' }

my $CSS = <<'C';
@font-face{font-family:'Yangjin';src:url('../real-or-fake/fonts/Yangjin.ttf') format('truetype');font-display:swap}
@font-face{font-family:'GmarketSans';src:url('../real-or-fake/fonts/GmarketSans-Bold.ttf') format('truetype');font-weight:700;font-display:swap}
@font-face{font-family:'NanumSquareNeo';src:url('../real-or-fake/fonts/NanumSquareNeo-Rg.ttf') format('truetype');font-display:swap}
@font-face{font-family:'NanumSquareNeo';src:url('../real-or-fake/fonts/NanumSquareNeo-Bd.ttf') format('truetype');font-weight:700;font-display:swap}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'NanumSquareNeo','Malgun Gothic',sans-serif;word-break:keep-all;color:#1d2340;background:radial-gradient(circle at 70% 90%,var(--c2),var(--c1) 55%,#141a3d);min-height:100vh}
h1,h2,.big{font-family:'Yangjin','GmarketSans',sans-serif;font-weight:400}
button,.btn,.tag,.opt,.card{font-family:'GmarketSans','Malgun Gothic',sans-serif;font-weight:700}
.btn{display:inline-block;border:0;border-radius:999px;background:#ffd34d;color:#3a2a00;padding:.7em 1.6em;font-size:1em;cursor:pointer;text-decoration:none;box-shadow:0 .25em 0 #c99a10}
.btn.ghost{background:#fff;color:var(--c1);box-shadow:0 .25em 0 rgba(0,0,0,.2)}
.btn:active{transform:translateY(2px);box-shadow:none}
.btn[disabled]{opacity:.45;pointer-events:none}
.scr{display:none}.scr.on{display:flex}
.panel{background:#fff;border-radius:1.2em;box-shadow:0 .6em 0 rgba(0,0,0,.18);padding:1.4em}
.tag{display:inline-block;background:var(--c1);color:#fff;border-radius:999px;padding:.25em .9em;font-size:.85em}
.bar{height:.6em;background:rgba(255,255,255,.25);border-radius:999px;overflow:hidden}.bar i{display:block;height:100%;background:#ffd34d;width:0;transition:width .4s}
.cards{display:grid;gap:.7em}
.card{background:#f5f3ff;border:3px solid transparent;border-radius:.9em;padding:.9em;cursor:pointer;text-align:left;font-size:1em;color:#1d2340;transition:transform .15s}
.card:hover{transform:translateY(-2px)}
.card.sel{border-color:var(--c1);background:#fff8d6}
.card.ok{border-color:#2E9E5B;background:#e7f7ee}.card.no{border-color:#D83A3A;background:#fdecec}
.card.miss{border-color:#2E9E5B;border-style:dashed}
.opts{display:grid;gap:.6em;margin-top:1em}
.opt{display:flex;gap:.7em;align-items:center;border:3px solid #e6e3f3;background:#fff;border-radius:.9em;padding:.8em 1em;cursor:pointer;font-size:1em;text-align:left;color:#1d2340}
.opt b{flex:none;width:1.8em;height:1.8em;border-radius:50%;background:var(--c1);color:#fff;display:grid;place-items:center}
.opt.ok{border-color:#2E9E5B;background:#e7f7ee}.opt.no{border-color:#D83A3A;background:#fdecec}
.fb{display:none;margin-top:1em;border-radius:.9em;padding:.9em 1em;background:#f1f5ff;line-height:1.55}
.fb.on{display:block}.fb strong{font-family:'GmarketSans',sans-serif}
.ch{position:absolute;pointer-events:none;filter:drop-shadow(0 .4em .6em rgba(0,0,0,.3))}
.skip{position:absolute;left:8px;top:-80px;z-index:99;background:#fff;color:var(--c1);padding:10px 16px;border-radius:8px;font-weight:700;text-decoration:none}
.skip:focus{top:8px}
:focus-visible{outline:3px solid #ffd34d;outline-offset:3px}
.sfx{position:fixed;right:12px;top:12px;z-index:9;border:0;border-radius:50%;width:40px;height:40px;background:rgba(255,255,255,.85);font-size:18px;cursor:pointer}
C

my $PCCSS = <<'C';
html,body{height:100%;overflow:hidden}
.stage{position:absolute;left:50%;top:calc(50% + 28px);width:1600px;height:900px;transform-origin:center;font-size:26px;color:#fff}
.scr{position:absolute;inset:0;padding:30px 80px 34px;flex-direction:column}
.top{display:flex;align-items:center;gap:24px;margin-bottom:16px}.top .bar{flex:1}
#s0{justify-content:center}#s0 h1{font-size:110px;line-height:1.05;text-shadow:0 6px 0 rgba(0,0,0,.25)}
#s0 p{font-size:32px;margin:26px 0 40px;max-width:900px;line-height:1.5}
#s0 .ch{right:40px;bottom:0;width:640px;height:auto;max-width:640px;max-height:720px}
#s0 h1,#s0 p,#s0 .tag,#s0 div{max-width:860px;position:relative;z-index:2}
.story{color:#1d2340;max-width:1240px;font-size:26px;line-height:1.5;padding:.9em 1.3em}
.cards{grid-template-columns:repeat(4,1fr);margin-top:14px}.card{min-height:128px;font-size:26px}
.panel.q{color:#1d2340;width:1080px;padding:1em 1.3em}.panel.q h2{font-size:38px;line-height:1.3;margin:.25em 0}
.opts{margin-top:.6em;gap:.45em}.opt{font-size:26px;padding:.6em .9em}.fb{margin-top:.6em;padding:.7em 1em;font-size:25px;line-height:1.5}
.side .ch{right:30px;bottom:30px;max-height:600px;max-width:380px}
.res{color:#1d2340;width:1000px;text-align:center}
.keys{position:absolute;left:80px;bottom:4px;font-size:18px;opacity:.75}
.fs{position:fixed;right:60px;top:12px;z-index:9;border:0;border-radius:20px;height:40px;padding:0 14px;background:rgba(255,255,255,.85);font-size:16px;cursor:pointer}
C

my $MOCSS = <<'C';
body{font-size:16px;color:#fff}
.scr{flex-direction:column;min-height:100vh;padding:18px 16px 110px}
.top{display:flex;align-items:center;gap:10px;margin-bottom:14px;padding-right:44px}.top .bar{flex:1}
#s0{justify-content:flex-end;padding-bottom:40px;position:relative;overflow:hidden}
#s0 h1{font-size:52px;line-height:1.05;text-shadow:0 4px 0 rgba(0,0,0,.25);position:relative;z-index:2}
#s0 p{font-size:17px;margin:14px 0 22px;line-height:1.55;position:relative;z-index:2}
#s0 .btn{position:relative;z-index:2;font-size:18px}
#s0 .ch{right:-10px;top:50px;width:auto;height:auto;max-width:82vw;max-height:46vh}
.story{color:#1d2340;font-size:15px;line-height:1.55}
.cards{grid-template-columns:1fr 1fr;margin-top:12px}.card{min-height:84px;font-size:15px;padding:.75em}
.panel{padding:1.1em}.panel.q h2{font-size:24px;margin:.3em 0;line-height:1.3;color:#1d2340}
.opt{font-size:16px}
.fb{color:#1d2340;font-size:15px}
.dock{position:fixed;left:0;right:0;bottom:0;padding:14px 16px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(0,0,0,.35) 40%);display:flex;justify-content:center;z-index:5}
.dock .btn{width:100%;font-size:18px;padding:.85em}
.side .ch{display:none}
.res{color:#1d2340;text-align:center}
C

sub page {
  my ($id, $mode) = @_; my $g = $G{$id}; my $pc = $mode eq 'pc';
  my $good = jarr($g->{good}); my $bad = jarr($g->{bad});
  my $qs = '[' . join(',', map { my ($q, $o, $a, $e) = @$_; "{q:'" . esc($q) . "',o:" . jarr($o) . ",a:$a,e:'" . esc($e) . "'}" } @{ $g->{qs} }) . ']';
  my $img = "../common/gongdu/$g->{img}";
  my $dock = sub { my ($id2, $label) = @_; $pc ? qq{<div style="margin-top:16px"><button class="btn" id="$id2">$label</button></div>} : qq{<div class="dock"><button class="btn" id="$id2">$label</button></div>} };
  my $other = $pc ? 'mobile.html' : 'pc.html';
  return <<"H";
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1@{[ $pc ? '' : ', viewport-fit=cover' ]}">
<meta name="theme-color" content="$g->{c1}">
<title>대응 미션 — $g->{nm} 편 (@{[ $pc ? 'PC' : '모바일' ]}) · 저울의 품격</title>
<style>:root{--c1:$g->{c1};--c2:$g->{c2}}
$CSS@{[ $pc ? $PCCSS : $MOCSS ]}</style>
</head>
<body class="@{[ $pc ? 'pc' : 'mo' ]}">
<a class="skip" href="#stage">본문 바로가기</a>
<button class="sfx" id="sfx" aria-label="효과음 끄기">🔊</button>
@{[ $pc ? '<button class="fs" id="fs">⛶ 전체화면</button>' : '' ]}
<div class="@{[ $pc ? 'stage' : 'wrap' ]}" id="stage">

<section class="scr on" id="s0">
  <span class="tag" style="align-self:flex-start;background:#ffd34d;color:#3a2a00">🛡️ $g->{nm} · 대응 미션</span>
  <h1 style="margin-top:.3em">당했다면<br>이렇게!</h1>
  <p>$g->{story}<br>증거를 모으고, 서면으로 알리고, 도움 기관을 찾아 내 권리를 지켜 봐요.</p>
  <div><button class="btn" id="go">▶ 미션 시작</button> <a class="btn ghost" href="../$id/games.html">← 게임 목록</a></div>
  <img class="ch" src="$img" alt="공듀">
</section>

<section class="scr" id="s1">
  <div class="top"><span class="tag" style="background:#ffd34d;color:#3a2a00">1단계 · 증거 모으기</span><div class="bar"><i id="pb1"></i></div></div>
  <div class="panel story"><b>상황</b> $g->{story}<br><b style="color:var(--c1)">쓸모 있는 증거 4개</b>를 골라 주세요.</div>
  <div class="cards" id="cards"></div>
  <div class="fb" id="fb1" style="color:#1d2340"></div>
  @{[ $dock->('ok1', '선택 완료 (0/4)') ]}
</section>

<section class="scr side" id="s2">
  <div class="top"><span class="tag" style="background:#ffd34d;color:#3a2a00" id="qtag">2단계 · 서면 대응</span><div class="bar"><i id="pb2"></i></div></div>
  <div class="panel q"><span class="tag" id="qno">Q1</span><h2 id="qt"></h2><div class="opts" id="opts"></div><div class="fb" id="fb2"></div></div>
  @{[ $dock->('ok2', '다음 →') ]}
  <img class="ch" src="../common/gongdu/c_main.png" alt="공듀">
</section>

<section class="scr" id="s3" style="justify-content:center;align-items:center">
  <div class="panel res">
    <span class="tag">대응 3단계 정리</span>
    <h2 id="gname" style="color:var(--c1);margin:.5em 0 .2em"></h2>
    <p id="gmsg" style="margin:.6em 0 1em;line-height:1.6"></p>
    <p style="margin-bottom:1em"><b>대응 3단계</b> 증거 모으기 → 서면(내용증명)으로 알리기 → 신고·분쟁조정</p>
    <div style="display:flex;gap:.6em;justify-content:center;flex-wrap:wrap">
      <a class="btn" href="../$id/practice.html">✍️ 신고서·조정 신청서 써 보기</a>
      <a class="btn ghost" href="../cardnews/$id-2/">🗂️ 대응 카드뉴스</a>
      <button class="btn ghost" id="again">↻ 다시 하기</button>
    </div>
  </div>
</section>
@{[ $pc ? '<div class="keys">키보드: 1·2·3 선택 · Enter 다음</div>' : '' ]}
</div>
<p style="position:fixed;left:0;right:0;bottom:4px;text-align:center;font-size:12px;opacity:.6;color:#fff;pointer-events:none">@{[ $pc ? '<a href="mobile.html" style="color:#fff;pointer-events:auto">📱 모바일용</a>' : '<a href="pc.html" style="color:#fff;pointer-events:auto">🖥️ PC용</a>' ]}</p>

<script>
const GOOD=$good, BAD=$bad, QS=$qs, PC=@{[ $pc ? 'true' : 'false' ]};
const \$=id=>document.getElementById(id);
const SFX={click:'click.wav',start:'start.mp3',correct:'correct.mp3',wrong:'wrong.wav',next:'next.mp3',tada:'result_tada.wav',cheer:'result_cheer.mp3',tryAgain:'result_try.mp3'};
let mute=localStorage.getItem('jeoul-sfx-mute')==='1';
function snd(k){if(mute)return;try{const a=new Audio('../real-or-fake/sfx/'+SFX[k]);a.volume=.5;a.play().catch(()=>{})}catch(e){}}
function buzz(n){if(!PC&&navigator.vibrate)navigator.vibrate(n)}
\$('sfx').textContent=mute?'🔇':'🔊';
\$('sfx').onclick=()=>{mute=!mute;localStorage.setItem('jeoul-sfx-mute',mute?'1':'0');\$('sfx').textContent=mute?'🔇':'🔊'};
if(PC){const fit=()=>{const s=Math.min(innerWidth/1600,(innerHeight-56)/900);\$('stage').style.transform='translate(-50%,-50%) scale('+s+')'};addEventListener('resize',fit);fit();
  \$('fs').onclick=()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}}
function show(n){document.querySelectorAll('.scr').forEach((s,i)=>s.classList.toggle('on',i===n));scrollTo(0,0)}
const shuf=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);
let picked=new Set(), stage1Done=false, qi=0, answered=false;
function start(){qi=0;picked.clear();stage1Done=false;snd('start');
  const items=shuf(GOOD.map(t=>({t,g:1})).concat(BAD.map(t=>({t,g:0}))));
  \$('cards').innerHTML=items.map((it,i)=>'<button class="card" data-g="'+it.g+'" data-i="'+i+'">'+it.t+'</button>').join('');
  \$('cards').querySelectorAll('.card').forEach(c=>c.onclick=()=>pick(c));
  \$('fb1').classList.remove('on');\$('ok1').textContent='선택 완료 (0/4)';\$('ok1').disabled=true;\$('pb1').style.width='0';show(1)}
function pick(c){if(stage1Done)return;snd('click');const i=c.dataset.i;
  if(picked.has(i)){picked.delete(i);c.classList.remove('sel')}else if(picked.size<4){picked.add(i);c.classList.add('sel')}
  \$('ok1').textContent='선택 완료 ('+picked.size+'/4)';\$('ok1').disabled=picked.size<4;\$('pb1').style.width=(picked.size*25)+'%'}
function judge1(){if(!stage1Done){stage1Done=true;
  \$('cards').querySelectorAll('.card').forEach(c=>{const g=c.dataset.g==='1',s=c.classList.contains('sel');c.classList.remove('sel');
    if(g){c.classList.add('ok')}else if(s){c.classList.add('no')}});
  snd('next');buzz(30);
  \$('fb1').innerHTML='<strong>챙겨 둘 증거</strong> 증거는 <b>날짜가 보이게</b>, <b>지우지 말고</b>, <b>글로 남는 것</b>이 힘이 세요. 초록 테두리는 꼭 챙길 증거, 빨간 테두리는 힘이 약한 선택이었어요.';
  \$('fb1').classList.add('on');\$('ok1').textContent='2단계로 →';\$('ok1').disabled=false;return}
  snd('next');qi=0;ask()}
function ask(){answered=false;const q=QS[qi];
  \$('qtag').textContent=qi<2?'2단계 · 서면 대응':'3단계 · 도움 기관 연결';
  \$('qno').textContent='Q'+(qi+1)+' / '+QS.length;\$('qt').textContent=q.q;\$('pb2').style.width=(qi/QS.length*100)+'%';
  \$('opts').innerHTML=q.o.map((o,i)=>'<button class="opt" data-i="'+i+'"><b>'+(i+1)+'</b>'+o+'</button>').join('');
  \$('opts').querySelectorAll('.opt').forEach(b=>b.onclick=()=>answer(+b.dataset.i));
  \$('fb2').classList.remove('on');\$('ok2').disabled=true;\$('ok2').textContent=qi<QS.length-1?'다음 →':'결과 보기 →';show(2)}
function answer(i){if(answered)return;answered=true;const q=QS[qi];
  \$('opts').querySelectorAll('.opt').forEach((b,j)=>{if(j===q.a)b.classList.add('ok');else if(j===i)b.classList.add('no')});
  snd('click');buzz(30);
  \$('fb2').innerHTML='<strong>'+(i===q.a?'추천 답':'함께 살펴볼 답')+'</strong> '+q.e;\$('fb2').classList.add('on');\$('ok2').disabled=false}
function next2(){if(!answered)return;qi++;if(qi<QS.length){snd('next');ask()}else result()}
function result(){\$('pb2').style.width='100%';
  \$('gname').textContent='대응 3단계를 모두 살펴봤어요';\$('gmsg').textContent='증거 모으기 → 서면(내용증명)으로 알리기 → 신고·분쟁조정. 이제 아래에서 신고서·조정 신청서도 직접 써 보세요.';snd('tada');show(3)}
\$('go').onclick=start;\$('again').onclick=start;\$('ok1').onclick=judge1;\$('ok2').onclick=next2;
addEventListener('keydown',e=>{const on=document.querySelector('.scr.on').id;
  if(on==='s2'&&/^[1-3]\$/.test(e.key))answer(+e.key-1);
  if(e.key==='Enter'){if(on==='s0')start();else if(on==='s1'&&!\$('ok1').disabled)judge1();else if(on==='s2')next2()}});
</script>
<script src="../common/fx/gongdu-fx.js"></script>
</body>
</html>
H
}

sub index_page {
  my $id = shift; my $g = $G{$id};
  return <<"H";
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>대응 미션 — $g->{nm} 편 · 저울의 품격</title>
<style>:root{--c1:$g->{c1};--c2:$g->{c2}}$CSS
body{display:grid;place-items:center;padding:24px;color:#fff;text-align:center}
h1{font-size:clamp(40px,8vw,80px);text-shadow:0 5px 0 rgba(0,0,0,.25)}p{margin:14px 0 26px;line-height:1.6}
.pick{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}.pick .btn{font-size:20px}.skip{position:absolute;left:8px;top:-70px;z-index:99;background:#fff;color:var(--c1);padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:700}.skip:focus{top:8px}</style></head>
<body><a class="skip" href="#main">본문 바로가기</a><main id="main">
<img src="../common/gongdu/$g->{img}" alt="공듀" style="height:220px">
<h1>대응 미션<br>$g->{nm} 편</h1>
<p>증거 고르기 → 서면 대응 → 도움 기관 연결<br>어떤 화면으로 할까요?</p>
<div class="pick"><a class="btn" href="pc.html">🖥️ PC·교실용</a><a class="btn ghost" href="mobile.html">📱 모바일용</a></div>
<p style="margin-top:26px"><a href="../$id/games.html" style="color:#fff">← 게임 목록</a></p>
</main></body></html>
H
}

sub spit { my ($f, $c) = @_; open my $o, '>:utf8', $f or die "$f: $!"; print $o $c; close $o; print "wrote $f\n" }
for my $id (@ORDER) {
  mkdir "protocol-$id";
  spit("protocol-$id/index.html", index_page($id));
  spit("protocol-$id/pc.html", page($id, 'pc'));
  spit("protocol-$id/mobile.html", page($id, 'mo'));
}
1;
