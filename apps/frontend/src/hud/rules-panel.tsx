// Game rules: a "Rules" trigger plus the modal it opens. Used in the lobby and in-game.
// Names follow the active theme (e.g. Bellatrix / Floo Network in the Harry Potter theme).

import './rules-panel.css';
import { type GameLength, RULES } from '@yard/shared-utils';
import { useEffect, useRef, useState } from 'react';
import { LENGTH_NAMES } from '../core/game-length';
import type { ThemeName } from '../core/theme-registry';
import { getTheme } from '../core/theme-registry';
import { Icon } from './icons';
import { COLOR, RADIUS } from './tokens';

interface RulesButtonProps {
  themeId: ThemeName | string | undefined;
  length?: GameLength;
  /** Rendered trigger; receives the open handler. */
  renderTrigger: (open: () => void) => React.ReactNode;
}

export function RulesButton({ themeId, length = 'full', renderTrigger }: RulesButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {renderTrigger(() => setOpen(true))}
      {open && <RulesModal themeId={themeId} length={length} onClose={() => setOpen(false)} />}
    </>
  );
}

interface RulesModalProps {
  themeId: RulesButtonProps['themeId'];
  length: GameLength;
  onClose: () => void;
}

export function RulesModal({ themeId, length, onClose }: RulesModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const theme = getTheme(themeId);
  const x = theme.characters.culprit.name;
  const t = theme.transportation;
  const { rounds, reveals, tickets } = RULES[length];
  const other = length === 'full' ? 'quick' : 'full';
  const { detective, culprit } = tickets;

  const playing = window.location.pathname.startsWith('/game/');

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  const sections: { title: string; items: string[] }[] = [
    {
      title: 'Goal',
      items: [
        `${x} hides somewhere in London; up to five detectives hunt them down.`,
        `Detectives win by landing on ${x}'s junction, or by cornering ${x}: no move left on ${x}'s turn.`,
        `${x} wins by staying free for all ${rounds} rounds, or if every detective is stuck with no legal move.`,
      ],
    },
    {
      title: 'Turns',
      items: [
        `Each round ${x} moves first, then every detective in order.`,
        `A move follows one connection from your junction, paying one ticket of that kind: ${t.taxi} (yellow), ${t.bus} (green) or ${t.underground} (red).`,
        'Detectives cannot share a junction. A detective with no affordable move is skipped.',
      ],
    },
    {
      title: 'Tickets',
      items: [
        `Detectives start with ${detective.taxiTickets} ${t.taxi}, ${detective.busTickets} ${t.bus} and ${detective.undergroundTickets} ${t.underground} tickets, and they run out.`,
        `${x} starts with ${culprit.taxiTickets} ${t.taxi}, ${culprit.busTickets} ${t.bus}, ${culprit.undergroundTickets} ${t.underground}, ${culprit.secretTickets} ${t.secret} and ${culprit.doubleTickets} ${t.double}.`,
      ],
    },
    {
      title: `${x}'s tricks`,
      items: [
        `${x} is invisible except on rounds ${reveals.join(', ')}, when their position is revealed.`,
        `A ${t.secret} ticket hides which transport ${x} used.`,
        `A ${t.double} ticket lets ${x} move twice in a row.`,
        `The ${t.river} (blue, dashed) is ${x}'s alone and always costs a ${t.secret} ticket.`,
      ],
    },
    {
      title: LENGTH_NAMES[other],
      items: [
        `A ${other} game lasts ${RULES[other].rounds} rounds, with sightings on rounds ${RULES[other].reveals.join(', ')} and ${other === 'quick' ? 'fewer' : 'more'} tickets.`,
      ],
    },
    {
      title: 'Controls',
      items: [
        'Street view: look around and click a vehicle or station to ride it.',
        'Map: click a highlighted junction to move; on the Google map, right-click any junction for Street View.',
        'Switch between street and map at the top of the screen, or press Tab in the street. Press M to list your moves.',
      ],
    },
  ];

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the click only closes from the backdrop; Escape does the same natively
    <dialog
      ref={ref}
      className="rules"
      aria-modal="true"
      aria-labelledby="rules-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) ref.current?.close();
      }}
    >
      <div style={panel}>
        <div style={header}>
          <h2 id="rules-title" style={title}>
            How to play
          </h2>
          <button type="button" style={close} onClick={() => ref.current?.close()} aria-label="Close rules">
            <Icon name="close" size={15} />
          </button>
        </div>
        <div style={body}>
          <a href="/training" style={lesson} target={playing ? '_blank' : undefined} rel="noreferrer">
            <Icon name="torch" size={22} />
            Rather learn on the job? Play your first case
          </a>
          {sections.map((section) => (
            <section key={section.title} style={sectionStyle}>
              <h3 style={sectionTitle}>{section.title}</h3>
              <ul style={list}>
                {section.items.map((item) => (
                  <li key={item} style={listItem}>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}

const panel: React.CSSProperties = {
  maxHeight: 'calc(100dvh - 32px)',
  display: 'flex',
  flexDirection: 'column',
  background: COLOR.panel,
  color: COLOR.fg,
  border: `1px solid ${COLOR.hairline}`,
  borderRadius: RADIUS.dock,
  boxShadow: '0 20px 80px rgba(0,0,0,0.6)',
};

const header: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '18px 20px 12px',
  borderBottom: `1px solid ${COLOR.hairline}`,
};

const title: React.CSSProperties = { margin: 0, fontSize: 18, fontWeight: 700 };

const close: React.CSSProperties = {
  display: 'grid',
  placeItems: 'center',
  width: 44,
  height: 44,
  border: 0,
  borderRadius: RADIUS.control,
  background: COLOR.pill,
  color: COLOR.fg,
  cursor: 'pointer',
};

const body: React.CSSProperties = { overflowY: 'auto', padding: '6px 20px 20px' };

const lesson: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  minHeight: 48,
  marginTop: 12,
  padding: '8px 14px',
  background: '#f1e7d0',
  color: '#26222b',
  fontSize: 15,
  fontWeight: 700,
  textDecoration: 'none',
};

const sectionStyle: React.CSSProperties = { marginTop: 14 };

const sectionTitle: React.CSSProperties = {
  margin: '0 0 6px',
  fontSize: 11,
  letterSpacing: 1.6,
  textTransform: 'uppercase',
  color: COLOR.gold,
  fontWeight: 700,
};

const list: React.CSSProperties = { margin: 0, paddingLeft: 18 };

const listItem: React.CSSProperties = { fontSize: 13.5, lineHeight: 1.55, color: COLOR.fg2, marginTop: 3 };
