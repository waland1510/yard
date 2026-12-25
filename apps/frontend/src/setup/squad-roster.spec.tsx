import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { RoleType } from '@yard/shared-utils';
import { DETECTIVES } from '../core/cast';
import type { SquadNames } from '../core/squad-names';
import { getTheme, type ThemeName } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { useRunnerStore } from '../stores/runner-store';
import { SquadRoster } from './squad-roster';

const { silly } = wording().names;

interface Setting {
  role?: RoleType;
  name?: string;
  world?: ThemeName;
  remembered?: SquadNames;
}

function assemble({ role = 'detective1', name = 'Val', world = 'classic', remembered = {} }: Setting = {}) {
  useRunnerStore.setState({ squadNames: remembered });
  render(<SquadRoster theme={getTheme(world)} role={role} name={name} />);
}

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const press = (name: string) => fireEvent.click(button(name));
const field = () => screen.getByRole<HTMLInputElement>('textbox');
const squad = () =>
  screen.getAllByRole('button', { name: /^Rename / }).map((face) => face.getAttribute('aria-label')?.slice(7));
const kept = () => useRunnerStore.getState().squadNames;

function rename(who: string, name: string) {
  press(`Rename ${who}`);
  fireEvent.change(field(), { target: { value: name } });
  press('Save the name');
}

