# SkillMirror

SkillMirror helps students explore careers, follow a learning roadmap and prepare for interviews and job applications.

## Features

- Career discovery with follow-up questions and written or spoken answers.
- Career selection, personalised roadmaps and daily learning activities.
- Video resources, reading material, topic quizzes and revision.
- Mock interviews with a 3D interviewer, speech support and optional camera preview.
- Separate Job Fit and Resume Review pages.
- Ask Mira, an animated introduction, responsive navigation and dark mode.

The Demo Account uses Asha's sample profile and stores progress in the current browser. Registered accounts save progress in Neon.

## Run locally

Use Node.js 24 and npm.

1. Run npm ci.
2. Copy .env.example to .env.local and configure the services you want to use.
3. For a new Neon database, run npm run migrate with a connection that has schema permissions.
4. Run npm run build.
5. Run npm start and open http://localhost:3000.

Set PORT and APP_ORIGIN together to use another port. The build-and-start commands run the frontend and backend together. The npm run dev command starts the frontend development server.

## Configuration

- DATABASE_URL enables Neon PostgreSQL persistence.
- Groq and Gemini use their respective API keys and configured model IDs.
- GROQ_DISCOVERY_API_KEY optionally separates career discovery requests.
- MISTRAL_API_KEY and MISTRAL_MODEL optionally enable backup AI requests.
- YOUTUBE_API_KEY enables video lookup.
- APP_ORIGIN specifies the exact local or deployed origin.

Keep credentials on the server and out of Git. Bedrock remains disabled.

## Checks

Run npm test. Tests cover the planner, UI rendering, provider routing, quizzes, speech handling, camera lifecycle and progress storage using simulated integrations where applicable. Live services require valid configuration.

## Deployment

Use a host that runs a persistent Node.js server. Install with npm ci, build with npm run build, then start with npm start. Configure private server credentials in the host environment and set APP_ORIGIN to the public HTTPS origin. Static hosting alone cannot run the API or account storage.

## Project structure

- app/ contains the interface, planner and learning features.
- backend/ contains API routes, provider integrations and migrations.
- public/ contains app logos, illustrations, icons and 3D models.
- checks/ contains automated checks.

Asset credits and licences are in public/credits.txt and public/icons/LICENSE.txt.
