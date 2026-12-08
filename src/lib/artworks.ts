import artworksJson from '../data/artworks.json';
import type { ArtworkItem, CategoryGroup } from '../types/artwork';
import { isInGroup } from '../types/artwork';
import type { SortMode } from '../store/useGalleryStore';

/**
 * 작품 메타데이터 SSOT.
 * imagePath/thumbPath 는 "/artworks/..." 절대 경로로 저장되지만,
 * GitHub Pages 서브경로 배포를 위해 런타임에 BASE_URL 과 결합해 사용한다.
 */
export const artworks = artworksJson as ArtworkItem[];

export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL; // '/zion-gallery/'
  return `${base}${path.replace(/^\//, '')}`;
}

export function sortedArtworks(sort: SortMode, ageFilter: number | 'all', categoryFilter: CategoryGroup): ArtworkItem[] {
  let list = artworks.filter(
    (a) => (ageFilter === 'all' || a.age === ageFilter) && isInGroup(a.category, categoryFilter),
  );
  list = [...list];
  if (sort === 'featured') {
    list.sort((a, b) => {
      const fa = a.featured ? 1 : 0;
      const fb = b.featured ? 1 : 0;
      if (fa !== fb) return fb - fa;
      return b.createdDate.localeCompare(a.createdDate);
    });
  } else if (sort === 'oldest') {
    list.sort((a, b) => a.createdDate.localeCompare(b.createdDate));
  } else {
    list.sort((a, b) => b.createdDate.localeCompare(a.createdDate));
  }
  return list;
}

/** 모달 이전/다음 탐색용: 필터와 무관한 전체 작품 (날짜순) */
export const timelineArtworks: ArtworkItem[] = [...artworks].sort((a, b) =>
  a.createdDate.localeCompare(b.createdDate),
);

export function agesInGallery(): number[] {
  return [...new Set(artworks.map((a) => a.age))].sort((a, b) => a - b);
}

export function countByAge(age: number): number {
  return artworks.filter((a) => a.age === age).length;
}