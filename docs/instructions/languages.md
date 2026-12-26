# Languages

The game speaks English, Ukrainian, Polish, French and German. All of its words live in
`apps/frontend/src/i18n/<language>/`. English decides what there is to say; every other language says
the same things in its own way.

## How it works

- `main.tsx` picks the language (`?lang=` in the address, then the player's choice, then the browser's),
  loads that language only, and then loads the game. Modules may therefore read `wording()` as they load.
- Changing the language saves the choice and reloads the page.
- **Facts in, sentence out.** Code passes facts: a `Person`, a `Stop`, a `Ticket`, a number. The language
  returns the finished sentence. Code never joins fragments, adds an "s" or lowercases a word, because it
  can't know the grammar.
- Scripts that are picked from at random (radio, journeys, the case review) are lists of lines with
  `{slots}`. A language's own `words()` function decides which slots exist.
- Friends on a call hear the same remark at the same moment, each in their own language. So **every list
  has as many lines as the English one**, and line 3 answers the same moment as English line 3.
- Signs painted into the 3D city stay in English. It is London. Only what tells the player where they are is
  translated: the station at the end of a Tube ride and the landmarks' names in the getaway film.
- `every-language.spec.ts` checks all of this for every language.

## Adding words

1. Add them to a file in `i18n/en/`. Give a comment to anything with tight space, a limit or a hidden meaning.
2. `bun nx typecheck frontend` now lists every language that lacks them. Write all of them.

## Adding a language

Add it to `LANGUAGES` in `i18n/languages.ts` and to `LOADERS` in `i18n/wording.ts`, then copy the shape of
`i18n/en/`. The type checker and the spec say what is missing.

## Tone

Yard is a comedy that happens to be a good chase. The voice is dry, warm and quick: a tired inspector, a
pompous newspaper, a cab driver with opinions. It never explains a joke and is never cruel.

- **Write, don't translate.** Read the English for what the moment is and who is speaking, then write what a
  funny native writer would have put there. A pun that doesn't survive is replaced by another joke for the
  same moment and the same character, not explained and not dropped.
- Jokes belong to London but are told by a native. Keep the bowler hats, the tea and the pigeons. Swap a
  reference nobody would get for one they would.
- Short lines stay short. A radio remark is one or two breaths and is read aloud.
- Instructions, buttons and clues are clear first and funny second. The daily case's witnesses are chatty,
  but each is an exact clue.
- Some players live in a country at war. No jokes about their own city's nights, sirens or safety, in any
  language.
- Speak to the player informally: Ukrainian "ти", Polish "ty", French "tu", German "du". The chief, the
  conductor and other characters may choose their own manners.
- Use the language's own typography: Ukrainian « » and ’, Polish „ ”, French « » with narrow no-break
  spaces inside and before ! ? : ;, German „ “.

## The voices on the radio

| Voice | Who they are |
|---|---|
| veteran | Thirty years in, sore feet, seen it all |
| rookie | First week, thrilled, far too honest |
| stickler | By the book, writes letters, files forms |
| theorist | Has a theory, usually wrong, never in doubt |
| hungry | Missed lunch; everything leads back to food |
| fugitive | Mr. X on the squad's own frequency: polite, amused, a step ahead |

One script serves every world, so the same voice may be a man in one and a woman in another
(`core/cast.ts` has everyone's gender). Where a verb or adjective has to agree, write both forms:

- `{me:бачив|бачила}`: the speaker, man's form first.
- `{x:сховав|сховала}`: the fugitive. In the case review the same person is `{fugitive:був|була}`.
- `{mate:…|…}`: the colleague being talked about.
- `{you:…|…}`: in journeys, the passenger being spoken to.

A line in a world's own script may simply use the right form.

## Names and grammar

- A `Person` with `typed: true` goes by a name somebody typed: a player's own, or a nickname for a detective
  nobody plays. It can't be declined, and no gender goes with it. Keep it in the nominative (or behind a noun
  that declines for it, "від гравця Val"), and use the present tense or an impersonal form where a past tense
  would show gender.
- In the case review, a detective may be a person or a part. Never let a verb or adjective agree with
  `{detective}`: write the review in the present tense where the past would show gender.
- Characters do decline. Keep their forms in a private table in the language's own files, and give scripts
  extra slots for them: `{x.gen}`, `{detective.dat}`. `{X.gen}` starts with a capital.
- Places decline too. Streets and landmarks need at least a name, a "where" ("on Pickpocket Lane") and
  whatever "from", "near" and "to" need. For streets, build it from the kind of street.
- Counts use `counter(locale)` from `i18n/grammar.ts`, which knows the plural rules.
- Files in `i18n/` may import values only from each other and from `core/landmark-nodes.ts`, never from the
  rest of the game. Types may come from anywhere.

## Glossary

| English | Українська | Polski | Français | Deutsch |
|---|---|---|---|---|
| Scotland Yard (the game, the Yard) | Скотленд-Ярд | Scotland Yard | Scotland Yard | Scotland Yard |
| Mr. X | Містер Ікс | Mister X | Mister X | Mister X |
| detective | детектив | detektyw | détective | Detektiv |
| the squad | загін | ekipa | l’équipe | das Team |
| round | раунд | runda | tour | Runde |
| stop (a place on the map) | зупинка | przystanek | arrêt | Haltestelle |
| ticket | квиток | bilet | ticket | Ticket |
| secret ticket | таємний квиток | tajny bilet | ticket secret | Geheimticket |
| double move | подвійний хід | podwójny ruch | double tour | Doppelzug |
| lamp (a stop he could be at) | ліхтар | latarnia | lampe | Laterne |
| sighting | поява | ujawnienie | apparition | Sichtung |
| raid (daily case) | облава | nalot | descente | Razzia |
| case | справа | sprawa | affaire | Fall |
| Underground, Tube | метро | metro | métro | U-Bahn |
| season (of the year) | сезон | pora roku | saison | Jahreszeit |
| the season’s mission | місія сезону | misja tej pory roku | mission de la saison | Auftrag der Jahreszeit |

