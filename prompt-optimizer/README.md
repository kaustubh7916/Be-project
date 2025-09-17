# Prompt Optimizer

A full-stack web app to optimize user prompts using the Gemini API.

## Features
- Enter a raw prompt and get multiple refined prompts.
- Copy-to-clipboard for each optimized prompt.
- Modern, dark, responsive UI (React + Tailwind + Framer Motion).
- Gemini API integration (Node.js + Express + TypeScript).

## Folder Structure
```
prompt-optimizer/
│── frontend/   # React + Vite + TS + Tailwind + Framer Motion
│── backend/    # Node.js + Express + Gemini API
```

---

## Frontend Setup
```sh
cd prompt-optimizer/frontend
npm install
npm run dev
```

## Backend Setup
```sh
cd prompt-optimizer/backend
npm install
# Add your Gemini API key to .env
npm run dev
```

---

## API
- POST `/api/optimize`
- Request: `{ prompt: string }`
- Response: `{ optimizedPrompts: string[] }`

---

## Integration
- Update frontend to call `/api/optimize` for real prompt optimization.
