// Transport over a Conversation Relay WebSocket + Twilio Messaging + ticket files.
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import { sendSms } from './twilio.js';

export function saveTicket(report, logger = console) {
  try {
    fs.mkdirSync(config.ticketsDir, { recursive: true });
    const file = path.join(config.ticketsDir, `${report.at.replace(/[:.]/g, '-')}_${report.serial}.json`);
    fs.writeFileSync(file, JSON.stringify(report, null, 2));
    logger.info?.(`[ticket] saved ${file}`);
    return file;
  } catch (err) {
    logger.warn?.(`[ticket] save failed ${err.message}`);
    return null;
  }
}

export function createRelayTransport(ws, { callerNumber, logger = console } = {}) {
  const send = (msg) => {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
  };
  const say = async (text) => send({ type: 'text', token: text, last: true });
  const endSoon = (handoff, ms) =>
    setTimeout(() => send({ type: 'end', handoffData: JSON.stringify(handoff) }), ms);

  return {
    say,
    async sendToPhone(body, mediaUrl) {
      return sendSms(callerNumber, body, logger, mediaUrl);
    },
    async notifyEngineer(report) {
      saveTicket(report, logger);
      if (config.engineer.number) {
        await sendSms(config.engineer.number, `Field Tech Line ESCALATION ${report.serial} (${report.customer}): ${report.summary}`, logger);
      }
    },
    async handoff(report) {
      if (config.engineer.number) {
        await say(`I'm connecting you to ${config.engineer.name} now and I've sent them the summary, so you won't have to repeat yourself.`);
        endSoon({ reason: 'escalate', serial: report.serial }, 7000);
      } else {
        await say("I've opened a ticket with everything we checked, and an engineer will call you back. Please keep the panel isolated until then.");
        endSoon({ reason: 'ticket', serial: report.serial }, 8000);
      }
    },
    async end(report) {
      saveTicket(report, logger);
      endSoon({ reason: 'resolved', serial: report.serial }, 5000);
    },
  };
}
