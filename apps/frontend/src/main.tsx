import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { ErrorBoundary } from './app/error-boundary';
import { SetupFlow } from './setup/setup-flow';
import './styles.css';

// A shared daily case opens on a phone in seconds: it must not wait for the 3D city.
const Game = lazy(async () => ({ default: (await import('./app/game')).Game }));
const DailyPage = lazy(async () => ({ default: (await import('./daily/daily-page')).DailyPage }));
const ChallengePage = lazy(async () => ({ default: (await import('./setup/challenge-page')).ChallengePage }));
const TrainingPage = lazy(async () => ({ default: (await import('./training/training-page')).TrainingPage }));
const TourPage = lazy(async () => ({ default: (await import('./tour/tour-page')).TourPage }));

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

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('#root element missing');
const root = createRoot(rootEl);
root.render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<SetupRoute />} />
            <Route path="/daily" element={<DailyPage />} />
            <Route path="/challenge" element={<ChallengePage />} />
            <Route path="/tour" element={<TourPage />} />
            <Route path="/training" element={<TrainingPage />} />
            <Route path="/game/:channel" element={<Game />} />
            <Route path="*" element={<SetupRoute />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);
