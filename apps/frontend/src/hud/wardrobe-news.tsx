import './wardrobe-news.css';
import { useMemo, useState } from 'react';
import type { CaseOutcome } from '../core/career';
import { playClothes } from '../core/career-sound';
import type { Medal } from '../core/medals';
import { isEarned, isWorn, newlyEarned, progressFrom, type WardrobeItem } from '../core/wardrobe';
import { wording } from '../i18n/wording';
import { useCareerStore } from '../stores/career-store';
import { useMedalStore } from '../stores/medal-store';
import { useWardrobeStore } from '../stores/wardrobe-store';

const t = wording().endgame.wardrobe;

interface WardrobeNewsProps {
  outcome: CaseOutcome | null;
  medals: readonly Medal[];
  wonBefore: ReadonlySet<string>;
}

/** What the finished game added to the wardrobe, with a way to try it on for the film. */
export function WardrobeNews({ outcome, medals, wonBefore }: WardrobeNewsProps) {
  const fresh = useMemo(() => {
    const ranks = (rank: number) => ({ detective: 0, fugitive: 0, [outcome?.record.side ?? 'detective']: rank });
    return newlyEarned(
      { ranks: ranks(outcome?.before.rank ?? 0), medals: wonBefore },
      { ranks: ranks(outcome?.after.rank ?? 0), medals: new Set([...wonBefore, ...medals.map(({ id }) => id)]) }
    );
  }, [outcome, medals, wonBefore]);
  if (fresh.length === 0) return null;
  return (
    <ul className="medal-list wardrobe-news" aria-label={t.label}>
      {fresh.map((item) => (
        <News key={`${item.type}-${item.id}`} item={item} />
      ))}
    </ul>
  );
}

function News({ item }: { item: WardrobeItem }) {
  const worn = useWardrobeStore((s) => isWorn(item, s.worn));
  const wear = useWardrobeStore((s) => s.wear);
  const games = useCareerStore((s) => s.games);
  const won = useMedalStore((s) => s.won);
  const [changed, setChanged] = useState(false);
  const kept = useMemo(() => isEarned(item, progressFrom(games, won)), [item, games, won]);
  const outfit = item.type === 'outfit';
  return (
    <li className="medal" data-won="true">
      <span className="medal-face wardrobe-newsFace" aria-hidden="true">
        {item.icon}
      </span>
      <span className="medal-text">
        <strong>
          {item.name}
          <em className="medal-new">{outfit ? t.newOutfit : t.newVehicle}</em>
        </strong>
        <span>{changed ? (outfit ? t.outfitOn : t.vehicleOn) : item.line}</span>
      </span>
      {kept && (
        <button
          type="button"
          className="wardrobe-wear"
          disabled={worn}
          onClick={() => {
            wear(item);
            setChanged(true);
            playClothes();
          }}
        >
          {worn ? t.worn : outfit ? t.wear : t.use}
        </button>
      )}
    </li>
  );
}
