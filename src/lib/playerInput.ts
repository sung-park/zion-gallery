/**
 * 3D 플레이어 입력 공유 상태.
 * - 키보드: PlayerControls 가 직접 리스닝
 * - 모바일 가상 조이스틱: Joystick HUD 가 write, PlayerControls 가 read
 * - playerState: 미니맵/근접 툴팁이 rAF 로 read
 */

export const inputState = {
  /** 정규화된 이동 벡터 (x: 좌우, y: 전후) — 조ystick 입력 반영 */
  move: { x: 0, y: 0 },
};

export const playerState = {
  x: 0,
  z: 0,
  yaw: 0,
};

export function isTouchDevice(): boolean {
  return typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
}