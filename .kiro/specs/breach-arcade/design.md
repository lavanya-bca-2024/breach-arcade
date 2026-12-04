# Design Document

## Overview

BreachArcade is a zero-backend, single-page React application that combines an OSINT/password-forensics engine with a playable 2D retro arcade game. Everything runs client-side: no server, no database, no paid API keys. The user pastes a public bio and a test password; three deterministic engine modules extract PII clues and score the password; an HTML5 Canvas game loop visualises those clues as attacking Hacker Bots; and accessory panels display a spear-phishing preview and a one-click armor fix.

The design follows a strict data-flow model: **Input → Engines → Results state → Rendering**. No engine module touches the DOM or React state directly — they are pure functions that accept plain JS objects and return plain JS objects, making them fully testable in isolation.

---

## Architecture

### High-Level Data Flow

```mermaid
flowchart TD
    A[User: Bio_Input + Password_Input] --> B[Analysis Trigger]
    B --> C1[PII_Engine\npiiExtractor.js]
    B --> C2[Entropy_Engine\nentropyAnalyzer.js]
    C1 --> D[piiClues: PII_Clue[]]
    C2 --> E[entropyResult: EntropyResult]
    D & E --> F[Personalized_Attack_Engine\npersonalizedAttack.js]
    F --> G[attackResult: AttackResult]
    D & E & G --> H[Results Context / useAnalysis hook]
    H --> I1[ArcadeCanvas.jsx]
    H --> I2[PhishingPreview.jsx]
    H --> I3[ArmorPanel.jsx]
    H --> I4[InputPanel.jsx\nvalidation feedback]
```

### Technology Stack

| Concern | Choice | Rationale |
|---|---|---|
| UI framework | React 18 + JSX | Component model suits the panel-based layout |
| Build tool | Vite 5 | Fast HMR, ES-module native, easy static output |
| Styling | Tailwind CSS 3 | Utility classes; dark-theme palette wired via config |
| Canvas rendering | HTML5 Canvas 2D API + `requestAnimationFrame` | No external game engine needed at this scale |
| Audio | Web Audio API (browser built-in) | Zero dependency; muted by default |
| Unit tests | Vitest | Native Vite integration, Jest-compatible API |
| Property tests | fast-check | TypeScript/JS PBT library; composable arbitraries |
| Deployment | Vite `build` → static files → Vercel / Netlify / GitHub Pages | Zero backend |

---

## Components and Interfaces

### File / Folder Structure

```
breach-arcade/
├── index.html
├── vite.config.js
├── tailwind.config.js
├── vitest.config.js
├── package.json
├── public/
│   └── favicon.ico
└── src/
    ├── main.jsx                      # React root mount
    ├── App.jsx                       # Root layout + AnalysisProvider
    ├── context/
    │   └── AnalysisContext.jsx       # Global results state + dispatch
    ├── hooks/
    │   └── useAnalysis.js            # Convenience hook over context
    ├── engine/
    │   ├── piiExtractor.js           # PII_Engine
    │   ├── entropyAnalyzer.js        # Entropy_Engine
    │   ├── personalizedAttack.js     # Personalized_Attack_Engine
    │   └── passphraseGenerator.js    # High_Entropy_Passphrase builder
    ├── data/
    │   ├── cities.js                 # 500+ city/country names
    │   ├── institutions.js           # 200+ college/university names
    │   ├── hobbies.js                # 100+ hobby terms
    │   ├── commonPasswords.js        # 10 000 common password strings
    │   └── wordlist.js               # 1 000 word list for passphrase
    ├── components/
    │   ├── InputPanel.jsx
    │   ├── ArcadeCanvas.jsx
    │   ├── PhishingPreview.jsx
    │   └── ArmorPanel.jsx
    ├── game/
    │   ├── GameLoop.js               # requestAnimationFrame manager
    │   ├── entities/
    │   │   ├── HackerBot.js
    │   │   ├── Projectile.js
    │   │   ├── Shield.js
    │   │   └── Core.js
    │   └── audio/
    │       └── SoundManager.js
    └── utils/
        ├── redaction.js              # Redacted_Safe_Bio builder
        └── phishingTemplate.js       # Phishing_Preview builder
```

