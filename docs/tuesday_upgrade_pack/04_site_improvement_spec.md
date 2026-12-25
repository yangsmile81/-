# 🛠 04. 사이트 UX·기능·기술 개선 스펙 (P0 중심 · 정적 GitHub Pages 유지)

> 기준일: 2026-12-25 · 대상: `https://yangsmile81.github.io/-/` (정적 HTML, 로그인·백엔드 없음, GitHub Pages)
> 원칙: **P0는 모두 서버 없이 정적 사이트로 구현 가능**해야 한다. 개인정보는 받지 않고(로그인 전 단계) 기록은 브라우저 `localStorage`에만 저장한다. P2(서버·공식 수료증)는 전환 기준을 충족할 때만.
> 근거: `work/ftc_edu_ebs_upgrade_plan.md` §5·§7, `work/answers/` 교차검증(클로드·제미나이·퍼플렉서티·뮤즈 보완), `02_curriculum_blueprint.md` §5(법령 메타데이터).

## 0. 우선순위 요약

| 구분 | 기능 | 정적 사이트 가능 | 완료 기준 |
|---|---|---|---|
| **P0-1** | 차시 JSON 표준 스키마 + 공용 문제 엔진(`common/learn/quiz.js`) | ✅ | 선택·계산·순서·쓰기 유형 동작, 해설·근거·재도전 |
| **P0-2** | 진도·점수·오답노트(오해별)·1·7·30일 간격복습 저장(`common/learn/store.js`) | ✅ | 새로고침 뒤 이어 보기, 오답노트 오해별 묶음, 복습 일정 표시 |
| **P0-3** | 기록 JSON 내보내기/가져오기 + 이 기기에서 기록 지우기 | ✅ | 다른 기기에서 복원, 공용 기기 초기화 |
| **P0-4** | 기본 접근성(본문 바로가기·`<main>`·`:focus-visible`·고대비·글자 크기·VTT 자막) | ✅ | 키보드로 차시 1개 완주, 360px 무가로 스크롤 |
| **P0-5** | 빌드 시 통합 검색 색인(`search-index.json`) | ✅ | 과정 전체 검색 1곳, 제목·태그·본문 점수순 |
| **P0-6** | 학습완료증 화면(명칭·UI 원칙: “본인 확인 없음”) | ✅ | 인쇄용 화면, 명칭·면책 문구·발급번호 |
| **P1** | 간격복습 알림(.ics), 사전진단·경로 추천, “지금 급해요”, 홈 화면 설치, 강사용 묶음, go.kr 연결 | ✅ | — |
| **P2** | 로그인·기기 간 동기화, 공식 수료증·진위 확인, 단체 관리, 문항 통계, 푸시 | ❌ 서버/LMS 필요 | §8 전환 기준 충족 시 |

> **기존 실태(클로드 실측, 2026-12-25)**: 본문 바로가기 0/190쪽, `<main>` 21/190쪽, 초점 표시 스타일 7/190쪽, 영상 자막 0개. P0-4가 가장 먼저 눈에 보이는 개선이다.

---

## 1. 폴더·파일 구조(신규)

```text
content/
  ecommerce/course.json
  ecommerce/ec01/lesson.json
  ecommerce/ec01/items.json
  ecommerce/ec01/cards.json
  ecommerce/ec01/activity.json
  ecommerce/ec01/practice.json
  ecommerce/ec01/text.md
  ecommerce/ec01/script.md
  ecommerce/ec01/captions/lecture-a.ko.vtt … lecture-c.ko.vtt
  law/ecommerce.json
  law/trace-index.json            (빌드 생성)
common/learn/
  store.js      저장·내보내기·가져오기·복습 일정
  quiz.js       공용 문제 엔진
  review.js     복습 카드 UI
  settings.js   글자 크기·고대비·모션 설정
  search.js     통합 검색 UI
  learn.css     공통 스타일(접근성·버튼·퀴즈)
tools/
  gen-lessons.pl        content/** → 차시 HTML + 검색 색인
  gen-search-index.pl   검색 색인 생성(+ --check 링크/접근성 점검)
search-index.json         (빌드 생성, 루트)
ecommerce/lesson/ec01/index.html   (빌드 생성)
```

- 기존 Perl 생성기(`tools/gen-site.pl` 등)와 충돌하지 않게 `content/`와 `common/learn/`은 새 폴더로 둔다. `gen-site.pl`의 허브(`curriculum-tracks.pl`)에는 차시 링크만 추가한다.
- 모든 경로는 **상대 경로**로 만든다(go.kr 이전 때 경로가 그대로 살아나게).

---

## 2. P0-1 차시 JSON 표준 스키마 & 공용 문제 엔진

### 2-1. `course.json`
```json
{
  "schema": 1,
  "id": "ecommerce",
  "title": "전자상거래",
  "order": 1,
  "audience": "10~20대 온라인·중고거래 이용자",
  "lawId": "ecommerce",
  "lessons": [
    { "id": "ec01", "order": 1, "required": true, "title": "포장을 뜯었는데, 반품될까? — 청약철회", "href": "ecommerce/lesson/ec01/", "status": "pilot" },
    { "id": "ec02", "order": 2, "required": true, "title": "환불은 언제, 반품비는 누가", "href": "ecommerce/lesson/ec02/", "status": "draft" }
  ]
}
```

