# 마법마을 배경음악

요한 제바스티안 바흐의 《평균율 클라비어곡집》 제1권 가운데 다장조 전주곡 BWV 846의 1–18마디를 오르골 음색으로 편곡했습니다. 18마디가 끝나면 첫 마디의 다장조 화음으로 돌아갑니다. 분당 54박으로 한 바퀴에 80초가 걸립니다.

## 악보와 음원

Franz Kroll이 편집한 Bach-Gesellschaft Ausgabe 제14권 1–5쪽에 수록된 전주곡과 푸가 중 전주곡을 사용했습니다. 라이프치히의 Breitkopf & Härtel이 1866년에 출판한 판본으로, 원곡과 이 판본은 모두 퍼블릭 도메인입니다.

- [IMSLP 악보 목록의 02206번, Franz Kroll 편집본](https://imslp.org/wiki/Prelude_and_Fugue_in_C_major,_BWV_846_(Bach,_Johann_Sebastian)#Scores)
- [1866년판 해당 악보](https://imslp.org/wiki/Special:ReverseLookup/2206)

각 마디의 음과 반복 형태를 코드에 입력하고, 음의 세기와 길이를 조정했습니다. 오르골 음색과 짧은 잔향은 코드로 합성했습니다. 외부 녹음이나 악기 샘플은 사용하지 않았습니다.

## 다시 만들기

Node.js와 FFmpeg가 설치된 환경에서 저장소 루트를 기준으로 실행합니다.

```sh
mkdir -p assets/audio
node tools/render-bach.mjs /tmp/bach.wav
ffmpeg -y -loglevel error -i /tmp/bach.wav -af volume=-6dB -codec:a libmp3lame -b:a 96k \
  -metadata title='Prelude in C major BWV 846 • Music box' \
  -metadata composer='Johann Sebastian Bach' assets/audio/village.mp3
```

음원은 48 kHz 스테레오입니다. 반복 구간의 첫 부분에도 직전 마디의 잔향이 들리도록 처리했습니다.

## AI 음성 제작과 검수

문제 읽기는 OpenAI의 gpt-4o-mini-tts 모델과 coral 음성으로 만든 MP3를 재생합니다. 원래 한글 이름과 개인화 자리는 고정된 가명으로 바꿉니다. 학습 화면은 문장을 로컬에서 정규화하고 언어와 문장을 해시한 뒤 색인에서 파일을 찾습니다. 읽기 기능은 학습자의 답, 이름, 학습 기록을 합성 API로 보내지 않습니다. 브라우저 내장 음성은 사용하지 않습니다. 화면에서 AI 음성임을 안내합니다.

배움 나무와 일곱 번째 초대장은 질문과 단서를 구분합니다. 보기 순서가 달라져도 번호와 보기 음성을 화면 순서대로 연결합니다. 그림이나 한자 자체가 단서인 경우 답이 노출되지 않도록 그림 이름이나 한자 읽기를 생략합니다. 한자 풀이에서는 뜻과 소리를 읽어 주고 낱말과 예문은 화면에서 살펴봅니다. 스캔한 시험지는 원본을 그대로 두고 준비된 안내를 읽습니다. 발화 목록에 없는 동적 문구는 생략하며 재생할 내용이 없으면 글을 확인하도록 안내합니다.

### 문항을 바꾼 뒤

Node.js 22 이상과 FFmpeg가 필요합니다. 기존 음원은 2027년 1월 6일에 예정된 Speech API 모델 지원 종료 후에도 그대로 재생됩니다. 새 음원은 OpenAI Realtime API의 gpt-realtime-2.1-mini를 기본으로 사용합니다. 읽어 준 전사문이 지시문과 다르면 일반 문장은 다시 생성합니다. 숫자, 수식, 한자가 있는 문항은 읽는 방법이 다를 수 있으므로 소리를 따로 확인합니다. 기존 음색으로 다시 만들어야 할 경우 지원 종료 전까지 SPEECH_ENGINE=speech 옵션으로 제작할 수 있습니다. [OpenAI 종료 일정](https://developers.openai.com/api/docs/deprecations/) 아래 명령은 저장소 루트에서 실행합니다. 1단계는 기본 질문, 2단계는 보기와 단서, 3단계는 기존 문제은행의 지문과 보기, 4단계는 단위 정원과 달빛 우체국 등 부가 활동, 5단계는 풀이입니다. 추가한 동적 문장은 실제 표시 문구와 대조해 목록에 반영합니다. 아이의 기록은 입력 자료로 쓰지 않습니다.

~~~sh
# 생성하지 않고 필요한 개수 확인
LEVEL=5 node tools/voice-build.mjs
# 새 음성 생성에만 필요한 WebSocket 모듈을 설치
npm install --prefix tools --no-save --no-package-lock --ignore-scripts ws@8
# 유료 API 호출은 개발용 기기에서만 실행. OPENAI_API_KEY는 저장소 밖의 환경 변수로 제공
LEVEL=5 LIMIT=20 WORKERS=4 node tools/voice-build.mjs
# 필요한 파일을 모두 생성한 뒤 색인과 정합성 확인
LEVEL=5 INDEX=1 node tools/voice-build.mjs
node --test tests/*.test.mjs
node tests/voice.browser.cjs http://127.0.0.1:50666/
node tests/music.browser.cjs http://127.0.0.1:50666/
~~~

LIMIT은 한 번에 합성할 누락 파일 수의 상한입니다. 기존 파일은 건너뜁니다. 배포 전 색인과 음원을 같이 반영하고 이전 버전에만 쓰인 파일은 검토하여 정리합니다. 음성이나 모델을 변경할 때는 새 버전의 경로를 사용합니다. 정적 파일이므로 새로 만든 문항은 해당 음원을 생성하고 배포한 뒤에 들을 수 있습니다.
