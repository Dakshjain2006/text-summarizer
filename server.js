const express = require('express');
const path = require('path');
const { rateLimit } = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
// Groq's free plan allows 8,000 tokens a minute for this model, counting the
// question and the answer. 16,000 characters is roughly 4,000 tokens.
const MAX_PROMPT_LENGTH = 16000;

// Set TRUST_PROXY=1 when hosting behind one proxy (Render, Railway), so the
// rate limiter sees each visitor's own address.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));

app.use(express.json({ limit: '200kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// The browser sends only a prompt. The API key, model and output limit are set
// here, so a visitor cannot see the key or choose a more expensive request.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { error: { message: 'Too many requests. Try again in 15 minutes.' } },
});

app.post('/api/summarize', limiter, async (req, res) => {
  const prompt = req.body?.prompt;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > MAX_PROMPT_LENGTH) {
    return res.status(400).json({ error: { message: 'The text is empty or too long.' } });
  }
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: { message: 'GROQ_API_KEY is not set. Add it to your .env file.' } });
  }
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        max_completion_tokens: 3000,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!response.ok) {
      console.error('Groq error:', response.status, await response.text());
      const message =
        response.status === 401 ? 'The Groq API key is not valid. Check your .env file.'
        : response.status === 429 ? 'The free AI limit is used up for now. Try again in a minute, or tomorrow.'
        : 'The AI service returned an error. Try again.';
      return res.status(502).json({ error: { message } });
    }
    const data = await response.json();
    res.json({ text: data.choices?.[0]?.message?.content ?? '' });
  } catch (err) {
    console.error('Request failed:', err.message);
    res.status(502).json({ error: { message: 'Could not reach the AI service. Try again.' } });
  }
});

app.listen(PORT, () => {
  console.log(`Running at http://localhost:${PORT}`);
});
