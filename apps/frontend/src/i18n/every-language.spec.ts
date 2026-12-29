import { cleanName, FULL_GAME, QUICK_GAME, type RoleType } from '@yard/shared-utils';
import { DETECTIVES } from '../core/cast';
import type { Cue, RadioFacts } from '../core/radio-lines';
import { soundsLike } from '../core/squad-names';
import { THEME_NAMES } from '../core/theme-registry';
import { de } from './de';
import { en } from './en';
import type { Ending } from './en/endgame';
import type { Person, Reader, Stop, Words } from './facts';
import { fr } from './fr';
import { fill } from './grammar';
import { LANGUAGE_CODES, type Language } from './languages';
import { pl } from './pl';
import { uk } from './uk';
import type { Wording } from './wording';

const TRANSLATIONS = LANGUAGE_CODES.filter((code) => code !== 'en');
const LOADED: Record<Language, Wording> = { en, uk, pl, fr, de };

type Leaf = readonly [path: string, value: unknown];

function leaves(value: unknown, path = ''): Leaf[] {
  if (value === null || typeof value !== 'object' || value instanceof RegExp) return [[path, value]];
  return Object.entries(value).flatMap(([key, inner]) => leaves(inner, path ? `${path}.${key}` : key));
}

const strings = (wording: Wording) =>
  leaves(wording).filter((leaf): leaf is readonly [string, string] => typeof leaf[1] === 'string');

