/**
 * Personalized Attack Engine
 * Scores password strength against extracted PII clues.
 * Applies leet-speak normalization and calculates personalized penalties.
 */

// ---------------------------------------------------------------------------
// Leet-speak normalization
// ---------------------------------------------------------------------------

const LEET_MAP = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '8': 'b',
  '@': 'a',
  '$': 's',
  '!': 'i',
};

function leetDecode(text) {
  return text
    .split('')
    .map((c) => LEET_MAP[c] || c)
    .join('');
}

// ---------------------------------------------------------------------------
// PII substring matching
// ---------------------------------------------------------------------------

/**
 * Check if password (or its leet variant) contains any PII clue value.
 *
 * @param {string} password
 * @param {Array<{category: string, value: string}>} piiClues
 * @returns {{ matched_clues: Array<{category: string, value: string}> }}
 */
function findMatches(password, piiClues) {
  const lower = password.toLowerCase();
  const decoded = leetDecode(lower);
  const matched_clues = [];

  for (const clue of piiClues) {
    const val = clue.value.toLowerCase();
    // Skip very short values to avoid false positives
    if (val.length < 3) continue;

    if (lower.includes(val) || decoded.includes(val)) {
      matched_clues.push(clue);
    }
  }

  return { matched_clues };
}

// ---------------------------------------------------------------------------
// Risk level mapping
// ---------------------------------------------------------------------------

function riskLevel(strength_score) {
  if (strength_score >= 75) return 'Low';
  if (strength_score >= 50) return 'Medium';
  if (strength_score >= 25) return 'High';
  return 'Critical';
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Score a password against PII clues and entropy analysis.
 *
 * @param {string} password
 * @param {Array<{category: string, value: string}>} piiClues
 * @param {{penalized_bits: number}} entropyResult
 * @returns {{
 *   strength_score: number,
 *   risk_level: string,
 *   personalized_penalty: number,
 *   matched_clues: Array<{category: string, value: string}>,
 *   entropy_score: number
 * }}
 */
export function scorePassword(password, piiClues, entropyResult) {
  if (
    typeof password !== 'string' ||
    password.length === 0 ||
    !entropyResult
  ) {
    return {
      strength_score: 0,
      risk_level: 'Critical',
      personalized_penalty: 0,
      matched_clues: [],
      entropy_score: 0,
    };
  }

  // Find PII matches
  const { matched_clues } = findMatches(password, piiClues);

  // Personalized penalty: 15 points per matched clue, capped at 60
  const personalized_penalty = Math.min(matched_clues.length * 15, 60);

  // Entropy score: map penalized_bits [0, 128] → [0, 100]
  const entropy_score = Math.min(
    100,
    Math.max(0, entropyResult.penalized_bits / 1.28)
  );

  // Final strength score: entropy_score - personalized_penalty, clamped [0, 100]
  const strength_score = Math.max(0, entropy_score - personalized_penalty);

  // Risk level
  const risk = riskLevel(strength_score);

  return {
    strength_score,
    risk_level: risk,
    personalized_penalty,
    matched_clues,
    entropy_score,
  };
}
