import type { ArtworkItem } from '../../types/artwork';
import { CATEGORY_LABEL } from '../../types/artwork';
import { assetUrl } from '../../lib/artworks';

/** 메이슨리 그리드용 썸네일 카드 */
export function ArtworkCard({ artwork, onClick }: { artwork: ArtworkItem; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-4 block w-full break-inside-avoid overflow-hidden rounded-xl border border-slate-700/60 bg-slate-800/60 text-left transition hover:border-sky-500/60 hover:shadow-lg hover:shadow-sky-900/30"
    >
      <div className="relative w-full overflow-hidden bg-slate-900" style={{ aspectRatio: String(artwork.aspectRatio) }}>
        <img
          src={assetUrl(artwork.thumbPath)}
          alt={artwork.title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {artwork.featured && (
          <span className="absolute right-2 top-2 rounded-full bg-yellow-500/90 px-2 py-0.5 text-xs font-bold text-slate-900">
            ★
          </span>
        )}
        <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">
          {artwork.age}세
        </span>
      </div>
      <div className="p-3">
        <div className="mb-1 flex items-center gap-2">
          <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-sky-300">
            {CATEGORY_LABEL[artwork.category]}
          </span>
          <span className="text-xs text-slate-400">{artwork.createdDate}</span>
        </div>
        <h3 className="mb-1 truncate font-semibold text-slate-100">{artwork.title}</h3>
        {artwork.kidNote && (
          <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">{artwork.kidNote}</p>
        )}
      </div>
    </button>
  );
}