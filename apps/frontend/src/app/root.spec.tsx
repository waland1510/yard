// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { wording } from '../i18n/wording';
import { installDialog } from '../test/dialog';
import { installMatchMedia } from '../test/match-media';
import { SCENES } from '../tour/scenes';
import { Root } from './root';

vi.mock('./game', () => ({ Game: () => <h1>The street</h1> }));
vi.mock('../net/rest-client', async (load) => ({ ...(await load<object>()), isServerAwake: vi.fn(async () => true) }));

const PICTURES = SCENES[0].title;

function visit(address: string, { touch = false, has3d = true, saveData = false } = {}) {
  installMatchMedia(touch);
  vi.stubGlobal('navigator', { maxTouchPoints: touch ? 5 : 0, connection: { saveData } });
  if (has3d) vi.stubGlobal('WebGL2RenderingContext', class {});
  window.history.replaceState(null, '', address);
  render(<Root />);
  return screen.findByRole('heading', {}, { timeout: 5000 });
}

beforeEach(() => {
  installDialog();
  delete (window as { ontouchstart?: unknown }).ontouchstart;
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

describe('the tour', () => {
  it.each([
    ['atADesk', '/tour', {}, 'The street'],
    ['whereTheAddressAsksForPictures', '/tour#pictures', {}, PICTURES],
    ['onAPhone', '/tour', { touch: true }, 'The street'],
    ['onAPhoneChoosingPictures', '/tour#pictures', { touch: true }, PICTURES],
    ['onAPhoneWithout3d', '/tour', { touch: true, has3d: false }, PICTURES],
    ['withDataSaver', '/tour', { touch: true, saveData: true }, PICTURES],
    ['without3d', '/tour', { has3d: false }, PICTURES],
  ])('tourRoute_%s_opens', async (_, address, device, heading) => {
    expect((await visit(address, device)).textContent).toBe(heading);
  });

  it('tourRoute_afterThePictures_offersTheWalkWhereItCanBeTaken', async () => {
    await visit('/tour#pictures');
    const dialog = screen.getByRole('dialog');
    for (const _ of SCENES) fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    const button = screen.queryByRole('button', { name: wording().tour.onFoot });
    expect(button).toBeTruthy();
    if (button) fireEvent.click(button);
    expect((await screen.findByRole('heading')).textContent).toBe('The street');
  });
});
