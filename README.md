# 공듀 — 공정거래위원회 공정거래 교육

첫 화면(`index.html`)은 교육 캐릭터 **공듀**의 메인 페이지이고, 7개 분야 폴더로 나뉩니다.
각 분야에는 똑같이 허브(`index.html`)와 게임·웹툰·카드뉴스·동영상·뉴스 목록(`games.html`, `webtoons.html`, `cardnews.html`, `videos.html`, `news.html`)이 있습니다.

| 폴더 | 분야 |
|---|---|
| `multilevel` | 다단계 판매 |
| `franchise` | 가맹사업 |
| `ecommerce` | 전자상거래 (공듀와 호위조사관 · 손으로 관리) |
| `advertising` | 표시광고 |
| `subcontract` | 하도급 |
| `darkpattern` | 다크패턴 |
| `installment` | 할부거래 |

- 공듀 이미지: `common/gongdu/` — 실사 `r_*.jpg`(메인·분야 사진), 만화 `c_*.png`(타일·배너·카드뉴스). 원본: `WORK공듀 캐릭터` 캐릭터 시트
- 다단계 게임: `multilevel/rpg/`(드림라인 다이어리), `multilevel/guide/`(다단계 바로알기 PC·모바일)
- 가맹 게임: `franchise/tycoon/`(순이익 타이쿤), `franchise/check/`(가맹창업 체크 PC·모바일), `franchise/calculator/`(손익계산기)
- 공통 효과음·폰트: `common/fx/gongdu-fx.js` (전자상거래 게임과 같은 폰트·효과음, 🔊 끄기 버튼)
- 분야별 카드뉴스: `cardnews/<분야>/` (생성기가 만듦, 다크패턴은 `cardnews/dark-pattern/`)
- 6개 분야 페이지는 `tools/gen-site.pl`로 만듭니다 (`perl tools/gen-site.pl`, github 폴더에서 실행). 내용을 추가하면 이 스크립트의 분야 목록을 고친 뒤 다시 실행하세요. `ecommerce/`는 스크립트가 건드리지 않습니다.
- 예전 주소(`games.html`, `m.html` 등)는 `ecommerce/`로 자동 이동합니다.
- 모든 하위 페이지 위의 공용 내비(**← 뒤로가기** · **⌂ 홈으로**)는 `common/site-nav.css` · `common/site-nav.js`와 `tools/site-nav.pl`이 맡습니다. 페이지를 다시 만든 뒤 `perl tools/site-nav.pl`을 한 번 실행하세요(`tools/gen-site.pl`은 끝에서 자동 실행).

---

## 전자상거래 · 공듀와 호위조사관

전자상거래 허브(`ecommerce/index.html`)에서 **게임**(`ecommerce/games.html`)과 **웹툰**(`ecommerce/webtoons.html`) 목록으로 나뉩니다. 새 게임은 `games.html`, 새 웹툰 화는 `webtoons.html`에 카드를 추가하세요.

게임마다 폴더 하나씩 저장합니다. 웹 주소는 `https://yangsmile81.github.io/-/폴더이름/` 입니다.

| 폴더 | 게임 | PC·교실용 | 모바일용 |
|---|---|---|---|
| `real-or-fake` | 진짜일까? 가짜일까? (사기 구별 게임, 10문제) | [pc.html](https://yangsmile81.github.io/-/real-or-fake/pc.html) | [mobile.html](https://yangsmile81.github.io/-/real-or-fake/mobile.html) |
| `find-the-trap` | 함정을 찾아라! (숨은 함정 찾기, 6스테이지·함정 25개) | [pc.html](https://yangsmile81.github.io/-/find-the-trap/pc.html) | [mobile.html](https://yangsmile81.github.io/-/find-the-trap/mobile.html) |
| `chat-defense` | 사기 채팅을 막아라! (채팅 시뮬레이션, 대화 5개·사기 신호 15개) | [pc.html](https://yangsmile81.github.io/-/chat-defense/pc.html) | [mobile.html](https://yangsmile81.github.io/-/chat-defense/mobile.html) |
| `webtoon` | 웹툰 · 공듀와 호위조사관 제1화 「한 글자 다른 등불」 (한결국 만물장터 전자상거래, 세로 스크롤 40컷) | [웹툰 보기](https://yangsmile81.github.io/-/webtoon/) | (같은 주소) |

※ `webtoon/`: 대사·말풍선 위치는 `script.js`, 그림은 `panels/p01.jpg`~`p40.jpg`(AI 이미지 생성 · v2), 표지는 `panels/cover.jpg`입니다. 글꼴은 `real-or-fake/fonts/`를 씁니다.

## 게임 폴더 구성 (real-or-fake 기준)
- `pc.html` — PC·빔프로젝터용 (16:9 한 화면, 키보드 1·2·Enter)
- `mobile.html` — 휴대폰용 (아래 고정 버튼, 진동, 신고 번호 바로 전화)
- `index.html` — 버전 선택 화면
- `common/data.js` — 문제 내용 (문제 수정은 이 파일만)
- `common/engine.js` — 게임 진행·점수·효과음 / `common/core.css` — 공통 디자인
- `assets/` 이미지 · `fonts/` 글꼴 · `sfx/` 효과음

※ `find-the-trap`은 글꼴과 일부 그림을 `real-or-fake` 폴더에서 함께 씁니다. 두 폴더를 같이 두세요. `chat-defense`는 `real-or-fake`(글꼴·그림)와 `find-the-trap`(그림·배경음악)을 함께 씁니다.

※ `find-the-trap/bgm/` 배경음악: MintoDog, "Cozy Puzzle Title" · "Cozy Puzzle In-Game 1" (OpenGameArt.org, CC0 퍼블릭 도메인)
  - https://opengameart.org/content/cozy-puzzle-title
  - https://opengameart.org/content/cozy-puzzle-in-game-1
