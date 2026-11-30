import { getLanguage } from '../../shared/languages.js';

export function isSpeechRecognitionSupported() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported() {
  return Boolean(window.speechSynthesis);
}

/**
 * Start a single voice utterance capture with Web Speech API.
 * Starts SpeechRecognition synchronously on user tap (no competing getUserMedia stream)
 * so Chrome/Edge/Android capture speech reliably without hardware contention.
 */
export function startVoiceUtterance({
  langCode,
  onInterim,
  onLevel,
  onResult,
  onError
}) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    onError?.({
      code: 'unsupported',
      message:
        'Live voice recognition requires Chrome, Edge, or Android Chrome. Use One-Tap Shortcuts or Text Input below.'
    });
    return { stop: () => {} };
  }

  const langMeta = getLanguage(langCode);
  const recognition = new SpeechRec();
  recognition.lang = langMeta.speechLocale;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;
  recognition.continuous = false;

  let finished = false;
  let finalTranscript = '';
  let latestInterim = '';
  let bestConfidence = 0.88;
  let speechEnergy = 0.25;

  // Lightweight visual equalizer animation driven by speech/sound events
  const waveTimer = setInterval(() => {
    if (finished) return;
    speechEnergy = Math.max(0.18, speechEnergy * 0.85);
    const bars = Array.from({ length: 12 }, (_, idx) => {
      const wave = 0.5 + 0.5 * Math.sin(Date.now() / 130 + idx * 0.65);
      return Math.min(1, Math.max(0.12, speechEnergy * (0.45 + 0.55 * wave)));
    });
    onLevel?.(speechEnergy, bars);
  }, 80);

  const cleanup = () => {
    clearInterval(waveTimer);
  };

  recognition.onsoundstart = () => {
    speechEnergy = 0.65;
  };

  recognition.onspeechstart = () => {
    speechEnergy = 0.85;
  };

  recognition.onresult = (event) => {
    speechEnergy = 0.92;
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const alt = result[0];
      if (result.isFinal) {
        finalTranscript += (finalTranscript ? ' ' : '') + alt.transcript;
        if (typeof alt.confidence === 'number' && alt.confidence > 0) {
          bestConfidence = alt.confidence;
        }
      } else {
        interim += alt.transcript;
      }
    }
    latestInterim = interim.trim();
    onInterim?.((finalTranscript + ' ' + latestInterim).trim());
  };

  recognition.onerror = (event) => {
    if (finished) return;
    // If user manually stopped or had interim speech captured before no-speech/aborted
    const captured = (finalTranscript || latestInterim).trim();
    if (captured && (event.error === 'aborted' || event.error === 'no-speech')) {
      finished = true;
      cleanup();
      onResult?.({
        transcript: captured,
        confidence: bestConfidence,
        noiseLevel: 'quiet'
      });
      return;
    }

    finished = true;
    cleanup();
    const map = {
      'not-allowed':
        'Microphone permission denied. Please allow mic access in browser site settings or use shortcuts/text.',
      'service-not-allowed':
        'Speech recognition service is blocked in this browser. Allow mic access or use shortcuts/text.',
      'audio-capture':
        'No working microphone detected. Check mic settings or use One-Tap Shortcuts / text below.',
      'no-speech':
        'Did not hear words clearly. Tap Speak again, speak closer to mic, or use a One-Tap Shortcut.',
      network:
        'Browser speech-to-text needs internet in Chrome. Shortcuts & offline text bridge still work!',
      aborted: 'Voice capture stopped.'
    };
    onError?.({
      code: event.error,
      message: map[event.error] || `Voice capture issue (${event.error}). Try again or use shortcuts.`
    });
  };

  recognition.onend = () => {
    if (finished) return;
    finished = true;
    cleanup();
    const captured = (finalTranscript || latestInterim).trim();
    if (captured) {
      onResult?.({
        transcript: captured,
        confidence: bestConfidence,
        noiseLevel: 'quiet'
      });
    } else {
      onError?.({
        code: 'no-speech',
        message: 'Did not catch clear words. Speak a bit closer to the mic or tap a One-Tap Shortcut.'
      });
    }
  };

  try {
    recognition.start();
  } catch (err) {
    finished = true;
    cleanup();
    onError?.({ code: 'start-failed', message: err.message || 'Could not start microphone.' });
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    }
  };
}

