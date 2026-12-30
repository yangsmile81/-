# ✅ 12/29(화) 업그레이드 작업 — 당일 실행 마스터 체크리스트

> 대상: 「저울의 품격」 `https://yangsmile81.github.io/-/` (저장소 `github.com/yangsmile81/-`, 공개·정적 HTML / GitHub Pages)
> 기준일: 2026-12-25(금) 감사·기획 결과를 12/29(화) 회사 PC에서 실행한다는 전제로 정리
> 원칙: **국내 기준 전용**(EBS·K-MOOC·소비자기본법·공정위 현행 법령만), **원본 저장소·배포 사이트는 승인 전 수정 금지**, 모든 변경은 **브랜치 + 단계별 커밋**, 화면 HTML은 직접 고치지 말고 `tools/*.pl` 원본을 고친 뒤 재생성.

---

## 0. 시작 전 준비 (약 15분)

- [ ] 저장소 복제(작업 PC의 별도 폴더 — 원본 배포 폴더가 아닌 새 폴더)
  ```bash
  git clone https://github.com/yangsmile81/-.git jeoul-pumpum && cd jeoul-pumpum
  git switch -c upgrade/2026-12-29
  ```
- [ ] 작업 패키지 6개 파일(`00`~`05`)을 저장소 안 `docs/tuesday_upgrade_pack/`로 복사(권장 배치 — `05_CLAUDE_PC_START_PROMPT.md`의 안내와 동일)
- [ ] Perl 확인: `perl -v` (5.x). 저장소 루트에서 생성기 실행 가능 여부 확인: `perl -c tools/gen-site.pl`
- [ ] 로컬 확인용 서버 띄우기: `python3 -m http.server 8080` → `http://localhost:8080/`
- [ ] 변경 전 기준선 커밋: `git add -A && git commit -m "chore: 12/29 작업 전 기준선"` (또는 `git status`가 깨끗한지 확인)
- [ ] 단계마다 커밋 메시지 규칙 정하기: `fix(law): ...`, `feat(learn): ...` — 푸시는 **마지막에 사용자 확인 후**

### 오늘 반드시 기억할 4가지
1. **생성 스크립트가 진짜 원본** — `index.html`·`faq.html`·`terms.html`·`kit/*.html`은 `tools/*.pl`에서 다시 만들어진다. HTML만 고치면 다음 `perl tools/gen-site.pl`에 덮어써진다.
2. **`multilevel/kit/calc.html`의 “53.2%”** — 공정위 보도자료 본문에서 확인되지 않은 수치(감사 보고서 M-05, ⚪ 미확인). **원 공개 엑셀(2025년도 다단계 판매업자 주요정보 공개)로 확인하기 전에는 임의 수정 금지.** 확인 전까지는 화면 문구를 그대로 두고, 확인되면 ① 53.2%를 유지·출처 보강 또는 ② 보도자료로 확인되는 “상위 1% 미만 1인당 평균 7,342만 원(수령자 평균 137만 원의 약 53배)”으로 교체.
3. **커밋·푸시 전 확인** — `git diff`를 눈으로 확인하고, 사용자 승인 없이 `git push`·배포(gh-pages 반영) 금지.
4. **국내 기준만** — 해외 사례·해외 법령은 넣지 않는다. 법령 근거는 국가법령정보센터(`law.go.kr`) 현행 원문과 공정위 고시·보도자료만 사용.

---

## 1. 오늘 작업 순서(6단계) 한눈에 보기