/** Anything a reader should never see. French puts a narrow no-break space before `!` and `?`, never a plain one. */
const BROKEN = /[{}]|undefined|\bnull\b|NaN|\[object|function|\$\{| {2,}| [,.!?](?!\.)/;

describe.each(LANGUAGE_CODES)('the wording in %s', (code) => {
  const wording = LOADED[code];

  it('everyEntry_isThere_soFriendsHearTheSameLineInTheirOwnLanguage', () => {
    const shape = (of: Wording) => leaves(of).map(([path, value]) => `${path}: ${typeof value}`);
    // Tables a language keeps for its own grammar would be new entries, so they stay private to its files.
    expect(shape(wording).sort()).toEqual(shape(en).sort());
  });

  it('everyString_isTidy', () => {
    const untidy = strings(wording).filter(
      ([, text]) => text !== text.trim() || / {2}|\.\.\.|[^\d\s]"|"[^\d\s]/.test(text)
    );
    expect(untidy).toEqual([]);
  });

  it('howToPlay_inEveryWorld_readsWellAndNamesTheMapsOwnButtons', () => {
    for (const theme of THEME_NAMES) {
      for (const [game, other] of [
        [FULL_GAME, QUICK_GAME],
        [QUICK_GAME, FULL_GAME],
      ]) {
        const items = wording.settings.rules.sections(theme, game, other).flatMap((section) => section.items);
        const fugitive: Person = { role: 'culprit', theme, name: wording.themes[theme].culprit, typed: false };
        expect(items.filter((item) => BROKEN.test(item))).toEqual([]);
        for (const reader of ['fugitive', 'squad'] as const) {
          expect(items.some((item) => item.includes(wording.table.map.whereIs(fugitive, reader)))).toBe(true);
        }
      }
    }
  });

  it('settings_lookSpeed_isWrittenWithTheLanguagesOwnDecimalSign', () => {
    expect(wording.settings.walking.factor(1.2)).toBe(code === 'en' ? '1.2×' : '1,2×');
  });

  it('journey_everySpeaker_hasDistinctLinesWithAllNamesFilled', () => {
    const { scripts, words } = wording.journey;
    for (const theme of THEME_NAMES) {
      const stop = { theme, node: 84 };
      for (const [ride, script] of Object.entries(scripts[theme])) {
        const { lines, hushed, detective = [], culprit = [] } = script;
        expect(lines.length).toBeGreaterThanOrEqual(6);
        if (ride !== 'river') expect(hushed.length).toBeGreaterThanOrEqual(4);
        const all = [...lines, ...hushed, ...detective, ...culprit];
        const spoken = all.map((line) => fill(line, words(stop), { you: 'f' }));
        expect(spoken.filter((text) => BROKEN.test(text))).toEqual([]);
        expect(new Set(spoken).size).toBe(all.length);
      }
    }
  });

  it('dispatch_eachSighting_hasAChoiceOfFreshCalls', () => {
    const { hails, sightings, distances, orders } = wording.chase;
    for (const theme of THEME_NAMES) {
      const suspect: Person = { role: 'culprit', theme, name: wording.themes[theme].culprit, typed: false };
      const reports = sightings(suspect, { theme, node: 84 }, { theme, node: 87 });
      for (const lines of [hails[theme], reports, distances(1), distances(3), orders]) {
        expect(new Set(lines).size).toBe(FULL_GAME.reveals.length);
        expect(lines.filter((line) => BROKEN.test(line))).toEqual([]);
      }
    }
  });

  it('radioScript_everySlot_isFilled', () => {
    const about: Record<Cue, Omit<RadioFacts, 'theme'>> = {
      opening: {},
      taxi: {},
      bus: {},
      underground: {},
      secret: {},
      double: {},
      soon: {},
      idle: {},
      quiet: { count: 5 },
      late: { roundsLeft: 1 },
      streak: { ride: 'bus', count: 3 },
      'last-ticket': { ride: 'taxi' },
      'out-of-tickets': { ride: 'underground' },
      sighting: { stop: { node: 84, theme: 'classic' } },
      arrive: { stop: { node: 87, theme: 'classic' } },
      colleague: {
        stop: { node: 87, theme: 'classic' },
        mate: { role: 'detective1', theme: 'classic', name: wording.themes.classic.detectives[0], typed: false },
      },
    };
    const said = THEME_NAMES.flatMap((theme) =>
      [wording.radio.shared, wording.radio.themed[theme]].flatMap((script) =>
        Object.entries(script).flatMap(([cue, voices]) => {
          const words = wording.radio.words({ theme, ...about[cue as Cue] });
          return Object.values(voices)
            .flat()
            .map((line) => fill(line, words, { me: 'f', x: 'f', mate: 'm' }));
        })
      )
    );
    expect(said.length).toBeGreaterThan(300);
    expect(said.filter((line) => BROKEN.test(line))).toEqual([]);
  });

  it.each(['hunger-games', 'toronto'] as const)(
    'liveShow_in %s_everySlotIsFilledAndEveryLineFitsItsBubble',
    (theme) => {
      const { shows, words } = wording.radio;
      const show = shows[theme];
      if (!show) throw new Error(`Nobody follows the chase in ${theme}`);
      const mate: Person = { role: 'detective1', theme, name: wording.themes[theme].detectives[0], typed: false };
      const about: Partial<Record<Cue, Omit<RadioFacts, 'theme'>>> = {
        quiet: { count: 5 },
        late: { roundsLeft: 1 },
        streak: { ride: 'bus', count: 3 },
        'last-ticket': { ride: 'taxi', mate },
        'out-of-tickets': { ride: 'underground', mate },
        sighting: { stop: { node: 84, theme } },
        arrive: { stop: { node: 87, theme }, mate },
      };
      const genders = { x: 'm', mate: 'f' } as const;
      const onAir = Object.entries(show.script).flatMap(([cue, exchanges]) =>
        exchanges.flat().map((line) => fill(line, words({ theme, ...about[cue as Cue] }), genders))
      );
      const atPlaces = Object.entries(show.places).flatMap(([node, exchanges]) =>
        exchanges.flat().map((line) => fill(line, words({ theme, stop: { node: Number(node), theme }, mate }), genders))
      );
      const onTheSofa = show.sofa
        .flat()
        .map((line) => fill(line, words({ theme, stop: { node: 84, theme }, mate }), genders));
      const said = [...onAir, ...atPlaces, ...onTheSofa, ...show.standBy.notes];
      expect(said.length).toBeGreaterThan(180);
      expect(said.filter((line) => BROKEN.test(line))).toEqual([]);
      expect([...onAir, ...atPlaces].filter((line) => line.length > 110)).toEqual([]);
      expect([...onTheSofa, ...show.standBy.notes].filter((line) => line.length > 90)).toEqual([]);
      const openers = [...Object.values(show.script).flat(), ...Object.values(show.places).flat(), ...show.sofa].map(
        ([opener]) => opener
      );
      expect(openers.filter((line, i) => openers.indexOf(line) !== i)).toEqual([]);
    }
  );

  it('giftsAndJudges_areShortEnoughForTheirCards', () => {
    const notes = THEME_NAMES.flatMap((theme) => wording.table.specials.gifts[theme]);
    expect(notes).toHaveLength(THEME_NAMES.length * 5);
    expect(notes.filter(({ note, from }) => note.length > 60 || from.length > 28)).toEqual([]);
    expect(new Set(notes.map(({ note }) => note)).size).toBe(notes.length);
    const remarks = Object.values(wording.keepsake.judges).flatMap(({ remarks: written }) => written);
    expect(remarks).toHaveLength(12);
    expect(remarks.filter((remark) => remark.length > 72)).toEqual([]);
    expect(THEME_NAMES.filter((theme) => wording.table.sighting.portrait[theme].length > 28)).toEqual([]);
  });

  it('radioScript_noTwoLines_areTheSame', () => {
    const lines = leaves({ ...wording.radio.shared, themed: wording.radio.themed }).map(([, line]) => line);
    expect(lines.filter((line, i) => lines.indexOf(line) !== i)).toEqual([]);
  });

  it('review_everySlot_isFilledByWhatItsMomentKnows', () => {
    const at = (node: number): Stop => ({ node, theme: 'harry-potter' });
    const ada: Person = { role: 'detective1', theme: 'harry-potter', name: 'Ada', typed: true };
    const scene = { theme: 'harry-potter', stop: at(84), round: 9, rounds: 9, lamps: 5, detectives: [ada] } as const;
    const facts: Record<keyof Wording['review']['moments'], Parameters<Wording['review']['words']>[0]> = {
      'closest-call': { ...scene, gap: 1, tickets: ['double'] },
      'closest-passing': { ...scene, gap: 2, tickets: ['double'] },
      'net-held': { ...scene, detectives: undefined },
      'net-best': { ...scene, detectives: undefined },
      'net-slipped': { ...scene, detectives: undefined },
      'blown-secret': { ...scene, detectives: undefined, was: 1, tickets: ['secret'] },
      'blown-double': { ...scene, detectives: undefined, was: 2, tickets: ['double'] },
      'blown-river': { ...scene, detectives: undefined, was: 3, tickets: ['river'] },
      'blown-ride': { ...scene, detectives: undefined, was: 4, tickets: ['bus'] },
      'missed-few': { ...scene, tickets: ['taxi'], elsewhere: at(87) },
      'missed-many': { ...scene, tickets: ['underground'], elsewhere: at(100) },
      'no-ticket': { ...scene, tickets: ['bus', 'underground'] },
      'widest-search': { ...scene, detectives: undefined },
      caught: scene,
      cornered: { ...scene, detectives: [ada, { ...ada, name: 'Bram' }] },
      escaped: { ...scene, gap: 3 },
      stranded: { ...scene, detectives: undefined },
    };
    const known = { theme: 'harry-potter', round: 9 } as const;
    const credit: Record<keyof Wording['review']['credits'], Parameters<Wording['review']['words']>[0]> = {
      arrest: { ...known, stop: at(87) },
      door: { ...known, stop: at(87) },
      'lamps-out': { theme: known.theme, lamps: 21 },
      'lamps-dark': { theme: known.theme, lamps: 1 },
      lead: { theme: known.theme, rounds: 2 },
      heels: { theme: known.theme, rounds: 2 },
      nearest: { ...known, gap: 1 },
      'best-approach': { ...known, gap: 2 },
      'far-side': { theme: known.theme, gap: 3 },
      'next-door': { theme: known.theme, rounds: 5 },
      'on-the-run': { theme: known.theme, rounds: 24 },
      pinned: { theme: known.theme, times: 2 },
      'out-of-reach': { theme: known.theme, gap: 3 },
      'widest-net': { ...known, lamps: 22 },
    };
    const written = (
      entries: Record<string, { title: string; lines: readonly string[] }>,
      all: Record<string, Parameters<Wording['review']['words']>[0]>
    ) =>
      Object.entries(entries).flatMap(([key, { title, lines }]) => {
        const words: Words = wording.review.words(all[key]);
        return [title, ...lines].map((line) => fill(line, words, { fugitive: 'f' }));
      });
    const said = [...written(wording.review.moments, facts), ...written(wording.review.credits, credit)];
    expect(said.filter((line) => BROKEN.test(line))).toEqual([]);
  });

  it('frontPage_everyEnding_readsWhole', () => {
    const at = (node: number, theme: Stop['theme'] = 'classic'): Stop => ({ node, theme });
    for (const theme of THEME_NAMES) {
      const cast = (role: Person['role'], name: string, typed = false): Person => ({ role, theme, name, typed });
      const fugitive = cast('culprit', wording.themes[theme].culprit);
      const hunter = cast('detective1', wording.themes[theme].detectives[0]);
      const story = {
        fugitive,
        alias: null,
        stop: at(184, theme),
        near: at(87, theme),
        rounds: 21,
        miles: 12.34,
        secretTickets: 3,
        closeCall: { round: 4, hunter, gap: 1, stop: at(84, theme) },
        ending: { kind: 'escaped' },
        duel: null,
      } as const;
      const endings = [
        story,
        { ...story, alias: cast('culprit', 'Val', true), near: null, closeCall: null },
        { ...story, ending: { kind: 'caught', captor: hunter } },
        { ...story, ending: { kind: 'cornered', wall: [hunter] } },
        { ...story, ending: { kind: 'cornered', wall: [hunter, cast('detective2', 'Ada', true)] } },
      ] as const;
      const pages = endings.map((ending) => leaves(wording.frontPage.write(ending)));
      expect(pages.map((page) => page.length)).toEqual(endings.map(() => 16));
      expect(pages.flat().filter(([, text]) => typeof text !== 'string' || !text || BROKEN.test(text))).toEqual([]);
    }
  });

  it('verdict_everyEnding_saysWhoWonInAFewShortWords', () => {
    const { verdict, film } = wording.endgame;
    expect([verdict.won, verdict.lost].filter((line) => line.length > 14)).toEqual([]);
    for (const theme of THEME_NAMES) {
      const cast = (role: Person['role'], name: string, typed = false): Person => ({ role, theme, name, typed });
      const fugitive = cast('culprit', wording.themes[theme].culprit);
      const [first, second, third] = wording.themes[theme].detectives;
      const wall = [cast('detective1', first), cast('detective2', second), cast('detective3', third)];
      const endings: readonly Ending[] = [
        { kind: 'escaped' },
        { kind: 'caught', captor: wall[0] },
        { kind: 'caught', captor: cast('detective4', 'Ada', true) },
        { kind: 'cornered', wall: wall.slice(0, 1) },
        { kind: 'cornered', wall },
      ];
      const titles = endings.map((ending) => verdict.title(ending, fugitive));
      expect(new Set(titles).size).toBe(3);
      expect(titles.filter((title) => title.length > 15 || BROKEN.test(title))).toEqual([]);
      expect(endings.map((ending) => film.opening.kicker(ending, fugitive))).toEqual(
        titles.map((title) => expect.stringContaining(title))
      );
      const stories = endings.flatMap((ending) =>
        [184, 87, 46].flatMap((node) =>
          ([null, 'taxi', 'bus', 'underground'] as const).map((by) =>
            verdict.story({ ending, fugitive, at: { node, theme }, round: 21, by })
          )
        )
      );
      expect(stories.filter((story) => BROKEN.test(story) || story.length > 150 || !story.includes('21'))).toEqual([]);
    }
  });

  it('review_everyRound_readsWhole', () => {
    const { review, themes } = wording;
    const said = THEME_NAMES.flatMap((theme) => {
      const hunter: Person = { role: 'detective1', theme, name: themes[theme].detectives[0], typed: false };
      const round = { theme, round: 3, of: 24, sighting: false, hidden: false, by: 'taxi', double: null } as const;
      const stop = { node: 184, theme };
      return [
        review.round({ ...round, stop, lit: 21, end: { hunter, gap: 2 } }),
        review.round({ ...round, stop, hidden: true, double: 'first', lit: 1, end: null }),
        review.round({ ...round, stop, sighting: true, double: 'second', lit: null, end: { hunter, gap: 1 } }),
        review.round({ ...round, stop, by: 'river', lit: null, end: { hunter, gap: 'arrest' } }),
        review.header(theme, true),
        review.lineUp(stop, 13),
        review.hook(9, review.moments.caught.title),
        review.timeline(FULL_GAME.rounds, FULL_GAME.reveals, [7]),
        review.timeline(QUICK_GAME.rounds, [], []),
        review.net({
          sightingsAside: true,
          widest: { round: 3, lamps: 40 },
          tightest: { round: 9, lamps: 1 },
          nearest: { round: 9, gap: 1 },
        }),
      ].flatMap((part) => leaves(part).map(([, text]) => String(text)));
    });
    expect(said.filter((text) => !text || BROKEN.test(text))).toEqual([]);
  });

  it('streets_everyStopInEveryWorld_hasANameOfItsOwn', () => {
    for (const theme of THEME_NAMES) {
      const named = Array.from({ length: 200 }, (_, i) => i + 1).filter((node) => node !== 108 || theme !== 'classic');
      const landmarks = wording.places.landmarksIn(theme);
      const names = named.map((node) => landmarks[node] ?? wording.places.street(node, theme));
      expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
      expect(names.filter((name) => BROKEN.test(name) || name.length > 30)).toEqual([]);
    }
  });

  it('transportationShort_everyChip_fitsAndDiffers', () => {
    for (const { transportationShort } of Object.values(wording.themes)) {
      const chips = Object.values(transportationShort);
      expect(chips.filter((chip) => chip.length > 9)).toEqual([]);
      expect(new Set(chips).size).toBe(chips.length);
    }
  });

  it('taunts_everyCard_fitsTheLimit', () => {
    expect(
      Object.values(wording.taunts)
        .flat()
        .filter((taunt) => taunt.length > 80)
    ).toEqual([]);
  });
});

describe.each(LANGUAGE_CODES)('the names in %s', (code) => {
  const { chase, names, table, themes } = LOADED[code];
  const seats: readonly RoleType[] = ['culprit', ...DETECTIVES];
  const everybody = THEME_NAMES.flatMap((theme) => {
    const cast = [themes[theme].culprit, ...themes[theme].detectives];
    return seats.map((role, i): Person => ({ role, theme, name: cast[i], typed: false }));
  });

  it('silly_everyName_isShortAndTidyAndNobodyElses', () => {
    const { silly } = names;
    const wrong = silly.filter((name, i) => {
      const others = [...silly.slice(0, i), ...everybody.map((character) => character.name)];
      return name.length > 14 || cleanName(name) !== name || others.some((other) => soundsLike(name, other));
    });
    expect(wrong).toEqual([]);
    expect(silly).toHaveLength(en.names.silly.length);
  });

  it('classicSquad_everyName_isShortAndHasItsOwnFirstLetter', () => {
    const { detectives } = themes.classic;
    expect(new Set(detectives.map(([letter]) => letter)).size).toBe(5);
    expect(detectives.filter((name) => name.length > 9 || /^ai/i.test(name))).toEqual([]);
  });

  it('seat_everyLabel_fitsAndDiffers', () => {
    const labels = seats.map((role) => names.seat(role));
    expect(labels[0]).toBe(themes.classic.culprit);
    expect(new Set(labels).size).toBe(6);
    expect(labels.filter((label) => label.length > 14)).toEqual([]);
  });

  it('everyCharacter_isTheSamePersonInTheTablesALanguageKeepsForItsGrammar', () => {
    const strangers = everybody.filter((who) => !chase.feed.renamed(who, 'Ada').includes(who.name));
    expect(strangers).toEqual([]);
  });

  it('search_onTheFugitivesScreen_speaksToThemInWordsThatFit', () => {
    const { map } = table;
    const said = (who: Person, reader: Reader) => [
      map.whereIs(who, reader),
      map.whereIsHint(who, reader),
      chase.net.cornered(who, { node: 184, theme: who.theme }, reader).detail,
    ];
    for (const who of everybody.filter(({ role }) => role === 'culprit')) {
      said(who, 'fugitive').forEach((line, i) => {
        expect(line).not.toBe(said(who, 'squad')[i]);
        expect(line).not.toContain(who.name);
        expect(line).not.toMatch(BROKEN);
      });
      expect(map.whereIs(who, 'fugitive').length).toBeLessThanOrEqual(16);
    }
    expect(map.afterMove.length).toBeLessThanOrEqual(18);
  });

  it('underTheField_everyLine_fits', () => {
    const { empty, fugitive, taken } = names.problems;
    const offline = THEME_NAMES.map(table.toasts.connection);
    const lines = [empty, taken, ...offline, ...everybody.flatMap((who) => [names.leaveEmpty(who), fugitive(who)])];
    expect(lines.filter((line) => line.length > 45)).toEqual([]);
  });
});

describe.each(TRANSLATIONS)('the translation into %s', (code) => {
  /** The same in any language: names, abbreviations and figures. */
  const SHARED =
    /^(themes\..*(name|culprit|detectives)|places\.|site\.title|career\.issuers\.classic|setup\.brand\.name|(casePage|training)\.home|radio\.shows\.(hunger-games\.host|[a-z-]+\.foil)$)/;

  it('everySentence_isTranslated', () => {
    const english = new Map(strings(en));
    const left = strings(LOADED[code]).filter(
      ([path, text]) => !SHARED.test(path) && english.get(path) === text && /[a-z]{2,} [a-z]{2,}/i.test(text)
    );
    expect(left.map(([path, text]) => `${path}: ${text}`)).toEqual([]);
  });
});

describe('the Ukrainian wording', () => {
  it('uk_everyWord_isInOneAlphabetAndUsesItsOwnLetters', () => {
    const mixed = /[a-zA-Z][а-щьюяєіїґ]|[а-щьюяєіїґ][a-zA-Z]/i;
    const wrong = strings(LOADED.uk).filter(
      ([, text]) => mixed.test(text.replace(/\{[^}]*\}/g, '')) || /[ыэёъ]/i.test(text)
    );
    expect(wrong).toEqual([]);
  });
});
