import { useEffect, useRef } from 'react';
import { play } from '../core/audio-bus';
import { detectDeviceProfile, deviceTypeFromProfile, resolveQualityTier } from '../core/device-surface';
import { standardLook } from '../core/wardrobe';
import { useRunnerStore } from '../stores/runner-store';
import type { Cctv } from '../three/cctv';
import type { TitleScene } from '../three/title-scene';
import { ARREST } from './first-case';

export function needsStillImages() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !('WebGL2RenderingContext' in window) || !!connection?.saveData;
}

/** Keep the still visible until the first frame is ready. */
export function TrainingFilm({
  arrest,
  moving,
  still,
  ready,
  onReady,
}: {
  arrest: boolean;
  moving: boolean;
  still: boolean;
  ready: boolean;
  onReady: (film: 'chase' | 'arrest') => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pursuing = useRef(false);
  useEffect(() => {
    pursuing.current = moving;
  }, [moving]);

  useEffect(() => {
    const screen = canvas.current;
    if (!screen || needsStillImages() || (still && arrest)) return;
    const quality = resolveQualityTier(
      useRunnerStore.getState().graphicsQuality,
      deviceTypeFromProfile(detectDeviceProfile())
    );
    let scene: TitleScene | Cctv | undefined;
    let left = false;
    let freeze = 0;
    const stage = arrest ? import('../three/cctv') : import('../three/title-scene');
    void stage
      .then((kit) => {
        if (left) return;
        if ('createCctv' in kit) {
          scene = kit.createCctv({
            screen,
            node: ARREST,
            landmark: 'buckingham-palace',
            themeId: 'classic',
            vehicle: 'taxi',
            quality,
            steady: still,
            onSuspect: () => undefined,
            onReady: () => {
              if (left) return;
              onReady('arrest');
              freeze = window.setTimeout(() => {
                if (scene && 'freeze' in scene) scene.freeze();
              }, 1400);
            },
          });
        } else {
          scene = kit.createTitleScene({
            canvas: screen,
            quality,
            outfit: standardLook('classic').outfit,
            still,
            pursuing: () => pursuing.current,
            onReady: () => {
              if (!left) onReady('chase');
            },
            onSound: (sound) => {
              if (sound === 'cab-leaves') play('ride-start');
            },
          });
        }
      })
      .catch((error: unknown) => {
        if (!left) console.warn('Training film unavailable', error);
      });
    return () => {
      left = true;
      window.clearTimeout(freeze);
      scene?.dispose();
    };
  }, [arrest, still, onReady]);

  return (
    <div className="training-film" data-arrest={arrest} data-ready={ready} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