| 단계 | 내용 | 예상 시간 | 참조 파일 | 완료 확인 기준(요약) |
|---|---|---:|---|---|
| **1단계** | 법령 오류 7건 + 긴급 주의건 패치 | 2시간~2시간 30분 | `01_law_fix_patches.md` §1~2 | `"30일 전까지"` 0건, `"또는 … 30일"` 0건, `160만 원을 넘` 0건, `pr>1600000` 0건, 미성년 등록 단정 0건 + 재생성 후 페이지 눈 확인 |
| **2단계** | 게임 배점·단정표현 수정 | 60~90분 | `01` §3, `03` §4 | 판별 게임 5종(real-or-fake + quiz 4종) 위험:안전 = 5:5, 오탐 카운터 표시, `100% 사기` 0건 |
| **3단계** | 12/31 가맹사업법 개정 준비 | 60분 | `01` F-01·F-05, 이 문서 §5 | 시행령 공포 여부 확인 기록, 가맹 FAQ·본부 체크리스트에 12/31 시행 문구 반영, `2028년 1월 1일` 예고 반영 |
| **4단계** | P0 사이트 기능·접근성 적용 | 3~4시간 | `04_site_improvement_spec.md` | 본문 바로가기·`<main>`·`:focus-visible` 적용, 글자 크기 토글, 진도 저장·내보내기, 문제 엔진 1종, VTT track, 검색 색인 1회 생성 |
| **5단계** | 전자상거래 「청약철회」 시범 차시 탑재 | 3~4시간 | `02_curriculum_blueprint.md` §4 | 차시 페이지가 처음부터 끝까지 동작(강의 3편·활동 8장·실습·형성평가 10문항·복습카드 8장·VTT·쇼츠·웹툰 콘티 반영) |
| **6단계** | 최종 검증 | 60분 | `01` §4 grep 모음, 이 문서 §6 | 전체 grep 기대값 일치, 키보드 완주, 360px 가로 스크롤 없음, `git diff --check` 통과, 변경 목록 기록 |

> 시간이 부족하면 **1단계 → 2단계 → 3단계 → 5단계(시범 차시) → 4단계(P0)** 순서로 우선순위를 지킨다(법령 정확성·시범 차시가 먼저). 그래도 안 되면 4단계는 “본문 바로가기·`<main>`·`:focus-visible`·글자 크기 토글”만 먼저.

---

## 2. 1단계 — 법령 오류 7건 + 긴급 주의건 패치 (2~2.5시간)

참조: `01_law_fix_patches.md` (§0 파일 지도, §1 오류 7건, §2 주의 32건, §3 단정표현)

- [ ] `01` §0의 **생성 스크립트 ↔ 산출 페이지** 대응표를 먼저 읽는다(어디를 고쳐야 하는지 확인).
- [ ] **오류 7건**(E-01~E-04, D-01, M-01~M-02)을 `tools/*.pl` / 직접 파일에서 수정
  - [ ] E-01 `tools/curriculum-tracks.pl:26`, `tools/kits.pl:42`
  - [ ] E-02 `tools/faq.pl:79`, `tools/curriculum.pl:28`, `tools/overview.pl:12`, `tools/kits.pl:21`(+카드뉴스 직접 파일 해당분)
  - [ ] E-03 `tools/overview.pl:15`, `tools/curriculum-tracks.pl:21`, `tools/curriculum.pl:35`, `tools/kits.pl:35`
  - [ ] E-04 `tools/faq.pl:96-97`, `tools/kits.pl:42`(판매자 점검표 항목 추가)
  - [ ] D-01 “30일 전까지” 11곳(`curriculum.pl:214`, `curriculum-tracks.pl:126`, `overview.pl:70`, `kits.pl:42/208/218/224`, `cardnews/dark-pattern/index.html:150`, `webtoon-darkpattern/script.js:37,69`)
  - [ ] M-01 “160만 원” 4곳(`curriculum.pl:75`, `kits.pl:61/75/419`) → 200만 원, `pr>1600000` → `pr>2000000`
  - [ ] M-02 `tools/faq.pl:36` 미성년자 단정 → “원칙적으로 … 법정대리인 동의 시 가능”
- [ ] **긴급 주의건**(오늘 반드시): E-05 국내대리인(2027.1.21), E-06 7일 기산일, E-07 3영업일 환급 예외, E-09 명시적 동의, D-03 반복 간섭 7일, D-04 과태료 1천만 원, M-03 등록기관, M-04 재고 철회 3개월, F-02 20%/40%, F-03 계열회사, F-04 14일 기산, S-01 주요 에너지, S-02 지급보증 예외, S-03 3년/7년, S-05 60일 단서, I-02 선수금 50% 산정, I-03 85% 전제, I-04 상조 3개월, I-05 해약 요건
- [ ] `tools/*.pl` 수정 후 **재생성**:
  ```bash
  perl tools/gen-site.pl      # 7개 과정 허브 + FAQ·용어·키트 + 6개 분야 목록/카드뉴스 (끝에 characters·keep-phrases 자동 실행)
  perl tools/practice.pl      # <분야>/practice.html
  perl tools/protocol-game.pl # protocol-<분야>/*
  ```
