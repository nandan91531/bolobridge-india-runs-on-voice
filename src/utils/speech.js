import { getLanguage } from '../../shared/languages.js';

export function isSpeechRecognitionSupported() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported() {
  return Boolean(window.speechSynthesis);
}

/**
 * Measure ambient mic waveform & noise floor using Web Audio API
 * with echoCancellation + noiseSuppression enabled.
 */
export async function startMicMonitor(onLevel) {
  if (!navigator.mediaDevices?.getUserMedia) {
    return { stop: () => {}, getNoiseLevel: () => 'quiet' };
  }

  let stream = null;
  let audioCtx = null;
  let rafId = null;
  let samples = [];

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const tick = () => {
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i];
      }
      const avg = sum / bufferLength / 255; // 0..1
      samples.push(avg);
      if (samples.length > 45) samples.shift();

      if (onLevel) {
        onLevel(avg, Array.from(dataArray.slice(0, 12)).map((v) => v / 255));
      }
      rafId = requestAnimationFrame(tick);
    };
    tick();
  } catch {
    return { stop: () => {}, getNoiseLevel: () => 'quiet', permissionDenied: true };
  }

  return {
    permissionDenied: false,
    getNoiseLevel: () => {
      if (samples.length === 0) return 'quiet';
      // Lower 30% percentile approximates background noise floor
      const sorted = [...samples].sort((a, b) => a - b);
      const floor = sorted[Math.floor(sorted.length * 0.25)] || 0;
      if (floor > 0.24) return 'loud';
      if (floor > 0.11) return 'moderate';
      return 'quiet';
    },
    stop: () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.close().catch(() => {});
      }
    }
  };
}

/**
 * Start a single voice utterance capture with Web Speech API + noise analysis.
 */
export async function startVoiceUtterance({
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
      message: 'Live voice recognition requires Chrome, Edge, or Android Chrome. Use One-Tap Shortcuts or Text Input below.'
    });
    return { stop: () => {} };
  }

  const langMeta = getLanguage(langCode);
  const monitor = await startMicMonitor(onLevel);
  if (monitor.permissionDenied) {
    onError?.({
      code: 'not-allowed',
      message: 'Microphone access was blocked. Allow microphone permission or use One-Tap Shortcuts below.'
    });
    return { stop: () => {} };
  }

  const recognition = new SpeechRec();
  recognition.lang = langMeta.speechLocale;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;
  recognition.continuous = false;

  let finished = false;
  let finalTranscript = '';
  let bestConfidence = 0.88;

  recognition.onresult = (event) => {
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
    onInterim?.((finalTranscript + ' ' + interim).trim());
  };

  recognition.onerror = (event) => {
    if (finished) return;
    finished = true;
    monitor.stop();
    const map = {
      'not-allowed': 'Microphone permission denied. Please allow mic access or use shortcuts/text.',
      'service-not-allowed': 'Speech service blocked. Please allow mic access or use shortcuts/text.',
      'no-speech': 'No speech detected. Hold closer to the mic or tap a shortcut.',
      network: 'Speech recognition requires internet in this browser. Shortcuts & offline bridge still work!',
      aborted: 'Voice capture cancelled.'
    };
    onError?.({
      code: event.error,
      message: map[event.error] || `Voice capture issue (${event.error}). Try again or use shortcuts.`
    });
  };

  recognition.onend = () => {
    if (finished) return;
    finished = true;
    const noiseLevel = monitor.getNoiseLevel();
    monitor.stop();
    if (finalTranscript.trim()) {
      onResult?.({
        transcript: finalTranscript.trim(),
        confidence: bestConfidence,
        noiseLevel
      });
    } else {
      onError?.({
        code: 'no-speech',
        message: 'Did not catch clear words. Speak a bit louder or use a One-Tap Shortcut.'
      });
    }
  };

  try {
    recognition.start();
  } catch (err) {
    finished = true;
    monitor.stop();
    onError?.({ code: 'start-failed', message: err.message });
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

let activeAudio = null;

export function stopSpeaking() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Play spoken audio in target Indian language.
 * Prefers natural regional TTS audio (/api/tts) when online, with seamless fallback
 * to browser Web Speech Synthesis and clean error reporting if offline without voice pack.
 */
export async function speakText({ text, langCode, onStart, onEnd, onFallbackNotice }) {
  if (!text) return;
  stopSpeaking();
  const langMeta = getLanguage(langCode);

  onStart?.();

  // Check if local browser has a native voice for this exact Indian language
  const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  const nativeVoice = voices.find((v) =>
    v.lang.toLowerCase().startsWith(langMeta.ttsLang.toLowerCase())
  );

  // Try server TTS proxy first for crisp Indian regional accents (especially kn/ta/te/ml)
  try {
    const url = `/api/tts?lang=${encodeURIComponent(langCode)}&text=${encodeURIComponent(text)}`;
    const res = await fetch(url);
    if (res.ok) {
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const audio = new Audio(objUrl);
      activeAudio = audio;
      audio.onended = () => {
        URL.revokeObjectURL(objUrl);
        if (activeAudio === audio) activeAudio = null;
        onEnd?.();
      };
      audio.onerror = () => {
        URL.revokeObjectURL(objUrl);
        if (activeAudio === audio) activeAudio = null;
        fallbackToWebSpeech();
      };
      await audio.play();
      return;
    }
  } catch {
    // Fall through to Web Speech Synthesis
  }

  fallbackToWebSpeech();

  function fallbackToWebSpeech() {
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
