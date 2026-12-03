// Field Tech Line server: Twilio Conversation Relay voice agent + browser phone + drawing/feeds.
//   POST /twiml            -> <Connect action=/connect-action><ConversationRelay url=wss://.../relay>
//   POST /connect-action   -> after the agent hands off: <Dial> the on-call engineer, or hang up
//   WS   /relay            -> one Session per call
//   GET  /call, /voice-sdk.js, POST /token  -> browser phone
//   GET  /feed             -> what was sent to the technician's phone (for the demo panel)
//   GET  /drawings/:serial/:page.svg
import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { config } from './config.js';
import { createRouter } from './llm/router.js';
import { Session } from './session.js';
import { createRelayTransport } from './relay.js';
import { isValidSignature } from './twilio.js';
import { createVoiceToken } from './web/token.js';
import { callPageHtml } from './web/callPage.js';
import { drawingSvg } from './data/drawings.js';

const log = {
  info: (...a) => console.log(new Date().toISOString(), ...a),
  warn: (...a) => console.warn(new Date().toISOString(), ...a),
  error: (...a) => console.error(new Date().toISOString(), ...a),
};
const llm = createRouter({ logger: log });
const sessions = new Map(); // active
const recent = new Map(); // finished, kept 15 min for the feed panel
const sdkPath = fileURLToPath(new URL('../node_modules/@twilio/voice-sdk/dist/twilio.min.js', import.meta.url));
const tokenHits = new Map();
const twimlTimes = new Map(); // CallSid -> ms when Twilio fetched TwiML (≈ call answered)
function saveTranscript(record) {
  try {
    fs.mkdirSync(config.transcriptsDir, { recursive: true });
    fs.writeFileSync(`${config.transcriptsDir}/${record.startedAt.replace(/[:.]/g, '-')}_${record.callSid}.json`, JSON.stringify(record, null, 2));
  } catch (err) {
    log.warn(`[transcript] ${err.message}`);
  }
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const publicUrl = (req, p) => (config.publicBaseUrl ? `${config.publicBaseUrl}${p}` : `https://${req.headers.host}${p}`);
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const clientIp = (req) => req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress;
async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks).toString('utf8');
}
const json = (res, code, obj) => {
  res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(obj));
};
const xml = (res, body) => {
  res.writeHead(200, { 'content-type': 'text/xml' });
  res.end(`<?xml version="1.0" encoding="UTF-8"?><Response>${body}</Response>`);
};
function checkSignature(req, params) {
  if (!config.twilio.validateSignature || !config.twilio.authToken) return true;
  return isValidSignature({ authToken: config.twilio.authToken, signature: req.headers['x-twilio-signature'], url: publicUrl(req, req.url), params });
}

