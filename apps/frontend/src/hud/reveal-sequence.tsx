import type { Player } from '@yard/shared-utils';
import { useCallback, useEffect, useState } from 'react';
import { characterPerson, personOf } from '../core/cast';
import { landmarkNear } from '../core/chase-story';
import { culpritEscaped } from '../core/move-validator';
import { warmUpRadioVoice } from '../core/radio-voice';
import { freshSighting, type RevealReport, writeRevealReport } from '../core/reveal-report';
import { getTheme, type Theme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { currentLook } from '../stores/wardrobe-store';
import { SightingFilm } from './sighting-film';

const t = wording().table.sighting;

/** Cuts in whenever Mr. X surfaces: silence, the radio, then a camera finding him. */
export function RevealSequence() {
  const [report, setReport] = useState<{ sighting: RevealReport; facts: string[]; theme: Theme } | null>(null);
  const active = useGameStateStore((s) => s.status === 'active');

  useEffect(() => {
    warmUpRadioVoice();
    return useGameStateStore.subscribe((state, previous) => {
      if (state.moves === previous.moves || state.channel !== previous.channel) return;
      const rules = selectRules(state);
      // His last move ends the game, and the end screen shows where he was.
      if (freshSighting(previous.moves, state.moves, rules) === null || culpritEscaped(state.moves, rules)) return;
      const theme = getTheme(state.theme);
      const sighting = writeRevealReport(state.moves, state.players, theme, rules, state.channel);
      if (sighting) setReport({ sighting, facts: factsOf(sighting, state.players, theme), theme });
    });
  }, []);
  const close = useCallback(() => setReport(null), []);

  if (!report || !active) return null;
  const { sighting, facts, theme } = report;
  return <Sighting key={sighting.round} report={sighting} facts={facts} theme={theme} onDone={close} />;
}

interface SightingProps {
  report: RevealReport;
  facts: readonly string[];
  theme: Theme;
  onDone: () => void;
}

function factsOf(
  { node, transport, nearest, nextIn }: RevealReport,
  players: readonly Player[],
  theme: Theme
): string[] {
  const near = landmarkNear(node);
  const facts = near === null ? [] : [t.at({ node, theme: theme.id }, { node: near, theme: theme.id })];
  facts.push(t.arrived(theme.id, transport));
  if (nearest) facts.push(t.nearest(personOf(nearest.role, players, theme), nearest.stops));
  if (nextIn !== null) facts.push(t.next(nextIn));
  return facts;
}

function Sighting({ report, facts, theme, onDone }: SightingProps) {
  const hunted = useRunnerStore((s) => s.myRole === 'culprit');
  const [look] = useState(() => currentLook(useRunnerStore.getState().myRole, theme.id));
  const { node, place, transport, dispatch, round, drums } = report;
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
      drums={drums}
      band={hunted ? t.bandForFugitive : t.band}
      corner={t.corner(round)}
      kicker={hunted ? t.kickerForFugitive : t.kicker(characterPerson(theme, 'culprit'))}
      headline={place.name}
      facts={facts}
      units={units}
      onDone={onDone}
    />
  );
}
