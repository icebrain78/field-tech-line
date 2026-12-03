// Offline provider for tests and the simulator without API keys.
export const mockProvider = {
  name: 'mock',
  available: () => true,
  async call({ user }) {
    const last = (user.match(/Technician: ([^\n]*)\n*TASK/) || [])[1] || '';
    let out;
    if (/fixed|works now|resolved|all good/i.test(last)) {
      out = { say: 'Great, I will close this out and text you the report.', showDrawing: null, resolved: true, escalate: false, summary: 'Resolved on site.' };
    } else if (/engineer|person|human|smoke|burning/i.test(last)) {
      out = { say: 'Stop there. I am connecting you to the on-call engineer now.', showDrawing: null, resolved: false, escalate: true, summary: 'Escalated at technician request.' };
    } else if (/trip/i.test(last)) {
      out = { say: 'Check the trip log on PM-1. I am sending you sheet two.', showDrawing: 2, resolved: false, escalate: false, summary: 'Breaker trip, checking trip log.' };
    } else {
      out = { say: 'Understood. What do you see on the indicator?', showDrawing: null, resolved: false, escalate: false, summary: 'Diagnosing.' };
    }
    return { text: JSON.stringify(out), usage: { mock: true } };
  },
};
