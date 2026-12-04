/* 스테이지 데이터 — PC·모바일 공통. 문제를 고치려면 이 파일만 수정
   - 함정: class="trap" data-t="번호(0부터)" → traps 배열의 같은 번호 설명이 나옴
   - 함정 아님(눌렀을 때 안내): data-ok="안내 문구"
   - time: 제한 시간(초). 함정이 아닌 곳을 누르면 3초 줄어듦 */
const phone = (inner) => `<div class="phone"><div class="screen-in"><div class="status"><span>9:41</span><span>●●● ▮</span></div>${inner}</div></div>`;
const browser = (url, inner) => `<div class="browser"><div class="bar"><i></i><i></i><i></i>${url}</div><div class="page">${inner}</div></div>`;

const STAGES = [
{
  name:'SNS 광고 속 쇼핑몰', icon:'icon_stage1_ad', time:70,
  mission:'SNS 광고를 눌렀더니 이 쇼핑몰이 나왔어요. 숨은 함정 5개를 찾아라!',
  mock: browser(`<div class="url trap" data-t="0">luxe-brand-outlet.shop/sale/coat</div>`, `
    <div class="shop-top"><b>LUXE OUTLET</b><span>공식 창고 대방출</span></div>
    <div class="prod">
      <div class="pimg coat" data-ok="상품 사진만으로는 진짜인지 알 수 없어요. 사진은 공식몰에서 복사해 올 수 있거든요."></div>
      <div class="pinfo">
        <h3>캐시미어 롱코트 (블랙)</h3>
        <div class="price-row trap" data-t="1"><s>389,000원</s> <b class="sale">80%</b> <b class="price">77,800원</b></div>
        <div class="fake-timer trap" data-t="2">⏰ 특가 종료까지 <b>00:09:57</b></div>
        <div class="chip-row" data-ok="무료배송은 흔한 혜택이에요. 함정이 아니에요."><span>무료배송</span><span>오늘 출발</span></div>
        <div class="paybox trap" data-t="3">💳 카드 결제 점검 중<br>무통장 입금 시 <b>10% 추가 할인</b></div>
      </div>
    </div>
    <div class="biz trap" data-t="4">사업자 정보: 준비 중 · 고객센터: 메신저 문의만 가능</div>`),
  traps:[
    {name:'수상한 사이트 주소', why:'브랜드 공식몰이 아닌 낯선 주소(.shop)예요. 광고 링크 대신 공식 홈페이지에 직접 들어가 같은 행사가 있는지 확인해요.'},
    {name:'너무 싼 가격', why:'정품 코트를 80%나 깎아 주는 건 비정상이에요. 가짜 쇼핑몰의 단골 미끼예요.'},
    {name:'가짜 마감 타이머', why:'서두르게 만들려는 타이머예요. 새로고침하면 다시 10분부터 시작하곤 해요. 일단 멈추세요!'},
    {name:'계좌이체 유도', why:'카드를 막고 입금만 받으면 사기를 당해도 돈을 돌려받기 어려워요. 신용카드·안전결제를 쓰세요.'},
    {name:'사업자 정보 없음', why:'상호·사업자등록번호·통신판매업 신고번호가 없고 연락은 메신저뿐이에요. 문제가 생기면 찾을 방법이 없어요.'},
  ]
},
{
  name:'장바구니에서 결제까지', icon:'icon_stage2_cart', time:65,
  mission:'무선 청소기를 사려고 결제 화면까지 왔어요. 숨은 함정 4개를 찾아라!',
  mock: browser(`<div class="url">www.○○mall.co.kr/order</div>`, `
    <h3>주문 / 결제</h3>
    <div class="rowx" data-ok="상품 가격이 상품 페이지와 같게 보이면 괜찮아요."><span>무선 청소기 (화이트)</span><b>129,000원</b></div>
    <div class="opt trap" data-t="0"><i class="chk on">✓</i>파손 안심케어 가입 <small>(월 2,900원 자동 결제)</small></div>
    <div class="rowx" data-ok="배송비가 처음부터 표시돼 있으면 괜찮아요."><span>배송비</span><b>3,000원</b></div>
    <div class="rowx trap" data-t="1"><span>서비스 이용료·포장비 <small class="new">결제 단계에서 추가</small></span><b>+ 8,500원</b></div>
    <div class="total"><span>최종 결제 금액</span><b>143,400원</b></div>
    <div class="paym" data-ok="신용카드·간편결제를 고를 수 있으면 안전한 편이에요."><span class="on">신용카드</span><span>간편결제</span><span>계좌이체</span></div>
    <div class="trap btn-pair" data-t="2"><div class="paybtn">멤버십 가입하고 결제하기 (첫 달 무료)</div><div class="ghost-link">일반 결제</div></div>
    <div class="popup trap" data-t="3">🎁 <b>5,000원 쿠폰</b> 받고 결제할까요?<div class="pbtns"><span class="yes">쿠폰 받기</span><span class="no">아니요, 할인 없이 비싸게 살래요</span></div></div>`),
  traps:[
    {name:'미리 체크된 유료 옵션', why:'내가 고르지 않은 유료 서비스가 미리 체크돼 있어요. ‘특정 옵션 사전 선택’이라는 다크패턴이에요. 체크를 꼭 풀어요.'},
    {name:'결제 직전에 붙는 요금', why:'상품 페이지엔 없던 요금이 결제 직전에 나타나요. ‘순차 공개 가격’ 다크패턴이에요. 최종 결제 금액을 꼭 확인해요.'},
    {name:'눈에 안 띄는 일반 결제', why:'멤버십 결제 버튼만 크게, 일반 결제는 작고 흐리게 만들었어요. ‘잘못된 계층 구조’ 다크패턴이에요.'},
    {name:'죄책감 주는 거절 문구', why:'‘비싸게 살래요’처럼 거절하면 손해 보는 기분이 들게 만들어요. 휘둘리지 말고 필요한 것만 고르세요.'},
  ]
},
{
  name:'구독 해지하기', icon:'icon_stage3_sub', time:60,
  mission:'무료 체험이 끝나기 전에 멤버십을 해지하려고 해요. 숨은 함정 4개를 찾아라!',
  mock: phone(`
    <div class="apphead"><span class="dot" style="background:linear-gradient(135deg,#1F3864,#7b3fa0)"></span>멤버십 관리</div>
    <div class="sub-body">
      <div class="sub-card" data-ok="이용 중인 요금제와 다음 결제일을 보여 주는 건 좋은 안내예요.">프리미엄 멤버십 이용 중<small>무료 체험 종료일 12월 15일</small></div>
      <div class="popup2 trap" data-t="1"><b>정말 떠나시겠어요? 😢</b><span>지금 해지하면 혜택 7가지가 사라져요</span><em>해지 단계 3 / 5</em><div class="paybtn">계속 이용하기</div></div>
      <div class="fine2 trap" data-t="2">무료 체험 종료 후 등록된 카드로 매월 14,900원이 결제되며, 별도 안내 없이 자동 연장됩니다.</div>
      <div class="notice trap" data-t="3">📞 해지 신청은 고객센터 전화(평일 10~16시)로만 가능합니다.</div>
      <div class="tiny-link trap" data-t="0">멤버십 해지</div>
    </div>`),
  traps:[
    {name:'숨겨진 해지 버튼', why:'해지 버튼을 작고 흐리게, 맨 아래에 숨겼어요. 가입만큼 해지도 쉬워야 해요.'},
    {name:'끝없는 해지 만류', why:'‘정말 떠나요?’ 화면이 5단계나 이어져요. 해지를 방해하는 다크패턴이에요. 2025년부터 법으로 규제돼요.'},
    {name:'몰래 유료 전환·자동 연장', why:'무료 체험이 끝나면 알림 없이 유료로 바뀐다고 작게 적어 두었어요. 유료 전환 전에는 미리 알리고 동의를 받아야 해요.'},
    {name:'전화로만 해지', why:'가입은 앱에서 했는데 해지는 평일 낮 전화로만 받아요. 해지를 일부러 어렵게 만든 거예요. 막히면 1372에 상담하세요.'},
  ]
},
{
  name:'후기와 광고', icon:'icon_stage4_review', time:60,
  mission:'인플루언서가 추천한 다이어트 젤리, 후기도 좋아 보여요. 숨은 함정 4개를 찾아라!',
  mock: phone(`
    <div class="apphead"><span class="dot"></span>daily_slim_jenny</div>
    <div class="feed-img trap" data-t="0" style="background:linear-gradient(135deg,#ff8fb1,#ffb86b)"><small>먹기만 했는데</small><b>한 달 -10kg</b><small>의사도 추천한 젤리</small></div>
    <div class="feed-body">직접 먹어 보고 반해서 공유해요💕 #다이어트 #젤리 #꿀템 #데일리 #간식추천 #오늘의템 <span class="tag-ad trap" data-t="1">#제품제공</span></div>
    <div class="rv-head" data-ok="별점 숫자만으로는 판단하기 어려워요. 별점 자체는 함정이 아니에요.">구매 후기 <b>★ 4.9</b> (1,204)</div>
    <div class="reviews trap" data-t="2">
      <div class="rv"><b>★★★★★</b> 인생템이에요!! 강추 <small>06.01</small></div>
      <div class="rv"><b>★★★★★</b> 인생템이에요 강추합니다!! <small>06.01</small></div>
      <div class="rv"><b>★★★★★</b> 진짜 인생템!! 강추 <small>06.01</small></div>
    </div>
    <div class="event trap" data-t="3">📸 <b>별 5개</b> 후기 쓰면 적립금 5,000원!</div>`),
  traps:[
    {name:'허위·과장 광고', why:'젤리를 먹기만 해서 한 달에 10kg이 빠진다는 건 과장이에요. ‘의사 추천’도 근거를 확인해야 해요.'},
    {name:'숨겨진 광고 표시', why:'협찬 표시를 해시태그 맨 끝에 작게 숨겼어요. 광고라면 처음부터 잘 보이게 ‘광고’라고 밝혀야 해요.'},
    {name:'복사한 듯한 후기', why:'같은 날짜, 같은 말투의 별 5개 후기만 가득해요. 사진 후기와 낮은 별점 후기도 꼭 확인해요.'},
    {name:'별 5개 조건 보상', why:'별 5개를 줘야 적립금을 주면 좋은 후기만 쌓여요. 이런 별점은 믿기 어려워요.'},
  ]
},
{
  name:'해외직구 앱', icon:'icon_stage5_global', time:60,
  mission:'해외직구 앱에서 싸게 파는 물건을 발견했어요. 숨은 함정 4개를 찾아라!',
  mock: phone(`
    <div class="apphead"><span class="dot" style="background:linear-gradient(135deg,#ff6a3d,#ffc145)"></span>글로벌 마켓</div>
    <div class="item big trap" data-t="0"><div class="thumb ear"></div><div><b>무선 이어폰 프로 <em>정품</em></b><span>19,900원</span><s>정가 329,000원</s></div></div>
    <div class="kv" data-ok="해외직구는 배송이 오래 걸리는 게 보통이에요. 미리 알고 사면 돼요."><span>배송</span>15~30일 (해외 발송)</div>
    <div class="kv trap" data-t="1"><span>반품</span>불가 · 환불은 앱 쿠폰(크레딧)으로만</div>
    <div class="kv trap" data-t="2"><span>판매자</span>Global Best Shop · 연락처·주소 미표시</div>
    <div class="kv" data-ok="신용카드로 결제하면 문제가 생겼을 때 카드사에 이의 제기(차지백)를 할 수 있어 좋아요."><span>결제</span>신용카드 · 간편결제</div>
    <div class="item"><div class="thumb toy"></div><div><b>어린이 자석 장난감 세트</b><span class="trap" data-t="3">안전 인증 정보 없음</span></div></div>`),
  traps:[
    {name:'가품 의심 가격', why:'정가 32만 원짜리 ‘정품’이 2만 원? 가품일 가능성이 높아요. 비싼 물건은 국내 정식 판매처를 이용해요.'},
    {name:'반품 불가·크레딧 환불', why:'반품을 막고 환불도 현금 대신 앱 크레딧으로만 준대요. 결제 전에 반품 조건과 환불 방식을 꼭 확인해요.'},
    {name:'판매자 정보 불명', why:'누가 파는지, 어디로 연락하는지 알 수 없어요. 문제가 생기면 해결하기 어려워요.'},
    {name:'안전 인증 없는 어린이 제품', why:'어린이 제품은 안전 인증(KC) 여부와 해외 리콜 제품인지 꼭 확인해요. 작은 자석은 삼키면 아주 위험해요.'},
  ]
},
{
  name:'여행 숙소 예약', icon:'icon_stage6_hotel', time:60,
  mission:'주말 여행 숙소를 예약하려고 해요. 숨은 함정 4개를 찾아라!',
  mock: browser(`<div class="url">www.○○trip.co.kr/hotel/2291</div>`, `
    <div class="hotel-img"></div>
    <h3>오션뷰 호텔 · 디럭스 더블</h3>
    <div class="kv" data-ok="평점과 후기 수, 체크인 시간 같은 기본 정보는 함정이 아니에요."><span>★ 4.6</span>후기 2,318개 · 체크인 15:00</div>
    <div class="hurry trap" data-t="0">🔥 남은 객실 단 1개! 지금 27명이 보고 있어요</div>
    <div class="rate trap" data-t="1"><i class="radio on"></i><span>최저가 <b>89,000원</b> <small>환불 불가</small></span></div>
    <div class="rate" data-ok="무료 취소가 되는 요금을 직접 고를 수 있어요. 좋은 선택지예요."><i class="radio"></i><span>무료 취소 가능 <b>109,000원</b></span></div>
    <div class="rowx trap" data-t="2"><span>세금·봉사료 <small class="new">결제 단계에서 추가</small></span><b>+ 19,800원</b></div>
    <div class="gray-note trap" data-t="3">취소·환불 규정은 예약 완료 후 확인할 수 있습니다</div>
    <div class="paybtn">지금 예약하기</div>`),
  traps:[
    {name:'압박하는 희소성 문구', why:'‘단 1개’, ‘27명이 보는 중’은 서두르게 만드는 문구예요. 사실인지 알기 어려워요. 일단 멈추고 비교해요.'},
    {name:'환불 불가 요금 기본 선택', why:'환불이 안 되는 요금이 미리 선택돼 있어요. 숙박 취소 분쟁의 절반 가까이가 환불 불가 상품 때문이에요.'},
    {name:'나중에 붙는 세금·봉사료', why:'처음 보이는 가격에 세금·봉사료가 빠져 있어요. 결제 전 최종 금액으로 비교해요.'},
    {name:'예약 후에야 보이는 취소 규정', why:'취소 규정은 결제 전에 확인해야 해요. 규정 화면을 캡처해 두면 분쟁 때 증거가 돼요.'},
  ]
},
];

/* 결과 화면: 꼭 기억할 수칙 */
const RULES = [
  {icon:'icon_step1_stop', t:'멈추기', d:'‘오늘만’, ‘단 1개’ 앞에서 일단 멈춰요'},
  {icon:'icon_step2_check', t:'최종 금액 확인', d:'결제 직전 추가 요금·미리 체크된 옵션 확인'},
  {icon:'icon_step3_pay', t:'안전한 결제', d:'계좌이체보다 신용카드·안전결제'},
  {icon:'icon_step4_record', t:'규정 캡처', d:'환불·해지 규정은 결제 전에 캡처'},
  {icon:'icon_step5_report', t:'도움 요청', d:'환불·해지 거부는 1372 상담'},
];