### Component Hierarchy

```mermaid
graph TD
    App --> AnalysisProvider
    AnalysisProvider --> Layout
    Layout --> InputPanel
    Layout --> ResultsSection
    ResultsSection --> ArcadeCanvas
    ResultsSection --> PhishingPreview
    ResultsSection --> ArmorPanel
```

`ResultsSection` is conditionally rendered — it appears only after a successful analysis run.

### Component Interfaces

#### `InputPanel.jsx`

Props: none (reads/writes via `useAnalysis`).

Responsibilities:
- Renders Bio_Input textarea and Password_Input text field.
- Renders three Sample_Persona buttons.
- Shows inline validation if either field is empty on submit.
- Shows the "do not enter real passwords" warning badge.
- Calls `dispatch({ type: 'RUN_ANALYSIS' })` when both fields are non-empty.

#### `ArcadeCanvas.jsx`

Props: none (reads from `useAnalysis`).

Responsibilities:
- Owns a `<canvas>` ref and the `GameLoop` instance.
- Translates `analysisResults` into `HackerBot[]` on each new result.
- Exposes Play / Pause / Replay / Sound toggle controls as overlay buttons.
- Passes canvas dimensions and game state to the `GameLoop`.

#### `PhishingPreview.jsx`

Props: none (reads from `useAnalysis`).

Responsibilities:
- Calls `buildPhishingEmail(piiClues)` from `phishingTemplate.js`.
- Renders a mock email frame (From / Subject / Body).
- Highlights PII-derived spans with `color: #ff2d55`.
- Shows generic fallback when fewer than two named-entity clues are present.

#### `ArmorPanel.jsx`

Props: none (reads from `useAnalysis`).

Responsibilities:
- Calls `buildRedactedBio(bioInput, piiClues)` from `redaction.js`.
- Calls `generatePassphrase()` from `passphraseGenerator.js`.
- Provides copy-to-clipboard buttons (async Clipboard API).
- Shows transient "Copied!" toast within 500 ms.
- "Re-Test With Armor" sets Password_Input to the passphrase and re-triggers analysis.

---

## Data Models

### `PII_Clue`

```js
{
  category: 'email' | 'birth_year' | 'age' | 'name' |
            'location' | 'institution' | 'pet' | 'hobby' | 'phone',
  value: string   // normalized, lowercased for deduplication key
}
```

### `EntropyResult`

```js
{
  raw_bits: number,           // log2(charset_size) × length
  penalized_bits: number,     // after repeat/sequence penalties
  charset_size: number,       // e.g. 26, 52, 62, 95
  active_classes: string[],   // ['lowercase','uppercase','digits','symbols']
  crack_time_string: string,  // e.g. "3.4 years"
  is_dictionary_match: boolean,
  detected_patterns: Array<{ type: 'repeat'|'sequence', value: string }>
}
```

### `AttackResult`

```js
{
  strength_score: number,     // 0–100
  matched_clues: PII_Clue[],
  personalized_penalty: number, // 0–60
  risk_level: 'Critical' | 'High' | 'Medium' | 'Low'
}
```

### `AnalysisState` (React Context)

```js
{
  bioInput: string,
  passwordInput: string,
  piiClues: PII_Clue[],
  entropyResult: EntropyResult | null,
  attackResult: AttackResult | null,
  status: 'idle' | 'running' | 'done' | 'error',
  error: string | null
}
```

### Game Entity Types (internal to `src/game/`)

```js
// HackerBot
{
  id: string,
  clue: PII_Clue | { category: 'weakness', value: string },
  x: number, y: number,
  speed: number,          // px/frame, derived from severity
  hp: number,
  label: string,          // displayed above sprite
  fireInterval: number,   // ms between projectiles
  lastFired: number       // timestamp
}

// Projectile
{
  id: string,
  x: number, y: number,
  vx: number, vy: number,
  damage: number
}

// GameState
{
  bots: HackerBot[],
  projectiles: Projectile[],
  shieldIntegrity: number,   // 0–100
  wave: number,
  elapsedMs: number,
  status: 'playing' | 'paused' | 'breach' | 'idle'
}
```

