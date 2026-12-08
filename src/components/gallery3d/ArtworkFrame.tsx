import { useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import type { Slot } from '../../lib/layout';
import { assetUrl } from '../../lib/artworks';
import { useGalleryStore } from '../../store/useGalleryStore';

/**
 * 평면 그림(drawing/digital)용 복셀 액자.
 * 작품의 aspectRatio에 따라 액자 가로/세로 비율이 자동 조정된다.
 */
export function ArtworkFrame({ slot }: { slot: Slot }) {
  const { artwork } = slot;
  const openArtwork = useGalleryStore((s) => s.openArtwork);

  const texture = useLoader(THREE.TextureLoader, assetUrl(artwork.imagePath));
  useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
  }, [texture]);

  const h = 1.5;
  const w = THREE.MathUtils.clamp(h * artwork.aspectRatio, 0.8, 4.2);

  // viewPoint 방향(복도 쪽)을 향하도록 회전
  const dir = new THREE.Vector3(...slot.viewPoint).sub(new THREE.Vector3(...slot.position));
  const rotY = Math.atan2(dir.x, dir.z);

  return (
    <group position={slot.position} rotation={[0, rotY, 0]}>
      {/* 액자 테 */}
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[w + 0.3, h + 0.3, 0.12]} />
        <meshLambertMaterial color="#5a3d22" />
      </mesh>
      {/* 작품 이미지 */}
      <mesh
        position={[0, 0, 0.06]}
        onClick={(e) => {
          e.stopPropagation();
          openArtwork(artwork.id);
        }}
      >
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      {/* 대표 작품 하이라이트 */}
      {artwork.featured && (
        <mesh position={[0, h / 2 + 0.35, 0.05]}>
          <boxGeometry args={[0.3, 0.3, 0.06]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      )}
    </group>
  );
}