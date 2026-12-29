import { useEffect, useRef } from 'react';
import type { ThemeName } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { Icon } from './icons';
import { COLOR, FONT, RADIUS, SHADOW } from './tokens';
import './intro.css';

interface IntroProps {
  theme: ThemeName;
  touch: boolean;
  onDismiss: () => void;
}

const t = wording().table.intro;

export function Intro({ theme, touch, onDismiss }: IntroProps) {
  const hints = touch ? t.touch : t.mouse;
  const enterRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    enterRef.current?.focus();
  }, []);

  return (
    <div className="street-intro" style={overlay}>
      {!touch && <div className="street-intro-backdrop" onClick={onDismiss} aria-hidden="true" />}
      <div className="street-intro-card" style={card}>
        <div>
          <p style={eyebrow}>{t.kicker}</p>
          <h1 style={title}>
            {t.title}
            <span style={{ color: COLOR.gold }}>.</span>
          </h1>
          <p style={subtitle}>{t.text(theme)}</p>
        </div>
        <div className="street-intro-keys" style={{ borderColor: COLOR.hairline }}>
          <p style={label}>{t.controls}</p>
          <dl style={controls}>
            {hints.map(([key, action]) => (
              <div key={key} style={controlRow}>
                <dt>
                  <kbd style={kbd}>{key}</kbd>
                </dt>
                <dd style={controlText}>{action}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <button ref={enterRef} type="button" className="hud-pill-gold" style={enterButton} onClick={onDismiss}>
            {t.enter}
            <Icon name="arrowRight" size={16} />
          </button>
          {!touch && <p style={hint}>{t.outside}</p>}
        </div>
      </div>
    </div>
  );
}

const overlay: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 6,
  display: 'flex',
  overflowY: 'auto',
  background: 'rgba(6, 10, 16, 0.62)',
  backdropFilter: 'blur(3px)',
  color: COLOR.fg,
  fontFamily: FONT.ui,
};

const card: React.CSSProperties = {
  background: COLOR.panel,
  border: `1px solid ${COLOR.hairline}`,
  borderRadius: RADIUS.dock,
  boxShadow: SHADOW.dock,
  textAlign: 'left',
};

const eyebrow: React.CSSProperties = {
  font: `600 11px ${FONT.mono}`,
  letterSpacing: '.14em',
  textTransform: 'uppercase',
  color: COLOR.gold,
};

const title: React.CSSProperties = {
  marginTop: 'var(--street-intro-title-gap)',
  fontSize: 'clamp(30px, 5vw, 44px)',
  fontWeight: 800,
  letterSpacing: '-0.03em',
  lineHeight: 1.08,
};

const subtitle: React.CSSProperties = {
  marginTop: 12,
  fontSize: 15,
  lineHeight: 1.6,
  color: COLOR.fg2,
};

const label: React.CSSProperties = {
  marginBottom: 14,
  font: `600 11px ${FONT.mono}`,
  letterSpacing: '.14em',
  textTransform: 'uppercase',
  color: COLOR.fg2,
};

const controls: React.CSSProperties = {
  display: 'grid',
  gap: 'var(--street-intro-row-gap)',
};

const controlRow: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '70px 1fr',
  alignItems: 'center',
  gap: 16,
};

const controlText: React.CSSProperties = {
  fontSize: 14,
  lineHeight: 1.45,
};

const kbd: React.CSSProperties = {
  display: 'block',
  padding: 'var(--street-intro-key-pad) 8px',
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.2)',
  borderRadius: RADIUS.chip,
  font: `600 11px ${FONT.mono}`,
  textAlign: 'center',
};

const enterButton: React.CSSProperties = {
  minHeight: 48,
  marginTop: 'calc(var(--street-intro-gap) + 4px)',
  padding: '12px 22px',
  background: COLOR.gold,
  color: COLOR.onGold,
  border: 0,
  borderRadius: RADIUS.control,
  font: `700 14px ${FONT.ui}`,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 16,
};

const hint: React.CSSProperties = {
  marginTop: 12,
  fontSize: 12,
  color: COLOR.fg2,
};
