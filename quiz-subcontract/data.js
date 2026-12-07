/* 진짜일까? 가짜일까? — 하도급 편. 그림·효과음·엔진은 ../real-or-fake/ 것을 함께 씀
   법 내용은 사이트 FAQ(하도급법)와 같게. 플레이어는 작은 부품 회사(수급사업자) 사장님 */
const GAME = {
  base: '../real-or-fake/',
  okDanger: '정답! 불공정 하도급을 정확히 잡아냈어요!', okSafe: '정답! 공정한 거래를 잘 구별했어요!',
  badDanger: '앗, 이건 하도급법 위반이었어요! 빨간 표시를 확인해 봐요.', badSafe: '이건 법에 맞는 거래였어요. 초록 표시를 봐요.',
  stepLine: n => `공정 하도급 5단계 중 <b>‘${n}’</b> 단계를 기억하세요!`,
  ranks: [[9, 'badge_gold', '하도급 지킴이', '어떤 갑질도 통하지 않아요! 함께 일하는 사장님들께도 오늘 배운 내용을 알려 주세요.'],
          [6, 'badge_silver', '똑똑한 사장님', '잘했어요! 틀린 문제의 표시를 한 번 더 확인하면 완벽해요.'],
          [0, 'badge_bronze', '새내기 사장님', '괜찮아요, 지금부터 시작이에요! 아래 5단계를 꼭 기억해 주세요.']]
};
const STEPS = [
  {name:'말로만 약속엔 멈추고', icon:'icon_step1_stop'},
  {name:'서면 확인', icon:'icon_step2_check'},
  {name:'대금·기일 챙기고', icon:'icon_step3_pay'},
  {name:'기록 남기고', icon:'icon_step4_record'},
  {name:'신고한다', icon:'icon_step5_report'},
];
const phone = (inner) => `<div class="phone"><div class="screen-in"><div class="status"><span>9:41</span><span>●●● ▮</span></div>${inner}</div></div>`;
const chat = (who, msgs) => phone(`<div class="apphead">${who} <span class="sponsored">· 메신저</span></div><div class="chat-body">${msgs}</div>`);

