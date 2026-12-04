# Implementation Plan: BreachArcade

## Overview

Implement BreachArcade as a zero-backend React + Vite + Tailwind CSS single-page application. The build proceeds in layers: project scaffold → static data → engine modules → game entities and loop → React components and context → UI polish → test suite → build verification. Each task is discrete and builds directly on the previous ones, with no orphaned code.

## Tasks

- [x] 1. Scaffold project structure and install dependencies
  - Initialize a Vite + React project at the workspace root (`npm create vite@latest . -- --template react`).
  - Install runtime dependencies: `react@^18`, `react-dom@^18`.
  - Install dev dependencies: `@vitejs/plugin-react@^4`, `vite@^5`, `tailwindcss@^3`, `autoprefixer@^10`, `postcss@^8`, `vitest@^1`, `jsdom@^24`, `@vitest/coverage-v8@^1`, `fast-check@^3`.
  - Write `vite.config.js`, `tailwind.config.js` (with arcade color tokens and mono font family), `postcss.config.js`, and `vitest.config.js` exactly as specified in the design document.
  - Create `index.html` with a `<div id="root">` mount point and import of `src/main.jsx`.
  - Create the full folder tree: `src/engine/`, `src/data/`, `src/components/`, `src/game/entities/`, `src/game/audio/`, `src/context/`, `src/hooks/`, `src/utils/`.
  - Write a minimal `src/main.jsx` that mounts `<App />` to `#root`.
  - Write a minimal `src/App.jsx` that returns `<div>BreachArcade</div>` as a placeholder.
  - _Requirements: 8.1, 8.2_

- [x] 2. Create static data files
  - [x] 2.1 Create `src/data/cities.js` exporting an array of at least 500 city and country name strings (lowercase for matching).
    - _Requirements: 2.5_
  - [x] 2.2 Create `src/data/institutions.js` exporting an array of at least 200 college and university name strings.
    - _Requirements: 2.6_
  - [x] 2.3 Create `src/data/hobbies.js` exporting an array of at least 100 hobby and interest keyword strings.
    - _Requirements: 2.8_
  - [x] 2.4 Create `src/data/commonPasswords.js` exporting a `Set` (or array exported as a `Set`) of at least 10,000 common password strings.
    - _Requirements: 3.4_
  - [x] 2.5 Create `src/data/wordlist.js` exporting an array of at least 1,000 lowercase word strings for passphrase generation.
    - _Requirements: 7.2_

- [ ] 3. Implement PII extraction engine
  - [-] 3.1 Implement `src/engine/piiExtractor.js` exporting `extractPII(bioText)`.
    - Apply extraction steps in the order specified in the design: email regex, birth-year regex, age-phrase regex, proper-name extraction (title-case sequences filtered against stop-words, cities, institutions), location matching against `cities.js`, institution matching against `institutions.js`, pet-trigger phrase matching, hobby matching against `hobbies.js`, phone-pattern regex.
    - Assign each result a `category` and lowercase `value`; deduplicate by `category:value` key.
    - Return `[]` without throwing when no patterns match.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11, 2.12_

  - [ ]* 3.2 Write unit tests for `piiExtractor.js` in `src/engine/piiExtractor.test.js`.
    - Assert that a representative bio fixture produces at least one clue of each of the nine supported categories.
    - Assert that an empty string returns `[]`.
    - Assert deduplication: identical category–value pairs appear only once.
    - _Requirements: 9.1_