describe('SquadRoster', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it.each<[RoleType, string, string[]]>([
    ['detective2', 'Your squad', ['Hunch', 'Bailey', 'Docket', 'Trifle']],
    ['culprit', 'Hot on your heels', ['Hunch', 'Pearl', 'Bailey', 'Docket', 'Trifle']],
  ])('squadRoster_for %s_introduces %s', (role, title, names) => {
    assemble({ role });
    expect(screen.getByRole('region', { name: title })).toBeTruthy();
    expect(squad()).toEqual(names);
    expect(button('Rename Bailey').textContent).toBe('Baileythirty years in');
  });

  it('squadRoster_namingADetective_putsTheNicknameOnTheirFaceAndRemembersIt', () => {
    assemble();
    press('Rename Pearl');
    expect(field().getAttribute('aria-label')).toBe('A new name for Pearl');
    expect(field().value).toBe('Pearl');
    expect(screen.getByText('Clear it to go back to Pearl')).toBeTruthy();

    fireEvent.change(field(), { target: { value: '  Miss   Marble ' } });
    press('Save the name');
    expect(squad()).toEqual(['Miss Marble', 'Bailey', 'Docket', 'Trifle']);
    expect(kept()).toEqual({ classic: { detective2: 'Miss Marble' } });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(document.activeElement).toBe(button('Rename Miss Marble'));
  });

  it.each([
    ['nothing', '  '],
    ['the name they came with', 'PEARL'],
  ])('squadRoster_givingADetective %s_bringsBackTheirOwnName', (_, typed) => {
    assemble({ remembered: { classic: { detective2: 'Biscuit', detective3: 'Kipper' } } });
    rename('Biscuit', typed);
    expect(squad()).toEqual(['Pearl', 'Kipper', 'Docket', 'Trifle']);
    expect(kept()).toEqual({ classic: { detective3: 'Kipper' } });
  });

  it.each([
    ['your own name', 'val', 'Somebody already goes by that'],
    ['the character you play', 'Hunch', 'Somebody already goes by that'],
    ['the nickname of another', 'KIPPER', 'Somebody already goes by that'],
    ['the usual name of another', 'bailey', 'Somebody already goes by that'],
    ['Mr. X', 'mr x', 'There’s only one Mr. X'],
  ])('squadRoster_givingADetective %s_saysWhyNotAndKeepsTheEditorOpen', (_, typed, why) => {
    const remembered = { classic: { detective3: 'Kipper' } };
    assemble({ remembered });
    rename('Pearl', typed);
    expect(screen.getByRole('alert').textContent).toBe(why);
    expect(field().value).toBe(typed);
    expect(kept()).toEqual(remembered);
  });

  it('squadRoster_onAnotherFace_movesTheOneEditorThere', () => {
    assemble();
    press('Rename Pearl');
    press('Rename Docket');
    expect(field().value).toBe('Docket');
    const open = screen.getAllByRole('button', { expanded: true });
    expect(open).toEqual([button('Rename Docket')]);

    press('Rename Docket');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryAllByRole('button', { expanded: true })).toEqual([]);
  });

  it.each([
    ['Trifle', {}],
    ['Kipper', { detective5: 'Kipper' }],
  ])('squadRoster_changingYourMindAbout %s_goesBackToTheFaceAndChangesNothing', (who, classic) => {
    assemble({ remembered: { classic } });
    press(`Rename ${who}`);
    fireEvent.change(field(), { target: { value: 'Biscuit' } });
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(document.activeElement).toBe(button(`Rename ${who}`));
    expect(kept()).toEqual({ classic });
  });

  it('squadRoster_aNameStillBeingTyped_isAlreadyTheirs', () => {
    assemble();
    press('Rename Trifle');
    fireEvent.change(field(), { target: { value: 'Biscuit' } });
    expect(squad()).toEqual(['Pearl', 'Bailey', 'Docket', 'Biscuit']);
    expect(kept()).toEqual({ classic: { detective5: 'Biscuit' } });
    expect(field().getAttribute('aria-label')).toBe('A new name for Trifle');

    fireEvent.change(field(), { target: { value: 'Bailey' } });
    expect(squad()).toEqual(['Pearl', 'Bailey', 'Docket', 'Trifle']);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('squadRoster_rollingTheDieForOne_offersANameNobodyHas', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    assemble({ name: silly[0], remembered: { classic: { detective3: silly[1] } } });
    press('Rename Pearl');
    press('Suggest a name');
    expect(field().value).toBe(silly[2]);
    expect(kept()).toEqual({ classic: { detective2: silly[2], detective3: silly[1] } });
  });

  it.each([0, 0.5, 0.99])('squadRoster_onSillyNames (%s)_givesEveryoneANewOneOfTheirOwn', (roll) => {
    vi.spyOn(Math, 'random').mockReturnValue(roll);
    assemble({ role: 'culprit', name: silly[0] });
    const seen = [squad()];
    for (let i = 0; i < 3; i++) {
      press('Silly names');
      const names = squad();
      expect(new Set([silly[0], ...names]).size).toBe(6);
      expect(names.every((name) => name && silly.includes(name))).toBe(true);
      expect(names.some((name, seat) => name === seen.at(-1)?.[seat])).toBe(false);
      seen.push(names);
    }
    expect(DETECTIVES.map((seat) => kept().classic?.[seat])).toEqual(seen.at(-1));
  });

  it('squadRoster_onSillyThenUsualNames_onlyChangesThoseShown', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    assemble({ remembered: { classic: { detective1: silly[0] }, barbie: { detective2: 'Biscuit' } } });
    expect(button('Usual names').ariaDisabled).toBe('true');
    press('Silly names');
    expect(squad()).toEqual(silly.slice(1, 5));
    expect(screen.getByText(silly.slice(1, 5).join(', ')).getAttribute('aria-live')).toBe('polite');
    expect(button('Usual names').ariaDisabled).toBe('false');

    press('Usual names');
    expect(squad()).toEqual(['Pearl', 'Bailey', 'Docket', 'Trifle']);
    expect(kept()).toEqual({ classic: { detective1: silly[0] }, barbie: { detective2: 'Biscuit' } });
    expect(button('Usual names').ariaDisabled).toBe('true');
  });

  it('squadRoster_inAnotherWorld_hasNamesOfItsOwn', () => {
    assemble({ world: 'barbie', remembered: { classic: { detective2: 'Biscuit' } } });
    expect(squad()).toEqual(['Juno', 'Priya', 'Beau', 'Odette']);
    rename('Juno', 'Kipper');
    expect(kept()).toEqual({ classic: { detective2: 'Biscuit' }, barbie: { detective2: 'Kipper' } });
  });

  it('squadRoster_forAPlayerCalledLikeARememberedNickname_showsOnlyOneOfThem', () => {
    assemble({ name: 'Biscuit', remembered: { classic: { detective2: 'biscuit' } } });
    expect(squad()).toEqual(['Pearl', 'Bailey', 'Docket', 'Trifle']);
  });

  it('squadRoster_forAPlayerCalledLikeADetective_stillGivesThatDetectiveTheirOwnNameBack', () => {
    assemble({ role: 'culprit', name: 'Pearl' });
    press('Rename Pearl');
    fireEvent.change(field(), { target: { value: 'Biscuit' } });
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(squad()).toEqual(['Hunch', 'Pearl', 'Bailey', 'Docket', 'Trifle']);

    press('Rename Pearl');
    press('Save the name');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(kept()).toEqual({ classic: {} });
  });

  it('squadRoster_givingAwayTheNicknameOfTheSeatYouTook_leavesItToOne', () => {
    assemble({ role: 'detective2', remembered: { classic: { detective2: 'Biscuit' } } });
    rename('Trifle', 'Biscuit');
    expect(kept()).toEqual({ classic: { detective5: 'Biscuit' } });
  });

  it('squadRoster_onSecondThoughts_givesBackANicknameThatHalfTheNameTookAway', () => {
    const remembered = { classic: { detective1: 'Red', detective3: 'Kipper' } };
    assemble({ remembered });
    press('Rename Pearl');
    fireEvent.change(field(), { target: { value: 'Red' } });
    expect(kept()).toEqual({ classic: { detective2: 'Red', detective3: 'Kipper' } });
    fireEvent.change(field(), { target: { value: 'Red Herring' } });
    expect(kept()).toEqual({ classic: { ...remembered.classic, detective2: 'Red Herring' } });
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(kept()).toEqual(remembered);
  });

  it('squadRoster_onlyLookingAtADetective_keepsTheNicknameThePlayersOwnNameHides', () => {
    const remembered = { classic: { detective2: 'Biscuit' } };
    assemble({ name: 'Biscuit', remembered });
    press('Rename Pearl');
    fireEvent.keyDown(field(), { key: 'Escape' });
    press('Rename Pearl');
    press('Save the name');
    expect(kept()).toEqual(remembered);
  });

  it('squadRoster_onTheNextVisit_remembersTheNicknames', { timeout: 20_000 }, async () => {
    assemble();
    rename('Pearl', 'Biscuit');
    cleanup();

    vi.resetModules();
    const { loadWording } = await import('../i18n/wording');
    await loadWording('en');
    const { SquadRoster: NextTime } = await import('./squad-roster');
    const role: RoleType = 'culprit';
    render(<NextTime theme={getTheme('classic')} role={role} name="Ada" />);
    expect(squad()).toEqual(['Hunch', 'Biscuit', 'Bailey', 'Docket', 'Trifle']);
  });
});
