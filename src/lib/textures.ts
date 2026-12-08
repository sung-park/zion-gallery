import * as THREE from 'three';

/**
 * 마인크래프트 감성의 16x16 픽셀 텍스처를 캔버스로 절차적 생성한다.
 * (바이너리 에셋 없이 NearestFilter로 선명한 픽셀 질감 재현)
 */
export type TextureName = 'grass' | 'plank' | 'stone' | 'brick' | 'sand';

const SIZE = 16;
const cache = new Map<TextureName, THREE.Texture>();

type RGB = [number, number, number];

function rand(seed: { v: number }): number {
  // 시드 기반 결정론적 난수 ( texture가 매번 같은 모습 유지 )
  seed.v = (seed.v * 16807) % 2147483647;
  return (seed.v - 1) / 2147483646;
}

function drawNoise(ctx: CanvasRenderingContext2D, base: RGB, variance: number, seedV: number) {
  const seed = { v: seedV };
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const n = (rand(seed) - 0.5) * 2 * variance;
      ctx.fillStyle = `rgb(${clamp(base[0] + n)}, ${clamp(base[1] + n)}, ${clamp(base[2] + n)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function clamp(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function drawPlank(ctx: CanvasRenderingContext2D) {
  const seed = { v: 12345 };
  for (let y = 0; y < SIZE; y++) {
    const band = Math.floor(y / 4);
    const line = y % 4 === 3;
    for (let x = 0; x < SIZE; x++) {
      if (line) {
        ctx.fillStyle = `rgb(${96 + band * 4}, ${70 + band * 3}, ${44})`;
      } else {
        const n = (rand(seed) - 0.5) * 18;
        ctx.fillStyle = `rgb(${clamp(168 + n)}, ${clamp(126 + n)}, ${clamp(82 + n * 0.6)})`;
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // 판자 이음선
  ctx.fillStyle = 'rgb(96, 70, 44)';
  ctx.fillRect(5, 0, 1, 4);
  ctx.fillRect(11, 4, 1, 4);
  ctx.fillRect(3, 8, 1, 4);
  ctx.fillRect(9, 12, 1, 4);
}

function drawBrick(ctx: CanvasRenderingContext2D) {
  const seed = { v: 777 };
  const mortar: RGB = [122, 122, 128];
  for (let y = 0; y < SIZE; y++) {
    const row = Math.floor(y / 4);
    const offset = row % 2 === 0 ? 0 : 4;
    for (let x = 0; x < SIZE; x++) {
      const isMortarY = y % 4 === 3;
      const isMortarX = (x + offset) % 8 === 7;
      if (isMortarY || isMortarX) {
        ctx.fillStyle = `rgb(${mortar[0]}, ${mortar[1]}, ${mortar[2]})`;
      } else {
        const n = (rand(seed) - 0.5) * 22;
        ctx.fillStyle = `rgb(${clamp(150 + n)}, ${clamp(146 + n)}, ${clamp(140 + n)})`;
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function create(name: TextureName): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;

  switch (name) {
    case 'grass':
      drawNoise(ctx, [96, 160, 72], 22, 4242);
      break;
    case 'plank':
      drawPlank(ctx);
      break;
    case 'stone':
      drawNoise(ctx, [132, 132, 138], 18, 99);
      break;
    case 'brick':
      drawBrick(ctx);
      break;
    case 'sand':
      drawNoise(ctx, [216, 200, 148], 16, 313);
      break;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function getTexture(name: TextureName): THREE.Texture {
  let tex = cache.get(name);
  if (!tex) {
    tex = create(name);
    cache.set(name, tex);
  }
  return tex;
}

/** repeat 값이 다른 용도에 공유 textures 충돌을 피하기 위한 클론 */
export function textureClone(name: TextureName, repeatX = 1, repeatY = 1): THREE.Texture {
  const tex = getTexture(name).clone();
  tex.needsUpdate = true;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/** 픽셀 폰트 느낌의 간판/표지판 텍스트 캔버스를 생성한다. */
export function makeTextTexture(text: string, opts?: { bg?: string; fg?: string; width?: number; height?: number }): THREE.Texture {
  const width = opts?.width ?? 256;
  const height = opts?.height ?? 64;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = opts?.bg ?? '#3b2b1c';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#1f150c';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, width - 6, height - 6);
  ctx.fillStyle = opts?.fg ?? '#f5e9c8';
  ctx.font = `bold ${Math.floor(height * 0.42)}px "Malgun Gothic", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}