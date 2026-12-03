const env = process.env;
const num = (v, d) => (v === undefined || v === '' ? d : Number(v));
const bool = (v, d) => (v === undefined || v === '' ? d : /^(1|true|yes|on)$/i.test(v));

export const config = {
  port: num(env.PORT, 8791),
  publicBaseUrl: (env.PUBLIC_BASE_URL || '').replace(/\/$/, ''),
  maxSessions: num(env.MAX_SESSIONS, 5),
  maxCallMinutes: num(env.MAX_CALL_MINUTES, 15),

  twilio: {
    accountSid: env.TWILIO_ACCOUNT_SID || '',
    authToken: env.TWILIO_AUTH_TOKEN || '',
    phoneNumber: env.TWILIO_PHONE_NUMBER || '',
    validateSignature: bool(env.VALIDATE_SIGNATURE, true),
    wsSignatureMode: env.WS_SIGNATURE_MODE || 'log',
    smsEnabled: bool(env.SMS_ENABLED, true),
    apiKeySid: env.TWILIO_API_KEY_SID || '',
    apiKeySecret: env.TWILIO_API_KEY_SECRET || '',
    twimlAppSid: env.TWILIO_TWIML_APP_SID || '',
  },

  // On-call engineer for warm transfer (E.164). Empty = create a ticket and send the summary instead.
  engineer: {
    number: env.ENGINEER_NUMBER || '',
    name: env.ENGINEER_NAME || 'the on-call engineer',
  },

  voice: env.AGENT_VOICE || 'UgBBYS2sOqTuMpoF3BR0',

  web: {
    passcode: env.WEB_CALL_PASSCODE || '',
    tokensPerHourPerIp: num(env.WEB_TOKENS_PER_HOUR, 10),
    debugKey: env.DEBUG_KEY || '',
  },

  llm: {
    order: (env.LLM_ORDER || 'gemini,claude').split(',').map((s) => s.trim()).filter(Boolean),
    timeoutMs: num(env.LLM_TIMEOUT_MS, 6000),
    geminiKey: env.GEMINI_API_KEY || '',
    geminiModel: env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
    geminiThinkingLevel: env.GEMINI_THINKING_LEVEL || '',
    anthropicKey: env.ANTHROPIC_API_KEY || '',
    claudeModel: env.CLAUDE_MODEL || 'claude-haiku-5-5',
  },

  ticketsDir: env.TICKETS_DIR || './tickets',
  transcriptsDir: env.TRANSCRIPTS_DIR || './transcripts',
};
