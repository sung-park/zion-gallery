/**
 * 연령별(10세, 11세...) 3D 전시관 방 규격 및 슬롯 규칙.
 *
 * 복도(통로)는 로비 게이트를 기준으로 +x 방향(로컬 좌표)으로 뻗어 나가며,
 * 작품 수에 따라 길이가 동적으로 확장된다.
 */
export interface RoomSpec {
  /** 복도 너비(바닥 타일 수, 좌우 벽 내부 거리) */
  corridorWidth: number;
  /** 벽면 액자 슬롯 간격(모듈 단위) */
  wallSpacing: number;
  /** 첫 벽면 슬롯까지의 거리 */
  firstSlotX: number;
  /** 중앙 진열대 간격 */
  craftSpacing: number;
  /** 첫 진열대까지의 거리 */
  firstCraftX: number;
  /** 복도 최소 길이 */
  minLength: number;
  /** 작품 N점당 복도 모듈 연장 수 (문서화용 기준값) */
  modulesPerWork: number;
}

export const ROOM_DEFAULT: RoomSpec = {
  corridorWidth: 7,
  wallSpacing: 5,
  firstSlotX: 6,
  craftSpacing: 7,
  firstCraftX: 9,
  minLength: 16,
  modulesPerWork: 6,
};

/** 연령별 커스텀 규격이 필요하면 여기에 추가 (미지정 연령은 ROOM_DEFAULT 사용) */
export const ROOMS: Record<number, Partial<RoomSpec>> = {
  10: {},
  11: {},
};

export function roomFor(age: number): RoomSpec {
  return { ...ROOM_DEFAULT, ...(ROOMS[age] ?? {}) };
}

/** 로비 광장 반지름(타일 기준) */
export const LOBBY_HALF = 8;

/** 복도 벽 두께/높이 등 공용 상수 */
export const WALL_HEIGHT = 3;
export const WALL_THICKNESS = 1;