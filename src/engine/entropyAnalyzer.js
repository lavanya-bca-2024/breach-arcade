/**
 * Password Entropy Analyzer
 * Pure function module — computes raw entropy bits, detects patterns,
 * checks dictionary matches, and estimates GPU crack-time.
 */

import commonPasswords from '../data/commonPasswords.js';

// ---------------------------------------------------------------------------
// Character class detection
// ---------------------------------------------------------------------------

const LOWER = /[a-z]/;
const UPPER = /[A-Z]/;
const DIGIT = /[0-9]/;
const SPECIAL = /[^a-zA-Z0-9]/;

function detectCharacterClasses(password) {
  const classes = [];
  if (LOWER.test(password)) classes.push('lowercase');
  if (UPPER.test(password)) classes.push('uppercase');
  if (DIGIT.test(password)) classes.push('digits');
  if (SPECIAL.test(password)) classes.push('special');
  return classes;
}

function charsetSize(classes) {
  let size = 0;
  if (classes.includes('lowercase')) size += 26;
  if (classes.includes('uppercase')) size += 26;
  if (classes.includes('digits')) size += 10;
  if (classes.includes('special')) size += 32; // common special chars
  return size;
}

// ---------------------------------------------------------------------------
// Pattern detection
// ---------------------------------------------------------------------------

/** Detect runs of 3+ repeated characters */
function findRepeatedRuns(password) {
  const runs = [];
  let i = 0;
  while (i < password.length) {
    let j = i + 1;
    while (j < password.length && password[j] === password[i]) j++;
    if (j - i >= 3) {
      runs.push({ pattern: 'repeated', value: password.slice(i, j) });
    }
    i = j > i ? j : i + 1;
  }
  return runs;
}

/** Detect sequential keyboard runs ≥4 (qwerty, asdf, 1234, etc.) */
function findKeyboardRuns(password) {
  const keyboard = [
    'qwertyuiop',
    'asdfghjkl',
    'zxcvbnm',
    '1234567890',
    'abcdefghijklmnopqrstuvwxyz', // alphabet sequence
  ];
  const runs = [];
  const lower = password.toLowerCase();

  for (const seq of keyboard) {
    // Forward
    for (let len = 4; len <= seq.length; len++) {
      for (let i = 0; i <= seq.length - len; i++) {
        const sub = seq.slice(i, i + len);
        if (lower.includes(sub)) {
          runs.push({ pattern: 'keyboard', value: sub });
        }
      }
    }
    // Reverse
    const rev = seq.split('').reverse().join('');
    for (let len = 4; len <= rev.length; len++) {
      for (let i = 0; i <= rev.length - len; i++) {
        const sub = rev.slice(i, i + len);
        if (lower.includes(sub)) {
          runs.push({ pattern: 'keyboard', value: sub });
        }
      }
    }
  }

  // Deduplicate
  const seen = new Set();
  return runs.filter((r) => {
    if (seen.has(r.value)) return false;
    seen.add(r.value);
    return true;
  });
}

// ---------------------------------------------------------------------------
// Crack-time estimation
// ---------------------------------------------------------------------------

/**
 * Convert seconds to human-readable string.
 * Examples: "Instant", "2 seconds", "5 minutes", "3 hours", "2 days", "14 years"
 */
function formatCrackTime(seconds) {
  if (seconds < 1) return 'Instant';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 31536000) return `${Math.round(seconds / 86400)} days`;
  return `${Math.round(seconds / 31536000)} years`;
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Analyze a password's entropy and vulnerability.
 *
 * @param {string} password
 * @returns {{
 *   raw_bits: number,
 *   penalized_bits: number,
 *   charset_size: number,
 *   active_classes: string[],
 *   is_dictionary_match: boolean,
 *   detected_patterns: Array<{pattern: string, value: string}>,
 *   crack_time_string: string,
 *   strength_score: number
 * }}
 */
export function analyzeEntropy(password) {
  if (typeof password !== 'string' || password.length === 0) {
    return {
      raw_bits: 0,
      penalized_bits: 0,
      charset_size: 0,
      active_classes: [],
      is_dictionary_match: false,
      detected_patterns: [],
      crack_time_string: 'Instant',
      strength_score: 0,
    };
  }

  const classes = detectCharacterClasses(password);
  const size = charsetSize(classes);
  const length = password.length;

  // Raw entropy: log2(charset_size ** length)
  const raw_bits = Math.log2(size ** length);

  // Check dictionary
  const is_dictionary_match = commonPasswords.has(password.toLowerCase());

  // Detect patterns
  const repeatedRuns = findRepeatedRuns(password);
  const keyboardRuns = findKeyboardRuns(password);
  const detected_patterns = [...repeatedRuns, ...keyboardRuns];

  // Apply penalties
  let penalized_bits = raw_bits;

  if (is_dictionary_match) {
    penalized_bits = 0; // Dictionary match = zero entropy
  } else {
    // 20% penalty per pattern
    const penalty_factor = Math.pow(0.8, detected_patterns.length);
    penalized_bits = raw_bits * penalty_factor;
  }

  // Crack-time estimation: assume 1e10 guesses/sec (100 billion H/s GPU)
  const guesses = size ** length;
  const crack_seconds = is_dictionary_match ? 0 : guesses / 1e10;
  const crack_time_string = formatCrackTime(crack_seconds);

  // Strength score: map penalized_bits [0, 128] → [0, 100]
  // 0 bits = 0 score
  // 64 bits = 50 score
  // 128 bits = 100 score
  const strength_score = Math.min(100, Math.max(0, (penalized_bits / 1.28)));

  return {
    raw_bits,
    penalized_bits,
    charset_size: size,
    active_classes: classes,
    is_dictionary_match,
    detected_patterns,
    crack_time_string,
    strength_score,
  };
}
