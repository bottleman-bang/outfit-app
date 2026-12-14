# 모닝픽 (outfit-app) — 작업 안내서

AI 코딩 도구(Codex, Claude Code 등)와 사람이 함께 읽는 문서예요. 이 저장소에서 작업을 시작하기 전에 먼저 읽어 주세요.
데이터를 만드는 쪽은 별도 저장소 `~/outfit-data`에 있고, 그 저장소의 `AGENTS.md`를 함께 보세요.

## 꼭 지킬 규칙
- **모든 것은 무료여야 해요.** API, AI, 호스팅, 도메인 모두 해당해요. 유료 서비스는 가격을 밝히고 "선택 사항"으로만 제안해요.
- **사용자와는 한국어로 대화해요.** 개인용 비상업 앱이고, 주로 가족(아내)이 써요.
- 앱을 바꾸면 **두 곳 모두 배포**해요(아래 '배포'). 그리고 `sw.js`의 `CACHE` 버전을 하나 올려요.
- Microsoft Edge 음성처럼 다른 서비스인 척 접속하는 비공식 방식은 쓰지 않아요(보안 정책상 금지).

## 구조 (빌드 없는 정적 PWA, 일반 `<script>`를 순서대로 읽어요)
`index.html`이 아래 순서로 스크립트를 읽어요. 모든 파일이 전역 변수를 같이 써요.
`config.js` → `concepts.js` → `phrases.js` → `icons.js` → `regions.js` → `core.js` → `golf.js` → `app.js` → `market.js` → `news.js` → `daily.js` → `ai.js` → `brief.js`

| 파일 | 하는 일 |
|---|---|
| `config.js` | 설정값: 공유 주소(canonical), 데이터 주소(dataUrl), 음성 서버 주소(ttsUrl) |
| `concepts.js` | 추천 종류(일상·운동·아이), 옷 두께 단계, 시간대(WHEN) |
| `phrases.js` | 문구 은행. `say()`는 VSEED(날짜·지역·종류) 기준으로 같은 날에는 같은 문구를 골라요 |
| `regions.js` | 국내 읍·면·동 좌표 (150KB) |
| **`core.js`** | **앱과 서버가 함께 쓰는 순수 계산.** 날씨 가공 `wx()`, 체감 브리핑, 옷 추천 `recommend()`, 오늘의 브리핑 문장 `buildBrief()`. DOM은 쓰지 않아요 |
| `golf.js` | ⛳ 골프장 검색(한글·영문·초성·별칭·지역, 영문 오타 허용), 내 주변 골프장, 라운딩 카드(라운딩 지수·티타임·팁·옷차림·주간 지수·길찾기·공유) |
| `golfdb.js` | 국내 골프장 532곳 DB(약 80KB). 위치 검색을 열 때 불러와요. 다시 만들기: `tools/golf/README.md` |
| `app.js` | 날씨 화면, 기록, 설정, 위치(GPS·검색), 저장 `S` / `save()` |
| `market.js` / `news.js` | 증시 화면 / 뉴스 화면. 데이터는 outfit-data의 `market.json`·`news.json`이고, 8분마다 다시 확인해요 |
| `ai.js` | 🤖 AI 탭: 오늘(AI 소식 최대 3가지·AI 한 스푼·써볼 만한 것) / 모델 순위(Arena 사람 투표·Epoch ECI, 8주 순위 그래프) / 신기술(주간 기술 이야기). 데이터는 outfit-data의 `ai.json`(7·17시) |
| `daily.js` | Daily Up(Talk Pick 영어 첨삭). AI 한 스푼 카드 `tipCard()`도 여기 있지만 화면은 AI 탭에서 보여요. 영어 읽기 `speakEn()`은 Aura 음성을 쓰고, 안 되면 기기 음성으로 읽어요 |
| `brief.js` | 🔊 오늘의 브리핑 재생기(일시정지·다음·정지), 시리용 설정 동기화, 한국어 목소리 선택 |
| `tts-worker/` | Cloudflare Worker 서버(아래). **Pages 배포에는 넣지 않아요** |
| `morningpick-brief.shortcut` | 서명된 아이폰 단축어("모닝픽 오늘의 브리핑 읽어줘") |
| `_headers` | Cloudflare Pages 응답 헤더(단축어 파일 다운로드 이름) |

