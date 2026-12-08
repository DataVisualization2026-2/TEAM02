# 바다숲 대시보드 원본

배포하는 대시보드는 HTML 한 장이다. 글꼴, 자료, 지도, 라이브러리가 모두 그 안에 들어 있다. 이 폴더는 그 한 장을 고치기 쉽게 나눠 둔 원본이고, 옆의 `build.py`가 이 폴더를 다시 한 장으로 합친다. 합친 결과는 나누기 전 파일과 바이트 단위로 같다(2026-12-08 확인, sha256 `85068ba3e7c5…`).

| 어디 | HTML | build.py |
|---|---|---|
| 프로젝트 저장소 | `dashboard/mockup/대시보드_재디자인시안.html` | `dashboard/build.py` |
| 과목 제출 저장소(TEAM02) | `Original/index.html` (`submit/index.html`은 그 사본) | `Original/build.py` |

## 고치는 순서

1. `src/` 안의 파일을 고친다.
2. 합친다: build.py가 있는 폴더에서 `python3 build.py` (프로젝트 저장소 맨 위에서는 `python3 dashboard/build.py`). 위 표의 HTML이 바뀐다.
3. 브라우저로 그 HTML을 열어 확인한다.
4. 올린다.
   - 프로젝트 저장소: `zsh dashboard/deploy/deploy.sh`가 Cloud Run 공개 주소에 올린다.
   - 과목 제출 저장소: `Original/index.html`을 `submit/index.html`에도 복사한다. `Original/Dockerfile`로 같은 화면의 nginx 이미지를 만들 수 있다(만드는 법은 Dockerfile 맨 위 주석).

파이썬 표준 라이브러리만 쓴다(`fonts` 명령만 uv 필요).

| 명령 | 하는 일 |
|---|---|
| `python3 build.py` | 합치기: src/ → HTML |
| `python3 build.py check` | 합친 결과가 지금 HTML과 같은지만 본다. 아무 파일도 안 바꾼다 |
| `python3 build.py split` | 나누기: 누가 HTML을 직접 고쳤을 때 그 내용을 src/로 가져온다 |
| `python3 build.py fonts` | 글꼴에 없는 글자가 생겼을 때 글꼴을 다시 줄이고 합친다 |

**덮어쓰기 방지.** `.last-sync.sha256`에 src/와 HTML이 마지막으로 같았을 때의 HTML 체크섬이 있다. HTML이 그 뒤에 직접 고쳐졌으면 합치기가 멈추고, src/가 고쳐졌으면 나누기가 멈춘다. 둘 다 고쳐졌으면 `check`로 다른 곳을 보고 손으로 합친다. `--force`를 붙이면 그래도 덮어쓰고, 덮인 쪽은 build.py 옆의 `.build-backup/`에 남긴다. `.last-sync.sha256`은 손으로 고치지 않는다.

## 파일과 화면

```
src/
├ template.html          페이지 틀: 상단 띠, 첫 화면 카드(지도·연도 막대·수조·네 질문), 장 머리글 4개와
│                        전시판 13개의 틀, 바닥 그림, 자료 출처 창. "@@include 파일" 줄에 아래 파일이 들어간다
├ style.css              CSS 전부. 맨 앞 :root에 색 변수, 뒤로 구역 주석 순서대로(지도 → 연도 막대 → 수조 →
│                        전시판 → 움직임 → 화면 크기별 @media)
├ js/                    본 코드. 이 순서대로 이어 붙여 <script> 하나가 된다(변수를 서로 같이 쓴다)
│ ├ 01-base.js           자료 상수, 지도 좌표 변환(메르카토르), 해역 이름, 숫자 쓰는 도구
│ ├ 02-map.js            해역 버튼, 지도, 지점 말풍선
│ ├ 03-years.js          지도 아래 연도 막대와 지도 점, 조작부 상태
│ ├ 04-tank.js           바위, 수조(해역 하나), 첫 문단의 답, 종합(수조 넷)
│ ├ 05-panels.js         전시판: 수온(drawSST), 수질(drawWater)
│ ├ 06-report-plates.js  나머지 전시판 11개(보고서 그림), 설명 카드 동작, 네 질문 칸의 큰 숫자
│ └ 07-main.js           render()와 해역 고르기, 처음 열 때와 창 크기가 바뀔 때의 동작
├ data/                  합칠 때 한 줄로 줄여서 넣는다. 여기서는 읽기 좋게 줄을 나눠 둠
│ ├ data.json            화면의 숫자 전부 (JS에서 DATA)
│ ├ map-korea.json       남한 시도 경계 SVG 경로 (LAND)
│ ├ map-depth.json       수심선 200·1000·2000 m (DEPTH)
│ └ map-neighbors.json   이웃 나라 땅 (NEIGHBORS)
├ vendor/rock-libs.js    바위 그림 라이브러리 simplex-noise 4.0.3, blobs 2.2.0 (MIT, 고치지 않음)
└ fonts/
  ├ BadasupSans-*.woff2  페이지에 넣는 글꼴(쓰는 글자만 남긴 것). 합칠 때 base64로 들어간다
  ├ chars.txt            글꼴에 남긴 글자 목록
  ├ pretendard/          줄이기 전 원본 Pretendard 1.3.9 (fonts 명령이 쓴다)
  └ OFL.txt              Pretendard 라이선스(SIL OFL 1.1)
```

