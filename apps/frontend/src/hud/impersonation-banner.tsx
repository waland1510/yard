// Top-center banner shown while the local user is impersonating another detective.
// Visible perspective-switch indicator with a single-click "return to your view" button.

import './impersonation-banner.css';
import { personOf } from '../core/cast';
import { characterFor, getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { Icon } from './icons';

const t = wording().table.impersonation;

export function ImpersonationBanner() {
  const myRole = useRunnerStore((s) => s.myRole);
  const viewingAs = useRunnerStore((s) => s.viewingAs);
  const setViewingAs = useRunnerStore((s) => s.setViewingAs);
  const surface = useRunnerStore(selectActiveSurface);
  const themeId = useGameStateStore((s) => s.theme);
  const players = useGameStateStore((s) => s.players);
  const theme = getTheme(themeId);

  if (!viewingAs || !myRole || viewingAs === myRole) return null;

  const { name } = personOf(viewingAs, players, theme);
  const character = characterFor(theme, viewingAs);

  return (
    <div className="playing-as" data-surface={surface}>
      <img
        src={character.image}
        alt=""
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
        }}
      />
      <div>
        <small>{t.kicker}</small>
        <p>
          <strong title={name} dir="auto">
            {name}
          </strong>
          {character.name !== name && <span>· {character.name}</span>}
        </p>
      </div>
      <button type="button" aria-label={t.back} title={t.back} onClick={() => setViewingAs(myRole)}>
        <Icon name="close" size={16} />
        <span>{t.back}</span>
      </button>
    </div>
  );
}