A better word found while writing is welcome, as long as the whole language then uses it.

**Classic London**: each detective is named after the temperament of their voice on the radio. The joke is
the language's own, but the man or woman in the portrait stays the same. A name also stands in the language's
case tables, and some of them in plain text in `training.ts` and `orders.ts`.

| Voice | English | Українська | Polski | Français | Deutsch |
|---|---|---|---|---|---|
| theorist | Hunch | Здогад | Pewniak | Dupif | Riecher |
| rookie | Pearl | Вишня | Nowina | Perle | Flause |
| veteran | Bailey | Рутина | Rutyna | Orfèvre | Hase |
| stickler | Docket | Дефіс | Druczek | Cerfa | Stempel |
| hungry | Trifle | Неїжборщ | Gołąbek | Gratin | Kohldampf |

**Harry Potter world**: use the names of the published translation. Ukrainian (А-ба-ба-га-ла-ма-га):
Гаррі, Герміона, Рон, Дикозор, Тонкс, Белатриса, Лицарський автобус, порошок флу, Плащ-невидимка,
Часоворот, Летиключ, Явлення. Polish (Polkowski): Harry, Hermiona, Ron, Szalonooki, Tonks, Bellatriks,
Błędny Rycerz, Sieć Fiuu, Peleryna-niewidka, Zmieniacz Czasu, Świstoklik, Teleportacja, galeony, Auror.
French (Ménard): Harry, Hermione, Ron, Fol Œil, Tonks, Bellatrix, Magicobus, réseau de Cheminette, Cape
d’invisibilité, Retourneur de temps, Portoloin, Transplanage, Gallions. German (Fritz): Harry, Hermine,
Ron, Mad-Eye, Tonks, Bellatrix, Fahrender Ritter, Flohnetzwerk, Tarnumhang, Zeitumkehrer, Portschlüssel,
Apparieren, Galleonen.

**Barbie world**: Dazzle, Marlo, Juno, Priya, Beau and Odette are the game's own characters. In Ukrainian
they are written in Cyrillic; elsewhere they keep their spelling. The Barbie words for things (Dreamhouse,
Dream Camper) are playful, so coin something equally silly.

**Hunger Games world**: use the names of the published translation, and its words for the Capitol's
things. Ukrainian: Катніс, Піта, Гейл, Фінік, Джоанна, Сноу (Катніс and Сноу are not declined), Капітолій,
округ, трибут, миротворці, Голодні ігри. Polish: Katniss, Peeta, Gale, Finnick, Johanna, Snow, Kapitol,
dystrykt, trybut, Strażnicy Pokoju, kosogłos, Igrzyska śmierci. French: Katniss, Peeta, Gale, Finnick,
Johanna, Snow, le Capitole, district, tribut, Pacificateurs, geai moqueur. German: Katniss, Peeta, Gale,
Finnick, Johanna, Snow, das Kapitol, Distrikt, Tribut, Friedenswächter, Spotttölpel, Die Tribute von Panem.
The rides are the game's own (Chariot, Hovercraft, Tribute Train, District 4 Boat; the hidden ticket is a
Silver Parachute and the double a Quarter Quell): translate what they are. Snow is polite and never raises
his voice; the Capitol's notices are pompous, and the jokes are about the pomp, never about the children in
the arena. Two presenters cover the hunt live in place of the detectives' radio: Caesar opens and adores
everything, Claudius answers and has read the rules. Each exchange is one joke: translate the joke, not the
words.

**Toronto world**: the one world that is not in London, so nothing shown there may name London, the Thames or the
Yard; ask `cityOf(theme)` and `landmarksIn(theme)`. Rocco is a raccoon and is called "he". The joke is how slow public
transit is. It is on the system, never on the people who work for it, and never swaps in your own country's transit
company. The station speaker is calm, official and explains nothing; Gord, who has waited since 1974, answers. The
Shuttle Bus is the hidden ticket because nobody knows where it goes, and the Streetcar Pair is two at once after forty
minutes. The TTC announces in English only, so no jokes about bilingual announcements. A device voice reads the ride lines
aloud, so listen to a new one before you keep it.
Ukrainian: єнот, трамвай, метро, підмінний автобус, пара трамваїв, міський велосипед, острівний пором,
Єнотонагляд, Гучномовець, Ґорд; Рокко, Квіні and Ронсі are not declined, Дафф, Діна and Вінстон are.
Polish: szop, tramwaj, metro, autobus zastępczy, para tramwajów, rower miejski, prom wyspiarski, Straż Szopia,
Megafon; Queenie is not declined. French: raton laveur (always in full: “raton” alone is a slur), tram, métro,
navette de remplacement, paire de trams, vélo de ville, ferry des îles, Brigade du raton laveur, Haut-parleur.
German: Waschbär, Straßenbahn, U-Bahn, Ersatzbus, Doppelpack, Leihrad, Inselfähre, das Waschbärenamt, Lautsprecher.
Places keep the city's own names, unless they are plainly a common noun (Old City Hall, The Distillery). “The Ex” is a
fair and never a former partner.

**London**: landmarks use the name a local newspaper would print. The streets are invented jokes: write new
ones. A street's name is at most 30 characters, ideally under 20, and unique on the board.
Distances are in kilometres everywhere but English.
