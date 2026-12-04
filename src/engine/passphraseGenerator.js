/**
 * High-Entropy Passphrase Generator
 * Uses cryptographic randomness to select words from wordlist.js.
 * Verifies entropy ≥ 60 bits via analyzeEntropy, adding words until threshold met.
 */

import wordlist from '../data/wordlist.js';
import { analyzeEntropy } from './entropyAnalyzer.js';

// Available separators
const SEPARATORS = ['-', '.', '_'];

/**
 * Cryptographically random integer in [0, max).
 * Falls back to Math.random with a warning if Web Crypto is unavailable.
 */
function secureRandInt(max) {
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] % max;
  }
  // Fallback
  console.warn('[passphraseGenerator] Web Crypto unavailable; using Math.random fallback');
  return Math.floor(Math.random() * max);
}

/**
 * Generate a high-entropy passphrase from the wordlist.
 *
 * @returns {{ passphrase: string, entropyBits: number }}
 */
export function generatePassphrase() {
  const separator = SEPARATORS[secureRandInt(SEPARATORS.length)];
  let words = [];

  // Start with 7 words (~69.8 bits @ wordlist size)
  for (let i = 0; i < 7; i++) {
    words.push(wordlist[secureRandInt(wordlist.length)]);
  }

  let result = words.join(separator);
  let analysis = analyzeEntropy(result);

  // If not enough entropy, keep adding words until ≥ 60 bits
  while (analysis.penalized_bits < 60 && words.length < 20) {
    words.push(wordlist[secureRandInt(wordlist.length)]);
    result = words.join(separator);
    analysis = analyzeEntropy(result);
  }

  return { passphrase: result, entropyBits: analysis.penalized_bits };
}
