# Prompt Pantry

Prompt Pantry is a human-operated prompt library, not a chatbot. Save and organize reusable instructions, fill in their `{{variables}}`, preview the result, and copy a version to use in ChatGPT or another AI tool. Gemini is an optional helper that can rewrite a prompt when you choose to use it; the library itself works without AI.

## Features

- Create, edit, search, categorize, favorite, and delete reusable prompts.
- Add short descriptions and tags to make a prompt easy to find later.
- Use `{{variable}}` placeholders, fill them in a preview, and copy the customized prompt.
- Optionally polish prompt wording with Google Gemini; the API key remains on the server.
- Keep the prompt library usable without a Gemini key.
- Validate API inputs and return useful errors for unavailable database or AI services.

## Technology and architecture

- **MongoDB / Mongoose** — persistent prompt library and schema validation.
- **Express 5 / Node.js** — REST API, validation, and server-side Gemini integration.
- **React 19 / Vite** — responsive single-page app and prompt preview.
- **Google Gemini API (optional)** — rewrites prompts according to an optional improvement goal.
- **Node built-in test runner** — API and validation tests.

```text
client/  React app, styles, and prompt API client
server/  Express app, prompt routes, Mongoose model, and validation
```

The browser uses `GET /api/prompts`, `POST /api/prompts`, `PATCH /api/prompts/:id`, `DELETE /api/prompts/:id`, and `POST /api/prompts/optimize`. MongoDB credentials and the optional Gemini API key are read by the server only. `GET /api/health` reports database connectivity and whether AI polish is configured.

## Requirements

- Node.js 20.19+ or 22.12+ and npm.
- MongoDB running locally, or a MongoDB Atlas connection string.
- Optional: a Gemini API key for AI prompt polish.

## Setup and run

1. Copy `server/.env.example` to `server/.env`.
2. Set `MONGODB_URI` in `server/.env` to your MongoDB connection string.
3. To enable AI polish, set `GEMINI_API_KEY` to a key from [Google AI Studio](https://aistudio.google.com/app/apikey). Keep this secret out of Git. The model defaults to `gemini-2.5-flash`; `GEMINI_MODEL` can override it.
4. From the project root, install dependencies and start both apps:

   ```sh
   npm install
   npm run dev
   ```

5. Open [http://localhost:5173](http://localhost:5173). The API listens on [http://localhost:5000](http://localhost:5000).
6. To check database and AI configuration, visit [http://localhost:5000/api/health](http://localhost:5000/api/health).

Optional environment settings: `PORT` (API port), `CLIENT_ORIGIN` (allowed browser origin), and `VITE_API_URL` (client API base URL). Set `VITE_API_URL` in `client/.env.local` if the API is hosted elsewhere.

## Demo walkthrough

1. Create a prompt such as “Friendly technical explainer,” choose a category, and add tags.
2. Put placeholders like `{{topic}}` and `{{audience}}` in the prompt body and save it.
3. Select the saved prompt, fill in its generated variable fields, and copy the customized preview.
4. Star the prompt, use search/categories to find it, and edit or delete it.
5. If Gemini is configured, add a polish goal such as “Make it more concise,” apply the rewrite, review it, and save.

## Tests and build

```sh
npm test
npm run build
```

Tests cover prompt validation, filtering errors, unavailable-AI behavior, and API error responses. They do not require a live MongoDB instance or Gemini API key.

## AI development experience

Prompt Pantry is a human-operated prompt library, not an AI chatbot. People create and manage their own prompt templates; the optional Gemini integration only rewrites a template when the user asks it to. In this development session, the Code0 extension was not used; I have not claimed Code0 activities on someone else’s behalf. For the assessment, use Code0 yourself to inspect the project and document 3–5 activities you actually performed and independently verified, for example:

1. Ask Code0 to trace the save-and-reuse flow from the React form to the MongoDB model; compare its explanation with the route and model code.
2. Ask it to review placeholder extraction and substitution; test duplicate, missing, and filled `{{variables}}` in the browser.
3. Ask it to review API validation and error handling; verify edge cases with `npm test`.
4. With a Gemini key configured, ask it to trace the server-side AI polish request; verify the key stays on the server and test the response in the UI.
5. Ask it to review keyboard and narrow-screen usability; inspect any adopted change at desktop and mobile widths.

Record which suggestions you accepted or rejected and what you personally verified. Do not list these suggested activities as completed until you have done them in Code0.

## Known limitations

- No authentication or user separation; this demo is intended for local use, not private shared data.
- Gemini polish requires a valid API key, network access, and available provider quota.
- Automated tests do not send live requests to Gemini or run database integration fixtures.
- No hosted demo or public GitHub repository is linked yet; publishing requires a configured GitHub repository and credentials.