const server = http.createServer(async (req, res) => {
  const path = (req.url || '/').split('?')[0];
  const q = new URL(req.url || '/', 'http://x').searchParams;
  try {
    if (req.method === 'GET' && path === '/health') return json(res, 200, { ok: true, sessions: sessions.size, llm: llm.providers });

    if (req.method === 'GET' && (path === '/' || path === '/call')) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(callPageHtml({ needsPasscode: Boolean(config.web.passcode) }));
    }
    if (req.method === 'GET' && path === '/voice-sdk.js') {
      res.writeHead(200, { 'content-type': 'application/javascript', 'cache-control': 'public, max-age=86400' });
      return fs.createReadStream(sdkPath).pipe(res);
    }
    const dm = path.match(/^\/drawings\/([A-Z0-9-]+)\/(\d+)\.svg$/);
    if (req.method === 'GET' && dm) {
      const svg = drawingSvg(dm[1], dm[2]);
      if (!svg) return json(res, 404, { error: 'no drawing' });
      res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=3600' });
      return res.end(svg);
    }
    if (req.method === 'GET' && path === '/feed') {
      const sid = q.get('callSid');
      const s = sessions.get(sid) || recent.get(sid) || (sessions.size === 1 ? [...sessions.values()][0] : null);
      return json(res, 200, { items: s?.sent || [], phase: s?.phase || null, serial: s?.unit?.serial || null });
    }

    if (req.method === 'POST' && path === '/token') {
      const { apiKeySid, apiKeySecret, twimlAppSid, accountSid } = config.twilio;
      if (!apiKeySid || !apiKeySecret || !twimlAppSid) return json(res, 503, { error: 'browser calling not configured' });
      let body = {};
      try { body = JSON.parse((await readBody(req)) || '{}'); } catch {}
      if (config.web.passcode && !safeEqual(body.passcode || '', config.web.passcode)) return json(res, 401, { error: 'wrong passcode' });
      const ip = clientIp(req);
      const now = Date.now();
      const hits = (tokenHits.get(ip) || []).filter((t) => now - t < 3_600_000);
      if (hits.length >= config.web.tokensPerHourPerIp) return json(res, 429, { error: 'rate limited' });
      tokenHits.set(ip, [...hits, now]);
      const identity = `web-${crypto.randomBytes(4).toString('hex')}`;
      log.info(`[token] issued ${identity} ip=${ip}`);
      return json(res, 200, { token: createVoiceToken({ accountSid, apiKeySid, apiKeySecret, appSid: twimlAppSid, identity, ttl: 900 }), identity });
    }

    if (req.method === 'POST' && path === '/debug/say') {
      let body = {};
      try { body = JSON.parse((await readBody(req)) || '{}'); } catch {}
      if (!config.web.debugKey || !safeEqual(body.key || '', config.web.debugKey)) return json(res, 403, { error: 'forbidden' });
      const s = sessions.get(body.callSid) || (sessions.size === 1 ? [...sessions.values()][0] : null);
      if (!s) return json(res, 404, { error: 'no active call' });
      const text = String(body.text || '').slice(0, 300);
      log.info(`[debug] typed "${text}"`);
      if (/^#[0-9*#]$/.test(text)) s.onDigit(text[1]);
      else s.onSpeech(text);
      return json(res, 200, { ok: true });
    }

    if (req.method === 'POST' && path === '/twiml') {
      const params = Object.fromEntries(new URLSearchParams(await readBody(req)));
      if (!checkSignature(req, params)) {
        log.warn('[twiml] invalid signature');
        res.writeHead(403);
        return res.end('invalid signature');
      }
      if (sessions.size >= config.maxSessions) return xml(res, '<Say>All lines are busy. Please call back in a few minutes.</Say>');
      log.info(`[twiml] call from ${params.From || '?'} sid=${params.CallSid || '?'}`);
      if (params.CallSid) twimlTimes.set(params.CallSid, Date.now());
      const wsUrl = publicUrl(req, '/relay').replace(/^http/, 'ws');
      const action = publicUrl(req, '/connect-action');
      return xml(
        res,
        `<Connect action="${esc(action)}"><ConversationRelay url="${esc(wsUrl)}" ttsProvider="ElevenLabs" voice="${esc(config.voice)}" dtmfDetection="true" interruptible="any" welcomeGreetingInterruptible="none"/></Connect>`,
      );
    }

    if (req.method === 'POST' && path === '/connect-action') {
      const params = Object.fromEntries(new URLSearchParams(await readBody(req)));
      if (!checkSignature(req, params)) {
        res.writeHead(403);
        return res.end('invalid signature');
      }
      let handoff = {};
      try { handoff = JSON.parse(params.HandoffData || params.handoffData || '{}'); } catch {}
      log.info(`[connect-action] ${JSON.stringify(handoff)} status=${params.SessionStatus || params.CallStatus || '?'}`);
      if (handoff.reason === 'escalate' && config.engineer.number) {
        const callerId = config.twilio.phoneNumber ? ` callerId="${esc(config.twilio.phoneNumber)}"` : '';
        return xml(res, `<Dial timeout="25"${callerId}>${esc(config.engineer.number)}</Dial><Say>The engineer didn't answer. A ticket is open and they will call you back.</Say>`);
      }
      return xml(res, '<Hangup/>');
    }

    json(res, 404, { error: 'not found' });
  } catch (err) {
    log.error('[http] error', err);
    json(res, 500, { error: 'server error' });
  }
});

