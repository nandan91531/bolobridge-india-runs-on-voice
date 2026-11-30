import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer } from 'ws';
import { LANGUAGES, getLanguage } from '../shared/languages.js';
import { RIDER_SHORTCUTS, CUSTOMER_SHORTCUTS, DEMO_SCENARIOS } from '../shared/shortcuts.js';
import { processAndTranslate } from './translator.js';
import {
  createSession,
  getOrCreateSession,
  appendSessionMessage,
  clearSession,
  serializeSession
} from './sessions.js';

const __dirname = import.meta.url ? path.dirname(fileURLToPath(import.meta.url)) : process.cwd();
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

export function createExpressApp({ serverless = false, onBroadcast = null } = {}) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const emitBroadcast = (session, payload) => {
    if (onBroadcast) onBroadcast(session, payload);
  };

  // Ensure default demo room exists immediately
  getOrCreateSession('4021', { riderLang: 'hi', customerLang: 'kn', orderLabel: 'ORD-4021' });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'BoloBridge Voice Delivery Server',
      languages: LANGUAGES.map((l) => l.code),
      llmConfigured: Boolean(process.env.GEMINI_API_KEY),
      wsSupported: !serverless
    });
  });

  app.get('/api/meta', (_req, res) => {
    res.json({
      languages: LANGUAGES,
      riderShortcuts: RIDER_SHORTCUTS,
      customerShortcuts: CUSTOMER_SHORTCUTS,
      demoScenarios: DEMO_SCENARIOS
    });
  });

  app.post('/api/sessions', (req, res) => {
    const { code, riderLang, customerLang, orderLabel } = req.body || {};
    const session = createSession({ code, riderLang, customerLang, orderLabel });
    res.json(serializeSession(session));
  });

  app.get('/api/sessions/:code', (req, res) => {
    const session = getOrCreateSession(req.params.code);
    res.json(serializeSession(session));
  });

  app.post('/api/sessions/:code/reset', (req, res) => {
    const session = clearSession(req.params.code) || getOrCreateSession(req.params.code);
    if (req.body?.riderLang) session.riderLang = req.body.riderLang;
    if (req.body?.customerLang) session.customerLang = req.body.customerLang;
    if (req.body?.riderLang || req.body?.customerLang) {
      session.langUpdatedAt = Date.now();
    }
    emitBroadcast(session, { type: 'session_state', session: serializeSession(session) });
    res.json(serializeSession(session));
  });

  app.post('/api/sessions/:code/languages', (req, res) => {
    const session = getOrCreateSession(req.params.code);
    const { riderLang, customerLang } = req.body || {};
    if (riderLang) session.riderLang = riderLang;
    if (customerLang) session.customerLang = customerLang;
    session.langUpdatedAt = Date.now();
    emitBroadcast(session, {
      type: 'langs_updated',
      riderLang: session.riderLang,
      customerLang: session.customerLang,
      langUpdatedAt: session.langUpdatedAt
    });
    res.json(serializeSession(session));
  });

  app.post('/api/translate', async (req, res) => {
    try {
      const {
        rawText = '',
        sourceLang = 'hi',
        targetLang = 'kn',
        confidence = 0.92,
        noiseLevel = 'quiet',
        forceConfirm = false,
        skipConfirm = false
      } = req.body || {};

      if (!rawText || !String(rawText).trim()) {
        return res.status(400).json({ error: 'rawText is required' });
      }

      const result = await processAndTranslate({
        rawText: String(rawText),
        sourceLang,
        targetLang,
        confidence,
        noiseLevel,
        forceConfirm,
        skipConfirm
      });

      res.json(result);
    } catch (err) {
      res.status(500).json({ error: 'Translation processing failed', detail: err.message });
    }
  });

  app.post('/api/sessions/:code/messages', async (req, res) => {
    try {
      const session = getOrCreateSession(req.params.code);
      const {
        role = 'rider',
        rawText = '',
        sourceLang,
        targetLang,
        riderLang,
        customerLang,
        confidence = 0.92,
        noiseLevel = 'quiet',
        skipConfirm = false,
        forceConfirm = false,
        shortcutId = null
      } = req.body || {};

      if (riderLang && riderLang !== session.riderLang) {
        session.riderLang = riderLang;
        session.langUpdatedAt = Date.now();
      }
      if (customerLang && customerLang !== session.customerLang) {
        session.customerLang = customerLang;
        session.langUpdatedAt = Date.now();
      }

      if (!rawText || !String(rawText).trim()) {
        return res.status(400).json({ error: 'rawText is required' });
      }

      const resolvedSource = sourceLang || (role === 'rider' ? session.riderLang : session.customerLang);
      const resolvedTarget = targetLang || (role === 'rider' ? session.customerLang : session.riderLang);

      const processed = await processAndTranslate({
        rawText: String(rawText),
        sourceLang: resolvedSource,
        targetLang: resolvedTarget,
        confidence,
        noiseLevel,
        forceConfirm,
        skipConfirm
      });

      // If speech needs confirmation/repeat, return clarity challenge WITHOUT committing to room
      if (processed.clarity.needsConfirmation) {
        return res.status(200).json({
          committed: false,
          pendingConfirmation: processed
        });
      }

      const message = appendSessionMessage(session, {
        role,
        shortcutId,
        ...processed
      });

      emitBroadcast(session, {
        type: 'new_message',
        message,
        context: session.context
      });

      res.json({
        committed: true,
        message,
        session: serializeSession(session)
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to send message', detail: err.message });
    }
  });

  /**
   * High-reliability regional TTS audio proxy (fallback when local OS lacks kn-IN / ta-IN / te-IN / ml-IN voices).
   * Falls back cleanly with 503 if offline so client uses Web Speech Synthesis.
   */
  app.get('/api/tts', async (req, res) => {
    const text = String(req.query.text || '').trim();
    const langCode = getLanguage(String(req.query.lang || 'en')).ttsLang;
    if (!text) return res.status(400).json({ error: 'text query parameter is required' });
    if (process.env.BOLOBRIDGE_OFFLINE_ONLY === '1') {
      return res.status(503).json({ error: 'TTS proxy disabled in offline mode' });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
        langCode
      )}&q=${encodeURIComponent(text.slice(0, 220))}`;

      const upstream = await fetch(ttsUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0'
        },
        signal: controller.signal
      });

      if (!upstream.ok) {
        return res.status(503).json({ error: 'Upstream TTS unavailable' });
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buf);
    } catch {
      res.status(503).json({ error: 'TTS network unavailable; use client speechSynthesis' });
    } finally {
      clearTimeout(timer);
    }
  });

  if (!serverless && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  return { app };
}

export function createAppServer() {
  const { app } = createExpressApp({
    serverless: false,
    onBroadcast: (session, payload) => broadcastSession(session, payload)
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/ws', 'http://localhost');
    const code = url.searchParams.get('code') || '4021';
    const role = url.searchParams.get('role') || 'bridge';
    const session = getOrCreateSession(code);

    ws.sessionCode = session.code;
    ws.role = role;
    session.clients.add(ws);

    ws.send(JSON.stringify({ type: 'session_state', session: serializeSession(session) }));
    broadcastSession(session, { type: 'presence', connectedCount: session.clients.size });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg.type === 'update_langs') {
          if (msg.riderLang) session.riderLang = msg.riderLang;
          if (msg.customerLang) session.customerLang = msg.customerLang;
          broadcastSession(session, {
            type: 'langs_updated',
            riderLang: session.riderLang,
            customerLang: session.customerLang
          });
        } else if (msg.type === 'speaking_status') {
          broadcastSession(
            session,
            {
              type: 'speaking_status',
              role: msg.role,
              isSpeaking: Boolean(msg.isSpeaking)
            },
            ws
          );
        }
      } catch {
        // Ignore malformed socket frames
      }
    });

    ws.on('close', () => {
      session.clients.delete(ws);
      broadcastSession(session, { type: 'presence', connectedCount: session.clients.size });
    });
  });

  return { app, server, wss };
}

function broadcastSession(session, payload, excludeWs = null) {
  const serialized = JSON.stringify(payload);
  for (const client of session.clients) {
    if (client !== excludeWs && client.readyState === 1) {
      client.send(serialized);
    }
  }
}

const isMain = Boolean(import.meta.url && process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || 3000);
  const { server } = createAppServer();
  server.listen(port, () => {
    console.log(`BoloBridge server listening on http://localhost:${port}`);
  });
}
