import React, { useState, useRef } from 'react';
import {
  Mic,
  Square,
  Send,
  Keyboard,
  MapPin,
  ArrowDownCircle,
  Building2,
  DoorOpen,
  Navigation,
  Clock,
  Compass,
  AlertTriangle,
  ShieldCheck,
  KeyRound,
  Bike,
  User,
  Volume2
} from 'lucide-react';
import { LANGUAGES, getLanguage } from '../../shared/languages.js';
import { RIDER_SHORTCUTS, CUSTOMER_SHORTCUTS } from '../../shared/shortcuts.js';
import { startVoiceUtterance, isSpeechRecognitionSupported, speakText } from '../utils/speech.js';

const ICON_MAP = {
  MapPin,
  ArrowDownCircle,
  Building2,
  DoorOpen,
  Navigation,
  Clock,
  Compass,
  AlertTriangle,
  ShieldCheck,
  KeyRound
};

export default function VoicePanel({
  role,
  langCode,
  otherLangCode,
  onLangChange,
  onSendVoiceResult,
  onSendShortcut,
  onSpeakingStatusChange,
  otherIsSpeaking = false,
  disabled = false,
  highContrast = false
}) {
  const isRider = role === 'rider';
  const langMeta = getLanguage(langCode);
  const otherLangMeta = getLanguage(otherLangCode);
  const shortcuts = isRider ? RIDER_SHORTCUTS : CUSTOMER_SHORTCUTS;

  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [bars, setBars] = useState(Array(12).fill(0.12));
  const [micError, setMicError] = useState(null);
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [manualText, setManualText] = useState('');
  const [simulateNoisyMode, setSimulateNoisyMode] = useState(false);

  const captureRef = useRef(null);
  const speechSupported = isSpeechRecognitionSupported();

  const stopListening = () => {
    captureRef.current?.stop();
    captureRef.current = null;
    setIsListening(false);
    setBars(Array(12).fill(0.12));
    onSpeakingStatusChange?.(false);
  };

  const handleToggleMic = async () => {
    if (isListening) {
      stopListening();
      return;
    }

    setMicError(null);
    setInterimText('');
    setIsListening(true);
    onSpeakingStatusChange?.(true);

    captureRef.current = startVoiceUtterance({
      langCode,
      onInterim: (txt) => setInterimText(txt),
      onLevel: (_avg, spectrum) => {
        setBars(spectrum.map((v) => Math.max(0.12, Math.min(1, v * 1.4))));
      },
      onResult: async ({ transcript, confidence, noiseLevel }) => {
        setIsListening(false);
        setInterimText('');
        setBars(Array(12).fill(0.12));
        onSpeakingStatusChange?.(false);

        await onSendVoiceResult({
          role,
          rawText: transcript,
          sourceLang: langCode,
          targetLang: otherLangCode,
          confidence: simulateNoisyMode ? Math.min(confidence, 0.58) : confidence,
          noiseLevel: simulateNoisyMode ? 'loud' : noiseLevel
        });
      },
      onError: (err) => {
        setIsListening(false);
        setInterimText('');
        setBars(Array(12).fill(0.12));
        onSpeakingStatusChange?.(false);
        setMicError(err.message);
        if (err.code === 'unsupported' || err.code === 'not-allowed' || err.code === 'service-not-allowed') {
          setShowTextFallback(true);
        }
      }
    });
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    const text = manualText.trim();
    setManualText('');
    await onSendVoiceResult({
      role,
      rawText: text,
      sourceLang: langCode,
      targetLang: otherLangCode,
      confidence: simulateNoisyMode ? 0.55 : 0.96,
      noiseLevel: simulateNoisyMode ? 'loud' : 'quiet'
    });
  };

  return (
    <div
      className={`rounded-3xl border p-4 transition-all ${
        highContrast
          ? isRider
            ? 'bg-black border-orange-400'
            : 'bg-black border-cyan-400'
          : isRider
            ? 'bg-slate-900/90 border-orange-500/30 shadow-lg shadow-orange-950/20'
            : 'bg-slate-900/90 border-cyan-500/30 shadow-lg shadow-cyan-950/20'
      }`}
    >
      {/* Top Bar: Role + Language Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
              isRider ? 'bg-orange-500/20 text-orange-400' : 'bg-cyan-500/20 text-cyan-400'
            }`}
          >
            {isRider ? <Bike className="h-5 w-5" /> : <User className="h-5 w-5" />}
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-white leading-tight">
              {isRider ? 'Delivery Partner' : 'Customer'}
            </h2>
            <p className="text-[11px] text-slate-400">
              Speaks {langMeta.name} → Heard in {otherLangMeta.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={langCode}
            onChange={(e) => onLangChange(e.target.value)}
            aria-label={`${role} language`}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-white focus:border-brand-500 focus:outline-none"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeName} ({l.name})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              speakText({
                text: langMeta.samplePhrase,
                langCode
              })
            }
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-200"
            title={`Test ${langMeta.name} voice output`}
          >
            <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
          </button>
        </div>
      </div>

      {/* Live status if opposite person is speaking */}
      {otherIsSpeaking && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-2 text-xs font-semibold text-emerald-300">
          <Volume2 className="h-4 w-4 animate-pulse" />
          <span>
            {isRider ? 'Customer is speaking...' : 'Delivery partner is speaking...'}
          </span>
        </div>
      )}

      {/* Primary Giant Voice Button */}
      <div className="mt-4 flex flex-col items-center">
        <div className="relative">
          {isListening && (
            <span
              className={`absolute inset-0 rounded-full animate-pulse-ring ${
                isRider ? 'bg-orange-500/40' : 'bg-cyan-500/40'
              }`}
            />
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={handleToggleMic}
            className={`relative z-10 flex h-24 w-24 sm:h-28 sm:w-28 flex-col items-center justify-center rounded-full border-4 font-bold text-white shadow-xl transition active:scale-95 disabled:opacity-50 ${
              isListening
                ? 'bg-rose-600 border-rose-300'
                : isRider
                  ? 'bg-gradient-to-br from-orange-500 to-orange-700 border-orange-300/60 hover:from-orange-400 hover:to-orange-600'
                  : 'bg-gradient-to-br from-cyan-500 to-blue-700 border-cyan-300/60 hover:from-cyan-400 hover:to-blue-600'
            }`}
          >
            {isListening ? (
              <>
                <Square className="h-7 w-7 fill-current" />
                <span className="mt-1 text-[11px] uppercase tracking-wider">Stop</span>
              </>
            ) : (
              <>
                <Mic className="h-8 w-8" />
                <span className="mt-1 text-[11px] uppercase tracking-wider">Speak</span>
              </>
            )}
          </button>
        </div>

        <p className="mt-2.5 text-center text-sm font-bold text-slate-100">
          {isListening ? langMeta.uiLabels.listening : langMeta.uiLabels.tapToSpeak}
        </p>

        {/* Live Waveform Bars */}
        <div className="mt-2 flex h-7 items-center gap-1" aria-hidden="true">
          {bars.map((h, i) => (
            <div
              key={i}
              style={{ height: `${Math.round(h * 26)}px` }}
              className={`w-1.5 rounded-full transition-all duration-75 ${
                isListening
                  ? isRider
                    ? 'bg-orange-400'
                    : 'bg-cyan-400'
                  : 'bg-slate-800'
              }`}
            />
          ))}
        </div>

        {/* Live Interim Speech Preview */}
        {interimText && (
          <div className="mt-2 w-full rounded-xl bg-slate-950/90 border border-slate-700 px-3 py-2 text-center text-sm text-amber-200">
            &ldquo;{interimText}&rdquo;
          </div>
        )}

        {/* Mic Error / Permission / Browser Fallback */}
        {micError && (
          <div className="mt-2 w-full rounded-xl bg-rose-950/70 border border-rose-500/40 px-3 py-2 text-xs text-rose-200">
            {micError}
          </div>
        )}

        {/* Controls row: Noisy Traffic Simulator + Keyboard Fallback */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowTextFallback((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/70 px-2.5 py-1.5 text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <Keyboard className="h-3.5 w-3.5" />
            {showTextFallback ? 'Hide Text Box' : speechSupported ? 'Type / Edit Fallback' : 'Type Message'}
          </button>

          <button
            type="button"
            onClick={() => setSimulateNoisyMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition ${
              simulateNoisyMode
                ? 'border-amber-400 bg-amber-500/20 text-amber-200 font-semibold'
                : 'border-slate-700 bg-slate-950/70 text-slate-400 hover:text-slate-200'
            }`}
            title="Test how BoloBridge handles heavy street noise and asks for confirmation"
          >
            🚦 {simulateNoisyMode ? 'Traffic Noise Mode: ON' : 'Test Traffic Noise'}
          </button>
        </div>

        {/* Manual Text / Spoken-Phrase Fallback */}
        {showTextFallback && (
          <form onSubmit={handleManualSubmit} className="mt-2.5 flex w-full gap-2">
            <input
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder={`Try: "${langMeta.samplePhrase}"`}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-brand-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!manualText.trim()}
              className="inline-flex items-center gap-1 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-40 px-3.5 py-2 text-sm font-bold text-white"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>

      {/* One-Tap Voice Shortcuts */}
      <div className="mt-4 pt-3 border-t border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            One-Tap Spoken Shortcuts ({langMeta.nativeName})
          </span>
          <span className="text-[10px] text-slate-500">Speaks in {otherLangMeta.name}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {shortcuts.map((sc) => {
            const Icon = ICON_MAP[sc.icon] || MapPin;
            const local = sc.translations[langCode] || sc.translations.en;
            return (
              <button
                key={sc.id}
                type="button"
                disabled={disabled}
                onClick={() =>
                  onSendShortcut({
                    role,
                    shortcut: sc,
                    sourceLang: langCode,
                    targetLang: otherLangCode
                  })
                }
                className="group flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/70 hover:bg-slate-800/90 hover:border-slate-600 active:scale-[0.98] p-2.5 text-left transition"
              >
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    isRider ? 'text-orange-400' : 'text-cyan-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 leading-snug">
                    {local.text}
                  </div>
                  {langCode !== 'en' && (
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">
                      {sc.english}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