- [ ] **완료 확인(grep)** — 저장소 루트에서(`01` §4와 동일)
  > 참고: 사이트 표기는 “160만 원”(공백 있음)이고 `multilevel/guide`의 “종전 160만 원”은 연혁 설명으로 유지해야 한다. 그래서 `160만원` 단독 grep(0건)이 아니라 **`160만 원을 넘`·`pr>1600000` 패턴**으로 오류만 잡는다.
  ```bash
  grep -rnP '30일[\s\x{a0}]+전까지' tools ecommerce darkpattern cardnews webtoon-darkpattern ; echo "← 0건"
  grep -rn '30일 전 통지\|30일 전에 알리고' tools ; echo "← 0건"
  grep -rnP '또는[^。\n]{0,20}30일|30일[^。\n]{0,20}또는' tools ecommerce ; echo "← 0건"
  grep -rnP '160만[\s\x{a0}]*원을 넘|pr>1600000' tools multilevel ; echo "← 0건(guide의 '종전 160만 원' 역사 표기는 유지)"
  grep -rn '안 돼요. <b>미성년자' tools ; echo "← 0건"
  ```
- [ ] 재생성 뒤 실제 페이지 확인: `ecommerce/index.html`(과목 9·1분 개요), `ecommerce/kit/seller.html`, `darkpattern/index.html`(3곳), `darkpattern/kit/six.html`, `cardnews/dark-pattern/index.html`, `webtoon-darkpattern/script.js`, `multilevel/index.html`, `multilevel/faq.html`, `multilevel/kit/comply.html`
- [ ] `git diff --stat`로 의도한 파일만 바뀌었는지 확인 → 커밋: `git commit -am "fix(law): 법령 오류 7건·긴급 주의건 패치"`

**완료 기준(통과 조건)**: 위 grep 5줄 모두 `0건`, 재생성 로그 정상 종료, 눈 확인 10개 페이지에서 수정 문구 확인.

---

## 3. 2단계 — 게임 배점·단정표현 수정 (60~90분)

참조: `01_law_fix_patches.md` §3, `03_content_production_list.md` §4

- [ ] **판별 게임 5종 위험:안전 = 5:5**로 재배치
  - [ ] `real-or-fake/common/data.js` (현재 7:3) — Q1·Q10을 안전 사례로 전환(초안은 `03` §4)
  - [ ] `quiz-advertising/data.js` (6:4) — 1문항 전환
  - [ ] `quiz-darkpattern/data.js` (7:3) — 2문항 전환
  - [ ] `quiz-installment/data.js` (7:3) — 2문항 전환
  - [ ] `quiz-subcontract/data.js` (7:3) — 2문항 전환
- [ ] **오탐 카운터**: `real-or-fake/common/engine.js`에 `falsePositive`(안전 사례를 “위험”으로 고른 횟수)·`falseNegative` 집계 추가, 결과 화면에 “안전한 거래를 위험으로 고른 횟수 N회” 표시. 금메달 조건에 `falsePositive ≤ 1` 추가 검토.
- [ ] 단정표현 3곳 완화(`100% 사기` → 행동 기준 문장): `real-or-fake/common/data.js:134`, `webtoon/script.js:99`, `chat-defense/common/data.js:144`
- [ ] 게임 PC·모바일 양쪽 스모크: `real-or-fake/pc.html`·`mobile.html`, `quiz-*/pc.html`·`mobile.html` 키보드 1·2·Enter로 완주
- [ ] grep: `grep -rn '100% 사기' real-or-fake chat-defense webtoon ; echo "← 0건"`
- [ ] 커밋: `git commit -am "fix(game): 판별 게임 5:5 배점·오탐 카운터·단정표현 완화"`

**완료 기준**: 각 게임 데이터에서 `danger`/`safe` 개수가 5/5, 결과 화면에 오탐 횟수 표시, `100% 사기` 0건.

---

## 4. 3단계 — 12/31 가맹사업법 개정 준비 (60분)

참조: `01_law_fix_patches.md` F-01·F-05, 이 문서 §5

