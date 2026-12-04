/**
 * PII Redaction Utility
 * Replaces extracted PII clue values with category-labelled placeholders.
 * Idempotent: applying redaction twice yields the same result as once.
 */

// Category → placeholder label
const PLACEHOLDER_MAP = {
  email: '[EMAIL]',
  birth_year: '[BIRTH_YEAR]',
  age: '[AGE]',
  name: '[NAME]',
  location: '[LOCATION]',
  institution: '[INSTITUTION]',
  pet: '[PET]',
  hobby: '[HOBBY]',
  phone: '[PHONE]',
};

/**
 * Build a redacted version of the bio by replacing PII clue values with placeholders.
 *
 * @param {string} bioInput
 * @param {Array<{category: string, value: string}>} piiClues
 * @returns {string} redacted bio
 */
export function buildRedactedBio(bioInput, piiClues) {
  if (typeof bioInput !== 'string' || bioInput.trim() === '') return '';
  if (!Array.isArray(piiClues) || piiClues.length === 0) return bioInput;

  let redacted = bioInput;

  // Sort clues by value length descending to handle longest matches first
  const sorted = [...piiClues].sort((a, b) => b.value.length - a.value.length);

  for (const clue of sorted) {
    const placeholder = PLACEHOLDER_MAP[clue.category] || '[REDACTED]';
    // Case-insensitive global replacement
    // Escape special regex chars in the clue value
    const escaped = clue.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    redacted = redacted.replace(regex, placeholder);
  }

  return redacted;
}
