import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGalleryStore } from '../../store/useGalleryStore';
import { artworks } from '../../lib/artworks';
import { worldRadius } from '../../lib/layout';
import { inputState, playerState } from '../../lib/playerInput';

const SPEED = 4.2;
const EYE = 1.7;

function lerpAngle(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

/**
 * PC(WASD/방향키 + 마우스 드래그 시점 회전) 및
 * 모바일(가상 조이스틱 이동 + 화면 드래그 시점 회전) 하이브리드 컨트롤.
 * 텔레포트 타겟이 있으면 카메라를 부드럽게(lerp) 이동시킨다.
 */
export function PlayerControls() {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);

  const keys = useRef<Record<string, boolean>>({});
  const yaw = useRef(0);
  const pitch = useRef(0);
  const pos = useRef(new THREE.Vector3(0, EYE, 6));
  const radius = useRef(worldRadius(artworks));

  useEffect(() => {
    radius.current = worldRadius(artworks);
    camera.rotation.order = 'YXZ';

    const down = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);

    const el = gl.domElement;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      yaw.current -= dx * 0.0045;
      pitch.current = THREE.MathUtils.clamp(pitch.current - dy * 0.0045, -1.2, 1.2);
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        // 이미 해제된 포인터는 무시
      }
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);

    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };
  }, [camera, gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = keys.current;

    let forward = 0;
    let strafe = 0;
    if (k['KeyW'] || k['ArrowUp']) forward += 1;
    if (k['KeyS'] || k['ArrowDown']) forward -= 1;
    if (k['KeyD'] || k['ArrowRight']) strafe += 1;
    if (k['KeyA'] || k['ArrowLeft']) strafe -= 1;
    forward += inputState.move.y;
    strafe += inputState.move.x;

    const store = useGalleryStore.getState();
    const tp = store.teleport;

    if (tp && (forward !== 0 || strafe !== 0)) {
      // 사용자 조작 입력이 들어오면 텔레포트 취소
      store.setTeleport(null);
    } else if (tp) {
      const target = new THREE.Vector3(...tp.position);
      const f = 1 - Math.exp(-6 * dt);
      pos.current.lerp(target, f);

      const dx = tp.lookAt[0] - pos.current.x;
      const dz = tp.lookAt[2] - pos.current.z;
      const desiredYaw = Math.atan2(-dx, -dz);
      yaw.current = lerpAngle(yaw.current, desiredYaw, f);
      pitch.current = THREE.MathUtils.lerp(pitch.current, 0, f);

      if (pos.current.distanceTo(target) < 0.05) {
        pos.current.copy(target);
        yaw.current = desiredYaw;
        store.setTeleport(null);
      }
    } else {
      const fwd = new THREE.Vector3(-Math.sin(yaw.current), 0, -Math.cos(yaw.current));
      const right = new THREE.Vector3(Math.cos(yaw.current), 0, -Math.sin(yaw.current));
      const move = fwd.multiplyScalar(forward).add(right.multiplyScalar(strafe));
      if (move.lengthSq() > 0) {
        move.normalize().multiplyScalar(SPEED * dt);
        pos.current.add(move);
      }
    }

    // 세계 경계 클램프
    const r = radius.current;
    pos.current.x = THREE.MathUtils.clamp(pos.current.x, -r, r);
    pos.current.z = THREE.MathUtils.clamp(pos.current.z, -r, r);
    pos.current.y = EYE;

    camera.position.copy(pos.current);
    camera.rotation.set(pitch.current, yaw.current, 0);

    playerState.x = pos.current.x;
    playerState.z = pos.current.z;
    playerState.yaw = yaw.current;
  });

  return null;
}