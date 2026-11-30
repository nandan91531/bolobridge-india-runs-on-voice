import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { cleanTranscript, extractEntities, evaluateClarity } from '../server/nlu.js';
import { processAndTranslate } from '../server/translator.js';
import { createAppServer } from '../server/index.js';
import { LANGUAGES } from '../shared/languages.js';
import { RIDER_SHORTCUTS } from '../shared/shortcuts.js';

describe('Language Registry & Shortcuts', () => {
  it('supports all 6 required Indian languages', () => {
    const codes = LANGUAGES.map((l) => l.code);
    for (const req of ['hi', 'kn', 'ta', 'te', 'ml', 'en']) {
      assert.ok(codes.includes(req), `Missing language ${req}`);
    }
  });

  it('includes all 8 rider shortcuts across all 6 languages', () => {
    assert.equal(RIDER_SHORTCUTS.length, 8);
    for (const sc of RIDER_SHORTCUTS) {
      for (const code of ['hi', 'kn', 'ta', 'te', 'ml', 'en']) {
        assert.ok(sc.translations[code]?.text, `Missing ${code} text for ${sc.id}`);
        assert.ok(sc.translations[code]?.roman, `Missing ${code} roman for ${sc.id}`);
      }
    }
  });
});

describe('NLU Cleanup, Entity Extraction & Noise Confirmation', () => {
  it('cleans traffic fillers and normalizes spoken gate numbers', () => {
    const cleaned = cleanTranscript('umm actually main gate do par hoon');
    assert.equal(cleaned.includes('umm'), false);
    assert.ok(cleaned.includes('gate 2'));
  });

  it('extracts gate, tower, flat, and OTP entities', () => {
    const entities = extractEntities('Come to Back Gate, Tower B, Flat 304, OTP 4829');
    assert.ok(entities.gates.some((g) => /back gate/i.test(g)));
    assert.ok(entities.towers.some((t) => /tower b/i.test(t)));
    assert.ok(entities.flats.some((f) => /flat 304/i.test(f)));
    assert.ok(entities.otps.includes('OTP 4829'));
  });

  it('triggers confirmation when confidence is low in loud traffic noise', () => {
    const clarity = evaluateClarity({
      cleanedText: 'Gate 3',
      confidence: 0.55,
      noiseLevel: 'loud',
      sourceLang: 'hi'
    });
    assert.equal(clarity.needsConfirmation, true);
    assert.equal(clarity.hasCriticalEntity, true);
  });

  it('triggers confirmation for ambiguous gate numbers', () => {
    const clarity = evaluateClarity({
      cleanedText: 'Gate 3 ya 13 pe aana hai?',
      confidence: 0.9,
      noiseLevel: 'moderate',
      sourceLang: 'hi'
    });
    assert.equal(clarity.needsConfirmation, true);
  });
});

describe('Offline & Shortcut Translation Pipeline', () => {
  before(() => {
    process.env.BOLOBRIDGE_OFFLINE_ONLY = '1';
  });

  after(() => {
    delete process.env.BOLOBRIDGE_OFFLINE_ONLY;
  });

  it('translates Hindi rider query to Kannada offline cleanly', async () => {
    const res = await processAndTranslate({
      rawText: 'Main gate par hoon, aap kahan hain?',
      sourceLang: 'hi',
      targetLang: 'kn',
      confidence: 0.94,
      noiseLevel: 'moderate'
    });
    assert.equal(res.clarity.needsConfirmation, false);
    assert.ok(res.translatedText.includes('ಗೇಟ್'));
    assert.ok(res.translatedRoman.length > 5);
  });

  it('matches one-tap shortcuts accurately across all target languages', async () => {
    const res = await processAndTranslate({
      rawText: 'मैं बाहर आ गया हूँ।',
      sourceLang: 'hi',
      targetLang: 'ta',
      confidence: 1.0,
      skipConfirm: true
    });
    assert.equal(res.matchedShortcutId, 'outside');
    assert.equal(res.translatedText, 'நான் வெளியே வந்திருக்கிறேன்.');
  });

  it('never leaks Kannada script into Hindi output when translating gate and flat phrases', async () => {
    const res = await processAndTranslate({
      rawText: 'ಬ್ಯಾಕ್ ಗೇಟ್ ಹತ್ತಿರ ಬನ್ನಿ, ಬ್ಲಾಕ್ ಬಿ ಫ್ಲಾಟ್ 304',
      sourceLang: 'kn',
      targetLang: 'hi',
      confidence: 0.94,
      skipConfirm: true
    });
    assert.equal(/[\u0C80-\u0CFF]/.test(res.translatedText), false, `Found Kannada script in: ${res.translatedText}`);
    assert.ok(res.translatedText.includes('304'));
  });
});

describe('Express + WebSocket Session Bridge API', () => {
  let server;
  let baseUrl;

  before(async () => {
    process.env.BOLOBRIDGE_OFFLINE_ONLY = '1';
    const appObj = createAppServer();
    server = appObj.server;
    await new Promise((resolve) => server.listen(0, resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    delete process.env.BOLOBRIDGE_OFFLINE_ONLY;
    await new Promise((resolve) => server.close(resolve));
  });

  it('returns health and metadata without exposing phone numbers', async () => {
    const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(health.ok, true);
    assert.equal(health.languages.length, 6);

    const session = await fetch(`${baseUrl}/api/sessions/9090`).then((r) => r.json());
    assert.equal(session.privacyMode, 'masked-ephemeral');
    assert.ok(!JSON.stringify(session).includes('+91'));
  });

  it('holds low-confidence gate messages for confirmation and commits on confirm', async () => {
    const first = await fetch(`${baseUrl}/api/sessions/9090/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'rider',
        rawText: 'Gate 3 ya 13?',
        sourceLang: 'hi',
        targetLang: 'kn',
        confidence: 0.55,
        noiseLevel: 'loud'
      })
    }).then((r) => r.json());

    assert.equal(first.committed, false);
    assert.equal(first.pendingConfirmation.clarity.needsConfirmation, true);

    const confirmed = await fetch(`${baseUrl}/api/sessions/9090/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'rider',
        rawText: 'Main gate par hoon, aap kahan hain?',
        sourceLang: 'hi',
        targetLang: 'kn',
        confidence: 0.96,
        skipConfirm: true
      })
    }).then((r) => r.json());

    assert.equal(confirmed.committed, true);
    assert.ok(confirmed.message.translatedText.includes('ಗೇಟ್'));
    assert.ok(confirmed.session.context.gates.length >= 1);
  });

  it('persists rider and customer language updates on the session', async () => {
    const updated = await fetch(`${baseUrl}/api/sessions/9090/languages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ riderLang: 'ta', customerLang: 'ml' })
    }).then((r) => r.json());

    assert.equal(updated.riderLang, 'ta');
    assert.equal(updated.customerLang, 'ml');
    assert.ok(updated.langUpdatedAt > 0);
  });
});
