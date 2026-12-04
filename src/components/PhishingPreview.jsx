/**
 * PhishingPreview — Spear-phishing email simulation display.
 */

import { buildPhishingEmail } from '../utils/phishingTemplate.js';
import { useAnalysis } from '../hooks/useAnalysis.js';

export function PhishingPreview() {
  const { state } = useAnalysis();

  if (state.status !== 'done') return null;

  const email = buildPhishingEmail(state.piiClues);

  return (
    <div className="bg-arcade-bg border border-arcade-cyan p-6 rounded-lg shadow-lg">
      <h2 className="text-xl font-mono text-arcade-cyan mb-4">
        📧 Spear-Phishing Simulation
      </h2>
      <div className="bg-gray-900 border border-gray-700 rounded p-4 font-mono text-sm space-y-3">
        <div className="text-yellow-400 text-xs font-bold mb-2">
          ⚠ SIMULATED — Not a Real Email
        </div>
        <div>
          <span className="text-gray-400">From:</span>{' '}
          <span className="text-white">{email.from}</span>
        </div>
        <div>
          <span className="text-gray-400">Subject:</span>{' '}
          <span className="text-white font-semibold">{email.subject}</span>
        </div>
        <hr className="border-gray-700" />
        <div className="text-gray-200 whitespace-pre-wrap leading-relaxed">
          {highlightClues(email.body, email.highlightedClues)}
        </div>
        {email.isGeneric && (
          <p className="text-yellow-400 text-xs mt-4">
            Note: Generic template used (insufficient PII for personalization)
          </p>
        )}
      </div>
      <div className="mt-4 p-3 bg-gray-900 border border-gray-700 rounded">
        <p className="text-sm font-mono text-arcade-emerald">
          <strong>Why This Works:</strong> Attackers use your publicly shared
          information to craft convincing, personalized emails that bypass
          skepticism. Names, institutions, locations, and hobbies create a false
          sense of legitimacy.
        </p>
      </div>
    </div>
  );
}

/**
 * Highlight PII clue values in the email body.
 */
function highlightClues(body, clues) {
  if (!Array.isArray(clues) || clues.length === 0) return body;

  // Sort clues by start position descending to avoid index shifting
  const sorted = [...clues].sort((a, b) => b.start - a.start);

  let result = body;
  for (const clue of sorted) {
    const before = result.slice(0, clue.start);
    const match = result.slice(clue.start, clue.end);
    const after = result.slice(clue.end);
    result =
      before +
      `<span class="phish-clue">${match}</span>` +
      after;
  }

  return <span dangerouslySetInnerHTML={{ __html: result }} />;
}
