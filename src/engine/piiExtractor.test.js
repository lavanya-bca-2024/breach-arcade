/**
 * Unit + property-based tests for piiExtractor.js
 *
 * Run with: npm test
 * PBT via fast-check (already a devDependency).
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { extractPII } from './piiExtractor.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const categories = (clues) => [...new Set(clues.map((c) => c.category))].sort();
const values = (clues, cat) => clues.filter((c) => c.category === cat).map((c) => c.value);

// ---------------------------------------------------------------------------
// 1. Basic contract
// ---------------------------------------------------------------------------
describe('extractPII — basic contract', () => {
  it('returns an empty array for an empty string', () => {
    expect(extractPII('')).toEqual([]);
  });

  it('returns an empty array for whitespace-only input', () => {
    expect(extractPII('   \n\t  ')).toEqual([]);
  });

  it('returns an array of objects with category and value keys', () => {
    const clues = extractPII('Email me at alice@example.com');
    expect(Array.isArray(clues)).toBe(true);
    for (const c of clues) {
      expect(c).toHaveProperty('category');
      expect(c).toHaveProperty('value');
    }
  });
});

// ---------------------------------------------------------------------------
// 2. Email extraction
// ---------------------------------------------------------------------------
describe('extractPII — email', () => {
  it('extracts a plain email address', () => {
    const clues = extractPII('Contact me at jane.smith@gmail.com');
    expect(values(clues, 'email')).toContain('jane.smith@gmail.com');
  });

  it('deduplicates the same email appearing twice', () => {
    const clues = extractPII('jane@ex.com and jane@ex.com again');
    expect(values(clues, 'email').length).toBe(1);
  });

  it('does not extract a malformed string without @', () => {
    const clues = extractPII('no-at-sign here');
    expect(values(clues, 'email')).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// 3. Birth year / age extraction
// ---------------------------------------------------------------------------
describe('extractPII — birth year & age', () => {
  it('extracts a 4-digit birth year in range 1920–2010', () => {
    const clues = extractPII('I was born in 1987.');
    expect(values(clues, 'birth_year')).toContain('1987');
  });

  it('does not extract a year before 1920', () => {
    const clues = extractPII('Year 1899 was long ago.');
    expect(values(clues, 'birth_year')).toHaveLength(0);
  });

  it('extracts "X years old" age phrase', () => {
    const clues = extractPII('She is 29 years old.');
    expect(values(clues, 'age')).toContain('29');
  });

  it('extracts "age X" phrase', () => {
    const clues = extractPII('He is age 42.');
    expect(values(clues, 'age')).toContain('42');
  });
});

// ---------------------------------------------------------------------------
// 4. Name extraction & stop-word filtering
// ---------------------------------------------------------------------------
describe('extractPII — name extraction', () => {
  it('extracts a title-case two-word name', () => {
    const clues = extractPII("My name is Alice Johnson.");
    expect(values(clues, 'name')).toContain('alice johnson');
  });

  it('does not extract a single-token stop-word as a name', () => {
    // "Hi" is now in the extended stop-word list
    const clues = extractPII('Hi, how are you?');
    expect(values(clues, 'name')).not.toContain('hi');
  });

  // Spot-check a sample of the newly added stop-words
  const newStopWords = [
    'Hello', 'Hey', 'Dear', 'Email', 'Named', 'Called',
    'Love', 'Like', 'Enjoy', 'Use', 'Get', 'Come', 'See',
    'Think', 'Make', 'Take', 'Want', 'Work', 'Tell', 'Feel',
    'Try', 'Keep', 'Begin', 'Run', 'Move', 'Write', 'Set',
    'Learn', 'Change', 'Lead', 'Watch', 'Stop', 'Create',
    'Build', 'Stay', 'Raise', 'Pass', 'Currently',
  ];

  for (const word of newStopWords) {
    it(`"${word}" at sentence start is not extracted as a name`, () => {
      // Sentence constructed so the word is title-cased and stands alone
      const clues = extractPII(`${word} something ordinary here.`);
      expect(values(clues, 'name')).not.toContain(word.toLowerCase());
    });
  }

  it('still extracts a real name after a new stop-word sentence start', () => {
    const clues = extractPII('Hello, my name is Maria Garcia. I enjoy coding.');
    expect(values(clues, 'name')).toContain('maria garcia');
  });

  it('does not extract a word group where every token is a stop-word', () => {
    // Both "Get" and "Go" are stop-words
    const clues = extractPII('Get Go somewhere nice.');
    const names = values(clues, 'name');
    expect(names).not.toContain('get go');
    expect(names).not.toContain('get');
    expect(names).not.toContain('go');
  });

  // Tech keywords / resume section headers must not appear as names
  const techKeywords = [
    'Java', 'Python', 'JavaScript', 'HTML', 'CSS', 'SQL',
    'BCA', 'CGPA', 'Skills', 'Projects', 'Education',
    'Awards', 'Certifications',
  ];
  for (const kw of techKeywords) {
    it(`"${kw}" is not extracted as a name`, () => {
      const clues = extractPII(`${kw} is listed in the resume.`);
      expect(values(clues, 'name')).not.toContain(kw.toLowerCase());
    });
  }

  it('still extracts a real person name when tech keywords are also present', () => {
    // Use lowercase separators so tech keywords don't merge into the same
    // title-case run as the person name (the tokeniser works on runs of
    // consecutive title-case words).
    const clues = extractPII('skills: java, python. my colleague is Alice Chen (alice@example.com)');
    const names = values(clues, 'name');
    expect(names).not.toContain('java');
    expect(names).not.toContain('python');
    expect(names).not.toContain('skills');
    expect(names).toContain('alice chen');
  });
});

// ---------------------------------------------------------------------------
// 5. Pet extraction
// ---------------------------------------------------------------------------
describe('extractPII — pet', () => {
  it('extracts a pet name from "my dog X"', () => {
    const clues = extractPII('My dog Buddy is great.');
    expect(values(clues, 'pet')).toContain('buddy');
  });

  it('extracts a pet name from "named X"', () => {
    const clues = extractPII('I have a cat named Whiskers.');
    expect(values(clues, 'pet')).toContain('whiskers');
  });

  it('does not emit a pet entry when the word after "named" is a stop-word', () => {
    // "called" is a new stop-word; "named my" — "my" is a stop-word
    const clues = extractPII('I named my project.');
    expect(values(clues, 'pet')).not.toContain('my');
  });
});

// ---------------------------------------------------------------------------
// 6. Phone extraction
// ---------------------------------------------------------------------------
describe('extractPII — phone', () => {
  it('extracts a formatted US phone number', () => {
    const clues = extractPII('Call me at +1 (555) 123-4567.');
    expect(values(clues, 'phone').length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// 7. Deduplication
// ---------------------------------------------------------------------------
describe('extractPII — deduplication', () => {
  it('deduplicates identical email addresses case-insensitively', () => {
    // The deduplication contract: same category+value key appears at most once
    const clues = extractPII('bob@test.com and bob@test.com');
    const emails = values(clues, 'email');
    expect(emails.filter((v) => v === 'bob@test.com').length).toBe(1);
  });

  it('no two items share the same category:value pair', () => {
    // General contract: deduplicate(results) produces no duplicates regardless of input
    const clues = extractPII(
      'Jane Smith was born in 1990. Jane Smith graduated in 1990.',
    );
    const keys = clues.map((c) => `${c.category}:${c.value}`);
    expect(keys.length).toBe(new Set(keys).size);
  });
});

// ---------------------------------------------------------------------------
// 8. Property-based tests (fast-check)
// ---------------------------------------------------------------------------
describe('extractPII — property-based tests', () => {
  it('always returns an array', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        expect(Array.isArray(extractPII(s))).toBe(true);
      }),
      { numRuns: 200 },
    );
  });

  it('every result item has a non-empty string category and value', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        for (const c of extractPII(s)) {
          expect(typeof c.category).toBe('string');
          expect(c.category.length).toBeGreaterThan(0);
          expect(typeof c.value).toBe('string');
          expect(c.value.length).toBeGreaterThan(0);
        }
      }),
      { numRuns: 200 },
    );
  });

  it('no duplicate category:value pairs are returned', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const clues = extractPII(s);
        const keys = clues.map((c) => `${c.category}:${c.value}`);
        expect(keys.length).toBe(new Set(keys).size);
      }),
      { numRuns: 200 },
    );
  });

  it('all extracted emails contain "@"', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        for (const v of values(extractPII(s), 'email')) {
          expect(v).toContain('@');
        }
      }),
      { numRuns: 200 },
    );
  });

  it('all extracted birth years are numeric strings in [1920, 2010]', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        for (const v of values(extractPII(s), 'birth_year')) {
          const y = parseInt(v, 10);
          expect(y).toBeGreaterThanOrEqual(1920);
          expect(y).toBeLessThanOrEqual(2010);
        }
      }),
      { numRuns: 200 },
    );
  });

  it('extracting the same string twice gives the same result', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        expect(extractPII(s)).toEqual(extractPII(s));
      }),
      { numRuns: 200 },
    );
  });
});

// ---------------------------------------------------------------------------
// 9. Tech-keyword filtering
// ---------------------------------------------------------------------------
describe('extractPII — tech-keyword filtering', () => {
  it('does not extract a single tech keyword as a name', () => {
    const clues = extractPII('React is a popular library.');
    expect(values(clues, 'name')).not.toContain('react');
  });

  it('does not extract a programming language name as a name', () => {
    const clues = extractPII('Python is my favourite language.');
    expect(values(clues, 'name')).not.toContain('python');
  });

  it('does not extract a word group where every token is a tech keyword', () => {
    const clues = extractPII('React Angular Vue are all frameworks.');
    const names = values(clues, 'name');
    expect(names).not.toContain('react angular');
    expect(names).not.toContain('react angular vue');
    expect(names).not.toContain('react');
    expect(names).not.toContain('angular');
    expect(names).not.toContain('vue');
  });

  it('still extracts a real name adjacent to tech keywords', () => {
    // "Alice Smith" should survive even though the sentence contains "Python"
    const clues = extractPII('Alice Smith uses Python and Docker daily.');
    expect(values(clues, 'name')).toContain('alice smith');
  });

  it('does not emit resume section headings as names', () => {
    const clues = extractPII('Skills: Python, React. Education: MIT.');
    const names = values(clues, 'name');
    expect(names).not.toContain('skills');
    expect(names).not.toContain('education');
  });

  it('property: no tech keyword appears as a name in extracted results', () => {
    const techWords = ['Java', 'Python', 'React', 'Docker', 'Kubernetes',
                       'Sql', 'Aws', 'Git', 'Skills', 'Education'];
    for (const kw of techWords) {
      const clues = extractPII(`${kw} is listed on the resume.`);
      expect(values(clues, 'name')).not.toContain(kw.toLowerCase());
    }
  });
});

// ---------------------------------------------------------------------------
// 10. Full-bio integration smoke test
// ---------------------------------------------------------------------------
describe('extractPII — full bio integration', () => {
  const bio = `Hi, I'm Jane Smith, born in 1985 (age 38 years old).
I studied at Harvard University in Boston and work as a developer.
My dog Fluffy is my best friend. Email me at jane.smith@gmail.com or call +1 (555) 123-4567.
I love hiking and photography. Named my cat Whiskers.`;

  it('extracts expected categories from a realistic bio', () => {
    const clues = extractPII(bio);
    const cats = categories(clues);
    expect(cats).toContain('email');
    expect(cats).toContain('birth_year');
    expect(cats).toContain('age');
    expect(cats).toContain('name');
    expect(cats).toContain('pet');
    expect(cats).toContain('phone');
  });

  it('extracts Jane Smith as a name', () => {
    const clues = extractPII(bio);
    expect(values(clues, 'name')).toContain('jane smith');
  });

  it('does not emit "Hi" as a name', () => {
    const clues = extractPII(bio);
    expect(values(clues, 'name')).not.toContain('hi');
  });

  it('does not emit "Love" as a name', () => {
    const clues = extractPII(bio);
    expect(values(clues, 'name')).not.toContain('love');
  });
});