### 2-2. `lesson.json` 표준 스키마
```json
{
  "schema": 1,
  "id": "ecommerce/ec01",
  "courseId": "ecommerce",
  "order": 1,
  "required": true,
  "title": "포장을 뜯었는데, 반품될까?",
  "subtitle": "청약철회 — 받은 날부터 7일, 광고와 다르면 3개월 이내이면서 30일 이내",
  "durationMin": 22,
  "durationMinLong": 30,
  "targets": ["온라인 쇼핑을 하는 청소년·성인 입문"],
  "prerequisites": [],
  "characters": ["단비", "공듀", "윤결", "꼬리"],
  "objectives": [
    { "id": "O1", "text": "계약내용에 관한 서면(또는 상품)을 받은 날을 기준으로 청약철회 7일의 마지막 날을 계산한다", "level": "적용" },
    { "id": "O2", "text": "내용 확인을 위한 포장 훼손과 가치를 현저히 감소시킨 사용을 구별해 철회 가능 여부를 판정한다", "level": "분석" },
    { "id": "O3", "text": "표시·광고와 다른 상품의 두 기간(3개월 이내이면서 30일 이내)을 모두 적용해 계산한다", "level": "적용" },
    { "id": "O4", "text": "필수 4요소를 넣어 청약철회 요청문을 쓰고 보낸 날짜가 남는 방법을 고른다", "level": "수행" }
  ],
  "misconceptions": [
    { "id": "M1", "label": "포장을 뜯으면 무조건 반품 불가", "fix": "내용 확인을 위한 포장 훼손은 제한 사유가 아니다(제17조②1호 단서)." },
    { "id": "M2", "label": "판매자가 7일 안에 읽어야 효력이 생긴다", "fix": "철회 의사는 소비자가 발송한 날에 효력이 생긴다(제17조④)." },
    { "id": "M3", "label": "광고와 다르면 3개월 또는 30일 중 하나만 지키면 된다", "fix": "두 기간을 모두 지켜야 한다(제17조③)." },
    { "id": "M4", "label": "세일·개봉 상품은 환불 불가라고 쓰면 못 받는다", "fix": "법보다 소비자에게 불리한 약정은 효력이 없다(제35조)." },
    { "id": "M5", "label": "주말은 기간에 안 들어간다", "fix": "주말·공휴일은 그대로 세고, 말일이 토요일·공휴일이면 그다음 날까지(민법 제161조)." },
    { "id": "M6", "label": "받은 날부터 세어 7일", "fix": "받은 날은 세지 않고 다음 날이 첫째 날(민법 제157조)." }
  ],
  "steps": [
    { "id": "pre", "type": "diagnostic", "label": "사전 진단", "min": 2, "items": ["pre1", "pre2"] },
    { "id": "scene", "type": "scene", "label": "도입", "min": 1, "asset": "webtoon-ecommerce-ec01#1-3" },
    { "id": "lecA", "type": "lecture", "label": "강의 A — 7일 세는 법", "min": 3, "video": "media/lecture-a.mp4", "vtt": "captions/lecture-a.ko.vtt", "script": "script#A" },
    { "id": "check1", "type": "check", "label": "확인 문제", "min": 1, "items": ["q01"] },
    { "id": "lecB", "type": "lecture", "label": "강의 B — 뜯은 것과 망가뜨린 것", "min": 3, "video": "media/lecture-b.mp4", "vtt": "captions/lecture-b.ko.vtt", "script": "script#B" },
    { "id": "act", "type": "activity", "label": "철회 저울", "min": 3, "ref": "activity.json" },
    { "id": "lecC", "type": "lecture", "label": "강의 C — 광고와 다를 때·요청문", "min": 2, "video": "media/lecture-c.mp4", "vtt": "captions/lecture-c.ko.vtt", "script": "script#C" },
    { "id": "practice", "type": "practice", "label": "요청문 쓰기", "min": 3, "ref": "practice.json" },
    { "id": "quiz", "type": "quiz", "label": "형성평가", "min": 5, "bank": "items.json", "draw": 5, "pass": 4 },
    { "id": "summary", "type": "summary", "label": "정리·오개념", "min": 2, "cards": "cards.json" }
  ],
  "assets": { "text": "text.md", "script": "script.md", "poster": "media/poster.jpg" },
  "meta": {
    "createdAt": "2026-12-29", "updatedAt": "2026-12-29",
    "lawAsOf": "2026-07-21", "lastVerifiedAt": "2026-12-25", "nextReviewAt": "2027-01-31",
    "legalReview": { "stage1": { "reviewer": "", "reviewedAt": "", "result": "pending" }, "stage2": { "reviewer": "", "reviewedAt": "", "result": "pending" } },
    "lawRefs": ["EC-17-1-1", "EC-17-2-1", "EC-17-3", "EC-17-4", "EC-17-6", "EC-18-2", "EC-18-9", "EC-18-10", "EC-35", "CV-157", "CV-161"],
    "channel_assets": {
      "siteLesson": "ecommerce/lesson/ec01/",
      "youtubeLong": { "videoId": "", "url": "", "durationSec": 660, "chapters": [], "publishedAt": "" },
      "youtubeShorts": [], "instagramReels": [], "instagramCarousel": [],
      "pinnedComment": { "youtube": "", "instagram": "" },
      "sourceScript": "content/ecommerce/ec01/script.md",
      "lastSyncedLawVersion": "EC 2026-07-21"
    }
  }
}
```

### 2-3. `items.json` (문제 은행) · `cards.json` · `activity.json` · `practice.json`
```json
{
  "schema": 1, "lessonId": "ecommerce/ec01",
  "items": [
    {
      "id": "q01", "type": "single", "objectiveId": "O1", "misconceptionId": "M6",
      "stem": "12월 3일(목)에 상품을 받았고 계약내용에 관한 서면도 같은 날 받았어요. 단순 변심으로 청약철회를 하려면 늦어도 언제까지 보내야 할까요?",
      "options": [ { "id": "a", "text": "12월 9일(수)" }, { "id": "b", "text": "12월 10일(목)" }, { "id": "c", "text": "12월 11일(금)" }, { "id": "d", "text": "12월 17일(목)" } ],
      "answer": "b",
      "explanation": "받은 날(3일)은 세지 않고 4일(금)이 첫째 날 → 일곱째 날은 10일(목)입니다.",
      "lawRefs": ["EC-17-1-1", "CV-157"], "difficulty": 1, "tags": ["기간계산"]
    },
    { "id": "q06", "type": "calc", "objectiveId": "O3", "misconceptionId": "M3", "stem": "광고와 다른 물건을 12월 1일 받고 12월 20일 그 사실을 알았습니다. 늦어도 며칠까지 철회할 수 있을까요? (날짜 입력: YYYY-MM-DD)", "answer": "2027-01-19", "acceptPatterns": ["^2027[-./]0?1[-./]19$"], "placeholder": "YYYY-MM-DD", "explanation": "3개월(3월 1일)과 안 날부터 30일(1월 19일)을 모두 지켜야 하므로 빠른 날이 마감입니다.", "lawRefs": ["EC-17-3"] },
    { "id": "q10", "type": "short", "objectiveId": "O4", "stem": "청약철회 요청문에 반드시 들어가야 할 네 가지를 쓰세요.", "accept": ["청약철회", "기한", "발송|보낸 날|발송일", "처리|환급"], "minMatches": 4, "explanation": "① 무엇을 언제 샀고 받았는지 ② ‘청약철회합니다’ ③ 원하는 처리와 기한 ④ 보낸 날짜가 남는 방법.", "lawRefs": ["EC-17-4"] }
  ]
}
```
```json
{
  "schema": 1, "lessonId": "ecommerce/ec01",
  "cards": [
    { "id": "c01", "front": "청약철회 7일은 어느 날부터 세나요?", "back": "계약내용에 관한 서면을 받은 날(서면보다 물건을 늦게 받았다면 물건을 받은 날)부터. 받은 날은 세지 않고 다음 날이 첫째 날.", "misconceptionId": "M6", "lawRefs": ["EC-17-1-1"] }
  ]
}
```
```json
{
  "schema": 1, "lessonId": "ecommerce/ec01", "type": "scale",
  "prompt": "각 카드를 철회 가능 / 철회 제한 / 법 밖으로 나눠 보세요.",
  "buckets": [ { "id": "yes", "label": "철회 가능" }, { "id": "no", "label": "철회 제한" }, { "id": "out", "label": "이 법이 적용되지 않는 거래" } ],
  "cards": [
    { "id": "a1", "situation": "상자만 뜯어 이어폰을 눈으로 확인했어요. '개봉 시 반품 불가' 스티커가 붙어 있었어요.", "answer": "yes", "why": "내용 확인을 위한 포장 훼손은 제한 사유가 아님(제17조②1호 단서). 불리한 약정은 효력 없음(제35조).", "misconceptionId": "M1" }
  ]
}
```
```json
{
  "schema": 1, "lessonId": "ecommerce/ec01", "type": "writing",
  "scenario": "12월 3일 주문·계약 확인 문자, 12월 4일 수령, 12월 6일 단순 변심 반품 요청. 판매자: '개봉 시 반품 불가'.",
  "checks": [
    { "id": "what", "label": "무엇을 언제 샀고 언제 받았는지", "pattern": "\\d+\\s*월|\\d{4}[-.]\\s*\\d+" },
    { "id": "withdraw", "label": "‘청약철회합니다’라는 분명한 말", "pattern": "청약\\s*철회" },
    { "id": "remedy", "label": "원하는 처리와 기한", "pattern": "환급|취소|반환.*\\d+\\s*(영업일|일)" },
    { "id": "record", "label": "보낸 날짜가 남는 방법", "pattern": "게시판|이메일|내용증명|발송" }
  ],
  "model": "…(02 §4-7 템플릿)…"
}
```

