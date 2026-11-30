import { flattenEntities } from './nlu.js';

/**
 * Ephemeral masked session store for delivery communication.
 * Stores NO personal phone numbers, names, or persistent PII.
 */
const sessions = new Map();

function generateCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return String(num);
}

export function createSession({
  code,
  riderLang = 'hi',
  customerLang = 'kn',
  orderLabel = null
} = {}) {
  let sessionCode = (code || '').trim().toUpperCase();
  if (!sessionCode) {
    do {
      sessionCode = generateCode();
    } while (sessions.has(sessionCode));
  }

  const existing = sessions.get(sessionCode);
  if (existing) return existing;

  const session = {
    code: sessionCode,
    orderMask: orderLabel || `ORD-${sessionCode}`,
    riderMask: `Partner #R${sessionCode.slice(-2)}`,
    customerMask: `Customer #C${sessionCode.slice(0, 2)}`,
    riderLang,
    customerLang,
    langUpdatedAt: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    context: {
      gates: [],
      towers: [],
      flats: [],
      floors: [],
      otps: [],
      landmarks: []
    },
    messages: [],
    clients: new Set()
  };

  sessions.set(sessionCode, session);
  return session;
}

export function getOrCreateSession(code, defaults = {}) {
  const key = String(code || '4021').trim().toUpperCase();
  return sessions.get(key) || createSession({ code: key, ...defaults });
}

export function getSession(code) {
  if (!code) return null;
  return sessions.get(String(code).trim().toUpperCase()) || null;
}

export function mergeSessionContext(session, entities) {
  if (!entities) return;
  for (const key of ['gates', 'towers', 'flats', 'floors', 'otps', 'landmarks']) {
    const incoming = entities[key] || [];
    for (const item of incoming) {
      if (!session.context[key].some((x) => x.toLowerCase() === item.toLowerCase())) {
        session.context[key].push(item);
      }
    }
  }
  session.updatedAt = Date.now();
}

export function appendSessionMessage(session, message) {
  const record = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    ...message,
    entityBadges: flattenEntities(message.entities)
  };
  session.messages.push(record);
  if (session.messages.length > 100) {
    session.messages.shift();
  }
  mergeSessionContext(session, message.entities);
  session.updatedAt = Date.now();
  return record;
}

export function clearSession(code) {
  const session = getSession(code);
  if (!session) return null;
  session.messages = [];
  session.context = {
    gates: [],
    towers: [],
    flats: [],
    floors: [],
    otps: [],
    landmarks: []
  };
  session.updatedAt = Date.now();
  return session;
}

export function serializeSession(session) {
  return {
    code: session.code,
    orderMask: session.orderMask,
    riderMask: session.riderMask,
    customerMask: session.customerMask,
    riderLang: session.riderLang,
    customerLang: session.customerLang,
    langUpdatedAt: session.langUpdatedAt || 0,
    context: session.context,
    messages: session.messages,
    connectedCount: session.clients.size,
    privacyMode: 'masked-ephemeral'
  };
}
