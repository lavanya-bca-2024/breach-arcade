# Requirements Document

## Introduction

BreachArcade is a zero-backend, zero-database static web application built with React, Vite, and Tailwind CSS for the Kiroween 2026 Frankenstein hackathon category. It stitches two contrasting paradigms into one cohesive product: (1) a deterministic OSINT & cryptographic password forensics engine that extracts PII clues from pasted bios and measures password exposure, and (2) a playable 2D retro arcade "Shield Defense" game rendered on an HTML5 Canvas where extracted clues spawn as labelled Hacker Bot waves attacking the user's digital identity. The application also generates a tailored spear-phishing preview email, a redacted safe bio, and a high-entropy passphrase — all computed entirely client-side.

## Glossary

- **App**: The BreachArcade single-page React application running in the browser.
- **Bio_Input**: The text area where the user pastes a public bio or resume snippet.
- **Password_Input**: The text field where the user enters a test password for analysis.
- **Sample_Persona**: One of three pre-loaded example inputs that pre-fill Bio_Input and Password_Input for immediate testing.
- **PII_Engine**: The deterministic client-side module (`src/engine/piiExtractor.js`) responsible for parsing Bio_Input and extracting PII clues.
- **PII_Clue**: A single extracted piece of personally identifiable information — a name, birth year, age, pet name, city, college, company, email address, phone pattern, or hobby keyword.
- **Entropy_Engine**: The client-side module (`src/engine/entropyAnalyzer.js`) that computes Shannon bit entropy, character-set size, and GPU crack-time estimates for a given password.
- **Personalized_Attack_Engine**: The client-side module (`src/engine/personalizedAttack.js`) that scores the password against PII_Clues and returns a penalty score and matched clues list.
- **Hacker_Bot**: An animated sprite rendered on the ArcadeCanvas representing one PII_Clue or password weakness; it fires projectiles at the Password_Shield.
- **Password_Shield**: The animated ring rendered around the Digital_Identity_Core on the ArcadeCanvas; its integrity percentage reflects the password strength score.
- **Digital_Identity_Core**: The central protected element rendered on the ArcadeCanvas.
- **ArcadeCanvas**: The HTML5 Canvas component (`src/components/ArcadeCanvas.jsx`) rendering the 2D retro arcade Shield Defense simulation at 60 fps.
- **Phishing_Preview**: A dynamically generated simulated spear-phishing email built from PII_Clues.
- **Armor_Panel**: The UI panel presenting the Redacted_Safe_Bio and High_Entropy_Passphrase.
- **Redacted_Safe_Bio**: A version of Bio_Input with all PII_Clues replaced by safe placeholder tokens.
- **High_Entropy_Passphrase**: A generated passphrase of at least five random words joined by separators, guaranteed ≥ 60 bits of entropy.
- **Strength_Score**: An integer from 0 to 100 representing overall password security after applying both entropy and personalized-attack penalties.
- **Wave**: One timed cycle in the ArcadeCanvas during which a cohort of Hacker_Bots spawns and advances.

---

## Requirements

### Requirement 1: Input & Sample Personas Panel

**User Story:** As a hackathon judge or curious user, I want to paste any public bio and test password — or pick a sample persona — so that I can immediately experience the full BreachArcade analysis without setup.

#### Acceptance Criteria

1. THE App SHALL render a Bio_Input textarea and a Password_Input text field on the main page as the primary entry points for analysis.
2. THE App SHALL display a visible warning adjacent to Password_Input stating that users should not enter real production passwords.
3. THE App SHALL provide exactly three Sample_Persona buttons labelled "Over-Sharing College Student", "Startup Founder Bio", and "Hardened Security Pro".
4. WHEN a Sample_Persona button is activated, THE App SHALL populate Bio_Input and Password_Input with the corresponding pre-loaded text.
5. WHEN Bio_Input and Password_Input both contain non-empty text, THE App SHALL enable the analysis trigger that starts the PII_Engine, Entropy_Engine, Personalized_Attack_Engine, and ArcadeCanvas simulation.
6. IF Bio_Input or Password_Input is empty when the user attempts to trigger analysis, THEN THE App SHALL display an inline validation message indicating which field is empty and SHALL NOT start any analysis.

---

### Requirement 2: PII Extraction Engine

**User Story:** As a user, I want the app to scan my pasted bio and find every exposed personal detail, so that I can see exactly what an attacker could harvest from public text.

#### Acceptance Criteria

