/**
 * PII Extraction Engine
 * Pure function module — no DOM or React dependencies.
 *
 * Extraction steps are applied in this exact order:
 *  1. Email
 *  2. Birth year
 *  3. Age phrase
 *  4. Proper names (title-case sequences, filtered against stop-words / cities / institutions)
 *  5. Location   (cities.js)
 *  6. Institution (institutions.js)
 *  7. Pet trigger phrases
 *  8. Hobby      (hobbies.js)
 *  9. Phone number pattern
 * 10. Deduplication by "category:value" (value lowercased)
 */

import cities       from '../data/cities.js';
import institutions from '../data/institutions.js';
import hobbies      from '../data/hobbies.js';

// ---------------------------------------------------------------------------
// Stop-word list (names that happen to be title-case but carry no identity)
// ---------------------------------------------------------------------------
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
  'of', 'with', 'by', 'from', 'is', 'am', 'are', 'was', 'were', 'be',
  'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
  'could', 'should', 'may', 'might', 'shall', 'can', 'i', 'my', 'me',
  'we', 'our', 'you', 'your', 'he', 'she', 'his', 'her', 'they', 'their',
  'it', 'its', 'this', 'that', 'these', 'those', 'who', 'what', 'which',
  'when', 'where', 'why', 'how', 'not', 'no', 'so', 'if', 'as', 'up',
  'out', 'about', 'into', 'through', 'after', 'before', 'since', 'until',
  'while', 'although', 'because', 'during', 'between', 'among', 'over',
  'under', 'both', 'each', 'more', 'most', 'other', 'some', 'such',
  'than', 'then', 'too', 'very', 'just', 'now', 'also', 'only', 'back',
  'any', 'well', 'even', 'still', 'am', 'big', 'new', 'old', 'own',
  'same', 'few', 'off', 'less', 'born', 'working', 'studied', 'based',
  'living', 'university', 'college', 'school', 'institute', 'tech',
  'software', 'engineer', 'developer', 'student', 'founder', 'ceo', 'cto',
  'manager', 'director', 'senior', 'junior', 'passionate', 'interested',
  // Extra common words that appear title-cased at sentence starts
  'hi', 'hello', 'hey', 'dear', 'email', 'named', 'called', 'love',
  'like', 'enjoy', 'use', 'get', 'go', 'come', 'see', 'know', 'think',
  'make', 'take', 'give', 'look', 'want', 'work', 'tell', 'ask', 'seem',
  'feel', 'try', 'leave', 'keep', 'let', 'begin', 'show', 'hear', 'play',
  'run', 'move', 'live', 'believe', 'hold', 'bring', 'happen', 'write',
  'provide', 'sit', 'stand', 'lose', 'pay', 'meet', 'include', 'continue',
  'set', 'learn', 'change', 'lead', 'understand', 'watch', 'follow',
  'stop', 'create', 'spend', 'grow', 'open', 'walk', 'win', 'offer',
  'remember', 'consider', 'appear', 'buy', 'wait', 'serve', 'die', 'send',
  'expect', 'build', 'stay', 'fall', 'cut', 'reach', 'kill', 'remain',
  'suggest', 'raise', 'pass', 'sell', 'require', 'report', 'decide',
  'pull', 'break', 'speak', 'currently',
]);