### 2-4. 공용 문제 엔진 `common/learn/quiz.js` (의존성 없음 · 단일 전역 `window.JP`)
```js
/* common/learn/quiz.js — 공용 문제 엔진
   의존: JP.Store(common/learn/store.js). 지원 유형: single, multi, order, calc, short */
(function () {
  'use strict';
  var JP = window.JP = window.JP || {};

  function sameSet(a, b) {
    a = (a || []).slice().sort().join('|'); b = (b || []).slice().sort().join('|');
    return a === b;
  }
  function grade(item, response) {
    switch (item.type) {
      case 'single': return response === item.answer;
      case 'multi':  return sameSet(response, item.answer);
      case 'order':  return (response || []).join('>') === (item.answer || []).join('>');
      case 'calc': {
        var pats = item.acceptPatterns || [];
        return pats.some(function (p) { return new RegExp(p).test(String(response || '').trim()); });
      }
      case 'short': {
        var text = String(response || '');
        var hits = (item.accept || []).filter(function (p) { return new RegExp(p).test(text); }).length;
        return hits >= (item.minMatches || (item.accept || []).length);
      }
      default: return false;
    }
  }
  function h(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function renderItem(item, opts) {
    var wrap = h('section', 'jp-q');
    wrap.setAttribute('aria-labelledby', 'q-' + item.id);
    wrap.appendChild(h('h3', 'jp-q-stem', '<span class="jp-q-tag">' + ({single:'선택',multi:'복수 선택',order:'순서',calc:'입력',short:'쓰기'}[item.type] || '') + '</span> <span id="q-' + item.id + '">' + item.stem + '</span>'));
    var body = h('div', 'jp-q-body');
    var resp = null;

    if (item.type === 'single' || item.type === 'multi') {
      var inputType = item.type === 'single' ? 'radio' : 'checkbox';
      item.options.forEach(function (o) {
        var lab = h('label', 'jp-opt');
        lab.innerHTML = '<input type="' + inputType + '" name="' + item.id + '" value="' + o.id + '"><span>' + o.text + '</span>';
        body.appendChild(lab);
      });
    } else if (item.type === 'order') {
      var list = h('ol', 'jp-order');
      var order = (item.shuffle || item.options.map(function (o) { return o.id; }));
      order.forEach(function (id) {
        var txt = (item.options.filter(function (o) { return o.id === id; })[0] || {}).text || id;
        var li = h('li', 'jp-order-item', '<span>' + txt + '</span><span class="jp-order-btns"><button type="button" class="jp-up" aria-label="위로">↑</button><button type="button" class="jp-dn" aria-label="아래로">↓</button></span>');
        li.dataset.id = id;
        list.appendChild(li);
      });
      list.addEventListener('click', function (e) {
        var btn = e.target.closest('button'); if (!btn) return;
        var li = btn.closest('.jp-order-item');
        if (btn.classList.contains('jp-up') && li.previousElementSibling) list.insertBefore(li, li.previousElementSibling);
        if (btn.classList.contains('jp-dn') && li.nextElementSibling) list.insertBefore(li.nextElementSibling, li);
        btn.focus();
      });
      body.appendChild(list);
    } else if (item.type === 'calc') {
      body.appendChild(h('label', 'jp-calc', '<span>' + (item.placeholder || '답 입력') + '</span><input type="text" inputmode="text" autocomplete="off">'));
    } else {
      body.appendChild(h('label', 'jp-short', '<span>답안</span><textarea rows="3"></textarea>'));
    }

    var actions = h('div', 'jp-q-actions');
    var submit = h('button', 'jp-btn jp-submit', '제출');
    var guessed = h('label', 'jp-guess', '<input type="checkbox"><span>찍었어요</span>');
    var feedback = h('div', 'jp-feedback');
    feedback.setAttribute('aria-live', 'polite');
    actions.appendChild(submit); actions.appendChild(guessed);
    wrap.appendChild(body); wrap.appendChild(actions); wrap.appendChild(feedback);

    submit.addEventListener('click', function () {
      if (item.type === 'single') {
        var c = body.querySelector('input:checked'); resp = c ? c.value : null;
      } else if (item.type === 'multi') {
        resp = [].map.call(body.querySelectorAll('input:checked'), function (c) { return c.value; });
      } else if (item.type === 'order') {
        resp = [].map.call(body.querySelectorAll('.jp-order-item'), function (li) { return li.dataset.id; });
      } else {
        resp = (body.querySelector('input,textarea') || {}).value || '';
      }
      if (resp == null || resp === '' || (Array.isArray(resp) && !resp.length)) { feedback.textContent = '답을 고르거나 입력해 주세요.'; return; }
      var ok = grade(item, resp);
      if (JP.Store) JP.Store.recordItem(item, ok, resp, { guessed: guessed.querySelector('input').checked });
      feedback.className = 'jp-feedback ' + (ok ? 'ok' : 'ng');
      feedback.innerHTML = (ok ? '<b>정답입니다.</b> ' : '<b>다시 볼까요?</b> ') + item.explanation +
        '<div class="jp-law">근거: ' + (item.lawRefs || []).join(', ') + '</div>';
      submit.textContent = '다시 풀기';
      if (ok && opts && typeof opts.onPass === 'function') opts.onPass(item);
    });
    return wrap;
  }
  JP.Quiz = {
    grade: grade,
    renderItem: renderItem,
    mount: function (root, items, opts) {
      root.innerHTML = '';
      items.forEach(function (it) { root.appendChild(renderItem(it, opts)); });
    }
  };
})();
```

### 2-5. 차시 렌더 규칙(빌드 `tools/gen-lessons.pl`)
- `lesson.json`의 `steps` 순서대로 섹션을 만들고, `steps[].type`별 렌더러(진단·장면·강의·확인·활동·실습·퀴즈·정리)를 둔다.
- 진도 저장 지점: 각 step 완료 시 `JP.Store.setProgress(lessonId, { step: idx })`. 새로고침 시 `progress.step`부터 이어 보기(“이어서 볼까요?” 버튼).
- 형성평가: `bank`에서 `draw`개를 무작위 추출(같은 날 같은 차시는 시드 고정), `pass`개 이상이면 통과. 오답이면 해설 → 같은 `objectiveId`의 다른 문항으로 재도전(횟수 제한 없음).
- **법령 숫자·기한은 영상에 굽지 않고** 옆 글자·자막 레이어로(개정 시 글자만 교체).
- `meta.lawRefs`를 `content/law/*.json`과 대조해 `usedIn`을 빌드 시 갱신(`content/law/trace-index.json`).

---

