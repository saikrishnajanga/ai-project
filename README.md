# Daymark

Daymark is a calm, single-page task planner for people who want a lightweight way to capture the next thing that matters. Add a task, set its priority and optional due date, then keep the list current as work moves along.

## Features

- Create, edit, complete, and delete tasks.
- Add an optional note, priority, and due date.
- Filter by all, to do, in progress, or completed; search titles and notes.
- See overdue tasks and live counts for the current view.
- Validate API inputs and return useful client-visible errors.
- Persist tasks in MongoDB with created and updated timestamps.
- Responsive layout with keyboard-accessible form controls.

## Technology and architecture

- **MongoDB / Mongoose** — task persistence and schema validation.
- **Express 5 / Node.js** — REST API, validation, and centralized error responses.
- **React 19 / Vite** — interactive single-page client.
- **Node built-in test runner** — focused validation tests.

```text
client/  React app, styles, and API client
server/  Express app, task routes, Mongoose model, and validation
```

The browser calls `GET /api/tasks`, `POST /api/tasks`, `PATCH /api/tasks/:id`, and `DELETE /api/tasks/:id`. The server validates and whitelists editable fields before persisting them. `GET /api/health` reports API and MongoDB connection status.

## Requirements

- Node.js 20.19+ or 22.12+ and npm.
- MongoDB running locally, or a MongoDB Atlas connection string.

## Setup and run

1. Copy `server/.env.example` to `server/.env`.
2. Set `MONGODB_URI` in `server/.env` to your local MongoDB URL or Atlas connection string. Keep credentials out of Git.
3. From the project root, install dependencies and start both apps:

   ```sh
   npm install
   npm run dev
   ```

4. Open [http://localhost:5173](http://localhost:5173). The API listens on [http://localhost:5000](http://localhost:5000).
5. To confirm the API and database connection, open [http://localhost:5000/api/health](http://localhost:5000/api/health).

Optional environment settings: `PORT` (API port), `CLIENT_ORIGIN` (allowed browser origin), and `VITE_API_URL` (client API base URL). Set `VITE_API_URL` in `client/.env.local` if the API is hosted elsewhere.

## Demo walkthrough

1. Add “Plan the week,” choose a priority, and optionally set a due date.
2. Add a second task with a short note, then search for a word in either title or note.
3. Switch between task filters, mark a task complete, edit its details, and delete it.
4. Refresh the page to confirm that the tasks remain saved in MongoDB.

## Tests and build

```sh
npm test
npm run build
```

The tests cover server-side payload validation, API error responses, and date/status edge cases. They do not require a running MongoDB instance.

## Code0 development experience

The requested Code0 extension (`frigga.code0`) was installed in VS Code. I did **not** complete a Code0-assisted code activity in this run: the extension pane reported that no repository was connected, and interaction was interrupted by active VS Code user input. I have not represented work by another assistant as Code0 work.

Before using this project as an assessment submission, connect the project in Code0 and perform, independently verify, and record the actual outcome of 3–5 activities such as:

1. Ask Code0 to explain the client/server architecture; compare its answer with `client/src/App.jsx`, `server/src/app.js`, and `server/src/routes/tasks.js`.
2. Ask Code0 to review task input validation and date edge cases; check its findings against `server/src/utils/taskValidation.js` and run `npm test`.
3. Ask Code0 to trace the create/edit/complete/delete UI workflow; verify each action against the API routes and MongoDB.
4. Ask Code0 to identify a UI accessibility or responsive-layout improvement; inspect and test any adopted change at desktop and mobile widths.

Record which suggestions were accepted or rejected and what you personally verified. Do not claim these activities were completed until you have performed them in Code0.

## Known limitations

- No authentication or multi-user separation; run this as a local/demo app, not for private shared data.
- Integration tests against a real MongoDB server are not included; the current automated tests focus on validation.
- No hosted demo or public GitHub repository is linked yet. These require a MongoDB deployment and GitHub publishing credentials/repository setup.