- [ ] **시행령 최종 공포 여부 확인**: 국가법령정보센터에서 「가맹사업거래의 공정화에 관한 법률 시행령」 2026.12.31. 시행분(단체 등록 요건: 10% 또는 1,000명, 하한 30명은 2026.8.3. 입법예고안) 공포 여부·최종 수치 확인. 미확인 수치는 넣지 말고 “시행령에서 정하는 요건”으로 표기.
- [ ] `tools/faq.pl` 가맹 FAQ 끝(69행 `],` 앞)에 12/31 시행 FAQ 1건 추가(F-01)
- [ ] `tools/kits.pl` `hq`(가맹본부 준법 체크리스트, 110~116행)에 단체 협의·가맹지역본부 준용 항목 추가
- [ ] `tools/kits.pl` `workbook`(정보공개서 워크북, 92~99행)에 2028.1.1. 정보공개서 기재사항 확대 예고 추가(F-05)
- [ ] `perl tools/gen-site.pl` 재생성 → `franchise/faq.html`, `franchise/kit/hq.html`, `franchise/kit/workbook.html` 확인
- [ ] 커밋: `git commit -am "feat(franchise): 2026.12.31 개정 시행 예고 FAQ·체크리스트 반영"`

**완료 기준**: `grep -n "2026년 12월 31일" tools/faq.pl tools/kits.pl`에서 추가 문구 확인, 미확인 수치(10%/1,000명/30명)는 “시행령 확인 후 확정” 주석 처리.

---

## 5. 4단계 — P0 사이트 기능·접근성 적용 (3~4시간)

참조: `04_site_improvement_spec.md` (§2 차시 JSON·문제 엔진, §3 저장·백업, §4 검색, §5 접근성, §6 학습완료증)

- [ ] **공통 틀 접근성**: 모든 페이지 템플릿(또는 공통 스크립트)에 ① 본문 바로가기 링크 ② `<main id="main">` ③ `:focus-visible` 초점 스타일 ④ `lang="ko"` 유지
- [ ] **글자 크기 100/125/150% 토글 + 고대비 테마**: `common/learn/settings.js`(새 파일) 1개로 전 페이지 적용, `localStorage` `jp.v1.settings`
- [ ] **진도·점수·오답노트 저장**: `common/learn/store.js` (키 설계는 `04` §3) + “이 기기에서 기록 지우기” 버튼
- [ ] **기록 내보내기/가져오기(JSON)**: 파일 저장·불러오기, 가져오기 전 확인 문구
- [ ] **공용 문제 엔진** `common/learn/quiz.js`: single / multi / order / calc / short 유형, 해설·근거 조항·재도전
- [ ] **VTT 자막**: 쇼츠 15개 이상 `<track kind="captions" srclang="ko" src="..." default>` 연결, 차시 강의 3편 VTT 연결
- [ ] **통합 검색 색인**: `perl tools/gen-search-index.pl`(새 스크립트) → `search-index.json` 생성, 검색창 1곳에서 과정 전체 검색
- [ ] **학습완료증 화면**: 명칭 “학습완료증”, “본인 확인 없음 · 학습 참고용” 표시
- [ ] 커밋: `git commit -am "feat(learn): P0 접근성·진도 저장·문제 엔진·검색 색인"`

**완료 기준**: 새로고침 후 진도 유지, 다른 기기에서 JSON 복원, 키보드만으로 차시 1개 완주, 360px에서 가로 스크롤 없음, 초점 링크·`<main>` 누락 0.

---

## 6. 5단계 — 전자상거래 「청약철회」 시범 차시 탑재 (3~4시간)

참조: `02_curriculum_blueprint.md` §4 (전체 패키지: 목표·오해·지도안·강의 대본 3편·철회 저울 8장·요청문 실습·형성평가 10문항·복습카드 8장·VTT 초안·쇼츠 대본·웹툰 콘티)

- [ ] `content/ecommerce/ec01/` 폴더 생성: `lesson.json`, `items.json`, `cards.json`, `text.md`, `activity.json`, `practice.json`, `captions/lecture-a.ko.vtt` ~ `lecture-c.ko.vtt` (`04` §2 스키마)
- [ ] 차시 페이지 `ecommerce/lesson/ec01/index.html` 생성(템플릿 1개 + `lesson.json` 렌더)
- [ ] “철회 저울” 활동 8장(`activity.json`) — 각 카드 판정·근거·해설
- [ ] 요청문 실습(필수 4항목 자가점검 + 예시 비교)
- [ ] 형성평가 10문항(`items.json`) — 5문항 출제, 4문항 이상 통과, 오답 시 해설→다른 문항 재도전
- [ ] 복습카드 8장(`cards.json`) — 1·7·30일 일정 등록
- [ ] 쇼츠 대본·웹툰 콘티는 `02` §4.9~4.10 그대로 제작 착수(제작물은 오늘은 대본·콘티까지, 영상 렌더는 후속)
- [ ] `ecommerce/index.html`(허브) 과목 1에 “시범 차시 바로가기” 링크 추가(허브는 `tools/curriculum-tracks.pl`의 `add`에 링크키 추가 후 재생성 — 또는 `04` §2의 차시 목록 스크립트)
- [ ] 커밋: `git commit -am "feat(ecommerce): 청약철회 시범 차시 EC-01 탑재"`

