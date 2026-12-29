# PayBridge — AI Cross-Border Payment & FX Advisory Prototype

An AI-powered cross-border payment advisory prototype combining an Anthropic Claude tool-calling agent (with a plain Groq fallback) and live interbank FX lookups to estimate bank spread differences for Indian SMEs.

> **Prototype Note:** Settlement status (`PB-001`, `PB-002`) and bank spread percentages (`BANK_SPREADS`) use simulated/reference demo data; no real funds are moved. The primary Anthropic Claude agent calls live FX/savings tools, while the automatic Groq fallback generates plain-text responses without invoking tools.

## Project Structure

```text
paybridge/
├── frontend/          # React 18 app (UI)
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── utils/
│   ├── .env.example
│   └── package.json
├── backend/           # Node.js + Express API
│   ├── routes/
│   ├── tools/
│   ├── tests/
│   ├── .env.example
│   ├── server.js
│   └── package.json
└── agent/             # Claude AI tool-calling orchestrator + Groq fallback
    ├── agent.js
    ├── tools.js
    └── prompt.js
```

## Quick Start

### 1. Install Dependencies
```bash
npm install
cd backend && npm install
cd ../frontend && npm install
```

### 2. Environment Variables
Copy `backend/.env.example` to `backend/.env`:
```env
ANTHROPIC_API_KEY=your_anthropic_api_key_here
GROQ_API_KEY=your_groq_api_key_here
OPENEXCHANGE_APP_ID=your_openexchangerates_app_id_here
CORS_ORIGIN=http://localhost:3000
PORT=3001
```
*(FX and spread calculation endpoints work even without AI keys, falling back to `open.er-api.com` or static reference rates when offline; AI chat requires at least one of `ANTHROPIC_API_KEY` or `GROQ_API_KEY`. `server.js` accepts comma-separated origins via `CORS_ORIGIN` or `CLIENT_URL`.)*

Optionally copy `frontend/.env.example` to `frontend/.env` to customize `VITE_API_URL` (defaults to `http://localhost:3001/api`).

### 3. Run Locally & Test
```bash
# Run backend automated tests
cd backend && npm test

# Terminal 1 — Backend (http://localhost:3001)
cd backend
npm start

# Terminal 2 — Frontend (Vite dev server at http://localhost:3000)
cd frontend
npm run dev

# Production build & preview check
cd frontend
npm run build && npm run preview
```

## Demo Flow
1. Open `http://localhost:3000`
2. Ask: `"I got a $10,000 invoice from a US client, I use HDFC Bank"`
3. The Claude agent invokes live FX & comparison tools and displays estimated INR savings.
