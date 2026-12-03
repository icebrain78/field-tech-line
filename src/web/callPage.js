// Browser phone for Field Tech Line + a "technician's phone" panel showing what was sent (drawings, reports).
export const callPageHtml = ({ needsPasscode }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Field Tech Line</title>
<style>
  :root { --bg:#eef1f4; --card:#ffffff; --text:#14213d; --muted:#5c677d; --accent:#f77f00; --ok:#2a9d8f; --red:#c1121f; --line:#d9dee5; }
  * { box-sizing:border-box; }
  body { margin:0; min-height:100vh; background:var(--bg); color:var(--text); font-family:system-ui,-apple-system,"Segoe UI",sans-serif; padding:16px; }
  .wrap { max-width:980px; margin:0 auto; display:grid; grid-template-columns:minmax(0,380px) minmax(0,1fr); gap:20px; align-items:start; }
  @media (max-width:760px) { .wrap { grid-template-columns:1fr; } }
  .card { background:var(--card); border:1px solid var(--line); border-radius:18px; padding:22px; }
  h1 { margin:0; font-size:26px; } .tag { color:var(--accent); font-weight:700; letter-spacing:1px; font-size:12px; }
  .sub { color:var(--muted); font-size:14px; margin:6px 0 18px; line-height:1.5; }
  input { width:100%; padding:11px; border-radius:10px; border:1px solid var(--line); font-size:15px; margin-bottom:12px; }
  .main { width:100%; padding:15px; border:0; border-radius:12px; font-size:17px; font-weight:700; cursor:pointer; background:var(--accent); color:#fff; }
  .main.hang { background:var(--red); } .main:disabled { opacity:.5; }
  .status { min-height:20px; margin:12px 0; font-size:14px; color:var(--muted); }
  .pad { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; }
  .pad button { padding:11px 0; border-radius:10px; border:1px solid var(--line); background:#f8f9fb; font-size:17px; cursor:pointer; }
  .pad button:disabled { opacity:.4; }
  .hint { font-size:12px; color:var(--muted); margin-top:14px; line-height:1.6; }
  .row { display:flex; gap:8px; } .row input { margin:0; } .row button { border:0; border-radius:10px; padding:0 14px; background:var(--text); color:#fff; cursor:pointer; }
  .phone h2 { margin:0 0 4px; font-size:18px; } .empty { color:var(--muted); font-size:14px; }
  .msg { border:1px solid var(--line); border-radius:12px; padding:12px; margin-top:12px; background:#fbfcfd; }
  .msg b { display:block; margin-bottom:6px; font-size:14px; } .msg img { width:100%; border-radius:8px; border:1px solid var(--line); }
  .msg.report { border-left:4px solid var(--ok); }
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <div class="tag">TWILIO CONVERSATION RELAY</div>
    <h1>Field Tech Line</h1>
    <div class="sub">Hands-free help for technicians servicing custom-built electrical enclosures. Try serial <b>GS-24-1187</b> and say "the main breaker keeps tripping".</div>
    ${needsPasscode ? '<input id="pass" type="password" placeholder="Passcode" autocomplete="off">' : ''}
    <button id="call" class="main">Call Field Tech Line</button>
    <div class="status" id="status">Ready</div>
    <div class="pad" id="pad">${['1','2','3','4','5','6','7','8','9','*','0','#'].map((d) => `<button data-d="${d}">${d}</button>`).join('')}</div>
    <div id="debug" hidden style="margin-top:14px">
      <input id="dkey" type="password" placeholder="Debug key" autocomplete="off">
      <div class="row"><input id="dtext" type="text" placeholder="Type what you would say"><button id="dsend">Say</button></div>
    </div>
    <div class="hint">Demo data is fictional. Other serials: GS-24-1203 (outdoor MCC), GS-25-0042 (control panel), GS-25-0117 (interlock door), GS-25-0230 (outdoor fan), GS-26-0009 (MCC).</div>
  </div>
  <div class="card phone">
    <h2>Technician's phone</h2>
    <div class="sub" style="margin:0">Drawings and reports the agent sends during the call appear here.</div>
    <div id="feed"><div class="empty">Nothing yet.</div></div>
  </div>
</div>
<script src="/voice-sdk.js"></script>
<script>
  const $ = (id) => document.getElementById(id);
  const btn = $('call'), statusEl = $('status');
  const pad = [...document.querySelectorAll('#pad button')];
  let device = null, call = null, poll = null, callSid = '';
  const setStatus = (s) => (statusEl.textContent = s);
  const setPad = (on) => pad.forEach((b) => (b.disabled = !on));
  setPad(false);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));

  async function refresh() {
    const res = await fetch('/feed' + (callSid ? '?callSid=' + encodeURIComponent(callSid) : ''));
    if (!res.ok) return;
    const { items = [] } = await res.json();
    $('feed').innerHTML = items.length ? items.map((m) => m.type === 'drawing'
      ? '<div class="msg"><b>' + esc(m.title) + '</b><img src="' + esc(m.url) + '" alt=""></div>'
      : '<div class="msg report"><b>' + esc(m.title) + '</b>' + esc(m.text || '') + '</div>').join('') : '<div class="empty">Nothing yet.</div>';
  }
  function idle() {
    call = null; btn.textContent = 'Call Field Tech Line'; btn.classList.remove('hang'); btn.disabled = false; setPad(false);
    setTimeout(() => clearInterval(poll), 15000);
  }
  async function getToken() {
    const res = await fetch('/token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ passcode: $('pass') ? $('pass').value : '' }) });
    if (!res.ok) throw new Error(res.status === 401 ? 'Wrong passcode' : res.status === 429 ? 'Too many calls, try later' : res.status === 503 ? 'Browser calling is not set up yet' : 'Server error');
    return (await res.json()).token;
  }
  btn.onclick = async () => {
    if (call) { call.disconnect(); return; }
    btn.disabled = true; setStatus('Connecting...');
    try {
      const token = await getToken();
      if (device) device.destroy();
      device = new Twilio.Device(token, { codecPreferences: ['opus', 'pcmu'], logLevel: 'warn' });
      call = await device.connect();
      btn.textContent = 'Hang up'; btn.classList.add('hang'); btn.disabled = false;
      call.on('accept', () => {
        callSid = call.parameters.CallSid || ''; setStatus('Connected'); setPad(true);
        clearInterval(poll); poll = setInterval(refresh, 2000); refresh();
      });
      call.on('disconnect', () => { setStatus('Call ended'); idle(); });
      call.on('error', (e) => setStatus('Call error: ' + (e.message || e.code)));
    } catch (e) { setStatus(e.message || 'Could not connect'); idle(); }
  };
  pad.forEach((b) => (b.onclick = () => call && call.sendDigits(b.dataset.d)));
  if (new URLSearchParams(location.search).has('debug')) {
    $('debug').hidden = false;
    const send = async () => {
      const text = $('dtext').value.trim(); if (!text) return;
      const res = await fetch('/debug/say', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: $('dkey').value, text, callSid }) });
      setStatus(res.ok ? 'You (typed): ' + text : 'Debug error ' + res.status); if (res.ok) $('dtext').value = '';
    };
    $('dsend').onclick = send; $('dtext').addEventListener('keydown', (e) => e.key === 'Enter' && send());
  }
</script>
</body>
</html>`;
