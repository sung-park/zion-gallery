# Zion Gallery — 프로젝트 상세 명세 및 아키텍처 설계서

## 1. 프로젝트 개요 및 목표

* **프로젝트명:** `zion-gallery`
* **배포 목표 URL:** `https://<username>.github.io/zion-gallery/`
* **목적:** 10세 아이가 학원 및 일상에서 제작한 평면 그림·입체 만들기 작품을 연령별로 디지털 아카이빙하고, 가족이 웹 브라우저(PC/모바일)로 편리하게 감상할 수 있는 듀얼 뷰(3D 복셀 전시관 + 2D 스크롤 갤러리) 정적 웹 애플리케이션 구축
* **핵심 운영 철학:**
  * **Zero-Backend / Static First:** 별도 DB나 상시 운영 웹 서버 없이 정적 에셋과 JSON 메타데이터만으로 동작하며 GitHub Pages로 배포
  * **Mobile-to-Git AI Automation:** 부모가 스마트폰에서 **Telegram**으로 작품 사진과 한 줄 메모를 전송하면, **Hermes Agent + Local LLM**이 이미지를 저장·최적화하고 메타데이터(`artworks.json`)를 갱신한 뒤 빌드 검증 및 `git push`까지 자동 수행

---

## 2. 기술 스택 (Tech Stack)

정적 배포 호환성, 모바일/PC 3D 렌더링 성능, Local LLM 기반 에이전트의 코드/데이터 수정 안정성을 고려한 스택입니다.

| 영역 | 선택 기술 | 선정 이유 |
| :--- | :--- | :--- |
| **코어 프레임워크** | React 19 + TypeScript + Vite | 빠른 정적 번들링, GitHub Pages 베이스 경로 처리 용이, 타입 안정성 확보 |
| **스타일링** | Tailwind CSS | 2D 스크롤 뷰, 모달, HUD 컨트롤 패널의 신속한 반응형 UI 구성 |
| **3D 엔진** | Three.js + React Three Fiber (`@react-three/fiber`) + `@react-three/drei` | 선언적 씬(Scene) 구성으로 데이터 기반 동적 슬롯 배치가 용이 |
| **상태 관리** | Zustand | 뷰 모드(3D/2D), 연령 필터, 활성 작품 모달, 카메라 타겟 상태의 경량 동기화 |
| **이미지 파이프라인** | Node.js 스크립트 + `sharp` | 빌드 전(Pre-build) 원본 사진을 웹 최적화 WebP(전시용/썸네일용)로 자동 변환 및 리사이징 |
| **자동화 에이전트** | Telegram Bot + Hermes Agent + Local LLM | 모바일에서 사진·텍스트 전송만으로 리포지토리 수정, 스크립트 실행, 커밋/푸시 자동화 |
| **배포 자동화** | GitHub Actions (`actions/deploy-pages`) | `main` 브랜치 푸시 시 빌드 검증 후 GitHub Pages 자동 배포 |

---

## 3. 시스템 아키텍처 및 데이터 흐름

```text
[스마트폰 Telegram 전송]
  └─ 작품 사진 첨부 + 캡션 (예: "10살 / 그림 / 불을 뿜는 드래곤 / 아이: 날개 그릴 때 제일 오래 걸렸어요")
        │
        ▼ (Telegram Bot Webhook / Polling)
[Hermes Agent + Local LLM (로컬 서버)]
  ├─ 1) 원본 이미지를 raw-artworks/age-{N}/YYYY-MM-DD_{slug}.jpg 로 저장
  ├─ 2) 결정론적 스크립트 실행: npm run add-artwork -- --file ... --age 10 --category drawing --title "..."
  │      ├─ sharp로 WebP 변환 (전시용 max 1600px, 썸네일 480px) -> public/artworks/...
  │      ├─ 이미지 실제 비율(aspectRatio) 계산
  │      └─ src/data/artworks.json 에 안전하게 항목 추가 (JSON 스키마 검증 포함)
  ├─ 3) npm run build 실행하여 타입/번들 오류 검증
  └─ 4) git add / commit / push -> Telegram으로 완료 알림 및 배포 링크 회신
        │
        ▼ (GitHub Actions 자동 배포)
[정적 웹 앱] GitHub Pages (https://<username>.github.io/zion-gallery/)
  ├─ 공통 데이터 스토어 (src/data/artworks.json + Zustand)
  ├─ View A: 3D Voxel Gallery (마인크래프트 스타일 복셀 공간 + 액자/받침대 자동 배치)
  └─ View B: 2D Scroll Archive (연령별 타임라인 + 메이슨리 그리드 + 라이트박스 상세 뷰)
```

