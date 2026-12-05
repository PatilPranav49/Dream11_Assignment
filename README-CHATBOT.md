# MatchMitra — Floating AI Chatbot

This version adds a floating MatchMitra AI chat widget to the existing React application and a Spring Boot `/api/chat` endpoint.

## Requirements
- Java 21
- Maven 3.9+
- Node.js 18+ and npm
- Existing CricketData API key and Gemini API key

## Configure the backend

1. Open the `backend` folder.
2. Copy `.env.example` to `.env`.
3. Add your keys:
   - `CRICKET_API_KEY`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (the model configured for your Gemini API key)

The `.env` file from the uploaded source archive is intentionally not included in this package. Copy your existing `backend/.env` into this version's `backend` folder, or create it from `.env.example`. Do not commit `.env` to Git.

## Run the backend (Windows CMD)

```cmd
cd /d path\to\MatchMitra-Chatbot\backend
mvn spring-boot:run
```

Backend health check: `http://localhost:9000/api/health`

## Run the frontend (Windows CMD)

Open a second CMD window:

```cmd
cd /d path\to\MatchMitra-Chatbot\frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

`frontend/.env.example` contains the default API URL. If needed, copy it to `frontend/.env`.

## Chatbot behaviour

- The chat button floats at the bottom-right of the existing app.
- It opens a compact chat panel and can be minimized without losing the current in-memory conversation.
- It works on the home screen and while viewing Match Centre.
- The frontend sends questions and recent conversation turns to `POST /api/chat`.
- The backend uses the existing `MatchService` data from CricketData and requests a scorecard only for questions that appear to need player-level statistics and identify one match.
- Gemini is instructed to answer only from the supplied CricketData response. If information is missing or multiple matches are possible, it should say so or ask for clarification.
- Match records come from the existing CricketData `currentMatches` integration. This is not a full historical match archive; completed matches can only be discussed while they remain available in the records returned by that feed.

## Existing functionality

The existing match list, Match Centre, detailed scorecard, AI quiz and leaderboard have been retained.

## Notes

- API keys are never placed in frontend code.
- The chatbot requires both a configured Gemini key and available match data.
- Chat history is kept in browser memory only; it is not persisted to the database.