1. WHEN Bio_Input text is provided, THE PII_Engine SHALL extract email addresses matching the RFC 5321 local-part and domain pattern.
2. WHEN Bio_Input text is provided, THE PII_Engine SHALL extract four-digit strings in the range 1920–2010 as candidate birth years.
3. WHEN Bio_Input text is provided, THE PII_Engine SHALL extract age references matching patterns of the form "N years old" or "age N" where N is an integer between 5 and 120.
4. WHEN Bio_Input text is provided, THE PII_Engine SHALL extract candidate proper names by identifying title-cased word sequences of one to four tokens that are not stop-words or known place names.
5. WHEN Bio_Input text is provided, THE PII_Engine SHALL extract candidate city and country names by matching against a built-in reference list of at least 500 common city and country names.
6. WHEN Bio_Input text is provided, THE PII_Engine SHALL extract candidate college and university names by matching against a built-in reference list of at least 200 institution names.
7. WHEN Bio_Input text is provided, THE PII_Engine SHALL extract candidate pet names by identifying nouns following trigger phrases such as "my dog", "my cat", "my pet", "named", or "called".
8. WHEN Bio_Input text is provided, THE PII_Engine SHALL extract hobby and interest keywords by matching against a built-in taxonomy of at least 100 hobby terms.
9. WHEN Bio_Input text is provided, THE PII_Engine SHALL extract phone-like patterns matching sequences of 7–15 digits optionally separated by spaces, dashes, dots, or parentheses.
10. THE PII_Engine SHALL assign each extracted PII_Clue a category label (email, birth_year, age, name, location, institution, pet, hobby, phone) and a string value.
11. THE PII_Engine SHALL deduplicate PII_Clues so that identical category–value pairs appear at most once in the output list.
12. WHEN Bio_Input contains no recognizable PII patterns, THE PII_Engine SHALL return an empty PII_Clue list without throwing an error.

---

### Requirement 3: Password Entropy & GPU Crack-Time Analysis

**User Story:** As a user, I want to see the mathematical strength of my test password, so that I understand how quickly an attacker with modern hardware could crack it.

#### Acceptance Criteria

1. WHEN a password string is provided, THE Entropy_Engine SHALL compute Shannon bit entropy as `log2(charset_size) × password_length` where `charset_size` is the count of distinct character classes (lowercase, uppercase, digits, symbols) used.
2. WHEN a password string is provided, THE Entropy_Engine SHALL identify which character classes (lowercase letters, uppercase letters, decimal digits, symbols) the password uses, and SHALL report the active character classes.
3. WHEN a password string is provided, THE Entropy_Engine SHALL estimate GPU crack-time by dividing the total keyspace (`charset_size ^ password_length`) by an assumed GPU throughput of 10 billion hashes per second, expressed in human-readable units (seconds, minutes, hours, days, years).
4. WHEN a password string is provided, THE Entropy_Engine SHALL check the password against a built-in list of at least 10,000 common passwords and SHALL flag the password as a dictionary match if found.
5. WHEN a password matches a common password dictionary entry, THE Entropy_Engine SHALL set the estimated crack-time to "Instant" regardless of computed entropy.
6. WHEN a password string is provided, THE Entropy_Engine SHALL detect repeated-character patterns (e.g., "aaa", "111") of three or more identical consecutive characters and SHALL apply a 20% entropy penalty for each such run.
7. WHEN a password string is provided, THE Entropy_Engine SHALL detect sequential keyboard patterns (e.g., "qwerty", "123456") of four or more characters and SHALL apply a 20% entropy penalty for each such sequence.
8. THE Entropy_Engine SHALL return a structured result object containing: raw_bits, penalized_bits, charset_size, crack_time_string, is_dictionary_match, and detected_patterns list.

---

### Requirement 4: Personalized Dictionary Attack Scoring

**User Story:** As a user, I want to see whether my password is specifically vulnerable to someone who has read my public bio, so that I understand the extra risk created by over-sharing online.

#### Acceptance Criteria

1. WHEN a password string and a non-empty PII_Clue list are provided, THE Personalized_Attack_Engine SHALL check whether any PII_Clue value (case-insensitive) appears as a substring of the password.
2. WHEN a PII_Clue value appears as a substring of the password, THE Personalized_Attack_Engine SHALL record that clue as a matched clue and SHALL apply a penalty of 15 points to the Strength_Score per matched clue, up to a maximum total penalty of 60 points.
3. WHEN a PII_Clue value appears with simple leet-speak substitutions (a→4, e→3, i→1, o→0, s→5) in the password, THE Personalized_Attack_Engine SHALL treat this as a match.
4. THE Personalized_Attack_Engine SHALL compute the final Strength_Score as: `clamp(entropy_score - personalized_penalty, 0, 100)` where `entropy_score` is derived from penalized entropy bits mapped to a 0–100 scale.
5. THE Personalized_Attack_Engine SHALL return a result object containing: strength_score, matched_clues list, personalized_penalty, and a risk_level string of "Critical", "High", "Medium", or "Low" based on the Strength_Score (0–24 → Critical, 25–49 → High, 50–74 → Medium, 75–100 → Low).
6. WHEN the PII_Clue list is empty, THE Personalized_Attack_Engine SHALL return a Strength_Score derived solely from entropy with zero personalized_penalty and an empty matched_clues list.

