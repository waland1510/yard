# Scotland Yard Game Project Documentation

## Project Overview
A multiplayer implementation of the Scotland Yard board game with AI player support, built using modern web technologies.

## Technology Stack

### Frontend
- **Framework**: React with TypeScript
- **Build Tool**: Vite
- **Styling**: plain CSS
- **3D**: Three.js
- **State Management**: Custom stores using Zustand
- **Websocket**: Custom WebSocket implementation
- **Testing**: Vitest + React Testing Library

### Backend
- **Runtime**: Node.js with TypeScript
- **Framework**: Fastify
- **Database**: PostgreSQL with Drizzle ORM
- **WebSocket**: @fastify/websocket
- **API Integration**: Jev decision model for AI detectives, with a local heuristic fallback
- **Testing**: Vitest

### Shared
- **Package Management**: Bun
- **Monorepo Management**: Nx
- **Type Sharing**: shared-utils package
- **Code Quality**: Biome (lint and format)
- **Testing**: Vitest

## Project Structure

### Monorepo Structure
```
/apps
  /backend         # Fastify server
  /frontend        # React application
/shared-utils      # Shared types and utilities
```

### Key Components

#### Frontend (/apps/frontend)
- **/src/app/** - App shell and the game view
- **/src/setup/** - Game setup and player configuration
- **/src/hud/** - React HUD panels and overlays
- **/src/three/** - Three.js street scenes
- **/src/core/**, **/src/game/** - Game logic
- **/src/stores/** - State management using Zustand
- **/src/net/** - WebSocket and REST clients
- **/src/i18n/** - Every word the player reads, in five languages
- **/public/** - Game assets and data

#### Backend (/apps/backend)
- **/src/app/helpers/** - Helper functions including AI player logic
- **/src/app/routes/** - API endpoints
- **/src/app/migrations/** - Database migrations
- **/src/app/plugins/** - Fastify plugins
- **/src/eval/** - Simulated games for comparing how well the AI plays

#### Shared Utils (/shared-utils)
- **/src/lib/grid-map.ts** - Game board data structure
  - Defines the complete game map with 199 numbered stops
  - Each node contains:
    - Unique ID
    - X/Y coordinates for positioning
    - Connected nodes by transportation type (taxi, bus, underground)
    - Special connections (river nodes)
    - Optional flags for secret/double move locations
  - Used by both frontend and backend for move validation
- **/src/lib/deduction-engine.ts** - Every stop where Mr. X could be
- **/src/lib/game-rules.ts** - Rounds, sightings and tickets of quick and full games, and the difficulty
- **/src/lib/shared-utils.ts** - Shared types and utilities

## Key Features

### Game Mechanics
- Turn-based gameplay
- Board Navigation:
  - 199 interconnected stops across London
  - Three transportation methods:
    - Taxi (yellow connections, common, short distances)
    - Bus (green connections, medium distances)
    - Underground (red connections, long distances, limited stations)
  - River routes blocking certain paths
  - Connected nodes vary by transportation type
- Special moves (secret, double)
- Real-time updates via WebSocket

### AI Player Support
- The AI plays any seat nobody takes, at an easy, normal or hard level
- Optionally, the remote Jev model chooses the detectives' moves in normal games. The local AI plays
  whenever Jev is off or unavailable

### Multiplayer
- Real-time game state synchronization
- Player role selection
- Support for AI and human players
- Game state persistence

### Internationalization
Supports multiple languages:
- English (en)
- Ukrainian (uk)
- Polish (pl)
- French (fr)
- German (de)

The words live in `apps/frontend/src/i18n/`. See `docs/instructions/languages.md`.

## Database Schema

### Tables
1. **games**
   - id (PK)
   - channel
   - players (jsonb)
   - currentTurn
   - moves (jsonb)
   - status
   - isDoubleMove
   - theme
   - timestamps

2. **players**
   - id (PK)
   - gameId (FK)
   - username
   - role
   - position
   - previousPosition
   - ticket counts (taxi, bus, underground, secret, double)
   - isAI

3. **moves**
   - id (PK)
   - gameId (FK)
   - role
   - type
   - position
   - secret
   - double
   - timestamp

4. **ip_info**
   - id (PK)
   - username
   - location data
   - timestamps

## WebSocket Events

The messages are typed in `shared-utils`, and every one a page can send is handled in
`apps/backend/src/main.ts`.

## AI Player Implementation

- **Mr. X** (`crafty-culprit.ts`) asks what the detectives would believe after each move he could make, and
  whether one of them could land on him. He uses nothing a human Mr. X wouldn't know.
- **Detectives** work out every stop where he could be from what is public, then rank their moves
  (`heuristic-detective-policy.ts`). Easy and hard games have policies of their own.
- How well each level plays is measured in simulated games: see
  `docs/decisions/2026-12-30-difficulty.md` and `docs/instructions/backend.md`.

## Environment Configuration

The backend needs `DATABASE_URL`. Everything else is optional and listed in
`docs/instructions/backend.md`.

## Development Workflow

1. Install dependencies: `bun install`
2. Start development servers:
   - Frontend: `bun nx serve frontend`
   - Backend: `bun nx serve backend`
3. Run tests:
   - Unit tests: `bun nx test`

## Testing Strategy

1. **Unit Tests Only**
   - Frontend component testing with Vitest and React Testing Library
   - Backend service and helper function tests
   - AI player logic and move validation
   - Game state management
   - WebSocket handling
   - API endpoint testing
   - Database operations testing
   - Integration tests for critical paths

2. **Test Coverage Focus Areas**
   - Core game mechanics
   - AI player decision making
   - State management
   - WebSocket communication
   - Database operations
   - API endpoints
   - Error handling and edge cases

3. **Running Tests**
   ```
   bun nx test         # Run all unit tests
   bun nx test backend # Run backend tests only
   bun nx test frontend # Run frontend tests only
   ```

Note: There are no E2E tests; the e2e projects were removed in favor of comprehensive unit testing to improve reliability and development speed. Critical user paths are covered through integration tests within the unit testing framework.
