import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { isServerAwake } from '../net/rest-client';
import { Tour } from './tour';

export function TourPage() {
  const navigate = useNavigate();
  useEffect(() => {
    void isServerAwake();
    const before = document.title;
    document.title = 'A look around Scotland Yard';
    return () => {
      document.title = before;
    };
  }, []);
  return (
    <Tour
      onLeave={() => navigate('/')}
      leaveLabel="Close"
      finale={
        <>
          <button type="button" data-primary onClick={() => navigate('/')}>
            Start playing
          </button>
          <button type="button" onClick={() => navigate('/training')}>
            Take your first case
          </button>
          <button type="button" onClick={() => navigate('/daily')}>
            Today’s case
          </button>
        </>
      }
    />
  );
}
