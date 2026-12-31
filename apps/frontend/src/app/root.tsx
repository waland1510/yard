import { lazy, StrictMode, Suspense, useCallback, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { needsStillImages } from '../core/device-surface';
import { SetupFlow } from '../setup/setup-flow';
import { PICTURES } from '../tour/pictures';
import { ErrorBoundary } from './error-boundary';

// A shared daily case opens on a phone in seconds: it must not wait for the 3D city.
const BroadcastPage = lazy(async () => ({ default: (await import('../broadcast/broadcast-page')).BroadcastPage }));
const Game = lazy(async () => ({ default: (await import('./game')).Game }));
const DailyPage = lazy(async () => ({ default: (await import('../daily/daily-page')).DailyPage }));
const ChallengePage = lazy(async () => ({ default: (await import('../setup/challenge-page')).ChallengePage }));
const TrainingPage = lazy(async () => ({ default: (await import('../training/training-page')).TrainingPage }));
const TourPage = lazy(async () => ({ default: (await import('../tour/tour-page')).TourPage }));

function SetupRoute() {
  const navigate = useNavigate();
  return (
    <SetupFlow
      onStart={({ channel, role, name, theme }) => {
        const params = new URLSearchParams({ role, name, theme });
        navigate(`/game/${encodeURIComponent(channel)}?${params.toString()}`);
      }}
    />
  );
}

/** Keep pictures available even if a browser advertises WebGL but cannot open a context. */
function TourRoute() {
  const { hash } = useLocation();
  const [canWalk, setCanWalk] = useState(() => !needsStillImages());
  const showPictures = useCallback(() => setCanWalk(false), []);
  return canWalk && hash !== PICTURES ? <Game onNoWebGL={showPictures} /> : <TourPage canWalk={canWalk} />;
}

export function Root() {
  return (
    <StrictMode>
      <ErrorBoundary>
        <BrowserRouter>
          <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<SetupRoute />} />
              <Route path="/daily" element={<DailyPage />} />
              <Route path="/challenge" element={<ChallengePage />} />
              <Route path="/tour" element={<TourRoute />} />
              <Route path="/training" element={<TrainingPage />} />
              <Route path="/watch/:token" element={<BroadcastPage />} />
              <Route path="/game/:channel" element={<Game />} />
              <Route path="*" element={<SetupRoute />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ErrorBoundary>
    </StrictMode>
  );
}
