// Game rules: a "Rules" trigger plus the modal it opens. Used in the lobby and in-game.
// Names follow the active theme (e.g. Bellatrix / Floo Network in the Harry Potter theme).

import './rules-panel.css';
import { type GameLength, RULES } from '@yard/shared-utils';
import { useEffect, useRef, useState } from 'react';
import type { ThemeName } from '../core/theme-registry';
import { getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { Icon } from './icons';
import { COLOR, RADIUS } from './tokens';

const t = wording().settings.rules;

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
  const playing = window.location.pathname.startsWith('/game/');

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  const other = length === 'full' ? 'quick' : 'full';
  const sections = t.sections(getTheme(themeId).id, RULES[length], RULES[other]);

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
            {t.title}
          </h2>
          <button type="button" style={close} onClick={() => ref.current?.close()} aria-label={t.close}>
            <Icon name="close" size={15} />
          </button>
        </div>
        <div style={body}>
          <a href="/training" style={lesson} target={playing ? '_blank' : undefined} rel="noreferrer">
            <Icon name="torch" size={22} />
            {t.lesson}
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
