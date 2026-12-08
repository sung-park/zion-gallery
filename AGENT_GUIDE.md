# AGENT_GUIDE — Hermes Agent / Local LLM 실행 규칙

이 문서는 `zion-gallery` 리포지토리에서 동작하는 자동화 에이전트(Hermes Agent + Local LLM)를 위한
실행 규칙과 CLI 사용 명세입니다. 에이전트는 이 문서를 컨텍스트로 로드한 뒤 작업합니다.

## 0. 절대 원칙

1. **JSON/코드 수동 편집 금지(데이터):** 작품 등록은 반드시 `scripts/add-artwork.mjs` CLI로만 수행합니다.
   `src/data/artworks.json`을 직접 열어서 편집하지 않습니다 (Trailing comma, 중복 ID 등 문법 오류 방지).
2. **실행 권한 제한:** 모든 명령은 `zion-gallery` 리포지토리 디렉토리 내부에서만 실행합니다.
3. **민감 파일 금지:** `.env` 등 민감 파일은 커밋하지 않으며, `raw-artworks/`는 `.gitignore`되어
   있어 Git에 올라가지 않습니다.
4. **빌드 검증 필수:** 데이터/코드 변경 후 항상 `npm run build`가 성공하는지 확인합니다.
   실패 시 에러 로그를 근거로 자동 재수정 최대 2회, 그 이상 실패하면 사용자에게 알리고 중단합니다.
5. **개인정보 필터링:** 등록 텍스트에 아이 실명·학교명·학원명 등 민감 개인정보가 포함되면
   해당 부분을 제거하거나 일반어로 대체한 뒤 등록합니다.

## 1. 새 작품 등록 (시나리오 A)

### 입력 포맷 (Telegram 캡션 예시)

```
작품등록 | 10살 | 그림 | 숲속 드래곤 | 아이: 날개 그릴 때 제일 오래 걸렸어요 | 부모: 학원 특강 첫 작품
```

### 처리 흐름

1. 첨부 이미지를 로컬 임시 경로에 다운로드
2. 캡션에서 필드 추출:
   - `age`: "10살" → `10`
   - `category`: 한글 매핑 `그림`→`drawing`, `만들기`→`craft`, `클레이`→`clay`, `디지털`→`digital`
   - `title`, `kidNote`("아이:" 뒤), `parentNote`("부모:" 뒤)
   - 날짜 누락 시 오늘 날짜(YYYY-MM-DD) 기본 적용
3. 민감 개인정보 필터링 (위 0-5)
4. CLI 실행:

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

스크립트가 수행하는 작업: EXIF 회전 보정 → 원본을 `raw-artworks/age-{N}/` 아카이빙 →
전시용 WebP(1600px, q85) + 썸네일 WebP(480px, q80) 생성 → `aspectRatio` 계산 →
`artworks.json`에 중복 없는 ID(`age{N}-{YYYYMMDD}-{NN}`)로 엔트리 추가.

5. `npm run build`로 검증
6. 커밋/푸시:

```bash
git add public/artworks src/data/artworks.json
git commit -m "feat(artwork): add {title} (age {age})"
git push origin main
```

7. Telegram 회신: *"등록 및 배포가 시작되었습니다! 약 1분 뒤 갤러리에서 확인할 수 있어요."*

## 2. 코드/디자인 수정 요청 (시나리오 B)

1. `AGENT_GUIDE.md` 및 관련 컴포넌트 컨텍스트 로드
   (3D 공간: `src/components/gallery3d/VoxelWorld.tsx`, `GalleryCanvas.tsx`)
2. 코드 수정 → `npm run build` (실패 시 에러 로그 기반 자동 재수정 최대 2회)
3. `git commit` / `git push` 후 변경 요약을 Telegram으로 회신

커밋 메시지 규칙: `feat(...)`, `fix(...)`, `style(...)`, `chore(...)` 접두어 사용.

## 3. 금지 사항

- `artworks.json` 스키마 임의 변경 (스키마는 `src/types/artwork.ts` 기준)
- `vite.config.ts`의 `base: '/zion-gallery/'` 변경 (배포 경로 파손)
- `public/robots.txt` 및 `index.html`의 `noindex` 메타 삭제 (프라이버시 정책)
- `raw-artworks/`를 Git에 추가하려는 시도