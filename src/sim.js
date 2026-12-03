// Terminal simulator: talk to Field Tech Line without a phone.
//   text = what you say, #241187# = keypad digits ending with #, /quit
// Piped input (non-TTY) is played as a scripted conversation, one line per turn.
import readline from 'node:readline';
import { createRouter } from './llm/router.js';
import { Session } from './session.js';

const verbose = process.argv.includes('--verbose');
const quiet = { info: () => {}, warn: (...a) => console.warn('  (warn)', ...a), error: (...a) => console.error('  (error)', ...a) };
const llm = createRouter({ logger: verbose ? console : quiet });
let done = false;
const transport = {
  say: async (t) => console.log(`  AGENT: ${t}`),
  sendToPhone: async (b) => (console.log(`  [to phone] ${b.replace(/\n/g, ' | ')}`), true),
  notifyEngineer: async (r) => console.log(`  [engineer SMS] ${r.serial}: ${r.summary}`),
  handoff: async () => {
    console.log('  [handoff -> engineer]');
    done = true;
  },
  end: async () => {
    console.log('  [call ended]');
    done = true;
  },
};
const s = new Session({ transport, llm, publicBaseUrl: 'https://fieldtech.example', logger: quiet });
console.log(`Field Tech Line simulator — LLM: ${llm.providers.join(' > ')}`);
await s.start();

async function handle(x) {
  if (/^#[0-9#*]+$/.test(x)) for (const d of x.slice(1)) await s.onDigit(d);
  else if (x) await s.onSpeech(x);
}

if (!process.stdin.isTTY) {
  const lines = [];
  for await (const l of readline.createInterface({ input: process.stdin })) lines.push(l.trim());
  for (const x of lines) {
    if (done || !x) continue;
    console.log(`TECH: ${x}`);
    await handle(x);
  }
  process.exit(0);
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: 'TECH> ' });
rl.prompt();
rl.on('line', async (line) => {
  const x = line.trim();
  if (x === '/quit') process.exit(0);
  await handle(x);
  if (done) process.exit(0);
  rl.prompt();
});
