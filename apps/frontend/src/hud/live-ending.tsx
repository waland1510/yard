import './live-ending.css';
import { useMemo } from 'react';
import type { ChaseStory } from '../core/chase-story';
import { liveEnding } from '../core/live-ending';
import type { Show } from '../core/radio-lines';
import { characterFor, type Theme } from '../core/theme-registry';
import { PresenterFace } from './presenter-face';

interface LiveEndingProps {
  story: ChaseStory;
  theme: Theme;
  show: Show;
}

function Rose() {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      {[0, 72, 144, 216, 288].map((turn) => (
        <path key={turn} d="M0 -6C-24 -14 -24 -42 0 -44C24 -42 24 -14 0 -6Z" transform={`rotate(${turn})`} />
      ))}
      {[36, 108, 180, 252, 324].map((turn) => (
        <path key={turn} d="M0 -3C-15 -9 -15 -27 0 -29C15 -27 15 -9 0 -3Z" transform={`rotate(${turn})`} />
      ))}
      <circle r={9} />
    </svg>
  );
}

function ParkedStreetcar() {
  return (
    <svg viewBox="-50 -36 100 62" aria-hidden="true">
      <path d="M-8 -19L8 -34M-46 -34H46" fill="none" />
      <path d="M-42 16V-10Q-42 -19 -33 -19H33Q42 -19 42 -10V16Z" />
      <path className="stand-by-stripe" d="M-42 4H42V11H-42Z" />
      <path className="stand-by-glass" d="M-36 -13H-20V0H-36ZM-15 -13H-2V0H-15ZM3 -13H16V0H3ZM21 -13H36V0H21Z" />
      <circle className="stand-by-glass" cx={-24} cy={17} r={6} />
      <circle className="stand-by-glass" cx={24} cy={17} r={6} />
    </svg>
  );
}

/** The last minute of the broadcast, beside the front page. */
export function LiveEnding({ story, theme, show }: LiveEndingProps) {
  const ending = useMemo(() => liveEnding(story, theme, show), [story, theme, show]);
  if (ending.kind === 'stand-by')
    return (
      <section className="stand-by" data-show={theme.id} aria-label={show.channel}>
        {theme.id === 'toronto' ? <ParkedStreetcar /> : <Rose />}
        <p className="stand-by-title">{ending.title}</p>
        <p>{ending.note}</p>
      </section>
    );

  const guest = characterFor(theme, ending.guest);
  return (
    <section className="sofa" data-show={theme.id} aria-label={show.channel}>
      <p className="sofa-title">{show.sofaTitle}</p>
      {ending.interview.map(([question, answer]) => (
        <dl key={question}>
          <dt>
            <PresenterFace theme={theme.id} who="host" className="sofa-face" />
            <span className="visually-hidden">{show.host}: </span>
            <span className="sofa-line">{question}</span>
          </dt>
          <dd>
            <span className="visually-hidden">{guest.name}: </span>
            <span className="sofa-line">{answer}</span>
            <img className="sofa-face" src={guest.image} alt="" />
          </dd>
        </dl>
      ))}
    </section>
  );
}
