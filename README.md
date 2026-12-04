# BreachArcade

**Deterministic OSINT + Cryptographic Forensics + 2D Retro Arcade Defense**

Built for **Kiroween 2026** (**Frankenstein** track) as a zero-backend, browser-only security sandbox with no server calls, API keys, or user accounts.

## What It Stitches Together (The Frankenstein Build)
- **OSINT PII Extraction:** Scans bio or resume text locally in the browser to identify exposed personal clues (names, birth years, ages, locations, institutions, hobbies, emails, phone numbers, and pet names).
- **Password & Credential Forensics:** Evaluates password entropy, common weak patterns, and personal-info reuse alongside estimated crack times.
- **2D Arcade Defense & Threat Telemetry:** Turns extracted exposure signals into an interactive canvas defense wave paired with a live threat breakdown and breach log.
- **Spear-Phishing Simulation & Digital Armor:** Shows how public clues can be woven into targeted phishing lures, generates a redacted bio and high-entropy passphrase, and lets you **Re-Test With Armor** to compare before and after.

## Built With Kiro
- **Steering Docs:** `.kiro/steering/product.md`
- **Specs:** `.kiro/specs/breach-arcade/` (`requirements.md`, `design.md`, `tasks.md`)
- **Hooks:** `.kiro/hooks/`
- **Stack:** React, Vite, Tailwind CSS, Vitest, and `fast-check`

## Run Locally & Test
```bash
npm install
npm test
npm run dev