---

## Engine Module Interfaces

### `piiExtractor.js`

```js
/**
 * @param {string} bioText
 * @returns {PII_Clue[]}
 */
export function extractPII(bioText): PII_Clue[]
```

Internally applies extraction steps in this order:
1. Email regex (`/[^\s@]+@[^\s@]+\.[^\s@]+/g`).
2. Birth-year regex (`/\b(19[2-9]\d|200\d|2010)\b/g`).
3. Age phrase regex (`/\b(age\s+(\d{1,3})|(\d{1,3})\s+years?\s+old)\b/gi`).
4. Proper-name extraction: title-case sequences of 1–4 tokens; filters against stop-word set and `cities.js` / `institutions.js`.
5. Location matching: scan tokens against `cities.js`.
6. Institution matching: scan tokens against `institutions.js`.
7. Pet-trigger phrase matching: nouns following "my dog", "my cat", "my pet", "named", "called".
8. Hobby matching: tokens against `hobbies.js`.
9. Phone pattern regex (`/(\+?\d[\d\s\-\.\(\)]{6,13}\d)/g`).
10. Deduplication by `category:value` key.

### `entropyAnalyzer.js`

```js
/**
 * @param {string} password
 * @returns {EntropyResult}
 */
export function analyzeEntropy(password): EntropyResult
```

Steps:
1. Detect active character classes → compute `charset_size`.
2. `raw_bits = log2(charset_size) * password.length` (treat 0-length as 0 bits).
3. Scan `commonPasswords` set → set `is_dictionary_match`.
4. If dictionary match → `penalized_bits = 0`, `crack_time_string = 'Instant'`.
5. Otherwise detect repeat runs ≥3 and sequential keyboard runs ≥4; apply 20% penalty per run to `penalized_bits`.
6. `crack_time_string` from `(charset_size ** length) / 1e10` seconds converted to human units.

Keyboard sequences to detect (and their reverses): `qwertyuiop`, `asdfghjkl`, `zxcvbnm`, `1234567890`, `!@#$%^&*()`.

### `personalizedAttack.js`

```js
/**
 * @param {string} password
 * @param {PII_Clue[]} piiClues
 * @param {EntropyResult} entropyResult
 * @returns {AttackResult}
 */
export function scorePassword(password, piiClues, entropyResult): AttackResult
```

Steps:
1. Normalise password to lowercase; also produce leet-decoded variant (`4→a`, `3→e`, `1→i`, `0→o`, `5→s`).
2. For each `PII_Clue`, check if `clue.value` appears as substring of either variant.
3. Accumulate `matched_clues`; `penalty = min(matched_clues.length * 15, 60)`.
4. Map `entropyResult.penalized_bits` to 0–100: `entropy_score = clamp(penalized_bits / 1.28, 0, 100)` (128 bits → 100).
5. `strength_score = clamp(entropy_score - penalty, 0, 100)`.
6. `risk_level`: 0–24 → "Critical", 25–49 → "High", 50–74 → "Medium", 75–100 → "Low".

### `passphraseGenerator.js`

```js
/**
 * @returns {{ passphrase: string, entropyBits: number }}
 */
export function generatePassphrase()
```

Steps:
1. Use `crypto.getRandomValues` to pick ≥5 indices from `wordlist.js` (1,000 words).
2. Choose separator randomly from `['-', '.', '_']`.
3. Compute entropy: `floor(log2(1000)) * wordCount + floor(log2(3))` (≈49.9 bits per 5 words from 1000 words + separator ≈ 1.6 bits). To guarantee ≥60 bits, use 6 words minimum: `6 * log2(1000) ≈ 59.8` — round up to 7 words to safely exceed 60 bits (`7 * 9.97 ≈ 69.8 bits`).
4. Verify via `analyzeEntropy` and retry with one additional word until ≥60 bits is confirmed.