const Q = [
{
  cat:'일 시작 전', answer:'danger',
  q:'큰 회사에서 급한 주문이 왔어요. 이대로 일을 시작해도 될까요?',
  hint:'계약 내용이 어디에 남아 있는지 보세요.',
  mock: chat('큰가구(주) 구매팀 김 과장', `
    <div class="msg them">의자 부품 1,000개 급해요!</div>
    <div class="msg them"><span class="flag">계약서는 나중에 쓰고</span> 일단 시작해 주세요</div>
    <div class="msg them"><span class="flag">단가는 끝나고 맞춰 봅시다</span> ㅎㅎ</div>
    <div class="msg me">네… 알겠습니다</div>`),
  flags:['원사업자는 일을 시작하기 전에 위탁 내용, 대금, 지급 방법과 기일을 적은 서면(계약서)을 줘야 해요.','말로만 맡기는 것은 위반이에요. 단가를 나중에 정하자는 건 나중에 깎겠다는 신호일 수 있어요.','계약서를 먼저 요청하고, 받을 때까지의 대화는 모두 남겨 두세요.'],
  step:1
},
{
  cat:'계약서', answer:'safe',
  q:'다른 회사는 일을 맡기기 전에 이런 계약서를 보내왔어요. 괜찮을까요?',
  hint:'꼭 들어가야 할 내용이 다 있는지 보세요.',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">전자계약 · ○○전자(주) 하도급 계약서</div></div>
    <div class="page">
      <h3>제조 위탁 계약서</h3>
      <div class="rowx"><span>위탁 내용</span><b class="good">스위치 부품 A형 5,000개</b></div>
      <div class="rowx"><span>하도급대금</span><b class="good">개당 1,200원</b></div>
      <div class="rowx"><span>납품일 · 검사</span><b class="good">5월 10일 · 받은 날부터 10일 안</b></div>
      <div class="rowx"><span>지급 방법·기일</span><b class="good">현금 · 납품 후 30일 안</b></div>
      <div class="paybtn">서명하고 작업 시작</div>
    </div></div>`,
  flags:['일을 시작하기 전에 서면으로 계약서를 줬어요.','위탁 내용, 대금, 납품·검사, 지급 방법과 기일이 모두 적혀 있어요.','대금을 60일보다 빨리 주기로 한 것도 법에 맞아요. 서명한 계약서는 꼭 보관하세요.'],
  step:1
},
{
  cat:'대금 지급일', answer:'danger',
  q:'납품을 마쳤더니 원사업자가 이렇게 말해요. 받아들여도 될까요?',
  hint:'법에서 정한 지급 기한과 비교해 보세요.',
  mock: chat('큰가구(주) 구매팀 김 과장', `
    <div class="msg me">납품 완료했습니다! 대금은 언제쯤…?</div>
    <div class="msg them">저희 회사 규정상 <span class="flag">납품받고 120일 뒤</span>에 드려요</div>
    <div class="msg them"><span class="flag">늦어도 이자는 없어요</span>~</div>`),
  flags:['하도급대금은 물건을 받은 날부터 60일 안에 줘야 해요. 회사 규정이 있어도 마찬가지예요.','60일이 지나면 공정위가 정한 이율의 지연이자도 함께 줘야 해요.','납품일과 대화 내용을 기록해 두세요.'],
  step:2
},
{
  cat:'검사와 대금', answer:'safe',
  q:'이번 거래는 이렇게 진행됐어요. 문제가 있을까요?',
  hint:'검사 결과를 알린 날과 대금을 준 날을 보세요.',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">거래 기록 · ○○전자(주)</div></div>
    <div class="page">
      <h3>납품 · 검사 · 대금 기록</h3>
      <div class="rowx"><span>5월 10일</span><b>부품 5,000개 납품</b></div>
      <div class="rowx"><span>5월 16일</span><b class="good">검사 합격 통지서(서면) 받음</b></div>
      <div class="rowx"><span>6월 9일</span><b class="good">대금 600만 원 현금 입금</b></div>
      <div class="biz good">납품 후 6일 만에 검사 통지 · 30일 만에 대금 지급</div>
    </div></div>`,
  flags:['물건을 받은 날부터 10일 안에 검사 결과를 서면으로 알렸어요.','받은 날부터 60일 안(30일)에 대금을 줬어요.','이렇게 거래 기록을 정리해 두면 분쟁이 생겨도 든든해요.'],
  step:3
},
{
  cat:'검사 지연', answer:'danger',
  q:'납품한 지 한 달이 지나서야 이런 연락이 왔어요. 그대로 따라야 할까요?',
  hint:'검사 결과는 언제까지 알려야 할까요?',
  mock: chat('큰가구(주) 품질팀', `
    <div class="msg them">지난달 납품하신 부품요,</div>
    <div class="msg them"><span class="flag">이제 검사해 보니 불합격</span>이네요</div>
    <div class="msg them"><span class="flag">그래서 대금은 못 드려요</span></div>
    <div class="msg me">한 달 동안 아무 말씀 없으셨잖아요…</div>`),
  flags:['정당한 사유가 없으면 물건을 받은 날부터 10일 안에 검사 결과를 서면으로 알려야 해요.','10일 안에 알리지 않으면 검사에 합격한 것으로 봐요.','납품일과 연락 받은 날을 기록해 두고, 대금 지급을 요구하세요.'],
  step:2
},
{
  cat:'단가 인하', answer:'danger',
  q:'원사업자가 새 단가를 이렇게 적용하겠대요. 괜찮을까요?',
  hint:'새 단가를 어느 일부터 적용하는지 보세요.',
  mock: chat('큰가구(주) 구매팀 김 과장', `
    <div class="msg them">다음 달부터 단가를 10% 내리기로 했죠?</div>
    <div class="msg them">그런데 <span class="flag">지난달 이미 납품한 물량</span>도</div>
    <div class="msg them"><span class="flag">새 단가로 계산해서</span> 드릴게요</div>`),
  flags:['단가를 내리기로 합의하기 전에 맡긴 일까지 새 단가를 소급해 적용하는 것은 부당한 감액이에요.','원사업자는 정당한 사유 없이 하도급대금을 깎을 수 없어요.','부당 감액으로 손해를 입었다면 실제 손해의 최대 3배까지 배상받을 수 있어요.'],
  step:2
},
{
  cat:'기술자료 요구', answer:'danger',
  q:'원사업자 담당자가 메신저로 이렇게 부탁해요. 보내 줘도 될까요?',
  hint:'어떤 방식으로 요구하는지 보세요.',
  mock: chat('큰가구(주) 개발팀 박 대리', `
    <div class="msg them">사장님, 그 부품 <span class="flag">설계 도면 원본 파일</span> 좀 보내 주세요</div>
    <div class="msg them"><span class="flag">그냥 참고만 할게요</span> ㅎㅎ</div>
    <div class="msg them"><span class="flag">서류 같은 건 필요 없죠?</span></div>`),
  flags:['원사업자는 원칙적으로 수급사업자에게 기술자료를 요구할 수 없어요.','정당한 사유가 있어도 목적, 권리 귀속, 대가 등을 미리 정해 서면으로 요청하고 비밀유지계약을 맺어야 해요.','기술자료를 빼돌려 쓰면 최대 5배까지 배상 책임이 있어요.'],
  step:0
},
{
  cat:'기술자료 요구서', answer:'safe',
  q:'이번엔 이런 서류와 함께 기술자료를 요청받았어요. 어떨까요?',
  hint:'꼭 있어야 할 내용이 서면에 다 있는지 보세요.',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">공문 · ○○전자(주) 기술자료 요구서</div></div>
    <div class="page">
      <h3>기술자료 요구서</h3>
      <div class="rowx"><span>요구 목적</span><b class="good">공동 품질 인증 심사 제출용</b></div>
      <div class="rowx"><span>권리 귀속</span><b class="good">수급사업자에게 있음</b></div>
      <div class="rowx"><span>대가 · 반환</span><b class="good">50만 원 · 심사 후 즉시 반환</b></div>
      <div class="paybox good">비밀유지계약서 첨부 (사용 목적 외 사용·제3자 제공 금지)</div>
    </div></div>`,
  flags:['요구 목적, 권리 귀속, 대가를 미리 정해 서면으로 요청했어요.','비밀유지계약도 함께 맺었어요.','넘겨준 자료 목록과 서류는 꼭 보관해 두세요.'],
  step:1
},
{
  cat:'신고 뒤 보복', answer:'danger',
  q:'대금 문제로 공정위에 상담했다는 걸 알고, 원사업자가 이렇게 말해요.',
  hint:'신고를 이유로 어떤 불이익을 주는지 보세요.',
  mock: chat('큰가구(주) 구매팀 김 과장', `
    <div class="msg them">공정위에 연락하셨다면서요?</div>
    <div class="msg them"><span class="flag">신고 취하 안 하시면</span></div>
    <div class="msg them"><span class="flag">다음 달부터 주문 끊습니다</span></div>`),
  flags:['신고, 분쟁조정 신청, 조사 협조를 이유로 거래를 끊거나 물량을 줄이는 것은 보복조치로 금지돼요.','이런 메시지는 그대로 캡처해 두세요. 중요한 증거가 돼요.','보복이 있으면 공정위에 신고할 수 있어요.'],
  step:4
},
{
  cat:'대금 조정 신청', answer:'danger',
  q:'원재료값이 크게 올라 대금 조정을 신청했어요. 원사업자의 답은…',
  hint:'조정 신청을 받으면 원사업자는 어떻게 해야 할까요?',
  mock: chat('큰가구(주) 구매팀 김 과장', `
    <div class="msg me">철판값이 40% 올라서 대금 조정을 신청합니다</div>
    <div class="msg them"><span class="flag">계약은 계약이죠</span></div>
    <div class="msg them"><span class="flag">협의할 생각 없습니다</span> 그냥 납품하세요</div>`),
  flags:['원가가 올라 조정이 필요하면 하도급대금 조정을 신청할 수 있어요. 중소기업협동조합을 통해서도 돼요.','원사업자는 신청을 받은 날부터 10일 안에 협의를 시작해야 하고, 정당한 사유 없이 거부하면 안 돼요.','신청서와 답변을 기록해 두고, 거부하면 공정위나 분쟁조정을 이용하세요.'],
  step:3
}
];