---

### Requirement 5: 2D Retro Arcade Shield Defense Simulation

**User Story:** As a user, I want to see my password vulnerabilities visualized as an interactive arcade game, so that the security risks feel tangible and memorable rather than abstract.

#### Acceptance Criteria

1. THE ArcadeCanvas SHALL render at a minimum of 60 frames per second using the browser's `requestAnimationFrame` API on hardware supporting hardware-accelerated canvas.
2. THE ArcadeCanvas SHALL render a Digital_Identity_Core at the center of the canvas with a distinctive retro-cyber visual style consistent with the `#0a0e17` background, neon cyan, emerald, and crimson palette.
3. THE ArcadeCanvas SHALL render a Password_Shield as an animated ring around the Digital_Identity_Core; the ring's visual completeness SHALL reflect the current Strength_Score (a Strength_Score of 0 renders a broken ring, 100 renders a full ring).
4. WHEN analysis results are available, THE ArcadeCanvas SHALL spawn one Hacker_Bot per extracted PII_Clue and one additional Hacker_Bot per detected password weakness pattern.
5. WHEN a Hacker_Bot spawns, THE ArcadeCanvas SHALL render the Hacker_Bot with a label derived from its source PII_Clue category or weakness type, and SHALL animate the bot moving toward the Digital_Identity_Core.
6. THE ArcadeCanvas SHALL animate Hacker_Bots firing projectiles toward the Password_Shield at intervals derived from the Hacker_Bot's threat severity.
7. WHEN a projectile reaches the Password_Shield, THE ArcadeCanvas SHALL apply a visual impact effect to the shield and SHALL decrement a displayed shield integrity percentage.
8. WHEN shield integrity reaches 0%, THE ArcadeCanvas SHALL display a "BREACH!" game-over state with a restart affordance.
9. THE ArcadeCanvas SHALL display a HUD overlay showing: current Wave number, active bot count, shield integrity percentage, and elapsed simulation time.
10. THE ArcadeCanvas SHALL provide Play, Pause, and Replay controls that the user can activate at any time during the simulation.
11. WHERE the user has enabled sound effects, THE ArcadeCanvas SHALL play retro blip sound effects using the Web Audio API for spawn, projectile-impact, and game-over events.
12. THE ArcadeCanvas SHALL initialize with sound effects muted and provide a toggle control for the user to enable them.
13. WHEN the "Re-Test With Armor" action is triggered, THE ArcadeCanvas SHALL reset and restart the simulation using the High_Entropy_Passphrase as the new password input, reflecting the improved Strength_Score visually.

---

### Requirement 6: Spear-Phishing Bait Preview

**User Story:** As a user, I want to see a realistic simulated spear-phishing email built from my extracted bio clues, so that I understand how attackers personalize attacks using public information.

#### Acceptance Criteria

1. WHEN analysis produces a non-empty PII_Clue list, THE App SHALL generate and display a Phishing_Preview email.
2. THE App SHALL construct the Phishing_Preview by inserting extracted PII_Clue values (name, employer, location, institution, hobby) into a templated email body that mimics a credible social-engineering lure.
3. THE App SHALL clearly label the Phishing_Preview as "Simulated — Not a Real Email" and SHALL render it in a visually distinct "email client" frame with mock sender, subject, and body fields.
4. THE App SHALL highlight each inserted PII_Clue value within the Phishing_Preview body with a distinct color to show which bio details were leveraged.
5. WHEN the PII_Clue list contains fewer than two distinct named entities (name or employer), THE App SHALL fall back to a generic phishing template and SHALL indicate that insufficient PII was found for a fully personalized preview.

---

### Requirement 7: 1-Click Armor Fix Panel

**User Story:** As a user, I want a one-click way to get a redacted bio and strong passphrase, so that I can immediately act on the security findings.

#### Acceptance Criteria

