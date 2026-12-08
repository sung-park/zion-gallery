import { HeaderBar, HelpOverlay } from './components/common/HeaderBar';
import { ArtworkModal } from './components/common/ArtworkModal';
import { GalleryCanvas } from './components/gallery3d/GalleryCanvas';
import { ScrollGallery } from './components/gallery2d/ScrollGallery';
import { useGalleryStore } from './store/useGalleryStore';

export default function App() {
  const viewMode = useGalleryStore((s) => s.viewMode);
  const helpOpen = useGalleryStore((s) => s.helpOpen);

  return (
    <div className="h-dvh w-full overflow-hidden bg-slate-950 text-slate-100">
      <HeaderBar />
      <main className="h-full pt-14">
        {viewMode === '3d' ? <GalleryCanvas /> : <ScrollGallery />}
      </main>
      <ArtworkModal />
      {helpOpen && <HelpOverlay />}
    </div>
  );
}