// ---------------------------------------------------------------------------
// Tech-keyword / resume-section blocklist
// These words appear title-cased in CVs/bios but are never personal names.
// ---------------------------------------------------------------------------
const TECH_KEYWORDS = new Set([
  // Programming languages & runtimes
  'java', 'python', 'javascript', 'typescript', 'kotlin', 'swift', 'golang',
  'rust', 'scala', 'ruby', 'perl', 'php', 'matlab', 'fortran', 'cobol',
  'haskell', 'elixir', 'erlang', 'clojure', 'groovy', 'lua', 'dart',
  // Web / markup
  'html', 'css', 'xml', 'json', 'yaml', 'graphql', 'rest', 'api',
  // Databases & query
  'sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'cassandra', 'dynamodb',
  'oracle', 'sqlite',
  // Frameworks & libraries
  'react', 'angular', 'vue', 'nodejs', 'django', 'flask', 'spring',
  'tensorflow', 'pytorch', 'keras',
  // Cloud & infra
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'linux', 'unix',
  'git', 'github', 'gitlab', 'jenkins', 'terraform',
  // Resume section headings
  'skills', 'projects', 'education', 'experience', 'awards', 'certifications',
  'summary', 'objective', 'publications', 'references', 'interests',
  'achievements', 'responsibilities', 'profile', 'overview', 'contact',
  'languages', 'tools', 'technologies',
  // Academic abbreviations / grades that appear title-cased
  'bca', 'bsc', 'msc', 'mca', 'btech', 'mtech', 'phd', 'mba',
  'cgpa', 'gpa', 'grade',
]);

// Pre-build lowercase Sets for O(1) look-ups
const CITIES_SET       = new Set(cities.map(c => c.toLowerCase()));
const INSTITUTIONS_SET = new Set(institutions.map(i => i.toLowerCase()));
const HOBBIES_SET      = new Set(hobbies.map(h => h.toLowerCase()));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** True if `word` is title-cased (first char uppercase, rest lowercase). */
function isTitleCase(word) {
  return /^[A-Z][a-z]+$/.test(word);
}

