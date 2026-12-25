/* 진짜일까? 가짜일까? — 할부거래 편. 그림·효과음·엔진은 ../real-or-fake/ 것을 함께 씀
   법 내용은 사이트 FAQ(할부거래법)와 같게 */
const GAME = {
  base: '../real-or-fake/',
  okDanger: '정답! 잘못된 안내를 정확히 잡아냈어요!', okSafe: '정답! 올바른 거래를 잘 구별했어요!',
  badDanger: '앗, 이건 잘못된 안내였어요! 빨간 표시를 확인해 봐요.', badSafe: '이건 법에 맞는 경우였어요. 초록 표시를 봐요.',
  stepLine: n => `안심 할부 5단계 중 <b>‘${n}’</b> 단계를 기억하세요!`,
  ranks: [[9, 'badge_gold', '할부·상조 마스터', '내 권리를 완벽하게 알고 있어요! 부모님께도 오늘 배운 내용을 알려 주세요.'],
          [6, 'badge_silver', '똑똑한 소비자', '잘했어요! 틀린 문제의 표시를 한 번 더 확인하면 완벽해요.'],
          [0, 'badge_bronze', '새내기 탐정', '괜찮아요, 지금부터 시작이에요! 아래 5단계를 꼭 기억해 주세요.']]
};
const STEPS = [
  {name:'멈추고', icon:'icon_step1_stop'},
  {name:'총액 확인', icon:'icon_step2_check'},
  {name:'철회 기간 챙기고', icon:'icon_step3_pay'},
  {name:'서면으로 남기고', icon:'icon_step4_record'},
  {name:'상담·신고', icon:'icon_step5_report'},
];
const phone = (inner) => `<div class="phone"><div class="screen-in"><div class="status"><span>9:41</span><span>●●● ▮</span></div>${inner}</div></div>`;
const chat = (who, msgs) => phone(`<div class="apphead">${who} <span class="sponsored">· 메시지</span></div><div class="chat-body">${msgs}</div>`);

