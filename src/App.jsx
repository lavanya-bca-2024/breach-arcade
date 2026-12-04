import { useEffect, useRef, useState } from 'react';
import { AnalysisProvider } from './context/AnalysisContext.jsx';
import { useAnalysis } from './hooks/useAnalysis.js';
import { InputPanel } from './components/InputPanel.jsx';
import { ArcadeCanvas } from './components/ArcadeCanvas.jsx';
import { PhishingPreview } from './components/PhishingPreview.jsx';
import { ArmorPanel } from './components/ArmorPanel.jsx';

// ─── Palette constants (keep in sync with tailwind.config.js) ───────────────

const C = {
  violet:  '#a855f7',
  magenta: '#ff2e93',
  amber:   '#fbbf24',
  emerald: '#10b981',
  crimson: '#ff2d55',
  cyan:    '#00f5ff',
};

// ─── Threat-vector metadata ──────────────────────────────────────────────────

/**
 * Maps PII category → arcade bot label + accent colour.
 * Mirrors HackerBot._labelForCategory so telemetry is consistent.
 */
const VECTOR_META = {
  email:       { label: 'Phisher / Credential',  color: C.magenta },
  name:        { label: 'Identity Thief',         color: C.magenta },
  phone:       { label: 'SIM Swapper',            color: C.amber   },
  institution: { label: 'Credential Harvester',   color: C.amber   },
  birth_year:  { label: 'Age-Guesser',            color: C.cyan    },
  age:         { label: 'Age-Guesser',            color: C.cyan    },
  location:    { label: 'GeoStalker',             color: C.violet  },
  pet:         { label: 'Password Cracker',       color: C.violet  },
  hobby:       { label: 'Social Engineer',        color: C.violet  },
};

function vectorMeta(category) {
  return VECTOR_META[category] ?? { label: 'Generic Hacker', color: C.cyan };
}

// ─── Feature strip data ──────────────────────────────────────────────────────

const FEATURE_CARDS = [
  {
    num: '01',
    title: 'OSINT Leak Scanner',
    desc: 'Extracts names, birth years, cities, schools, emails & pet names from any bio or résumé.',
    color: 'feature-card-cyan',
    textColor: 'text-arcade-cyan',
    icon: '🔍',
  },
  {
    num: '02',
    title: 'GPU Crack-Time Forensics',
    desc: 'Computes password entropy, dictionary attacks, pattern weaknesses, and GPU crack-time estimates.',
    color: 'feature-card-green',
    textColor: 'text-arcade-emerald',
    icon: '🔐',
  },
  {
    num: '03',
    title: 'Live 2D Breach Defense Arcade',
    desc: 'Your PII leaks spawn Hacker Bots — defend your shield in a real-time 60fps retro arcade.',
    color: 'feature-card-amber',
    textColor: 'text-arcade-amber',
    icon: '🕹️',
  },
];

// ─── PII pill color map ──────────────────────────────────────────────────────

const PII_PILL_CLASS = {
  name:        'pii-pill pii-pill-name',
  location:    'pii-pill pii-pill-location',
  email:       'pii-pill pii-pill-email',
  phone:       'pii-pill pii-pill-phone',
  institution: 'pii-pill pii-pill-institution',
};

function piiPillClass(category) {
  return PII_PILL_CLASS[category] ?? 'pii-pill pii-pill-default';
}

// ─── Threat-level logic ──────────────────────────────────────────────────────

function computeThreatLevel(entropyResult, piiClues, hasRun) {
  if (!hasRun) return { label: 'AWAITING SCAN', modifier: 'threat-badge-elevated' };
  const bits  = entropyResult?.penalized_bits ?? 0;
  const clues = piiClues?.length ?? 0;
  if (bits >= 80 && clues === 0) return { label: 'FORTRESS HARDENED', modifier: 'threat-badge-secure' };
  if (bits >= 60 && clues <= 2) return { label: 'LOW EXPOSURE',       modifier: 'threat-badge-elevated' };
  return { label: 'CRITICAL BREACH RISK', modifier: 'threat-badge-critical' };
}

// ─── Defense Readiness score ─────────────────────────────────────────────────

function defenseReadiness(entropyResult, piiClues) {
  const bits       = entropyResult?.penalized_bits ?? 0;
  const clues      = piiClues?.length ?? 0;
  const entropyScore = Math.min(100, (bits / 100) * 100);
  const piiPenalty   = Math.min(60, clues * 8);
  return Math.max(0, Math.round(entropyScore - piiPenalty));
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function FeatureStrip() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {FEATURE_CARDS.map((card) => (
        <div key={card.num} className={`feature-card ${card.color}`}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">{card.icon}</span>
            <span className={`text-xs font-bold tracking-widest ${card.textColor}`}>
              {card.num} ── {card.title}
            </span>
          </div>
          <p className="text-gray-400 text-xs leading-relaxed">{card.desc}</p>
        </div>
      ))}
    </div>
  );
}

function ThreatBadge() {
  const { state } = useAnalysis();
  const hasRun = state.status === 'done';
  const { label, modifier } = computeThreatLevel(state.entropyResult, state.piiClues, hasRun);
  return (
    <span className={`threat-badge ${modifier}`}>
      <span
        style={{
          width: 7, height: 7, borderRadius: '50%',
          display: 'inline-block',
          background: 'currentColor',
          boxShadow: '0 0 6px currentColor',
          flexShrink: 0,
        }}
      />
      THREAT LEVEL: {label}
    </span>
  );
}

function HudBar() {
  const { state } = useAnalysis();
  if (state.status !== 'done') return null;

  const piiCount  = state.piiClues?.length ?? 0;
  const bits      = state.entropyResult?.penalized_bits ?? 0;
  const crackTime = state.entropyResult?.crack_time_string ?? '—';
  const readiness = defenseReadiness(state.entropyResult, state.piiClues);

  const barPct    = Math.min(100, Math.max(0, (bits / 128) * 100));
  const barColor  = bits >= 80 ? C.emerald : bits >= 40 ? C.amber : C.crimson;
  const piiColor  = piiCount === 0 ? C.emerald : piiCount <= 3 ? C.amber : C.magenta;
  const crackColor =
    crackTime.includes('century') || crackTime.includes('year') ||
    crackTime.includes('million') || crackTime.includes('billion')
      ? C.emerald : C.magenta;
  const readinessColor = readiness >= 70 ? C.emerald : readiness >= 40 ? C.amber : C.magenta;

  return (
    <div className="flex flex-wrap gap-3 mb-2" style={{ animation: 'fadeSlideUp 0.4s ease both' }}>
      {/* Exposed Clues */}
      <div className="hud-stat">
        <span className="text-xs text-gray-500 tracking-widest uppercase font-mono">Exposed Clues</span>
        <span className="text-2xl font-mono font-bold"
          style={{ color: piiColor, textShadow: `0 0 10px ${piiColor}99` }}>
          {piiCount}
        </span>
        <span className="text-xs text-gray-600 font-mono">
          {piiCount === 0 ? 'No PII detected' : piiCount === 1 ? '1 item leaked' : `${piiCount} items leaked`}
        </span>
        {piiCount > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {state.piiClues.slice(0, 6).map((clue, i) => (
              <span key={i} className={piiPillClass(clue.category)}>{clue.category}</span>
            ))}
            {piiCount > 6 && <span className="pii-pill pii-pill-default">+{piiCount - 6}</span>}
          </div>
        )}
      </div>

      {/* Password Entropy */}
      <div className="hud-stat">
        <span className="text-xs text-gray-500 tracking-widest uppercase font-mono">Password Entropy</span>
        <span className="text-2xl font-mono font-bold"
          style={{ color: barColor, textShadow: `0 0 10px ${barColor}99` }}>
          {bits > 0 ? `${bits.toFixed(1)} bits` : '0 bits'}
        </span>
        <div className="entropy-bar-track">
          <div className="entropy-bar-fill" style={{ width: `${barPct}%`, background: barColor }} />
        </div>
        <span className="text-xs text-gray-600 font-mono">
          {bits >= 80 ? 'Strong' : bits >= 40 ? 'Moderate' : 'Weak'}
        </span>
      </div>

      {/* Est. GPU Crack Time */}
      <div className="hud-stat">
        <span className="text-xs text-gray-500 tracking-widest uppercase font-mono">Est. GPU Crack Time</span>
        <span className="text-xl font-mono font-bold leading-tight"
          style={{ color: crackColor, textShadow: `0 0 10px ${crackColor}99` }}>
          {crackTime}
        </span>
        <span className="text-xs text-gray-600 font-mono">@ 10B guesses/sec</span>
      </div>

      {/* Defense Readiness */}
      <div className="hud-stat">
        <span className="text-xs text-gray-500 tracking-widest uppercase font-mono">Defense Readiness</span>
        <span className="text-2xl font-mono font-bold"
          style={{ color: readinessColor, textShadow: `0 0 10px ${readinessColor}99` }}>
          {readiness}%
        </span>
        <div className="entropy-bar-track">
          <div className="entropy-bar-fill" style={{ width: `${readiness}%`, background: readinessColor }} />
        </div>
        <span className="text-xs text-gray-600 font-mono">
          {readiness >= 70 ? 'Hardened' : readiness >= 40 ? 'At Risk' : 'Vulnerable'}
        </span>
      </div>
    </div>
  );
}