> **Local LLM 에이전트 안정성 설계 원칙:**
> Local LLM이 JSON 파일이나 3D 좌표 코드를 직접 수동 편집하다 문법 오류(Trailing comma, 중복 ID 등)를 내는 것을 방지하기 위해, **모든 데이터 등록·이미지 처리는 검증된 CLI 스크립트(`scripts/add-artwork.mjs`)로 캡슐화**하고 에이전트는 인자 파싱과 CLI 호출 및 Git 명령 실행만 담당하도록 설계합니다.

---

## 4. 디렉토리 구조 (Repository Structure)

```text
zion-gallery/
├── .github/
│   └── workflows/
│       └── deploy.yml              # GitHub Pages 자동 빌드 및 배포 워크플로우
├── raw-artworks/                   # 원본 사진 보관소 (.gitignore 처리 또는 로컬 백업 전용)
│   └── age-10/
│       └── 2026-12-08_dragon.jpg
├── public/
│   ├── artworks/                   # Git에 포함되는 웹 최적화 WebP 이미지
│   │   └── age-10/
│   │       ├── 2026-12-08_dragon.webp
│   │       └── 2026-12-08_dragon_thumb.webp
│   ├── textures/                   # 복셀 블록용 픽셀 텍스처 (잔디, 나무, 석재, 잔디벽 등)
│   └── robots.txt                  # 검색 엔진 크롤링 차단 (Disallow: /)
├── scripts/
│   ├── add-artwork.mjs             # [핵심 CLI] 이미지 변환 + 비율 계산 + artworks.json 안전 추가
│   └── rebuild-images.mjs          # raw-artworks 전체 일괄 재생성 유틸리티
├── src/
│   ├── data/
│   │   ├── artworks.json           # 전체 작품 메타데이터 단일 진실 공급원 (SSOT)
│   │   └── rooms.config.ts         # 연령별(10세, 11세...) 3D 전시관 방 규격 및 슬롯 규칙
│   ├── store/
│   │   └── useGalleryStore.ts      # 뷰 모드, 선택된 연령, 선택된 작품 ID, 카메라 이동 타겟
│   ├── components/
│   │   ├── common/
│   │   │   ├── HeaderBar.tsx       # 뷰 전환 토글(3D / 2D), 연령 필터 탭, 도움말 버튼
│   │   │   └── ArtworkModal.tsx    # 작품 클릭 시 고해상도 이미지, 제작일, 아이 코멘트 상세 모달
│   │   ├── gallery3d/
│   │   │   ├── GalleryCanvas.tsx   # R3F Canvas, 조명, 하늘(Sky), 안개(Fog), 컨트롤러 래퍼
│   │   │   ├── VoxelWorld.tsx      # 마크 스타일 복셀 바닥, 벽, 천장, 연도별 포털/통로 생성기
│   │   │   ├── ArtworkFrame.tsx    # 평면 그림용 복셀 액자 및 작품 텍스처 매핑 컴포넌트
│   │   │   ├── SculpturePedestal.tsx # 입체 공작물용 전시 받침대 및 전면/스탠드 패널
│   │   │   ├── PlayerControls.tsx  # PC(WASD + 마우스 회전) & 모바일(가상 조이스틱/탭 이동)
│   │   │   └── MiniMapHUD.tsx      # 3D 뷰 우측 하단 미니맵 및 특정 작품으로 순간이동 리스트
│   │   └── gallery2d/
│   │       ├── ScrollGallery.tsx   # 연령별 섹션 구분, 카테고리 필터(전체/그림/만들기) 스크롤 뷰
│   │       └── ArtworkCard.tsx     # 썸네일 카드, 제작 나이 뱃지, 날짜, 요약 메모 표시
│   ├── types/
│   │   └── artwork.ts              # TypeScript 인터페이스 정의
│   ├── App.tsx
│   └── main.tsx
├── AGENT_GUIDE.md                  # Hermes Agent / Local LLM 전용 실행 규칙 및 CLI 사용 명세
├── SPEC.md                         # 본 프로젝트 명세서
├── package.json
├── vite.config.ts                  # base: '/zion-gallery/' 설정 포함
└── README.md
```

