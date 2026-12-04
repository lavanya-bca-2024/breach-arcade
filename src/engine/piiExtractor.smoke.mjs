import { extractPII } from './piiExtractor.js';

const bio = `Hi, I'm Jane Smith, born in 1985 (age 38 years old).
I studied at Harvard University in Boston and work as a developer.
My dog Fluffy is my best friend. Email me at jane.smith@gmail.com or call +1 (555) 123-4567.
I love hiking and photography. Named my cat Whiskers.`;

const clues = extractPII(bio);
console.log(JSON.stringify(clues, null, 2));

// Empty string test
const empty = extractPII('');
console.log('\nEmpty result:', JSON.stringify(empty));

// Deduplication test
const bio2 = 'jane.smith@gmail.com jane.smith@gmail.com';
const dup = extractPII(bio2);
const emailCount = dup.filter(c => c.category === 'email').length;
console.log('\nDedup email count (expect 1):', emailCount);

// Category coverage check
const cats = new Set(clues.map(c => c.category));
console.log('\nCategories found:', [...cats].sort().join(', '));
