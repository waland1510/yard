import './tour-walk.css';
import { useEffect, useRef } from 'react';
import { Icon } from '../hud/icons';
import { wording } from '../i18n/wording';

const { walk: t, toMenu } = wording().tour;

interface TourWelcomeProps {
  onBegin: () => void;
  onPictures: () => void;
  onLeave: () => void;
}

export function TourWelcome({ onBegin, onPictures, onLeave }: TourWelcomeProps) {
  const beginRef = useRef<HTMLButtonElement>(null);
  useEffect(() => beginRef.current?.focus(), []);
  return (
    <div className="tour-welcome">
      <section aria-labelledby="tour-welcome-title">
        <p className="tour-kicker">{t.kicker}</p>
        <h1 id="tour-welcome-title">
          {t.title}
          <span>.</span>
        </h1>
        <p>{t.about}</p>
        <button ref={beginRef} type="button" data-primary onClick={onBegin}>
          {t.begin} <Icon name="arrowRight" size={16} />
        </button>
        <div>
          <button type="button" onClick={onPictures}>
            {t.pictures}
          </button>
          <button type="button" onClick={onLeave}>
            {toMenu}
          </button>
        </div>
      </section>
    </div>
  );
}
