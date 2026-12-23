export default function handler(_req, res) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const configured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY' && apiKey.length >= 10);

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    configured,
    provider: configured ? 'gemini-helium' : 'offline-template-only',
  });
}
