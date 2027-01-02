<div align="center">

<a href="https://catch-me-if-you-can-yard.vercel.app/">
  <img src="docs/images/hero.webp" width="100%" alt="Tower Bridge in the game's three worlds: classic London at night, Harry Potter with a galleon and a giant squid, and Barbie in pink with swan boats">
</a>

# Scotland Yard Online

**One fugitive. Five detectives. All of London.**<br>
The classic deduction board game, played from street level, in the browser, with friends or AI.

[![Play now](https://img.shields.io/badge/Play_now-F5C63C?style=for-the-badge)](https://catch-me-if-you-can-yard.vercel.app/)
[![Today's case](https://img.shields.io/badge/Today's_case-5BBF8F?style=for-the-badge)](https://catch-me-if-you-can-yard.vercel.app/daily)
[![Learn to play](https://img.shields.io/badge/Learn_to_play-D04035?style=for-the-badge)](https://catch-me-if-you-can-yard.vercel.app/training)
[![Take the tour](https://img.shields.io/badge/Take_the_tour-F1E8D2?style=for-the-badge)](https://catch-me-if-you-can-yard.vercel.app/tour)

[![CI](https://github.com/waland1510/yard/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/waland1510/yard/actions/workflows/ci.yml)
[![Ask DeepWiki](https://img.shields.io/badge/Ask-DeepWiki-14163A)](https://deepwiki.com/waland1510/yard)

[The worlds](#one-board-five-worlds) · [The chase](#the-chase) · [Rules](#rules-in-a-minute) · [Run it locally](#run-it-locally) · [How it's built](#how-its-built)

</div>

---

Mr. X slips through London by taxi, bus, Underground and river. You see the tickets he uses, but not where he goes. A few times a game he has to surface, and then the hunt is on.

Play as a detective or as Mr. X. Chase on an illustrated night map, or walk the streets in 3D and step into the cab yourself. The game runs on desktop and phone, with nothing to install.

## One board, five worlds

All 27 landmarks are built five times over, each with its own streets, sounds and cast. Here is the Natural History Museum in three of them:

<table>
  <tr>
    <td width="33%"><img src="docs/images/natural-history-museum-london.webp" alt="The museum hall with the skeleton of a blue whale"></td>
    <td width="33%"><img src="docs/images/natural-history-museum-wizarding.webp" alt="The same hall with a dragon skeleton and floating candles"></td>
    <td width="33%"><img src="docs/images/natural-history-museum-dream.webp" alt="The same hall in pink, with a dinosaur wearing sunglasses and a bow"></td>
  </tr>
  <tr>
    <td align="center"><b>Classic London</b><br>Hope, the blue whale</td>
    <td align="center"><b>Harry Potter</b><br>Old Smoulder. Mind the tail.</td>
    <td align="center"><b>Barbie World</b><br>Trixie Rex, and a gift shop</td>
  </tr>
</table>

The fourth world is the Hunger Games: London as the Capitol of Panem, with President Snow on the run from Katniss and her squad while two presenters cover the hunt live.

The fifth leaves London behind. In Toronto a raccoon in a trench coat is on the run, the streetcar is two minutes away, and it has been two minutes away since Tuesday.

There isn't a single 3D model or sound recording in this repository. Every building, crowd, tune and raindrop is made in code.

## The chase

<table>
  <tr>
    <td width="50%"><img src="docs/images/map.webp" alt="The illustrated night map with the squad, their tickets and the possible moves"></td>
    <td width="50%"><img src="apps/frontend/public/tour/lamps-wide.webp" alt="The map with every stop where Mr. X could be glowing red"></td>
  </tr>
  <tr>
    <td valign="top"><b>Read the map</b><br>199 stops, from Westminster to Pickpocket Lane, joined by taxi, bus, Underground and ferry.</td>
    <td valign="top"><b>Close the net</b><br>Ask “Where is Mr. X?” and every stop he could be at lights up. Pin your best guess for the squad.</td>
  </tr>
  <tr>
    <td><img src="apps/frontend/public/tour/reveal-2-wide.webp" alt="A security camera picture of Mr. X at Mile End"></td>
    <td><img src="apps/frontend/public/tour/hunted-wide.webp" alt="A London street at night, swept by blue police lights, as Mr. X sees it"></td>
  </tr>
  <tr>
    <td valign="top"><b>Catch him on camera</b><br>When he has to surface, the street falls silent, the radio crackles, and there he is.</td>
    <td valign="top"><b>Or be the one they're hunting</b><br>Your heart pounds as they close in. Leave a calling card, if you dare.</td>
  </tr>
  <tr>
    <td><img src="apps/frontend/public/tour/known-wide.webp" alt="Mr. X at St. Paul's, with every stop where the detectives could look for him glowing red"></td>
    <td><img src="apps/frontend/public/tour/roads-wide.webp" alt="The night map with every road from Leicester Square lit and the rest faded"></td>
  </tr>
  <tr>
    <td valign="top"><b>Know what they know</b><br>As Mr. X, see every stop where they could look for you, and how many there would be after each ticket.</td>
    <td valign="top"><b>Look a step ahead</b><br>Point at any stop on the night map to see where it leads. On a phone, press and hold it.</td>
  </tr>
  <tr>
    <td><img src="apps/frontend/public/tour/paper-wide.webp" alt="The Evening Lamplighter reports that Mr. X has vanished at Marylebone"></td>
    <td><img src="docs/images/case-review.webp" alt="The case review, with the map, a chart of every round and the turning points"></td>
  </tr>
  <tr>
    <td valign="top"><b>Make the front page</b><br>Every chase plays back as a film, then hits the papers.</td>
    <td valign="top"><b>Reconstruct the chase</b><br>Step through each round to see where he really was, and how close you came.</td>
  </tr>
</table>

### Friends, AI or both

- **Start alone or bring five friends.** The AI plays every empty seat and gives it up when somebody arrives. It also covers for a player who drops out.
- **Pick a fair fight.** Easy, normal or hard, whichever side you play. Easy detectives stop to look in shop windows. Hard ones cut off every way out.
- **Name your squad.** Call the AI detectives Biscuit and Red Herring if you like. The news, the maps and the radio play along, and the names are still there next time.
- **Talk it over.** Voice and video calls are built in, and the AI detectives chat on the police radio.
- **Use two screens.** Scan a QR code to keep the map on your computer and the street on your phone.
- **Dare a friend.** Send a link that deals them the same start, and see who lasts longer.

### Reasons to come back

| Come back for | What it is |
|---|---|
| 🔎 **Daily case** | One trail, three raids, the same puzzle for everyone |
| 🌙 **The Midnight Conspiracy** | Eight linked Classic London missions, including two undercover escapes. Collect evidence, earn two pins and unlock the Clockmaker disguise. Progress stays in this browser. |
| ✉️ **Sealed orders** | Three new challenges every Monday |
| ❄️ **Four seasons** | Snow, blossom, sunshine and falling leaves in London and Toronto, each with two missions and a seal to earn |
| 🎖️ **Medals** | 14 to win, each drawn by hand |
| 📈 **Two careers** | From Constable to Commissioner, and from Pickpocket to The Ghost of London |
| 🎩 **Wardrobe** | 36 outfits for Mr. X, plus cabs, buses, stations and boats to match |

### Five languages

**English · Українська · Polski · Français · Deutsch**

Each one is written for its own players, with its own jokes, street names and radio chatter. The game follows your browser's language, and you can change it in the settings.

## Rules in a minute

1. **Everyone starts on a different stop**, dealt at random. Mr. X moves first each round, then the detectives, and every ride costs a ticket.
2. **Detectives win** by landing on his stop, or by leaving him nowhere to go.
3. **Mr. X wins** by staying free to the end of the last round, or if every detective is stuck.
4. **He has tricks.** A secret ticket hides how he travelled and is the only way onto the ferry. A double ticket gives him two moves in a row.

| | Quick game | Full game |
|---|---|---|
| **Length** | 12 rounds, about 8 minutes | 24 rounds, about 16 minutes |
| **Mr. X is seen after moves** | 2, 4, 7, 10, 12 | 3, 8, 13, 18, 24 |
| **Each detective's tickets** | 8 taxi, 5 bus, 3 Underground | 10 taxi, 8 bus, 4 Underground |
| **Mr. X's tickets** | 12 taxi, 4 bus, 2 Underground, 2 secret, 1 double | 24 of each, 5 secret, 2 double |

<details>
<summary><b>Keyboard shortcuts</b></summary>
<br>

| Key | What it does |
|---|---|
| <kbd>Tab</kbd> | Open the map from the street |
| <kbd>M</kbd> | List your moves |
| <kbd>Space</kbd> | Skip this ride |
| <kbd>S</kbd> | Sound on or off |
| <kbd>O</kbd> | Settings |
| <kbd>Esc</kbd> | Let go of the mouse |

</details>

## Run it locally

You need [Bun](https://bun.sh) 1.5, [Node.js](https://nodejs.org) 24 and a PostgreSQL database.

**1. Get the code**

```bash
git clone https://github.com/waland1510/yard.git
cd yard
bun install
```

**2. Start a database.** Skip this if you already have one.

```bash
docker run -d --name yard-db -p 5432:5432 \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=yard postgres:16-alpine
```

**3. Tell the backend where it is** in `apps/backend/.env.development`

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/yard
```

**4. Create the tables**

```bash
bunx drizzle-kit push --dialect postgresql \
  --schema apps/backend/src/app/helpers/pg-tables.ts \
  --url postgresql://postgres:postgres@localhost:5432/yard
```

**5. Start both servers**, each in its own terminal

```bash
bun nx serve backend     # http://localhost:3000
bun nx serve frontend    # http://localhost:4200
```

Open <http://localhost:4200> and start running.

> [!TIP]
> Just want to look around? The frontend works without a backend or database for the daily case at `/daily` and for a visit to any landmark. Open `/game/mock-tower-bridge?role=detective1&theme=harry-potter` and press **Street**.

<details>
<summary><b>All settings</b></summary>
<br>

Only `DATABASE_URL` is required.

**Frontend**, in `apps/frontend/.env.development`

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` | Backend address |
| `VITE_WS_URL` | `ws://localhost:3000/ws` | WebSocket address |
| `VITE_GOOGLE_MAPS_API_KEY` | none | Adds the Google map. Without it, the game uses its own night map |
| `VITE_ICE_SERVERS` | Google's public STUN server | JSON list of ICE servers for calls, to add a TURN relay |

**Backend**, in `apps/backend/.env.development`

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | none | PostgreSQL connection string |
| `HOST`, `PORT` | `0.0.0.0`, `3000` | Where the server listens |
| `FRONTEND_URL` | none | The deployed site's address, for CORS. Local addresses are always allowed |
| `ALLOWED_ORIGINS` | none | More allowed addresses, separated by commas |
| `IPINFO_TOKEN` | none | Raises the rate limit for location lookups |
| `AI_DETECTIVE_POLICY` | `heuristic` | `jev` lets the Jev model choose the AI detectives' moves |
| `TYPESAFE_API_KEY` | none | Key for Jev |
| `JEV_MODEL` | `jev-latest` | Which Jev model to use |
| `JEV_TIMEOUT_MS` | `4000` | How long to wait for one answer |
| `JEV_MIN_CONFIDENCE` | `0` | Below this, the built-in AI plays instead |
| `AI_DEBUG_BROADCAST` | none | `true` shows how each AI detective decided in the Ctrl+D overlay. For development only, because every page at the table receives it |

</details>

## How it's built

A TypeScript monorepo on Bun and Nx. The browser draws and plays the game, the server keeps everyone in step, and both share one set of rules.

```mermaid
flowchart LR
  subgraph browser["🖥️ Browser · apps/frontend"]
    direction TB
    street["3D streets<br/><b>Three.js</b>"]
    hud["Map and controls<br/><b>React 19</b>"]
    state["Game logic and state<br/><b>Zustand</b>"]
    street --- state
    hud --- state
  end

  subgraph server["⚙️ Server · apps/backend"]
    direction TB
    api["Games and seats<br/><b>Fastify 5</b>"]
    ai["AI players"]
    api --- ai
  end

  shared["📜 Map, rules and deduction<br/><b>shared-utils</b>"]
  db[("PostgreSQL<br/><b>Drizzle ORM</b>")]

  state <-->|"WebSocket + REST"| api
  api <--> db
  shared -.-> state
  shared -.-> api
```

| Where | What lives there |
|---|---|
| `apps/frontend/src/three` | The 3D city: landmarks, streets, vehicles, weather |
| `apps/frontend/src/hud`, `src/board` | On-screen controls and the illustrated map |
| `apps/frontend/src/core`, `src/stores` | Game logic, music, medals and state |
| `apps/frontend/src/i18n` | Every word the player reads, in five languages |
| `apps/frontend/src/net` | WebSocket, REST, calls and phone pairing |
| `apps/backend/src/app` | Routes, database access and AI players |
| `shared-utils/src/lib` | The map, the rules and the deduction engine |

### The AI players

The AI detectives work out every stop where Mr. X could be, from the same public clues you get, then move to shrink that list. The AI Mr. X weighs distance, exits and mystery, and is tuned to escape about two games in five.

You can play whole games in memory to compare changes to the AI:

```bash
bun nx eval backend --args="--games 30 --arms heuristic --length quick"
```

### Working on the code

```bash
bun run fix                                           # format and apply safe fixes
bun run check                                         # lint, as CI does
bun nx run-many -t typecheck test -p frontend backend
bun nx run-many -t build -p frontend backend
```

| Read | For |
|---|---|
| [Coding standards](docs/instructions/index.md) | TypeScript, Three.js, backend and testing rules |
| [Languages](docs/instructions/languages.md) | Tone, glossary, and how to add words or a language |
| [Decisions](docs/decisions) | Why things are the way they are |
| [Team agreements](docs/README.md) | Branch names and architecture principles |

## License

MIT