- [ ] 4. Implement password entropy analyzer
  - [~] 4.1 Implement `src/engine/entropyAnalyzer.js` exporting `analyzeEntropy(password)`.
    - Detect active character classes and compute `charset_size` and `raw_bits`.
    - Check password against `commonPasswords` set; if matched, set `penalized_bits = 0` and `crack_time_string = 'Instant'`.
    - Detect repeated-character runs ≥3 and sequential keyboard runs ≥4 (and their reverses); apply 20% penalty per run.
    - Compute `crack_time_string` from `(charset_size ** length) / 1e10` seconds converted to human-readable units.
    - Return a fully typed `EntropyResult` object with all eight fields defined in the design.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

  - [ ]* 4.2 Write unit tests for `entropyAnalyzer.js` in `src/engine/entropyAnalyzer.test.js`.
    - Assert that "password123" sets `is_dictionary_match = true` and `crack_time_string = 'Instant'`.
    - Assert risk-level boundary scores: explicit checks at Strength_Score values 0, 24, 25, 49, 50, 74, 75, 100.
    - Assert that a pure lowercase 8-character password has `active_classes` = `['lowercase']`.
    - _Requirements: 3.4, 3.5_

- [ ] 5. Implement personalized attack engine and passphrase generator
  - [~] 5.1 Implement `src/engine/personalizedAttack.js` exporting `scorePassword(password, piiClues, entropyResult)`.
    - Normalise password to lowercase and produce leet-decoded variant.
    - For each `PII_Clue`, check substring match against either variant; accumulate `matched_clues`.
    - Compute `penalty = min(matched_clues.length * 15, 60)`.
    - Map `penalized_bits` to `entropy_score` via `clamp(penalized_bits / 1.28, 0, 100)`.
    - Compute `strength_score = clamp(entropy_score - penalty, 0, 100)`.
    - Assign `risk_level`: 0–24 → "Critical", 25–49 → "High", 50–74 → "Medium", 75–100 → "Low".
    - Return `AttackResult` with all five fields defined in the design.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [~] 5.2 Implement `src/engine/passphraseGenerator.js` exporting `generatePassphrase()`.
    - Use `crypto.getRandomValues` to pick indices from `wordlist.js`; fall back to `Math.random` with a `console.warn` if unavailable.
    - Start with 7 words (≈69.8 bits) joined by a randomly chosen separator (`'-'`, `'.'`, `'_'`).
    - Verify via `analyzeEntropy`; retry adding one word at a time until `penalized_bits >= 60`.
    - Return `{ passphrase: string, entropyBits: number }`.
    - _Requirements: 7.2, 7.3, 7.4_

  - [ ]* 5.3 Write unit tests for `personalizedAttack.js` in `src/engine/personalizedAttack.test.js`.
    - Assert that a password equal to a PII clue value produces `strength_score <= 25`.
    - Assert that leet variant "h4ck3r" matches clue value "hacker".
    - Assert that an empty `piiClues` list produces `personalized_penalty = 0` and `matched_clues = []`.
    - _Requirements: 10.3_

  - [ ]* 5.4 Write unit tests for `passphraseGenerator.js` in `src/engine/passphraseGenerator.test.js`.
    - Assert that `generatePassphrase()` returns a string with at least 5 word tokens.
    - Assert that the returned `entropyBits` value is at least 60.
    - _Requirements: 7.3_

- [~] 6. Checkpoint — Verify engine modules
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Implement redaction and phishing template utilities
  - [~] 7.1 Implement `src/utils/redaction.js` exporting `buildRedactedBio(bioInput, piiClues)`.
    - Replace each `clue.value` occurrence in `bioInput` (case-insensitive) with its category-labelled placeholder (e.g., `[NAME]`, `[LOCATION]`, `[BIRTH_YEAR]`).
    - Apply replacements iteratively so the second application returns the same string as the first (idempotence).
    - _Requirements: 7.1_

  - [~] 7.2 Implement `src/utils/phishingTemplate.js` exporting `buildPhishingEmail(piiClues)`.
    - Insert extracted clue values (name, employer, location, institution, hobby) into a templated email body that mimics a credible social-engineering lure.
    - Return `{ from, subject, body, highlightedClues }` where `highlightedClues` maps clue values to their span positions for color highlighting.
    - If fewer than two distinct named-entity clues (name or employer) are present, return a generic template and set `isGeneric = true`.
    - _Requirements: 6.1, 6.2, 6.4, 6.5_

  - [ ]* 7.3 Write unit tests for `redaction.js` in `src/utils/redaction.test.js`.
    - Assert that `buildRedactedBio(buildRedactedBio(bio, clues), clues) === buildRedactedBio(bio, clues)` for a fixed fixture (idempotence).
    - Assert that a bio containing a known email address has no email string in the redacted output.
    - _Requirements: 9.4_

