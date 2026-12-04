/**
 * ArmorPanel — Safe bio redaction + passphrase generator.
 * Shows color-coded PII category pills inline in the redacted bio preview.
 */

import { useState } from 'react';
import { buildRedactedBio } from '../utils/redaction.js';
import { generatePassphrase } from '../engine/passphraseGenerator.js';
import { useAnalysis } from '../hooks/useAnalysis.js';

// Pill class by PII category (matches index.css)
const PILL_CLASS = {
  email:       'pii-pill pii-pill-email',
  name:        'pii-pill pii-pill-name',
  location:    'pii-pill pii-pill-location',
  phone:       'pii-pill pii-pill-phone',
  institution: 'pii-pill pii-pill-institution',
};

function pillClass(cat) {
  return PILL_CLASS[cat] ?? 'pii-pill pii-pill-default';
}

/**
 * Renders the redacted bio text with inline colored pill badges wherever a
 * placeholder like [NAME], [EMAIL] etc. appears.
 */
function AnnotatedRedactedBio({ text, piiClues }) {
  if (!text) return null;

  // Build a deduplicated ordered list of category labels found in this text
  // so we can render a legend strip at the top.
  const usedCategories = [...new Set(piiClues.map((c) => c.category))];

  // Split the text on placeholder tokens and re-render as JSX with pills
  const tokenRegex = /(\[(?:EMAIL|NAME|BIRTH_YEAR|AGE|LOCATION|INSTITUTION|PET|HOBBY|PHONE|REDACTED)\])/g;

  // Map placeholder text → category for coloring
  const placeholderToCategory = {
    '[EMAIL]':       'email',
    '[NAME]':        'name',
    '[BIRTH_YEAR]':  'default',
    '[AGE]':         'default',
    '[LOCATION]':    'location',
    '[INSTITUTION]': 'institution',
    '[PET]':         'default',
    '[HOBBY]':       'default',
    '[PHONE]':       'phone',
    '[REDACTED]':    'default',
  };

  const parts = text.split(tokenRegex);

  return (
    <>
      {/* Legend strip */}
      {usedCategories.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {usedCategories.map((cat) => (
            <span key={cat} className={pillClass(cat)}>
              {cat}
            </span>
          ))}
        </div>
      )}
      {/* Annotated body */}
      <div className="font-mono text-sm text-gray-200 whitespace-pre-wrap leading-relaxed">
        {parts.map((part, i) => {
          if (tokenRegex.test(part)) {
            // reset lastIndex after test()
          }
          const cat = placeholderToCategory[part];
          if (cat !== undefined) {
            return (
              <span key={i} className={pillClass(cat)}>
                {part}
              </span>
            );
          }
          return part;
        })}
      </div>
    </>
  );
}

export function ArmorPanel() {
  const { state, dispatch } = useAnalysis();
  const [copiedBio, setCopiedBio] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);

  if (state.status !== 'done') return null;

  const redactedBio = buildRedactedBio(state.bioInput, state.piiClues);
  const passphraseResult = generatePassphrase();

  const copyToClipboard = async (text, type) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        if (type === 'bio') {
          setCopiedBio(true);
          setTimeout(() => setCopiedBio(false), 2000);
        } else {
          setCopiedPass(true);
          setTimeout(() => setCopiedPass(false), 2000);
        }
      } else {
        alert('Copy unavailable — please select manually');
      }
    } catch {
      alert('Copy unavailable — please select manually');
    }
  };

  const retestWithArmor = () => {
    dispatch({ type: 'RETEST_WITH_ARMOR', payload: passphraseResult.passphrase });
  };

  return (
    <div className="bg-arcade-bg border border-arcade-emerald p-6 rounded-lg shadow-lg">
      <h2 className="text-xl font-mono text-arcade-emerald mb-4">
        🛡️ Your Digital Armor
      </h2>

      {/* Redacted Bio with annotated pills */}
      <div className="mb-6">
        <h3 className="text-sm font-mono text-arcade-cyan mb-2">
          Redacted Safe Bio
        </h3>
        <div className="bg-gray-900 border border-gray-700 rounded p-4 mb-2">
          <AnnotatedRedactedBio
            text={redactedBio}
            piiClues={state.piiClues}
          />
        </div>
        <button
          onClick={() => copyToClipboard(redactedBio, 'bio')}
          aria-label="Copy redacted bio to clipboard"
          className="px-4 py-2 bg-arcade-cyan text-arcade-bg font-mono font-bold rounded hover:opacity-80 transition"
        >
          {copiedBio ? '✓ Copied!' : '📋 Copy Redacted Bio'}
        </button>
      </div>

      {/* Generated Passphrase */}
      <div className="mb-6">
        <h3 className="text-sm font-mono text-arcade-cyan mb-2">
          High-Entropy Passphrase
        </h3>
        <div className="bg-gray-900 border border-gray-700 rounded p-4 font-mono text-lg text-arcade-emerald font-bold mb-2 neon-green">
          {passphraseResult.passphrase}
        </div>
        <p className="text-xs font-mono text-gray-400 mb-2">
          Entropy: {Math.round(passphraseResult.entropyBits)} bits
        </p>
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={() => copyToClipboard(passphraseResult.passphrase, 'pass')}
            aria-label="Copy passphrase to clipboard"
            className="px-4 py-2 bg-arcade-emerald text-arcade-bg font-mono font-bold rounded hover:opacity-80 transition"
          >
            {copiedPass ? '✓ Copied!' : '📋 Copy Passphrase'}
          </button>
          <button
            onClick={retestWithArmor}
            aria-label="Re-test with generated passphrase"
            className="px-4 py-2 bg-yellow-500 text-arcade-bg font-mono font-bold rounded hover:opacity-80 transition"
          >
            🔄 Re-Test With Armor
          </button>
        </div>
      </div>

      <div className="p-3 bg-gray-900 border border-gray-700 rounded">
        <p className="text-sm font-mono text-arcade-emerald">
          <strong>What Changed:</strong> Your redacted bio removes all PII, and
          your new passphrase uses high-entropy random words instead of
          personal information. Re-test to see the difference!
        </p>
      </div>
    </div>
  );
}
