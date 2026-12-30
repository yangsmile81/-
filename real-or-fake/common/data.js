/* 문제 데이터 — PC·모바일 공통. 문제를 고치려면 이 파일만 수정 */
const STEPS = [
  {name:'멈추고', icon:'icon_step1_stop'},
  {name:'확인하고', icon:'icon_step2_check'},
  {name:'안전하게 결제', icon:'icon_step3_pay'},
  {name:'기록하고', icon:'icon_step4_record'},
  {name:'신고한다', icon:'icon_step5_report'},
];
const phone = (inner) => `<div class="phone"><div class="screen-in"><div class="status"><span>9:41</span><span>●●● ▮</span></div>${inner}</div></div>`;

const Q = [
{
  cat:'SNS 광고', answer:'danger',
  q:'SNS를 보다가 유명 브랜드 할인 광고를 발견했어요. 눌러서 사도 될까요?',
  hint:'광고 속 할인율과 사이트 주소를 잘 보세요!',
  mock: phone(`
    <div class="apphead"><span class="dot"></span>luxe_brand_outlet <span class="sponsored">· 광고</span></div>
    <div class="feed-img"><small>공식 창고 대방출</small><b class="flag">최대 80% OFF</b><small>오늘 자정 마감</small></div>
    <div class="feed-body">정품 재고 한정 판매! 지금 아니면 이 가격 없어요 🔥<br><span class="link flag">luxe-brand-outlet.shop</span></div>
    <div class="cta">지금 구매하기</div>`),
  flags:['정품을 80%나 할인하는 건 비정상적인 가격이에요.','공식몰이 아닌 낯선 주소(.shop)예요. 브랜드 공식 홈페이지에 직접 들어가 같은 행사가 있는지 확인하세요.','‘오늘 자정 마감’은 서두르게 만드는 전형적인 수법이에요.'],
  step:1
},
{
  cat:'문자', answer:'danger',
  q:'모르는 번호로 택배 문자가 왔어요. 링크를 눌러 주소를 고쳐도 될까요?',
  hint:'보낸 사람과 링크 주소를 확인해 보세요.',
  mock: phone(`
    <div class="sms-head"><b class="flag">+82 10-****-1937</b><span>문자 메시지</span></div>
    <div class="sms-body">
      <div class="sms"><span class="flag">[국제발신]</span> 고객님의 택배가 주소 불일치로 배송 보류 중입니다. 24시간 내 주소를 수정해 주세요.<br><span class="link flag">http://kr-dlv-check.top/a8Kd</span></div>
      <div class="time">오전 9:12</div>
    </div>`),
  flags:['택배사는 주소 수정을 위해 모르는 링크를 보내지 않아요.','‘국제발신’, 처음 보는 주소(.top)는 스미싱 신호예요.','주문한 쇼핑몰이나 택배사 공식 앱에서 직접 조회하세요. 이미 눌렀다면 112와 118에 바로 알리세요.'],
  step:0
},
{
  cat:'쇼핑 앱 알림', answer:'safe',
  q:'내가 주문한 쇼핑몰 앱에서 알림이 왔어요. 믿어도 될까요?',
  hint:'링크를 누르라고 하는지, 어디서 확인하라고 하는지 보세요.',
  mock: phone(`
    <div class="apphead" style="background:#f4f7fc"><span class="dot" style="background:var(--navy)"></span>○○몰 앱 알림</div>
    <div class="sms-body">
      <div class="sms" style="background:#fff;border:1px solid #e5e7eb">주문하신 <b>운동화 1켤레</b>가 출고되었어요.<br><span class="good">배송 조회는 ○○몰 앱 &gt; 주문내역에서 확인할 수 있어요.</span><br><span class="good">링크를 보내 개인정보나 결제를 요구하지 않습니다.</span></div>
      <div class="time">오후 2:30</div>
      <div class="item"><div class="thumb"></div><div><b>러닝화 화이트 260</b><span>주문번호 확인 가능</span></div></div>
    </div>`),
  flags:['내가 설치한 공식 앱 안에서 온 알림이에요.','외부 링크 없이 앱 안에서 직접 확인하라고 안내해요.','그래도 의심되면 링크 대신 앱을 직접 열어 주문내역을 확인하면 돼요.'],
  step:1
},
{
  cat:'중고거래 채팅', answer:'danger',
  q:'중고 태블릿을 사려는데 판매자가 이렇게 말해요. 따라가도 될까요?',
  hint:'대화와 결제를 어디서 하자고 하는지 보세요.',
  mock: phone(`
    <div class="apphead">판매자 <span class="sponsored">· 중고거래 앱</span></div>
    <div class="item"><div class="thumb"></div><div><b>태블릿 11인치 256GB 새상품급</b><span>250,000원 (시세의 절반)</span></div></div>
    <div class="chat-body">
      <div class="msg me">아직 판매 중인가요?</div>
      <div class="msg them">네~ 문의가 많아서요 <span class="flag">메신저로 옮겨서 얘기해요</span></div>
      <div class="msg them">택배 거래면 제가 <span class="flag">안전결제 링크</span> 보내드릴게요<br><span class="link flag">safe-pay-check.com/p/2931</span></div>
    </div>`),
  flags:['플랫폼 밖 메신저로 옮기자는 건 사기의 첫 단계예요.','판매자가 보내는 ‘안전결제 링크’는 진짜 결제창을 흉내 낸 가짜일 수 있어요.','시세보다 지나치게 싼 가격도 의심 신호예요. 대화와 결제는 반드시 앱 안에서 하세요.'],
  step:2
},
{
  cat:'중고거래 채팅', answer:'safe',
  q:'이번엔 다른 판매자예요. 이 거래는 어떨까요?',
  hint:'결제 방법과 거래 장소를 보세요.',
  mock: phone(`
    <div class="apphead">판매자 <span class="sponsored">· 중고거래 앱</span></div>
    <div class="item"><div class="thumb"></div><div><b>무선 이어폰 (사용 3개월)</b><span>70,000원</span></div></div>
    <div class="chat-body">
      <div class="msg me">택배 거래 가능할까요?</div>
      <div class="msg them"><span class="good">앱 안의 안전결제로 구매해 주시면</span> 바로 보내드릴게요</div>
      <div class="msg them"><span class="good">가까우시면 역 앞에서 직접 보고 사셔도 돼요</span></div>
      <div class="msg me">좋아요, 앱에서 결제할게요!</div>
    </div>`),
  flags:['거래 앱 안의 공식 안전결제를 쓰자고 해요.','직접 만나 물건을 확인하는 방법도 제안해요.','가격도 시세에 맞아요. 그래도 판매자 거래 후기와 사기 이력 조회는 한 번 더!'],
  step:2
},
{
  cat:'결제 화면', answer:'danger',
  q:'처음 보는 쇼핑몰에서 결제하려고 해요. 이 결제 화면, 괜찮을까요?',
  hint:'결제 수단과 화면 아래 판매자 정보를 확인하세요.',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">best-deal-mall.top/checkout</div></div>
    <div class="page">
      <h3>주문/결제</h3>
      <div class="rowx"><span>패딩 점퍼 (블랙)</span><b>39,000원</b></div>
      <div class="rowx"><span>배송비</span><b>무료</b></div>
      <div class="paybox"><b>결제 수단</b><br><span class="flag">무통장 입금만 가능합니다 (카드 결제 점검 중)</span><br><span class="flag">입금 계좌: ○○은행 김○○ (개인)</span><br>입금 시 5% 추가 할인!</div>
      <div class="paybtn">입금 완료 후 주문하기</div>
      <div class="biz flag">사업자 정보: 준비 중</div>
    </div></div>`,
  flags:['카드 결제를 막고 개인 계좌 입금만 받는 쇼핑몰은 위험해요. 돈을 돌려받기 어려워요.','사업자 정보(상호, 사업자등록번호, 통신판매업 신고번호)가 없어요.','신용카드나 안전결제를 쓰면 문제가 생겼을 때 취소·이의제기를 할 수 있어요.'],
  step:2
},
{
  cat:'상품 페이지', answer:'safe',
  q:'이 쇼핑몰 상품 페이지 아래쪽이에요. 여기서 사도 괜찮을까요?',
  hint:'판매자 정보와 환불 안내가 있는지 보세요.',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">www.○○store.co.kr/product/1182</div></div>
    <div class="page">
      <h3>니트 가디건 (아이보리)</h3>
      <div class="rowx"><span>판매가</span><b>45,000원</b></div>
      <div class="rowx"><span>결제</span><b class="good">신용카드 · 간편결제 · 무통장</b></div>
      <div class="paybox good">교환·반품 안내: 상품을 받은 날부터 7일 이내 신청 가능<br>단순 변심 시 왕복 배송비 6,000원 고객 부담</div>
      <div class="biz good">상호: ○○스토어 | 대표: 홍○○ | 사업자등록번호: 123-45-67890<br>통신판매업 신고: 제2026-서울○○-0000호 | 고객센터: 02-000-0000<br>구매안전서비스: 결제대금예치 가입</div>
    </div></div>`,
  flags:['사업자 정보와 통신판매업 신고번호가 표시돼 있어요. 공정위 사업자 정보 공개 페이지에서 조회도 가능해요.','받은 날부터 7일 이내 반품을 안내해요. 법에 맞는 안내예요.','신용카드 결제와 구매안전서비스를 지원해요.'],
  step:1
},
{
  cat:'구독 서비스', answer:'danger',
  q:'영상 앱에서 ‘첫 달 무료’ 이벤트를 하고 있어요. 그냥 가입해도 될까요?',
  hint:'작은 글씨를 끝까지 읽어 보세요.',
  mock: phone(`
    <div class="feed-img" style="background:linear-gradient(135deg,#1F3864,#7b3fa0)"><small>프리미엄 멤버십</small><b>첫 달 0원</b><small>지금 바로 시작하세요</small></div>
    <div class="feed-body"><div class="cta" style="margin:6px 0 10px;background:var(--orange)">무료로 시작하기</div>
    <div class="fine"><span class="flag">무료 체험 종료 후 매월 13,900원이 등록한 카드로 자동 결제됩니다.</span> <span class="flag">해지는 고객센터 전화(평일 10~16시)로만 가능합니다.</span> 이벤트 가격은 사전 고지 없이 변경될 수 있습니다.</div></div>`),
  flags:['무료 체험이 끝나면 자동으로 유료 결제가 돼요. 작은 글씨로 숨겨 두었어요.','해지를 전화로만 받는 건 해지를 어렵게 만드는 다크패턴이에요.','가입했다면 바로 해지 예정일을 휴대폰 알림에 등록하고, 매달 카드 명세서를 확인하세요.'],
  step:0
},
{
  cat:'문자', answer:'danger',
  q:'쇼핑몰 개인정보 유출 뉴스가 나온 뒤 이런 문자가 왔어요. 조회해 볼까요?',
  hint:'‘보상’이라는 말에 마음이 급해지지 않았나요?',
  mock: phone(`
    <div class="sms-head"><b>○○쇼핑 고객센터</b><span>문자 메시지</span></div>
    <div class="sms-body">
      <div class="sms">[○○쇼핑] 고객님은 <span class="flag">개인정보 유출 피해보상금 지급 대상</span>입니다. 보상금 수령을 위해 아래에서 본인 확인 후 카드 정보를 입력해 주세요.<br><span class="link flag">http://oo-reward-claim.site</span></div>
      <div class="time">오후 7:48</div>
    </div>`),
  flags:['유출 사고 뒤에는 ‘피해보상’, ‘환불 조회’를 미끼로 한 사칭 문자가 늘어나요.','정상적인 보상 절차는 문자 링크로 카드 정보를 요구하지 않아요. 공식 앱·홈페이지에서 직접 확인하세요.','보상 안내는 공식 앱 공지사항이나 공식 홈페이지에서만 확인하세요.'],
  step:3
},
{
  cat:'라이브 방송', answer:'danger',
  q:'인플루언서 라이브 방송에서 원피스를 팔고 있어요. 이렇게 주문해도 될까요?',
  hint:'환불 조건과 주문 방법을 보세요.',
  mock: `<div class="live"><span class="live-badge">LIVE</span>
    <div class="live-video">공구 원피스 오늘만 특가!</div>
    <div class="live-chat">
      <div class="host">공동구매 상품이라 <span class="flag">교환·환불 절대 불가</span>예요~</div>
      <div class="host"><span class="flag">주문은 DM으로, 계좌이체</span> 하시면 10% 더 할인!</div>
      <div>사이즈 M 있나요?</div>
      <div>입금했어요!!</div>
    </div></div>`,
  flags:['‘환불 불가’라고 해도 상품을 받은 날부터 7일 이내 청약철회가 가능해요(일부 예외).','DM 주문과 계좌이체는 문제가 생기면 돈을 돌려받기 어려워요.','사업자 정보를 확인하고, 방송 화면을 캡처해 두세요. 환불을 거부하면 1372에 상담하세요.'],
  step:3
},
];