**완료 기준**: 차시 URL이 열리고, ① 사전진단 ② 강의 A·B·C ③ 활동 8장 ④ 실습 ⑤ 형성평가 10문항(5출제) ⑥ 복습카드 8장 ⑦ VTT 3편이 모두 동작하며 새로고침 후에도 이어서 볼 수 있다.

---

## 7. 6단계 — 최종 검증 (60분)

참조: `01_law_fix_patches.md` §4 grep 모음

- [ ] **grep 전수 재검증** (`01` §4 명령 전체 실행) — 기대값과 비교
  - [ ] `30일 전까지` 0건 / `30일 전 통지`·`30일 전에 알리고` 0건
  - [ ] `또는 … 30일` 0건
  - [ ] `160만 원을 넘` 0건 / `pr>1600000` 0건
  - [ ] `미성년자 … 등록할 수 없어요` 단정 0건
  - [ ] `100% 사기` 0건
  - [ ] 신규 문구 존재 확인: `전환·증액일 전 30일 이내` ≥ 10건, `3개월 이내이면서` ≥ 4건, `200만 원`(다단계 상한) ≥ 4건, `주요 에너지` ≥ 3건, `가상인물` ≥ 1건
- [ ] **키보드 완주 테스트**: Tab으로 본문 바로가기 → 차시 학습 → 활동 → 실습 → 형성평가 → 결과까지 마우스 없이 완료(초점이 보이지 않는 곳 0)
- [ ] **모바일 360px**: 대표 7개 페이지 가로 스크롤 없음
- [ ] **자동 점검**(가능하면): `tools/`에 작은 Perl 검사 스크립트 1개(`gen-search-index.pl`에 `--check` 옵션)로 깨진 내부 링크·`<main>`/skip-link 누락 목록 출력
- [ ] `git diff --check` (공백 오류) / `git status` 정리
- [ ] 변경 파일·커밋 목록을 작업 노트에 기록, **푸시 전 사용자 확인**
- [ ] 사용자 보고용 요약: 수정 항목 수(오류 7 + 주의 32 + 단정 3), 미확인 항목(53.2% 통계, 12/31 시행령 수치), 남은 작업

---

## 8. 2026.12.31(목) 가맹사업법 시행 — D-2 사전 점검 (12/29 반드시)

> 12/29(화) 기준 **6일 뒤** 시행. 법률 제21295호(2025.12.30. 일부개정) [시행 2026.12.31.].
> 출처: 법 https://www.law.go.kr/LSW/lsInfoR.do?efYd=20261231&lsiSeq=281999 · 공정위 보도자료 https://www.ftc.go.kr/www/selectBbsNttView.do?bordCd=3&key=12&nttSn=46745 · 시행령 예고 https://www.ftc.go.kr/www/selectBbsNttView.do?bordCd=3&key=12&nttSn=47838

- [ ] **시행 확정 확인**: 12/29 오전에 국가법령정보센터에서 ① 법률 제21295호 시행일 2026.12.31. 유지 여부, ② 시행령(단체 등록 요건·협의 절차) 공포 여부·최종 수치 확인 → 확인 결과를 `docs/tuesday_upgrade_pack/` 안에 메모(`12-29_law_check.md`)
- [ ] **신설 조문 3개 반영 확인**
  - [ ] 제14조의3(가맹점사업자단체의 등록) — 요건 충족 단체는 공정위 등록 가능
  - [ ] 제14조의2④(가맹본부의 협의 의무) — 등록 단체가 협의 요청 시 대통령령 기준·절차에 따라 협의(미협의 시 시정명령)
  - [ ] 제15조의6(가맹지역본부) — 제12조·제12조의5·제13조·제14조·제37조의2 준용