## 3. P0-2·P0-3 localStorage 저장 설계 + 백업(내보내기/가져오기)

### 3-1. 키 설계(접두어 `jp.v1.` · 스키마 버전으로 마이그레이션)
| 키 | 내용 | 예시 값(구조) |
|---|---|---|
| `jp.v1.meta` | 스키마·앱 버전 | `{"schema":1,"app":"jeoul-pumpum","createdAt":"2026-12-29T09:00:00+09:00","updatedAt":"…"}` |
| `jp.v1.settings` | 접근성·표시 설정 | `{"fontScale":100,"contrast":"normal","motion":true,"dataSaver":false}` |
| `jp.v1.progress` | 차시별 진도 | `{"lessons":{"ecommerce/ec01":{"startedAt":"…","lastAt":"…","step":4,"completedAt":null,"visits":2,"seconds":312}}}` |
| `jp.v1.results` | 문항별 결과(숙달 계산용) | `{"items":{"ecommerce/ec01#q01":{"attempts":2,"correct":1,"wrong":1,"lastOk":true,"lastChoice":"b","guessed":false,"firstAt":"…","lastAt":"…","correctDays":["2026-12-29"],"masteredAt":null}}}` |
| `jp.v1.wrongbook` | **오해별** 오답노트 | `{"byMisconception":{"M6":{"count":2,"open":1,"itemIds":["ecommerce/ec01#q01"],"firstAt":"…","lastAt":"…","resolvedAt":null}}}` |
| `jp.v1.review` | 1·7·30일 간격복습 | `{"cards":{"ecommerce/ec01#c01":{"due":"2026-12-30","interval":1,"reps":0,"lapses":0,"lastGrade":null,"lastAt":null}}}` |
| `jp.v1.notes` | 실습 짧은 글 저장(선택) | `{"lessons":{"ecommerce/ec01":{"text":"…","savedAt":"…"}}}` |
| `jp.v1.completion` | 학습완료증 발급 기록 | `{"courses":{"ecommerce":{"completedAt":"…","lessons":["ec01",…],"examScore":18,"certId":"a1b2c3d4","lawAsOf":"2026-07-21"}}}` |
| `jp.v1.salt` | 발급번호 해시용 무작위 값(개인정보 아님) | `"8f2c…"` |

- **개인정보를 받지 않는다**: 이름·전화·이메일 입력칸 없음. 표시 이름은 선택 입력이며 로컬에만.
- **공용 기기**: 모든 화면 하단(또는 설정 메뉴)에 “이 기기에서 기록 지우기” 항상 노출 → `jp.v1.*` 전부 삭제 + 확인 대화상자.
- **용량**: 전체 기록 ≈ 수십 KB(문항 수백 개 기준). `localStorage.setItem` 실패(용량·사생활 보호 모드)는 try/catch로 잡고 상단 배너 “이 브라우저에서는 기록이 저장되지 않아요 — 기록 내보내기를 이용해 주세요.”
- **iOS Safari**: 7일 미사용 시 저장값 삭제 가능 → 홈 화면 설치 안내 + “기록 내보내기” 강조 + 7일·30일 복습 알림(.ics, P1).

### 3-2. 오답노트 = **오해 목록**
- 문항 단위가 아니라 `misconceptionId` 단위로 묶는다. 화면 표시 예: “기간을 받은 날부터 세지 않아요 (3번) — 다시 볼 문항 2개”.
- 같은 목표의 **다른 문항**으로 재도전 → 맞히면 `open` 감소, `open === 0`이면 `resolvedAt` 기록 → “해결됨”.
- 숙달 기준: **서로 다른 날짜에 두 번 맞힘**(`correctDays`에 날짜가 2개 이상). 같은 날 연달아 맞힌 것은 한 번으로 계산.
- 상태 4단계: 아직 안 배움 → 배우는 중 → 한 번 맞힘 → 숙달.

### 3-3. 간격복습(1·7·30일 → 90일 선택)
| 등급 | 규칙 |
|---|---|
| `good`(정답, 찍지 않음) | `interval`을 다음 단계로(1→7→30→90). `due = 오늘 + interval` |
| `guessed`(“찍었어요” 체크) | 간격을 늘리지 않음(같은 단계 유지, `due = 오늘 + 1`) |
| `again`(오답) | `interval = 1`, `lapses++`, `due = 오늘 + 1`, 오답노트 추가 |

