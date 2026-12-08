import { useCallback, useEffect, useRef, useState } from 'react';
import { timelineArtworks, assetUrl, artworks } from '../../lib/artworks';
import { CATEGORY_LABEL } from '../../types/artwork';
import { findSlot } from '../../lib/layout';
import { useGalleryStore } from '../../store/useGalleryStore';

const MIN_SCALE = 1;
const MAX_SCALE = 5;

/** 공통 작품 상세 모달: 3D/2D 뷰 어디서 열려도 동일 */
export function ArtworkModal() {
  const selectedId = useGalleryStore((s) => s.selectedId);
  const closeArtwork = useGalleryStore((s) => s.closeArtwork);
  const setViewMode = useGalleryStore((s) => s.setViewMode);
  const setTeleport = useGalleryStore((s) => s.setTeleport);
  const openArtwork = useGalleryStore((s) => s.openArtwork);

  const artwork = timelineArtworks.find((a) => a.id === selectedId);

  // 줌/팬 상태
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const imgBoxRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDist = useRef(0);

  // 작품이 바뀌면 줌 초기화
  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [selectedId]);

  // ESC로 닫기 + 좌우 화살표 탐색
  useEffect(() => {
    if (!artwork) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeArtwork();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artwork?.id]);

  // wheel 줌 (passive:false 로 기본 스크롤 차단)
  useEffect(() => {
    const el = imgBoxRef.current;
    if (!el || !artwork) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setScale((s) => clampScale(s * (e.deltaY < 0 ? 1.15 : 0.87)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [artwork]);

  const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

  const step = useCallback(
    (dir: number) => {
      if (!artwork) return;
      const idx = timelineArtworks.findIndex((a) => a.id === artwork.id);
      const next = timelineArtworks[(idx + dir + timelineArtworks.length) % timelineArtworks.length];
      if (next) openArtwork(next.id);
    },
    [artwork, openArtwork],
  );

  if (!artwork) return null;

  const slot = findSlot(artworks, artwork.id);

  const goTo3d = () => {
    if (!slot) return;
    closeArtwork();
    setViewMode('3d');
    setTeleport({ position: slot.viewPoint, lookAt: slot.lookAt });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };

    if (pointers.current.size === 2) {
      pointers.current.set(e.pointerId, cur);
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist.current > 0) {
        setScale((s) => clampScale(s * (dist / pinchDist.current)));
      }
      pinchDist.current = dist;
    } else if (pointers.current.size === 1 && scale > 1) {
      setOffset((o) => ({ x: o.x + (cur.x - prev.x), y: o.y + (cur.y - prev.y) }));
      pointers.current.set(e.pointerId, cur);
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    pinchDist.current = 0;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-6" role="dialog" aria-modal="true">
      <div className="relative flex h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-slate-900 shadow-2xl lg:flex-row">
        {/* 이미지 영역 */}
        <div
          ref={imgBoxRef}
          className="relative min-h-0 flex-1 touch-none overflow-hidden bg-slate-950"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <img
            src={assetUrl(artwork.imagePath)}
            alt={artwork.title}
            draggable={false}
            className="absolute left-1/2 top-1/2 max-h-full max-w-none select-none object-contain"
            style={{
              transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) scale(${scale})`,
              transformOrigin: 'center center',
            }}
          />
          {scale > 1 && (
            <div className="pointer-events-none absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-xs text-slate-300">
              드래그로 이동 · 휠/핀치로 축소
            </div>
          )}

          {/* 좌우 화살표 */}
          <button
            type="button"
            aria-label="이전 작품"
            onClick={() => step(-1)}
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 px-3 py-2 text-xl text-white hover:bg-black/70"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="다음 작품"
            onClick={() => step(1)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 px-3 py-2 text-xl text-white hover:bg-black/70"
          >
            ›
          </button>
        </div>

        {/* 정보 패널 */}
        <div className="max-h-[45%] shrink-0 overflow-y-auto border-t border-slate-700 p-5 lg:max-h-none lg:w-80 lg:border-l lg:border-t-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
              {artwork.age}세
            </span>
            <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
              {CATEGORY_LABEL[artwork.category]}
            </span>
            {artwork.grade && (
              <span className="rounded-full bg-slate-700 px-2.5 py-0.5 text-xs text-slate-300">{artwork.grade}</span>
            )}
            {artwork.featured && (
              <span className="rounded-full bg-yellow-500/20 px-2.5 py-0.5 text-xs font-semibold text-yellow-300">
                ★ 대표작
              </span>
            )}
          </div>

          <h2 className="mb-1 text-xl font-bold text-slate-100">{artwork.title}</h2>
          <p className="mb-4 text-sm text-slate-400">{artwork.createdDate}</p>

          {artwork.kidNote && (
            <div className="mb-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
              <div className="mb-1 text-xs font-semibold text-emerald-300">아이의 한마디</div>
              <p className="text-sm text-emerald-100">"{artwork.kidNote}"</p>
            </div>
          )}

          {artwork.parentNote && (
            <div className="mb-4 rounded-xl border border-slate-600 bg-slate-800/60 p-3">
              <div className="mb-1 text-xs font-semibold text-slate-400">부모의 기록</div>
              <p className="text-sm text-slate-300">{artwork.parentNote}</p>
            </div>
          )}

          {slot && (
            <button
              type="button"
              onClick={goTo3d}
              className="mb-2 w-full rounded-lg bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-500"
            >
              3D 전시관에서 이 위치로 가기
            </button>
          )}
          <button
            type="button"
            onClick={closeArtwork}
            className="w-full rounded-lg border border-slate-600 bg-slate-800 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
          >
            닫기
          </button>
        </div>

        {/* 닫기(X) */}
        <button
          type="button"
          aria-label="닫기"
          onClick={closeArtwork}
          className="absolute right-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-lg text-white hover:bg-black/70"
        >
          ×
        </button>
      </div>
    </div>
  );
}