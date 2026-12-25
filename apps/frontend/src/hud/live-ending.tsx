import './live-ending.css';
import { useMemo } from 'react';
import type { ChaseStory } from '../core/chase-story';
import { liveEnding } from '../core/live-ending';
import { LIVE_SHOW } from '../core/radio-lines';
import { characterFor, type Theme } from '../core/theme-registry';
import { PresenterFace } from './presenter-face';

interface LiveEndingProps {
  story: ChaseStory;
  theme: Theme;
}

/** The last minute of the broadcast, beside the front page. */
export function LiveEnding({ story, theme }: LiveEndingProps) {
  const ending = useMemo(() => liveEnding(story, theme), [story, theme]);
  if (ending.kind === 'stand-by')
    return (
      <section className="stand-by" aria-label={LIVE_SHOW.channel}>
        <svg viewBox="-50 -50 100 100" aria-hidden="true">
          {[0, 72, 144, 216, 288].map((turn) => (
            <path key={turn} d="M0 -6C-24 -14 -24 -42 0 -44C24 -42 24 -14 0 -6Z" transform={`rotate(${turn})`} />
          ))}
          {[36, 108, 180, 252, 324].map((turn) => (
            <path key={turn} d="M0 -3C-15 -9 -15 -27 0 -29C15 -27 15 -9 0 -3Z" transform={`rotate(${turn})`} />
          ))}
          <circle r={9} />
        </svg>
        <p className="stand-by-title">{ending.title}</p>
        <p>{ending.note}</p>
      </section>
    );

  const guest = characterFor(theme, ending.guest);
  return (
    <section className="sofa" aria-label={LIVE_SHOW.channel}>
      <p className="sofa-title">{LIVE_SHOW.sofaTitle}</p>
      {ending.interview.map(([question, answer]) => (
        <dl key={question}>
          <dt>
            <PresenterFace who="caesar" className="sofa-face" />
            <span className="visually-hidden">{LIVE_SHOW.caesar}: </span>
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