### 3-4. `common/learn/store.js` (핵심부)
```js
/* common/learn/store.js — 저장·복습일정·내보내기/가져오기 */
(function () {
  'use strict';
  var JP = window.JP = window.JP || {};
  var P = 'jp.v1.', SCHEMA = 1;
  var INTERVALS = [1, 7, 30, 90];
  function now() { return new Date().toISOString(); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function addDays(ymd, n) { var d = new Date(ymd + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function get(key, fallback) { try { var s = localStorage.getItem(P + key); return s ? JSON.parse(s) : fallback; } catch (e) { return fallback; } }
  function set(key, val) { try { localStorage.setItem(P + key, JSON.stringify(val)); return true; } catch (e) { return false; } }
  function update(key, fallback, fn) { var v = get(key, fallback); var r = fn(v) || v; set(key, r); return r; }

  function recordItem(item, ok, response, opts) {
    var fullId = item.lessonId + '#' + item.id;
    var d = today(), t = now();
    update('results', { items: {} }, function (r) {
      var e = r.items[fullId] || (r.items[fullId] = { attempts: 0, correct: 0, wrong: 0, correctDays: [], masteredAt: null });
      e.attempts++; e.lastOk = ok; e.lastChoice = response; e.guessed = !!(opts && opts.guessed); e.lastAt = t;
      if (ok) {
        e.correct++;
        if (e.correctDays.indexOf(d) < 0) e.correctDays.push(d);
        if (!e.masteredAt && e.correctDays.length >= 2) e.masteredAt = t;
      } else { e.wrong++; }
      return r;
    });
    if (item.misconceptionId) {
      update('wrongbook', { byMisconception: {} }, function (wb) {
        var m = wb.byMisconception[item.misconceptionId] || (wb.byMisconception[item.misconceptionId] = { count: 0, open: 0, itemIds: [], resolvedAt: null });
        if (ok) { m.open = Math.max(0, m.open - 1); if (m.open === 0) m.resolvedAt = t; }
        else { m.count++; m.open++; m.resolvedAt = null; if (m.itemIds.indexOf(fullId) < 0) m.itemIds.push(fullId); }
        m.lastAt = t; return wb;
      });
    }
    update('meta', { schema: SCHEMA, app: 'jeoul-pumpum', createdAt: t }, function (m) { m.updatedAt = t; return m; });
  }

  function scheduleCard(cardId, grade) {
    var d = today(), t = now();
    update('review', { cards: {} }, function (rv) {
      var c = rv.cards[cardId] || (rv.cards[cardId] = { due: d, interval: 1, reps: 0, lapses: 0, lastGrade: null, lastAt: null });
      if (grade === 'good') {
        var i = INTERVALS.indexOf(c.interval); c.interval = INTERVALS[Math.min((i < 0 ? 0 : i) + 1, INTERVALS.length - 1)]; c.reps++;
      } else if (grade === 'guessed') {
        c.reps++; /* 간격 늘리지 않음: 같은 간격 유지, 내일 다시 */
      } else { c.interval = 1; c.lapses++; }
      c.due = addDays(d, grade === 'guessed' ? 1 : c.interval); c.lastGrade = grade; c.lastAt = t;
      return rv;
    });
  }
  function dueCards(day) {
    var rv = get('review', { cards: {} }), out = [];
    Object.keys(rv.cards).forEach(function (id) { if (rv.cards[id].due <= (day || today())) out.push(id); });
    return out;
  }

  function exportAll() {
    var payload = {};
    ['meta','settings','progress','results','wrongbook','review','notes','completion'].forEach(function (k) { payload[P + k] = get(k, null); });
    var body = { app: 'jeoul-pumpum', kind: 'backup', schema: SCHEMA, exportedAt: now(), payload: payload };
    body.checksum = 'fnv1a:' + fnv(JSON.stringify(body.payload));
    return JSON.stringify(body, null, 2);
  }
  function fnv(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; } return h.toString(16); }
  function importAll(text, mode) {
    var obj = JSON.parse(text);
    if (!obj || obj.app !== 'jeoul-pumpum' || obj.kind !== 'backup') throw new Error('저울의 품격 기록 파일이 아닙니다.');
    if (obj.schema > SCHEMA) throw new Error('이 기기의 앱보다 최신 기록입니다. 앱을 먼저 새로고침해 주세요.');
    if (obj.checksum !== 'fnv1a:' + fnv(JSON.stringify(obj.payload))) throw new Error('파일이 손상되었거나 일부가 바뀌었습니다.');
    Object.keys(obj.payload).forEach(function (full) {
      if (full.indexOf(P) !== 0) return;
      var k = full.slice(P.length), incoming = obj.payload[full];
      if (incoming == null) return;
      if (mode === 'replace') { set(k, incoming); return; }
      // merge: 결과는 합산, 진도는 더 나아간 step, 복습은 더 이른 due
      if (k === 'results') update('results', { items: {} }, function (cur) {
        Object.keys(incoming.items).forEach(function (id) {
          var a = cur.items[id], b = incoming.items[id];
          if (!a) { cur.items[id] = b; return; }
          a.attempts += b.attempts; a.correct += b.correct; a.wrong += b.wrong;
          a.correctDays = Array.from(new Set((a.correctDays || []).concat(b.correctDays || []))).sort();
          a.lastAt = a.lastAt > b.lastAt ? a.lastAt : b.lastAt;
          if (!a.masteredAt && b.masteredAt) a.masteredAt = b.masteredAt;
        });
        return cur;
      });
      else if (k === 'progress') update('progress', { lessons: {} }, function (cur) {
        Object.keys(incoming.lessons).forEach(function (id) {
          var a = cur.lessons[id], b = incoming.lessons[id];
          if (!a || b.step > a.step) cur.lessons[id] = b;
        });
        return cur;
      });
      else if (k === 'review') update('review', { cards: {} }, function (cur) {
        Object.keys(incoming.cards).forEach(function (id) {
          var a = cur.cards[id], b = incoming.cards[id];
          if (!a || b.due < a.due) cur.cards[id] = b;
        });
        return cur;
      });
      else set(k, incoming);
    });
    return true;
  }
  function eraseAll() { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(P) === 0) localStorage.removeItem(k); }); }

  JP.Store = { get: get, set: set, update: update, recordItem: recordItem, scheduleCard: scheduleCard, dueCards: dueCards,
               exportAll: exportAll, importAll: importAll, eraseAll: eraseAll, today: today, addDays: addDays,
               setProgress: function (lessonId, patch) { return update('progress', { lessons: {} }, function (p) {
                 var e = p.lessons[lessonId] || (p.lessons[lessonId] = { startedAt: now(), lastAt: now(), step: 0, completedAt: null, visits: 0, seconds: 0 });
                 Object.keys(patch).forEach(function (k) { e[k] = patch[k]; }); e.lastAt = now(); return p; }); }
  };
})();
```

### 3-5. 내보내기/가져오기 UI 규칙
- 버튼: “기록 내보내기(JSON)” → `Blob` → 파일명 `jeoul-progress-YYYYMMDD.json` 다운로드. 내용은 `meta`·`settings`·`progress`·`results`·`wrongbook`·`review`·`notes`·`completion`.
- 가져오기: 파일 선택 → 미리보기(“차시 3개·복습 카드 12장·문항 기록 40개”) → `[합치기]` / `[덮어쓰기]` 선택 → 확인 문구. 오류(앱 아님·스키마 상위·체크섬 불일치)는 사유를 그대로 표시.
- 가져오기 후 새로고침 없이 화면 갱신 이벤트 `window.dispatchEvent(new CustomEvent('jp:store-changed'))`.
- 공용 기기: “기록 지우기”는 되돌릴 수 없음을 확인 문구에 명시.

---

## 4. P0-5 빌드 시 통합 검색 인덱스 구조

