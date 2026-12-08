export type ArtworkCategory = 'drawing' | 'craft' | 'clay' | 'digital';

export interface ArtworkItem {
  /** 예: "age10-20261208-01" */
  id: string;
  /** 작품 제목 (예: "불을 뿜는 숲속 드래곤") */
  title: string;
  /** 제작 당시 나이 기준 통일 (예: 10) */
  age: number;
  /** 예: "초3" (선택) */
  grade?: string;
  /** ISO 날짜 "YYYY-MM-DD" */
  createdDate: string;
  /** 'drawing'/'digital'(벽면 액자) vs 'craft'/'clay'(중앙 진열대) */
  category: ArtworkCategory;
  /** "/artworks/age-10/2026-12-08_dragon.webp" */
  imagePath: string;
  /** "/artworks/age-10/2026-12-08_dragon_thumb.webp" */
  thumbPath: string;
  /** 가로/세로 비율 (예: 1.333) - 3D 액자 비율 자동 계산용 */
  aspectRatio: number;
  /** 아이가 직접 한 말 */
  kidNote?: string;
  /** 부모 메모 */
  parentNote?: string;
  /** 대표 작품 여부 (전시관 중앙 홀 또는 하이라이트 배지) */
  featured?: boolean;
}

/** 2D 필터 그룹: 그림(회화/디지털) vs 만들기(공예/클레이) */
export type CategoryGroup = 'all' | 'drawing' | 'craft';

export const DRAWING_CATEGORIES: ReadonlyArray<ArtworkCategory> = ['drawing', 'digital'];
export const CRAFT_CATEGORIES: ReadonlyArray<ArtworkCategory> = ['craft', 'clay'];

export function isInGroup(category: ArtworkCategory, group: CategoryGroup): boolean {
  if (group === 'all') return true;
  if (group === 'drawing') return DRAWING_CATEGORIES.includes(category);
  return CRAFT_CATEGORIES.includes(category);
}

export const CATEGORY_LABEL: Record<ArtworkCategory, string> = {
  drawing: '그림',
  craft: '만들기',
  clay: '클레이',
  digital: '디지털',
};