- [ ] 8. Implement global state management
  - [~] 8.1 Implement `src/context/AnalysisContext.jsx` with `useReducer` handling actions: `SET_BIO`, `SET_PASSWORD`, `LOAD_PERSONA`, `RUN_ANALYSIS`, `ANALYSIS_DONE`, `ANALYSIS_ERROR`, `RETEST_WITH_ARMOR`.
    - `RUN_ANALYSIS` runs the full engine pipeline synchronously (extractPII → analyzeEntropy → scorePassword) wrapped in try/catch; on success dispatches `ANALYSIS_DONE`, on error dispatches `ANALYSIS_ERROR`.
    - Initial state: `{ bioInput: '', passwordInput: '', piiClues: [], entropyResult: null, attackResult: null, status: 'idle', error: null }`.
    - Export `AnalysisProvider` component and `AnalysisContext`.
    - _Requirements: 1.5, 1.6_

  - [~] 8.2 Implement `src/hooks/useAnalysis.js` as a convenience hook that calls `useContext(AnalysisContext)` and throws if used outside the provider.
    - _Requirements: 1.5_

- [ ] 9. Implement game entities and audio
  - [~] 9.1 Implement `src/game/entities/Core.js` with a `drawCore(ctx, cx, cy, timestamp)` function that renders concentric neon-cyan circles with a pulsing glow (alpha via `Math.sin(timestamp / 600)`).
    - _Requirements: 5.2_

  - [~] 9.2 Implement `src/game/entities/Shield.js` with a `drawShield(ctx, cx, cy, radius, integrity)` function that draws an arc spanning `integrity / 100 * 2π` radians, interpolating color cyan → emerald → crimson as integrity falls.
    - _Requirements: 5.3, 5.7_

  - [~] 9.3 Implement `src/game/entities/HackerBot.js` as a class with constructor `(id, clue, startX, startY, speed, hp, fireInterval)`, properties `x`, `y`, `label`, `lastFired`, and methods `move(cx, cy)` and `shouldFire(now)`.
    - Derive `speed` and `fireInterval` from threat severity (PII category: email/name = higher severity than hobby).
    - Render via `draw(ctx)` using Canvas API geometry (16×16 glitch sprite + label above in `10px monospace` neon crimson).
    - _Requirements: 5.4, 5.5, 5.6_

  - [~] 9.4 Implement `src/game/entities/Projectile.js` as a class with constructor `(id, x, y, vx, vy, damage)`, method `move()`, and `draw(ctx)` as a 4px neon crimson circle.
    - _Requirements: 5.6_

  - [~] 9.5 Implement `src/game/audio/SoundManager.js` as a class with `enable()`, `disable()`, `playSpawn()`, `playImpact()`, and `playBreach()` methods.
    - Create `AudioContext` on first enable (suspended until user gesture); synthesize all sounds procedurally via Web Audio API oscillators and noise buffers — no audio files.
    - _Requirements: 5.11, 5.12_

- [ ] 10. Implement the game loop
  - [~] 10.1 Implement `src/game/GameLoop.js` as a class with `start()`, `pause()`, `resume()`, `reset(newGameState)`, and `stop()` methods.
    - `_tick(timestamp)` computes `deltaTime` and calls `_update(dt)` then `_draw()`.
    - `_update(dt)` moves all bots toward center, moves all projectiles, fires new projectiles when `shouldFire` is true, detects projectile–shield collisions (decrement `shieldIntegrity`, trigger impact sound, visual effect), and transitions to `'breach'` when `shieldIntegrity <= 0`.
    - `_draw()` clears canvas (`#0a0e17`), then draws Core, Shield, HackerBots, Projectiles, and HUD overlay (`Wave N | Bots: N | Shield: N% | Time: MM:SS`).
    - Manage wave tracking in `GameState.wave`; expose `gameState` as a readable property for the React component.
    - _Requirements: 5.1, 5.2, 5.3, 5.6, 5.7, 5.8, 5.9_

  - [~] 10.2 Wire spawn logic: given `piiClues` and `attackResult.matched_clues`, spawn one `HackerBot` per distinct PII_Clue and one per detected password weakness pattern; place each at a random point on the canvas perimeter.
    - _Requirements: 5.4, 5.5_

