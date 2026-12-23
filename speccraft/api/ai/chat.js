import { GoogleGenAI } from '@google/genai';

const MAX_MESSAGE_LENGTH = 3000;
const MAX_CONTEXT_LENGTH = 4000;
const MAX_HISTORY_ITEMS = 8;
const MAX_HISTORY_ITEM_LENGTH = 1500;

function clampString(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.length < 10) return null;

  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'speccraft-vercel' } },
  });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const message = clampString(req.body?.message, MAX_MESSAGE_LENGTH);
  const projectContext = clampString(req.body?.projectContext, MAX_CONTEXT_LENGTH);
  const history = Array.isArray(req.body?.history)
    ? req.body.history
        .slice(-MAX_HISTORY_ITEMS)
        .map((item) => ({
          role: item?.role === 'assistant' ? 'assistant' : 'user',
          content: clampString(item?.content, MAX_HISTORY_ITEM_LENGTH),
        }))
        .filter((item) => item.content)
    : [];

  if (!message) {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'Live Gemini AI is not configured. Add GEMINI_API_KEY to this Vercel project environment.',
    });
  }

  const conversationTranscript = history
    .map((item) => `${item.role === 'assistant' ? 'Assistant' : 'User'}: ${item.content}`)
    .join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are SpecCraft AI, a practical software requirements engineer helping users write clearer SRS documents. Answer concisely with structured bullet points when useful. Label assumptions explicitly. Ask one focused follow-up question when essential details are missing. Avoid fluff.',
      input: [
        projectContext ? `Active project context:\n${projectContext}` : '',
        conversationTranscript ? `Recent conversation:\n${conversationTranscript}` : '',
        `User: ${message}`,
      ]
        .filter(Boolean)
        .join('\n\n'),
    });

    const reply = (interaction.output_text || '').trim();
    if (!reply) {
      return res.status(502).json({ error: 'Gemini AI returned an empty response.' });
    }

    return res.status(200).json({ reply, source: 'gemini-helium' });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Chat request failed.';
    console.error('AI chat error:', detail);
    return res.status(502).json({ error: `Gemini AI request failed: ${detail}` });
  }
}
