import { render, screen } from '@testing-library/react';
import { medalLore } from '../core/medal-lore';
import { MEDALS } from '../core/medals';
import { MedalArt } from './medal-art';
import { designFor, hasDesign } from './medal-designs';

const markup = (id: string, locked = false) =>
  render(<MedalArt id={id} locked={locked} label={id} />).container.innerHTML;

describe('MedalArt', () => {
  it.each(MEDALS.map(({ id }) => id))('medalArt_for %s_hasItsOwnDrawingAndStory', (id) => {
    expect(hasDesign(id)).toBe(true);
    expect(medalLore(id)?.story).toBeTruthy();
    expect(medalLore(id)?.drawing).toBeTruthy();
    render(<MedalArt id={id} label="medal" />);
    expect(screen.getByRole('img', { name: 'medal' })).toBeTruthy();
  });

  it('medalArt_acrossTheCollection_repeatsNoShapeOrScene', () => {
    const designs = MEDALS.map(({ id }) => designFor(id));
    expect(new Set(designs.map(({ shape }) => shape)).size).toBe(MEDALS.length);
    expect(new Set(designs.map(({ scene }) => scene)).size).toBe(MEDALS.length);
  });

  it.each(['no-such-medal', 'constructor', ''])('medalArt_withUnknownId "%s"_drawsAPlainMedal', (id) => {
    expect(hasDesign(id)).toBe(false);
    expect(medalLore(id)).toBeUndefined();
    render(<MedalArt id={id} label="medal" />);
    expect(screen.getByRole('img', { name: 'medal' })).toBeTruthy();
  });

  it('medalArt_severalOnOnePage_shareNoGradientIds', () => {
    const { container } = render(
      <>
        {MEDALS.map(({ id }) => (
          <MedalArt key={id} id={id} />
        ))}
        <MedalArt id={MEDALS[0].id} />
      </>
    );
    const ids = Array.from(container.innerHTML.matchAll(/ id="([^"]+)"/g), ([, id]) => id);
    expect(ids.length).toBeGreaterThan(MEDALS.length);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('medalArt_inEveryDrawing_usesNoEmojiOrOutsideImage', () => {
    for (const { id } of MEDALS) expect(markup(id)).not.toMatch(/\p{Extended_Pictographic}|<image|href=/u);
  });

  it('medalArt_whenLocked_keepsThePictureSecret', () => {
    expect(markup('river-rat', true)).not.toMatch(/gradient|clip-path/i);
  });
});