- [ ] 11. Implement React components
  - [~] 11.1 Implement `src/components/InputPanel.jsx`.
    - Render Bio_Input textarea (`aria-label="Bio input"`) and Password_Input text field (`aria-label="Password input"`).
    - Render a visible warning badge "⚠ Do not enter real production passwords".
    - Render three `Sample_Persona` buttons ("Over-Sharing College Student", "Startup Founder Bio", "Hardened Security Pro") that dispatch `LOAD_PERSONA` with pre-loaded bio + password strings.
    - On submit: if either field is empty, show inline validation message and do not dispatch `RUN_ANALYSIS`; otherwise dispatch `RUN_ANALYSIS`.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [~] 11.2 Implement `src/components/ArcadeCanvas.jsx`.
    - Create a `<canvas>` ref and instantiate `GameLoop` with initial `GameState` derived from `analysisResults`.
    - Translate `piiClues` and `attackResult` into `HackerBot[]` on each new result via a `useEffect`.
    - Expose Play, Pause, Replay, and Sound-toggle overlay buttons; wire them to `gameLoop.start/pause/resume/reset` and `soundManager.enable/disable`.
    - On "Re-Test With Armor" action (from ArmorPanel), call `gameLoop.reset(newGameState)` with the updated bots.
    - Render a fallback message if the canvas API is unavailable.
    - Apply ARIA label `"Shield defense arcade game canvas"`.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 5.11, 5.12, 5.13_

  - [~] 11.3 Implement `src/components/PhishingPreview.jsx`.
    - Call `buildPhishingEmail(piiClues)` and render a mock email frame with From, Subject, and Body fields in a visually distinct "email client" style.
    - Highlight each PII-derived span with `color: #ff2d55`.
    - Display the label "Simulated — Not a Real Email" prominently.
    - Render generic fallback with an explanatory note when `isGeneric = true`.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [~] 11.4 Implement `src/components/ArmorPanel.jsx`.
    - Call `buildRedactedBio(bioInput, piiClues)` and `generatePassphrase()` and display both outputs.
    - Display the computed `entropyBits` value alongside the passphrase in a monospace font.
    - Provide copy-to-clipboard buttons for both outputs using the async Clipboard API; catch unavailability and show "Copy unavailable — please select manually".
    - Display a transient "Copied!" toast within 500 ms of a successful copy.
    - Provide "Re-Test With Armor" button that dispatches `RETEST_WITH_ARMOR` with the generated passphrase.
    - Apply ARIA labels to all interactive controls.
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8_

- [ ] 12. Implement App layout and wire everything together
  - [~] 12.1 Update `src/App.jsx` to wrap the application in `<AnalysisProvider>` and render the full layout: `InputPanel` always visible; `ArcadeCanvas`, `PhishingPreview`, and `ArmorPanel` conditionally rendered when `status === 'done'`.
    - _Requirements: 1.1, 8.4_

  - [~] 12.2 Apply global Tailwind styles: set `bg-arcade-bg` on the root, use `font-mono` for all telemetry values, apply the neon color tokens throughout panels consistent with the design palette.
    - Animate numeric telemetry values (entropy bits, crack-time, strength score) with a CSS/JS count-up animation of 300–600 ms on first render.
    - Ensure layout is responsive from 375 px to 1920 px viewport width.
    - Verify all interactive elements have ARIA labels and that text color-contrast ratio meets WCAG 2.1 AA (≥4.5:1).
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

