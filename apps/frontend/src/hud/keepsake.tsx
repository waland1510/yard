import './keepsake.css';
import type { Player } from '@yard/shared-utils';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ChaseStory } from '../core/chase-story';
import type { KeepsakeKind } from '../core/keepsake';
import type { Theme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
import { KeepsakePage } from './keepsake-page';
import { PAGE } from './keepsake-sheet';
import { photograph, savePicture } from './save-picture';

const t = wording().endgame.keepsake;

const SHARPNESS = 2;

export const KEEPSAKE_COPY: Record<KeepsakeKind, { open: string; title: string; file: string }> = {
  chart: { ...t.chart, file: 'star-chart.png' },
  album: { ...t.album, file: 'sticker-album.png' },
  score: { ...t.score, file: 'scorecard.png' },
};

interface KeepsakeDialogProps {
  kind: KeepsakeKind;
  story: ChaseStory;
  players: readonly Player[];
  theme: Theme;
  onClose: () => void;
}

/** Shows Mr. X's hidden stops, so it draws nothing until the game is over. */
export function KeepsakeDialog(props: KeepsakeDialogProps) {
  const finished = useGameStateStore((s) => s.status === 'finished');
  return finished ? <Keepsake {...props} /> : null;
}

function Keepsake({ kind, story, players, theme, onClose }: KeepsakeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pageRef = useRef<SVGSVGElement>(null);
  const mounted = useRef(true);
  const [opener] = useState(() => document.activeElement);
  const [date] = useState(() => new Date());
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const { title, file } = KEEPSAKE_COPY[kind];

  useLayoutEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [opener]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const save = async () => {
    if (!pageRef.current) return;
    setSaving(true);
    setStatus('');
    let news = t.failed;
    try {
      const picture = await photograph(pageRef.current, PAGE.width * SHARPNESS, PAGE.height * SHARPNESS);
      if (picture) news = (await savePicture(picture, file, { title })) === 'saved' ? t.saved : '';
    } catch (error) {
      console.error('Keepsake: no picture', error);
    }
    if (!mounted.current) return;
    setStatus(news);
    setSaving(false);
  };

  return (
    <dialog ref={dialogRef} className="keepsake" data-kind={kind} aria-label={title} onClose={onClose}>
      <KeepsakePage ref={pageRef} kind={kind} story={story} players={players} theme={theme} date={date} />
      <div className="keepsake-buttons">
        <button
          type="button"
          className="endgame-button endgame-button--primary"
          disabled={saving}
          onClick={() => void save()}
        >
          {t.save}
        </button>
        <button type="button" className="endgame-button" onClick={() => dialogRef.current?.close()}>
          {t.close}
        </button>
        <p className="endgame-status" role="status">
          {status}
        </p>
      </div>
    </dialog>
  );
}