> **Design decision**: 7 words from a 1,000-word list gives ≈69.8 bits of entropy even before separator entropy is added. This provides comfortable headroom above the 60-bit requirement.

---

## ArcadeCanvas Game Loop Architecture

### Game Loop Sequence

```mermaid
sequenceDiagram
    participant React as ArcadeCanvas.jsx
    participant GL as GameLoop.js
    participant Canvas as Canvas 2D Context

    React->>GL: start(canvas, initialGameState)
    loop Every frame (~16.7ms at 60fps)
        GL->>GL: update(deltaTime)
        GL->>GL: moveProjectiles()
        GL->>GL: moveBots()
        GL->>GL: detectCollisions()
        GL->>GL: spawnProjectiles()
        GL->>Canvas: clearRect()
        GL->>Canvas: drawCore()
        GL->>Canvas: drawShield(integrity)
        GL->>Canvas: drawBots()
        GL->>Canvas: drawProjectiles()
        GL->>Canvas: drawHUD()
    end
    React->>GL: pause() / resume() / reset()
```

### `GameLoop.js`

```js
class GameLoop {
  constructor(canvas, gameState, soundManager) {}

  start()   // begins requestAnimationFrame loop
  pause()   // cancels rAF, preserves state
  resume()  // restarts rAF from current state
  reset(newGameState) // resets state and restarts
  stop()    // cancels rAF, clears canvas

  // Internal
  _tick(timestamp) {}  // called by rAF; computes deltaTime
  _update(dt) {}       // physics/game-logic step
  _draw() {}           // render step
}
```

### Entity Lifecycle

1. **Spawn**: on analysis completion, one `HackerBot` per `PII_Clue` + one per detected weakness pattern. All bots start at a random point on the canvas perimeter.
2. **Move**: each bot advances toward the canvas center at its `speed` (px/frame).
3. **Fire**: each bot fires a `Projectile` at `fireInterval` ms intervals; projectile velocity points toward center.
4. **Collision**: projectile within `shieldRadius` → shield impact effect + decrement `shieldIntegrity`.
5. **Game Over**: `shieldIntegrity <= 0` → status = `'breach'` → "BREACH!" overlay.

### Wave Management

For the initial design, all bots from the analysis spawn as Wave 1. If the user clicks "Re-Test With Armor", a Wave 2 spawns with new bots derived from the re-scored password (which should have fewer/weaker bots). Wave number is tracked in `GameState.wave` and displayed in the HUD.

### Rendering Details

- **Background**: filled `#0a0e17` each frame.
- **Digital_Identity_Core**: concentric neon-cyan circles with a pulsing glow effect (alpha oscillation using `sin(timestamp/600)`).
- **Password_Shield**: arc drawn at `integrity / 100 * 2π` radians; color interpolated cyan→emerald→crimson as integrity falls.
- **Hacker_Bots**: 16×16 pixel glitch sprites drawn via Canvas API geometry (no external images needed); label drawn above in `10px monospace` neon crimson.
- **Projectiles**: 4px neon crimson circles.
- **HUD**: top-left overlay — `Wave N | Bots: N | Shield: N% | Time: 00:00`.

### `SoundManager.js`

```js
class SoundManager {
  constructor()       // creates AudioContext (suspended until user gesture)
  enable() / disable()
  playSpawn()         // short ascending blip, ~80ms
  playImpact()        // short noise burst, ~60ms
  playBreach()        // descending sweep, ~400ms
}
```

All sounds synthesised procedurally via Web Audio API oscillators and noise buffers — no audio files to host.

---

## State Management Approach

A single `AnalysisContext` holds all shared application state. `useReducer` manages transitions; there is no external state library.

```js
// AnalysisContext.jsx
const initialState = {
  bioInput: '',
  passwordInput: '',
  piiClues: [],
  entropyResult: null,
  attackResult: null,
  status: 'idle',
  error: null
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_BIO': ...
    case 'SET_PASSWORD': ...
    case 'LOAD_PERSONA': ...
    case 'RUN_ANALYSIS': ...   // triggers engine pipeline, sets status = 'running'
    case 'ANALYSIS_DONE': ...  // sets piiClues, entropyResult, attackResult, status = 'done'
    case 'ANALYSIS_ERROR': ...
    case 'RETEST_WITH_ARMOR': ...
  }
}
```

