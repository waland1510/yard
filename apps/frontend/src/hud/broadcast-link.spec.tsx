import { act, cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
import { installDialog } from '../test/dialog';
import { installMatchMedia } from '../test/match-media';
import { SettingsPanel } from './settings-panel';

const t = wording().settings.atTheTable.broadcast;
const token = '6da040bc-141f-4f6e-97f1-f4a907d6a5cd';

afterEach(() => {
  cleanup();
  useGameStateStore.getState().setChannel('');
  vi.unstubAllGlobals();
});

it('settings_broadcast_sharesOnlyTheWatchCapability', async () => {
  installDialog();
  installMatchMedia(true);
  const request = vi.fn(async () => Response.json({ token }));
  const share = vi.fn(async () => undefined);
  vi.stubGlobal('fetch', request);
  vi.stubGlobal('navigator', { share, maxTouchPoints: 5 });
  useGameStateStore.getState().setChannel('private');
  render(
    <MemoryRouter>
      <SettingsPanel onClose={vi.fn()} onRules={vi.fn()} />
    </MemoryRouter>
  );
  expect(request).not.toHaveBeenCalled();
  await act(async () => screen.getByText(t.create).click());
  expect(request).toHaveBeenCalledWith(
    expect.stringContaining('/api/games/private/broadcast'),
    expect.objectContaining({ method: 'POST' })
  );
  const url = `${window.location.origin}/watch/${token}`;
  const watch = screen.getByRole('link', { name: t.watch });
  expect(watch.getAttribute('href')).toBe(url);
  expect(watch.getAttribute('rel')).toBe('noreferrer');
  await act(async () => screen.getByText(t.share).click());
  expect(share).toHaveBeenCalledWith({ url, text: t.watch });
  act(() => useGameStateStore.getState().setChannel('mock-demo'));
  expect(screen.queryByText(t.share)).toBeNull();
  expect(screen.queryByText(t.create)).toBeNull();
});
