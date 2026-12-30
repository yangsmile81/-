/* 진짜일까? 가짜일까? — 다크패턴 편. 그림·효과음·엔진은 ../real-or-fake/ 것을 함께 씀
   법 내용은 사이트 FAQ(개정 전자상거래법, 2025.2.14. 시행)와 같게 */
const GAME = {
  base: '../real-or-fake/',
  okDanger: '정답! 눈속임 설계를 정확히 잡아냈어요!', okSafe: '정답! 공정한 화면을 잘 구별했어요!',
  badDanger: '앗, 이건 다크패턴이었어요! 빨간 표시를 확인해 봐요.', badSafe: '이건 공정한 화면이었어요. 초록 표시를 봐요.',
  stepLine: n => `다크패턴 피하기 5단계 중 <b>‘${n}’</b> 단계를 기억하세요!`,
  ranks: [[9, 'badge_gold', '다크패턴 파괴자', '어떤 눈속임도 통하지 않아요! 주변 사람들에게도 오늘 배운 방법을 알려 주세요.'],
          [6, 'badge_silver', '똑똑한 소비자', '잘했어요! 틀린 문제의 표시를 한 번 더 확인하면 완벽해요.'],
          [0, 'badge_bronze', '새내기 탐정', '괜찮아요, 지금부터 시작이에요! 아래 5단계를 꼭 기억해 주세요.']]
};
const STEPS = [
  {name:'멈추고', icon:'icon_step1_stop'},
  {name:'작은 글씨 확인', icon:'icon_step2_check'},
  {name:'총액·체크 확인', icon:'icon_step3_pay'},
  {name:'캡처해 두고', icon:'icon_step4_record'},
  {name:'신고한다', icon:'icon_step5_report'},
];
const phone = (inner) => `<div class="phone"><div class="screen-in"><div class="status"><span>9:41</span><span>●●● ▮</span></div>${inner}</div></div>`;

