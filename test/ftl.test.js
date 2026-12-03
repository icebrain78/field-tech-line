import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import { findUnit, normalizeSerialSpeech } from '../src/data/units.js';
import { drawingSvg } from '../src/data/drawings.js';
import { Session } from '../src/session.js';
import { createRouter } from '../src/llm/router.js';

const silent = { info() {}, warn() {}, error() {} };

test('serial lookup from speech, keypad and last four digits', () => {
  assert.equal(normalizeSerialSpeech('G S two four one one eight seven'), 'GS241187');
  assert.equal(findUnit('G S two four one one eight seven')?.serial, 'GS-24-1187');
  assert.equal(findUnit('gs-24-1187')?.serial, 'GS-24-1187');
  assert.equal(findUnit('241187')?.serial, 'GS-24-1187');
  assert.equal(findUnit('0230')?.serial, 'GS-25-0230');
  assert.equal(findUnit('hello'), null);
});

test('drawings render for every unit page', () => {
  assert.match(drawingSvg('GS-24-1187', 2), /<svg[\s\S]*Single-line diagram/);
  assert.equal(drawingSvg('GS-24-1187', 9), null);
});

function fakeTransport() {
  const t = { said: [], phone: [], engineer: null, handedOff: false, ended: false };
  t.say = async (x) => t.said.push(x);
  t.sendToPhone = async (b, url) => (t.phone.push({ b, url }), true);
  t.notifyEngineer = async (r) => (t.engineer = r);
  t.handoff = async () => (t.handedOff = true);
  t.end = async () => (t.ended = true);
  return t;
}

test('identify by keypad, send drawing, escalate to engineer', async () => {
  const t = fakeTransport();
  const s = new Session({ transport: t, llm: createRouter({ order: ['mock'], logger: silent }), publicBaseUrl: 'https://x.test', logger: silent });
  await s.start();
  for (const d of '241187#') await s.onDigit(d);
  assert.equal(s.unit.serial, 'GS-24-1187');
  assert.match(t.said.at(-1), /DB-400 distribution board for Hanbit Logistics, shipped March 2024/);
  await s.onSpeech('The main breaker keeps tripping');
  assert.equal(t.phone[0].url, 'https://x.test/drawings/GS-24-1187/2.svg');
  assert.equal(s.sent[0].type, 'drawing');
  await s.onSpeech('I smell something burning');
  assert.ok(t.handedOff);
  assert.equal(t.engineer.serial, 'GS-24-1187');
  assert.equal(s.phase, 'done');
});

test('resolved path sends a report and ends', async () => {
  const t = fakeTransport();
  const s = new Session({ transport: t, llm: createRouter({ order: ['mock'], logger: silent }), logger: silent });
  await s.start();
  await s.onSpeech('G S two five zero two three zero');
  assert.equal(s.unit.serial, 'GS-25-0230');
  await s.onSpeech('Fan is not running');
  await s.onSpeech('Okay it works now, fixed');
  assert.ok(t.ended);
  assert.ok(t.phone.some((p) => /RESOLVED/.test(p.b)));
});

test('server: twiml with connect action, relay flow, feed, drawing, handoff dial', async () => {
  const PORT = 18891;
  const proc = spawn(process.execPath, ['src/server.js'], {
    env: { ...process.env, PORT: String(PORT), LLM_ORDER: 'mock', TWILIO_AUTH_TOKEN: '', PUBLIC_BASE_URL: `http://localhost:${PORT}`, ENGINEER_NUMBER: '+15550001111', TICKETS_DIR: '/tmp/ftl-test-tickets' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    await new Promise((res, rej) => {
      proc.stdout.on('data', (d) => d.toString().includes('listening') && res());
      setTimeout(() => rej(new Error('no start')), 5000);
    });
    const u = `http://localhost:${PORT}`;
    const tw = await (await fetch(`${u}/twiml`, { method: 'POST', body: 'From=client%3Aweb&CallSid=CA1' })).text();
    assert.match(tw, /<Connect action="http:\/\/localhost:18891\/connect-action"><ConversationRelay url="ws:\/\/localhost:18891\/relay"/);
    const ws = new WebSocket(`ws://localhost:${PORT}/relay`);
    const got = [];
    ws.on('message', (m) => got.push(JSON.parse(m.toString())));
    await new Promise((r) => ws.on('open', r));
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    ws.send(JSON.stringify({ type: 'setup', callSid: 'CA1', from: 'client:web' }));
    await wait(150);
    ws.send(JSON.stringify({ type: 'prompt', voicePrompt: 'G S two four one one eight seven', last: true }));
    await wait(150);
    ws.send(JSON.stringify({ type: 'prompt', voicePrompt: 'main breaker keeps tripping', last: true }));
    await wait(200);
    const feed = await (await fetch(`${u}/feed?callSid=CA1`)).json();
    assert.equal(feed.serial, 'GS-24-1187');
    assert.equal(feed.items[0].type, 'drawing');
    const svg = await fetch(feed.items[0].url);
    assert.equal(svg.headers.get('content-type'), 'image/svg+xml');
    assert.ok(got.some((m) => m.type === 'text' && /Hanbit Logistics/.test(m.token)));
    const act = await (await fetch(`${u}/connect-action`, { method: 'POST', body: `HandoffData=${encodeURIComponent('{"reason":"escalate"}')}` })).text();
    assert.match(act, /<Dial timeout="25">\+15550001111<\/Dial>/);
    ws.close();
  } finally {
    proc.kill();
  }
});
