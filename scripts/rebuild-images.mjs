#!/usr/bin/env node
/**
 * raw-artworks/ 전체 일괄 재생성 유틸리티.
 *
 * artworks.json 의 각 엔트리에 대해 원본(raw-artworks/)이 남아있는 경우
 * 전시용/썸네일 WebP 를 새로 생성하고 aspectRatio 를 재계산한다.
 * (원본이 없는 엔트리는 건너뜀 — 이미 배포된 웹 에셋은 유지)
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DATA_PATH = join(ROOT, 'src', 'data', 'artworks.json');
const RAW_DIR = join(ROOT, 'raw-artworks');
const PUBLIC_DIR = join(ROOT, 'public', 'artworks');

const DISPLAY_MAX = 1600;
const THUMB_MAX = 480;

const data = JSON.parse(readFileSync(DATA_PATH, 'utf8'));
let rebuilt = 0;
let skipped = 0;

for (const item of data) {
  // imagePath "/artworks/age-10/2026-12-08_dragon.webp" -> raw "raw-artworks/age-10/2026-12-08_dragon.jpg"
  const stem = item.imagePath.replace(/^\/artworks\//, '').replace(/\.webp$/, '');
  const rawPath = join(RAW_DIR, `${stem}.jpg`);

  if (!existsSync(rawPath)) {
    console.log(`[건너뜀] 원본 없음: ${stem}`);
    skipped += 1;
    continue;
  }

  const pubDir = join(PUBLIC_DIR, dirname(stem));
  mkdirSync(pubDir, { recursive: true });

  const displayPath = join(ROOT, 'public', stem + '.webp');
  const thumbPath = join(ROOT, 'public', `${stem}_thumb.webp`);

  await sharp(rawPath)
    .rotate()
    .resize({ width: DISPLAY_MAX, height: DISPLAY_MAX, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile(displayPath);

  await sharp(rawPath)
    .rotate()
    .resize({ width: THUMB_MAX, height: THUMB_MAX, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(thumbPath);

  const meta = await sharp(displayPath).metadata();
  item.aspectRatio = Math.round((meta.width / meta.height) * 1000) / 1000;
  rebuilt += 1;
  console.log(`[재생성] ${item.id}: ${meta.width}x${meta.height} (ratio ${item.aspectRatio})`);
}

writeFileSync(DATA_PATH, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
console.log(`\n완료: ${rebuilt}점 재생성, ${skipped}점 건너뜀`);