---

## 5. 데이터 스키마 명세 (`src/types/artwork.ts` & `artworks.json`)

작품의 성격(평면 그림 vs 입체 만들기)에 따라 3D 전시 형태가 달라지므로 `category`와 `aspectRatio`를 필수 필드로 관리합니다.

```typescript
export type ArtworkCategory = 'drawing' | 'craft' | 'clay' | 'digital';

export interface ArtworkItem {
  id: string;                  // 예: "age10-20261208-01"
  title: string;               // 작품 제목 (예: "불을 뿜는 숲속 드래곤")
  age: number;                 // 제작 당시 나이 기준 통일 (예: 10)
  grade?: string;              // 예: "초3" (선택)
  createdDate: string;         // ISO 날짜 "YYYY-MM-DD"
  category: ArtworkCategory;   // 'drawing'(벽면 액자) vs 'craft'/'clay'(중앙 진열대)
  imagePath: string;           // "/artworks/age-10/2026-12-08_dragon.webp"
  thumbPath: string;           // "/artworks/age-10/2026-12-08_dragon_thumb.webp"
  aspectRatio: number;         // 가로/세로 비율 (예: 1.333) - 3D 액자 비율 자동 계산용
  kidNote?: string;            // 아이가 직접 한 말 (예: "날개 그릴 때 제일 오래 걸렸어요")
  parentNote?: string;         // 부모 메모 (예: "미술학원 겨울 특강 첫 작품")
  featured?: boolean;          // 대표 작품 여부 (전시관 중앙 홀 또는 하이라이트 배지)
}
```

---

## 6. 핵심 기능 상세 설계

### 6.1. 3D 복셀 갤러리 (Minecraft 스타일 공간)

1. **공간 구조 및 연령별 동적 확장 설계:**
   * **중앙 로비 (Lobby):** 갤러리 진입 시 시작 지점. 환영 안내판(픽셀 폰트 표지판)과 연령별 전시관으로 향하는 게이트(10세 관, 11세 관...) 배치
   * **연령별 전시실 (Age Wing):**
     * 방의 길이(깊이)는 해당 연령(`age`)의 작품 수에 따라 **동적으로 확장되는 모듈형 복도/홀 구조**로 설계 (예: 작품 6점당 복도 1모듈 자동 연장)
     * **벽면 슬롯:** `category === 'drawing' | 'digital'` 작품은 좌·우 벽면 블록 위에 액자 프레임(`ArtworkFrame`) 형태로 자동 배치되며 `aspectRatio`에 맞춰 액자 가로·세로 비율 자동 조정
     * **중앙 진열대 슬롯:** `category === 'craft' | 'clay'` 입체 작품은 복도 중앙의 복셀 받침대(`SculpturePedestal`) 위에 스탠드 패널 형태로 배치
2. **복셀 비주얼 스타일 및 렌더링 최적화:**
   * `InstancedMesh`를 활용해 바닥(잔디/참나무 판자/석재 타일), 기둥, 천장 유리창, 횃불/랜턴 조명을 렌더링하여 **모바일 기기에서도 60fps 유지**
   * 픽셀 아트 감성의 저해상도(16x16 또는 32x32) 텍스처에 `NearestFilter`를 적용해 선명한 마인크래프트 특유의 질감 구현
   * 뷰포트 거리 기반 텍스처 지연 로딩(Lazy Loading)으로 작품 수가 수백 점으로 늘어나도 초기 로딩 속도 보장