### 4-1. `search-index.json` 스키마(빌드 산출물, 루트)
```json
{
  "version": 1,
  "builtAt": "2026-12-29T09:00:00+09:00",
  "counts": { "lesson": 1, "faq": 1, "terms": 1, "kit": 1, "cardnews": 1, "webtoon": 1 },
  "docs": [
    {
      "id": "lesson/ecommerce/ec01",
      "type": "lesson",
      "course": "ecommerce",
      "courseName": "전자상거래",
      "title": "포장을 뜯었는데, 반품될까? — 청약철회",
      "url": "ecommerce/lesson/ec01/",
      "summary": "받은 날부터 7일, 광고와 다르면 3개월 이내이면서 30일 이내. 철회 저울 8장과 요청문 실습.",
      "text": "청약철회 7일은 계약내용에 관한 서면을 받은 날부터… 내용 확인을 위한 포장 훼손은 제한 사유가 아님…",
      "tags": ["청약철회", "7일", "반품", "개봉", "3개월", "30일", "요청문"],
      "law": ["EC-17-1-1", "EC-17-2-1", "EC-17-3"],
      "updatedAt": "2026-12-29"
    }
  ],
  "law": [ { "key": "EC-17-1-1", "label": "전자상거래법 제17조①1", "url": "https://www.law.go.kr/LSW/lsInfoR.do?efYd=20260721&lsiSeq=282793" } ]
}
```
- **크기 예산**: 문서당 `text`는 600자 이내로 자른다(전체 본문은 `url`에서). 전체 200문서 이하일 때 ≤ 500 KB 목표. 초과 시 `docs`에서 `text`를 빼고 `search-body.json`(id→본문)으로 분리.
- **색인 대상**: `content/**/lesson.json`·`text.md`·`items.json`(문제 지문/해설)·`cards.json`, 기존 `faq.html`·`terms.html`·`kit/*.html`·`cardnews/*/index.html`·`webtoon*/script.js` 대사(태그 제거 후).
- **빌드 스크립트**(Perl, 기존 도구와 같은 방식) `tools/gen-search-index.pl` 핵심:
  ```perl
  #!/usr/bin/perl
  # 실행: perl tools/gen-search-index.pl   (루트에서) → search-index.json
  use strict; use warnings; use JSON::PP; use utf8; use Encode qw(decode);
  binmode STDOUT, ':utf8';
  sub slurp { my $f=shift; open my $h,'<:encoding(UTF-8)',$f or die "$f: $!"; local $/; <$h> }
  sub text { my $s=shift; $s =~ s/<script.*?<\/script>//gs; $s =~ s/<style.*?<\/style>//gs; $s =~ s/<[^>]+>/ /g; $s =~ s/\s+/ /g; $s =~ s/^\s+|\s+$//g; $s }
  my @docs;
  # 1) 차시(JSON)
  for my $f (glob 'content/*/*/lesson.json') {
    my $j = decode_json(slurp($f)); my $d = $f; $d =~ s{content/[^/]+/}{}; $d =~ s{/lesson\.json$}{};
    my $body = text(slurp("content/$j->{courseId}/$d/text.md") // '');
    push @docs, { id=>"lesson/$j->{id}", type=>'lesson', course=>$j->{courseId}, title=>$j->{title},
                  url=>"$j->{courseId}/lesson/$d/", summary=>$j->{subtitle} // '', text=>substr($body,0,600),
                  tags=>[ map { $_->{label} } @{$j->{misconceptions} // []} ], law=>$j->{meta}{lawRefs} // [], updatedAt=>$j->{meta}{updatedAt} };
  }
  # 2) 기존 HTML 페이지(FAQ·용어·키트·카드뉴스)
  for my $f (glob '*/faq.html') { my $c = $f; $c =~ s{/faq\.html$}{}; my $t = text(slurp($f));
    push @docs, { id=>"faq/$c", type=>'faq', course=>$c, title=>"$c FAQ", url=>"$c/faq.html", summary=>substr($t,0,120), text=>substr($t,0,600), tags=>['FAQ'], law=>[] }; }
  for my $f (glob '*/terms.html') { my $c = $f; $c =~ s{/terms\.html$}{}; my $t = text(slurp($f));
    push @docs, { id=>"terms/$c", type=>'terms', course=>$c, title=>"$c 용어사전", url=>"$c/terms.html", summary=>substr($t,0,120), text=>substr($t,0,600), tags=>['용어'], law=>[] }; }
  # 3) 법령 메타
  my @law;
  for my $f (glob 'content/law/*.json') { my $j = decode_json(slurp($f));
    for my $a (@{$j->{articles} // []}) { push @law, { key=>$a->{traceKey}, label=>$a->{label}, url=>$a->{sourceUrl} }; } }
  my $out = { version=>1, builtAt=>do { my @t=gmtime(time+9*3600); sprintf('%04d-%02d-%02dT%02d:%02d:%02d+09:00', $t[5]+1900,$t[4]+1,$t[3],$t[2],$t[1],$t[0]) },
              counts=>{}, docs=>\@docs, law=>\@law };
  my $json = JSON::PP->new->utf8->pretty->canonical->encode($out);
  open my $o, '>:raw', 'search-index.json' or die $!; print $o $json; close $o;
  print "search-index.json: ".scalar(@docs)." docs\n";
  ```

### 4-2. 클라이언트 검색 `common/learn/search.js` (지연 로드 + 키보드 탐색)
```js
(function () {
  'use strict';
  var JP = window.JP = window.JP || {};
  var indexPromise = null;
  function base() { var m = document.querySelector('meta[name="jp-base"]'); return (m && m.content) || './'; }
  function loadIndex() { if (!indexPromise) indexPromise = fetch(base() + 'search-index.json').then(function (r) { return r.json(); }); return indexPromise; }
  function norm(s) { return String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ''); }
  function score(doc, q) {
    var nq = norm(q); if (!nq) return 0;
    var t = norm(doc.title), g = norm((doc.tags || []).join(' ')), b = norm(doc.text + ' ' + (doc.summary || ''));
    var s = 0; if (t.indexOf(nq) >= 0) s += 16; if (g.indexOf(nq) >= 0) s += 8;
    // 2글자 이상이면 2-gram 부분 일치도 가산
    if (nq.length >= 2) { for (var i = 0; i < nq.length - 1; i++) { var bg = nq.substr(i, 2); if (b.indexOf(bg) >= 0) s += 1; } }
    if (b.indexOf(nq) >= 0) s += 4;
    return s;
  }
  function search(index, q, limit) {
    return index.docs.map(function (d) { return { d: d, s: score(d, q) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, limit || 20)
      .map(function (x) { return x.d; });
  }
  JP.Search = { loadIndex: loadIndex, search: search };
  // 모든 페이지 <head>에 <meta name="jp-base" content="../../"> 같은 상대 경로를 넣어 둔다(프로젝트 하위 경로·go.kr 이전에 안전).
  // 검색 UI(mount)는 생략 — 입력창 focus 시 loadIndex(), input 120ms debounce,
  // 결과 ul[role=listbox] / li[role=option] + aria-activedescendant, ↑↓ Enter Esc, <mark> 강조.
})();
```

---

## 5. P0-4 기본 접근성 수정 체크리스트 (목표: 한국형 웹 콘텐츠 접근성 지침 2.2 수준)

### 5-1. 체크리스트(전 페이지 공통 틀)
- [ ] **본문 바로가기**: `<body>` 첫 요소로 `<a class="skip-link" href="#main">본문 바로가기</a>` (포커스 때만 보임)
- [ ] **`<main id="main" tabindex="-1">`**: 모든 페이지에 1개. `<header>`·`<nav aria-label="주 메뉴">`·`<footer>` 랜드마크
- [ ] **`:focus-visible`**: `outline: 3px solid #1d4ed8; outline-offset: 2px;` — `outline:none`만 두는 규칙 금지(기존 `:focus` 규칙 대체)
- [ ] **제목 구조**: 페이지당 `<h1>` 1개, h1→h2→h3 순서(건너뛰기 금지)
- [ ] **이미지 대체 텍스트**: 정보성 `alt`, 장식 `alt=""`; 차트·카드뉴스 이미지에 같은 내용의 텍스트 제공
- [ ] **색 대비**: 본문 4.5:1 이상, 큰 글씨 3:1 이상; 색만으로 정답·위험을 표시하지 않음(아이콘·문구 병기)
- [ ] **글자 크기 100/125/150% 토글**: `<html data-font="125">` + `font-size: calc(16px * var(--fs,1))`; 고령층 페이지 기본 20px; 200% 확대에서도 가로 스크롤 없음
- [ ] **고대비 테마**: `<html data-contrast="high">` — 배경 #000/글자 #fff, 링크 #ffe066, 테두리 2px
- [ ] **모션**: `prefers-reduced-motion: reduce` 존중 + 수동 “움직임 줄이기” 토글; 번쩍임 없음
- [ ] **터치 영역**: 최소 48×48px(모바일 56px, 고령층 큰 버튼); 요소 간격 충분
- [ ] **키보드 완주**: Tab/Shift+Tab/Enter/Space/Esc로 학습·퀴즈·실습·복습 완료; 포커스 트랩 없음; 모달은 열림 시 포커스 이동·Esc 닫기·닫으면 원래 위치 복귀
- [ ] **폼**: `<label for>` 연결, 오류는 `aria-describedby` + `aria-live="polite"`로 알림
- [ ] **퀴즈 피드백**: `aria-live="polite"`, 정답/오답을 문구로도 표시
- [ ] **VTT 자막**: 모든 `<video>`에
  ```html
  <video controls preload="metadata" poster="media/poster.jpg">
    <source src="media/lecture-a.mp4" type="video/mp4">
    <track kind="captions" src="captions/lecture-a.ko.vtt" srclang="ko" label="한국어" default>
  </video>
  <p class="transcript"><a href="script.md">강의 대본 보기</a></p>
  ```
  자동 재생 금지, 소리 끄기 가능, 자막 크기·위치 조정(브라우저 기본 + CSS `::cue`)
