import { create } from 'zustand';
import type { CategoryGroup } from '../types/artwork';

export type ViewMode = '3d' | '2d';
export type SortMode = 'newest' | 'oldest' | 'featured';

export interface TeleportTarget {
  /** 카메라가 도착할 위치 */
  position: [number, number, number];
  /** 카메라가 바라볼 지점 */
  lookAt: [number, number, number];
}

interface GalleryState {
  viewMode: ViewMode;
  ageFilter: number | 'all';
  categoryFilter: CategoryGroup;
  sort: SortMode;
  selectedId: string | null;
  /** 3D 카메라 순간이동 타겟 (도착 후 null로 클리어) */
  teleport: TeleportTarget | null;
  /** 현재 플레이어 근처(4.5m 이내)의 작품 ID — 3D proximity 툴팁용 */
  nearId: string | null;
  helpOpen: boolean;

  setViewMode: (mode: ViewMode) => void;
  setAgeFilter: (age: number | 'all') => void;
  setCategoryFilter: (group: CategoryGroup) => void;
  setSort: (sort: SortMode) => void;
  openArtwork: (id: string) => void;
  closeArtwork: () => void;
  setTeleport: (target: TeleportTarget | null) => void;
  setNearId: (id: string | null) => void;
  setHelpOpen: (open: boolean) => void;
}

export const useGalleryStore = create<GalleryState>((set) => ({
  viewMode: '2d',
  ageFilter: 'all',
  categoryFilter: 'all',
  sort: 'newest',
  selectedId: null,
  teleport: null,
  nearId: null,
  helpOpen: false,

  setViewMode: (viewMode) => set({ viewMode }),
  setAgeFilter: (ageFilter) => set({ ageFilter }),
  setCategoryFilter: (categoryFilter) => set({ categoryFilter }),
  setSort: (sort) => set({ sort }),
  openArtwork: (selectedId) => set({ selectedId }),
  closeArtwork: () => set({ selectedId: null }),
  setTeleport: (teleport) => set({ teleport }),
  setNearId: (nearId) => set({ nearId }),
  setHelpOpen: (helpOpen) => set({ helpOpen }),
}));