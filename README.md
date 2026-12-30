# ✦ AI Text Summarizer

Summarizes any text with an open AI model (gpt-oss-120b) hosted by Groq.

## Features
- 3 summary lengths: Brief, Balanced and Detailed
- Word counts for the original and the summary
- One-click copy to clipboard

## Run it

You need [Node.js](https://nodejs.org/) 20 or newer and a free [Groq API key](https://console.groq.com/keys).

```bash
npm install
cp .env.example .env      # then add your API key to .env
npm start                 # http://localhost:3000
```

The API key stays on the server. It is never sent to the browser.

## Tech stack
Node.js · Express · HTML5 · CSS3 · JavaScript · Groq API

## Structure
```
text-summarizer/
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js     ← UI logic
├── server.js         ← calls the Groq API
└── package.json
```

---
Built by **Daksh Jain** · B.Tech CSAI, NSUT
