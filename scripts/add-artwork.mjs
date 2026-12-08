#!/usr/bin/env node
/**
 * [핵심 CLI] 작품 등록 스크립트
 *
 * Hermes Agent / Local LLM이 호출하는 표준 인터페이스.
 * 이미지 변환·비율 계산·JSON 추가를 캡슐화하여 에이전트가 데이터 파일을
 * 직접 편집하다 문법 오류를 내는 것을 방지한다.
 *
 * 사용법:
 *   node scripts/add-artwork.mjs \
 *     --input "/path/to/photo.jpg" \
 *     --age 10 \
 *     --date "2026-12-08" \
 *     --category "drawing" \
 *     --title "불을 뿜는 숲속 드래곤" \
 *     --kid-note "날개 그릴 때 제일 오래 걸렸어요" \
 *     --parent-note "미술학원 겨울 특강 작품" \
 *     --grade "초3" \
 *     --featured false
 */
import { mkdirSync, copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DATA_PATH = join(ROOT, 'src', 'data', 'artworks.json');
const RAW_DIR = join(ROOT, 'raw-artworks');
const PUBLIC_DIR = join(ROOT, 'public', 'artworks');

const VALID_CATEGORIES = ['drawing', 'craft', 'clay', 'digital'];
const DISPLAY_MAX = 1600; // 전시용 WebP 최대 변
const THUMB_MAX = 480; // 썸네일 WebP 최대 변
const DISPLAY_QUALITY = 85;
const THUMB_QUALITY = 80;

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const value = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
    args[key] = value;
  }
  return args;
}

function slugify(title) {
  const slug = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'artwork';
}

function fail(message) {
  console.error(`[add-artwork] 오류: ${message}`);
  process.exit(1);
}

const args = parseArgs(process.argv.slice(2));

// --- 입력 검증 ---
if (!args.input) fail('--input 이 필요합니다 (원본 이미지 경로)');
if (!existsSync(args.input)) fail(`입력 이미지를 찾을 수 없습니다: ${args.input}`);

const age = Number(args.age);
if (!Number.isInteger(age) || age < 1 || age > 30) fail(`--age 는 1~30 사이의 정수여야 합니다 (받은 값: ${args.age})`);

const category = args.category;
if (!VALID_CATEGORIES.includes(category)) {
  fail(`--category 는 ${VALID_CATEGORIES.join('|')} 중 하나여야 합니다 (받은 값: ${category})`);
}

if (!args.title || !args.title.trim()) fail('--title 이 필요합니다');

const today = new Date().toISOString().slice(0, 10);
const date = args.date ?? today;
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(`--date 는 YYYY-MM-DD 형식이어야 합니다 (받은 값: ${date})`);

const featured = ['true', '1', 'yes'].includes(String(args.featured ?? 'false').toLowerCase());

// --- artworks.json 미리 읽기: 중복 없는 id/seq 발급 (파일명 충돌 방지에도 사용) ---
const data = JSON.parse(readFileSync(DATA_PATH, 'utf8'));
if (!Array.isArray(data)) fail('artworks.json 이 배열이 아닙니다');

const dateKey = date.replace(/-/g, '');
const prefix = `age${age}-${dateKey}`;
let seq = data.filter((item) => item.id.startsWith(prefix)).length + 1;
let id = `${prefix}-${String(seq).padStart(2, '0')}`;
while (data.some((item) => item.id === id)) {
  seq += 1;
  id = `${prefix}-${String(seq).padStart(2, '0')}`;
}

// --- 이미지 파이프라인 ---
const title = args.title.trim();
const slug = slugify(title);
const ageDir = `age-${age}`;
let stem = `${date}_${slug}`;
// 같은 날짜/슬러그의 파일이 이미 있으면 seq 접미사로 덮어쓰기를 방지
if (existsSync(join(PUBLIC_DIR, ageDir, `${stem}.webp`))) {
  stem = `${date}_${slug}-${seq}`;
}

const meta = await sharp(args.input).rotate().metadata(); // EXIF 회전 보정 포함 치수 검증
if (!meta.width || !meta.height) fail('이미지 치수를 읽을 수 없습니다');

// 1) 원본 아카이빙 (로컬 백업 전용, .gitignore 대상)
const rawDir = join(RAW_DIR, ageDir);
mkdirSync(rawDir, { recursive: true });
const rawPath = join(rawDir, `${stem}.jpg`);
await sharp(args.input).rotate().jpeg({ quality: 92 }).toFile(rawPath);
console.log(`[1/6] 원본 아카이빙: ${rawPath}`);

// 2) 전시용 WebP (max 1600px, q85)
const pubDir = join(PUBLIC_DIR, ageDir);
mkdirSync(pubDir, { recursive: true });
const displayPath = join(pubDir, `${stem}.webp`);
await sharp(args.input)
  .rotate()
  .resize({ width: DISPLAY_MAX, height: DISPLAY_MAX, fit: 'inside', withoutEnlargement: true })
  .webp({ quality: DISPLAY_QUALITY })
  .toFile(displayPath);
console.log(`[2/6] 전시용 WebP 생성: ${displayPath}`);

// 3) 썸네일 WebP (max 480px, q80)
const thumbPath = join(pubDir, `${stem}_thumb.webp`);
await sharp(args.input)
  .rotate()
  .resize({ width: THUMB_MAX, height: THUMB_MAX, fit: 'inside', withoutEnlargement: true })
  .webp({ quality: THUMB_QUALITY })
  .toFile(thumbPath);
console.log(`[3/6] 썸네일 WebP 생성: ${thumbPath}`);

// 4) 실제 출력 비율 계산 (회전 보정 후 기준)
const outMeta = await sharp(displayPath).metadata();
const aspectRatio = Math.round((outMeta.width / outMeta.height) * 1000) / 1000;
console.log(`[4/6] aspectRatio 계산: ${aspectRatio} (${outMeta.width}x${outMeta.height})`);

// 5) artworks.json에 엔트리 추가 (id는 상단에서 발급)
const entry = {
  id,
  title,
  age,
  ...(args.grade ? { grade: args.grade } : {}),
  createdDate: date,
  category,
  imagePath: `/artworks/${ageDir}/${stem}.webp`,
  thumbPath: `/artworks/${ageDir}/${stem}_thumb.webp`,
  aspectRatio,
  ...(args['kid-note'] ? { kidNote: args['kid-note'] } : {}),
  ...(args['parent-note'] ? { parentNote: args['parent-note'] } : {}),
  ...(featured ? { featured: true } : {}),
};

data.push(entry);
writeFileSync(DATA_PATH, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
console.log(`[5/6] artworks.json 에 추가: ${id} "${title}"`);

// 6) 완료 요약
console.log(`[6/6] 등록 완료`);
console.log(JSON.stringify(entry, null, 2));
console.log('\n다음 단계: npm run build 로 검증 후 git add public/artworks src/data/artworks.json && git commit && git push');