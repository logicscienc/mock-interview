# AI Mock Interview (Voice Agent)

A full-stack mock-interview app. An interviewer voice agent asks questions, the candidate answers by voice, answers are transcribed and evaluated by AI, and a structured report is generated.

**Live demo:** https://mock-interview-delta-six.vercel.app/ (best in Chrome or Edge, because voice input needs the Web Speech API)

**Reviewer access:** no login is needed. Open the link, pick topics, and start. Allow the microphone when the browser asks. If voice does not work, you can type your answers instead.

## Features

- Choose one or more topics, a difficulty (Easy / Medium / Hard) and the number of questions, with a summary before starting
- One question at a time, read aloud with text-to-speech
- Voice answers with live speech-to-text. The transcript is shown and can be edited before submitting.
- Controls: repeat question, start/stop answering, submit, skip, end interview
- Clear states: Ready, Listening, Speaking, Processing. Duplicate submissions are blocked.
- Recovery guidance for a blocked microphone, no microphone, offline, and speech or AI service failures
- AI evaluation on five criteria, with per-answer feedback, strengths, improvement areas and an overall score
- Sessions and reports are saved in the database, so they survive a refresh and can be reopened later

## Tech stack

| Part | Choice | Why |
|---|---|---|
| App | Next.js (JavaScript, App Router) | Frontend and API routes in one project, simple deployment |
| Database | Neon Postgres + Prisma 6 | Free hosted Postgres, a familiar and stable ORM |
| Voice | Browser Web Speech API | Free, no API key needed |
| AI evaluation | Google Gemini API | Free tier, key stays on the server |
| Hosting | Vercel | Free and works well with Next.js |

## Integration boundary and assumptions

MargdarshakAI already has a question-generation flow. I explored it with a synthetic resume and job description. Each generated question has:

- question text
- category (Resume, Job Description, HR, Projects, Behavioral)
- difficulty (Easy / Medium)
- topic

Access to this flow needs a paid plan and no public API is documented. I did not reverse-engineer private endpoints or use any credentials. Instead I built a `QuestionProvider` adapter:

- `src/lib/questions/mockQuestions.js` holds a small dataset in the same shape.
- `src/lib/questions/mockProvider.js` filters and returns questions by topic, difficulty and count.
- `src/lib/questions/index.js` is the only place the app asks for questions. A real MargdarshakAI provider can be added there without changing the rest of the app.

The provider is chosen with the `QUESTION_PROVIDER` environment variable (default: `mock`).

## Architecture

```
Browser (Next.js pages)               Server (Next.js API routes)            External
 /                setup               src/app/api/...  (thin routes)
 /interview/[id]  voice interview  →  src/lib/sessionService.js  (rules)  →  Neon Postgres (Prisma)
 /report/[id]     report              src/lib/evaluation/  (AI logic)     →  Gemini API
 Web Speech API (TTS + STT)           src/lib/questions/   (adapter)
```

- **UI:** `src/app/page.js`, `src/app/interview/[id]/page.js`, `src/app/report/[id]/page.js`
- **API routes:** validate input with zod and return JSON. They contain no business logic.
- **Business logic:** `src/lib/sessionService.js` (answer, skip, end) and `src/lib/evaluation/` (AI scoring).
- **Data access:** Prisma, through one shared client in `src/lib/db.js`.
- **External services:** the Gemini call is isolated in `src/lib/evaluation/gemini.js`. Questions come through the provider adapter.

### Interview flow

1. The candidate picks topics, difficulty and question count. The server copies matching questions into a new session.
2. The page reads each question aloud (TTS). The candidate answers by voice (STT) or types. The transcript is shown and can be edited.
3. Submit saves the answer. Skip and End update the session. Progress is saved after every action.
4. When the session ends, the report page triggers evaluation and shows the report.

### Evaluation design

- Each answer is scored from 0 to 10 on five criteria: technical accuracy, depth, clarity, relevance and communication. The answer score is their average, shown out of 100.
- The overall score is the average of all answers that could be scored. The **code** calculates it, not the AI.
- Answers under 15 words are not sent to the AI. The AI can also mark an answer as unreliable (garbled or off-topic). In both cases the report shows "could not be evaluated reliably" with no score.
- Each answer is saved as soon as it is evaluated. If something fails, a retry only evaluates what is missing.
- The transcript is placed inside tags and the AI is told to treat it as data, to reduce prompt-injection risk.
- AI calls have a 25 second timeout and up to 3 attempts for rate limits, server errors and invalid JSON.

## Provider choices and trade-offs

| Need | Choice | Why | Trade-off |
|---|---|---|---|
| Speech to text | Browser Web Speech API | Free, no key, live transcript | Works best in Chrome and Edge. Audio is processed by the browser vendor's service. Accuracy varies. |
| Text to speech | Browser `speechSynthesis` | Free, no key | The voice depends on the user's device |
| Evaluation | Gemini API (free tier) | Free, supports JSON output | Rate limits. Scores are an AI estimate. |
| Database | Neon Postgres + Prisma 6 | Free hosted Postgres, a familiar ORM | The free tier sleeps when idle, so the first request can be slow |
| Hosting | Vercel | Simple Next.js deployment | Serverless time limits, so evaluation is capped at 60 seconds |

