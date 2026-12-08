import { Suspense, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { VoxelWorld } from './VoxelWorld';
import { PlayerControls } from './PlayerControls';
import { MiniMapHUD } from './MiniMapHUD';
import { artworks } from '../../lib/artworks';
import { computeWings } from '../../lib/layout';
import { isTouchDevice, inputState } from '../../lib/playerInput';
import { useGalleryStore } from '../../store/useGalleryStore';

/** R3F 캔버스 + 조명/하늘/안개 + HUD 래퍼 */
export function GalleryCanvas() {
  const nearId = useGalleryStore((s) => s.nearId);
  const near = artworks.find((a) => a.id === nearId);

  return (
    <div className="relative h-full w-full touch-none">
      <Canvas
        camera={{ fov: 70, near: 0.1, far: 500, position: [0, 1.7, 6] }}
        dpr={[1, 2]}
        className="absolute inset-0"
      >
        <Sky sunPosition={[120, 60, -80]} turbidity={4} rayleigh={0.5} />
        <fog attach="fog" args={['#cfe4f7', 60, 240]} />
        <hemisphereLight args={['#bcd8f5', '#6a7f5a', 0.9]} />
        <directionalLight position={[40, 60, 25]} intensity={1.4} />
        <ambientLight intensity={0.25} />
        <Suspense fallback={null}>
          <VoxelWorld />
        </Suspense>
        <PlayerControls />
        <ProximityProbe />
      </Canvas>

      <MiniMapHUD />
      {isTouchDevice() && <JoystickOverlay />}

      {/* 근접 작품 툴팁 */}
      {near && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 z-10 -translate-x-1/2 rounded-full bg-black/70 px-4 py-2 text-sm text-white shadow-lg">
          [클릭하여 자세히 보기] {near.title}
        </div>
      )}
    </div>
  );
}

/** 플레이어 근거리(4.5m) 작품 감지 -> HUD 툴팁 상태 갱신 */
function ProximityProbe() {
  const acc = useRef(0);
  const wings = useMemo(() => computeWings(artworks), []);

  useFrame((state, delta) => {
    acc.current += delta;
    if (acc.current < 0.25) return;
    acc.current = 0;

    const p = state.camera.position;
    let best: string | null = null;
    let bestDist = 4.5;
    for (const wing of wings) {
      for (const slot of wing.slots) {
        const d = Math.hypot(slot.lookAt[0] - p.x, slot.lookAt[2] - p.z);
        if (d < bestDist) {
          bestDist = d;
          best = slot.artwork.id;
        }
      }
    }
    const store = useGalleryStore.getState();
    if (store.nearId !== best) store.setNearId(best);
  });

  return null;
}

/** 모바일 전용 터치 가상 조이스틱 (좌측 하단) */
function JoystickOverlay() {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeId = useRef<number | null>(null);
  const RADIUS = 44;

  const updateFromEvent = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS;
      dy = (dy / len) * RADIUS;
    }
    setKnob({ x: dx, y: dy });
    inputState.move = { x: dx / RADIUS, y: -dy / RADIUS };
  };

  const reset = () => {
    activeId.current = null;
    setKnob({ x: 0, y: 0 });
    inputState.move = { x: 0, y: 0 };
  };

  return (
    <div
      className="absolute bottom-6 left-6 z-10 h-28 w-28 touch-none rounded-full border-2 border-white/30 bg-white/10"
      onPointerDown={(e) => {
        activeId.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromEvent(e);
      }}
      onPointerMove={(e) => {
        if (activeId.current === e.pointerId) updateFromEvent(e);
      }}
      onPointerUp={reset}
      onPointerCancel={reset}
    >
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-white/50"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}