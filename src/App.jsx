import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Share2,
  RotateCcw,
  Wifi,
  WifiOff,
  Play,
  Users,
  Bike,
  User,
  Check,
  Sparkles
} from 'lucide-react';
import { DEMO_SCENARIOS } from '../shared/shortcuts.js';
import PinnedContextBar from './components/PinnedContextBar.jsx';
import ConversationFeed from './components/ConversationFeed.jsx';
import VoicePanel from './components/VoicePanel.jsx';
import ConfirmationBanner from './components/ConfirmationBanner.jsx';
import { speakText, stopSpeaking, unlockAudioPlayback } from './utils/speech.js';

function getInitialParams() {
  const params = new URLSearchParams(window.location.search);
  const room = (params.get('room') || '4021').toUpperCase();
  const roleParam = params.get('role');
  const viewMode =
    roleParam === 'rider' || roleParam === 'customer' ? roleParam : 'bridge';
  return { room, viewMode };
}

function loadSavedLangs(room) {
  try {
    const raw = localStorage.getItem(`bolobridge_langs_${room}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        riderLang: parsed.riderLang || 'hi',
        customerLang: parsed.customerLang || 'kn',
        langUpdatedAt: Number(parsed.langUpdatedAt || 0)
      };
    }
  } catch {
    // ignore storage errors
  }
  return { riderLang: 'hi', customerLang: 'kn', langUpdatedAt: 0 };
}

function saveLangsLocally(room, riderLang, customerLang, langUpdatedAt) {
  try {
    localStorage.setItem(
      `bolobridge_langs_${room}`,
      JSON.stringify({ riderLang, customerLang, langUpdatedAt })
    );
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const init = getInitialParams();
  const savedLangs = loadSavedLangs(init.room);
  const [roomCode, setRoomCode] = useState(init.room);
  const [viewMode, setViewMode] = useState(init.viewMode); // 'bridge' | 'rider' | 'customer'
  const [session, setSession] = useState({
    code: init.room,
    orderMask: `ORD-${init.room}`,
    riderMask: 'Partner #R21',
    customerMask: 'Customer #C40',
    riderLang: savedLangs.riderLang,
    customerLang: savedLangs.customerLang,
    context: { gates: [], towers: [], flats: [], floors: [], otps: [], landmarks: [] },
    messages: [],
    connectedCount: 1
  });

  const [autoSpeak, setAutoSpeak] = useState(true);
  const [highContrast, setHighContrast] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [wsConnected, setWsConnected] = useState(false);
  const [serverlessMode, setServerlessMode] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState(null);
  const [speakingMessageId, setSpeakingMessageId] = useState(null);
  const [otherSpeaking, setOtherSpeaking] = useState({ rider: false, customer: false });
  const [toast, setToast] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [demoRunning, setDemoRunning] = useState(false);
  const [queuedAudioMsg, setQueuedAudioMsg] = useState(null);

  const wsRef = useRef(null);
  const bcRef = useRef(null);
  const seenMessageIdsRef = useRef(new Set());
  const langUpdatedAtRef = useRef(savedLangs.langUpdatedAt);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const autoSpeakRef = useRef(autoSpeak);
  autoSpeakRef.current = autoSpeak;
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;

  const shouldAutoSpeakForViewer = useCallback((messageRole) => {
    const mode = viewModeRef.current;
    if (mode === 'bridge') return true;
    if (mode === 'rider') return messageRole === 'customer';
    if (mode === 'customer') return messageRole === 'rider';
    return true;
  }, []);

  // Unlock browser audio autoplay on first interaction in this tab
  useEffect(() => {
    const handleUnlock = () => {
      unlockAudioPlayback();
    };
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4200);
  }, []);

  const playMessageAudio = useCallback(
    (msg) => {
      if (!msg?.translatedText) return;
      setSpeakingMessageId(msg.id);
      speakText({
        text: msg.translatedText,
        langCode: msg.targetLang,
        onEnd: () => setSpeakingMessageId((curr) => (curr === msg.id ? null : curr)),
        onFallbackNotice: (notice) => showToast(notice),
        onAutoplayBlocked: () => {
          setQueuedAudioMsg(msg);
        }
      });
    },
    [showToast]
  );

  // Track browser online/offline state
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => {
      setIsOnline(false);
      showToast('Poor/No connectivity - switched to offline local NLU phrasebook.');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [showToast]);

  // Connect WebSocket room sync (or serverless BroadcastChannel + HTTP sync on Vercel)
  useEffect(() => {
    let closed = false;
    let reconnectTimer = null;
    let pollTimer = null;

    const applyIncomingMessage = async (message, context, { shouldAutoSpeak = true } = {}) => {
      if (!message || seenMessageIdsRef.current.has(message.id)) return;
      seenMessageIdsRef.current.add(message.id);

      let finalMessage = message;
      const mode = viewModeRef.current;
      const desiredTargetLang =
        mode === 'customer' && message.role === 'rider'
          ? sessionRef.current.customerLang
          : mode === 'rider' && message.role === 'customer'
            ? sessionRef.current.riderLang
            : null;

      // Receiver-side language guarantee: even across separate serverless instances,
      // re-translate if sender didn't have our latest language selection yet
      if (desiredTargetLang && message.targetLang !== desiredTargetLang) {
        try {
          const r = await fetch('/api/translate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              rawText: message.cleanedText || message.rawText,
              sourceLang: message.sourceLang,
              targetLang: desiredTargetLang,
              skipConfirm: true
            })
          });
          if (r.ok) {
            const retranslated = await r.json();
            finalMessage = {
              ...message,
              targetLang: desiredTargetLang,
              translatedText: retranslated.translatedText || message.translatedText,
              translatedRoman: retranslated.translatedRoman ?? message.translatedRoman,
              provider: retranslated.provider || message.provider
            };
          }
        } catch {
          // Keep original message if offline re-translate fails
        }
      }

      setSession((prev) => {
        if (prev.messages.some((m) => m.id === finalMessage.id)) return prev;
        return {
          ...prev,
          context: context || prev.context,
          messages: [...prev.messages, finalMessage]
        };
      });

      if (shouldAutoSpeak && autoSpeakRef.current && shouldAutoSpeakForViewer(finalMessage.role)) {
        playMessageAudio(finalMessage);
      }
    };

    const hydrateSession = (sessionData) => {
      if (!sessionData) return;
      (sessionData.messages || []).forEach((m) => {
        if (m?.id) seenMessageIdsRef.current.add(m.id);
      });
      setSession((prev) => {
        const remoteTs = Number(sessionData.langUpdatedAt || 0);
        const acceptRemoteLangs = remoteTs > langUpdatedAtRef.current;
        if (acceptRemoteLangs) {
          langUpdatedAtRef.current = remoteTs;
          saveLangsLocally(roomCode, sessionData.riderLang, sessionData.customerLang, remoteTs);
        }
        return {
          ...sessionData,
          riderLang: acceptRemoteLangs ? sessionData.riderLang : prev.riderLang,
          customerLang: acceptRemoteLangs ? sessionData.customerLang : prev.customerLang
        };
      });
    };

    const handleSyncPayload = (data) => {
      if (data.type === 'session_state' && data.session) {
        hydrateSession(data.session);
      } else if (data.type === 'presence') {
        setSession((prev) => ({ ...prev, connectedCount: data.connectedCount }));
      } else if (data.type === 'langs_updated') {
        const incomingTs = Number(data.langUpdatedAt || Date.now());
        if (incomingTs >= langUpdatedAtRef.current) {
          langUpdatedAtRef.current = incomingTs;
          saveLangsLocally(roomCode, data.riderLang, data.customerLang, incomingTs);
          setSession((prev) => ({
            ...prev,
            riderLang: data.riderLang,
            customerLang: data.customerLang
          }));
        }
      } else if (data.type === 'speaking_status') {
        setOtherSpeaking((prev) => ({
          ...prev,
          [data.role]: Boolean(data.isSpeaking)
        }));
      } else if (data.type === 'new_message' && data.message) {
        applyIncomingMessage(data.message, data.context, { shouldAutoSpeak: true });
      }
    };

    // Setup BroadcastChannel for instant multi-tab sync (works everywhere including Vercel)
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(`bolobridge_${roomCode}`);
      bcRef.current = bc;
      bc.onmessage = (event) => {
        if (!closed && event.data) {
          handleSyncPayload(event.data);
        }
      };
    }

    const startServerlessSync = async () => {
      setServerlessMode(true);
      try {
        // Push locally saved non-default languages if user already selected them
        if (langUpdatedAtRef.current > 0) {
          fetch(`/api/sessions/${encodeURIComponent(roomCode)}/languages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              riderLang: sessionRef.current.riderLang,
              customerLang: sessionRef.current.customerLang
            })
          }).catch(() => {});
        }

        const res = await fetch(`/api/sessions/${encodeURIComponent(roomCode)}`);
        if (res.ok && !closed) {
          const data = await res.json();
          // Seed seen IDs so old history from initial load does NOT replay aloud
          (data.messages || []).forEach((m) => {
            if (m?.id) seenMessageIdsRef.current.add(m.id);
          });
          setSession((prev) => {
            const remoteTs = Number(data.langUpdatedAt || 0);
            const useRemoteLangs = remoteTs > langUpdatedAtRef.current;
            if (useRemoteLangs) {
              langUpdatedAtRef.current = remoteTs;
              saveLangsLocally(roomCode, data.riderLang, data.customerLang, remoteTs);
            }
            return {
              ...prev,
              context: data.messages?.length ? data.context : prev.context,
              messages: data.messages?.length > prev.messages.length ? data.messages : prev.messages,
              riderLang: useRemoteLangs ? data.riderLang : prev.riderLang,
              customerLang: useRemoteLangs ? data.customerLang : prev.customerLang
            };
          });
        }
      } catch {
        // ignore
      }

      pollTimer = setInterval(async () => {
        if (closed || document.visibilityState !== 'visible') return;
        try {
          const res = await fetch(`/api/sessions/${encodeURIComponent(roomCode)}`);
          if (res.ok && !closed) {
            const remote = await res.json();
            const remoteTs = Number(remote.langUpdatedAt || 0);
            if (remoteTs > langUpdatedAtRef.current) {
              langUpdatedAtRef.current = remoteTs;
              saveLangsLocally(roomCode, remote.riderLang, remote.customerLang, remoteTs);
              setSession((prev) => ({
                ...prev,
                riderLang: remote.riderLang,
                customerLang: remote.customerLang
              }));
            }
            const newMsgs = (remote.messages || []).filter(
              (m) => m?.id && !seenMessageIdsRef.current.has(m.id)
            );
            // Only auto-speak the newest incoming message from the opposite role
            const speakable = newMsgs.filter((m) => shouldAutoSpeakForViewer(m.role));
            const lastSpeakableId = speakable[speakable.length - 1]?.id;
            newMsgs.forEach((m) =>
              applyIncomingMessage(m, remote.context, {
                shouldAutoSpeak: m.id === lastSpeakableId
              })
            );
          }
        } catch {
          // ignore transient poll errors
        }
      }, 2000);
    };

    const connectWs = () => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/ws?code=${encodeURIComponent(
        roomCode
      )}&role=${encodeURIComponent(viewMode)}`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!closed) {
          setWsConnected(true);
          setServerlessMode(false);
        }
      };

      ws.onmessage = (event) => {
        try {
          handleSyncPayload(JSON.parse(event.data));
        } catch {
          // Ignore invalid socket payload
        }
      };

      ws.onclose = () => {
        if (!closed) {
          setWsConnected(false);
          reconnectTimer = setTimeout(connectWs, 2500);
        }
      };
    };

    const initTransport = async () => {
      try {
        const health = await fetch('/api/health').then((r) => r.json());
        if (closed) return;
        if (health.wsSupported === false) {
          await startServerlessSync();
        } else {
          connectWs();
        }
      } catch {
        if (!closed) connectWs();
      }
    };

    initTransport();

    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pollTimer) clearInterval(pollTimer);
      wsRef.current?.close();
      bcRef.current?.close();
    };
  }, [roomCode, viewMode, playMessageAudio]);

  const updateLanguages = (nextRiderLang, nextCustomerLang) => {
    const ts = Date.now();
    langUpdatedAtRef.current = ts;
    saveLangsLocally(roomCode, nextRiderLang, nextCustomerLang, ts);

    setSession((prev) => ({
      ...prev,
      riderLang: nextRiderLang,
      customerLang: nextCustomerLang
    }));

    const payload = {
      type: 'langs_updated',
      riderLang: nextRiderLang,
      customerLang: nextCustomerLang,
      langUpdatedAt: ts
    };
    bcRef.current?.postMessage(payload);

    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(
        JSON.stringify({
          type: 'update_langs',
          riderLang: nextRiderLang,
          customerLang: nextCustomerLang
        })
      );
    }

    fetch(`/api/sessions/${encodeURIComponent(roomCode)}/languages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        riderLang: nextRiderLang,
        customerLang: nextCustomerLang
      })
    }).catch(() => {});
  };

  const updateRoleLanguage = (changedRole, nextLang) => {
    const curr = sessionRef.current;
    const nextRider = changedRole === 'rider' ? nextLang : curr.riderLang;
    const nextCustomer = changedRole === 'customer' ? nextLang : curr.customerLang;
    updateLanguages(nextRider, nextCustomer);
  };

  const emitSpeakingStatus = (role, isSpeaking) => {
    const payload = { type: 'speaking_status', role, isSpeaking };
    bcRef.current?.postMessage(payload);
    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  const sendMessage = async ({
    role,
    rawText,
    sourceLang,
    targetLang,
    confidence = 0.92,
    noiseLevel = 'quiet',
    skipConfirm = false,
    forceConfirm = false,
    shortcutId = null
  }) => {
    try {
      const res = await fetch(`/api/sessions/${encodeURIComponent(roomCode)}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          rawText,
          sourceLang,
          targetLang,
          riderLang: sessionRef.current.riderLang,
          customerLang: sessionRef.current.customerLang,
          confidence,
          noiseLevel,
          skipConfirm,
          forceConfirm,
          shortcutId
        })
      });

      if (!res.ok) {
        const errBody = await res.text();
        showToast(`Translation server error (${res.status}). Please retry.`);
        return { committed: false, error: errBody };
      }

      const data = await res.json();
      if (data.pendingConfirmation) {
        setPendingConfirm({
          role,
          ...data.pendingConfirmation
        });
        return { committed: false, pending: true };
      }

      if (data.committed && data.message) {
        setPendingConfirm(null);
        const isFirstSeen = !seenMessageIdsRef.current.has(data.message.id);
        seenMessageIdsRef.current.add(data.message.id);
        setSession((prev) => {
          if (prev.messages.some((m) => m.id === data.message.id)) return prev;
          return {
            ...prev,
            context: data.session?.context || prev.context,
            messages: [...prev.messages, data.message]
          };
        });
        bcRef.current?.postMessage({
          type: 'new_message',
          message: data.message,
          context: data.session?.context
        });
        if (isFirstSeen && autoSpeakRef.current && shouldAutoSpeakForViewer(data.message.role)) {
          playMessageAudio(data.message);
        }
      }
      return data;
    } catch {
      showToast('Network issue reaching server - check connection and retry.');
      return { committed: false, error: true };
    }
  };

  const handleShortcut = async ({ role, shortcut, sourceLang, targetLang }) => {
    const localText = shortcut.translations[sourceLang]?.text || shortcut.english;
    await sendMessage({
      role,
      rawText: localText,
      sourceLang,
      targetLang,
      confidence: 1.0,
      noiseLevel: 'quiet',
      skipConfirm: true,
      shortcutId: shortcut.id
    });
  };

  const handleConfirmPending = async (editedText) => {
    if (!pendingConfirm) return;
    const { role, sourceLang, targetLang, noiseLevel } = pendingConfirm;
    setPendingConfirm(null);
    await sendMessage({
      role,
      rawText: editedText,
      sourceLang,
      targetLang,
      confidence: 0.98,
      noiseLevel,
      skipConfirm: true
    });
  };

  const handleResetSession = async () => {
    stopSpeaking();
    setPendingConfirm(null);
    seenMessageIdsRef.current.clear();
    const res = await fetch(`/api/sessions/${encodeURIComponent(roomCode)}/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        riderLang: session.riderLang,
        customerLang: session.customerLang
      })
    });
    if (res.ok) {
      const resetSession = await res.json();
      setSession(resetSession);
      bcRef.current?.postMessage({ type: 'session_state', session: resetSession });
    }
    showToast('Handoff complete - conversation cleared for privacy.');
  };

  const switchViewMode = (nextMode) => {
    setViewMode(nextMode);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('room', roomCode);
      if (nextMode === 'bridge') {
        url.searchParams.delete('role');
      } else {
        url.searchParams.set('role', nextMode);
      }
      window.history.replaceState(null, '', url.toString());
    } catch {
      // ignore history errors
    }
  };

  const handleCopyPartnerLink = async () => {
    const targetRole = viewMode === 'customer' ? 'rider' : 'customer';
    if (viewMode === 'bridge') {
      switchViewMode('rider');
    }
    const url = `${window.location.origin}/?room=${encodeURIComponent(roomCode)}&role=${targetRole}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
      showToast(
        viewMode === 'bridge'
          ? `Switched this tab to Rider-only & copied Customer link! Open it in another tab or phone.`
          : `Masked ${targetRole === 'customer' ? 'Customer' : 'Rider'} link copied! Open in another tab or phone.`
      );
    } catch {
      showToast(`Share URL: ${url}`);
    }
  };

  const runDemoScenario = async (scenario) => {
    if (demoRunning) return;
    setDemoRunning(true);
    setPendingConfirm(null);
    stopSpeaking();

    await fetch(`/api/sessions/${encodeURIComponent(roomCode)}/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        riderLang: scenario.riderLang,
        customerLang: scenario.customerLang
      })
    });

    updateLanguages(scenario.riderLang, scenario.customerLang);

    for (let i = 0; i < scenario.turns.length; i++) {
      const turn = scenario.turns[i];
      const src = turn.role === 'rider' ? scenario.riderLang : scenario.customerLang;
      const tgt = turn.role === 'rider' ? scenario.customerLang : scenario.riderLang;

      await sendMessage({
        role: turn.role,
        rawText: turn.spoken,
        sourceLang: src,
        targetLang: tgt,
        confidence: turn.confidence,
        noiseLevel: turn.noiseLevel,
        forceConfirm: Boolean(turn.forceConfirm)
      });

      if (i < scenario.turns.length - 1) {
        await new Promise((r) => setTimeout(r, 1700));
      }
    }
    setDemoRunning(false);
  };

  return (
    <div
      className={`min-h-screen transition-colors ${
        highContrast ? 'bg-black text-white' : 'bg-slate-950 text-slate-50'
      }`}
    >
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-600/30 font-black text-lg">
              🎙
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                  BoloBridge
                </h1>
                <span className="hidden md:inline-flex items-center rounded-full bg-orange-500/15 border border-orange-500/30 px-2 py-0.5 text-[10px] font-bold text-orange-300">
                  India Runs on Voice
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Last-100m Voice Translator for Delivery Partners &amp; Customers
              </p>
            </div>
          </div>

          {/* Mode Switcher + Utility Controls */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-0.5 text-xs">
              <button
                onClick={() => switchViewMode('bridge')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                  viewMode === 'bridge' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Split Bridge</span>
              </button>
              <button
                onClick={() => switchViewMode('rider')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                  viewMode === 'rider' ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Bike className="h-3.5 w-3.5" />
                <span>Rider</span>
              </button>
              <button
                onClick={() => switchViewMode('customer')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                  viewMode === 'customer' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span>Customer</span>
              </button>
            </div>

            <button
              onClick={() => {
                if (autoSpeak) stopSpeaking();
                setAutoSpeak((v) => !v);
              }}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                autoSpeak
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
              title="Automatically play translated speech aloud"
            >
              {autoSpeak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              <span className="hidden md:inline">{autoSpeak ? 'Auto-Speak ON' : 'Muted'}</span>
            </button>

            <button
              onClick={() => setHighContrast((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                highContrast
                  ? 'border-yellow-400 bg-yellow-400/20 text-yellow-200'
                  : 'border-slate-800 bg-slate-900 text-slate-300'
              }`}
              title="High-Contrast Outdoor Sunlight Mode"
            >
              {highContrast ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              onClick={handleCopyPartnerLink}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-200"
              title="Copy masked second-device link for Customer phone"
            >
              {copiedLink ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4" />}
              <span className="hidden lg:inline">{copiedLink ? 'Link Copied' : 'Pair Phone'}</span>
            </button>

            <button
              onClick={handleResetSession}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-300"
              title="End delivery handoff & clear messages"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-3 sm:px-4 py-4 space-y-4">
        {/* Connectivity & Toast Alert */}
        {(!isOnline || (!wsConnected && !serverlessMode) || toast) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs">
            <div className="flex items-center gap-2">
              {isOnline && (wsConnected || serverlessMode) ? (
                <Wifi className="h-4 w-4 text-emerald-400" />
              ) : (
                <WifiOff className="h-4 w-4 text-amber-400" />
              )}
              <span className="text-slate-200">
                {toast ||
                  (!isOnline
                    ? 'Offline Mode: Local delivery phrasebook active.'
                    : 'Reconnecting live bridge...')}
              </span>
            </div>
            {toast && (
              <button
                onClick={() => setToast(null)}
                className="text-slate-400 hover:text-white font-semibold"
              >
                Dismiss
              </button>
            )}
          </div>
        )}

        {/* Browser Autoplay Unlock Prompt when an incoming message arrives on an untouched tab */}
        {queuedAudioMsg && (
          <button
            type="button"
            onClick={async () => {
              const msg = queuedAudioMsg;
              setQueuedAudioMsg(null);
              await unlockAudioPlayback();
              playMessageAudio(msg);
            }}
            className="w-full flex items-center justify-between gap-3 rounded-2xl border-2 border-emerald-400 bg-emerald-950/80 px-4 py-3 text-left shadow-lg hover:bg-emerald-900/80 transition"
          >
            <div className="flex items-center gap-2.5">
              <Volume2 className="h-5 w-5 text-emerald-300 animate-pulse shrink-0" />
              <div>
                <div className="text-xs font-extrabold text-emerald-200">
                  New voice message received! Tap here once to play &amp; enable auto-voice
                </div>
                <div className="text-xs text-emerald-100/80 truncate max-w-md">
                  {queuedAudioMsg.translatedText}
                </div>
              </div>
            </div>
            <span className="rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 shrink-0">
              Play Voice
            </span>
          </button>
        )}

        {/* Privacy + Extracted Gate/Flat/OTP Context Bar */}
        <PinnedContextBar session={session} highContrast={highContrast} />

        {/* Instant Interactive Scenarios Bar */}
        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/50 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>Try Live Scenarios:</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  disabled={demoRunning}
                  onClick={() => runDemoScenario(sc)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/80 hover:border-brand-500 hover:bg-slate-800 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-slate-200 transition"
                  title={sc.subtitle}
                >
                  <Play className="h-3 w-3 text-brand-400 fill-current" />
                  {sc.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Clarity Confirmation / Repeat Prompt when noisy or ambiguous */}
        <ConfirmationBanner
          pending={pendingConfirm}
          onConfirm={handleConfirmPending}
          onRetry={() => {
            setPendingConfirm(null);
            showToast('Tap the mic button to speak clearly again.');
          }}
          onCancel={() => setPendingConfirm(null)}
        />

        {/* Voice Decks (Split Bridge OR Single-Role Mobile View) */}
        <div
          className={`grid gap-4 ${
            viewMode === 'bridge' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 max-w-xl mx-auto'
          }`}
        >
          {(viewMode === 'bridge' || viewMode === 'rider') && (
            <VoicePanel
              role="rider"
              langCode={session.riderLang}
              otherLangCode={session.customerLang}
              onLangChange={(lang) => updateRoleLanguage('rider', lang)}
              onSendVoiceResult={sendMessage}
              onSendShortcut={handleShortcut}
              onSpeakingStatusChange={(speaking) => emitSpeakingStatus('rider', speaking)}
              otherIsSpeaking={otherSpeaking.customer}
              highContrast={highContrast}
            />
          )}

          {(viewMode === 'bridge' || viewMode === 'customer') && (
            <VoicePanel
              role="customer"
              langCode={session.customerLang}
              otherLangCode={session.riderLang}
              onLangChange={(lang) => updateRoleLanguage('customer', lang)}
              onSendVoiceResult={sendMessage}
              onSendShortcut={handleShortcut}
              onSpeakingStatusChange={(speaking) => emitSpeakingStatus('customer', speaking)}
              otherIsSpeaking={otherSpeaking.rider}
              highContrast={highContrast}
            />
          )}
        </div>

        {/* Live Translated Conversation Transcript */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Live Translated Conversation ({session.messages.length})
            </h2>
            <span className="text-[11px] text-emerald-400/90 font-medium">
              {viewMode === 'rider'
                ? '🔊 Auto-speaks Customer replies only (your speech goes to Customer)'
                : viewMode === 'customer'
                  ? '🔊 Auto-speaks Delivery Partner messages only (your speech goes to Partner)'
                  : '🔊 1-Device Split Demo: Auto-speaks both sides'}
            </span>
          </div>
          <ConversationFeed
            messages={session.messages}
            onReplay={playMessageAudio}
            speakingMessageId={speakingMessageId}
            viewerRole={viewMode}
            highContrast={highContrast}
          />
        </section>
      </main>
    </div>
  );
}