## 화면 구성
- 하단 탭: 날씨 · 뉴스 · 증시 · 🤖 AI · Daily Up. **설정은 각 화면 오른쪽 위 ⚙️**(설정 화면의 ✕로 돌아가요). 2026-12 아스트라 6.3과 토론해 정했어요.
- AI 탭 원칙(토론 합의): 점수는 공식 공개 데이터를 그대로(합치거나 AI가 고치지 않음), 두 기관 점수는 탭을 나눠 섞지 않음, 신뢰구간을 점+띠로 표시,
  '국내 이용·한국어·무료' 칩은 기사에 명시된 경우만, 기술 이야기는 출시 시기·가격을 추측하지 않음, 중요한 소식이 1개면 1개만.

## 🔊 오늘의 브리핑
- 날씨 화면 오른쪽 위 버튼으로 시작해요. 순서는 날씨 → 뉴스 → 증시 → Daily Up이에요.
- 문장은 `core.js`의 `buildBrief()` **한 곳에서만** 만들어요. 앱과 서버(시리)가 같은 함수를 쓰니까 **문장을 바꾸려면 core.js만 고쳐요.** 그다음 Worker도 다시 배포해요(core.js가 Worker에 같이 묶여요).
- 결과는 `segs: [{sec, part, lang, text}]`예요. part `a`(한국어) → `b`(영어 Talk Pick) → `c`(한국어 마무리) 순서이고, 시리 단축어는 a·b·c를 각각 한국어·영어·한국어 목소리로 읽어요.
- `speakable()`이 HTML·이모지·기호를 소리 내기 좋은 문장으로 바꿔요(예: −3° → 영하 3도, m/s → 초속 ○미터).
- 목소리: 한국어는 기기 내장 음성(`koVoice()`가 프리미엄 > 향상됨 > 기본 순으로 자동 선택, 설정에서 고를 수 있음), 영어는 Aura-2.
  - **iOS는 시리 계열 목소리(예: 지안)를 웹 앱에 주지 않아요.** 그래서 웹 앱 목록에는 유나만 보일 수 있어요. 시리 단축어의 '텍스트 말하기'에서는 고를 수 있어요.

## ⛳ 골프장
- 위치 검색에서 골프장을 고르면 저장 장소에 `golf: {id, en, holes, type, exact}`가 붙고, 날씨는 그 골프장 좌표로 받아요.
- 계산은 `core.js`의 `golfDay()`(티타임별 점수·추천 티타임), `golfInsight()`(비거리·클럽·서리·낙뢰·그린), `golfOutfit()` 한 곳에서 해요. 브리핑(시리 포함)에도 `golfBriefLines()`로 한두 문장이 들어가요 → core.js를 바꾸면 Worker도 다시 배포해요.
- 라운딩 지수: 시간별 점수(비·낙뢰·눈 > 바람·돌풍 > 체감온도 14~26° 밖 > 안개·초미세먼지)의 평균 70% + 최저 30%. 18홀은 그늘집 포함 5시간, 9홀은 2.5시간.

## 🔔 예보 변화 (어젯밤 예보 대비)
- 저녁(현지 18시 이후)에 날씨를 받으면 '내일' 시간별 비·눈 값을 `S.wxSnap["좌표|날짜"]`에 저장해요(`app.js`의 `snapEvening`). 아침 새로고침은 덮어쓰지 않아요.
- 판단은 `core.js`의 `rainChange(prev, cur, ranges)` 순수 함수(전역 상태 없음, `MPCore`로 노출 → 나중에 Worker 푸시에서 재사용). 우산 단계 0(필요 없음) → 2(필요)로 바뀐 시간대만 알려요. 값이 빠진 시간대·다른 장소·전날 기록 없음은 비교하지 않아요.
- 오늘 화면의 우산 알림 위에 한 상자로, 브리핑에는 한 문장으로 나와요. 이미 지난 시간대는 빼요.

