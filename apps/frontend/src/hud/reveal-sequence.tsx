import { useCallback, useEffect, useMemo, useState } from 'react';
import { warmUpRadioVoice } from '../core/radio-voice';
import { freshSighting, type RevealReport, writeRevealReport } from '../core/reveal-report';
import { getTheme, type Theme } from '../core/theme-registry';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { currentLook } from '../stores/wardrobe-store';
import { SightingFilm } from './sighting-film';

/** Cuts in whenever Mr. X surfaces: silence, the radio, then a camera finding him. */
export function RevealSequence() {
  const [report, setReport] = useState<{ sighting: RevealReport; theme: Theme } | null>(null);
  const active = useGameStateStore((s) => s.status === 'active');

  useEffect(() => {
    warmUpRadioVoice();
    return useGameStateStore.subscribe((state, previous) => {
      if (state.moves === previous.moves || state.channel !== previous.channel) return;
      const rules = selectRules(state);
      if (freshSighting(previous.moves, state.moves, rules) === null) return;
      const theme = getTheme(state.theme);
      const sighting = writeRevealReport(state.moves, state.players, theme, rules);
      if (sighting) setReport({ sighting, theme });
    });
  }, []);
  const close = useCallback(() => setReport(null), []);

  if (!report || !active) return null;
  return <Sighting key={report.sighting.round} report={report.sighting} theme={report.theme} onDone={close} />;
}

interface SightingProps {
  report: RevealReport;
  theme: Theme;
  onDone: () => void;
}

function factsOf({ node, place, transport, arrival, nearest, nextIn }: RevealReport): string[] {
  const facts = place.near ? [`Stop ${node}, near ${place.near}`] : [];
  facts.push(transport ? `Arrived by ${arrival}` : 'Arrived on a hidden ticket');
  if (nearest) facts.push(`${nearest.name} is ${nearest.stops <= 1 ? 'one stop' : `${nearest.stops} stops`} away`);
  if (nextIn !== null) facts.push(`Next sighting in ${nextIn} rounds`);
  return facts;
}

function Sighting({ report, theme, onDone }: SightingProps) {
  const hunted = useRunnerStore((s) => s.myRole === 'culprit');
  const [look] = useState(() => currentLook(useRunnerStore.getState().myRole, theme.id));
  const { node, place, transport, dispatch, round, suspect } = report;
  const facts = useMemo(() => factsOf(report), [report]);
  // Detectives answer while this plays; the map shows where they stood when he was seen.
  const [units] = useState(() =>
    useGameStateStore
      .getState()
      .players.filter((p) => p.role !== 'culprit')
      .map((p) => ({ role: p.role, node: p.position }))
  );
  return (
    <SightingFilm
      node={node}
      themeId={theme.id}
      transport={transport}
      look={look}
      dispatch={dispatch}
      band={hunted ? 'Police band, intercepted' : 'Police band'}
      corner={`Round ${round}`}
      kicker={hunted ? 'They’ve seen you' : `${suspect} sighted`}
      headline={place.name}
      facts={facts}
      units={units}
      onDone={onDone}
    />
  );
}