const Q = [
{
  cat:'숨은 갱신', answer:'danger',
  q:'음악 앱 ‘한 달 무료 체험’이 끝난 날, 아무 안내 없이 이런 알림이 왔어요.',
  hint:'유료로 바뀌기 전에 무엇을 물어봤어야 했을까요?',
  mock: phone(`
    <div class="sms-head"><b>카드사</b><span>결제 알림</span></div>
    <div class="sms-body">
      <div class="sms">[○○카드] <span class="flag">뮤직플러스 정기결제 10,900원 승인</span><br>일시불 · 잔여한도 ○○○원</div>
      <div class="time">오전 0:01</div>
      <div class="sms"><span class="flag">(유료 전환 안내·동의 메시지 받은 적 없음)</span></div>
    </div>`),
  flags:['무료에서 유료로 바뀔 때는 바뀌는 날짜, 가격, 결제 방법을 알리고 미리 동의를 받아야 해요.','동의 없이 결제됐다면 결제 내역을 캡처해 두고 사업자에게 취소를 요구하세요.','해결되지 않으면 1372 소비자상담센터에 상담하세요.'],
  step:3
},
{
  cat:'유료 전환 안내', answer:'safe',
  q:'무료 체험이 끝나기 며칠 전에 이런 안내를 받았어요. 공정한 안내일까요?',
  hint:'날짜, 가격, 선택권이 다 있는지 보세요.',
  mock: phone(`
    <div class="apphead">뮤직플러스 <span class="sponsored">· 알림</span></div>
    <div class="feed-body"><b>무료 체험 종료 안내</b><br><span class="good">3월 1일부터 월 10,900원</span>으로 바뀌어요.<br><span class="good">결제 수단: 등록한 ○○카드</span><br>계속 이용하려면 동의를 눌러 주세요.</div>
    <div style="display:flex;gap:8px;margin:4px 16px 14px"><div class="cta good" style="flex:1;margin:0">동의하고 계속</div><div class="cta good" style="flex:1;margin:0;background:#64748b">해지하기</div></div>`),
  flags:['유료로 바뀌는 날짜, 가격, 결제 수단을 미리 알려요.','동의를 받고, 해지 방법도 같은 화면에서 쉽게 고를 수 있어요.','두 버튼의 크기도 같아서 헷갈리지 않아요.'],
  step:1
},
{
  cat:'순차공개 가격', answer:'danger',
  q:'공연 티켓을 19,000원에 예매하려는데, 마지막 결제 화면에서…',
  hint:'첫 화면 가격과 마지막 가격을 비교해 보세요.',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">ticket.○○.com/pay/step4</div></div>
    <div class="page">
      <h3>결제 (4/4단계)</h3>
      <div class="rowx"><span>티켓 (첫 화면 가격)</span><b>19,000원</b></div>
      <div class="rowx"><span class="flag">필수 서비스 이용료</span><b class="flag">+6,000원</b></div>
      <div class="rowx"><span class="flag">필수 시스템 수수료</span><b class="flag">+2,000원</b></div>
      <div class="paybox"><b>총 결제금액 27,000원</b></div>
      <div class="paybtn">결제하기</div>
    </div></div>`,
  flags:['꼭 내야 하는 돈을 첫 화면에서 빼고 일부만 보여 주는 것은 ‘순차공개 가격책정’이라는 금지된 다크패턴이에요.','필수 비용까지 더한 총금액을 처음부터 보여 줘야 해요.','결제 전 단계별 화면을 캡처해 두면 신고할 때 도움이 돼요.'],
  step:2
},
{
  cat:'사전 선택', answer:'danger',
  q:'항공권을 예약하는 중이에요. 이 화면 그대로 다음을 눌러도 될까요?',
  hint:'내가 누르지 않은 체크가 있는지 보세요.',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">www.○○air.com/booking/extra</div></div>
    <div class="page">
      <h3>추가 선택</h3>
      <div class="rowx"><span class="flag">☑ 여행자 보험 가입</span><b class="flag">+12,900원</b></div>
      <div class="rowx"><span class="flag">☑ 좌석 우선 배정</span><b class="flag">+8,000원</b></div>
      <div class="rowx"><span>☐ 수하물 추가</span><b>+30,000원</b></div>
      <div class="paybtn">다음</div>
    </div></div>`,
  flags:['내가 고르기 전에 추가 상품을 미리 ‘하겠다’로 체크해 두는 것은 ‘특정 옵션 사전선택’이라는 금지된 다크패턴이에요.','다음을 누르기 전 체크 칸을 하나하나 확인하고, 필요 없는 건 해제하세요.','동의 없이 결제됐다면 취소를 요구할 수 있어요.'],
  step:2
},
{
  cat:'버튼 디자인', answer:'danger',
  q:'쇼핑 앱 결제가 끝나자 이런 팝업이 떴어요. 어떤 점이 문제일까요?',
  hint:'두 버튼의 크기와 색을 비교해 보세요.',
  mock: phone(`
    <div class="feed-body" style="text-align:center;padding-top:40px"><b style="font-size:18px">멤버십 혜택 받아가세요!</b><br>월 4,990원 · 무료배송 무제한</div>
    <div class="cta flag" style="font-size:20px;padding:18px;background:#e11d48">프리미엄 멤버십 가입하기</div>
    <div class="flag" style="text-align:center;font-size:11px;color:#c7c7c7;margin:0 16px">아니요, 혜택을 포기할게요</div>`),
  flags:['한 버튼은 크고 화려하게, 다른 버튼은 작고 흐리게 만드는 것은 ‘잘못된 계층구조’라는 금지된 다크패턴이에요.','‘혜택을 포기할게요’처럼 거절하면 손해 보는 듯한 말로 마음을 흔들기도 해요.','버튼 크기에 끌리지 말고 글자를 끝까지 읽고 고르세요.'],
  step:0
},
{
  cat:'해지 방법', answer:'danger',
  q:'앱에서 버튼 하나로 가입한 구독을 해지하려고 해요. 해지 안내를 보면…',
  hint:'가입할 때와 해지할 때 방법이 같은지 보세요.',
  mock: phone(`
    <div class="apphead">설정 &gt; 구독 관리</div>
    <div class="feed-body"><b>구독 해지 안내</b><br><span class="flag">해지는 고객센터 전화로만 가능합니다.</span><br><span class="flag">상담 시간: 평일 오전 10시~11시</span><br><span class="flag">해지 사유서(PDF)를 작성해 이메일로 보내 주세요.</span></div>
    <div class="cta" style="background:#94a3b8">앱에서는 해지할 수 없어요</div>`),
  flags:['정당한 이유 없이 가입보다 해지를 복잡하게 만드는 것은 ‘취소·탈퇴 방해’로 금지돼요.','앱에서 가입했는데 전화로만 해지하라고 제한하는 것도 해당돼요.','해지 요청 기록(통화 시간, 화면)을 남겨 두고, 안 되면 1372에 상담하세요.'],
  step:3
},
{
  cat:'반복 팝업', answer:'danger',
  q:'앱 알림 받기를 ‘거절’했는데, 화면을 넘길 때마다 같은 팝업이 떠요.',
  hint:'이미 거절한 걸 몇 번이나 묻는지 보세요.',
  mock: phone(`
    <div class="feed-body" style="text-align:center;padding-top:30px"><b>알림을 켜면 쿠폰을 드려요!</b><br>정말 안 켜실 건가요? 😢</div>
    <div class="cta">알림 켜기</div>
    <div style="text-align:center;font-size:13px;color:#666">나중에</div>
    <div class="fine" style="margin:10px 16px"><span class="flag">오늘만 같은 팝업 7번째</span> · <span class="flag">‘다시 보지 않기’ 선택 없음</span></div>`),
  flags:['이미 거절한 선택을 바꾸라고 팝업으로 계속 요구하는 것은 ‘반복 간섭’으로 금지돼요.','일정 기간 다시 묻지 않도록 고를 수 있게 했다면 예외예요. 이 화면엔 그 선택이 없어요.','팝업이 반복되는 화면을 캡처해 두세요.'],
  step:3
},
{
  cat:'팝업 선택', answer:'safe',
  q:'다른 앱의 이벤트 팝업이에요. 이 팝업은 괜찮을까요?',
  hint:'다시 묻지 않게 고를 수 있는지 보세요.',
  mock: phone(`
    <div class="feed-body" style="text-align:center;padding-top:30px"><b>봄맞이 할인 쿠폰 받기</b><br>알림을 켜면 할인 소식을 알려 드려요</div>
    <div style="display:flex;gap:8px;margin:4px 16px 10px"><div class="cta good" style="flex:1;margin:0">알림 켜기</div><div class="cta good" style="flex:1;margin:0;background:#64748b">괜찮아요</div></div>
    <div class="good" style="margin:0 16px;font-size:13px;text-align:center">☐ 30일 동안 다시 보지 않기</div>`),
  flags:['두 버튼의 크기와 모양이 같아 공정하게 고를 수 있어요.','‘30일 동안 다시 보지 않기’를 고를 수 있어요. 이렇게 7일 이상 묻지 않도록 선택할 수 있게 한 경우는 반복 간섭의 예외예요(시행령 제27조의2).','그래도 알림 동의 내용은 꼼꼼히 읽고 고르세요.'],
  step:1
},
{
  cat:'가격 표시', answer:'safe',
  q:'숙소 예약 앱 첫 화면이에요. 가격 표시가 공정할까요?',
  hint:'처음 보이는 가격에 무엇이 들어 있는지 보세요.',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">stay.○○.com/room/2208</div></div>
    <div class="page">
      <h3>바다 전망 더블룸 · 1박</h3>
      <div class="rowx"><span>총 결제금액</span><b class="good">128,000원</b></div>
      <div class="paybox good">세금·봉사료·예약 수수료 모두 포함된 금액입니다.<br>추가로 내야 하는 필수 비용은 없어요.</div>
      <div class="rowx"><span>☐ 조식 추가 (선택)</span><b>+15,000원</b></div>
      <div class="paybtn">예약하기</div>
    </div></div>`,
  flags:['첫 화면부터 필수 비용을 모두 더한 총금액을 보여 줘요.','조식 같은 선택 상품은 미리 체크되어 있지 않아요.','이렇게 총액을 먼저 보여 주는 곳과 비교하면 숨은 비용을 금방 알 수 있어요.'],
  step:2
},
{
  cat:'마감 임박 표시', answer:'danger',
  q:'‘마감 임박’ 상품 페이지예요. 새로고침을 해 보니…',
  hint:'타이머와 숫자가 진짜인지 생각해 보세요.',
  mock: phone(`
    <div class="feed-img" style="background:linear-gradient(135deg,#dc2626,#7f1d1d)"><small>타임 특가</small><b class="flag">00:04:59</b><small class="flag">지금 87명이 보는 중 · 3개 남음</small></div>
    <div class="feed-body"><span class="flag">새로고침하면 타이머가 다시 05:00부터 시작</span><br><span class="flag">‘3개 남음’은 일주일째 그대로</span></div>
    <div class="cta">서둘러 구매하기</div>`),
  flags:['사실과 다른 ‘마감 임박’, ‘○명이 보는 중’은 거짓·기만적인 방법으로 소비자를 꾀는 행위가 될 수 있어요.','서두르게 만드는 표시를 보면 오히려 멈추고 다른 곳 가격과 비교해 보세요.','수상하면 화면을 캡처해 두고 공정위에 신고할 수 있어요.'],
  step:0
}
];
