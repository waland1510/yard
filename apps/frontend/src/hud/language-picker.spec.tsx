import { fireEvent, render, screen } from '@testing-library/react';
import { chooseLanguage } from '../i18n/languages';
import { LanguagePicker } from './language-picker';

vi.mock('../i18n/languages', async (original) => ({
  ...(await original<typeof import('../i18n/languages')>()),
  chooseLanguage: vi.fn(),
}));

describe('LanguagePicker', () => {
  it('languagePicker_open_listsEveryLanguageUnderItsOwnName', () => {
    render(<LanguagePicker />);
    expect(screen.getAllByRole('option').map(({ textContent }) => textContent)).toEqual([
      'English',
      'Українська',
      'Polski',
      'Français',
      'Deutsch',
    ]);
    expect((screen.getByRole('combobox', { name: 'Language' }) as HTMLSelectElement).value).toBe('en');
  });

  it('languagePicker_choosingAnother_asksForThatLanguage', () => {
    render(<LanguagePicker />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'uk' } });
    expect(chooseLanguage).toHaveBeenCalledExactlyOnceWith('uk');
  });
});
