/**
 * AnalysisContext — Global state for PII + password analysis.
 * Orchestrates the full engine pipeline: extractPII → analyzeEntropy → scorePassword.
 */

import { createContext, useReducer } from 'react';
import { extractPII } from '../engine/piiExtractor.js';
import { analyzeEntropy } from '../engine/entropyAnalyzer.js';
import { scorePassword } from '../engine/personalizedAttack.js';

export const AnalysisContext = createContext(null);

const initialState = {
  bioInput: '',
  passwordInput: '',
  piiClues: [],
  entropyResult: null,
  attackResult: null,
  status: 'idle', // 'idle' | 'analyzing' | 'done' | 'error'
  error: null,
};

function reducer(state, action) {
  switch (action.type) {
    case 'SET_BIO':
      return { ...state, bioInput: action.payload };
    case 'SET_PASSWORD':
      return { ...state, passwordInput: action.payload };
    case 'LOAD_PERSONA':
      return {
        ...state,
        bioInput: action.payload.bio,
        passwordInput: action.payload.password,
      };
    case 'RUN_ANALYSIS':
      return { ...state, status: 'analyzing', error: null };
    case 'ANALYSIS_DONE':
      return {
        ...state,
        status: 'done',
        piiClues: action.payload.piiClues,
        entropyResult: action.payload.entropyResult,
        attackResult: action.payload.attackResult,
        error: null,
      };
    case 'ANALYSIS_ERROR':
      return {
        ...state,
        status: 'error',
        error: action.payload,
        piiClues: [],
        entropyResult: null,
        attackResult: null,
      };
    case 'RETEST_WITH_ARMOR':
      // Re-run analysis with the new password (from ArmorPanel passphrase)
      return {
        ...state,
        passwordInput: action.payload,
        status: 'analyzing',
        error: null,
      };
    default:
      return state;
  }
}

export function AnalysisProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Automatically run analysis when status = 'analyzing'
  if (state.status === 'analyzing') {
    setTimeout(() => {
      try {
        const piiClues = extractPII(state.bioInput);
        const entropyResult = analyzeEntropy(state.passwordInput);
        const attackResult = scorePassword(
          state.passwordInput,
          piiClues,
          entropyResult
        );
        dispatch({
          type: 'ANALYSIS_DONE',
          payload: { piiClues, entropyResult, attackResult },
        });
      } catch (err) {
        dispatch({ type: 'ANALYSIS_ERROR', payload: err.message });
      }
    }, 0);
  }

  return (
    <AnalysisContext.Provider value={{ state, dispatch }}>
      {children}
    </AnalysisContext.Provider>
  );
}