- [~] 13. Checkpoint — Verify full application renders and engines are wired
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 14. Implement property-based and remaining unit tests
  - [~] 14.1 Extend `src/engine/piiExtractor.test.js` with property tests.
    - **Property 1: PII extraction completeness** — for any string built from randomly selected PII clue values, `extractPII` extracts at least as many clues as were inserted.
    - Use `fc.assert` with `numRuns: 100`.
    - **Validates: Requirements 9.2**

  - [ ]* 14.2 Extend `src/utils/redaction.test.js` with property tests.
    - **Property 2: Redaction leaves no PII leakage** — for any non-empty clue list and any bio containing each clue value, every clue value is absent from the redacted output.
    - **Property 3: Redaction is idempotent** — `buildRedactedBio(buildRedactedBio(bio, clues), clues) === buildRedactedBio(bio, clues)` for all inputs.
    - Use `fc.assert` with `numRuns: 100` for each property.
    - **Validates: Requirements 9.3, 9.4**

  - [ ]* 14.3 Extend `src/engine/entropyAnalyzer.test.js` with property tests.
    - **Property 4: Entropy monotonicity** — for any (passwordA, passwordB) where B is A with characters from a new character class appended, `penalized_bits` of B ≥ `penalized_bits` of A.
    - Use `fc.assert` with `numRuns: 100`.
    - **Validates: Requirements 10.1**

  - [ ]* 14.4 Extend `src/engine/personalizedAttack.test.js` with property tests.
    - **Property 5: Strength_Score is bounded** — for any arbitrary password string and any arbitrary PII clue list, `strength_score` is in [0, 100].
    - Use `fc.assert` with `numRuns: 100`.
    - **Validates: Requirements 10.2**

  - [ ]* 14.5 Extend `src/engine/passphraseGenerator.test.js` with property tests.
    - **Property 6: Passphrase entropy round-trip** — for any passphrase produced by `generatePassphrase`, re-computing via `analyzeEntropy` yields `penalized_bits >= 60`.
    - Use `fc.assert` with `numRuns: 100`.
    - **Validates: Requirements 10.4, 7.3**

- [~] 15. Final checkpoint — Full test suite and production build
  - Run `npm test` (vitest run) and confirm all tests pass.
  - Run `npm run build` (vite build) and confirm the `dist/` output is generated without errors.
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP; core functionality is fully implemented without them.
- Each task references specific requirements for traceability.
- All engine modules are pure functions — no DOM or React state access — making them independently testable.
- The six correctness properties in the design document are each covered by a dedicated PBT sub-task (14.1–14.5).
- Checkpoints at tasks 6, 13, and 15 provide natural integration gates.
- The design specifies JavaScript (not TypeScript); all files use `.js` / `.jsx` extensions as listed in the design.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4", "2.5"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["3.2", "4.1"] },
    { "id": 4, "tasks": ["4.2", "5.1", "5.2"] },
    { "id": 5, "tasks": ["5.3", "5.4"] },
    { "id": 6, "tasks": ["6"] },
    { "id": 7, "tasks": ["7.1", "7.2"] },
    { "id": 8, "tasks": ["7.3", "8.1"] },
    { "id": 9, "tasks": ["8.2"] },
    { "id": 10, "tasks": ["9.1", "9.2", "9.3", "9.4", "9.5"] },
    { "id": 11, "tasks": ["10.1"] },
    { "id": 12, "tasks": ["10.2"] },
    { "id": 13, "tasks": ["11.1", "11.2", "11.3", "11.4"] },
    { "id": 14, "tasks": ["12.1"] },
    { "id": 15, "tasks": ["12.2"] },
    { "id": 16, "tasks": ["13"] },
    { "id": 17, "tasks": ["14.1", "14.2", "14.3", "14.4", "14.5"] },
    { "id": 18, "tasks": ["15"] }
  ]
}
```
