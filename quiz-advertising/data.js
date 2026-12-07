/* 진짜일까? 가짜일까? — 표시광고 편. 그림·효과음·엔진은 ../real-or-fake/ 것을 함께 씀
   법 내용은 사이트 FAQ(표시광고법·추천보증 심사지침)와 같게 */
const GAME = {
  base: '../real-or-fake/',
  okDanger: '정답! 부당한 광고를 정확히 잡아냈어요!', okSafe: '정답! 제대로 된 광고를 잘 구별했어요!',
  badDanger: '앗, 이건 부당한 광고였어요! 빨간 표시를 확인해 봐요.', badSafe: '이건 문제없는 광고였어요. 초록 표시를 봐요.',
  stepLine: n => `광고 똑똑이 5단계 중 <b>‘${n}’</b> 단계를 기억하세요!`,
  ranks: [[9, 'badge_gold', '광고 판별 마스터', '뒷광고도 과장 광고도 한눈에! 주변 사람들에게도 오늘 배운 방법을 알려 주세요.'],
          [6, 'badge_silver', '똑똑한 소비자', '잘했어요! 틀린 문제의 표시를 한 번 더 확인하면 완벽해요.'],
          [0, 'badge_bronze', '새내기 탐정', '괜찮아요, 지금부터 시작이에요! 아래 5단계를 꼭 기억해 주세요.']]
};
const STEPS = [
  {name:'멈추고', icon:'icon_step1_stop'},
  {name:'광고 표시 확인', icon:'icon_step2_check'},
  {name:'근거·가격 비교', icon:'icon_step3_pay'},
  {name:'캡처해 두고', icon:'icon_step4_record'},
  {name:'신고한다', icon:'icon_step5_report'},
];
const phone = (inner) => `<div class="phone"><div class="screen-in"><div class="status"><span>9:41</span><span>●●● ▮</span></div>${inner}</div></div>`;