1. THE Armor_Panel SHALL display a Redacted_Safe_Bio that is a copy of Bio_Input with every identified PII_Clue value replaced by a category-labelled placeholder token (e.g., `[NAME]`, `[LOCATION]`, `[BIRTH_YEAR]`).
2. THE Armor_Panel SHALL display a High_Entropy_Passphrase composed of at least five words drawn from a built-in word list of at least 1,000 words, joined by a randomly chosen separator (hyphen, dot, or underscore).
3. THE High_Entropy_Passphrase SHALL have a minimum of 60 bits of entropy as computed by the Entropy_Engine.
4. THE Armor_Panel SHALL display the computed entropy in bits for the High_Entropy_Passphrase alongside it.
5. THE Armor_Panel SHALL provide a one-click copy action for both the Redacted_Safe_Bio and the High_Entropy_Passphrase.
6. WHEN the copy action is activated, THE App SHALL write the target text to the system clipboard and SHALL display a transient "Copied!" confirmation within 500 ms.
7. THE Armor_Panel SHALL provide a "Re-Test With Armor" button that sets Password_Input to the High_Entropy_Passphrase and re-triggers analysis.
8. WHEN "Re-Test With Armor" is activated, THE App SHALL re-run the Entropy_Engine and Personalized_Attack_Engine with the High_Entropy_Passphrase and SHALL update the ArcadeCanvas simulation to reflect the improved Strength_Score.

---

### Requirement 8: Visual Design & Accessibility

**User Story:** As a hackathon judge, I want a visually polished, cohesive retro-arcade-meets-cyber-forensics UI, so that the application feels complete and thematically consistent.

#### Acceptance Criteria

1. THE App SHALL apply a global background color of `#0a0e17` and SHALL use neon cyan (`#00f5ff`), emerald green (`#00ff88`), and crimson red (`#ff2d55`) as the primary indicator colors throughout all UI panels.
2. THE App SHALL use a monospace font (e.g., JetBrains Mono, Fira Code, or system monospace) for all telemetry data, extracted clue values, entropy figures, and passphrase output.
3. THE App SHALL animate numeric telemetry values (entropy bits, crack-time, strength score) with a brief count-up animation of 300–600 ms duration when results are first rendered.
4. THE App SHALL be responsive and SHALL render usably at viewport widths from 375 px to 1920 px.
5. THE App SHALL apply ARIA labels to all interactive controls (buttons, text inputs, canvas, toggles) so that screen readers can identify each element's purpose.
6. THE App SHALL maintain a color-contrast ratio of at least 4.5:1 between text and its background for all primary text content, in conformance with WCAG 2.1 AA.

---

### Requirement 9: Testing — PII Extraction & Redaction

**User Story:** As a developer maintaining BreachArcade, I want automated tests verifying PII extraction accuracy and redaction completeness, so that I can refactor confidently.

#### Acceptance Criteria

1. THE test suite SHALL include Vitest unit tests that assert the PII_Engine correctly identifies at least one clue of each supported category from a representative bio fixture.
2. THE test suite SHALL include a fast-check property-based test asserting that for any string generated by concatenating randomly selected PII_Clue values, the PII_Engine extracts at least as many PII_Clues as were inserted (completeness lower bound).
3. THE test suite SHALL include a fast-check property-based test asserting redaction completeness: for all non-empty PII_Clue lists, every PII_Clue value present in Bio_Input SHALL be absent from the Redacted_Safe_Bio output (no PII leakage).
4. THE test suite SHALL include a Vitest unit test asserting that applying the redaction function twice to the same input produces the same output (idempotence).

---

### Requirement 10: Testing — Password Entropy Monotonicity & Personalized Attack

**User Story:** As a developer maintaining BreachArcade, I want property-based tests ensuring the entropy and scoring engines behave correctly over arbitrary inputs, so that edge cases cannot silently regress.

#### Acceptance Criteria

1. THE test suite SHALL include a fast-check property-based test asserting entropy monotonicity: for any two passwords A and B where B is A with one or more characters appended from a new character class, the penalized entropy of B SHALL be greater than or equal to the penalized entropy of A.
2. THE test suite SHALL include a fast-check property-based test asserting that the Strength_Score always falls within the closed range [0, 100] for any arbitrary password string and any arbitrary PII_Clue list.
3. THE test suite SHALL include a Vitest unit test asserting that a password identical to a PII_Clue value receives a Strength_Score of no more than 25.
4. THE test suite SHALL include a fast-check property-based test asserting the round-trip property for the High_Entropy_Passphrase generator: for any generated passphrase, re-computing its entropy via the Entropy_Engine SHALL yield a value of at least 60 bits.
