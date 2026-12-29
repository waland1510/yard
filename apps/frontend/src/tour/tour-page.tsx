import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { wording } from '../i18n/wording';
import { isServerAwake } from '../net/rest-client';
import { Tour } from './tour';

const t = wording().tour;

export function TourPage({ canWalk }: { canWalk: boolean }) {
  const navigate = useNavigate();
  useEffect(() => {
    void isServerAwake();
    const before = document.title;
    document.title = t.tab;
    return () => {
      document.title = before;
    };
  }, []);
  return (
    <Tour
      onLeave={() => navigate('/')}
      leaveLabel={t.close}
      finale={
        <>
          <button type="button" data-primary onClick={() => navigate('/')}>
            {t.startPlaying}
          </button>
          <button type="button" onClick={() => navigate('/training')}>
            {t.firstCase}
          </button>
          <button type="button" onClick={() => navigate('/daily')}>
            {t.today}
          </button>
          {canWalk && (
            <button type="button" onClick={() => navigate('/tour')}>
              {t.onFoot}
            </button>
          )}
        </>
      }
    />
  );
}
