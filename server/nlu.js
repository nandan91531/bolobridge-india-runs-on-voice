import { getLanguage } from '../shared/languages.js';

const FILLER_REGEX = /\b(umm+|uhh+|err+|ahh+|hmm+|actually|basically|like|matlab|woh|toh|haan\s+ji)\b/gi;

const SPOKEN_NUMBER_WORDS = {
  zero: '0',
  ek: '1',
  one: '1',
  do: '2',
  two: '2',
  teen: '3',
  three: '3',
  char: '4',
  chaar: '4',
  four: '4',
  paanch: '5',
  panch: '5',
  five: '5',
  chhe: '6',
  che: '6',
  six: '6',
  saat: '7',
  seven: '7',
  aath: '8',
  eight: '8',
  nau: '9',
  nine: '9',
  das: '10',
  ten: '10'
};

/**
 * Clean traffic-noise artifacts, filler words, and duplicate consecutive words
 * while preserving critical delivery tokens (gates, flats, towers, OTPs).
 */
export function cleanTranscript(rawText = '') {
  if (!rawText || typeof rawText !== 'string') return '';

  let cleaned = rawText
    .replace(/\s+/g, ' ')
    .trim();

  // Remove filler interjections only when sentence has meaningful content beyond them
  const withoutFillers = cleaned
    .replace(FILLER_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b(\w+)(\s+\1\b)+/gi, '$1') // collapse stuttered duplicate words ("gate gate 2" -> "gate 2")
    .trim();

  if (withoutFillers.length >= 2) {
    cleaned = withoutFillers;
  }

  // Normalize spoken single-digit words right after gate/flat/tower/otp keywords
  cleaned = cleaned.replace(
    /\b(gate|flat|apt|apartment|room|floor|tower|block|otp|pin|number|no\.?)\s+(zero|ek|one|do|two|teen|three|char|chaar|four|paanch|panch|five|chhe|che|six|saat|seven|aath|eight|nau|nine|das|ten)\b/gi,
    (_, keyword, word) => `${keyword} ${SPOKEN_NUMBER_WORDS[word.toLowerCase()] ?? word}`
  );

  return cleaned.trim();
}

/**
 * Extract structured critical delivery details so they can be verified,
 * locked during translation, and pinned to the top context bar.
 */
