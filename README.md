# Field Tech Line

**A hands-free phone line for technicians servicing custom-built electrical enclosures.**
Read the serial on the door label, describe the problem, and get step-by-step help grounded in *that unit's* factory record: its parts list, drawings, test results and service history.

Built for the Twilio Voice AI Hackathon (Track 1: The Voice AI Agent).

## Why
Every distribution board or motor control center is built to order, so a generic manual doesn't match the box in front of the technician. One in four field visits fails to resolve the issue (The Service Council, 2017), often because the technician lacks the right information or expert help on site.

## What it does
- **Identify the unit** by voice ("G S two four one one eight seven") or keypad, then load its as-built record
- **Guide one step at a time**, using the unit's real tags and factory values, with safety rules first (lockout/tagout, stop conditions)
- **Barge-in friendly**: the technician can interrupt with new findings at any time
- **Send the right drawing sheet** to the technician's phone
- **Resolve or escalate**: a service report by SMS, or a warm transfer to the on-call engineer who already has the summary

## How it works
```
Technician's phone ─► Twilio number ─► POST /twiml ─► <Connect action=/connect-action>
                                                      <ConversationRelay url=wss://…/relay/>
                                                            │  STT, TTS, barge-in, DTMF
                                                            ▼
                                         Field Tech Line server (Node.js)
                                         ├─ Session: identify → diagnose → resolve / escalate
                                         ├─ Unit records + drawings + safety playbooks
                                         ├─ LLM router (Gemini → Claude fallback, JSON turns)
                                         └─ Twilio Messaging: drawings, reports, engineer summary
Agent ends session with handoffData ─► /connect-action ─► <Dial> on-call engineer
```

## Run
```bash
npm install
cp .env.example .env   # fill in keys
npm test
npm run sim            # talk to it in the terminal
npm start              # server on :8791; browser phone at /call
```
Demo data is fictional.

## License
MIT
