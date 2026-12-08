import { useMemo } from 'react';
import * as THREE from 'three';
import { computeWings, type Wing } from '../../lib/layout';
import { artworks } from '../../lib/artworks';
import { getTexture, textureClone, makeTextTexture } from '../../lib/textures';
import { LOBBY_HALF, WALL_HEIGHT, WALL_THICKNESS } from '../../data/rooms.config';
import { ArtworkFrame } from './ArtworkFrame';
import { SculpturePedestal } from './SculpturePedestal';

/**
 * 마인크래프트 스타일 복셀 세계:
 * 중앙 로비 + 연령별 전시실(게이트 4면) + 작품 슬롯 자동 배치.
 * 바닥은 InstancedMesh 타일로 렌더링한다.
 */
export function VoxelWorld() {
  const wings = useMemo(() => computeWings(artworks), []);

  return (
    <group>
      <GroundPlane />
      <Lobby />
      <WelcomeSign />
      {wings.map((wing) => (
        <WingGroup key={wing.age} wing={wing} />
      ))}
    </group>
  );
}

/**instanced 복셀 타일 바닥 (width: x 방향 개수, length: z 방향 개수) */
function TileFloor({
  width,
  length,
  textureName,
  position,
}: {
  width: number;
  length: number;
  textureName: 'grass' | 'plank' | 'stone' | 'brick' | 'sand';
  position: [number, number, number];
}) {
  const mesh = useMemo(() => {
    const geo = new THREE.BoxGeometry(1, 0.5, 1);
    const mat = new THREE.MeshLambertMaterial({ map: textureClone(textureName) });
    const instanced = new THREE.InstancedMesh(geo, mat, width * length);
    const m = new THREE.Matrix4();
    let i = 0;
    for (let x = 0; x < width; x++) {
      for (let z = 0; z < length; z++) {
        m.setPosition(x - width / 2 + 0.5, -0.25, z - length / 2 + 0.5);
        instanced.setMatrixAt(i++, m);
      }
    }
    instanced.instanceMatrix.needsUpdate = true;
    return instanced;
  }, [width, length, textureName]);

  return <primitive object={mesh} position={position} />;
}

/** 로비 바깥의 넓은 잔디 지면 */
function GroundPlane() {
  const tex = useMemo(() => {
    const t = getTexture('grass').clone();
    t.needsUpdate = true;
    t.repeat.set(120, 120);
    return t;
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.52, 0]}>
      <planeGeometry args={[480, 480]} />
      <meshLambertMaterial map={tex} />
    </mesh>
  );
}

/** 중앙 로비: 석재 타일 광장 */
function Lobby() {
  const size = LOBBY_HALF * 2 + 1;
  return <TileFloor width={size} length={size} textureName="stone" position={[0, 0, 0]} />;
}

/** 로비 환영 안내판 (스폰 지점에서 바라보는 방향) */
function WelcomeSign() {
  const tex = useMemo(() => makeTextTexture('Zion Gallery', { width: 512, height: 128 }), []);
  return (
    <group position={[0, 0, -3.5]}>
      <mesh position={[-1.7, 1.1, 0]}>
        <boxGeometry args={[0.25, 2.2, 0.25]} />
        <meshLambertMaterial map={textureClone('plank')} />
      </mesh>
      <mesh position={[1.7, 1.1, 0]}>
        <boxGeometry args={[0.25, 2.2, 0.25]} />
        <meshLambertMaterial map={textureClone('plank')} />
      </mesh>
      <mesh position={[0, 2.6, 0]}>
        <planeGeometry args={[4.4, 1.1]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** 연령별 전시실: 복도 바닥/벽 + 게이트 + 횃불 + 작품 슬롯 */
function WingGroup({ wing }: { wing: Wing }) {
  const { length, spec, angle, origin, slots } = wing;
  const wallTex = useMemo(
    () => textureClone('brick', Math.max(1, Math.round(length / 2)), 1.5),
    [length],
  );
  const endTex = useMemo(() => textureClone('brick', 4, 1.5), []);
  const gateSignTex = useMemo(() => makeTextTexture(`${wing.age}세 관`), [wing.age]);
  const endSignTex = useMemo(
    () => makeTextTexture(`${wing.age}세 작품 ${slots.length}점`, { width: 512, height: 128 }),
    [wing.age, slots.length],
  );
  const torchXs = useMemo(() => {
    const xs: number[] = [];
    for (let x = 4; x < length - 2; x += 6) xs.push(x);
    return xs;
  }, [length]);

  const halfW = spec.corridorWidth / 2;

  return (
    <group position={origin} rotation={[0, angle, 0]}>
      {/* 복도 바닥(나무 판자) */}
      <TileFloor width={Math.round(length)} length={spec.corridorWidth} textureName="plank" position={[length / 2, 0, 0]} />

      {/* 좌우 벽 */}
      <mesh position={[length / 2, WALL_HEIGHT / 2, -(halfW + 0.5)]}>
        <boxGeometry args={[length, WALL_HEIGHT, WALL_THICKNESS]} />
        <meshLambertMaterial map={wallTex} />
      </mesh>
      <mesh position={[length / 2, WALL_HEIGHT / 2, halfW + 0.5]}>
        <boxGeometry args={[length, WALL_HEIGHT, WALL_THICKNESS]} />
        <meshLambertMaterial map={wallTex} />
      </mesh>

      {/* 엔드 월 */}
      <mesh position={[length + 0.5, WALL_HEIGHT / 2, 0]}>
        <boxGeometry args={[WALL_THICKNESS, WALL_HEIGHT, spec.corridorWidth + 2]} />
        <meshLambertMaterial map={endTex} />
      </mesh>
      <mesh position={[length - 0.04, 2.1, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[3, 0.75]} />
        <meshBasicMaterial map={endSignTex} toneMapped={false} />
      </mesh>

      {/* 게이트 기둥 + 상단 보(梁) */}
      <mesh position={[0, 1.5, -(halfW + 0.9)]}>
        <boxGeometry args={[0.8, 3, 0.8]} />
        <meshLambertMaterial map={textureClone('stone')} />
      </mesh>
      <mesh position={[0, 1.5, halfW + 0.9]}>
        <boxGeometry args={[0.8, 3, 0.8]} />
        <meshLambertMaterial map={textureClone('stone')} />
      </mesh>
      <mesh position={[0, 3.35, 0]}>
        <boxGeometry args={[0.8, 0.7, spec.corridorWidth + 2.6]} />
        <meshLambertMaterial map={textureClone('plank', 1, 4)} />
      </mesh>
      {/* 게이트 표지판(로비를 향함) */}
      <mesh position={[-0.45, 2.6, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[3.2, 0.8]} />
        <meshBasicMaterial map={gateSignTex} toneMapped={false} />
      </mesh>

      {/* 횃불 조명 */}
      {torchXs.map((x) => (
        <group key={x}>
          <mesh position={[x, 2.3, -(halfW - 0.05)]}>
            <boxGeometry args={[0.18, 0.5, 0.18]} />
            <meshBasicMaterial color="#ffb347" />
          </mesh>
          <mesh position={[x, 2.3, halfW - 0.05]}>
            <boxGeometry args={[0.18, 0.5, 0.18]} />
            <meshBasicMaterial color="#ffb347" />
          </mesh>
        </group>
      ))}

      {/* 작품 슬롯 자동 배치 */}
      {slots.map((slot) =>
        slot.kind === 'wall' ? (
          <ArtworkFrame key={slot.artwork.id} slot={slot} />
        ) : (
          <SculpturePedestal key={slot.artwork.id} slot={slot} />
        ),
      )}
    </group>
  );
}