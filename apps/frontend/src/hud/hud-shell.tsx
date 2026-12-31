// Top-level HUD container. Mounts every React-side game UI element so game.tsx doesn't
// have to track them individually. Drawer chrome, banners, overlays — all here.

import { lazy, Suspense } from 'react';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { CallStrip } from './call-strip';
import { CallingCard } from './calling-card';
import { ChaseMusic } from './chase-music';
import { Dock } from './dock';
import { ImpersonationBanner } from './impersonation-banner';
import { Manhunt } from './manhunt';
import { RadioBanter } from './radio-banter';
import { RevealSequence } from './reveal-sequence';
import { SpecialMoves } from './special-moves';
import { SystemBar } from './system-bar';
import { Toasts } from './toasts';
import { TopPills } from './top-pills';
import { TurnBanner } from './turn-banner';
import { VictoryOverlay } from './victory-overlay';

/** Shows where Mr. X really is, so a build for players must not contain it at all. */
const DebugOverlay = import.meta.env.DEV
  ? lazy(async () => ({ default: (await import('./debug-overlay')).DebugOverlay }))
  : null;

interface HudShellProps {
  streetTune?: boolean;
  introOpen?: boolean;
  /** A guide is talking, so nobody else should. */
  guided?: boolean;
  touchTour?: boolean;
}

export function HudShell({ streetTune = false, introOpen = false, guided = false, touchTour = false }: HudShellProps) {
  // The squad roster + Mr. X trail belong on the strategic map (where you study the whole
  // picture), not over the immersive FPV. The dock renders only when the map surface is
  // active; while unmounted it resets `--hud-shift` so overlays centre on the window.
  const onMap = useRunnerStore(selectActiveSurface) === 'map';
  // On phones the guide supplies the controls and the map needs the whole screen.
  if (touchTour)
    return (
      <>
        <ChaseMusic givingWay={streetTune} />
        <Toasts />
      </>
    );
  return (
    <>
      {onMap && <Dock />}
      <TopPills introOpen={introOpen} />
      {!introOpen && <SpecialMoves />}
      {!guided && <TurnBanner />}
      <Manhunt />
      <ChaseMusic givingWay={streetTune} />
      <CallingCard />
      {!guided && <RadioBanter />}
      <RevealSequence />
      <VictoryOverlay />
      <SystemBar />
      {DebugOverlay && (
        <Suspense fallback={null}>
          <DebugOverlay />
        </Suspense>
      )}
      <ImpersonationBanner />
      <CallStrip />
      <Toasts />
    </>
  );
}