const Q = [
{
  cat:'할부 계약', answer:'danger',
  q:'어제 12개월 할부로 안마의자를 샀어요. 취소하려고 연락했더니…',
  hint:'할부계약의 청약철회 기간을 떠올려 보세요.',
  mock: chat('○○가구 매장', `
    <div class="msg me">어제 산 안마의자, 취소하고 싶어요</div>
    <div class="msg them"><span class="flag">할부 상품은 취소가 안 돼요</span></div>
    <div class="msg them"><span class="flag">계약서에 서명하셨잖아요</span>~</div>`),
  flags:['할부계약은 계약서를 받은 날부터 7일 안에 청약철회를 할 수 있어요. 물건을 더 늦게 받았다면 받은 날부터 7일이에요.','서명했다는 이유만으로 철회를 막을 수 없어요.','철회 의사는 서면으로 보내세요.'],
  step:2
},
{
  cat:'청약철회', answer:'safe',
  q:'계약서를 받은 지 5일째, 공듀가 이렇게 철회했어요. 잘한 걸까요?',
  hint:'기간과 방법을 함께 보세요.',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">인터넷우체국 · 내용증명 발송 완료</div></div>
    <div class="page">
      <h3>청약철회 통지서</h3>
      <div class="rowx"><span>계약일 · 계약서 받은 날</span><b>6월 1일</b></div>
      <div class="rowx"><span>발송일</span><b class="good">6월 5일 (5일째)</b></div>
      <div class="rowx"><span>발송 방법</span><b class="good">내용증명 우편 (서면)</b></div>
      <div class="paybox good">위 할부계약의 청약을 철회합니다. 카드사(○○카드)에도 같은 내용을 보냈습니다.</div>
    </div></div>`,
  flags:['계약서를 받은 날부터 7일 안에 철회했어요.','서면으로 보냈고, 보낸 날에 효력이 생겨요. 내용증명은 보낸 기록이 남아 좋아요.','카드 할부라면 카드사에도 함께 알리면 더 안전해요.'],
  step:3
},
{
  cat:'철회 방법', answer:'danger',
  q:'할부로 산 정수기를 6일째에 전화로만 취소한다고 말했어요. 이걸로 충분할까요?',
  hint:'철회 의사를 어떤 방식으로 보내야 할까요?',
  mock: phone(`
    <div class="sms-head"><b>통화 기록</b><span>○○정수기 고객센터</span></div>
    <div class="sms-body">
      <div class="sms">📞 <span class="flag">통화 3분 12초</span><br>“네, 취소 접수할게요~”</div>
      <div class="time">6일째 오후 4:30</div>
      <div class="sms"><span class="flag">서면 통지: 보내지 않음</span><br>다음 날 7일째…</div>
    </div>`),
  flags:['할부계약의 청약철회는 서면으로 보내야 하고, 보낸 날에 효력이 생겨요.','전화로 말한 것만으로는 나중에 다툼이 생길 수 있어요.','7일이 지나기 전에 내용증명 같은 서면을 꼭 보내세요.'],
  step:3
},
{
  cat:'카드사 항변', answer:'danger',
  q:'신용카드 6개월 할부로 30만 원 운동 기구를 샀는데, 업체가 문을 닫아 물건을 못 받았어요. 카드사는…',
  hint:'카드사에 할 수 있는 말이 있지 않을까요?',
  mock: chat('○○카드 상담', `
    <div class="msg me">물건을 못 받았는데 업체가 폐업했어요</div>
    <div class="msg them"><span class="flag">그건 가맹점과 해결하세요</span></div>
    <div class="msg them"><span class="flag">남은 할부금은 계속 내셔야 해요</span></div>`),
  flags:['물건을 받지 못한 경우 등에는 카드사에 남은 할부금을 내지 않겠다고 항변할 수 있어요.','신용카드 할부는 할부가격 20만 원 이상일 때 쓸 수 있고, 카드사에 서면으로 알려야 해요.','해결되지 않으면 1372 소비자상담센터에 상담하세요.'],
  step:3
},
{
  cat:'상조 철회', answer:'danger',
  q:'상조에 가입하고 계약서를 받은 지 10일째, 마음이 바뀌었어요. 상조회사는…',
  hint:'상조(선불식 할부)의 철회 기간은 며칠일까요?',
  mock: chat('○○상조 고객센터', `
    <div class="msg me">가입 철회하고 싶어요</div>
    <div class="msg them"><span class="flag">철회 기간 7일이 지났어요</span></div>
    <div class="msg them"><span class="flag">지금은 해약만 되고 수수료가 붙어요</span></div>`),
  flags:['상조 같은 선불식 할부계약은 계약서를 받은 날부터 14일 안에 청약철회를 할 수 있어요.','10일째라면 아직 철회할 수 있어요. 해약과 달리 철회는 낸 돈을 돌려받아요.','철회 의사는 서면으로 보내고 기록을 남기세요.'],
  step:2
},
{
  cat:'상조 해약', answer:'danger',
  q:'상조 납입을 만기까지 다 마친 뒤 해약했어요. 환급금 안내를 보니…',
  hint:'만기 후 해약하면 얼마 이상 돌려받아야 할까요?',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">○○상조 · 해약환급금 안내</div></div>
    <div class="page">
      <h3>해약환급금 안내</h3>
      <div class="rowx"><span>납입 총액 (만기)</span><b>3,600,000원</b></div>
      <div class="rowx"><span>환급금</span><b class="flag">1,800,000원 (50%)</b></div>
      <div class="paybox"><span class="flag">회사 내부 규정에 따른 금액입니다.</span><br>환급은 <span class="flag">신청 후 3개월 안</span>에 드립니다.</div>
    </div></div>`,
  flags:['공정위가 고시한 해약환급금 산정 기준보다 적게 주면 안 돼요. 관리비 5%·모집수당 10%인 정기형 계약을 만기까지 완납한 뒤 해약하면 85% 수준이에요(약관에 따라 달라요).','해약환급금은 해약한 날부터 3영업일 안에 줘야 하고, 늦으면 지연배상금도 줘야 해요.','‘내상조 찾아줘’에서 예상 환급금을 계산해 보고, 적게 주면 공정위에 신고하세요.'],
  step:4
},
{
  cat:'상조 환급', answer:'safe',
  q:'다른 상조회사에서 해약했더니 이렇게 처리해 줬어요. 괜찮을까요?',
  hint:'환급 기준과 날짜를 보세요.',
  mock: chat('◇◇상조', `
    <div class="msg them">6월 3일 해약 접수되었습니다</div>
    <div class="msg them"><span class="good">공정위 고시 기준으로 계산한 환급금</span> 내역서를 보내 드려요</div>
    <div class="msg them"><span class="good">6월 5일 계좌로 입금</span> 완료했습니다</div>
    <div class="msg me">계산기로 확인해 보니 맞네요!</div>`),
  flags:['공정위가 고시한 해약환급금 산정 기준에 따라 계산했어요.','해약한 날부터 3영업일 안에 환급금을 줬어요.','‘내상조 찾아줘’ 계산기로 한 번 더 확인한 것도 좋은 습관이에요.'],
  step:1
},
{
  cat:'할부 권유', answer:'danger',
  q:'전화로 할부 상품을 권하는데, 총액을 물어보니 이렇게 답해요.',
  hint:'월 납입액만 듣고 결정해도 될까요?',
  mock: chat('○○렌탈·할부 상담', `
    <div class="msg them">한 달 <b>29,900원</b>이면 끝!</div>
    <div class="msg me">전부 합치면 얼마고 수수료는요?</div>
    <div class="msg them"><span class="flag">그건 계약하고 나서 알려 드려요</span></div>
    <div class="msg them"><span class="flag">오늘 결정하셔야 이 가격이에요</span></div>`),
  flags:['할부계약 전에는 할부가격(총액), 각 회 내는 금액, 할부수수료율 같은 내용을 알려 줘야 해요.','‘한 달 얼마’만 강조하고 총액을 숨기면 생각보다 훨씬 비싸게 살 수 있어요.','‘오늘만 이 가격’에 서두르지 말고 총액부터 계산하세요.'],
  step:1
},
{
  cat:'할부금 연체', answer:'danger',
  q:'할부금을 한 번 늦게 냈더니 이런 문자가 왔어요. 따라야 할까요?',
  hint:'남은 돈을 한꺼번에 내라고 할 수 있는 조건을 떠올려 보세요.',
  mock: phone(`
    <div class="sms-head"><b>○○할부금융</b><span>문자 메시지</span></div>
    <div class="sms-body">
      <div class="sms">[○○할부금융] 고객님은 <span class="flag">1회 연체</span>로 <span class="flag">남은 할부금 전액(1,650,000원)을 3일 안에 일시 상환</span>하셔야 합니다.</div>
      <div class="time">오전 10:20</div>
    </div>`),
  flags:['남은 할부금을 한꺼번에 내라고 할 수 있는 건 할부금을 연속 2회 이상 내지 않고, 밀린 금액이 할부가격의 10%를 넘을 때예요.','한 번 늦은 것만으로는 전액을 요구할 수 없어요.','밀린 할부금은 빨리 내고, 문자는 남겨 두세요.'],
  step:0
},
{
  cat:'상조 조회', answer:'safe',
  q:'부모님이 어느 상조에 가입했는지 몰라서 이렇게 찾아봤어요. 좋은 방법일까요?',
  hint:'어디에서 조회했는지 보세요.',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">www.mysangjo.or.kr</div></div>
    <div class="page">
      <h3 class="good">내상조 찾아줘</h3>
      <div class="rowx"><span>가입 상조회사</span><b>◇◇상조</b></div>
      <div class="rowx"><span>납입 금액</span><b>1,200,000원</b></div>
      <div class="rowx"><span>선수금 보전</span><b class="good">공제조합 가입 · 정상</b></div>
      <div class="biz good">상조회사는 아직 공급하지 않은 선수금의 50%를 보전해야 해요.</div>
    </div></div>`,
  flags:['‘내상조 찾아줘’에서 가입한 상조회사, 납입 금액, 선수금 보전 상태를 한 번에 조회할 수 있어요.','상조회사는 아직 공급하지 않은 선수금의 50%를 은행 예치나 공제조합 가입 등으로 보전해야 해요.','회사가 폐업해도 보전된 돈에서 피해보상금을 받을 수 있어요.'],
  step:1
}
];
