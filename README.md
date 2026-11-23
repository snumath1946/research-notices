# 서울대학교 수리과학부 연구과제 공모 안내 웹 포털 (v2.1)

기존 정적 안내 페이지의 실무적 한계를 해결하기 위해 구축한 **웹 내장 `kordoc` 기반 연구과제 공모 안내 통합 웹사이트**입니다.

## 주요 기능

1. **별도 PC 변환 프로그램 제거 (`kordoc` 4.25.2 웹·서버 이중 내장)**
   - 공문 등록·관리(`admin.html`) 화면 안에 `kordoc` 4.25.2 엔진(Node 서버 API 및 브라우저 WebAssembly 번들 `hayro-pdf.wasm`)을 직접 내장했습니다.
   - 로컬/기관 서버는 물론 **GitHub Pages(`snumath1946/research-notices`) 정적 호스팅 환경에서도** 공문 PDF · HWPX · HWP · DOCX 파일을 끌어다 놓으면 즉시 분석·게시됩니다.

2. **대학 시행 공문서 작성 스타일 원형 재현 (`gongmun-engine.js` · `gongmun.css`)**
   - 연구자들에게 익숙한 대학 시행 공문의 **두문(수신·경유·시행·제목)**, **법정 공문서 항목 위계(`1.` → `가.` → `1)` → `▪` / `-` → `※` → `붙임 ... 끝.`)와 내어쓰기**, **셀 병합(`rowspan`·`colspan`)이 보존된 공문 표 괘선**, **원문 밑줄(`<u>`) 강조**를 그대로 재현합니다.
   - `'나. 신청기간'` 표에서 **연구자 IRIS 마감**과 **학부/산단 사전 공문·직인 제출기한**을 자동 추출해 D-Day 배지와 `.ics` 캘린더 파일, `.hwpx` 내려받기, 외국인 교원용 **영문 안내(`?lang=en`)**를 제공합니다.

3. **3중 관리자 페이지 접근 보호 (`admin-security.mjs` · `admin-lock.js`)**
   - **일반 방문자 UI 분리**: 미인증 연구자가 게시판을 열람할 때는 상단·목록·상세 화면의 `[+ 공문 등록]`·`[공고 수정]` 버튼이 자동으로 숨겨집니다.
   - **로컬·기관 서버 세션 보호**: `PBKDF2-SHA256`(120,000회 반복) 해시 검증 및 `HttpOnly; SameSite=Strict` 서명 쿠키, 연속 오입력 속도 제한(Rate Limit)으로 모든 등록·수정·삭제·파싱 API를 보호합니다.
   - **GitHub Pages 정적 잠금 및 원천 제외 옵션**: 정적 배포본에서도 브라우저 Web Crypto `PBKDF2` 잠금 게이트가 작동하며(실제 저장소 쓰기는 GitHub Fine-grained Token이 이중 차단), 로컬 PC에서만 공문을 등록할 경우 GitHub 저장소 변수 `EXCLUDE_ADMIN_HTML=true`를 켜서 공개 웹사이트에서 `admin.html` 자체를 아예 제외할 수 있습니다.

4. **원클릭·원커맨드 GitHub 자동 푸시 (`git-sync.mjs` · `GitHub-자동배포.command`)**
   - 로컬 관리 화면(`admin.html`)에서 **`[게시판 등록 + GitHub 자동 푸시]`** 버튼 한 번만 누르면 로컬 카탈로그 저장, `dist/data/notices.js` 갱신, Git 커밋, `snumath1946/research-notices` 원격 푸시까지 자동으로 완료됩니다.
   - Finder에서 `GitHub-자동배포.command` 더블클릭 또는 터미널 `npm run push` 명령어 한 줄로도 언제든 즉시 배포할 수 있습니다.

## 실행 · 보안 설정 · 배포 방법

### 1) 로컬 통합 웹 서버 실행

- **macOS**: `웹사이트-실행.command` 더블클릭 (또는 터미널에서 `npm start`)
- **Windows**: `start-web.cmd` 더블클릭 (또는 `npm start`)
- 기본 접속 주소: 게시판 `127.0.0.1:4190` / 공문 등록·관리 `127.0.0.1:4190/admin.html`

### 2) 관리자 비밀번호 설정·해제

다음 세 가지 방법 중 편한 방법을 선택하면 서버 인증 파일(`storage/admin-auth.json`, Git 제외)과 정적 잠금 해시(`dist/data/admin-lock.js`)가 동시에 갱신됩니다.

- **웹 화면에서 설정**: 로컬 서버 실행 후 `admin.html` 우측 상단 **`[비밀번호 보호 설정]`** 버튼 클릭
- **macOS 더블클릭 설정**: 폴더 내 `비밀번호-설정.command` 더블클릭
- **터미널 명령어**:
  ```bash
  npm run set-password -- "사용할비밀번호"
  npm run set-password -- --disable          # 비밀번호 잠금 해제
  ```
- **공개 GitHub Pages에서 관리자 페이지 완전 제외(선택)**: GitHub 저장소의 `Settings` → `Secrets and variables` → `Actions` → `Variables` 탭에서 변수 이름 `EXCLUDE_ADMIN_HTML`, 값 `true`를 등록하면 배포 시 공개 사이트에서 `admin.html` 파일이 자동 제거됩니다.

### 3) 로컬 공문 등록 후 GitHub 자동 푸시

- **방법 A (웹 버튼 한 번)**: 로컬 `admin.html` 하단 **`[게시판 등록 + GitHub 자동 푸시]`** 클릭 (기존 저장소 이력을 새 웹사이트로 처음 교체할 때만 `[기존 원격 이력 덮어쓰기]` 체크)
- **방법 B (아이콘 더블클릭)**: 폴더 내 `GitHub-자동배포.command` 더블클릭
- **방법 C (터미널 명령어 한 줄)**:
  ```bash
  npm run push          # 일반 자동 커밋 + GitHub 푸시
  npm run push:force    # 최초 1회 기존 원격 저장소 교체 푸시
  ```

## 빌드 및 자동 검증

```bash
npm run build   # 브라우저용 kordoc WASM 번들 빌드 및 4개 연구과제 공문 초기 데이터 생성
npm test        # 공문 파서, 브라우저 WASM, 관리자 인증·잠금 및 Git 자동 동기화 통합 테스트
```
