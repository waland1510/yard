import { useEffect, useRef, useState } from 'react';
import { detectDeviceProfile, deviceTypeFromProfile, resolveQualityTier } from '../core/device-surface';
import type { TitleSound } from '../core/title-score';
import { useRunnerStore } from '../stores/runner-store';
import { useWardrobeStore } from '../stores/wardrobe-store';
import type { TitleScene } from '../three/title-scene';

const LOAD_DELAY_MS = 250;

function wantsLessData(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return connection?.saveData === true;
}

interface TitleBackdropProps {
  playing: boolean;
  onSound: (sound: TitleSound) => void;
}

/** London at dusk behind the menu. The menu never waits for it, and works without it. */
export function TitleBackdrop(props: TitleBackdropProps) {
  const browsing = useWardrobeStore((s) => s.browsing);
  // A phone can't afford two 3D pictures at once, so this one makes room for the wardrobe's.
  return browsing ? <div className="title-backdrop" aria-hidden="true" /> : <London {...props} />;
}

function London({ playing, onSound }: TitleBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<TitleScene | null>(null);
  const playingRef = useRef(playing);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    playingRef.current = playing;
    sceneRef.current?.setPlaying(playing);
  }, [playing]);

  useEffect(() => {
    if (!('WebGL2RenderingContext' in window) || wantsLessData()) return;
    let cancelled = false;
    const load = async () => {
      try {
        const { createTitleScene } = await import('../three/title-scene');
        if (cancelled || !canvasRef.current) return;
        sceneRef.current = createTitleScene({
          canvas: canvasRef.current,
          outfit: useWardrobeStore.getState().worn.outfits.classic,
          quality: resolveQualityTier(
            useRunnerStore.getState().graphicsQuality,
            deviceTypeFromProfile(detectDeviceProfile())
          ),
          onSound,
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onReady: () => {
            if (!cancelled) setReady(true);
          },
        });
        sceneRef.current.setPlaying(playingRef.current);
      } catch (error) {
        console.error('Title scene unavailable', error);
      }
    };
    const timer = window.setTimeout(load, LOAD_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [onSound]);

  return (
    <div className="title-backdrop" data-ready={ready} data-playing={playing} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
