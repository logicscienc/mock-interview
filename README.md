# AI Mock Interview (Voice Agent)

A full-stack mock-interview app. An interviewer voice agent asks questions, the candidate answers by voice, answers are transcribed and evaluated by AI, and a structured report is generated.

> Work in progress. Sections marked "Coming soon" will be filled in as features are built.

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

## Environment variables

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string |
| `GEMINI_API_KEY` | Gemini API key (server only) |
| `QUESTION_PROVIDER` | `mock` (default) |

Never commit a real `.env` file.

## API routes

Coming soon.

## Known limitations

Coming soon.
