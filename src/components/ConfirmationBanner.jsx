import React, { useState, useEffect } from 'react';
import { AlertTriangle, Check, Mic, X } from 'lucide-react';
import { getLanguage } from '../../shared/languages.js';

export default function ConfirmationBanner({ pending, onConfirm, onRetry, onCancel }) {
  const [editedText, setEditedText] = useState(pending?.cleanedText || '');

  useEffect(() => {
    setEditedText(pending?.cleanedText || '');
  }, [pending]);

  if (!pending) return null;

  const srcLang = getLanguage(pending.sourceLang);
  const tgtLang = getLanguage(pending.targetLang);

  return (
    <div className="rounded-2xl border-2 border-amber-400/80 bg-amber-950/70 p-4 shadow-xl backdrop-blur-sm animate-in fade-in">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 rounded-xl bg-amber-500/20 p-2 text-amber-300">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-amber-200">
              {pending.clarity?.promptLocal || 'Please confirm before sending'}
            </h3>
            <p className="text-xs text-amber-100/80 mt-0.5">
              {pending.clarity?.promptEn}
            </p>
          </div>
        </div>
        <button
          onClick={onCancel}
          className="rounded-lg p-1 text-amber-200/70 hover:bg-amber-900/60 hover:text-white"
          aria-label="Dismiss confirmation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 space-y-2">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-amber-200/80">
          What we heard ({srcLang.nativeName}) - tap to edit if misheard:
        </label>
        <input
          type="text"
          value={editedText}
          onChange={(e) => setEditedText(e.target.value)}
          className="w-full rounded-xl border border-amber-500/50 bg-slate-950/80 px-3 py-2.5 text-sm font-medium text-white focus:border-amber-300 focus:outline-none"
        />

        {pending.translatedText && (
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 px-3 py-2 text-xs text-slate-300">
            <span className="text-slate-400">Will translate to {tgtLang.name}: </span>
            <span className="font-semibold text-white">{pending.translatedText}</span>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={() => onConfirm(editedText)}
          disabled={!editedText.trim()}
          className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-slate-950 transition"
        >
          <Check className="h-4 w-4" />
          Yes, Send Now
        </button>
        <button
          onClick={onRetry}
          className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 px-4 py-2.5 text-sm font-bold text-amber-100 transition"
        >
          <Mic className="h-4 w-4" />
          Speak Again
        </button>
      </div>
    </div>
  );
}
