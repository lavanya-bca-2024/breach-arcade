/**
 * Spear-Phishing Email Template Generator
 * Builds a realistic-looking, clearly labelled fake spear-phishing email
 * from extracted PII clues.
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function pluck(clues, category) {
  const found = clues.find((c) => c.category === category);
  return found ? found.value : null;
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function highlightSpans(body, clueValues) {
  const spans = [];
  for (const val of clueValues) {
    const escaped = val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    let match;
    while ((match = regex.exec(body)) !== null) {
      spans.push({ start: match.index, end: match.index + match[0].length, value: val });
    }
  }
  return spans;
}

// ---------------------------------------------------------------------------
// Generic template fallback
// ---------------------------------------------------------------------------

function genericTemplate() {
  const from = 'security-alert@accounts-verify.com';
  const subject = 'Urgent: Your Account Requires Immediate Verification';
  const body = `Dear Account Holder,

We have detected unusual activity associated with your account. To prevent unauthorized access, 
you must verify your identity within 24 hours.

Please click the link below to confirm your account details:

https://accounts-verify.com/confirm?token=a9f2c8d1

Failure to verify will result in temporary account suspension.

Security Operations Team
Accounts Verification Center`;

  return { from, subject, body, highlightedClues: {}, isGeneric: true };
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Build a simulated spear-phishing email from PII clues.
 *
 * @param {Array<{category: string, value: string}>} piiClues
 * @returns {{
 *   from: string,
 *   subject: string,
 *   body: string,
 *   highlightedClues: Array<{start: number, end: number, value: string}>,
 *   isGeneric: boolean
 * }}
 */
export function buildPhishingEmail(piiClues) {
  if (!Array.isArray(piiClues) || piiClues.length === 0) {
    return genericTemplate();
  }

  const name = pluck(piiClues, 'name');
  const email = pluck(piiClues, 'email');
  const institution = pluck(piiClues, 'institution');
  const location = pluck(piiClues, 'location');
  const hobby = pluck(piiClues, 'hobby');
  const birthYear = pluck(piiClues, 'birth_year');

  // Need at least 2 distinct named-entity clues (name or employer/institution)
  const namedEntities = [name, institution].filter(Boolean);
  if (namedEntities.length < 2) {
    return genericTemplate();
  }

  const firstName = capitalize(name ? name.split(' ')[0] : 'User');
  const orgName = capitalize(institution || 'your organization');
  const domainSuffix = institution
    ? institution.replace(/\s+/g, '').toLowerCase().slice(0, 10) + '.edu'
    : 'institution.edu';
  const fromAddress = `it-security@${domainSuffix}`;

  const locationLine = location
    ? `\nOur records indicate your account is primarily accessed from ${capitalize(location)}.`
    : '';
  const hobbyLine = hobby
    ? `\nWe noticed your interest in ${hobby} has led to several recent activity spikes on your profile.`
    : '';
  const yearLine = birthYear
    ? `\nFor verification, please confirm your birth year (${birthYear}) on our secure portal.`
    : '';

  const subject = `[Action Required] ${orgName} IT Security — Account Verification for ${firstName}`;

  const body = `Dear ${firstName},

This is an automated notice from ${orgName} IT Security Operations.${locationLine}${hobbyLine}

We have flagged your account for mandatory two-factor re-enrollment following a recent security audit.
To avoid service interruption, please verify your credentials by clicking the link below:

https://accounts.${domainSuffix}/verify?user=${encodeURIComponent(name || firstName)}&ref=AUDIT-2026
${yearLine}
If you believe you received this message in error, contact helpdesk@${domainSuffix}.

This link expires in 48 hours.

Regards,
${orgName} IT Security Team`;

  const highlightedClueValues = [name, institution, location, hobby, birthYear, email]
    .filter(Boolean);

  const highlightedClues = highlightSpans(body, highlightedClueValues);

  return { from: fromAddress, subject, body, highlightedClues, isGeneric: false };
}
