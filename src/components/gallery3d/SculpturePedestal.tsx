import { useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import type { Slot } from '../../lib/layout';
import { assetUrl } from '../../lib/artworks';
import { textureClone } from '../../lib/textures';
import { useGalleryStore } from '../../store/useGalleryStore';

/**
 * 입체 공작물(craft/clay)용 복셀 전시 받침대.
 * 받침대 위 스탠드 패널에 작품 사진을 전시한다.
 */
export function SculpturePedestal({ slot }: { slot: Slot }) {
  const { artwork } = slot;
  const openArtwork = useGalleryStore((s) => s.openArtwork);

  const texture = useLoader(THREE.TextureLoader, assetUrl(artwork.imagePath));
  useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
  }, [texture]);

  const stoneTex = useMemo(() => textureClone('stone'), []);
  const brickTex = useMemo(() => textureClone('brick'), []);

  // 게이트(관람객) 방향을 향하도록 회전
  const dir = new THREE.Vector3(...slot.viewPoint).sub(new THREE.Vector3(...slot.position));
  const rotY = Math.atan2(dir.x, dir.z);

  const pw = 1.7;
  const ph = 1.2;

  return (
    <group position={slot.position} rotation={[0, rotY, 0]}>
      {/* 받침대 본체 */}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.4, 1, 1.4]} />
        <meshLambertMaterial map={stoneTex} />
      </mesh>
      {/* 상판 */}
      <mesh position={[0, 1.08, 0]}>
        <boxGeometry args={[1.7, 0.16, 1.7]} />
        <meshLambertMaterial map={brickTex} />
      </mesh>
      {/* 스탠드 기둥 */}
      <mesh position={[0, 1.4, -0.06]}>
        <boxGeometry args={[0.14, 0.6, 0.14]} />
        <meshLambertMaterial color="#3f2d1a" />
      </mesh>
      {/* 스탠드 패널(작품 사진), 살짝 뒤로 기울임 */}
      <group position={[0, 1.95, 0]} rotation={[-0.12, 0, 0]}>
        <mesh position={[0, 0, -0.05]}>
          <boxGeometry args={[pw + 0.2, ph + 0.2, 0.08]} />
          <meshLambertMaterial color="#5a3d22" />
        </mesh>
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            openArtwork(artwork.id);
          }}
        >
          <planeGeometry args={[pw, ph]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}