import './wardrobe.css';
import type { MoveType } from '@yard/shared-utils';
import { useEffect, useMemo, useRef, useState } from 'react';
import { playClothes } from '../core/career-sound';
import { detectDeviceProfile, deviceTypeFromProfile, resolveQualityTier } from '../core/device-surface';
import { THEME_NAMES, THEMES, type ThemeName } from '../core/theme-registry';
import {
  isEarned,
  isWorn,
  outfitsIn,
  progressFrom,
  VEHICLE_STYLES,
  type WardrobeItem,
  type Wardrobe as Worn,
} from '../core/wardrobe';
import { useCareerStore } from '../stores/career-store';
import { useMedalStore } from '../stores/medal-store';
import { useRunnerStore } from '../stores/runner-store';
import { useWardrobeStore } from '../stores/wardrobe-store';
import type { WardrobeStage } from '../three/wardrobe-stage';

const GARAGE: readonly { kind: MoveType; title: string }[] = [
  { kind: 'taxi', title: 'Taxis' },
  { kind: 'bus', title: 'Buses' },
  { kind: 'underground', title: 'Underground' },
  { kind: 'river', title: 'River' },
];

const keyOf = (item: WardrobeItem) => (item.type === 'outfit' ? item.id : `${item.kind}-${item.id}`);
const outfitWorn = (world: ThemeName, worn: Worn): WardrobeItem => {
  const outfits = outfitsIn(world);
  return outfits.find((outfit) => isWorn(outfit, worn)) ?? outfits[0];
};

export function Wardrobe({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState<WardrobeStage | null>(null);
  const [world, setWorld] = useState<ThemeName>('classic');
  const worn = useWardrobeStore((s) => s.worn);
  const wear = useWardrobeStore((s) => s.wear);
  const setBrowsing = useWardrobeStore((s) => s.setBrowsing);
  const [shown, setShown] = useState<WardrobeItem>(() => outfitWorn('classic', worn));
  const games = useCareerStore((s) => s.games);
  const medals = useMedalStore((s) => s.won);
  const progress = useMemo(() => progressFrom(games, medals), [games, medals]);

  useEffect(() => {
    dialogRef.current?.showModal();
    setBrowsing(true);
    return () => setBrowsing(false);
  }, [setBrowsing]);

  useEffect(() => {
    let left = false;
    let opened: WardrobeStage | null = null;
    const open = async () => {
      try {
        const { createWardrobeStage } = await import('../three/wardrobe-stage');
        if (left || !canvasRef.current) return;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        opened = createWardrobeStage({
          canvas: canvasRef.current,
          quality: resolveQualityTier(
            useRunnerStore.getState().graphicsQuality,
            deviceTypeFromProfile(detectDeviceProfile())
          ),
          still,
        });
        setStage(opened);
      } catch (error) {
        console.error('Wardrobe: no picture', error);
      }
    };
    void open();
    return () => {
      left = true;
      opened?.dispose();
    };
  }, []);

  const earned = isEarned(shown, progress);
  useEffect(() => stage?.show(shown, earned), [stage, shown, earned]);

  const choose = (item: WardrobeItem) => {
    setShown(item);
    if (!isEarned(item, progress) || isWorn(item, worn)) return;
    wear(item);
    playClothes();
  };
  const visit = (next: ThemeName) => {
    setWorld(next);
    setShown(outfitWorn(next, worn));
  };

  const rail = (items: readonly WardrobeItem[]) =>
    items.map((item) => (
      <Hanger
        key={`${world}-${keyOf(item)}`}
        item={item}
        stage={stage}
        earned={isEarned(item, progress)}
        worn={isWorn(item, worn)}
        shown={item === shown}
        onChoose={choose}
      />
    ));

  return (
    <dialog ref={dialogRef} className="wardrobe" aria-labelledby="wardrobe-title" onClose={onClose}>
      <header>
        <h2 id="wardrobe-title">Wardrobe</h2>
        <button
          type="button"
          className="cabinet-close"
          aria-label="Close the wardrobe"
          onClick={() => dialogRef.current?.close()}
        >
          ✕
        </button>
      </header>
      <div className="wardrobe-stage">
        <canvas ref={canvasRef} data-ready={stage !== null} role="img" aria-label={shown.name} />
        <div className="wardrobe-card" aria-live="polite">
          <strong>{shown.name}</strong>
          <span>{earned ? shown.line : shown.how}</span>
          <em data-earned={earned}>{earned ? (isWorn(shown, worn) ? 'In use' : 'Yours') : 'Not yet yours'}</em>
        </div>
      </div>
      <div className="wardrobe-rails">
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset's default border and min-width would break this layout */}
        <div className="wardrobe-worlds" role="group" aria-label="World">
          {THEME_NAMES.map((name) => (
            <button key={name} type="button" aria-pressed={name === world} onClick={() => visit(name)}>
              {name === 'classic' ? 'London' : THEMES[name].name}
            </button>
          ))}
        </div>
        <section aria-label="Disguises">
          <h3>Disguises for {THEMES[world].characters.culprit.name}</h3>
          <ul className="wardrobe-rail">{rail(outfitsIn(world))}</ul>
          <p className="wardrobe-secret">Only you see these. To the detectives it’s always the trench coat.</p>
        </section>
        {world === 'classic' && (
          <section aria-label="Vehicles">
            <h3>Your getaway fleet</h3>
            <div className="wardrobe-garage">
              {GARAGE.map(({ kind, title }) => (
                <div key={kind}>
                  <h4>{title}</h4>
                  <ul className="wardrobe-rail">{rail(VEHICLE_STYLES.filter((style) => style.kind === kind))}</ul>
                </div>
              ))}
            </div>
            <p className="wardrobe-secret">
              They’re on the streets whenever you play as Mr. X. Detectives get plain ones.
            </p>
          </section>
        )}
      </div>
    </dialog>
  );
}

interface HangerProps {
  item: WardrobeItem;
  stage: WardrobeStage | null;
  earned: boolean;
  worn: boolean;
  shown: boolean;
  onChoose: (item: WardrobeItem) => void;
}

function Hanger({ item, stage, earned, worn, shown, onChoose }: HangerProps) {
  const pictureRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (pictureRef.current) stage?.portray(item, earned, pictureRef.current);
  }, [stage, item, earned]);
  return (
    <li>
      <button
        type="button"
        className="hanger"
        aria-pressed={worn}
        data-earned={earned}
        data-shown={shown}
        onClick={() => onChoose(item)}
      >
        <canvas ref={pictureRef} />
        <strong>{item.name}</strong>
        {!earned && <span>{item.how}</span>}
      </button>
    </li>
  );
}
