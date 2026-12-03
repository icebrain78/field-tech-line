// One call = one Session: identify the unit, then guide diagnosis step by step, then resolve or escalate.
import { findUnit } from './data/units.js';
import { STATIC_SYSTEM, unitContext, turnPrompt } from './llm/prompts.js';

export class Session {
  /**
   * @param {object} deps
   * @param {{say:Function, sendToPhone:Function, notifyEngineer:Function, handoff:Function, end:Function}} deps.transport
   * @param {{json:Function}} deps.llm
   * @param {string} [deps.publicBaseUrl]
   */
  constructor({ transport, llm, publicBaseUrl = '', logger = console }) {
    this.t = transport;
    this.llm = llm;
    this.base = publicBaseUrl;
    this.log = logger;
    this.unit = null;
    this.phase = 'identify'; // identify | diagnose | done
    this.transcript = []; // { who, text }
    this.summary = '';
    this.digits = '';
    this.failedIds = 0;
    this.sent = []; // things pushed to the technician's phone (for the web panel)
    this.queue = Promise.resolve();
  }

  start() {
    return this.#enqueue(() => this.#say("Field Tech Line. Read me the serial number on the door label, or type it on the keypad and press pound."));
  }
  onSpeech(text) {
    return this.#enqueue(() => this.#handleSpeech(text));
  }
  onDigit(d) {
    return this.#enqueue(() => this.#handleDigit(String(d)));
  }
  onInterrupt(heard = '') {
    const last = [...this.transcript].reverse().find((t) => t.who === 'Agent');
    if (last && heard.trim()) last.text = `${heard.trim()} — (cut off by the technician)`;
  }

  #enqueue(fn) {
    this.queue = this.queue.then(fn).catch((err) => {
      this.log.error?.('[session] error', err);
      return this.#say('Sorry, I lost you for a second. Say that again?');
    });
    return this.queue;
  }

  async #say(text) {
    this.transcript.push({ who: 'Agent', text });
    await this.t.say(text);
  }

  async #handleDigit(d) {
    if (this.phase !== 'identify') return;
    if (d === '#') {
      const typed = this.digits;
      this.digits = '';
      return this.#identify(typed);
    }
    if (/\d/.test(d)) this.digits += d;
  }

  async #handleSpeech(text) {
    const said = String(text || '').trim();
    if (!said || this.phase === 'done') return;
    this.transcript.push({ who: 'Technician', text: said });
    if (this.phase === 'identify') return this.#identify(said);
    return this.#diagnoseTurn();
  }

  async #identify(input) {
    const unit = findUnit(input);
    if (!unit) {
      this.failedIds += 1;
      if (this.failedIds >= 3) {
        this.phase = 'diagnose';
        return this.#say("I can't match that serial, so I'll help without the factory record. What's the problem?");
      }
      return this.#say("I couldn't find that serial. Read it one character at a time, like G S, two four, one one eight seven.");
    }
    this.unit = unit;
    this.phase = 'diagnose';
    this.log.info?.(`[session] unit ${unit.serial}`);
    const shipped = new Date(unit.shipped).toLocaleString('en-US', { month: 'long', year: 'numeric' });
    return this.#say(`Got it: ${unit.model} for ${unit.customer}, shipped ${shipped}. What's going on?`);
  }

  async #diagnoseTurn() {
    const { data } = await this.llm.json('turn', {
      staticSystem: STATIC_SYSTEM,
      dynamicSystem: unitContext(this.unit),
      user: turnPrompt(this.transcript),
    });
    if (data.summary) this.summary = String(data.summary);
    const page = Number(data.showDrawing);
    const already = this.sent.some((m) => m.type === 'drawing' && m.page === page);
    if (this.unit && page && !already && this.unit.drawings.some((d) => d.page === page)) {
      const sheet = this.unit.drawings.find((d) => d.page === page);
      const url = `${this.base}/drawings/${this.unit.serial}/${page}.svg`;
      this.sent.push({ type: 'drawing', page, title: `Sheet ${page}: ${sheet.title}`, url });
      this.transcript.push({ who: 'System', text: `Sheet ${page} (${sheet.title}) was sent to the technician's phone.` });
      await this.t.sendToPhone(`Field Tech Line - ${this.unit.serial} sheet ${page}: ${sheet.title}\n${url}`, url);
    }
    await this.#say(String(data.say || 'Go on.'));
    if (data.resolved) return this.#finish('resolved');
    if (data.escalate) return this.#finish('escalated');
  }

  async #finish(outcome) {
    this.phase = 'done';
    const report = {
      outcome,
      serial: this.unit?.serial || 'unknown',
      customer: this.unit?.customer || 'unknown',
      summary: this.summary,
      at: new Date().toISOString(),
      transcript: this.transcript,
    };
    this.sent.push({ type: 'report', title: outcome === 'resolved' ? 'Service report' : 'Escalation summary', text: this.summary });
    if (outcome === 'resolved') {
      await this.t.sendToPhone(`Field Tech Line report - ${report.serial}: RESOLVED. ${this.summary}`);
      await this.#say('Report sent to your phone. Thanks, and stay safe.');
      return this.t.end(report);
    }
    await this.t.notifyEngineer(report);
    return this.t.handoff(report);
  }
}