## ⛳ 골프 예약 · 🧺 주말 나들이 · 💵 우리 집 지갑
- 골프 예약: `S.golfBook[{lat,lon,date,time,holes,memo,addr,score0}]`(`golf.js`). 예약한 날은 그 시각(분 단위, 예: 7:37)으로 `golfDay()`를 계산해요. 해 뜨기 전 티오프도 그대로 넣어요. `.ics`는 Asia/Seoul·전날 저녁·2시간 전 알림.
- 주말 나들이: 금·토·일에만 `core.js`의 `weekendOuting()`/`outingDay()`. 9~18시 중 비·눈·낙뢰 없고 바람 약하고 체감 3~31°, 초미세먼지 보통 이하인 **연속 2시간**을 추천해요. 점수는 보여 주지 않고, 좋은 때가 없으면 억지로 추천하지 않아요.
- 우리 집 지갑: 증시 💱 카드 맨 위 한 줄(`market.js`의 `walletLine()`). 원/달러 값·전 거래일 대비·시각이 모두 있을 때만, '100달러 결제에 드는 원화' 방향만 말해요. 예측·투자 권유는 넣지 않아요.

## 🔔 비 알림 (웹 푸시)
- 앱 설정 '🔔 비 알림'을 켜면 **지금 보는 국내 장소 한 곳**의 좌표와 푸시 주소만 KV `w:<pushId>`에 보관해요(시리 동기화와 별개). 끄면 지워요.
- Worker cron(UTC): `0 12 * * *` = 밤 9시 내일 시간별 비 저장, `30 21 * * *` = 아침 6시 30분에 `rainChange()`로 비교해서 **0→2로 바뀐 시간대가 있을 때만** 보내요. 같은 날 두 번 보내지 않아요. 410/404면 구독을 지워요.
- 암호화·서명은 `tts-worker/push.js`(RFC 8291 aes128gcm + RFC 8292 VAPID, WebCrypto만). RFC 8291 부록의 시험값과 똑같이 나오는 것을 확인했어요.
- 키: 공개키는 `config.js`의 `vapidPub`·`wrangler.toml`의 `VAPID_PUB`. 비밀키(JWK)는 `~/.config/morningpick/vapid.json`에 있고 `npx wrangler@4 secret put VAPID_JWK`로 Worker에 넣어요(저장소에는 절대 넣지 않아요). 키를 바꾸면 모든 구독이 끊겨요.
- 아이폰은 **홈 화면에 추가한 앱**에서만(iOS 16.4+) 켤 수 있어요. 무료 플랜 한도 때문에 구독은 30개까지.
- 로컬 시험: `tts-worker/.dev.vars`에 `DEV=1`과 `VAPID_JWK='…'`를 넣고 `wrangler dev` → `/__cron?k=evening|morning`(DEV에서만 열림).

## 서버: Cloudflare Worker `morningpick-tts` (`tts-worker/`)
- 주소: https://morningpick-tts.morningpick.workers.dev · 배포: `cd tts-worker && npx wrangler@4 deploy`
- `prelude.js`가 `window = globalThis`로 맞춘 뒤 앱의 `concepts·phrases·regions·core.js`를 그대로 묶어 써요.
- 길:
  - `/?v=us|uk&t=영어문장` → 영어 음성 MP3. Workers AI `@cf/deepgram/aura-2-en`을 쓰고, 같은 문장은 KV에 60일 저장해요.
  - `/brief?u=<내코드>&lat=&lon=&fmt=siri|text|json` → 오늘의 브리핑.
    - 위치는 폰의 현재 좌표를 먼저 쓰고, 없거나 앱 위치에서 1.5km 안이면 앱에서 마지막으로 본 위치를 써요.
    - 날씨는 2일치만 받아요(앱의 16일치와 오늘 문장이 같은 것을 확인했어요).
  - `/sync` POST/DELETE → 설정·위치·옷 기록을 KV `p:<id>`에 보관하거나 지워요. 앱 설정의 '시리·AI 비서로 듣기'를 켠 사람만 보관해요.
  - `/push` POST/DELETE → 🔔 비 알림 구독(위 참고). cron은 `scheduled()`.
- KV namespace `TTS`(id 75ba81ca…)는 음성 캐시와 프로필에 같이 써요.
- 무료 플랜 CPU 한도(10ms) 근처예요(측정값 6~22ms). 서버가 켜질 때 예열(warmUp)을 해요. `core.js`에 느린 처리(예: `localeCompare`, 큰 배열을 매번 새로 만들기)를 넣지 마세요.

