// Vercel Serverless Function: Text -> Sprache mit deiner ElevenLabs-Stimme.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (process.env.JARVIS_PASSCODE && req.headers['x-jarvis-code'] !== process.env.JARVIS_PASSCODE) {
    return res.status(401).json({ error: 'code' });
  }
  const text = String(req.body && req.body.text || '').slice(0, 1200);
  if (!text) return res.status(400).json({ error: 'text' });
  const voice = process.env.ELEVENLABS_VOICE_ID || 'AqNmrMjylMzeCAmKiGzO';
  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'xi-api-key': process.env.ELEVENLABS_API_KEY, accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' })
    });
    if (!r.ok) return res.status(502).json({ error: 'elevenlabs', status: r.status });
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('content-type', 'audio/mpeg');
    res.setHeader('cache-control', 'no-store');
    res.status(200).send(buf);
  } catch (e) {
    res.status(500).json({ error: 'server' });
  }
};