// ─── Live Threat Telemetry & Breach Feed ─────────────────────────────────────

/**
 * Builds a seeded combat log from the PII clues array.
 * Pure deterministic function: same clues → same log entries.
 * No external state or timers needed; entries read as "past events".
 */
function buildInitialLog(piiClues) {
  const entries = [];
  const ts = (offsetMs) => {
    const d = new Date(Date.now() - offsetMs);
    return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`;
  };

  piiClues.slice(0, 8).forEach((clue, i) => {
    const { label } = vectorMeta(clue.category);
    const offset = (piiClues.length - i) * 1800;

    if (i === 0) {
      entries.push({ ts: ts(offset + 2000), type: 'info', text: 'Scan complete — threat bots spawning from perimeter.' });
    }

    const shortened = clue.value.length > 20 ? clue.value.slice(0, 18) + '…' : clue.value;

    if (i % 3 === 0) {
      entries.push({ ts: ts(offset), type: 'hit',   text: `${label} struck shield using leaked "${shortened}".` });
    } else if (i % 3 === 1) {
      entries.push({ ts: ts(offset), type: 'block', text: `Shield BLOCKED ${label} — vector: ${clue.category}.` });
    } else {
      entries.push({ ts: ts(offset), type: 'warn',  text: `${label} probing ${clue.category} vector — integrity at risk.` });
    }
  });

  if (entries.length === 0) {
    entries.push({ ts: ts(500), type: 'info', text: 'No PII clues found — shield at full integrity.' });
  }

  return entries;
}

/**
 * Counts bots per threat-vector label, grouping age/birth_year together.
 */
function countVectors(piiClues) {
  const counts = {};
  for (const clue of piiClues) {
    const { label, color } = vectorMeta(clue.category);
    if (!counts[label]) counts[label] = { label, color, count: 0 };
    counts[label].count += 1;
  }
  return Object.values(counts).sort((a, b) => b.count - a.count);
}

function ThreatTelemetry() {
  const { state } = useAnalysis();
  const logRef    = useRef(null);
  const [log, setLog] = useState([]);

  // Rebuild log whenever analysis result changes
  useEffect(() => {
    if (state.status !== 'done') return;
    setLog(buildInitialLog(state.piiClues));
  }, [state.status, state.piiClues]);

  // Auto-scroll breach log to bottom when entries change
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [log]);

  if (state.status !== 'done') return null;

  const piiClues   = state.piiClues ?? [];
  const vectors    = countVectors(piiClues);
  const maxCount   = vectors.length > 0 ? Math.max(...vectors.map((v) => v.count)) : 1;

  // Before / After delta
  const beforeCount  = piiClues.length;
  const beforeReadiness = defenseReadiness(state.entropyResult, piiClues);
  // Simulated "after armor": 0 PII exposure + same entropy → readiness recalc
  const afterReadiness  = defenseReadiness(state.entropyResult, []);
  const piiReduced      = beforeCount;
  const readinessDelta  = afterReadiness - beforeReadiness;

  return (
    <div className="telemetry-panel" style={{ animation: 'fadeSlideUp 0.5s ease both' }}>
      {/* Panel title */}
      <div className="telemetry-panel-title">
        📡 Live Threat Telemetry &amp; Breach Feed
      </div>

      {/* ── Threat Vector Breakdown ── */}
      <div className="mb-3">
        <p className="text-xs font-mono text-gray-500 tracking-widest uppercase mb-2">
          Threat Vectors
        </p>
        {vectors.length === 0 ? (
          <p className="text-xs font-mono text-gray-600 italic">No active threat vectors detected.</p>
        ) : (
          vectors.map((v) => {
            const pct = Math.round((v.count / maxCount) * 100);
            return (
              <div key={v.label} className="tvec-row">
                <span className="tvec-label" style={{ color: v.color }}>{v.label}</span>
                <div className="tvec-bar-track">
                  <div
                    className="tvec-bar-fill"
                    style={{
                      width: `${pct}%`,
                      background: `linear-gradient(90deg, ${v.color}99, ${v.color})`,
                      boxShadow: `0 0 6px ${v.color}66`,
                    }}
                  />
                </div>
                <span className="tvec-count" style={{ color: v.color }}>{v.count}</span>
              </div>
            );
          })
        )}
      </div>

      {/* ── Combat / Breach Log ── */}
      <div className="mb-3">
        <p className="text-xs font-mono text-gray-500 tracking-widest uppercase mb-1">
          Combat Log
        </p>
        <div className="breach-log" ref={logRef}>
          {log.map((entry, i) => (
            <div key={i} className="blog-entry">
              <span className="blog-ts">[{entry.ts}]</span>
              <span
                className={
                  entry.type === 'hit'   ? 'blog-hit'   :
                  entry.type === 'block' ? 'blog-block' :
                  entry.type === 'warn'  ? 'blog-warn'  :
                  'blog-info'
                }
              >
                {entry.type === 'hit'   ? '✗ HIT   ' :
                 entry.type === 'block' ? '✓ BLOCK ' :
                 entry.type === 'warn'  ? '⚠ WARN  ' :
                 '• INFO  '}
              </span>
              <span className="text-gray-400">{entry.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Before vs. After Armor Delta Strip ── */}
      <div>
        <p className="text-xs font-mono text-gray-500 tracking-widest uppercase mb-1">
          Before vs. After Digital Armor
        </p>
        <div className="delta-strip">
          <div className="delta-before">
            <span className="delta-label">Before</span>
            <span className="delta-value" style={{ color: C.magenta }}>
              {beforeCount} PII leaks
            </span>
            <span className="delta-sub">Readiness: {beforeReadiness}%</span>
          </div>
          <div className="delta-divider" />
          <div className="delta-after">
            <span className="delta-label">After Armor</span>
            <span className="delta-value" style={{ color: C.emerald }}>
              −{piiReduced} exposed
            </span>
            <span className="delta-sub">
              Readiness: {afterReadiness}%
              {readinessDelta > 0 && (
                <span style={{ color: C.emerald }}> (+{readinessDelta})</span>
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Byte Mascot ─────────────────────────────────────────────────────────────

/**
 * Inline pixel-art SVG for Byte in each costume.
 * All three are ~180×200 viewBox art rendered at a fixed display size.
 * Zero external assets — fully self-contained.
 */

// ─── Byte SVG — one consistent character, costume accessories swap per occasion ─

/**
 * ByteSVG: single shared cyber-buddy body.
 *
 * Layout (all coords in a 200×230 viewBox):
 *   • Hat / head accessory  — y ≈ 10–75   (drawn BEFORE body so body overlaps brim)
 *   • Rounded-rect chassis  — y ≈ 72–195  (the same shape every occasion)
 *   • Face screen rect      — y ≈ 90–145  (inset panel inside chassis)
 *   • Eyes / visor          — y ≈ 100–120 (reactive: normal / shocked / armored)
 *   • Cheeks                — y ≈ 115–130
 *   • Mouth                 — y ≈ 128–138
 *   • Stubby arms           — sides of chassis
 *   • Feet                  — y ≈ 193–215
 *   • Accessory prop        — bottom-right corner, 36×36 canvas
 *   • Sweat drop / sparkles — conditional on state
 *
 * Props injected per occasion:
 *   hatLayer   — JSX drawn above the body
 *   prop       — JSX drawn in the bottom-right prop slot
 *   bodyStroke — hex string for chassis outline + arm colour
 *   eyeIris    — hex for normal-state iris fill
 *   mouthColor — hex for happy/idle mouth
 *   scarfLayer — optional JSX scarf drawn over the lower chassis
 */
function ByteSVG({ shocked, armored, hatLayer, prop, bodyStroke, eyeIris, mouthColor, scarfLayer }) {
  /* ── filter / gradient IDs must be unique per SVG instance; we use a prop-
     derived prefix so three SVGs on the same page never clash.             */
  const p = bodyStroke.replace('#','').slice(0,4); // e.g. 'a855'

  return (
    <svg
      viewBox="0 0 200 230"
      width="130" height="150"
      aria-label="Byte — guardian mascot"
      style={{ overflow: 'visible' }}
    >
      <defs>
        {/* Chassis gradient: dark indigo surface with top highlight */}
        <linearGradient id={`${p}-chassis`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#2a2250" />
          <stop offset="100%" stopColor="#12082a" />
        </linearGradient>
        {/* Face screen gradient */}
        <linearGradient id={`${p}-screen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#0d0a1e" />
          <stop offset="100%" stopColor="#08051a" />
        </linearGradient>
        {/* Rosy cheek */}
        <radialGradient id={`${p}-cheek`} cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#ff4d94" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ff4d94" stopOpacity="0"    />
        </radialGradient>
        {/* Floor glow */}
        <radialGradient id={`${p}-floor`} cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor={bodyStroke} stopOpacity="0.18" />
          <stop offset="100%" stopColor={bodyStroke} stopOpacity="0"    />
        </radialGradient>
        {/* Soft bloom filter */}
        <filter id={`${p}-soft`} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="1.8" result="b" />
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        {/* Stronger neon glow */}
        <filter id={`${p}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.5" result="b" />
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      {/* ── Floor shadow ── */}
      <ellipse cx="100" cy="218" rx="48" ry="9" fill={`url(#${p}-floor)`} />

      {/* ── Hat / head accessory (behind chassis) ── */}
      {hatLayer}

      {/* ── Chassis — same rounded-rect every occasion ── */}
      <rect
        x="44" y="72" width="112" height="124" rx="28" ry="28"
        fill={`url(#${p}-chassis)`}
        stroke={bodyStroke} strokeWidth="2.2"
        strokeLinejoin="round"
        filter={`url(#${p}-soft)`}
      />

      {/* Chassis top shine strip */}
      <rect x="60" y="78" width="80" height="6" rx="3"
        fill="white" opacity="0.07" />

      {/* ── Face screen panel ── */}
      <rect
        x="56" y="88" width="88" height="62" rx="14"
        fill={`url(#${p}-screen)`}
        stroke={`${bodyStroke}66`} strokeWidth="1.2"
      />

      {/* ── Scarf layer (over lower chassis, under face) ── */}
      {scarfLayer}

      {/* ── Rosy cheeks ── */}
      <ellipse cx="68"  cy="134" rx="13" ry="9" fill={`url(#${p}-cheek)`} />
      <ellipse cx="132" cy="134" rx="13" ry="9" fill={`url(#${p}-cheek)`} />

      {/* ── Eyes ── */}
      {shocked ? (
        /* Wide "O" shocked eyes */
        <g filter={`url(#${p}-soft)`}>
          <circle cx="80"  cy="110" r="10" fill="#08051a" stroke="#ff2e93" strokeWidth="2.2" />
          <circle cx="120" cy="110" r="10" fill="#08051a" stroke="#ff2e93" strokeWidth="2.2" />
          <circle cx="80"  cy="110" r="4"  fill="#ff2e93" />
          <circle cx="120" cy="110" r="4"  fill="#ff2e93" />
          {/* Sweat drop */}
          <path d="M136 100 Q142 110 136 120 Q130 110 136 100 Z"
            fill="#b0e0ff" opacity="0.9"
            filter={`url(#${p}-glow)`} />
        </g>
      ) : armored ? (
        /* Glowing cyber-visor bar */
        <g filter={`url(#${p}-glow)`}>
          <rect x="62" y="103" width="76" height="16" rx="8"
            fill="#00f5ff14" stroke="#00f5ff" strokeWidth="1.8" />
          <line x1="68" y1="111" x2="132" y2="111"
            stroke="#00f5ff55" strokeWidth="1" strokeLinecap="round" />
          <circle cx="78"  cy="111" r="2.8" fill="#00ff88" />
          <circle cx="100" cy="111" r="2.8" fill="#00ff88" />
          <circle cx="122" cy="111" r="2.8" fill="#00ff88" />
        </g>
      ) : (
        /* Normal big chibi eyes */
        <g filter={`url(#${p}-soft)`}>
          <circle cx="80"  cy="110" r="10" fill="#08051a" />
          <circle cx="120" cy="110" r="10" fill="#08051a" />
          {/* Iris */}
          <circle cx="80"  cy="110" r="6.5" fill={eyeIris} />
          <circle cx="120" cy="110" r="6.5" fill={eyeIris} />
          {/* Pupil */}
          <circle cx="81.5" cy="109" r="3.2" fill="#08051a" />
          <circle cx="121.5" cy="109" r="3.2" fill="#08051a" />
          {/* Shine dot */}
          <circle cx="84"  cy="105" r="2"  fill="white" opacity="0.92" />
          <circle cx="124" cy="105" r="2"  fill="white" opacity="0.92" />
        </g>
      )}

      {/* ── Mouth ── */}
      {shocked ? (
        <ellipse cx="100" cy="130" rx="8" ry="7"
          fill="none" stroke="#ff2e93" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" />
      ) : armored ? (
        <path d="M86 130 Q100 140 114 130"
          fill="none" stroke="#00ff88" strokeWidth="2.6"
          strokeLinecap="round" strokeLinejoin="round"
          filter={`url(#${p}-glow)`} />
      ) : (
        <path d="M87 130 Q100 140 113 130"
          fill="none" stroke={mouthColor} strokeWidth="2.2"
          strokeLinecap="round" strokeLinejoin="round" />
      )}

      {/* ── Stubby arms ── */}
      <rect x="22" y="112" width="26" height="38" rx="13"
        fill={`url(#${p}-chassis)`}
        stroke={bodyStroke} strokeWidth="2"
        strokeLinejoin="round" />
      <rect x="152" y="112" width="26" height="38" rx="13"
        fill={`url(#${p}-chassis)`}
        stroke={bodyStroke} strokeWidth="2"
        strokeLinejoin="round" />

      {/* ── Chassis detail: two tiny rivets on each side ── */}
      <circle cx="52"  cy="166" r="2.5" fill={`${bodyStroke}66`} />
      <circle cx="52"  cy="178" r="2.5" fill={`${bodyStroke}66`} />
      <circle cx="148" cy="166" r="2.5" fill={`${bodyStroke}66`} />
      <circle cx="148" cy="178" r="2.5" fill={`${bodyStroke}66`} />

      {/* ── Feet ── */}
      <rect x="68"  y="192" width="22" height="20" rx="10"
        fill={`url(#${p}-chassis)`}
        stroke={bodyStroke} strokeWidth="1.8"
        strokeLinejoin="round" />
      <rect x="110" y="192" width="22" height="20" rx="10"
        fill={`url(#${p}-chassis)`}
        stroke={bodyStroke} strokeWidth="1.8"
        strokeLinejoin="round" />

      {/* ── Prop slot (bottom-right, 36×36 canvas at 155,180) ── */}
      {prop}

      {/* ── Armored sparkles ── */}
      {armored && (
        <g fontSize="12" filter={`url(#${p}-glow)`}>
          <text x="148" y="90"  fill="#00ff88">✦</text>
          <text x="34"  y="94"  fill="#00f5ff">✦</text>
          <text x="156" y="148" fill="#00ff88">✧</text>
        </g>
      )}
    </svg>
  );
}

// ── Halloween costume pieces ─────────────────────────────────────────────────

function HwHat() {
  return (
    <g>
      {/* Brim — wide ellipse sitting on top of chassis */}
      <ellipse cx="102" cy="76" rx="44" ry="10"
        fill="#1e1035" stroke="#a855f7" strokeWidth="1.8"
        strokeLinejoin="round" />
      {/* Cone — tilted slightly right */}
      <path d="M72 73 Q92 14 116 10 Q124 36 132 73 Z"
        fill="#150a28" stroke="#a855f7" strokeWidth="1.8"
        strokeLinejoin="round" />
      {/* Hat band */}
      <path d="M76 65 Q104 59 130 64 L130 70 Q104 65 76 70 Z"
        fill="#ff2e9333" stroke="#ff2e93" strokeWidth="1"
        strokeLinejoin="round" />
      {/* Star buckle */}
      <text x="99" y="68" fontSize="9" fill="#fbbf24"
        textAnchor="middle"
        style={{ filter: 'drop-shadow(0 0 3px #fbbf24)' }}>★</text>
      {/* Tip glow */}
      <circle cx="116" cy="13" r="4"
        fill="#00ff88"
        style={{ filter: 'drop-shadow(0 0 5px #00ff88)' }} />
    </g>
  );
}

function HwProp() {
  return (
    <g transform="translate(152, 178)"
      style={{ filter: 'drop-shadow(0 0 5px #ff6b1a88)' }}>
      {/* Stem */}
      <rect x="10" y="0" width="4" height="6" rx="2" fill="#2d5a1b" />
      {/* Pumpkin body */}
      <ellipse cx="12" cy="17" rx="13" ry="11"
        fill="#e8540a" stroke="#fbbf24" strokeWidth="1.4"
        strokeLinejoin="round" />
      {/* Pumpkin ribs */}
      <path d="M12 6 Q5 12 12 28"  fill="none" stroke="#c94a0066" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M12 6 Q19 12 12 28" fill="none" stroke="#c94a0066" strokeWidth="1.2" strokeLinecap="round" />
      {/* Face */}
      <path d="M5 15 L3 19 L7 19 Z"   fill="#1a0800" />
      <path d="M19 15 L17 19 L21 19 Z" fill="#1a0800" />
      <path d="M6 22 Q12 27 18 22"
        fill="none" stroke="#1a0800" strokeWidth="1.4"
        strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

// ── Thanksgiving costume pieces ──────────────────────────────────────────────

function TgHat() {
  return (
    <g>
      {/* Pilgrim hat crown */}
      <rect x="70" y="18" width="60" height="52" rx="8"
        fill="#111007" stroke="#fbbf24" strokeWidth="1.6"
        strokeLinejoin="round" />
      {/* Brim */}
      <rect x="56" y="66" width="88" height="12" rx="5"
        fill="#1c1407" stroke="#fbbf24" strokeWidth="1.6"
        strokeLinejoin="round" />
      {/* Buckle outline */}
      <rect x="90" y="38" width="20" height="14" rx="2"
        fill="none" stroke="#fbbf24" strokeWidth="2"
        strokeLinejoin="round" />
      {/* Buckle fill */}
      <rect x="93" y="41" width="14" height="8" rx="1"
        fill="#fbbf2444" />
    </g>
  );
}

function TgScarf() {
  return (
    <g>
      {/* Scarf band across the lower chassis */}
      <path d="M44 158 Q100 150 156 158 L156 170 Q100 162 44 170 Z"
        fill="#c2410c" stroke="#f97316" strokeWidth="1.4"
        strokeLinejoin="round" />
      {/* Stripe */}
      <path d="M48 163 Q100 156 152 163"
        fill="none" stroke="#fbbf2455" strokeWidth="1.2" strokeLinecap="round" />
      {/* Knot blob */}
      <ellipse cx="100" cy="171" rx="11" ry="8"
        fill="#ea580c" stroke="#fbbf24" strokeWidth="1"
        strokeLinejoin="round" />
      {/* Knot crease */}
      <path d="M94 171 Q100 167 106 171"
        fill="none" stroke="#fbbf2466" strokeWidth="1" strokeLinecap="round" />
    </g>
  );
}

function TgProp() {
  return (
    <g transform="translate(152, 182)"
      style={{ filter: 'drop-shadow(0 0 4px #d9770666)' }}>
      {/* Pie dish rim */}
      <ellipse cx="16" cy="22" rx="17" ry="7"
        fill="#b45309" stroke="#f59e0b" strokeWidth="1.2"
        strokeLinejoin="round" />
      {/* Filling */}
      <ellipse cx="16" cy="17" rx="13" ry="8"
        fill="#f59e0b" />
      {/* Crust top edge */}
      <path d="M4 17 Q16 9 28 17"
        fill="none" stroke="#fde68a" strokeWidth="2.2"
        strokeLinecap="round" strokeLinejoin="round" />
      {/* Cream swirl */}
      <circle cx="16" cy="13" r="4.5" fill="white" opacity="0.84" />
      <circle cx="16" cy="12" r="1.8" fill="#f59e0b" opacity="0.5" />
    </g>
  );
}

// ── Christmas costume pieces ─────────────────────────────────────────────────

function XmHat() {
  return (
    <g>
      {/* Fluffy white brim */}
      <rect x="58" y="68" width="84" height="14" rx="7"
        fill="white" opacity="0.95" />
      {/* Red cone */}
      <path d="M64 76 Q96 22 122 16 Q128 46 136 76 Z"
        fill="#cc1b1b" stroke="#ff4040" strokeWidth="1.6"
        strokeLinejoin="round" />
      {/* Fold shadow */}
      <path d="M94 48 Q108 38 118 36"
        fill="none" stroke="#88000055" strokeWidth="3"
        strokeLinecap="round" />
      {/* Pom-pom */}
      <circle cx="122" cy="20" r="11"
        fill="white" opacity="0.96" />
      {/* Jingle bell */}
      <circle cx="122" cy="20" r="6"
        fill="#fbbf24" stroke="#f59e0b" strokeWidth="1"
        style={{ filter: 'drop-shadow(0 0 4px #fbbf2488)' }} />
      <line x1="122" y1="15" x2="122" y2="25"
        stroke="#92400e" strokeWidth="1.4" strokeLinecap="round" />
    </g>
  );
}

function XmScarf() {
  return (
    <g>
      {/* Scarf band */}
      <path d="M44 158 Q100 150 156 158 L156 170 Q100 162 44 170 Z"
        fill="#065f46" stroke="#00ff88" strokeWidth="1.4"
        strokeLinejoin="round" />
      {/* Circuit stripe pair */}
      <path d="M54 162 Q76 157 98 162"
        fill="none" stroke="#00f5ff44" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M102 162 Q124 157 150 162"
        fill="none" stroke="#00f5ff44" strokeWidth="1.2" strokeLinecap="round" />
      {/* Knot */}
      <ellipse cx="100" cy="171" rx="11" ry="8"
        fill="#047857" stroke="#00ff88" strokeWidth="1"
        strokeLinejoin="round" />
      {/* Knot highlight */}
      <path d="M94 171 Q100 167 106 171"
        fill="none" stroke="#00ff8866" strokeWidth="1" strokeLinecap="round" />
    </g>
  );
}

function XmProp() {
  /* Tiny wrapped gift box */
  return (
    <g transform="translate(150, 180)"
      style={{ filter: 'drop-shadow(0 0 4px #00ff8866)' }}>
      {/* Box */}
      <rect x="2" y="10" width="28" height="22" rx="4"
        fill="#065f46" stroke="#00ff88" strokeWidth="1.4"
        strokeLinejoin="round" />
      {/* Lid */}
      <rect x="0" y="6" width="32" height="10" rx="3"
        fill="#047857" stroke="#00ff88" strokeWidth="1.4"
        strokeLinejoin="round" />
      {/* Ribbon vertical */}
      <line x1="16" y1="6" x2="16" y2="32"
        stroke="#00f5ff" strokeWidth="2" strokeLinecap="round" />
      {/* Ribbon horizontal */}
      <line x1="0" y1="11" x2="32" y2="11"
        stroke="#00f5ff" strokeWidth="2" strokeLinecap="round" />
      {/* Bow left loop */}
      <path d="M16 6 Q8 0 4 4 Q8 8 16 6 Z"
        fill="#00f5ff" opacity="0.85" />
      {/* Bow right loop */}
      <path d="M16 6 Q24 0 28 4 Q24 8 16 6 Z"
        fill="#00f5ff" opacity="0.85" />
    </g>
  );
}

// ── Three thin wrapper components (keep the ByteMascot dispatch names) ────────

/** Halloween — Chibi Boo-Bot */
function ByteHalloween({ shocked, armored }) {
  return (
    <svg
      viewBox="0 0 200 230"
      width="140" height="161"
      aria-label="Byte — Chibi Boo-Bot Halloween"
      style={{ overflow: 'visible' }}
    >
      <defs>
        {/* Body gradient: deep violet-indigo */}
        <radialGradient id="hw-body" cx="50%" cy="40%" r="55%">
          <stop offset="0%"   stopColor="#2d1b55" />
          <stop offset="100%" stopColor="#12082a" />
        </radialGradient>
        {/* Rosy cheek */}
        <radialGradient id="hw-cheek" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#ff2e93" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ff2e93" stopOpacity="0" />
        </radialGradient>
        {/* Floor glow */}
        <radialGradient id="hw-floor" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#a855f7" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
        </radialGradient>
        {/* Pumpkin gradient */}
        <radialGradient id="hw-pump" cx="40%" cy="35%" r="60%">
          <stop offset="0%"   stopColor="#ff9340" />
          <stop offset="100%" stopColor="#c94a00" />
        </radialGradient>
        <filter id="hw-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="hw-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.5" result="b" />
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      {/* ── Floor shadow ── */}
      <ellipse cx="100" cy="210" rx="52" ry="10" fill="url(#hw-floor)" />

      {/* ── Witch hat (behind body) ── */}
      {/* Brim */}
      <ellipse cx="100" cy="68" rx="40" ry="9"
        fill="#1a0f30" stroke="#a855f7" strokeWidth="1.8"
        strokeLinejoin="round" filter="url(#hw-soft)" />
      {/* Cone — slightly tilted right */}
      <path d="M74 65 Q88 10 108 8 Q116 30 128 65 Z"
        fill="#150a28" stroke="#a855f7" strokeWidth="1.8"
        strokeLinejoin="round" filter="url(#hw-soft)" />
      {/* Hat band */}
      <path d="M76 59 Q101 54 126 59 L126 65 Q101 60 76 65 Z"
        fill="#ff2e9333" stroke="#ff2e93" strokeWidth="1"
        strokeLinejoin="round" />
      {/* Star buckle */}
      <text x="96" y="64" fontSize="9" fill="#fbbf24"
        filter="url(#hw-glow)" textAnchor="middle">★</text>
      {/* Tiny star on tip */}
      <circle cx="108" cy="12" r="3.5" fill="#00ff88"
        filter="url(#hw-glow)" />

      {/* ── Ghost body — plump rounded silhouette ── */}
      <path
        d="M54 170 Q52 100 100 90 Q148 100 146 170
           Q134 158 122 168 Q110 178 100 168
           Q90 178 78 168 Q66 158 54 170 Z"
        fill="url(#hw-body)"
        stroke="#a855f7" strokeWidth="2"
        strokeLinejoin="round"
        filter="url(#hw-soft)"
      />
      {/* Inner body highlight */}
      <path d="M75 115 Q100 108 125 115"
        fill="none" stroke="#a855f733" strokeWidth="8"
        strokeLinecap="round" />

      {/* ── Rosy cheeks ── */}
      <ellipse cx="76"  cy="138" rx="13" ry="9" fill="url(#hw-cheek)" />
      <ellipse cx="124" cy="138" rx="13" ry="9" fill="url(#hw-cheek)" />

      {/* ── Eyes ── */}
      {shocked ? (
        /* Wide "O" shocked eyes */
        <g filter="url(#hw-soft)">
          <circle cx="82"  cy="128" r="10" fill="#12082a" stroke="#ff2e93" strokeWidth="2" />
          <circle cx="118" cy="128" r="10" fill="#12082a" stroke="#ff2e93" strokeWidth="2" />
          <circle cx="82"  cy="128" r="4"  fill="#ff2e93" />
          <circle cx="118" cy="128" r="4"  fill="#ff2e93" />
          {/* Sweat drop */}
          <path d="M134 118 Q139 127 134 136 Q129 127 134 118 Z"
            fill="#00f5ff" opacity="0.9" filter="url(#hw-glow)" />
        </g>
      ) : armored ? (
        /* Glowing emerald cyber-visor */
        <g filter="url(#hw-glow)">
          <rect x="68" y="120" width="64" height="16" rx="8"
            fill="#00f5ff18" stroke="#00f5ff" strokeWidth="1.8" />
          {/* Visor scan line */}
          <line x1="72" y1="128" x2="128" y2="128"
            stroke="#00f5ff66" strokeWidth="1" strokeLinecap="round" />
          {/* Visor dots */}
          <circle cx="80"  cy="128" r="2.5" fill="#00ff88" />
          <circle cx="100" cy="128" r="2.5" fill="#00ff88" />
          <circle cx="120" cy="128" r="2.5" fill="#00ff88" />
        </g>
      ) : (
        /* Normal big chibi eyes */
        <g filter="url(#hw-soft)">
          <circle cx="82"  cy="128" r="10" fill="#0d0620" />
          <circle cx="118" cy="128" r="10" fill="#0d0620" />
          <circle cx="82"  cy="128" r="6"  fill="#a855f7" />
          <circle cx="118" cy="128" r="6"  fill="#a855f7" />
          {/* Pupils */}
          <circle cx="84"  cy="127" r="3"  fill="#12082a" />
          <circle cx="120" cy="127" r="3"  fill="#12082a" />
          {/* Eye shine */}
          <circle cx="86"  cy="124" r="1.8" fill="white" opacity="0.9" />
          <circle cx="122" cy="124" r="1.8" fill="white" opacity="0.9" />
        </g>
      )}

      {/* ── Mouth ── */}
      {shocked ? (
        <ellipse cx="100" cy="152" rx="8" ry="7"
          fill="none" stroke="#ff2e93" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" />
      ) : armored ? (
        <path d="M86 152 Q100 162 114 152"
          fill="none" stroke="#00ff88" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round"
          filter="url(#hw-glow)" />
      ) : (
        <path d="M88 152 Q100 161 112 152"
          fill="none" stroke="#c084fc" strokeWidth="2.2"
          strokeLinecap="round" strokeLinejoin="round" />
      )}

      {/* ── Tiny ghost arms ── */}
      <path d="M54 142 Q42 148 46 160 Q50 168 56 160"
        fill="none" stroke="#a855f766" strokeWidth="5"
        strokeLinecap="round" strokeLinejoin="round" />
      <path d="M146 142 Q158 148 154 160 Q150 168 144 160"
        fill="none" stroke="#a855f766" strokeWidth="5"
        strokeLinecap="round" strokeLinejoin="round" />

      {/* ── Armored sparkles ── */}
      {armored && (
        <g fill="#00ff88" fontSize="11" filter="url(#hw-glow)">
          <text x="144" y="108">✦</text>
          <text x="42"  y="112">✦</text>
          <text x="152" y="152">✧</text>
        </g>
      )}

      {/* ── Mini pumpkin buddy (bottom-right) ── */}
      <g transform="translate(130, 182)" filter="url(#hw-glow)">
        {/* Stem */}
        <rect x="11" y="0" width="4" height="6" rx="2"
          fill="#2d5a1b" strokeLinecap="round" />
        {/* Body */}
        <ellipse cx="13" cy="16" rx="13" ry="11"
          fill="url(#hw-pump)" stroke="#fbbf24" strokeWidth="1.4"
          strokeLinejoin="round" />
        {/* Ribs */}
        <path d="M13 5 Q7 11 13 27" fill="none"
          stroke="#c94a0066" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M13 5 Q19 11 13 27" fill="none"
          stroke="#c94a0066" strokeWidth="1.2" strokeLinecap="round" />
        {/* Face */}
        <path d="M7 14 L5 18 L9 18 Z"  fill="#1a0800" />
        <path d="M19 14 L17 18 L21 18 Z" fill="#1a0800" />
        <path d="M8 21 Q13 25 18 21"
          fill="none" stroke="#1a0800" strokeWidth="1.4"
          strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/**
 * 🦃 Thanksgiving — "Pudgy Harvest Turkey-Pup"
 * Chubby round harvest bird/critter, warm amber-caramel tones,
 * fluffy fan tail feathers, tiny beak, rosy cheeks, pilgrim hat,
 * mini pumpkin pie accent.
 */
function ByteThanksgiving({ shocked, armored }) {
  return (
    <svg
      viewBox="0 0 200 240"
      width="140" height="168"
      aria-label="Byte — Pudgy Harvest Turkey-Pup Thanksgiving"
      style={{ overflow: 'visible' }}
    >
      <defs>
        <radialGradient id="tg-body" cx="50%" cy="40%" r="55%">
          <stop offset="0%"   stopColor="#78350f" />
          <stop offset="100%" stopColor="#3c1a05" />
        </radialGradient>
        <radialGradient id="tg-belly" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#fde68a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
        <radialGradient id="tg-cheek" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#f97316" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="tg-floor" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#fbbf24" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="tg-pie" cx="40%" cy="35%" r="60%">
          <stop offset="0%"   stopColor="#fde68a" />
          <stop offset="100%"  stopColor="#d97706" />
        </radialGradient>
        <filter id="tg-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="tg-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.5" result="b" />
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      {/* ── Floor shadow ── */}
      <ellipse cx="96" cy="222" rx="54" ry="10" fill="url(#tg-floor)" />

      {/* ── Fan tail feathers (behind body) ── */}
      {[[-28,-12],[-14,-22],[0,-26],[14,-22],[28,-12]].map(([dx,dy],i) => (
        <ellipse key={i}
          cx={100 + dx} cy={130 + dy} rx="10" ry="28"
          fill={['#b45309','#d97706','#f59e0b','#d97706','#b45309'][i]}
          stroke="#fbbf2466" strokeWidth="1"
          transform={`rotate(${(i-2)*14}, ${100+dx}, ${160})`}
          opacity="0.92"
        />
      ))}
      {/* Feather tip dots */}
      {[[-28,-12],[-14,-22],[0,-26],[14,-22],[28,-12]].map(([dx,dy],i) => (
        <circle key={i}
          cx={100 + dx} cy={100 + dy} r="4"
          fill={['#fbbf24','#fde68a','#fef3c7','#fde68a','#fbbf24'][i]}
          opacity="0.85" />
      ))}

      {/* ── Round chubby body ── */}
      <ellipse cx="100" cy="168" rx="52" ry="52"
        fill="url(#tg-body)"
        stroke="#d97706" strokeWidth="2"
        strokeLinejoin="round"
        filter="url(#tg-soft)" />

      {/* ── Cream belly patch ── */}
      <ellipse cx="100" cy="174" rx="30" ry="34"
        fill="url(#tg-belly)" opacity="0.88" />

      {/* ── Rosy cheeks ── */}
      <ellipse cx="74"  cy="162" rx="14" ry="10" fill="url(#tg-cheek)" />
      <ellipse cx="126" cy="162" rx="14" ry="10" fill="url(#tg-cheek)" />

      {/* ── Pilgrim hat ── */}
      {/* Brim */}
      <rect x="68" y="94" width="64" height="10" rx="5"
        fill="#1c1407" stroke="#fbbf24" strokeWidth="1.6"
        strokeLinejoin="round" filter="url(#tg-soft)" />
      {/* Crown */}
      <rect x="76" y="46" width="48" height="52" rx="8"
        fill="#111007" stroke="#fbbf24" strokeWidth="1.6"
        strokeLinejoin="round" filter="url(#tg-soft)" />
      {/* Buckle */}
      <rect x="92" y="66" width="16" height="12" rx="2"
        fill="none" stroke="#fbbf24" strokeWidth="2"
        strokeLinejoin="round" />
      <rect x="95" y="69" width="10" height="6" rx="1"
        fill="#fbbf2444" />

      {/* ── Tiny beak ── */}
      <path d="M94 180 Q100 190 106 180"
        fill="#f97316" stroke="#ea580c" strokeWidth="1"
        strokeLinecap="round" strokeLinejoin="round" />
      {/* Wattle (little red blob) */}
      <ellipse cx="100" cy="192" rx="5" ry="6"
        fill="#dc2626" opacity="0.75" />

      {/* ── Eyes ── */}
      {shocked ? (
        <g filter="url(#tg-soft)">
          <circle cx="82"  cy="155" r="10" fill="#1c0d02" stroke="#f97316" strokeWidth="2" />
          <circle cx="118" cy="155" r="10" fill="#1c0d02" stroke="#f97316" strokeWidth="2" />
          <circle cx="82"  cy="155" r="4"  fill="#f97316" />
          <circle cx="118" cy="155" r="4"  fill="#f97316" />
          {/* Sweat drop */}
          <path d="M132 148 Q137 157 132 166 Q127 157 132 148 Z"
            fill="#fbbf24" opacity="0.9" filter="url(#tg-glow)" />
        </g>
      ) : armored ? (
        <g filter="url(#tg-glow)">
          <rect x="68" y="148" width="64" height="16" rx="8"
            fill="#fbbf2418" stroke="#fbbf24" strokeWidth="1.8" />
          <line x1="72" y1="156" x2="128" y2="156"
            stroke="#fbbf2466" strokeWidth="1" strokeLinecap="round" />
          <circle cx="80"  cy="156" r="2.5" fill="#f97316" />
          <circle cx="100" cy="156" r="2.5" fill="#f97316" />
          <circle cx="120" cy="156" r="2.5" fill="#f97316" />
        </g>
      ) : (
        <g filter="url(#tg-soft)">
          <circle cx="82"  cy="155" r="10" fill="#120800" />
          <circle cx="118" cy="155" r="10" fill="#120800" />
          <circle cx="82"  cy="155" r="6"  fill="#f59e0b" />
          <circle cx="118" cy="155" r="6"  fill="#f59e0b" />
          <circle cx="84"  cy="154" r="3"  fill="#1c0d02" />
          <circle cx="120" cy="154" r="3"  fill="#1c0d02" />
          <circle cx="86"  cy="151" r="1.8" fill="white" opacity="0.9" />
          <circle cx="122" cy="151" r="1.8" fill="white" opacity="0.9" />
        </g>
      )}

      {/* ── Stubby wings ── */}
      <path d="M48 170 Q34 164 36 180 Q40 192 52 186"
        fill="#92400e" stroke="#b45309" strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round" />
      <path d="M152 170 Q166 164 164 180 Q160 192 148 186"
        fill="#92400e" stroke="#b45309" strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round" />

      {/* ── Little feet ── */}
      <path d="M82 216 L78 224 M82 216 L82 224 M82 216 L86 224"
        stroke="#d97706" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M118 216 L114 224 M118 216 L118 224 M118 216 L122 224"
        stroke="#d97706" strokeWidth="2.5" strokeLinecap="round" />

      {/* ── Autumn leaf accent ── */}
      <text x="20" y="168" fontSize="15" opacity="0.75">🍂</text>

      {/* ── Armored sparkles ── */}
      {armored && (
        <g fill="#fbbf24" fontSize="11" filter="url(#tg-glow)">
          <text x="148" y="130">✦</text>
          <text x="38"  y="134">✦</text>
        </g>
      )}

      {/* ── Mini pumpkin pie (bottom-right) ── */}
      <g transform="translate(136, 196)" filter="url(#tg-glow)">
        {/* Pie dish */}
        <ellipse cx="16" cy="22" rx="16" ry="7"
          fill="#d97706" stroke="#f59e0b" strokeWidth="1.2"
          strokeLinejoin="round" />
        {/* Filling */}
        <ellipse cx="16" cy="17" rx="13" ry="8"
          fill="url(#tg-pie)" />
        {/* Crust edge */}
        <path d="M4 17 Q16 10 28 17"
          fill="none" stroke="#fde68a" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" />
        {/* Cream swirl */}
        <circle cx="16" cy="14" r="4" fill="white" opacity="0.82" />
        <circle cx="16" cy="13" r="1.5" fill="#f59e0b" opacity="0.5" />
      </g>
    </svg>
  );
}

/**
 * 🎄 Christmas — "Chubby Snow-Puff Reindeer"
 * Round huggable winter critter, icy-cyan and festive emerald accents,
 * cute rounded antlers, fluffy Santa cap with pom-pom, rosy cheeks,
 * glowing red nose, little twinkling snowflakes around the body.
 */
function ByteChristmas({ shocked, armored }) {
  // Snowflake positions: [cx, cy, r, opacity]
  const snowflakes = [
    [28,110,2.5,0.7],[162,118,2,0.5],[22,158,2,0.6],[168,162,2.5,0.8],
    [36,192,1.8,0.5],[156,196,2,0.6],[60,210,1.5,0.4],[142,208,1.5,0.5],
  ];

  return (
    <svg
      viewBox="0 0 200 240"
      width="140" height="168"
      aria-label="Byte — Chubby Snow-Puff Reindeer Christmas"
      style={{ overflow: 'visible' }}
    >
      <defs>
        <radialGradient id="xm-body" cx="50%" cy="38%" r="55%">
          <stop offset="0%"   stopColor="#0f3d2a" />
          <stop offset="100%" stopColor="#061a12" />
        </radialGradient>
        <radialGradient id="xm-belly" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#e0fdf4" />
          <stop offset="100%" stopColor="#6ee7b7" />
        </radialGradient>
        <radialGradient id="xm-cheek" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#f43f5e" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="xm-nose" cx="40%" cy="35%" r="60%">
          <stop offset="0%"   stopColor="#ff6060" />
          <stop offset="100%" stopColor="#cc0000" />
        </radialGradient>
        <radialGradient id="xm-floor" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#00ff88" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#00ff88" stopOpacity="0" />
        </radialGradient>
        <filter id="xm-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="xm-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.5" result="b" />
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="xm-noseglow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      {/* ── Floor shadow ── */}
      <ellipse cx="100" cy="224" rx="52" ry="10" fill="url(#xm-floor)" />

      {/* ── Twinkling snowflakes ── */}
      {snowflakes.map(([cx,cy,r,op],i) => (
        <g key={i} opacity={op}>
          <circle cx={cx} cy={cy} r={r} fill="white" />
          <line x1={cx-r*1.6} y1={cy} x2={cx+r*1.6} y2={cy}
            stroke="white" strokeWidth="0.8" strokeLinecap="round" />
          <line x1={cx} y1={cy-r*1.6} x2={cx} y2={cy+r*1.6}
            stroke="white" strokeWidth="0.8" strokeLinecap="round" />
        </g>
      ))}

      {/* ── Antlers (behind body, behind hat) ── */}
      {/* Left antler */}
      <path d="M68 92 Q58 72 52 54 Q46 68 38 64 M52 54 Q56 44 62 40"
        fill="none" stroke="#6b4226" strokeWidth="6"
        strokeLinecap="round" strokeLinejoin="round" />
      {/* Right antler */}
      <path d="M132 92 Q142 72 148 54 Q154 68 162 64 M148 54 Q144 44 138 40"
        fill="none" stroke="#6b4226" strokeWidth="6"
        strokeLinecap="round" strokeLinejoin="round" />

      {/* ── Santa cap ── */}
      {/* Fluffy brim */}
      <rect x="62" y="88" width="76" height="14" rx="7"
        fill="white" opacity="0.95" filter="url(#xm-soft)" />
      {/* Red cone */}
      <path d="M68 96 Q90 36 118 24 Q126 54 132 96 Z"
        fill="#cc1b1b" stroke="#ff4040" strokeWidth="1.5"
        strokeLinejoin="round" filter="url(#xm-soft)" />
      {/* Cap fold shadow */}
      <path d="M94 56 Q104 46 116 44"
        fill="none" stroke="#99111166" strokeWidth="3"
        strokeLinecap="round" />
      {/* Pom-pom */}
      <circle cx="118" cy="26" r="10"
        fill="white" opacity="0.96" filter="url(#xm-soft)" />

      {/* ── Round chubby body ── */}
      <ellipse cx="100" cy="168" rx="52" ry="52"
        fill="url(#xm-body)"
        stroke="#00ff88" strokeWidth="2"
        strokeLinejoin="round"
        filter="url(#xm-soft)" />

      {/* ── Cream-mint belly patch ── */}
      <ellipse cx="100" cy="174" rx="30" ry="34"
        fill="url(#xm-belly)" opacity="0.72" />

      {/* ── Rosy cheeks ── */}
      <ellipse cx="74"  cy="162" rx="14" ry="10" fill="url(#xm-cheek)" />
      <ellipse cx="126" cy="162" rx="14" ry="10" fill="url(#xm-cheek)" />

      {/* ── Glowing red nose ── */}
      <circle cx="100" cy="184" r="7"
        fill="url(#xm-nose)" filter="url(#xm-noseglow)" />

      {/* ── Eyes ── */}
      {shocked ? (
        <g filter="url(#xm-soft)">
          <circle cx="82"  cy="155" r="10" fill="#061812" stroke="#00f5ff" strokeWidth="2" />
          <circle cx="118" cy="155" r="10" fill="#061812" stroke="#00f5ff" strokeWidth="2" />
          <circle cx="82"  cy="155" r="4"  fill="#00f5ff" />
          <circle cx="118" cy="155" r="4"  fill="#00f5ff" />
          {/* Sweat drop */}
          <path d="M134 148 Q139 157 134 166 Q129 157 134 148 Z"
            fill="#b7f5e4" opacity="0.9" filter="url(#xm-glow)" />
        </g>
      ) : armored ? (
        <g filter="url(#xm-glow)">
          <rect x="68" y="148" width="64" height="16" rx="8"
            fill="#00f5ff18" stroke="#00f5ff" strokeWidth="1.8" />
          <line x1="72" y1="156" x2="128" y2="156"
            stroke="#00f5ff66" strokeWidth="1" strokeLinecap="round" />
          <circle cx="80"  cy="156" r="2.5" fill="#00ff88" />
          <circle cx="100" cy="156" r="2.5" fill="#00ff88" />
          <circle cx="120" cy="156" r="2.5" fill="#00ff88" />
        </g>
      ) : (
        <g filter="url(#xm-soft)">
          <circle cx="82"  cy="155" r="10" fill="#030f09" />
          <circle cx="118" cy="155" r="10" fill="#030f09" />
          <circle cx="82"  cy="155" r="6"  fill="#00cc6a" />
          <circle cx="118" cy="155" r="6"  fill="#00cc6a" />
          <circle cx="84"  cy="154" r="3"  fill="#061812" />
          <circle cx="120" cy="154" r="3"  fill="#061812" />
          <circle cx="86"  cy="151" r="1.8" fill="white" opacity="0.9" />
          <circle cx="122" cy="151" r="1.8" fill="white" opacity="0.9" />
        </g>
      )}

      {/* ── Mouth ── */}
      {shocked ? (
        <ellipse cx="100" cy="196" rx="7" ry="6"
          fill="none" stroke="#00f5ff" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" />
      ) : armored ? (
        <path d="M88 196 Q100 206 112 196"
          fill="none" stroke="#00ff88" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round"
          filter="url(#xm-glow)" />
      ) : (
        <path d="M89 196 Q100 205 111 196"
          fill="none" stroke="#6ee7b7" strokeWidth="2.2"
          strokeLinecap="round" strokeLinejoin="round" />
      )}

      {/* ── Stubby hooves / arms ── */}
      <path d="M48 170 Q34 164 36 182 Q40 196 52 190"
        fill="#0f3d2a" stroke="#00ff8866" strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round" />
      <path d="M152 170 Q166 164 164 182 Q160 196 148 190"
        fill="#0f3d2a" stroke="#00ff8866" strokeWidth="1.5"
        strokeLinecap="round" strokeLinejoin="round" />

      {/* ── Tiny legs ── */}
      <rect x="82" y="214" width="10" height="14" rx="5"
        fill="#0f3d2a" stroke="#00ff8844" strokeWidth="1" />
      <rect x="108" y="214" width="10" height="14" rx="5"
        fill="#0f3d2a" stroke="#00ff8844" strokeWidth="1" />

      {/* ── Jingle bell on cap ── */}
      <circle cx="118" cy="26" r="6"
        fill="#fbbf24" stroke="#f59e0b" strokeWidth="1"
        filter="url(#xm-glow)" />
      <line x1="118" y1="22" x2="118" y2="30"
        stroke="#b45309" strokeWidth="1.2" strokeLinecap="round" />

      {/* ── Armored sparkles ── */}
      {armored && (
        <g fontSize="11" filter="url(#xm-glow)">
          <text x="146" y="122" fill="#00ff88">✦</text>
          <text x="40"  y="126" fill="#00f5ff">✦</text>
          <text x="154" y="168" fill="#00ff88">✧</text>
        </g>
      )}
    </svg>
  );
}

const OCCASIONS = [
  { id: 'halloween',    label: '🎃 Halloween',    default: true  },
  { id: 'thanksgiving', label: '🦃 Thanksgiving',  default: false },
  { id: 'christmas',   label: '🎄 Christmas',    default: false },
];

/** Speech bubble + expression text based on analysis state */
function byteMessage(status, entropyResult, piiClues) {
  if (status !== 'done') {
    return {
      text: 'Drop a bio & test password above — I\'ll guard your core!',
      mood: 'happy',
    };
  }
  const bits  = entropyResult?.penalized_bits ?? 0;
  const clues = piiClues?.length ?? 0;
  if (bits >= 80 && clues === 0) {
    return {
      text: 'Fortress locked! Zero PII leaks & high-entropy passphrase active!',
      mood: 'armored',
    };
  }
  return {
    text: 'Spooky! Your leaked PII spawned hacker bots — hit Re-Test With Armor!',
    mood: 'shocked',
  };
}

/** Accent colours per occasion */
const OCCASION_ACCENT = {
  halloween:    { primary: '#a855f7', secondary: '#00ff88' },
  thanksgiving: { primary: '#fbbf24', secondary: '#f97316' },
  christmas:    { primary: '#00ff88', secondary: '#00f5ff' },
};

function ByteMascot() {
  const { state } = useAnalysis();
  const [occasion, setOccasion] = useState('halloween');

  const { text, mood } = byteMessage(state.status, state.entropyResult, state.piiClues);
  const isShocked  = mood === 'shocked';
  const isArmored  = mood === 'armored';
  const accent     = OCCASION_ACCENT[occasion];

  const bubbleBorder = isShocked  ? '#ff2e93'
                     : isArmored  ? '#00ff88'
                     : accent.primary;
  const bubbleBg     = isShocked  ? 'rgba(255,46,147,0.08)'
                     : isArmored  ? 'rgba(0,255,136,0.08)'
                     : `rgba(${occasion === 'halloween' ? '168,85,247' : occasion === 'thanksgiving' ? '251,191,36' : '0,255,136'},0.07)`;

  return (
    <div
      className="arcade-card"
      style={{ borderColor: `${accent.primary}44`, boxShadow: `0 0 24px ${accent.primary}11` }}
    >
      {/* Card header: title + occasion switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <span
            className="text-xs font-mono font-bold tracking-widest uppercase"
            style={{ color: accent.primary, textShadow: `0 0 8px ${accent.primary}88` }}
          >
            🤖 BYTE — GUARDIAN MASCOT
          </span>
        </div>
        <div className="flex gap-1 flex-wrap">
          {OCCASIONS.map((occ) => (
            <button
              key={occ.id}
              onClick={() => setOccasion(occ.id)}
              className="text-xs font-mono px-2 py-0.5 rounded-full border transition-all duration-200"
              style={
                occasion === occ.id
                  ? {
                      color: '#070612',
                      background: accent.primary,
                      borderColor: accent.primary,
                      boxShadow: `0 0 10px ${accent.primary}88`,
                    }
                  : {
                      color: '#6b7280',
                      background: 'transparent',
                      borderColor: '#374151',
                    }
              }
            >
              {occ.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mascot body: SVG + speech bubble side by side */}
      <div className="flex items-start gap-4">
        {/* Floating SVG */}
        <div className="animate-float flex-shrink-0 select-none">
          {occasion === 'halloween'    && <ByteHalloween    shocked={isShocked} armored={isArmored} />}
          {occasion === 'thanksgiving' && <ByteThanksgiving shocked={isShocked} armored={isArmored} />}
          {occasion === 'christmas'    && <ByteChristmas    shocked={isShocked} armored={isArmored} />}
        </div>

        {/* Speech bubble + mood indicator */}
        <div className="flex flex-col gap-3 justify-center min-w-0 flex-1 pt-2">
          {/* Mood badge */}
          <span
            className="inline-flex items-center gap-1.5 self-start text-xs font-mono font-bold tracking-widest uppercase px-2 py-0.5 rounded-full border"
            style={{
              color: bubbleBorder,
              borderColor: `${bubbleBorder}66`,
              background: `${bubbleBorder}11`,
              boxShadow: `0 0 8px ${bubbleBorder}44`,
            }}
          >
            <span
              style={{
                width: 5, height: 5, borderRadius: '50%',
                display: 'inline-block',
                background: bubbleBorder,
                boxShadow: `0 0 5px ${bubbleBorder}`,
                flexShrink: 0,
              }}
            />
            {isShocked ? 'ALERT' : isArmored ? 'SECURED' : 'STANDBY'}
          </span>

          {/* Speech bubble */}
          <div
            className="relative rounded-lg px-3 py-2 text-xs font-mono leading-relaxed"
            style={{
              border: `1px solid ${bubbleBorder}55`,
              background: bubbleBg,
              color: '#d1d5db',
              boxShadow: `0 0 12px ${bubbleBorder}22`,
            }}
          >
            {/* Tail pointer */}
            <span
              className="absolute -left-[7px] top-4"
              style={{
                width: 0, height: 0,
                borderTop: '5px solid transparent',
                borderBottom: '5px solid transparent',
                borderRight: `7px solid ${bubbleBorder}55`,
                display: 'block',
              }}
            />
            {text}
          </div>

          {/* State hint strip */}
          <p className="text-xs font-mono text-gray-600 leading-relaxed">
            {isShocked
              ? <>
                  <span style={{ color: '#ff2e93' }}>⚠</span> High-risk profile detected
                </>
              : isArmored
              ? <>
                  <span style={{ color: '#00ff88' }}>✓</span> Digital armor engaged
                </>
              : <>
                  <span style={{ color: accent.primary }}>·</span> Awaiting scan…
                </>
            }
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Main app shell ──────────────────────────────────────────────────────────

function AppContent() {
  const { state } = useAnalysis();

  return (
    <div className="crt-bg min-h-screen bg-arcade-bg text-white p-6 md:p-8">
      {/* ── Arcade Cabinet Header ── */}
      <header className="max-w-7xl mx-auto mb-8">
        {/* Top meta row */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <span className="arcade-badge">
            ☣ Frankenstein Edition // OSINT + Crypto + Arcade
          </span>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="status-pill">
              <span className="status-pill-dot" />
              SYSTEM STATUS: LOCAL SANDBOX // ZERO TELEMETRY
            </span>
            <ThreatBadge />
          </div>
        </div>

        {/* Animated dual-glow title */}
        <h1 className="title-breach-arcade text-4xl md:text-5xl mb-2">
          ⚡ BreachArcade
        </h1>
        <p className="text-sm font-mono text-gray-400 tracking-wide">
          Deterministic OSINT · Cryptographic Forensics · Retro 2D Arcade Defense
        </p>
      </header>

      <main className="max-w-7xl mx-auto space-y-6">
        {/* 3-card feature preview strip */}
        <FeatureStrip />

        <InputPanel />

        {state.status === 'done' && (
          <>
            {/* 4-stat neon HUD bar */}
            <HudBar />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left column: arcade canvas + mascot + telemetry panel */}
              <div className="flex flex-col gap-6">
                <ArcadeCanvas />
                <ByteMascot />
                <ThreatTelemetry />
              </div>

              {/* Right column: phishing preview + armor */}
              <div className="space-y-6">
                <PhishingPreview />
                <ArmorPanel />
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="max-w-7xl mx-auto mt-12 text-center text-xs font-mono text-gray-500">
        <p>
          Kiroween 2026 — Frankenstein Category | Zero Backend · Zero API Keys · Zero Login
        </p>
      </footer>
    </div>
  );
}

function App() {
  return (
    <AnalysisProvider>
      <AppContent />
    </AnalysisProvider>
  );
}

export default App;
