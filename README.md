# SkillMirror

**Turn 30 minutes after class into your next career step.**

SkillMirror is an AI-powered career guidance and learning studio that helps students choose a career direction, follow a personalised study roadmap, practise technical concepts, and prepare for interviews and job applications—all in one place.

---

## Presentation and demo video

Both files are included in this repository’s [Demo folder](./Demo/).

- [PowerPoint presentation (PPTX)](./Demo/SkillMirror-Debuggers-Pitch.pptx)
- [Demo video with narration and subtitles (MP4)](./Demo/SkillMirror-Smooth.mp4)

## The Problem

Students often know the degree they are studying, or even the internship they want, yet still get stuck between **tutorial playlists** and **real job descriptions**:

- **Too many paths, no clear starting point:** Deciding between roles like Data Science, Frontend Engineering, or Backend Engineering without knowing what the day-to-day work feels like is overwhelming.
- **Disconnected resources:** A saved video playlist starts at lesson one, while a job listing demands skills you have never used—leaving you to figure out the bridge on your own.
- **No safe space to practise explaining your work:** Knowing how to write code or solve a problem is only half the battle; interviews require explaining your approach out loud.

## Our Solution

SkillMirror bridges the gap between **exploring a career** and **being ready to talk about it in an interview**:

1. **Discover or pick a target role:** Answer interactive discovery questions (by clicking, typing, or speaking) to compare career matches, or enter any target role directly.
2. **Follow a time-aware roadmap:** Break a career path into a visual roadmap and bite-sized daily tasks designed around the time you actually have (such as a 30-minute session after class).
3. **Learn, test, and revise:** Pair curated or live-fetched video lectures and written guides with 10-question topic quizzes where you can check answers and retry what you missed.
4. **Practise out loud and check job readiness:** Rehearse explaining what you know in a mock interview with a 3D interviewer, then use **Job Fit** and **Resume Review** to see which skills you can already demonstrate and what to practise next.

---

## Features

- **Career Discovery & Explore Careers:** Guided follow-up questions with option selection, typed responses, or voice input, plus custom role exploration.
- **Personalised Roadmaps & Daily Study Plan:** Visual career stops and daily tasks tailored to your schedule and progress.
- **Lessons, Quizzes & Revision:** Video resources, step-by-step reading guides, difficulty-adjusted topic quizzes, and targeted revision.
- **3D Mock Interviews:** Practise by voice or text with a 3D interviewer (Nia) powered by Three.js, with speech support and an optional camera preview that stays in your browser.
- **Job Fit & Resume Review:** Dedicated pages to compare your skills and resume against a specific job description.
- **Ask Mira & Polished UX:** Meet Mira for an interactive product tour and contextual help, alongside responsive navigation and dark mode.
- **Demo Mode & Account Sync:** Try the **Demo Account** immediately using Asha's sample profile (stored locally in your browser), or create an account to sync progress with Neon PostgreSQL.

---

## Tech Stack

- **Frontend:** Next.js 16, React 19, TypeScript, Three.js, Lucide Icons, Manrope
- **Backend:** Node.js 24, Express 5, Zod validation, rate limiting
- **Database:** Neon PostgreSQL (`pg`)
- **AI & Media Integrations (server-side):** Groq, Google Gemini, Mistral (optional backup), YouTube Data API v3

---

## Run Locally

Requires **Node.js 24** and **npm**.

1. Install dependencies:
   ```bash
   npm ci
   ```
2. Copy the environment template and add your keys:
   ```bash
   cp .env.example .env.local
   ```
3. *(Optional)* If using a fresh Neon PostgreSQL database, run the migrations:
   ```bash
   npm run migrate
   ```
4. Build the application:
   ```bash
   npm run build
   ```
5. Start the server and open `http://localhost:3000`:
   ```bash
   npm start
   ```

> **Note:** `npm run build` + `npm start` runs both the frontend and backend together. Use `npm run dev` if you only want the Next.js development server. Set `PORT` and `APP_ORIGIN` together if you run on a different port.

---

## Configuration

Configure server-side credentials in `.env.local` (leave unused providers empty):

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Enables Neon PostgreSQL account and progress persistence |
| `GROQ_API_KEY` / `GROQ_MODEL` | Primary Groq AI requests |
| `GROQ_DISCOVERY_API_KEY` | Optional separate key for career discovery requests |
| `GROQ_BACKUP_API_KEY` | Optional backup Groq key |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Google Gemini AI requests |
| `MISTRAL_API_KEY` / `MISTRAL_MODEL` | Optional backup AI requests |
| `YOUTUBE_API_KEY` | Live lecture and video lookup via YouTube Data API v3 |
| `APP_ORIGIN` | Exact local or deployed origin (without a trailing slash) |
| `DEMO_PASSWORD` | Password for hosted demo access |

Keep all credentials on the server and out of Git.

---

## Automated Checks

Run the test suite to verify the planner, UI rendering, provider routing, quizzes, speech handling, camera lifecycle, and progress storage:

```bash
npm test
```

*(Uses simulated integrations where applicable; live provider calls require valid API configuration.)*

---

## Deployment

### Vercel

Use the Next.js framework preset. The included Vercel configuration builds the frontend and deploys the Express API as a Next.js API function. Use the .next output directory, not out.

Add runtime settings in Vercel's project environment variables, then redeploy. The local .env.local file is excluded from Git and is not uploaded.

- Set APP_ORIGIN to https://skillmirror-zeta.vercel.app for this deployment.
- Configure GROQ_API_KEY and GROQ_MODEL and/or GEMINI_API_KEY and GEMINI_MODEL for AI features.
- Set DATABASE_URL for Neon accounts and progress, and YOUTUBE_API_KEY for video lookup.
- MISTRAL_API_KEY and MISTRAL_MODEL optionally enable the backup provider.
- Leave DEMO_PASSWORD unset for a public student portal. Setting it enables an additional Basic authentication gate.

After deploying, /api/features should return JSON. Availability flags indicate configuration, so also try a real Mira question. Neon account tables must exist before registration can work.

### Persistent Node.js hosting

Deploy on a host that runs a persistent **Node.js** server:

1. Install dependencies with `npm ci`
2. Build with `npm run build`
3. Start with `npm start`
4. Set your server-side environment variables and configure `APP_ORIGIN` to your public HTTPS origin.

Static-only hosting cannot run the backend API routes or account storage.

---

## Project Structure

- `app/` — Next.js interface, career discovery, roadmap, study planner, quizzes, and 3D interviewer
- `backend/` — Express API routes, AI/YouTube provider integrations, and database migrations
- `public/` — Logos, illustrations, icons, and 3D `.glb` models
- `checks/` — Automated test scripts

Asset credits and licences are listed in `public/credits.txt` and `public/icons/LICENSE.txt`.
