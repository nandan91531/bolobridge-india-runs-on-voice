import React, { useEffect, useRef } from 'react';
import { Volume2, ShieldAlert, Sparkles, Bike, User } from 'lucide-react';
import { getLanguage } from '../../shared/languages.js';

export default function ConversationFeed({
  messages = [],
  onReplay,
  speakingMessageId,
  viewerRole = 'bridge',
  highContrast = false
}) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-10 text-center">
        <div className="rounded-2xl bg-brand-500/15 p-3 text-brand-400 mb-3">
          <Sparkles className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-slate-100">
          Voice Bridge Ready for Last-100m Handoff
        </h3>
        <p className="mt-1.5 max-w-md text-xs text-slate-400 leading-relaxed">
          Tap <strong className="text-slate-200">Tap to Speak</strong> or any{' '}
          <strong className="text-slate-200">One-Tap Shortcut</strong> below. Spoken sentences are
          cleaned of traffic noise, translated in real time, and spoken aloud in the other person&apos;s
          preferred language.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 feed-scroll">
      {messages.map((msg) => {
        const isRider = msg.role === 'rider';
        const src = getLanguage(msg.sourceLang);
        const tgt = getLanguage(msg.targetLang);
        const isSpeaking = speakingMessageId === msg.id;

        const alignRight =
          viewerRole === 'bridge' ? !isRider : viewerRole === msg.role;
        const isOutgoingSelf = viewerRole !== 'bridge' && viewerRole === msg.role;

        return (
          <div
            key={msg.id}
            className={`flex flex-col ${alignRight ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`w-full sm:max-w-[88%] rounded-2xl border p-3.5 shadow-md transition-all ${
                highContrast
                  ? isRider
                    ? 'bg-black border-orange-400 text-white'
                    : 'bg-black border-cyan-400 text-white'
                  : isRider
                    ? 'bg-slate-900/95 border-orange-500/30'
                    : 'bg-slate-900/95 border-cyan-500/30'
              }`}
            >
              {/* Header: Speaker + Language Bridge + Replay */}
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                      isRider
                        ? 'bg-orange-500/20 text-orange-300'
                        : 'bg-cyan-500/20 text-cyan-300'
                    }`}
                  >
                    {isRider ? <Bike className="h-3 w-3" /> : <User className="h-3 w-3" />}
                    {isRider ? 'Delivery Partner' : 'Customer'}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {src.nativeName} → {tgt.nativeName}
                  </span>
                </div>

                <button
                  onClick={() => onReplay(msg)}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold transition ${
                    isSpeaking
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  }`}
                  title={`Play spoken translation in ${tgt.name}`}
                >
                  <Volume2 className={`h-3.5 w-3.5 ${isSpeaking ? 'animate-pulse' : ''}`} />
                  {isSpeaking ? 'Speaking...' : 'Listen'}
                </button>
              </div>

              {/* Primary Text: Incoming shows translated message; Outgoing shows what you spoke */}
              <div className="text-base sm:text-lg font-bold text-white leading-snug">
                {isOutgoingSelf ? (msg.cleanedText || msg.rawText) : msg.translatedText}
              </div>

              {/* Romanized Pronunciation */}
              {!isOutgoingSelf && msg.translatedRoman && msg.translatedRoman !== msg.translatedText && (
                <div className="mt-1 text-xs text-emerald-300/90 font-medium">
                  Pronunciation: <span className="italic">{msg.translatedRoman}</span>
                </div>
              )}

              {/* Secondary Verification Line */}
              <div className="mt-2.5 rounded-xl bg-slate-950/70 border border-slate-800/90 px-3 py-2 text-xs text-slate-300">
                {isOutgoingSelf ? (
                  <>
                    <span className="text-emerald-400 font-medium">
                      Sent in {tgt.name}:{' '}
                    </span>
                    <span>{msg.translatedText}</span>
                    {msg.translatedRoman && msg.translatedRoman !== msg.translatedText && (
                      <span className="block text-[11px] text-slate-400 italic mt-0.5">
                        ({msg.translatedRoman})
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="text-slate-500 font-medium">Heard ({src.name}): </span>
                    <span>{msg.cleanedText || msg.rawText}</span>
                  </>
                )}
              </div>

              {/* Extracted Critical Entities + Clarity Metadata */}
              {(msg.entityBadges?.length > 0 || msg.noiseLevel === 'loud') && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {msg.entityBadges?.map((b, i) => (
                    <span
                      key={`${b.type}-${i}`}
                      className="rounded-md bg-amber-500/15 border border-amber-500/40 px-2 py-0.5 text-[11px] font-bold text-amber-200"
                    >
                      {b.label}
                    </span>
                  ))}
                  {msg.noiseLevel === 'loud' && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                      <ShieldAlert className="h-3 w-3 text-amber-400" />
                      Noise-filtered
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}
