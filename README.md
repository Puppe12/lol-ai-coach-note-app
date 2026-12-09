# LoL AI Coach

A personal full-stack project for League of Legends players who want to improve through deliberate practice. Instead of relying only on match statistics, the application helps players capture their own observations, review recurring patterns and turn those observations into actionable training goals.

The project explores how LLMs can be integrated into a conventional web application using Azure OpenAI, multimodal inputs, application-specific prompts, structured responses and user data.

## Features

- **Game journal:** record matchups, outcomes, what went well and what needs improvement. Browse and filter previous notes by date and match outcome.
- **Screenshot analysis:** extract match details, team compositions and the player's matchup from an uploaded game screenshot using a vision-capable model.
- **Automatic tagging:** classify notes into gameplay topics using an LLM.
- **Note summarization:** combine selected notes into an overview of recurring strengths and improvement areas.
- **Personalized training goals:** generate suggested goals and practice plans using recent notes; select and save primary and secondary goals.
- **Embeddings:** generate and store note embeddings in MongoDB as groundwork for future semantic retrieval.
- **Authentication:** Auth.js with GitHub, Google and email sign-in, database sessions and user-specific notes and goals.

## Architecture and technology

| Area | Technologies |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, Mantine, Tailwind CSS |
| Backend | Next.js Route Handlers, Node.js |
| AI | Azure OpenAI, OpenAI SDK, text and vision models, embeddings |
| Data | MongoDB |
| Authentication | Auth.js / NextAuth, MongoDB adapter, OAuth, email |
| Validation | Zod |

The backend calls Azure-hosted models directly through the OpenAI SDK. For summarization and goal generation, it retrieves the relevant user's notes from MongoDB and constructs prompts using that context. Model responses are parsed as JSON and validated with Zod in the main AI flows before they are returned to the frontend.

```mermaid
flowchart TD
    UI[Next.js / React UI] --> API[Next.js route handlers]
    API --> DB[(MongoDB)]
    API --> AI[Azure OpenAI]
    DB --> API
    AI --> V[JSON parsing and validation]
    V --> API
```

### AI implementation

| Endpoint | Responsibility |
| --- | --- |
| [POST /api/draft](app/api/draft/route.ts) | Multimodal screenshot analysis and extraction of structured match data |
| [POST /api/autotag](app/api/autotag/route.ts) | Tag generation and explanations |
| [POST /api/notes](app/api/notes/route.ts) | Note validation, automatic tagging, embedding generation and persistence |
| [POST /api/notes/summarize](app/api/notes/summarize/route.ts) | Summarization of selected user notes |
| [POST /api/goals](app/api/goals/route.ts) | Training recommendations based on up to 20 recent user notes |
| [POST /api/goals/save](app/api/goals/save/route.ts) | Persist selected training goals |
| [POST /api/embedding](app/api/embedding/route.ts) | Standalone text embedding generation |

## Local development

Prerequisites: Node.js (the repository's `.nvmrc` specifies v24.12.0), npm, a MongoDB instance, Azure OpenAI deployments for text, vision and embeddings, and credentials for the configured authentication providers.

```bash
git clone https://github.com/Puppe12/lol-ai-coach-note-app.git
cd lol-ai-coach-note-app
nvm use
npm ci
```

Create a `.env.local` file with your own configuration:

```dotenv
MONGODB_URI=
MONGODB_DB=lolcoach

AZURE_OPENAI_ENDPOINT=
AZURE_OPENAI_API_KEY=
AZURE_OPENAI_GPT4O_MINI=
AZURE_OPENAI_DEPLOYMENT_VISION=
AZURE_OPENAI_EMBEDDINGS=
AZURE_OPENAI_EMBEDDING=

AUTH_SECRET=
GITHUB_ID=
GITHUB_SECRET=
GMAIL_ID=
GMAIL_SECRET=
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=
```

Use the Azure resource endpoint and deployment names rather than model display names. The current implementation references both singular and plural embedding environment variables; set both to the same deployment name. Configure OAuth callback URLs for your local Auth.js instance. Never commit credentials.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other available commands: `npm run build`, `npm run lint`, `npm run format:check`.

## Project status

This is an experimental personal project, not a production-ready coaching service. The current implementation uses database-supplied context and stores embeddings, but does not yet implement vector-search-based RAG. Planned improvements include retrieval-augmented feedback, prompt refinement, better note-taking UX, goal-system refactoring and team/coach support. See [ROADMAP.md](ROADMAP.md).

The application is an independent fan project and is not affiliated with Riot Games.
