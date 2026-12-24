# ADR: Each language writes its own sentences

**Date:** 2026-12-24  
**Status:** Accepted

## Context

The game now speaks Ukrainian, Polish, French and German as well as English. Most of what it says is
comedy: radio banter, a newspaper, a case review assembled from what really happened. Those sentences were
built in code from English fragments ("at" + place, count + "s", "he" or "she"). Polish and Ukrainian
decline names and places, have three plurals and show gender in the past tense; French contracts, German
declines articles. Friends in one game may each read a different language, yet should hear the same remark.

## Decision

- Code hands over facts (who, where, which ticket, how many) and the language returns a finished sentence.
  Each language is a set of TypeScript files under `apps/frontend/src/i18n/`, typed by the English one, so
  a missing entry does not compile.
- Scripts picked at random keep the same number of lines in every language, so the same seed picks the same
  moment. The preset taunts travel as their English text and each reader's page shows its own version.
- A page loads one language, before the rest of the game. Changing it reloads the page.
- The server, the WebSocket protocol and `shared-utils` know nothing about languages.
- Signs in the 3D city stay in English, because it is London.

## Consequences

**Positive:**
- A language may reorder, rephrase or replace any joke, and may keep private tables of cases and genders.
- Nobody downloads a language they don't read. There is no new dependency.

**Negative / Trade-offs:**
- Whoever changes an English line has to change four others.
- Changing the language during a call ends that player's side of the call, because the page reloads.
- Link previews on social networks stay in English: those pages are read by robots that say nothing about
  the reader's language.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| A library with message files (i18next, FormatJS, Lingui) | Its flat messages hold a plural well, but not a declined street name, a speaker's gender and a joke at once. The logic would end up in the messages, unchecked |
| Switching without a reload | Hundreds of constants would become functions, for something a player does once |
| Machine translation at run time | The jokes would not survive, and players' games would go to a third party |
