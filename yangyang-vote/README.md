# 🐑 양양이 생일파티 장기자랑 투표

QR로 입장해서 6팀 중 2팀에 투표하는 실시간 투표 앱이에요.

- **화면 호스팅**: GitHub Pages (무료)
- **실시간 데이터**: Firebase Realtime Database (무료 Spark 요금제로 충분)

GitHub Pages는 정적 파일만 올릴 수 있어서, 투표가 실시간으로 모이는 부분은 Firebase가 맡아요.
Firebase 설정 전에는 **데모 모드**(같은 브라우저 탭끼리만 연동)로 동작해요.

## 화면 구성

| 파일 | 용도 | 누가 보나요 |
|---|---|---|
| `index.html` | 투표 화면 (QR로 들어오는 곳) | 손님 휴대폰 |
| `result.html` | 대형 결과 화면: QR, 카운트다운, 실시간 막대, 마감 후 시상대 | 무대 TV·빔프로젝터 |
| `admin.html` | 관리자: 제목·팀 이름·사진 수정, 시간 설정, 시작/마감 | 진행자 |

---

## 1. Firebase 준비 (약 5분)

1. https://console.firebase.google.com 에서 **프로젝트 추가** (Google 애널리틱스는 꺼도 돼요)
2. 왼쪽 메뉴 **빌드 → Realtime Database → 데이터베이스 만들기**
   - 위치: `asia-southeast1 (싱가포르)` 추천
   - 보안 규칙: **잠금 모드로 시작**을 선택
3. Realtime Database의 **규칙** 탭에서 내용을 `database.rules.json` 파일 내용으로 바꾸고 **게시**
4. **프로젝트 설정(⚙️) → 일반 → 내 앱 → 웹(`</>`)** 으로 앱을 등록하고, 나오는 `firebaseConfig` 값을
   `firebase-config.js`에 붙여넣기
   - `databaseURL`이 없으면 Realtime Database 화면 상단의 주소(`https://...firebasedatabase.app`)를 넣어주세요
5. `firebase-config.js`의 `ADMIN_PIN`을 원하는 비밀번호로 바꾸기

> 사진은 Firebase Storage가 아니라 작게 줄여서 DB에 저장하므로 Storage 설정(유료 요금제)이 필요 없어요.

## 2. GitHub Pages에 올리기

1. GitHub에서 새 저장소 만들기 (예: `yangyang-vote`, **Public**)
2. 이 폴더의 파일을 모두 업로드 (웹에서 **Add file → Upload files**로 드래그해도 돼요)
3. 저장소 **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save**
4. 1~2분 뒤 `https://<아이디>.github.io/yangyang-vote/` 주소가 생겨요
   - 투표: `.../yangyang-vote/`
   - 결과: `.../yangyang-vote/result.html`
   - 관리자: `.../yangyang-vote/admin.html`

## 3. 당일 진행 순서

1. **관리자 화면**에서 제목, 6팀 사진(사진 칸 클릭)과 팀 이름 입력
2. 무대 화면에 **결과 화면**을 띄우고 `전체화면` 버튼 클릭 → QR이 크게 나와요
3. 관리자 화면에서 시간을 정하고(30초~5분 프리셋 또는 직접 입력) **▶ 투표 시작**
   - 필요하면 `+30초`, `■ 지금 마감`
   - "투표 중에는 득표수 숨기기"를 켜면 마감 전까지 결과가 비공개 (두근두근 모드)
4. 시간이 끝나면 자동 마감 → 결과 화면에 🥇🥈🥉 시상대 + 컨페티, 손님 휴대폰에도 최종 순위 표시
5. 다시 하려면 **▶ 새 투표 시작** (이전 투표는 새 라운드로 분리돼요)

## 규칙 정리

- 한 사람(휴대폰 브라우저)당 **정확히 2팀** 선택, 마감 전까지는 다시 고를 수 있어요
- 동점이면 같은 순위로 표시돼요
- 마감 시간은 Firebase 서버 시간 기준이라 휴대폰마다 시계가 달라도 똑같이 끝나요
- 투표 기록은 마감 시각 이후엔 DB 규칙에서 거부돼요

## 알아두면 좋은 점

- 중복 방지는 브라우저 단위예요. 다른 브라우저나 시크릿 창을 쓰면 다시 투표할 수 있어요 (생일파티 규모엔 충분해요).
- 관리자 비밀번호는 화면 잠금용 간단한 장치라, 주소와 설정을 아는 사람이 마음먹으면 우회할 수 있어요. 파티가 끝나면 Firebase 규칙의 `.write`를 `false`로 바꿔두세요.
- 로컬에서 확인: 이 폴더에서 `python3 -m http.server 8765` 실행 후 http://localhost:8765

## 디자인 이미지 바꾸기

- 무대 메인 이미지: `assets/stage.jpg` (16:9 권장) — 같은 이름으로 덮어쓰면 투표·결과·관리자 화면에 모두 적용돼요
- 아이콘: `assets/yangyang.png`
