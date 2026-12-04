---
inclusion: always
---

# Product & Architecture Steering: BreachArcade

## Hackathon Track: Kiroween 2026 — Frankenstein Category
BreachArcade stitches two contrasting paradigms into one cohesive web application:
1. **Deterministic OSINT & Cryptographic Forensics:** Extracts exposed PII clues (names, birth years, pet names, cities, schools, emails) from pasted bios/resumes and computes exact password entropy, dictionary/pattern vulnerabilities, and GPU crack-time estimates.
2. **Playable 2D Retro Arcade Defense + Spear-Phishing Simulator:** Spawns extracted PII clues and password weaknesses as customized "Hacker Bots" attacking the user's digital shield on an HTML5 Canvas, generates a realistic fake spear-phishing email using those clues, and provides a 1-click Redacted Safe Bio + High-Entropy Passphrase generator.

## Technical & Design Standards
- **Architecture:** Zero-backend, zero-database static web application (React + Vite + Tailwind CSS, or modular HTML5 Canvas + ES Modules) so it deploys reliably to Vercel/Netlify/GitHub Pages without server failures.
- **Self-Contained:** Zero paid API keys or login walls required; judges must be able to test immediately with built-in sample personas or their own text.
- **Visual Direction:** Cohesive retro-arcade-meets-cyber-forensics dark UI (`#0a0e17` background, neon cyan/emerald/crimson indicators, crisp monospace telemetry, smooth 60fps canvas animation).
- **Testing & Verification:** Maintain unit tests and property-based tests (using `fast-check`) covering PII extraction accuracy, redaction completeness, and password entropy/crack-time math.