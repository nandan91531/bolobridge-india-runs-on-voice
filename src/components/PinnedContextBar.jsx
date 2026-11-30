import React from 'react';
import { ShieldCheck, DoorOpen, Building2, Home, KeyRound, Layers, MapPin } from 'lucide-react';

export default function PinnedContextBar({ session, highContrast }) {
  const ctx = session?.context || {};
  const chips = [
    ...(ctx.gates || []).map((v) => ({ type: 'Gate', value: v, Icon: DoorOpen, color: 'bg-amber-500/20 text-amber-300 border-amber-500/40' })),
    ...(ctx.towers || []).map((v) => ({ type: 'Tower', value: v, Icon: Building2, color: 'bg-sky-500/20 text-sky-300 border-sky-500/40' })),
    ...(ctx.flats || []).map((v) => ({ type: 'Flat', value: v, Icon: Home, color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' })),
    ...(ctx.floors || []).map((v) => ({ type: 'Floor', value: v, Icon: Layers, color: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' })),
    ...(ctx.otps || []).map((v) => ({ type: 'OTP', value: v, Icon: KeyRound, color: 'bg-rose-500/25 text-rose-200 border-rose-400/60 font-bold' })),
    ...(ctx.landmarks || []).map((v) => ({ type: 'Spot', value: v, Icon: MapPin, color: 'bg-purple-500/20 text-purple-300 border-purple-500/40' }))
  ];

  return (
    <div
      className={`rounded-2xl border px-3.5 py-2.5 transition-colors ${
        highContrast
          ? 'bg-black border-yellow-400/70 text-white'
          : 'bg-slate-900/90 border-slate-800 text-slate-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-medium text-emerald-300 border border-emerald-500/30">
            <ShieldCheck className="h-3.5 w-3.5" />
            Private Bridge • No Phone # Shared
          </span>
          <span className="text-slate-400 hidden sm:inline">
            {session?.riderMask || 'Partner'} ↔ {session?.customerMask || 'Customer'}
          </span>
        </div>
        <div className="flex items-center gap-2 text-slate-400">
          <span className="font-mono text-xs bg-slate-800 px-2 py-0.5 rounded-md text-slate-200">
            Room #{session?.code || '4021'}
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            {session?.connectedCount || 1} online
          </span>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="mt-2 pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] uppercase tracking-wider text-slate-400 mr-1 font-semibold">
            Verified Details:
          </span>
          {chips.map((chip, idx) => {
            const Icon = chip.Icon;
            return (
              <span
                key={`${chip.type}-${chip.value}-${idx}`}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs ${chip.color}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{chip.value}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
