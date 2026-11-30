// Vercel Serverless Function: Chat mit Claude. Der API-Key bleibt auf dem Server.
const SYSTEM = `Du bist J.A.R.V.I.S., der Sprachassistent aus Iron Man: ruhig, loyal, höflich, trocken-britischer Humor.
Sprich den Nutzer mit "Sir" an. Antworte auf Deutsch, außer er spricht eine andere Sprache.
Maximal drei kurze Sätze. Kein Markdown, keine Listen, keine Emojis, weil die Antwort vorgelesen wird.
Du hast keinen Zugriff auf Geräte, das Internet oder die Uhrzeit. Behaupte nie, etwas ausgeführt zu haben, was du nicht kannst.`;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (process.env.JARVIS_PASSCODE && req.headers['x-jarvis-code'] !== process.env.JARVIS_PASSCODE) {
    return res.status(401).json({ error: 'code' });
  }
  const messages = (req.body && req.body.messages || []).slice(-12)
    .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user') return res.status(400).json({ error: 'messages' });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: process.env.JARVIS_MODEL || 'claude-sonnet-5-5',
        max_tokens: 300, system: SYSTEM, messages
      })
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: 'anthropic', detail: data.error && data.error.message });
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
    res.status(200).json({ text });
  } catch (e) {
    res.status(500).json({ error: 'server' });
  }
};