- [ ] **저사양·데이터 절약 모드**: 영상 대신 스토리보드 컷 + TTS/오디오 + 핵심 요약
- [ ] **360px**: `overflow-x` 가로 스크롤 없음; 표는 가로 스크롤 컨테이너(`role="region" tabindex="0" aria-label`)
- [ ] **링크 문구**: “여기”·“더보기” 대신 목적어 포함(“청약철회 요청서 양식 열기”)
- [ ] **`lang="ko"`** 유지, 외국어 구절은 `lang` 속성

### 5-2. 공통 CSS·HTML 스니펫
```css
/* common/learn/learn.css */
:root { --fs: 1; --bg: #0d0b14; --fg: #f1edf8; --focus: #7cc4ff; }
html[data-font="125"] { --fs: 1.25; }
html[data-font="150"] { --fs: 1.5; }
html { font-size: calc(16px * var(--fs)); }
html[data-contrast="high"] { --bg:#000; --fg:#fff; --focus:#ffe066; }
html[data-contrast="high"] a { color: #ffe066; }
body { background: var(--bg); color: var(--fg); line-height: 1.7; }
.skip-link { position: absolute; left: -9999px; top: 0; z-index: 1000; background: #fff; color: #000; padding: 10px 14px; }
.skip-link:focus { left: 8px; top: 8px; }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; border-radius: 4px; }
button, a.btn, input, select, textarea { min-height: 48px; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; } }
html[data-motion="off"] *, html[data-motion="off"] *::before, html[data-motion="off"] *::after { animation: none !important; transition: none !important; }
```
```html
<body>
  <a class="skip-link" href="#main">본문 바로가기</a>
  <header>…</header>
  <main id="main" tabindex="-1">…</main>
  <footer>…</footer>
</body>
```

### 5-3. 설정 저장 `common/learn/settings.js`
```js
(function () {
  var JP = window.JP = window.JP || {}, K = 'jp.v1.settings';
  var defaults = { fontScale: 100, contrast: 'normal', motion: true, dataSaver: false };
  function load() { try { return Object.assign({}, defaults, JSON.parse(localStorage.getItem(K) || '{}')); } catch (e) { return Object.assign({}, defaults); } }
  function apply(s) {
    var r = document.documentElement;
    r.setAttribute('data-font', String(s.fontScale)); r.setAttribute('data-contrast', s.contrast);
    r.setAttribute('data-motion', s.motion ? 'on' : 'off'); r.setAttribute('data-data-saver', s.dataSaver ? 'on' : 'off');
  }
  function save(patch) { var s = Object.assign(load(), patch); try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {} apply(s); return s; }
  JP.Settings = { load: load, save: save, apply: apply };
  apply(load());
})();
```

---

## 6. P0-6 학습완료증 — 명칭·UI 원칙

### 6-1. 명칭 원칙
- 로그인·본인 확인이 없는 단계에서는 **“수료증”**이 아니라 **“학습완료증”**.
- 화면 상단에 항상 표시: **“본인 확인 없음”** · “이 증서는 이 브라우저에 저장된 학습 기록으로 표시되며, 본인 확인 절차가 없습니다. 공식 수료증이 아닙니다.”
- 공정위 로고·인장·훈장·공식 문서처럼 보이는 장식 사용 금지. “교육 콘텐츠”임을 명시.
- P2에서 공식 수료증(발급 주체·진위 확인)이 승인되면 별도 명칭·화면으로 분리하고 기존 학습완료증은 “학습 기록 확인서”로 남긴다.

### 6-2. 화면 구성(인쇄용, A4)
```text
┌──────────────────────────────────────────────┐
│  학습완료증                     [본인 확인 없음] │
│  ─────────────────────────────────────────── │
│  표시 이름(선택): 학습자            발급번호: a1b2c3d4 │
│  과정: 전자상거래 (필수 5차시 중 5차시 완료)          │
│  형성평가: 5/5 통과 · 총괄평가: 18/20               │
│  완료일: 2027-01-15 · 법령 기준: 2026-07-21         │
│  최종 검토: 2026-12-29 · 다음 검토: 2027-01-31      │
│  ─────────────────────────────────────────── │
│  ※ 본인 확인 절차가 없는 학습 기록 확인용 화면이며,   │
│    공식 수료증이 아닙니다. 기록은 이 브라우저에만 저장됩니다. │
│  [인쇄·PDF 저장] [기록 내보내기] [닫기]              │
└──────────────────────────────────────────────┘
```
- 발급 조건(기본): 필수 차시 형성평가 모두 통과 + 총괄평가 16/20 이상 + 실습 결과물 1건.
- `certId`: `crypto.subtle.digest('SHA-256', JSON.stringify(payload) + salt)` 앞 8자 — **표시용**이며 “기기 내 기록 확인용, 위·변조 방지 기능 아님” 문구를 함께 쓴다.
- 인쇄 CSS: `@media print { .no-print{display:none} body{background:#fff;color:#000} @page{size:A4;margin:18mm} }`.
- 표시 이름은 선택 입력·로컬 저장만(빈 값이면 “학습자”). 개인정보 수집 없음.
- 부분 완료 시: 1/5 완료 등 진행률을 보여 주고 “아직 발급 전” 안내.

---

## 7. P0 검증 — 실사용자 8명 관찰 테스트 시나리오 & 합격 기준

### 7-1. 참여자(총 8명)
| 집단 | 인원 | 조건 | 비고 |
|---|---:|---|---|
| 청소년 | 3 | 14~18세, 온라인 쇼핑·중고거래 경험 | 보호자 동의(미성년) |
| 성인 | 3 | 25~49세, 스마트폰·PC 사용 | 직업 다양 |
| 고령층 | 2 | 65세 이상, 큰글씨 페이지 사용 | 큰글씨·글자 150% 설정으로 시작 |

- 동의·안내(5분): “수업이 아니라 사이트를 쓰기 쉽게 만드는 관찰입니다. 도와드리지 않습니다. 생각나는 대로 말해 주세요. 기록은 익명으로만 정리합니다.”(녹화·화면 기록은 별도 동의)
- 진행: 1명씩 45분(도입 5 · 과제 25 · 인터뷰 10 · 마무리 5). 진행자는 말하지 않고 막히는 지점·시간·오류를 기록.

