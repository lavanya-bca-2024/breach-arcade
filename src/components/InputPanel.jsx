/**
 * InputPanel — Bio and password input with sample personas.
 * Auto-populates the first persona on initial load so visitors see
 * realistic data immediately. Provides a Clear button and a pulsing
 * Analyze button with neon glow.
 */

import { useEffect } from 'react';
import { useAnalysis } from '../hooks/useAnalysis.js';

const PERSONAS = [
  {
    name: 'Over-Sharing College Student',
    bio: `Hi, I'm Emma Wilson, born in 1998 (age 28). I study Computer Science at Stanford University in Palo Alto, California. My dog Buddy is my best friend! I love photography and hiking. Email me at emma.wilson@stanford.edu or call +1 (650) 555-1234.`,
    password: 'Buddy1998!',
  },
  {
    name: 'Startup Founder Bio',
    bio: `I'm Alex Chen, founder & CEO of TechFlow Labs based in San Francisco. Born 1990, graduated from MIT. Passionate about machine learning and rock climbing. Reach me at alex@techflow.io. Named my cat Whiskers.`,
    password: 'WhiskersMIT90',
  },
  {
    name: 'Hardened Security Pro',
    bio: `Security consultant with 15 years experience. Based remotely. Contact via professional channels only.`,
    password: 'kJ9#mP2$vL8@qR4&',
  },
];

export function InputPanel() {
  const { state, dispatch } = useAnalysis();

  // Auto-populate first sample persona on initial load only
  useEffect(() => {
    if (state.bioInput === '' && state.passwordInput === '') {
      dispatch({
        type: 'LOAD_PERSONA',
        payload: { bio: PERSONAS[0].bio, password: PERSONAS[0].password },
      });
    }
    // Run once on mount — intentionally empty dep array
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!state.bioInput.trim() || !state.passwordInput.trim()) {
      alert('Please enter both bio and password');
      return;
    }
    dispatch({ type: 'RUN_ANALYSIS' });
  };

  const loadPersona = (persona) => {
    dispatch({
      type: 'LOAD_PERSONA',
      payload: { bio: persona.bio, password: persona.password },
    });
  };

  const handleClear = () => {
    dispatch({ type: 'SET_BIO', payload: '' });
    dispatch({ type: 'SET_PASSWORD', payload: '' });
  };

  return (
    <div className="bg-arcade-bg border border-arcade-cyan p-6 rounded-lg shadow-lg">
      <h2 className="text-xl font-mono text-arcade-cyan mb-4">
        🔍 Enter Your Data
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="bio-input"
            className="block text-sm font-mono text-arcade-emerald mb-2"
          >
            Bio / Resume Text
          </label>
          <textarea
            id="bio-input"
            aria-label="Bio input"
            className="w-full h-32 bg-gray-900 text-white font-mono text-sm p-3 border border-gray-700 rounded focus:outline-none focus:border-arcade-cyan resize-none"
            placeholder="Paste your bio or resume here..."
            value={state.bioInput}
            onChange={(e) =>
              dispatch({ type: 'SET_BIO', payload: e.target.value })
            }
          />
        </div>

        <div>
          <label
            htmlFor="password-input"
            className="block text-sm font-mono text-arcade-emerald mb-2"
          >
            Password to Test
          </label>
          <input
            type="text"
            id="password-input"
            aria-label="Password input"
            className="w-full bg-gray-900 text-white font-mono text-sm p-3 border border-gray-700 rounded focus:outline-none focus:border-arcade-cyan"
            placeholder="Enter a password to analyze..."
            value={state.passwordInput}
            onChange={(e) =>
              dispatch({ type: 'SET_PASSWORD', payload: e.target.value })
            }
          />
          <p className="text-xs text-yellow-400 mt-1 font-mono">
            ⚠ Do not enter real production passwords
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Pulsing Analyze button */}
          <button
            type="submit"
            disabled={state.status === 'analyzing'}
            className="btn-analyze"
          >
            {state.status === 'analyzing' ? '⚙ Analyzing…' : '⚡ Analyze'}
          </button>

          {/* Clear button */}
          <button
            type="button"
            onClick={handleClear}
            className="px-4 py-2 font-mono text-sm border border-gray-600 text-gray-400 rounded hover:border-arcade-crimson hover:text-arcade-crimson transition"
          >
            ✕ Clear
          </button>

          {/* Sample persona selector */}
          <select
            className="bg-gray-900 text-white font-mono text-sm p-2 border border-gray-700 rounded focus:outline-none focus:border-arcade-cyan"
            onChange={(e) => {
              const idx = parseInt(e.target.value, 10);
              if (!isNaN(idx)) loadPersona(PERSONAS[idx]);
            }}
            value=""
          >
            <option value="">Load Sample Persona…</option>
            {PERSONAS.map((p, i) => (
              <option key={i} value={i}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {state.error && (
          <p className="text-arcade-crimson font-mono text-sm mt-2">
            Error: {state.error}
          </p>
        )}
      </form>
    </div>
  );
}