export function extractEntities(text = '') {
  const entities = {
    gates: [],
    flats: [],
    towers: [],
    floors: [],
    otps: [],
    landmarks: []
  };

  if (!text) return entities;

  const pushUnique = (arr, value) => {
    const normalized = value.replace(/\s+/g, ' ').trim();
    if (normalized && !arr.some((item) => item.toLowerCase() === normalized.toLowerCase())) {
      arr.push(normalized);
    }
  };

  // Gates (English, Hinglish, and regional scripts) - require a modifier or gate number/letter
  const gatePatterns = [
    /\b(?:main|back|front|side|north|south|east|west|service|entry|exit|mukhya|piche|wrong|galat)\s+gate(?:\s*(?:no\.?|number|#)?\s*(?:\d{1,3}[a-z]?|[A-Z]))?\b/gi,
    /\bgate\s*(?:no\.?|number|#)?\s*(?:\d{1,3}[a-z]?|[A-Z])\b/gi,
    /(?:मुख्य|मेन|बैक|पीछे|गलत)\s*गेट(?:\s*(?:नंबर)?\s*[0-9a-zA-Z]{1,4})?|गेट\s*(?:नंबर)?\s*[0-9]{1,3}[a-zA-Z]?/g,
    /(?:ಮುಖ್ಯ|ಮೇನ್|ಬ್ಯಾಕ್|ತಪ್ಪು)\s*ಗೇಟ್(?:\s*[0-9a-zA-Z]{1,4})?|ಗೇಟ್\s*[0-9]{1,3}[a-zA-Z]?/g,
    /(?:மெயின்|பேக்)\s*கேட்(?:\s*[0-9a-zA-Z]{1,4})?|கேட்\s*[0-9]{1,3}[a-zA-Z]?/g,
    /(?:మెయిన్|బ్యాక్)\s*గేట్(?:\s*[0-9a-zA-Z]{1,4})?|గేట్\s*[0-9]{1,3}[a-zA-Z]?/g,
    /(?:മെയിൻ|ബാക്ക്)\s*ഗേറ്റ്(?:\s*[0-9a-zA-Z]{1,4})?|ഗേറ്റ്\s*[0-9]{1,3}[a-zA-Z]?/g
  ];

  for (const re of gatePatterns) {
    for (const match of text.matchAll(re)) {
      const val = match[0].trim();
      if (val.length >= 3) pushUnique(entities.gates, val);
    }
  }

  // Flats / Apartments / Rooms
  const flatPatterns = [
    /\b(?:flat|apt|apartment|house|door|room|villa)\s*(?:no\.?|number|#)?\s*[a-zA-Z]?[- ]?\d{1,4}[a-zA-Z]?\b/gi,
    /(?:फ्लैट|ಫ಼್ಲ್ಯಾಟ್|ಫ್ಲಾಟ್|ஃபிளாட்|ఫ్లాట్|ഫ്ലാറ്റ്)\s*(?:नंबर)?\s*[a-zA-Z0-9-]{1,6}/g
  ];
  for (const re of flatPatterns) {
    for (const match of text.matchAll(re)) {
      pushUnique(entities.flats, match[0]);
    }
  }

  // Towers / Blocks / Wings
  const towerPatterns = [
    /\b(?:tower|block|wing|phase|building)\s*(?:no\.?)?\s*[a-zA-Z0-9]{1,3}\b/gi,
    /\b[A-Z]-?(?:block|tower|wing)\b/gi,
    /(?:ब्लॉक|टावर|ಬ್ಲಾಕ್|ಟವರ್|பிளாக்|டவர்|బ్లాక్|టవర్|ബ്ലോക്ക്|ടവർ)\s*[a-zA-Z0-9]{1,3}/g
  ];
  for (const re of towerPatterns) {
    for (const match of text.matchAll(re)) {
      pushUnique(entities.towers, match[0]);
    }
  }

  // Floors
  const floorPatterns = [
    /\b(?:ground|first|second|third|fourth|fifth|top|\d{1,2}(?:st|nd|rd|th)?)\s+floor\b/gi
  ];
  for (const re of floorPatterns) {
    for (const match of text.matchAll(re)) {
      pushUnique(entities.floors, match[0]);
    }
  }

  // OTPs (4 or 6 digit codes, especially near OTP/PIN/code keywords)
  const explicitOtp = text.matchAll(/\b(?:otp|pin|code|ओटीपी)\s*(?:is|hai|ಹೇ|आहे|:|-)?\s*(\d{4,6})\b/gi);
  for (const match of explicitOtp) {
    pushUnique(entities.otps, `OTP ${match[1]}`);
  }
  if (entities.otps.length === 0 && /\botp\b|ओटीपी/i.test(text)) {
    const bareDigits = text.match(/\b\d{4,6}\b/);
    if (bareDigits) pushUnique(entities.otps, `OTP ${bareDigits[0]}`);
  }

  // Common delivery landmarks
  const landmarkWords = [
    'security',
    'security cabin',
    'guard',
    'reception',
    'lobby',
    'lift',
    'elevator',
    'parking',
    'clubhouse',
    'basement'
  ];
  const lower = text.toLowerCase();
  for (const lm of landmarkWords) {
    if (lower.includes(lm)) {
      pushUnique(entities.landmarks, lm);
    }
  }

  return entities;
}

/**
 * Evaluate whether speech clarity/confidence/noise warrants asking the speaker
 * to repeat or confirm before sending a potentially wrong translation.
 */
export function evaluateClarity({
  rawText = '',
  cleanedText = '',
  confidence = 0.9,
  noiseLevel = 'quiet',
  entities = null,
  sourceLang = 'en',
  forceConfirm = false
}) {
  const ent = entities || extractEntities(cleanedText);
  const langMeta = getLanguage(sourceLang);
  const hasCriticalEntity =
    ent.gates.length > 0 || ent.flats.length > 0 || ent.otps.length > 0 || ent.towers.length > 0;

  const hasAmbiguousNumber =
    /\b\d+\s*(?:ya|or|athava|\/)\s*\d+\b/i.test(cleanedText) ||
    /\b(?:gate|flat|otp)\s*\?$/i.test(cleanedText);

  const shortOtpWarning = /\botp\b/i.test(cleanedText) && /\b\d{1,3}\b/.test(cleanedText) && ent.otps.length === 0;

  if (cleanedText.length < 2) {
    return {
      needsConfirmation: true,
      severity: 'repeat',
      reason: 'Could not catch clear speech over background noise.',
      promptLocal: langMeta.uiLabels.repeatPlease,
      promptEn: 'Speech was too brief or drowned by noise. Please repeat.',
      hasCriticalEntity
    };
  }

  if (forceConfirm || hasAmbiguousNumber || shortOtpWarning) {
    const reason = shortOtpWarning
      ? 'OTP looks incomplete (expected 4 digits).'
      : hasAmbiguousNumber
        ? 'Detected multiple or ambiguous numbers (e.g. 3 vs 13).'
        : 'Loud traffic noise detected while capturing gate/number details.';

    return {
      needsConfirmation: true,
      severity: 'confirm',
      reason,
      promptLocal: langMeta.uiLabels.confirmBeforeSend,
      promptEn: `${reason} Please confirm or speak again.`,
      hasCriticalEntity
    };
  }

  // Stricter threshold when critical numbers (gate/flat/OTP) or loud traffic noise exist
  const threshold = noiseLevel === 'loud' ? (hasCriticalEntity ? 0.82 : 0.72) : hasCriticalEntity ? 0.75 : 0.65;

  if (typeof confidence === 'number' && confidence < threshold) {
    return {
      needsConfirmation: true,
      severity: 'confirm',
      reason: `Low voice confidence (${Math.round(confidence * 100)}%) in ${noiseLevel} environment.`,
      promptLocal: langMeta.uiLabels.confirmBeforeSend,
      promptEn: `Background noise (${noiseLevel}) lowered clarity. Verify the transcript before sending.`,
      hasCriticalEntity
    };
  }

  return {
    needsConfirmation: false,
    severity: 'clear',
    reason: null,
    promptLocal: null,
    promptEn: null,
    hasCriticalEntity
  };
}

export function flattenEntities(entities) {
  if (!entities) return [];
  return [
    ...entities.gates.map((v) => ({ type: 'gate', label: v })),
    ...entities.towers.map((v) => ({ type: 'tower', label: v })),
    ...entities.flats.map((v) => ({ type: 'flat', label: v })),
    ...entities.floors.map((v) => ({ type: 'floor', label: v })),
    ...entities.otps.map((v) => ({ type: 'otp', label: v })),
    ...entities.landmarks.map((v) => ({ type: 'landmark', label: v }))
  ];
}
