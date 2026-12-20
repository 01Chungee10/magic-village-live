# 포구 영어회화

마법학교의 **영어로 대화하기**와 배움터의 **영어** 탭에서 `talk/`로 들어간다. 마을에서 선택한 학습자가 이어진다. 처음에는 유치 과정에서 세 번, 초등 과정에서 네 번 대답한다. 두 단계 모두 듣기, 느리게 듣기, 뜻과 힌트, 음성 연습, 직접 입력, 예시 선택을 지원한다.

## 대화와 기록

- 대화는 아이스크림 주문, 배표 구매, 분실물 찾기의 역할극이다. 학습자는 두 가지 의도 중 하나를 자기 말로 표현할 수 있다. 기기에서 영어 표현의 핵심 단어를 찾고, 뜻이 불확실하면 예시와 다시 말할 기회를 준다. “Please say that again”과 “What does it mean?”은 질문을 넘기지 않는다.
- 음성 인식은 브라우저가 기기 내 인식을 명시적으로 지원하고 영어 팩이 준비된 경우에만 자동으로 켠다. 다른 기기에서는 10초까지 녹음한 뒤 다시 듣거나 **받아쓰기**를 선택한다. 처음 한 번 약 37MB의 Whisper tiny.en과 실행 파일을 같은 사이트에서 받아 기기에서 처리한다. 브라우저가 캐시를 비우면 다시 받을 수 있다. 인식한 문장을 확인하고 **보내기**를 눌러야 다음 질문으로 넘어간다.
- 대화 종료 화면은 복습용으로 표준 예문을 보여 준다. 학습자가 실제로 말한 원문이나 녹음을 저장하지 않는다. 완료 횟수와 도장은 학습자별 로컬 저장소에 더한다. 자기 표현에는 여러 답이 가능하므로 정오답, 발음 점수, IRT 능력치, 별 보상에 합산하지 않는다.

- **친구의 부탁**을 켜면 매 차례 한국어 부탁을 듣고 영어로 답한다. 부탁과 다른 표현을 고르면 같은 질문을 다시 연습한다. 보기를 열어서 답해도 완주할 수 있다. 처음 완주한 상황마다 도장 하나를 받고, 다시 도전하면 첫 조건이 바뀐다.

## 대화와 음성 제작

브라우저에는 OpenAI 키를 넣지 않는다. 가족 연결 전에도 다음 질문이 이어지도록 사전에 경로를 준비한다. `tools/talk-plan.mjs`가 OpenAI Responses API의 gpt-5.4-mini로 각 대화 상황에 이어질 질문 ID를 고른다. `tools/talk-voice.mjs`는 기존 OpenAI Realtime 음성 제작기를 통해 대사를 읽고 전사문을 확인한다. 음성은 제작할 때 비용이 든다. 실시간 질문을 쓰면 별도로 응답 생성 비용이 든다. 실제 사용자 입력은 제작 자료로 쓰지 않는다. 문구를 고친 경우 생성 전후에 대화 흐름과 음원을 확인한다.

~~~sh
node tools/talk-plan.mjs
node tools/talk-voice.mjs
# 개발 환경의 OPENAI_API_KEY, FFmpeg, Node 22 이상이 필요하다.
npm install --prefix tools --no-save --no-package-lock --ignore-scripts ws@8.22.0
node tools/talk-plan.mjs --build
node tools/talk-voice.mjs --build
node --test tests/*.test.mjs
# 로컬 서버와 Playwright를 준비한 뒤 실행한다.
ASR=1 node tests/talk.browser.cjs http://127.0.0.1:18772/
KIT=1 ASR=1 node tests/talk.browser.cjs http://127.0.0.1:18772/
~~~

## 가족 기기의 실시간 질문 선택

1. 기존 가족 연결 검증 함수가 있는 Supabase 프로젝트에 `supabase/migrations/20261220000100_talk_turn.sql`을 적용한다. 공개 역할에는 이용량 함수 실행 권한이 없어야 한다.
2. 프로젝트의 Edge Function 비밀 설정에 서버용 TALK_OPENAI_API_KEY를 등록한다. 공개 HTML, Git, 브라우저 저장소에 키를 두지 않는다. 키를 발급한 OpenAI 프로젝트의 지출과 이용량을 확인한다.
3. `supabase functions deploy talk-turn --no-verify-jwt --project-ref <프로젝트ID>`로 배포한다. 이 함수는 가족 연결 코드와 서버 전용 RPC로 요청을 검증한다. 브라우저의 공개 키만으로는 모델을 호출할 수 없다. 가족당 분당 12회, UTC 하루 120회, 전체 하루 240회까지 시도한다.
4. 허용된 가족과 무효 코드로 호출 결과를 검증한 뒤 `talk/next.js`의 liveEnabled를 true로 바꾸어 배포한다. 활성화한 상태로 배포했다. 비활성화하거나 연결이 끊겨도 미리 준비한 질문으로 진행된다.

사용량 한도에 도달하거나 응답이 늦어지면 미리 준비한 질문으로 이어 간다. 응답 대기 중에는 준비된 질문으로 직접 전환할 수 있다. 실시간 모드에서도 OpenAI에는 서버의 영어 예문과 다음 질문 후보만 보낸다. 가족 코드, 프로필, 녹음, 입력 문장은 보내지 않는다. API는 미리 검토한 질문 ID만 반환한다. 아동의 개인정보를 다루는 자유 대화로 확대하려면 먼저 [OpenAI 미성년자 안내](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance)를 확인한다.
