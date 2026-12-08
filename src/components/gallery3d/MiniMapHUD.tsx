import { useEffect, useMemo, useRef } from 'react';
import { computeWings } from '../../lib/layout';
import { artworks } from '../../lib/artworks';
import { playerState } from '../../lib/playerInput';
import { useGalleryStore } from '../../store/useGalleryStore';
import { LOBBY_HALF } from '../../data/rooms.config';

const MAP_SIZE = 148;

/**
 * 3D 뷰 우측 하단 미니맵 + 작품 선택 순간이동(텔레포트) 리스트.
 * 3D 조작이 어려운 가족(조부모님 등)을 위한 빠른 이동 UI.
 */
export function MiniMapHUD() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wings = useMemo(() => computeWings(artworks), []);
  const radius = useMemo(() => {
    const maxLen = wings.reduce((m, w) => Math.max(m, w.length), 0);
    return LOBBY_HALF + maxLen + 6;
  }, [wings]);

  // 미니맵 rAF 루프: 플레이어 위치/시야 매 프레임 갱신
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const s = MAP_SIZE / (radius * 2 + 4);
    const cx = MAP_SIZE / 2;
    const cy = MAP_SIZE / 2;
    const wx = (x: number) => cx + x * s;
    const wz = (z: number) => cy + z * s;

    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, MAP_SIZE, MAP_SIZE);

      // 로비
      ctx.fillStyle = '#475569';
      const lobby = (LOBBY_HALF * 2 + 1) * s;
      ctx.fillRect(cx - lobby / 2, cy - lobby / 2, lobby, lobby);

      // 전시실 복도
      for (const w of wings) {
        ctx.save();
        ctx.translate(wx(w.origin[0]), wz(w.origin[2]));
        ctx.rotate(-w.angle);
        ctx.fillStyle = '#7c5a36';
        ctx.fillRect(0, (-w.spec.corridorWidth / 2) * s, w.length * s, w.spec.corridorWidth * s);
        ctx.restore();
      }

      // 작품 포인트
      for (const w of wings) {
        for (const slot of w.slots) {
          ctx.fillStyle = slot.kind === 'wall' ? '#38bdf8' : '#fbbf24';
          ctx.beginPath();
          ctx.arc(wx(slot.position[0]), wz(slot.position[2]), 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 플레이어(시야 방향 삼각형)
      const px = wx(playerState.x);
      const pz = wz(playerState.z);
      const facing = Math.atan2(-Math.cos(playerState.yaw), -Math.sin(playerState.yaw));
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(facing);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-4, -4);
      ctx.lineTo(-4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [wings, radius]);

  const teleportTo = useGalleryStore((s) => s.setTeleport);
  const setViewMode = useGalleryStore((s) => s.setViewMode);

  const goLobby = () => {
    teleportTo({ position: [0, 1.7, 6], lookAt: [0, 1.6, -3] });
    setViewMode('3d');
  };

  return (
    <div className="absolute bottom-4 right-4 z-10 flex flex-col items-end gap-2">
      <canvas
        ref={canvasRef}
        width={MAP_SIZE}
        height={MAP_SIZE}
        className="rounded-lg border border-slate-600/60 bg-slate-900/80 shadow-lg"
      />
      <details className="rounded-lg border border-slate-600/60 bg-slate-900/85 text-sm shadow-lg">
        <summary className="cursor-pointer select-none px-3 py-2 text-slate-100">
          작품으로 순간이동
        </summary>
        <div className="max-h-56 w-56 overflow-y-auto border-t border-slate-700 p-2">
          <button
            type="button"
            onClick={goLobby}
            className="mb-1 w-full rounded bg-slate-700 px-2 py-1.5 text-left text-slate-100 hover:bg-slate-600"
          >
            로비로 돌아가기
          </button>
          {wings.map((w) => (
            <div key={w.age} className="mt-1">
              <div className="px-1 py-0.5 text-xs font-semibold text-slate-400">{w.age}세 관</div>
              {w.slots.map((slot) => (
                <button
                  key={slot.artwork.id}
                  type="button"
                  onClick={() => {
                    setViewMode('3d');
                    teleportTo({ position: slot.viewPoint, lookAt: slot.lookAt });
                  }}
                  className="w-full truncate rounded px-2 py-1 text-left text-slate-200 hover:bg-slate-700"
                >
                  {slot.artwork.title}
                </button>
              ))}
            </div>
          ))}
          {wings.length === 0 && (
            <div className="px-2 py-1 text-slate-400">등록된 작품이 없어요</div>
          )}
        </div>
      </details>
    </div>
  );
}