## 시리 단축어
- 앱 설정 → '시리·AI 비서로 듣기' 켜기 → '단축어 추가하기'(내 주소가 복사됨) → 주소를 붙여 넣으면 돼요.
- 동작 순서: 주소(가져올 때 묻는 칸) → 현재 위치 가져오기 → URL 가져오기(`&fmt=siri&lat=&lon=`) → a·b·c 텍스트 말하기.
- 단축어를 다시 만들 때는 plist를 Python `plistlib`로 만들고 `shortcuts sign --mode anyone`으로 서명해요(맥에서만 가능).

## 배포 (둘 다 해야 해요)
1. `git push` → GitHub Pages(예전 주소. canonical 설정 때문에 새 주소로 이동해요)
2. Cloudflare Pages(메인 주소 https://morningpick.pages.dev):
   ```bash
   D=$(mktemp -d); rsync -a --exclude .git --exclude tts-worker ~/outfit-app/ $D/site/
   cd $D && npx wrangler@4 pages deploy site --project-name morningpick --branch main --commit-dirty=true --force
   ```
   (wrangler 설정 파일이 없는 깨끗한 폴더에서 실행해요. `--force`가 없으면 실패해요.)
3. `core.js`를 바꿨으면 Worker도 다시 배포해요.

## 시험 방법 (수정 전후 비교)
- 녹화한 날씨·뉴스 데이터로 headless Chrome(puppeteer-core + 설치된 Chrome)에서 앱을 띄워 화면 글자를 비교하는 방식을 썼어요.
- 날씨 화면은 **현재 시각에 따라 기본 시간대(아침/낮)가 바뀌니까**, 비교할 때는 같은 시각에 수정 전·후를 나란히 돌려요.

## 지금까지 한 일 (2026-11)
- 영어 읽기: 기기 음성 → Deepgram Aura-2(무료 Workers AI)
- 오늘의 브리핑 버튼·플레이어 추가, 계산 코드를 `core.js`로 분리, 시리 단축어 서버(/brief, /sync)
- 뉴스·증시 갱신 시간표 변경(outfit-data): 뉴스 7·17시, 증시 7시(미국 중심)·17시(한국 중심), 휴장 자동 판단
- 한국어 목소리 자동 선택·고르기 추가

- (2026-12) ⛳ 골프장 검색·라운딩 카드 추가 (`golf.js`, `golfdb.js`, `core.js`의 골프 계산)
- (2026-12) 🔔 어젯밤 예보 대비 새로 생긴 비 알려주기 (GPT와 토론한 로드맵 1단계)
- (2026-12) 로드맵 2단계(골프 예약·.ics, 주말 나들이, 우리 집 지갑)·3단계(비 알림 웹 푸시) (sw v31)
- (2026-12) 🤖 AI 탭 신설, AI 한 스푼 이동, 설정은 ⚙️로 (sw v32)
- (2026-12) AI 한 스푼 개편: 7트랙 56주제(실전·심화·전문), 오늘의 문제→핵심 원리→실전 실험→확인 기준→함정, 검토된 근거+Gemini 검수(`tipCard2`, 데이터 `v: 2`). 뉴스 번역은 비공식 구글 번역 대신 Gemini (sw v33)

## 남은 아이디어
- 비 알림 다음 후보: 골프 예약 전날 저녁 '라운딩 지수' 알림(같은 cron 재사용)
- AI 탭 다음 후보(토론 2·3순위): 관심 AI 서비스 고르기·변경 알림, 브리핑에 AI 소식 한 줄, LiveBench·Artificial Analysis, '출시 시점별 최고 점수' 특집
- 더 자연스러운 한국어 AI 음성: **Supertonic 3**(슈퍼톤 공개 모델, 폰 안에서 실행, 약 400MB, OpenRAIL 라이선스)을 '고품질 목소리 내려받기'로 넣는 방안. 샘플 테스트를 아직 못 했어요(보안 정책으로 실행이 막힘).
- Gemini 음성: 무료 한도가 계정마다 다르고 적어요. 키는 사용자가 직접 `wrangler secret put`으로 넣어야 해요.
- 안드로이드 음성 비서는 무료 공식 방법이 없어서, 홈 화면 아이콘을 길게 눌러 나오는 '오늘의 브리핑'으로 대신해요.