## Database design

Three tables:

- **InterviewSession**: the setup (topics, difficulty, question count), status, current question position, and the final report fields.
- **SessionQuestion**: the questions copied into a session, with a fixed order. Copying means old reports stay correct even if the question source changes.
- **Answer**: one per question (one-to-one), holding the transcript and evaluation scores.

Key decisions:
- `status` and `currentIndex` let a session continue after a refresh.
- A unique rule on `(sessionId, orderIndex)` keeps question order fixed.
- Answer is one-to-one with a question, so a double submit cannot save two answers.
- Scores are optional and `isReliable` can be false, so the report can say "could not be evaluated" instead of inventing a score.

## API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/topics` | List available topics |
| POST | `/api/sessions` | Create a session. Body: `topics[]`, `difficulty`, `questionCount`. Returns `sessionId`. |
| GET | `/api/sessions/:id` | Get a session with its questions, answers and report |
| POST | `/api/sessions/:id/answer` | Save an answer. Body: `questionId`, `transcript`. Duplicate calls are ignored. |
| POST | `/api/sessions/:id/skip` | Skip a question. Body: `questionId`. |
| POST | `/api/sessions/:id/end` | End the interview and mark it ready for evaluation |
| POST | `/api/sessions/:id/evaluate` | Evaluate answers and build the report. Safe to call again after a failure. |

Errors return JSON like `{ "error": "message" }` with a suitable status code (400 invalid input, 404 not found, 409 wrong state, 500 server error).

## Setup

1. Clone the repo and install packages:
   ```
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in the values (see below).
3. Create the database tables:
   ```
   npx prisma migrate dev
   ```
4. Start the app:
   ```
   npm run dev
   ```
5. Open http://localhost:3000 in Chrome or Edge.

## Environment variables

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string |
| `GEMINI_API_KEY` | Gemini API key (server only, never sent to the browser) |
| `GEMINI_MODEL` | Gemini model name (default `gemini-3.5-flash-lite`) |
| `QUESTION_PROVIDER` | `mock` (default) |

Never commit a real `.env` file. `.env.example` contains placeholders only.

## Deployment

Deployed on Vercel from this repository. The four environment variables above are set in the Vercel project settings. A `postinstall` script runs `prisma generate` so the Prisma client is created during the build.

## Testing

Testing was manual. These flows were tested, including failure and recovery scenarios:

| Scenario | What I did | Result |
|---|---|---|
| Invalid input | Created a session with no topics, and sent an empty answer | API returned 400 with a clear message |
| Duplicate answer | Sent the same answer twice | Second call returned `alreadySaved: true`, nothing overwritten |
| Microphone blocked | Blocked the mic in Chrome and clicked Start answering | App explained how to fix it, typing and submitting still worked |
| Offline | Used Chrome DevTools "Offline" and submitted | Offline banner and error shown, answer kept, submit worked after going back online |
| Double click | Double-clicked Submit on Slow 3G | Only one request sent, button locked while saving |
| Database asleep | Neon free tier was asleep on the first request | API returned a clear error, retry worked |
| Refresh mid-interview | Refreshed after answering question 1 | "Resume interview" continued at question 2 |
| AI service failure | Used an invalid Gemini key, then called evaluate | App returned `retryNeeded`, the session stayed `EVALUATING`, answers were kept |
| Recovery after failure | Fixed the key and called evaluate again | Evaluation completed, and no answers were lost |
| Unreliable answer | Answered "I don't know" | Marked "could not be evaluated reliably", with no score |
| Repeat evaluation | Called evaluate on a finished session | Returned `COMPLETED` immediately, with no new AI call |

## Known limitations

- **Voice input needs Chrome or Edge.** In other browsers the candidate can type answers instead.
- **Speech recognition can make mistakes.** The transcript can be edited before submitting, and the report notes that transcription errors are possible.
- **Mock question bank.** MargdarshakAI's question flow needs a paid plan and has no public API, so I use about 30 mock questions in the same format. If a topic has too few questions of the chosen difficulty, the rest are filled from other difficulties.
- **Unsubmitted answers are lost on refresh.** Submitted answers, skips and progress are always saved, but text typed and not yet submitted is kept only in the page.
- **No login.** Sessions are found by an unguessable ID in the link. Anyone with the link can view that session, so use only sample data.
- **No rate limiting** on the API routes.
- **Evaluation is an AI estimate** and can be uneven. Reports say when an answer could not be scored.
- **Evaluation speed.** Answers are evaluated one after another, so a long interview can take up to a minute. Free-tier rate limits can slow it down.
- **Cold starts.** The free Neon database can be asleep, so the first request after a pause may be slow.
- **No automated test suite.** Testing was manual.

## What I would improve with more time

- Connect a real MargdarshakAI question provider through the adapter, if an official API is available.
- Add login so each user only sees their own sessions.
- Save the unsubmitted answer draft in the browser while typing.
- Use a cloud speech-to-text service for better accuracy across browsers.
- Evaluate answers in parallel with rate limiting, and add automated tests.