const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, socket, head) => {
  if ((req.url || '').split('?')[0] !== '/relay') return socket.destroy();
  if (config.twilio.authToken) {
    const ok = isValidSignature({ authToken: config.twilio.authToken, signature: req.headers['x-twilio-signature'], url: publicUrl(req, req.url).replace(/^http/, 'ws'), params: {} });
    if (!ok) {
      log.warn(`[ws] signature check failed (mode=${config.twilio.wsSignatureMode})`);
      if (config.twilio.wsSignatureMode === 'enforce') return socket.destroy();
    }
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
});

wss.on('connection', (ws) => {
  let session = null;
  let id = null;
  let from = '';
  const events = [];
  const ev = (type, data) => events.push({ t: Date.now(), type, ...data });
  const killTimer = setTimeout(() => ws.send(JSON.stringify({ type: 'end', handoffData: '{"reason":"max-duration"}' })), config.maxCallMinutes * 60_000);
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    switch (msg.type) {
      case 'setup':
        id = msg.callSid || msg.sessionId;
        log.info(`[ws] setup call=${id} from=${msg.from}`);
        from = msg.from || '';
        {
          const relay = createRelayTransport(ws, { callerNumber: msg.from, logger: log });
          const transport = {
            ...relay,
            say: (text) => (ev('say', { speaker: 'agent', text }), relay.say(text)),
            sendToPhone: async (body, url) => {
              const ok = await relay.sendToPhone(body, url);
              ev('phone', { body, url: url || null, delivered: ok });
              return ok;
            },
            notifyEngineer: (r) => (ev('engineer', { summary: r.summary }), relay.notifyEngineer(r)),
            handoff: (r) => (ev('handoff', { reason: config.engineer.number ? 'dial' : 'ticket' }), relay.handoff(r)),
          };
          session = new Session({ transport, llm, publicBaseUrl: config.publicBaseUrl, logger: log });
        }
        sessions.set(id, session);
        session.start();
        break;
      case 'prompt':
        if (msg.last !== false) {
          log.info(`[ws] prompt "${msg.voicePrompt}"`);
          ev('heard', { text: msg.voicePrompt });
          session?.onSpeech(msg.voicePrompt);
        }
        break;
      case 'dtmf':
        log.info(`[ws] dtmf ${msg.digit}`);
        ev('dtmf', { digit: msg.digit });
        session?.onDigit(msg.digit);
        break;
      case 'interrupt':
        ev('interrupt', { heard: msg.utteranceUntilInterrupt });
        session?.onInterrupt(msg.utteranceUntilInterrupt);
        break;
      case 'error':
        log.warn(`[ws] relay error: ${msg.description}`);
        break;
      default:
        break;
    }
  });
  ws.on('close', () => {
    clearTimeout(killTimer);
    if (id) {
      const answeredAt = twimlTimes.get(id) || events[0]?.t || Date.now();
      twimlTimes.delete(id);
      saveTranscript({ callSid: id, from, startedAt: new Date(answeredAt).toISOString(), answeredAt, serial: session?.unit?.serial || null, events });
    }
    if (id && session) {
      sessions.delete(id);
      recent.set(id, session);
      setTimeout(() => recent.delete(id), 15 * 60_000);
    }
    log.info(`[ws] closed call=${id}`);
  });
});

server.listen(config.port, () => log.info(`Field Tech Line listening on :${config.port} (public ${config.publicBaseUrl || 'auto'}) llm=${llm.providers.join('>')}`));