/** Deduplicate an array of {category, value} objects by "category:value" key. */
function deduplicate(items) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    const key = `${item.category}:${item.value.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push({ category: item.category, value: item.value.toLowerCase() });
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Extract PII clues from a free-text bio string.
 *
 * @param {string} bioText
 * @returns {{ category: string, value: string }[]}
 */
export function extractPII(bioText) {
  if (typeof bioText !== 'string' || bioText.trim() === '') return [];

  const results = [];

  // ── 1. Email ────────────────────────────────────────────────────────────
  const emailRegex = /[^\s@]+@[^\s@]+\.[^\s@]+/g;
  let m;
  while ((m = emailRegex.exec(bioText)) !== null) {
    results.push({ category: 'email', value: m[0] });
  }

  // ── 2. Birth year ────────────────────────────────────────────────────────
  const birthYearRegex = /\b(19[2-9]\d|200\d|2010)\b/g;
  while ((m = birthYearRegex.exec(bioText)) !== null) {
    results.push({ category: 'birth_year', value: m[1] });
  }

  // ── 3. Age phrase ────────────────────────────────────────────────────────
  // Matches: "age 25" or "25 years old" (case-insensitive)
  const ageRegex = /\b(age\s+(\d{1,3})|(\d{1,3})\s+years?\s+old)\b/gi;
  while ((m = ageRegex.exec(bioText)) !== null) {
    // Extract the numeric part from whichever capture group fired
    const num = m[2] !== undefined ? m[2] : m[3];
    results.push({ category: 'age', value: num });
  }

  // ── 4. Proper names ──────────────────────────────────────────────────────
  // Split into tokens, find runs of 1–4 consecutive title-case words,
  // then filter out stop-words, cities, and institutions.
  //
  // We walk the token list and collect maximal title-case runs up to 4 tokens.
  // A run of length N generates candidate names of length 1..N (longest first),
  // so multi-word names take precedence over single-word names.
  const tokenRegex = /[A-Za-z''-]+/g;
  const tokens = [];
  while ((m = tokenRegex.exec(bioText)) !== null) {
    tokens.push({ word: m[0], index: m.index });
  }

  const usedTokenIndices = new Set();

  // Build runs of consecutive title-case tokens (adjacent in the token list)
  let runStart = -1;
  const runs = []; // array of arrays of token indices

  for (let i = 0; i <= tokens.length; i++) {
    const inRun = i < tokens.length && isTitleCase(tokens[i].word);
    if (inRun) {
      if (runStart === -1) runStart = i;
    } else {
      if (runStart !== -1) {
        runs.push({ start: runStart, end: i - 1 });
        runStart = -1;
      }
    }
  }

  for (const run of runs) {
    const len = run.end - run.start + 1;
    // Try longest sub-runs first (up to 4 tokens), then shorter ones
    for (let size = Math.min(len, 4); size >= 1; size--) {
      for (let start = run.start; start + size - 1 <= run.end; start++) {
        // All token indices in this candidate must be unused
        let allFree = true;
        for (let k = start; k < start + size; k++) {
          if (usedTokenIndices.has(k)) { allFree = false; break; }
        }
        if (!allFree) continue;

        const wordGroup = tokens.slice(start, start + size).map(t => t.word);
        const joined = wordGroup.join(' ');
        const joinedLower = joined.toLowerCase();

        // Filter: stop-words (single token), cities, institutions, tech keywords
        if (size === 1 && STOP_WORDS.has(joinedLower)) continue;
        if (size === 1 && TECH_KEYWORDS.has(joinedLower)) continue;
        if (CITIES_SET.has(joinedLower)) continue;
        if (INSTITUTIONS_SET.has(joinedLower)) continue;

        // Skip if all individual tokens are stop-words or tech keywords
        if (wordGroup.every(w => STOP_WORDS.has(w.toLowerCase()) || TECH_KEYWORDS.has(w.toLowerCase()))) continue;

        results.push({ category: 'name', value: joined });
        for (let k = start; k < start + size; k++) usedTokenIndices.add(k);
      }
    }
  }

  // ── 5. Location ──────────────────────────────────────────────────────────
  // Match city/country strings against the lowercased bio text.
  const lowerBio = bioText.toLowerCase();

  for (const city of cities) {
    const cl = city.toLowerCase();
    if (lowerBio.includes(cl)) {
      // Verify it's a word-boundary match to avoid false positives inside words
      const esc = cl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?<![a-z])${esc}(?![a-z])`, 'i');
      if (re.test(bioText)) {
        results.push({ category: 'location', value: cl });
      }
    }
  }

  // ── 6. Institution ───────────────────────────────────────────────────────
  for (const inst of institutions) {
    const il = inst.toLowerCase();
    if (lowerBio.includes(il)) {
      const esc = il.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?<![a-z])${esc}(?![a-z])`, 'i');
      if (re.test(bioText)) {
        results.push({ category: 'institution', value: il });
      }
    }
  }

  // ── 7. Pet trigger phrases ───────────────────────────────────────────────
  // Extract the noun following: "my dog", "my cat", "my pet", "named", "called"
  const petTriggers = [
    /\bmy\s+dog\s+([A-Za-z]+)/gi,
    /\bmy\s+cat\s+([A-Za-z]+)/gi,
    /\bmy\s+pet\s+([A-Za-z]+)/gi,
    /\bnamed\s+([A-Za-z]+)/gi,
    /\bcalled\s+([A-Za-z]+)/gi,
  ];
  for (const re of petTriggers) {
    while ((m = re.exec(bioText)) !== null) {
      const petName = m[1];
      // Skip if the captured word is a stop-word (e.g. "named my cat ...")
      if (!STOP_WORDS.has(petName.toLowerCase())) {
        results.push({ category: 'pet', value: petName });
      }
    }
  }

  // ── 8. Hobby matching ────────────────────────────────────────────────────
  for (const hobby of hobbies) {
    const hl = hobby.toLowerCase();
    if (lowerBio.includes(hl)) {
      const esc = hl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?<![a-z])${esc}(?![a-z])`, 'i');
      if (re.test(bioText)) {
        results.push({ category: 'hobby', value: hl });
      }
    }
  }

  // ── 9. Phone ─────────────────────────────────────────────────────────────
  const phoneRegex = /(\+?\d[\d\s\-\.\(\)]{6,13}\d)/g;
  while ((m = phoneRegex.exec(bioText)) !== null) {
    results.push({ category: 'phone', value: m[1] });
  }

  // ── 10. Deduplicate ───────────────────────────────────────────────────────
  return deduplicate(results);
}
