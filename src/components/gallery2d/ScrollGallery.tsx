import { useGalleryStore } from '../../store/useGalleryStore';
import { sortedArtworks, agesInGallery } from '../../lib/artworks';
import type { CategoryGroup } from '../../types/artwork';
import { ArtworkCard } from './ArtworkCard';

const CATEGORY_OPTIONS: { value: CategoryGroup; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'drawing', label: '그림' },
  { value: 'craft', label: '만들기' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: '최신순' },
  { value: 'oldest', label: '오래된순' },
  { value: 'featured', label: '대표작만' },
] as const;

/** 2D 스크롤 갤러리: 연령별 타임라인 + 카테고리 필터 + 메이슨리 그리드 */
export function ScrollGallery() {
  const ageFilter = useGalleryStore((s) => s.ageFilter);
  const categoryFilter = useGalleryStore((s) => s.categoryFilter);
  const sort = useGalleryStore((s) => s.sort);
  const setCategoryFilter = useGalleryStore((s) => s.setCategoryFilter);
  const setSort = useGalleryStore((s) => s.setSort);
  const openArtwork = useGalleryStore((s) => s.openArtwork);

  const list = sortedArtworks(sort, ageFilter, categoryFilter);
  const ages = agesInGallery();

  const sections =
    ageFilter === 'all'
      ? ages
          .map((age) => ({ age, items: list.filter((a) => a.age === age) }))
          .filter((sec) => sec.items.length > 0)
      : [{ age: ageFilter as number, items: list }];

  return (
    <div className="h-full overflow-y-auto bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-6">
        {/* 필터 바 */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="flex overflow-hidden rounded-lg border border-slate-700">
            {CATEGORY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setCategoryFilter(opt.value)}
                className={`px-3 py-1.5 text-sm ${
                  categoryFilter === opt.value
                    ? 'bg-sky-600 font-semibold text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-400">
            정렬
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as (typeof SORT_OPTIONS)[number]['value'])}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-sm text-slate-200"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <span className="ml-auto text-sm text-slate-500">총 {list.length}점</span>
        </div>

        {/* 연령별 섹션 */}
        {sections.map((sec) => (
          <section key={sec.age} className="mb-10">
            <h2 className="mb-4 flex items-baseline gap-2 border-b border-slate-800 pb-2 text-lg font-bold text-slate-100">
              {sec.age}세 타임라인
              <span className="text-sm font-normal text-slate-500">{sec.items.length}점</span>
            </h2>
            <div className="columns-2 gap-4 md:columns-3 lg:columns-4">
              {sec.items.map((artwork) => (
                <ArtworkCard key={artwork.id} artwork={artwork} onClick={() => openArtwork(artwork.id)} />
              ))}
            </div>
          </section>
        ))}

        {sections.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-700 p-12 text-center text-slate-400">
            <p className="mb-2 text-lg">아직 등록된 작품이 없어요</p>
            <p className="text-sm">
              Telegram으로 작품 사진과 메모를 보내면 갤러리에 자동으로 등록됩니다!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}