## 무엇을 어디서 고치나

- **전시판의 큰 숫자, 주장, 설명 글**: 그 전시판을 그리는 함수 안의 `say("키", 큰 숫자, 주장, 설명)`. 전시판 id와 함수는 아래 표.
- **전시판의 이름, 자료·기간·방법 표찰, 장 머리글**: `template.html`.
- **숫자 값**: `data/data.json`. 키 구성은 `sst`·`clarity`(해역별 연도 값), `*_trend`(추세), `stations`(정점 40곳), `tank`(수조), `site`·`yr`(연도 막대), `rp`(보고서 그림용 값).
- **색**: `style.css` 맨 앞 `:root`. 주황 `--warm`은 수온 상승에만 쓴다.
- **네 질문 칸**: `06-report-plates.js`의 `paintStrands()`.

| 장 | 전시판 id | 이름 | 함수 | 파일 |
|---|---|---|---|---|
| 바다는 얼마나 변했는가 | s-sst | 수온 | drawSST | 05 |
| | s-sat | 위성으로 다시 보기 | drawSat | 06 |
| | s-mhwx | 해양열파를 세는 법 | drawMhwEx | 06 |
| | s-mhw | 해양열파 | drawMhw | 06 |
| | s-mhwcal | 열파 달력 | drawMhwCal | 06 |
| | s-water | 수질 | drawWater | 05 |
| 해조는 줄었는가 | s-kelp | 같은 지점의 감태류 | drawKelp | 06 |
| | s-pair | 같은 지점의 해조 양 | drawPair | 06 |
| | s-cti | 따뜻한 곳의 종 | drawCti | 06 |
| 해조가 적은 곳은 어떤 곳인가 | s-udist | 성게는 어디에 많은가 | drawUdist | 06 |
| | s-ubox | 성게가 많은 조사의 해조 | drawUbox | 06 |
| 해조가 적으면 무엇을 잃는가 | s-benthos | 소라·전복·해삼 | drawBenthos | 06 |
| | s-carbon | 해조가 담은 탄소 | drawCarbon | 06 |

## 글꼴

글꼴은 페이지에 나오는 글자만 남겨 크기를 줄였다(한 굵기 약 50KB). 그래서 새 글자를 쓰면 그 글자만 다른 글꼴로 보일 수 있다. 합칠 때 `chars.txt`에 없는 글자가 있으면 "주의: 글꼴에 없는 글자"와 그 위치가 나온다. 그때 `python3 build.py fonts`를 실행하면 글자를 `chars.txt`에 더하고, `pretendard/`의 원본에서 글꼴을 다시 줄인 뒤 합친다. uv가 fonttools와 brotli를 그때만 받아 쓴다.

Pretendard 라이선스는 줄인 글꼴에 원래 이름을 쓰지 못하게 해서(Reserved Font Name) 이름을 BadasupSans로 바꿨다. 같은 글자 목록이면 몇 번을 다시 만들어도 같은 바이트가 나온다. 지금 들어 있는 글꼴에는 처음 만든 시각(2026-12-08)이 적혀 있어서, 한 번 다시 만들면 그 시각이 든 표(head)만 달라진다(글자 모양과 글자 수는 같음).

## 나누는 규칙 (build.py)

- `<style>` 하나와 `<script>` 둘(라이브러리, 본 코드)이 있어야 한다.
- 본 코드는 `JS_PARTS`에 적은 줄(예: `/* ---------- Year bar`)에서 자른다. 그 구역 머리 주석을 지우거나 이름을 바꾸면 나누기가 멈추니 `JS_PARTS`도 같이 고친다.
- 자료 줄(`const DATA = …;` 등)은 한 줄이어야 하고, 합칠 때 쓰는 JSON 형식은 `JSON_FILES`에 있다.
- 새 파일을 더하려면 `template.html`에 `@@include 경로` 줄을 넣고, JSON이면 `__inline_json__("경로")`를 쓰고 `JSON_FILES`에 등록한다.