- [ ] **반영 위치**: `franchise/faq.html`(FAQ 1건), `franchise/kit/hq.html`(가맹본부 체크리스트 항목), `franchise/index.html` 1분 개요 문구는 과장 없이(“2026년 12월 31일부터”） — `tools/faq.pl`·`tools/kits.pl` 수정 후 `perl tools/gen-site.pl`
- [ ] **미확인 수치 처리**: 단체 등록 요건 수치(예고안 10% 또는 1,000명·하한 30명)는 시행령 공포 전에는 본문에 쓰지 않고 “시행령에서 정하는 요건”으로 표기. 공포 확인되면 `01` F-01의 `[시행령 확정 수치 자리]`에 치환
- [ ] **시행 후 1주 내 재점검** 일정 잡기(1/7 전후): 시행령·고시 공포 내용, 유권해석·FAQ 변경, 사이트 문구 재검증
- [ ] **함께 확인**: 2028.1.1. 시행 시행령(정보공개서 기재사항 확대, F-05)은 이미 예고 문구만 넣고 단정하지 않기

---

## 9. 추천 당일 시간표 (09:00~18:00)

| 시간 | 할 일 |
|---|---|
| 09:00–09:20 | 준비(복제·브랜치·패키지 복사·로컬 서버) + `01` 파일 지도 읽기 |
| 09:20–11:30 | 1단계(오류 7건 + 긴급 주의건) 수정 → 재생성 → grep → 커밋 |
| 11:30–12:30 | 2단계(게임 배점 5:5·오탐 카운터·단정표현) |
| 13:30–14:30 | 3단계(12/31 가맹사업법·시행령 확인·반영) |
| 14:30–17:00 | 5단계(청약철회 시범 차시) — 먼저 데이터(JSON)부터 |
| 17:00–18:00 | 4단계 최소 범위(접근성 공통 틀·글자 크기·저장) + 6단계 최종 검증 |

> 체력이 남으면 4단계 전체(검색 색인·내보내기)를 다음 날로 넘기고, 오늘은 **법령·게임·시범 차시**를 확실히 끝낸다.

---

## 10. 롤백·비상 대응

- 단계별 커밋을 남겼으므로 문제가 생기면 직전 커밋으로: `git log --oneline -5` → `git revert <hash>` 또는 `git checkout <hash> -- <file>`
- 재생성 후 페이지가 깨지면: `git status`로 생성기가 바꾼 파일 확인 → `git checkout -- <path>`로 되돌리고 원인 스크립트 확인
- 잘못된 수치·문구를 배포하기 전에 발견하면 **푸시하지 말 것**. 이미 푸시했다면 되돌림 커밋을 새로 올리고 사용자에게 즉시 보고.

---

## 11. 오늘 하지 않는 것(명시)

- 원본 GitHub 저장소의 `main` 브랜치에 직접 커밋·푸시하지 않는다(작업 브랜치 → 사용자 확인 → 머지).
- `multilevel/kit/calc.html`의 **53.2%**를 원자료 확인 없이 지우거나 다른 숫자로 바꾸지 않는다.
- 해외 사례·해외 법령을 추가하지 않는다.
- `edu/`(신규자교육 앱) 폴더는 건드리지 않는다(별도 Firebase 프로젝트 — 공개 서비스와 분리 원칙).
- 공식 “수료증” 명칭을 쓰지 않는다 — 로그인 전 단계는 **“학습완료증(본인 확인 없음)”**.

---

## 12. 참고 파일

| 파일 | 용도 |
|---|---|
| `00_TUESDAY_CHECKLIST.md` | 이 문서 — 당일 마스터 체크리스트 |
| `01_law_fix_patches.md` | 복붙용 법령·사실 수정 패치(Before→After, 근거, grep 검증) |
| `02_curriculum_blueprint.md` | 국내 기준 커리큘럼 설계서 + 청약철회 시범 차시 완성 패키지(쇼츠·웹툰 포함) |
| `03_content_production_list.md` | 콘텐츠 제작·개선 전체 리스트(68과목·영상·웹툰·게임·신규 큐·검수) |
| `04_site_improvement_spec.md` | P0 기능 명세(JSON 스키마·localStorage·검색·접근성·학습완료증·사용성 테스트·go.kr) |
| `05_CLAUDE_PC_START_PROMPT.md` | 회사 PC Claude에 그대로 붙여넣는 시작 프롬프트 |
| `work/ftc_edu_law_audit_all_7.md` | 법령 전수 대조 감사 원문(근거·출처 링크) |
| `work/ftc_edu_ebs_upgrade_plan.md` | EBS급 고도화 기획서(5사 통합·교차검증) |