3. **사용자 조작(Navigation) — 아이와 가족 모두를 위한 하이브리드 컨트롤:**
   * **PC 모드:**
     * `W, A, S, D` 또는 방향키로 이동, 마우스 드래그(또는 클릭 시 시점 회전)로 둘러보기
     * 작품에 가까이 다가가면 하단에 `[클릭하여 자세히 보기]` 툴팁 표시
   * **모바일/태블릿 및 초보자 모드:**
     * 화면 좌측 하단 터치 가상 조이스틱 + 우측 화면 스와이프 시점 회전
     * **작품 텔레포트(빠른 이동):** 3D 조작이 어려운 가족(조부모님 등)을 위해 상단/우측 드롭다운 목록에서 작품을 선택하면 해당 작품 정면으로 카메라가 부드럽게(`lerp`) 순간이동하는 기능 필수 탑재

### 6.2. 2D 스크롤 갤러리 (간편 감상 뷰)

* **연령별 타임라인 내비게이션:** 상단 고정 탭 (`전체` | `10세 (2026)` | `11세 (2027)` ...)
* **필터 및 정렬:** 카테고리 필터 (`전체`, `그림`, `만들기`), 정렬 (`최신순`, `오래된순`, `대표작만`)
* **메이슨리(Masonry) 그리드:** 가로형·세로형 작품 사진이 잘리지 않고 원본 비율 그대로 배치되는 반응형 카드 레이아웃
* **원클릭 3D 위치 이동:** 2D 카드 상세 모달 내에 **[3D 전시관에서 이 위치로 가기]** 버튼을 제공하여, 2D로 구경하다가 특정 작품이 걸린 3D 공간으로 즉시 점프 가능

### 6.3. 상세 감상 모달 (`ArtworkModal`)

* 3D 뷰에서 작품을 클릭하거나 2D 뷰에서 카드를 클릭하면 공통 모달 오픈
* 고해상도 WebP 이미지 확대/축소(Pinch/Wheel Zoom) 지원
* 제작 날짜, 당시 나이, 카테고리 뱃지, **아이의 한마디(`kidNote`)**, **부모의 기록(`parentNote`)** 표시
* 좌/우 화살표로 이전·다음 작품 연속 감상 지원

---

## 7. Telegram + Hermes Agent + Local LLM 운영 워크플로우 (`AGENT_GUIDE.md`)

모바일 메신저(Telegram)를 통해 언제 어디서든 작품을 등록하거나 UI/기능 수정을 요청할 수 있는 파이프라인입니다.

### 7.1. CLI 등록 스크립트 (`scripts/add-artwork.mjs`) 명세
Hermes Agent가 호출할 표준 CLI 인터페이스입니다.

```bash
node scripts/add-artwork.mjs \
  --input "/path/to/telegram_photo.jpg" \
  --age 10 \
  --date "2026-12-08" \
  --category "drawing" \
  --title "불을 뿜는 숲속 드래곤" \
  --kid-note "날개 그릴 때 제일 오래 걸렸어요" \
  --parent-note "미술학원 겨울 특강 작품" \
  --featured false
```

* **스크립트 내부 동작:**
  1. 입력 이미지에서 EXIF 회전 보정(`.rotate()`) 수행
  2. 원본을 `raw-artworks/age-{age}/{date}_{slug}.jpg`로 아카이빙
  3. 전시용 WebP(`max 1600px`, quality 85) -> `public/artworks/age-{age}/{date}_{slug}.webp` 생성
  4. 썸네일 WebP(`max 480px`, quality 80) -> `public/artworks/age-{age}/{date}_{slug}_thumb.webp` 생성
  5. 출력 이미지의 `width / height`를 계산하여 `aspectRatio` 산출
  6. `src/data/artworks.json`을 파싱해 중복 없는 `id` 발급 후 새 엔트리 추가 및 포맷팅 저장

### 7.2. Telegram 메시지 입력 포맷 및 에이전트 처리 흐름

