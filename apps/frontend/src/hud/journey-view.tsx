import './journey.css';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { resolveQualityTier } from '../core/device-surface';
import { createJourneyScore, type JourneyScore } from '../core/journey-score';
import { ALIGHT_MS, CAPTION_LEAD_MS, DOORS_SHUT, JOURNEY_TIMING, type JourneyPhase } from '../core/journey-timing';
import { type Speaker, speakOnRadio, warmUpRadioVoice } from '../core/radio-voice';
import type { ThemeName } from '../core/theme-registry';
import { type Journey, useJourneyStore } from '../stores/journey-store';
import { selectEffectsLevel, selectVoicesLevel, useRunnerStore } from '../stores/runner-store';
import { Cabin } from './journey-cabin';
import { useOverheard } from './use-overheard';
import { useTabHidden } from './use-tab-hidden';

/** Long enough for the door to shut or the bell to ring before anyone talks over it. */
const SPEECH_LEAD_MS = 640;
/** The worlds whose rides are read aloud, and by whom. */
const READ_BY: Partial<Record<ThemeName, Speaker>> = { classic: 'dispatcher', toronto: 'loudspeaker' };

/** The trip between two stops, seen and heard from the passenger's seat. Only ever this player's own. */
export function JourneyView() {
  const journey = useJourneyStore((s) => s.journey);
  const silent = useRunnerStore((s) => selectEffectsLevel(s) === 0);
  const speechless = useRunnerStore((s) => selectVoicesLevel(s) === 0);
  const overheard = useOverheard();
  const hidden = useTabHidden();
  useSpeech(journey, speechless || hidden || overheard);
  // His microphone would tell the detectives what he took, and the announcement where to.
  const audible = !silent && !hidden && !(journey?.role === 'culprit' && overheard);
  return journey ? <Trip key={journey.id} journey={journey} audible={audible} /> : null;
}

/** The last word may come after the doors have opened, so this outlives the trip itself. */
function useSpeech(journey: Journey | null, quiet: boolean) {
  const hush = useRef<() => void>(() => undefined);
  const speaker = journey ? READ_BY[journey.theme] : undefined;
  const line = journey && !journey.hushed ? journey.line : null;
  const signal = journey?.controller.signal;

  useEffect(() => warmUpRadioVoice(), []);

  useEffect(() => {
    if (!line || !speaker || quiet || !signal || signal.aborted) return;
    const timer = window.setTimeout(() => {
      hush.current = speakOnRadio(line.text, speaker);
    }, SPEECH_LEAD_MS);
    const skip = () => {
      window.clearTimeout(timer);
      hush.current();
    };
    signal.addEventListener('abort', skip);
    return () => {
      window.clearTimeout(timer);
      signal.removeEventListener('abort', skip);
    };
  }, [line, speaker, quiet, signal]);

  useEffect(() => {
    if (quiet) hush.current();
  }, [quiet]);

  useEffect(() => () => hush.current(), []);
}

function Trip({ journey, audible }: { journey: Journey; audible: boolean }) {
  const { ride, theme, hushed, line, place, onFoot } = journey;
  const [before, after] = line.text.split(place);
  const phase = useJourneyStore((s) => s.phase);
  // `built`: the street scene draws the cabin. It decides that once, at boarding, so this has to as well.
  const [built] = useState(() => {
    const { graphicsQuality, deviceType } = useRunnerStore.getState();
    return resolveQualityTier(graphicsQuality, deviceType) === 'high';
  });
  useScore(journey, audible);
  const { approachMs, rideMs } = JOURNEY_TIMING[ride];
  const timing = {
    '--approach': `${approachMs}ms`,
    '--ride': `${rideMs}ms`,
    '--doors': `${approachMs + rideMs * DOORS_SHUT}ms`,
    '--alight': `${ALIGHT_MS}ms`,
    '--caption-lead': `${CAPTION_LEAD_MS}ms`,
  } as CSSProperties;
  return (
    <div
      className="journey"
      data-ride={ride}
      data-theme={theme}
      data-phase={phase}
      data-hushed={hushed}
      data-afoot={onFoot}
      style={timing}
    >
      {!onFoot && <Cabin journey={journey} built={built} />}
      <p className="journey-caption" role="status">
        <span className="journey-speaker">{line.speaker}</span>
        <span className="journey-words">
          {before}
          {after !== undefined && <span className="journey-place">{place}</span>}
          {after}
        </span>
      </p>
    </div>
  );
}

const hasStopped = ({ phase }: { phase: JourneyPhase }) => phase === 'arriving' || phase === 'alighting';

function useScore({ ride, theme, hushed, onFoot }: Journey, audible: boolean) {
  const scoreRef = useRef<JourneyScore | null>(null);

  useEffect(() => {
    // Unmuted after the vehicle has stopped, the ride would start over from its first sound.
    if (!audible || hasStopped(useJourneyStore.getState())) return;
    const score = createJourneyScore({ ride, theme, hushed, onFoot });
    scoreRef.current = score;
    return () => {
      score?.stop();
      scoreRef.current = null;
    };
  }, [audible, ride, theme, hushed, onFoot]);

  const underWay = useJourneyStore((s) => s.phase !== 'boarding');
  useEffect(() => {
    if (audible && underWay) scoreRef.current?.depart();
  }, [audible, underWay]);

  const arrived = useJourneyStore(hasStopped);
  useEffect(() => {
    if (arrived) scoreRef.current?.arrive();
  }, [arrived]);
}