### 7-2. 과제 시나리오
| 과제 | 시나리오(참여자에게 읽어 주는 말) | 성공 정의 | 제한 시간 |
|---|---|---|---:|
| T1 진입 | “홈에서 전자상거래 과정의 ‘청약철회’ 차시를 찾아 시작해 보세요.” | 차시 페이지에서 사전 진단 시작 | 2분 |
| T2 학습 | “강의 A를 보고 확인 문제에 답해 보세요.” | 확인 문제 정답 | 3분 |
| T3 활동 | “철회 저울 8장을 가능·제한·법 밖으로 나눠 보세요.” | 8장 중 6장 이상 정확히 분류 | 5분 |
| T4 실습 | “단비의 경우로 청약철회 요청문을 써 보세요.” | 필수 4요소 모두 충족 | 6분 |
| T5 형성평가 | “형성평가 5문항을 풀어 보세요.” | 5문항 중 4문항 이상 | 5분 |
| T6 재방문 | “다음 날 다시 왔을 때 이어서 볼 수 있는지 확인해 보세요.”(세션 후 1일 뒤 링크 또는 같은 세션에서 새로고침) | 이어보기 또는 복습 카드 표시 확인 | 2분 |

### 7-3. 합격 기준(릴리스 게이트)
- [ ] **핵심 과제 성공률 80% 이상**: T3·T4·T5 각각 8명 중 7명 이상(80% = 6.4 → 7명), 또는 핵심 3과제 전체 시도 24건 중 20건 이상 성공
- [ ] **전체 과제 성공률 80% 이상**(6과제 48건 중 39건 이상)
- [ ] **중대 오류(S1·S2) 0건** — 법령 오해를 유발하는 문구·정답 오류·완주 불가
- [ ] **만족도 4.0/5 이상**(종료 설문 3문항 평균)
- [ ] **도움 없이 완주** — 진행자 개입 0회로 과제 완료한 참여자 6명 이상
- [ ] 고령층 2명: 글자 확대·큰 버튼으로 T1·T3 완주(핵심 과제 성공률 기준에 포함)
- [ ] 차시 길이 확정: “22분이 적당” 응답이 과반이면 22분, 아니면 30분으로 표준 확정

### 7-4. 관찰 기록표(항목)
| 참여자 ID | 집단 | 과제 | 성공(Y/N) | 시간 | 막힌 지점(화면·버튼) | 말한 오해 | 심각도(S1~S4) | 메모 |
|---|---|---|---|---|---|---|---|---|
| P1 | 고령층 | T3 |  |  |  | “스티커 있으면 안 되지?” | S2 |  |

- 심각도: **S1** 완주 불가 / **S2** 잘못된 이해·법령 오해 유발 / **S3** 불편·시간 지연 / **S4** 미관·사소함.
- 수정 규칙: S1·S2는 공개 전 수정 → 수정 후 3명 재테스트. S3는 시범 과정 기간 내. 결과는 `docs/tuesday_upgrade_pack/user_test_YYYYMMDD.md`에 저장.

---

## 8. go.kr 기관 주소 이전·옛 주소 리다이렉트 체크리스트 + P2 전환 기준

### 8-1. 왜 시범 공개 전에 권고하는가
“낯선 주소를 의심하라”고 가르치는 사이트가 개인 계정 GitHub Pages 하위 경로(`yangsmile81.github.io/-/`)에 있으면 신뢰·모델링의 구조적 약점이 된다. 기관 주소(예: `edu.ftc.go.kr` 등)로 옮기고 옛 주소는 자동 이동시킨다.

### 8-2. 이전 체크리스트
- [ ] 기관 도메인·하위 경로 확정(소유 부서·DNS 권한 확인) — 예: `https://edu.ftc.go.kr/jeoul/`
- [ ] 호스팅 결정: ① GitHub Pages + 사용자 지정 도메인(CNAME) ② 기관 정적 웹호스팅. HTTPS 인증서 발급·자동 갱신
- [ ] 전 페이지 `<link rel="canonical" href="https://<새 주소>/...">`, `og:url`·`og:image` 절대 URL로 갱신
- [ ] **옛 주소 처리**(GitHub Pages는 서버 301 불가 → HTML 리다이렉트):
  ```html
  <!-- 기존 github.io 각 페이지 상단 -->
  <meta http-equiv="refresh" content="0; url=https://<새 주소>/<경로>">
  <link rel="canonical" href="https://<새 주소>/<경로>">
  <meta name="robots" content="noindex">
  <script>location.replace('https://<새 주소>/<경로>' + location.search + location.hash);</script>
  ```
  기관 서버를 쓰면 301 영구 리다이렉트를 우선(가능하면). 최소 **12~24개월** 유지, 옛 도메인 등록·갱신 2년 유지.
- [ ] **옛 경로 리다이렉트 표**: 루트의 `games.html`·`m.html`·`news.html`·`cardnews.html`·`webtoons.html`·`videos.html`(README: “예전 주소는 ecommerce로 자동 이동”) → 대응 `ecommerce/...` 경로 유지; 구 경로 목록을 `redirects.json`(from→to)으로 만들어 빌드 점검
- [ ] `sitemap.xml`·`robots.txt` 새 도메인으로 생성; Google Search Console·네이버 웹마스터도구에 새 도메인 등록 + “주소 변경” 도구
- [ ] 내부 링크 전수 점검(`grep -rn 'yangsmile81.github.io'`) — 절대 URL·QR·인쇄물·유튜브 설명란·인스타 프로필 링크·고정댓글 갱신
- [ ] 홈 상단 공지 배너 “주소가 바뀌었습니다(자동 이동)” 6개월, FAQ에 안내
- [ ] 보안 헤더(CSP, X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin, HSTS) — 기관 서버인 경우
- [ ] 개인정보 처리방침(기록은 브라우저에만, 익명 통계만), 접근성 목표(한국형 웹 콘텐츠 접근성 지침 2.2) 명시
- [ ] 테스트: `curl -I`로 301/200 확인, 브라우저에서 옛 URL 10개 → 새 URL 도착, 모바일 공유 링크 미리보기 확인

### 8-3. P2(서버·공식 수료증) 전환 기준 — **아래를 모두 충족할 때만**
| 기준 | 정량 조건(안) | 확인 방법 |
|---|---|---|
| 기기 간 동기화 수요 | 파일럿 참여자 설문의 **30% 이상**이 “다른 기기에서 이어보기”를 요청하거나 월 100건 이상 문의 | 종료 설문·문의 로그 |
| 공식 수료증 요구 | 연수시간 인정 기관·학교·상담원 기관의 **공식 요청 문서** 접수 | 공문·요청서 |
| 발급 요건 확인 | 발급 주체·수료 기준·진위 확인 절차·연수 인정 요건 확인 완료 | 소관부서 확인 |
| 문항 통계 필요 | 익명 집계만으로 부족한 판단이 데이터로 확인(문항 정답률·변별도 등) | 분석 요구서 |
| 단체 관리 | 기관 **3곳 이상**에서 명단·진도 관리 요구 | 요청 목록 |
| 예산·인력 | 전담 운영 1명 + 연간 유지보수 예산 확보 | 예산 문서 |
| 개인정보·보안 | 개인정보 영향평가, 클라우드 보안 검토, 처리방침·이용약관 개정 완료 | 검토 보고서 |

- 전환 시 3갈래: ① 정적 + 익명 집계 유지(우선) ② 공공 클라우드 회원제(신규자교육 앱 Firebase와 **다른 프로젝트로 분리**) ③ 기관 LMS 탑재(콘텐츠 SCORM 묶음). ②③은 개인정보·보안·기관 정보화 협의 선행.
- 전환 전이라도 `channel_assets`·`lawRefs`·export/import는 그대로 쓸 수 있게 데이터 계층을 분리해 둔다.
