import type { ArtworkItem } from '../types/artwork';
import { DRAWING_CATEGORIES, CRAFT_CATEGORIES } from '../types/artwork';
import { LOBBY_HALF, WALL_HEIGHT, roomFor, type RoomSpec } from '../data/rooms.config';

/**
 * 작품 데이터를 기반으로 연령별 전시실(Wing)과 작품 슬롯의 3D 좌표를 계산한다.
 * VoxelWorld(렌더링), MiniMapHUD(미니맵), 순간이동(텔레포트)이 동일 계산을 공유한다.
 */

export interface Slot {
  artwork: ArtworkItem;
  /** 벽면 액자면 'wall', 중앙 진열대면 'pedestal' */
  kind: 'wall' | 'pedestal';
  /** 월드 좌표: 오브젝트 위치 */
  position: [number, number, number];
  /** 월드 좌표: 카메라 텔레포트 시작 지점 (작품 정면 약 2m) */
  viewPoint: [number, number, number];
  /** 월드 좌표: 시선 타겟 */
  lookAt: [number, number, number];
}

export interface Wing {
  age: number;
  /** 로비게이트 기준 전시실 입구(월드 좌표) */
  origin: [number, number, number];
  /** Y축 회전 라디안 (로컬 +x -> 월드 방향) */
  angle: number;
  /** 복도 길이 */
  length: number;
  spec: RoomSpec;
  slots: Slot[];
  /** 로비에서 입구까지의 방향 벡터 */
  dir: readonly [number, number];
}

/** 전시실 방향: +x, +z, -x, -z (로비 4면 게이트) */
const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

function byDate(a: ArtworkItem, b: ArtworkItem): number {
  return a.createdDate.localeCompare(b.createdDate);
}

/** 로컬 좌표(복도: +x 방향, 게이트가 x=0)를 월드 좌표로 변환 */
function toWorld(wing: { origin: [number, number, number]; angle: number }, local: [number, number, number]): [number, number, number] {
  const cos = Math.cos(wing.angle);
  const sin = Math.sin(wing.angle);
  const [lx, ly, lz] = local;
  return [wing.origin[0] + lx * cos + lz * sin, ly, wing.origin[2] - lx * sin + lz * cos];
}

export function computeWings(artworks: ArtworkItem[]): Wing[] {
  const ages = [...new Set(artworks.map((a) => a.age))].sort((a, b) => a - b);

  return ages.map((age, index) => {
    const dir = DIRS[index % DIRS.length];
    // Y회전 theta: 로컬 +x -> (cosθ, 0, -sinθ) = dir 이 되도록
    const angle = Math.atan2(-dir[1], dir[0]);
    const origin: [number, number, number] = [dir[0] * (LOBBY_HALF + 1), 0, dir[1] * (LOBBY_HALF + 1)];
    const spec = roomFor(age);

    const drawings = artworks
      .filter((a) => a.age === age && DRAWING_CATEGORIES.includes(a.category))
      .sort(byDate);
    const crafts = artworks
      .filter((a) => a.age === age && CRAFT_CATEGORIES.includes(a.category))
      .sort(byDate);

    const slots: Slot[] = [];

    // 벽면 액자 슬롯: 좌우 교대 배치, aspectRatio 와 무관하게 일정 간격
    drawings.forEach((artwork, i) => {
      const side = i % 2 === 0 ? -1 : 1; // 좌측 벽(-z) 우선
      const x = spec.firstSlotX + Math.floor(i / 2) * spec.wallSpacing;
      // 벽 내측 면(복도 쪽 면)에 정확히 맞춤 — 테가 벽 볼륨 속에 묻히지 않도록
      const z = side * (spec.corridorWidth / 2);
      const localPos: [number, number, number] = [x, 2.1, z];
      slots.push({
        artwork,
        kind: 'wall',
        position: toWorld({ origin, angle }, localPos),
        viewPoint: toWorld({ origin, angle }, [x, 2.0, side * (spec.corridorWidth / 2 - 2.2)]),
        lookAt: toWorld({ origin, angle }, [x, 2.1, z]),
      });
    });

    // 중앙 진열대 슬롯: 복도 중심선(z=0) 위, 게이트(-x)를 향함
    crafts.forEach((artwork, i) => {
      const x = spec.firstCraftX + i * spec.craftSpacing;
      const localPos: [number, number, number] = [x, 0, 0];
      slots.push({
        artwork,
        kind: 'pedestal',
        position: toWorld({ origin, angle }, localPos),
        viewPoint: toWorld({ origin, angle }, [x - 2.6, 1.7, 0]),
        lookAt: toWorld({ origin, angle }, [x, 1.6, 0]),
      });
    });

    // 복도 길이: 슬롯들이 모두 들어오도록 동적 확장
    const lastWallX = drawings.length ? spec.firstSlotX + Math.ceil(drawings.length / 2) * spec.wallSpacing : 0;
    const lastCraftX = crafts.length ? spec.firstCraftX + (crafts.length - 1) * spec.craftSpacing : 0;
    const length = Math.max(spec.minLength, lastWallX + 4, lastCraftX + 6);

    return { age, origin, angle, length, spec, slots, dir };
  });
}

/** 특정 작품의 슬롯 찾기 (2D 모달 -> 3D 점프 연동용) */
export function findSlot(artworks: ArtworkItem[], id: string): Slot | undefined {
  for (const wing of computeWings(artworks)) {
    const slot = wing.slots.find((s) => s.artwork.id === id);
    if (slot) return slot;
  }
  return undefined;
}

/** 연령별 전시실 입구(로비 게이트 앞) 지점 — 연령 탭 전환 시 사용 */
export function wingEntrance(artworks: ArtworkItem[], age: number): { position: [number, number, number]; lookAt: [number, number, number] } | null {
  const wing = computeWings(artworks).find((w) => w.age === age);
  if (!wing) return null;
  const [ox, , oz] = wing.origin;
  const [dx, dz] = wing.dir;
  return {
    position: [ox - dx * 2, 1.7, oz - dz * 2],
    lookAt: [ox + dx * 6, 1.6, oz + dz * 6],
  };
}

/** 플레이어 이동 범위 클램프 반경 */
export function worldRadius(artworks: ArtworkItem[]): number {
  const wings = computeWings(artworks);
  const maxLen = wings.reduce((m, w) => Math.max(m, w.length), 0);
  return LOBBY_HALF + maxLen + 6;
}

export { WALL_HEIGHT };