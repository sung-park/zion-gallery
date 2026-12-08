# Zion Gallery

10세 아이가 학원 및 일상에서 제작한 평면 그림·입체 만들기 작품을 연령별로 디지털 아카이빙하고,
가족이 웹 브라우저(PC/모바일)로 감상할 수 있는 **듀얼 뷰 정적 웹 애플리케이션**입니다.

- **View A — 3D 복셀 전시관:** 마인크래프트 스타일 복셀 공간에 작품이 액자/진열대로 자동 배치
- **View B — 2D 스크롤 갤러리:** 연령별 타임라인 + 메이슨리 그리드 + 라이트박스 상세 뷰
- **Zero-Backend:** 정적 에셋 + JSON 메타데이터만으로 동작, GitHub Pages 배포
- **Mobile-to-Git 자동화:** Telegram 전송 → Hermes Agent + Local LLM → CLI 등록 → 빌드 검증 → git push

상세 명세는 [`docs/zion_gallery.md`](docs/zion_gallery.md), 에이전트 운영 규칙은
[`AGENT_GUIDE.md`](AGENT_GUIDE.md)를 참고하세요.

## 시작하기

```bash
npm install
npm run dev        # 로컬 개발 서버
```

## 작품 등록 (CLI)

```bash
node scripts/add-artwork.mjs \
  --input "/path/to/photo.jpg" \
  --age 10 \
  --category drawing \
  --title "불을 뿜는 숲속 드래곤" \
  --kid-note "날개 그릴 때 제일 오래 걸렸어요"
```

- 전시용 WebP(최대 1600px) + 썸네일 WebP(480px)를 자동 생성해 `public/artworks/`에 두고,
  `src/data/artworks.json`(단일 진실 공급원)에 메타데이터를 추가합니다.
- 원본 사진은 `raw-artworks/age-{N}/`에 아카이빙되며 Git에는 포함되지 않습니다.
- 원본 일괄 재생성: `npm run rebuild-images`

## 배포

`main` 브랜치에 푸시하면 GitHub Actions(`.github/workflows/deploy.yml`)가
빌드 검증 후 GitHub Pages에 자동 배포합니다.
`vite.config.ts`의 `base: '/zion-gallery/'`가 프로젝트 사이트 경로를 처리합니다.

## 프로젝트 구조

```
scripts/            # 작품 등록/재생성 CLI (에이전트가 호출하는 검증된 인터페이스)
src/data/           # artworks.json(SSOT) + rooms.config.ts(전시관 규격)
src/store/          # Zustand 전역 상태 (뷰 모드, 필터, 텔레포트)
src/components/     # common / gallery3d / gallery2d 컴포넌트
public/artworks/    # 웹 최적화 WebP (Git 포함)
raw-artworks/       # 원본 사진 보관소 (Git 제외)
docs/               # 프로젝트 명세 문서
```