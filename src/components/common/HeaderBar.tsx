import { useGalleryStore } from '../../store/useGalleryStore';
import { agesInGallery, countByAge, artworks } from '../../lib/artworks';
import { wingEntrance } from '../../lib/layout';

/** 상단 바: 뷰 전환 토글(3D/2D), 연령 필터 탭, 도움말 버튼 */
export function HeaderBar() {
  const viewMode = useGalleryStore((s) => s.viewMode);
  const ageFilter = useGalleryStore((s) => s.ageFilter);
  const setViewMode = useGalleryStore((s) => s.setViewMode);
  const setAgeFilter = useGalleryStore((s) => s.setAgeFilter);
  const setHelpOpen = useGalleryStore((s) => s.setHelpOpen);

  const ages = agesInGallery();

  const onAgeClick = (age: number | 'all') => {
    setAgeFilter(age);
    // 3D 뷰에서 연령 탭을 누르면 해당 전시관 입구로 순간이동
    if (viewMode === '3d' && age !== 'all') {
      const entrance = wingEntrance(artworks, age);
      if (entrance) useGalleryStore.getState().setTeleport(entrance);
    }
  };

  return (
    <header className="fixed inset-x-0 top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-700/60 bg-slate-900/95 px-3 backdrop-blur">
      <h1 className="shrink-0 text-base font-bold text-slate-100 sm:text-lg">
        Zion Gallery
      </h1>

      {/* 연령 필터 탭 */}
      <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
        <AgeTab active={ageFilter === 'all'} onClick={() => onAgeClick('all')} label="전체" />
        {ages.map((age) => (
          <AgeTab
            key={age}
            active={ageFilter === age}
            onClick={() => onAgeClick(age)}
            label={`${age}세`}
            badge={countByAge(age)}
          />
        ))}
      </nav>

      {/* 뷰 전환 토글 */}
      <div className="flex shrink-0 overflow-hidden rounded-lg border border-slate-600">
        <button
          type="button"
          onClick={() => setViewMode('3d')}
          className={`px-3 py-1.5 text-sm font-semibold ${
            viewMode === '3d' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          3D
        </button>
        <button
          type="button"
          onClick={() => setViewMode('2d')}
          className={`px-3 py-1.5 text-sm font-semibold ${
            viewMode === '2d' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          2D
        </button>
      </div>

      {/* 도움말 */}
      <button
        type="button"
        onClick={() => setHelpOpen(true)}
        aria-label="도움말"
        className="shrink-0 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1.5 text-sm font-bold text-slate-200 hover:bg-slate-700"
      >
        ?
      </button>
    </header>
  );
}

function AgeTab({
  active,
  onClick,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  badge?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full px-3 py-1 text-sm ${
        active
          ? 'bg-amber-500 font-semibold text-slate-900'
          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
      }`}
    >
      {label}
      {badge !== undefined && <span className="ml-1 text-xs opacity-70">{badge}</span>}
    </button>
  );
}

/** 조작 방법 도움말 오버레이 */
export function HelpOverlay() {
  const setHelpOpen = useGalleryStore((s) => s.setHelpOpen);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
      onClick={() => setHelpOpen(false)}
    >
      <div
        className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-600 bg-slate-900 p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-lg font-bold">조작 방법 안내</h2>

        <section className="mb-4">
          <h3 className="mb-1 font-semibold text-sky-400">PC</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
            <li>W A S D 또는 방향키: 이동</li>
            <li>마우스 드래그: 시점 회전</li>
            <li>작품 클릭: 상세 보기</li>
            <li>작품에 가까이 가면 하단에 안내가 표시돼요</li>
          </ul>
        </section>

        <section className="mb-4">
          <h3 className="mb-1 font-semibold text-sky-400">모바일 / 태블릿</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
            <li>좌측 하단 조이스틱: 이동</li>
            <li>화면 드래그: 시점 회전</li>
            <li>작품 탭: 상세 보기</li>
          </ul>
        </section>

        <section className="mb-4">
          <h3 className="mb-1 font-semibold text-sky-400">빠른 이동 (누구나 쉬움)</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
            <li>우측 하단 [작품으로 순간이동] 목록에서 작품을 고르면 해당 작품 정면으로 이동해요</li>
            <li>상단 연령 탭을 누르면 해당 연령 전시관 입구로 이동해요</li>
            <li>2D 뷰 상세 화면의 [3D 전시관에서 이 위치로 가기] 도 사용 가능해요</li>
          </ul>
        </section>

        <button
          type="button"
          onClick={() => setHelpOpen(false)}
          className="w-full rounded-lg bg-sky-600 py-2 font-semibold text-white hover:bg-sky-500"
        >
          닫기
        </button>
      </div>
    </div>
  );
}