const Q = [
{
  cat:'인스타그램 후기', answer:'safe',
  q:'좋아하는 인플루언서가 립스틱 후기를 올렸어요. 이 게시물, 문제없을까요?',
  hint:'광고 표시가 어디에 있는지 보세요.',
  mock: phone(`
    <div class="apphead"><span class="dot"></span>daily_beauty_jin</div>
    <div class="feed-img" style="background:linear-gradient(135deg,#f472b6,#be185d)"><small class="good">[광고] ○○코스메틱 제품 제공</small><b>NEW 립 컬러</b><small>발색 비교 리뷰</small></div>
    <div class="feed-body"><span class="good">#광고 #협찬</span> ○○코스메틱에서 제품을 받아 솔직하게 써 봤어요. 장점은 발색, 아쉬운 점은 지속력!</div>`),
  flags:['사진 안과 본문 첫 줄에 광고라는 사실을 밝혔어요. ‘더보기’를 누르지 않아도 바로 보여요.','제품을 받았다는 경제적 이해관계를 분명히 적었어요.','아쉬운 점도 함께 적은 후기예요. 그래도 광고라는 점을 생각하며 읽으면 더 좋아요.'],
  step:1
},
{
  cat:'유튜브 영상', answer:'danger',
  q:'“내 돈 내산 인생템”이라는 영상이에요. 설명란을 끝까지 펼쳐 보니…',
  hint:'광고 표시가 어디에 숨어 있는지 보세요.',
  mock: phone(`
    <div class="feed-img" style="background:linear-gradient(135deg,#111827,#7f1d1d)"><small>▶ 조회수 52만회</small><b>내 돈 내산 인생템</b><small>피부가 달라졌어요</small></div>
    <div class="feed-body"><b>내 돈 내산! 진짜 인생 크림 추천 ✨</b><br>3주 써 보고 솔직 후기…<br><span style="color:#888">(더보기를 눌러 맨 아래까지 내림)</span><br>…<br><span class="flag" style="font-size:11px;color:#999">이 영상은 업체로부터 제품과 광고비를 받았습니다</span></div>`),
  flags:['광고비를 받고도 ‘내 돈 내산’이라고 말하면 소비자를 속이는 거예요.','유튜브는 영상 제목이나 영상 시작·중간·끝에 광고임을 밝혀야 해요. 설명란 맨 끝은 안 돼요.','이런 뒷광고는 부당한 표시·광고 신고서로 공정위에 신고할 수 있어요.'],
  step:1
},
{
  cat:'할인 광고', answer:'danger',
  q:'쇼핑몰에서 ‘정가 대비 70% 할인’ 광고를 봤어요. 가격 기록을 찾아보니…',
  hint:'광고 전에 실제로 얼마에 팔았는지 보세요.',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">www.○○mall.co.kr/sale</div></div>
    <div class="page">
      <h3>무선 청소기 특가</h3>
      <div class="rowx"><span>정가</span><b class="flag" style="text-decoration:line-through">100,000원</b></div>
      <div class="rowx"><span>할인가 (70%↓)</span><b>30,000원</b></div>
      <div class="paybox"><b>가격 비교 사이트 기록</b><br><span class="flag">지난 3개월 이 쇼핑몰 판매가: 계속 30,000원</span></div>
      <div class="paybtn">지금 구매하기</div>
    </div></div>`,
  flags:['할인 전 가격은 원칙적으로 광고 직전 약 20일 동안 실제로 팔던 가격 중 가장 낮은 가격을 기준으로 봐요.','한 번도 받지 않은 높은 ‘정가’를 적어 많이 깎아 주는 것처럼 보이게 하면 부당한 광고가 될 수 있어요.','할인율보다 다른 곳의 실제 판매가와 비교해 보세요.'],
  step:2
},
{
  cat:'1위 광고', answer:'safe',
  q:'가전 광고에 ‘판매량 1위’라고 적혀 있어요. 아래 작은 글씨까지 보면 어떨까요?',
  hint:'1위의 기준과 출처를 밝혔는지 보세요.',
  mock: phone(`
    <div class="feed-img" style="background:linear-gradient(135deg,#0ea5e9,#1e3a8a)"><small>2026 상반기</small><b>판매량 1위</b><small>○○ 제습기</small></div>
    <div class="feed-body"><span class="good">* 출처: ○○리서치, 2026년 1~6월 국내 온라인 제습기 판매 대수 기준</span><br>* 조사 대상: 국내 주요 온라인몰 5곳</div>
    <div class="cta">자세히 보기</div>`),
  flags:['1위라는 표현에 기간, 기준, 출처를 함께 밝혔어요.','광고의 사실 부분은 광고한 사업자가 증명(실증)할 수 있어야 해요. 근거를 밝힌 광고가 믿을 만해요.','그래도 ‘판매량’ 1위가 ‘성능’ 1위는 아니에요. 내게 필요한 기능을 비교해 보세요.'],
  step:2
},
{
  cat:'건강식품 광고', answer:'danger',
  q:'SNS에 이런 건강식품 광고가 떴어요. 부모님께 사 드려도 될까요?',
  hint:'효과를 어떻게 말하고 있는지 보세요.',
  mock: phone(`
    <div class="apphead"><span class="dot"></span>health_plus_official <span class="sponsored">· 광고</span></div>
    <div class="feed-img" style="background:linear-gradient(135deg,#16a34a,#14532d)"><small>기적의 발효 진액</small><b class="flag">먹기만 해도<br>혈관 청소!</b><small class="flag">국내 유일 · 효과 100% 보장</small></div>
    <div class="feed-body"><span class="flag">약 끊고 이것만 드셨대요!</span> 후기 1만 건 🔥</div>
    <div class="cta">부모님 선물하기</div>`),
  flags:['‘먹기만 해도’, ‘100% 보장’처럼 근거 없이 효과를 부풀리면 거짓·과장 광고예요.','‘국내 유일’도 사실이어야 하고, 광고한 쪽이 증명해야 해요.','약을 끊으라는 식의 말은 건강을 해칠 수 있어요. 건강기능식품은 인정 표시를 확인하고, 치료는 의사와 상의하세요.'],
  step:2
},
{
  cat:'비교 광고', answer:'danger',
  q:'세제 광고가 다른 회사 제품을 이렇게 말해요. 괜찮은 광고일까요?',
  hint:'다른 회사 제품을 어떻게 표현했는지 보세요.',
  mock: phone(`
    <div class="feed-img" style="background:linear-gradient(135deg,#38bdf8,#0369a1)"><small>우리 아이 옷엔</small><b>○○ 세제</b><small>순한 세탁</small></div>
    <div class="feed-body"><span class="flag">A사 세제는 독성 물질 범벅!</span><br><span class="flag">아직도 그런 걸 쓰세요?</span><br>(시험 근거: 표시 없음)</div>
    <div class="cta">갈아타기</div>`),
  flags:['근거 없이 다른 회사 제품을 나쁘게 말하는 것은 비방 광고예요.','비교하려면 객관적인 근거로 공정하게 비교해야 해요. 그렇지 않으면 부당 비교 광고가 돼요.','겁을 주는 광고일수록 성분 표시와 공식 시험 결과를 직접 확인하세요.'],
  step:2
},
{
  cat:'블로그 후기', answer:'safe',
  q:'캠핑 의자 블로그 후기예요. 글 맨 위에 이렇게 적혀 있어요.',
  hint:'광고 표시를 어디에, 어떻게 했는지 보세요.',
  mock: `<div class="browser"><div class="bar"><i></i><i></i><i></i><div class="url">blog.○○.com/camping_pa/2231</div></div>
    <div class="page">
      <div class="paybox good"><b>이 글은 ○○아웃도어로부터 제품을 무상으로 제공받아 작성했습니다.</b></div>
      <h3>캠핑 의자 2주 사용기</h3>
      <div class="rowx"><span>좋은 점</span><b>가볍고 접기 쉬움</b></div>
      <div class="rowx"><span>아쉬운 점</span><b>등받이가 낮음</b></div>
    </div></div>`,
  flags:['글 맨 처음, 바로 보이는 곳에 대가를 받았다는 사실을 밝혔어요.','‘무상으로 제공받았다’처럼 어떤 대가인지 분명한 말로 적었어요.','협찬 후기라는 걸 알고 읽으면 내가 판단할 수 있어요.'],
  step:1
},
{
  cat:'사은품 광고', answer:'danger',
  q:'‘전원 무료 사은품 증정!’ 광고예요. 별표(*) 옆 작은 글씨를 읽어 보면…',
  hint:'큰 글씨와 작은 글씨가 같은 말을 하는지 보세요.',
  mock: phone(`
    <div class="feed-img" style="background:linear-gradient(135deg,#f59e0b,#b45309)"><small>오픈 기념</small><b>전원 무료<br>사은품 증정!*</b><small>에어프라이어 드려요</small></div>
    <div class="feed-body"><div class="fine"><span class="flag">* 50만 원 이상 구매 고객 한정</span> · <span class="flag">사은품 배송비 15,000원 별도</span> · 선착순 10명, 조기 소진될 수 있음</div></div>
    <div class="cta">사은품 받기</div>`),
  flags:['‘전원 무료’라더니 구매 조건과 배송비를 작은 글씨로 숨겼어요.','소비자가 꼭 알아야 할 중요한 사실을 숨기거나 흐리게 알리면 기만 광고가 될 수 있어요.','큰 글씨보다 별표(*) 뒤 작은 글씨를 먼저 읽는 습관을 들여요.'],
  step:0
},
{
  cat:'라이브 커머스', answer:'safe',
  q:'인플루언서가 라이브 방송에서 협찬받은 운동화를 소개해요. 화면을 보면…',
  hint:'방송 중에 광고 표시가 계속 보이는지 확인하세요.',
  mock: `<div class="live"><span class="live-badge">LIVE</span>
    <div class="live-video"><span class="good">유료 광고 포함</span><br>러닝화 착화 리뷰</div>
    <div class="live-chat">
      <div class="host"><span class="good">○○스포츠에서 협찬받은 제품이에요!</span> 처음 들어오신 분들께 다시 말씀드려요~</div>
      <div class="host">쿠션은 좋은데 발볼이 좁은 편이에요</div>
      <div>협찬이라도 솔직하네요 ㅎㅎ</div>
    </div></div>`,
  flags:['방송 화면에 ‘유료 광고 포함’ 표시가 계속 보여요.','중간에 들어온 시청자도 알 수 있게 협찬 사실을 반복해서 말해요.','단점도 함께 말해 줘서 판단에 도움이 돼요.'],
  step:1
},
{
  cat:'후기 이벤트', answer:'danger',
  q:'음식점에서 이런 안내를 받았어요. 이렇게 쓴 후기, 다른 사람에게 믿을 만할까요?',
  hint:'후기를 쓰는 대가가 있는지, 그걸 밝히는지 보세요.',
  mock: phone(`
    <div class="sms-head"><b>○○식당</b><span>알림톡</span></div>
    <div class="sms-body">
      <div class="sms">별 다섯 개 후기를 남겨 주시면 <span class="flag">다음 방문 때 음료 무료!</span><br><span class="flag">‘협찬’, ‘이벤트’라는 말은 빼고 써 주세요~</span></div>
      <div class="time">오후 1:05</div>
    </div>`),
  flags:['음료 무료 쿠폰도 후기의 대가예요. 대가를 받은 후기는 그 사실을 밝혀야 해요.','대가를 숨기라고 하는 건 소비자를 속이는 뒷광고를 시키는 거예요.','이런 안내는 캡처해 두고, 공정위에 부당한 표시·광고로 신고할 수 있어요.'],
  step:3
}
];
