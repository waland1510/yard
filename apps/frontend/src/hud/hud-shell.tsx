// Top-level HUD container. Mounts every React-side game UI element so game.tsx doesn't
// have to track them individually. Drawer chrome, banners, overlays — all here.

import { useGameStateStore } from '../stores/game-state-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { AiChoicePanel } from './ai-choice-panel';
import { CallStrip } from './call-strip';
import { CallingCard } from './calling-card';
import { ChaseMusic } from './chase-music';
import { DebugOverlay } from './debug-overlay';
import { Dock } from './dock';
import { GraphicsToggle } from './graphics-toggle';
import { ImpersonationBanner } from './impersonation-banner';
import { InviteButton } from './invite-button';
import { Manhunt } from './manhunt';
import { PairControl } from './pair-control';
import { RadioBanter } from './radio-banter';
import { RevealSequence } from './reveal-sequence';
import { SpecialMoves } from './special-moves';
import { SystemBar } from './system-bar';
import { Toasts } from './toasts';
import { TopPills } from './top-pills';
import { TurnBanner } from './turn-banner';
import { VictoryOverlay } from './victory-overlay';

export function HudShell({ streetTune = false }: { streetTune?: boolean }) {
  // The squad roster + Mr. X trail belong on the strategic map (where you study the whole
  // picture), not over the immersive FPV. The dock renders only when the map surface is
  // active; while unmounted it resets `--hud-shift` so overlays centre on the window.
  const mock = useGameStateStore((s) => s.channel.startsWith('mock'));
  const onMap = useRunnerStore(selectActiveSurface) === 'map';
  return (
    <>
      {onMap && <Dock />}
      <TopPills />
      <SpecialMoves />
      <TurnBanner />
      <AiChoicePanel />
      <Manhunt />
      <ChaseMusic givingWay={streetTune} />
      <CallingCard />
      <RadioBanter />
      <RevealSequence />
      <VictoryOverlay />
      <SystemBar />
      <DebugOverlay />
      <InviteButton />
      <ImpersonationBanner />
      {!mock && <PairControl />}
      <GraphicsToggle />
      <CallStrip />
      <Toasts />
    </>
  );
}
