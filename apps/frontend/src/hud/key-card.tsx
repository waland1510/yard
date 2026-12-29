import './key-card.css';
import { useEffect, useState } from 'react';
import { wording } from '../i18n/wording';
import { useRunnerStore } from '../stores/runner-store';
import { isTypingTarget } from './typing-target';

const { help } = wording().settings;
const { specials } = wording().table;

type Key = keyof typeof help.keys | 'secret' | 'double';

export const MAP_KEYS: readonly Key[] = ['m', 'space', 's', 'o'];
export const STREET_KEYS: readonly Key[] = [
  'walk',
  'run',
  'jump',
  'crouch',
  'use',
  'closer',
  'torch',
  'secret',
  'double',
  'tab',
  'm',
  'h',
  'o',
  'esc',
];

const SPECIALS: Partial<Record<Key, readonly [string, string]>> = {
  secret: ['1', specials.secretHint],
  double: ['2', specials.doubleHint],
};

export function KeyList({ keys }: { keys: readonly Key[] }) {
  const isCulprit = useRunnerStore((s) => s.myRole === 'culprit');
  return (
    <dl className="key-list">
      {keys.map((key) => {
        const special = SPECIALS[key];
        if (special && !isCulprit) return null;
        const [cap, does] = special ?? help.keys[key as keyof typeof help.keys];
        return (
          <div key={key}>
            <dt>
              <kbd>{cap}</kbd>
            </dt>
            <dd>{does}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export function KeyCard() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'KeyH' || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.defaultPrevented || isTypingTarget(event.target)) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      event.preventDefault();
      setOpen((now) => !now);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  if (!open) return null;
  return (
    <aside className="key-card hud-glass" aria-label={help.keysTitle}>
      <h2>{help.keysTitle}</h2>
      <KeyList keys={STREET_KEYS} />
    </aside>
  );
}