let sharedAudio = null;
let audioUnlocked = false;
let playbackSeq = 0;

// Tiny 44-byte silent WAV data URI used solely to unlock browser autoplay on user gesture
const SILENT_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function getSharedAudio() {
  if (!sharedAudio && typeof Audio !== 'undefined') {
    sharedAudio = new Audio();
  }
  return sharedAudio;
}

export function isAudioUnlocked() {
  return audioUnlocked;
}

/**
 * Unlock HTML5 Audio playback inside a user gesture so incoming voice messages
 * from the opposite side auto-play cleanly without NotAllowedError.
 */
export function unlockAudioPlayback() {
  if (audioUnlocked) return Promise.resolve(true);
  const audio = getSharedAudio();
  if (!audio) return Promise.resolve(false);
  try {
    audio.src = SILENT_WAV;
    audio.volume = 0.01;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      return p
        .then(() => {
          audio.pause();
          audio.volume = 1;
          audioUnlocked = true;
          return true;
        })
        .catch(() => false);
    }
    audioUnlocked = true;
    return Promise.resolve(true);
  } catch {
    return Promise.resolve(false);
  }
}

export function stopSpeaking() {
  playbackSeq += 1;
  if (sharedAudio) {
    sharedAudio.pause();
    sharedAudio.currentTime = 0;
  }
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Play spoken audio in target Indian language.
 * Reuses a gesture-unlocked Audio element and reports NotAllowedError cleanly
 * if the receiving tab has not been tapped yet.
 */
export async function speakText({
  text,
  langCode,
  onStart,
  onEnd,
  onFallbackNotice,
  onAutoplayBlocked
}) {
  if (!text) return;
  stopSpeaking();
  const mySeq = playbackSeq;
  const langMeta = getLanguage(langCode);

  onStart?.();

  const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  const nativeVoice = voices.find((v) =>
    v.lang.toLowerCase().startsWith(langMeta.ttsLang.toLowerCase())
  );

  // Try server TTS proxy first for crisp Indian regional accents (especially kn/ta/te/ml)
  try {
    const url = `/api/tts?lang=${encodeURIComponent(langCode)}&text=${encodeURIComponent(text)}`;
    const res = await fetch(url);
    if (mySeq !== playbackSeq) return;

    if (res.ok) {
      const blob = await res.blob();
      if (mySeq !== playbackSeq) return;

      const objUrl = URL.createObjectURL(blob);
      const audio = getSharedAudio() || new Audio();
      audio.volume = 1;
      audio.src = objUrl;
      audio.onended = () => {
        URL.revokeObjectURL(objUrl);
        onEnd?.();
      };
      audio.onerror = () => {
        URL.revokeObjectURL(objUrl);
        if (mySeq === playbackSeq) fallbackToWebSpeech();
      };
      try {
        await audio.play();
        audioUnlocked = true;
        return;
      } catch (playErr) {
        URL.revokeObjectURL(objUrl);
        if (playErr?.name === 'NotAllowedError') {
          onEnd?.();
          onAutoplayBlocked?.();
          return;
        }
        throw playErr;
      }
    }
  } catch {
    // Fall through to Web Speech Synthesis
  }

  if (mySeq === playbackSeq) {
    fallbackToWebSpeech();
  }

  function fallbackToWebSpeech() {
    if (mySeq !== playbackSeq) return;
    if (!window.speechSynthesis) {
      onFallbackNotice?.(`Audio playback unavailable offline for ${langMeta.name}.`);
      onEnd?.();
      return;
    }

    if (!nativeVoice && langCode !== 'en') {
      onFallbackNotice?.(
        `No offline ${langMeta.name} system voice found; showing Romanized pronunciation.`
      );
      onEnd?.();
      return;
    }

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = langMeta.speechLocale;
    if (nativeVoice) utter.voice = nativeVoice;
    utter.rate = 0.96;
    utter.onend = () => onEnd?.();
    utter.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utter);
  }
}
