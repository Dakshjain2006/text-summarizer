const express = require('express');
const path = require('path');
const { rateLimit } = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-6';
const MAX_PROMPT_LENGTH = 30000;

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
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: { message: 'ANTHROPIC_API_KEY is not set. Add it to your .env file.' } });
  }
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 4000,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    res.status(response.status).json(await response.json());
  } catch (err) {
    console.error('API error:', err.message);
    res.status(502).json({ error: { message: 'Could not reach the Claude API. Try again.' } });
  }
});

app.listen(PORT, () => {
  console.log(`Running at http://localhost:${PORT}`);
});