* **시나리오 A: 새 작품 등록**
  * **사용자 (Telegram):** 사진 첨부 + 캡션 입력
    > `작품등록 | 10살 | 그림 | 숲속 드래곤 | 아이: 날개 그릴 때 제일 오래 걸렸어요 | 부모: 학원 특강 첫 작품`
  * **Hermes Agent + Local LLM 처리:**
    1. 첨부 이미지 로컬 임시 경로에 다운로드
    2. 캡션에서 `age`, `category`, `title`, `kidNote`, `parentNote` 추출 (누락된 날짜는 오늘 날짜 기본값 적용, 카테고리 한글 `그림`/`만들기`/`클레이`를 `drawing`/`craft`/`clay`로 매핑)
    3. 텍스트 내 아이 실명·학교명·학원명 등 민감 개인정보 포함 여부 필터링
    4. `node scripts/add-artwork.mjs ...` 실행
    5. `npm run build` 실행하여 빌드 성공 여부 검증
    6. `git add public/artworks src/data/artworks.json && git commit -m "feat(artwork): add {title} (age {age})" && git push origin main`
    7. Telegram으로 *"등록 및 배포가 시작되었습니다! 약 1분 뒤 갤러리에서 확인할 수 있어요."* 회신

* **시나리오 B: 갤러리 코드/디자인 수정 요청**
  * **사용자 (Telegram):**
    > `갤러리수정 | 3D 전시장 바닥을 나무 판자 대신 밝은 석재 타일로 바꿔주고, 조명 조금 더 밝게 해줘`
  * **Hermes Agent + Local LLM 처리:**
    1. `AGENT_GUIDE.md` 및 관련 컴포넌트(`VoxelWorld.tsx`, `GalleryCanvas.tsx`) 컨텍스트 로드
    2. 코드 수정 후 `npm run build` 실행 (실패 시 에러 로그 기반 자동 재수정 최대 2회)
    3. `git commit` 및 `git push` 후 변경 요약 Telegram 회신

---

## 8. 보안 및 프라이버시 체크리스트

* **개인정보 비식별화:** GitHub Pages 공개 배포를 전제로 하므로 작품 사진 내 이름표·학원 스티커 노출 최소화 및 메타데이터에 실명/학교/학원명 배제
* **검색 엔진 노출 차단:**
  * `index.html`에 `<meta name="robots" content="noindex, nofollow" />` 삽입
  * `public/robots.txt`에 `User-agent: *` / `Disallow: /` 설정 포함
* **에이전트 안전장치:** Hermes Agent 실행 권한을 `zion-gallery` 리포지토리 디렉토리 내부로 제한하고, `.env` 등 민감 파일 커밋 방지용 `.gitignore` 엄격 적용

---

## 9. 단계별 개발 로드맵 (Implementation Phases)

* **Phase 1: 프로젝트 스캐폴딩 및 CLI 파이프라인 구축**
  * Vite + React + TypeScript + Tailwind CSS 초기 설정 (`vite.config.ts`에 `base: '/zion-gallery/'` 반영)
  * `sharp` 기반 `scripts/add-artwork.mjs` 작성 및 더미/샘플 작품 4~6점 등록 테스트
  * `AGENT_GUIDE.md` 작성
* **Phase 2: 2D 스크롤 갤러리 및 공통 상세 모달 구현**
  * 연령별 탭, 카테고리 필터, 메이슨리 그리드, 고해상도 상세 모달(`ArtworkModal`) 완성
* **Phase 3: 3D 복셀 전시관(MVP) 구현**
  * R3F 캔버스, 복셀 바닥/벽 동적 모듈 생성기(`VoxelWorld`), 작품 데이터 기반 자동 액자/진열대 배치(`ArtworkFrame`, `SculpturePedestal`)
  * PC(WASD+마우스) 및 모바일 터치 이동, 작품 클릭 모달 연동
* **Phase 4: 편의 기능 고도화 및 배포/에이전트 연동**
  * 미니맵 HUD 및 '특정 작품으로 순간이동' 텔레포트 UI 구현
  * 2D 모달 ↔ 3D 위치 점프 연동
  * `.github/workflows/deploy.yml` 작성 및 GitHub Pages 배포 검증
  * Hermes Agent Telegram 스킬/워크플로우 연결 및 실전 테스트