The `RUN_ANALYSIS` action is handled synchronously (all engines are pure, CPU-only functions). For the word lists and password list (loaded once at module initialisation), no async loading is needed.

### Context Shape Consumed by Components

```
InputPanel     → bioInput, passwordInput, status, dispatch
ArcadeCanvas   → piiClues, attackResult, entropyResult, status
PhishingPreview→ piiClues, status
ArmorPanel     → bioInput, piiClues, attackResult, dispatch
```

---

## Build and Test Tooling Setup

### `vite.config.js`

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist' }
})
```

### `tailwind.config.js`

```js
export default {
  content: ['./index.html', './src/**/*.{jsx,js}'],
  theme: {
    extend: {
      colors: {
        arcade: {
          bg:      '#0a0e17',
          cyan:    '#00f5ff',
          emerald: '#00ff88',
          crimson: '#ff2d55',
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'monospace']
      }
    }
  }
}
```

### `vitest.config.js`

```js
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{js,jsx}']
  }
})
```

### Key `package.json` scripts

```json
{
  "scripts": {
    "dev":   "vite",
    "build": "vite build",
    "test":  "vitest run",
    "coverage": "vitest run --coverage"
  },
  "dependencies": {
    "react": "^18",
    "react-dom": "^18"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4",
    "vite": "^5",
    "tailwindcss": "^3",
    "autoprefixer": "^10",
    "postcss": "^8",
    "vitest": "^1",
    "jsdom": "^24",
    "@vitest/coverage-v8": "^1",
    "fast-check": "^3"
  }
}
```

---

## Error Handling

| Scenario | Handling |
|---|---|
| Bio_Input or Password_Input empty on submit | `InputPanel` shows inline validation; `RUN_ANALYSIS` is never dispatched |
| Bio with no PII | `PII_Engine` returns `[]`; `PhishingPreview` renders generic fallback; game spawns zero bots (empty canvas with shield intact) |
| Clipboard API unavailable | `ArmorPanel` catches the rejection and shows "Copy unavailable — please select manually" |
| `crypto.getRandomValues` unavailable (very old browser) | `passphraseGenerator` falls back to `Math.random` with a console warning |
| Canvas not supported | `ArcadeCanvas` renders a `<noscript>`-style fallback message |
| Analysis throws an unexpected error | `reducer` catches via try/catch in `RUN_ANALYSIS` handler; sets `status = 'error'` and surfaces `error` string to UI |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: PII extraction completeness

*For any* string constructed by concatenating randomly selected PII_Clue values (at least one per category), the PII_Engine SHALL extract at least as many PII_Clues as the number of distinct category–value pairs inserted.

**Validates: Requirements 9.2**

---

### Property 2: Redaction leaves no PII leakage

*For any* non-empty list of PII_Clues and any Bio_Input that contains each clue's value as a substring, every clue value SHALL be absent from the Redacted_Safe_Bio output — the redacted bio must contain no string that matches any original PII_Clue value.

**Validates: Requirements 9.3**

---

### Property 3: Redaction is idempotent

*For any* Bio_Input and PII_Clue list, applying the redaction function twice SHALL produce the same string as applying it once.

**Validates: Requirements 9.4**

---

### Property 4: Entropy monotonicity

*For any* password A and password B where B is A with one or more characters appended that introduce a new character class not already present in A, the penalized entropy of B SHALL be greater than or equal to the penalized entropy of A.

**Validates: Requirements 10.1**

---

### Property 5: Strength_Score is bounded

*For any* arbitrary password string and any arbitrary list of PII_Clues, the Strength_Score returned by `scorePassword` SHALL fall within the closed interval [0, 100].

**Validates: Requirements 10.2**

---

### Property 6: Passphrase entropy round-trip

*For any* passphrase produced by `generatePassphrase`, re-computing its entropy via `analyzeEntropy` SHALL yield a penalized_bits value of at least 60.

**Validates: Requirements 10.4, 7.3**

---

## Testing Strategy

### Dual Testing Approach

Both example-based unit tests (Vitest) and property-based tests (fast-check) are used. Unit tests cover concrete examples and integration between components; property tests validate universal invariants across the full input space.

### Unit Tests (Vitest)

- **PII extraction fixtures** (Requirement 9.1): one test per PII category using a representative bio fixture asserting at least one correct extraction.
- **Redaction idempotence** (Requirement 9.4): `redact(redact(bio, clues)) === redact(bio, clues)` for a fixed fixture.
- **PII match unit test** (Requirement 10.3): a password equal to a PII_Clue value receives `strength_score <= 25`.
- **Dictionary match unit test**: "password123" is flagged as `is_dictionary_match = true` and `crack_time_string = 'Instant'`.
- **Leet-speak unit test**: password "h4ck3r" matches a clue value "hacker".
- **Risk level boundaries**: explicit assertions at scores 0, 24, 25, 49, 50, 74, 75, 100.
- **Game state bounds**: shield integrity never exceeds 100 or goes below 0 when projectile impacts are applied.

### Property-Based Tests (fast-check, minimum 100 iterations each)

Each test references its design property in a comment.

**Property 1 — PII Extraction Completeness**
```
// Feature: breach-arcade, Property 1: PII extraction completeness
fc.assert(fc.property(
  arbitraryPIIBio(),       // generates a bio from randomly selected PII values
  ({ bio, insertedClues }) => {
    const extracted = extractPII(bio)
    return extracted.length >= insertedClues.length
  }
), { numRuns: 100 })
```

**Property 2 — Redaction No-Leakage**
```
// Feature: breach-arcade, Property 2: Redaction leaves no PII leakage
fc.assert(fc.property(
  arbitraryBioWithClues(),
  ({ bio, clues }) => {
    const redacted = buildRedactedBio(bio, clues)
    return clues.every(c => !redacted.toLowerCase().includes(c.value.toLowerCase()))
  }
), { numRuns: 100 })
```

**Property 3 — Redaction Idempotence**
```
// Feature: breach-arcade, Property 3: Redaction is idempotent
fc.assert(fc.property(
  arbitraryBioWithClues(),
  ({ bio, clues }) => {
    const once = buildRedactedBio(bio, clues)
    const twice = buildRedactedBio(once, clues)
    return once === twice
  }
), { numRuns: 100 })
```

**Property 4 — Entropy Monotonicity**
```
// Feature: breach-arcade, Property 4: Entropy monotonicity
fc.assert(fc.property(
  arbitraryPasswordPair(),  // generates (A, B) where B = A + chars from new class
  ({ passwordA, passwordB }) => {
    const a = analyzeEntropy(passwordA)
    const b = analyzeEntropy(passwordB)
    return b.penalized_bits >= a.penalized_bits
  }
), { numRuns: 100 })
```

**Property 5 — Strength_Score Bounds**
```
// Feature: breach-arcade, Property 5: Strength_Score is bounded
fc.assert(fc.property(
  fc.string(),
  fc.array(arbitraryPIIClue()),
  (password, clues) => {
    const entropy = analyzeEntropy(password)
    const { strength_score } = scorePassword(password, clues, entropy)
    return strength_score >= 0 && strength_score <= 100
  }
), { numRuns: 100 })
```

**Property 6 — Passphrase Entropy Round-Trip**
```
// Feature: breach-arcade, Property 6: Passphrase entropy round-trip
fc.assert(fc.property(
  fc.constant(null),   // generator has no input; test repeatability via multiple runs
  () => {
    const { passphrase } = generatePassphrase()
    const { penalized_bits } = analyzeEntropy(passphrase)
    return penalized_bits >= 60
  }
), { numRuns: 100 })
```

### Test File Locations

```
src/engine/piiExtractor.test.js
src/engine/entropyAnalyzer.test.js
src/engine/personalizedAttack.test.js
src/engine/passphraseGenerator.test.js
src/utils/redaction.test.js
```
