# EduPath Cambodia Backend

EduPath Cambodia helps students explore universities, compare majors, find scholarships and events, and get AI guidance. This repository contains the Express REST API and a separate Gemini service. The API uses Sequelize and the MySQL driver to store accounts, catalog entries, saved items, and registrations.

[Local Swagger UI](http://localhost:5002/api-docs/) · [API reference](#api-reference) · [AI service guide](Ai_Service/README.md) · [Troubleshooting](#troubleshooting)

## Local setup

Use **Node.js 24** with npm and an existing **MySQL 8** or **TiDB** database. The examples use PowerShell from the repository root. For a fresh setup, create an empty development database and give the application user permission to create tables and indexes.

| Component | Local address | Configuration |
| --- | --- | --- |
| Frontend | http://localhost:5173 | Separate Vite project |
| REST API | http://localhost:5002/api | Backend `PORT=5002` |
| Swagger UI | http://localhost:5002/api-docs/ | Same port as the API |
| AI service | http://127.0.0.1:5001/health | Backend `AI_SERVICE_URL` |

The API defaults to port `5000`. This guide uses `5002` so the local server can run alongside the Docker Compose backend on `5000`.

### 1. Install both packages

Each service has its own `package.json` and lockfile.

```powershell
npm ci
npm ci --prefix Ai_Service
```

### 2. Configure the backend

Create `.env` in the repository root. If the file already exists, update only the settings you need. Replace the example values and keep credentials out of Git.

```dotenv
NODE_ENV=development
PORT=5002
FRONTEND_URL=http://localhost:5173
CORS_ORIGIN=http://localhost:5173

DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=edupath_dev
DB_USER=edupath
DB_PASSWORD=replace_with_database_password
DB_SSL=false

ACCESS_TOKEN_SECRET=replace_with_a_random_secret
AI_SERVICE_URL=http://127.0.0.1:5001
```

Generate a value for `ACCESS_TOKEN_SECRET` with Node.js.

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

For **TiDB Cloud**, use the host, port, database, and credentials from your connection settings. Set `DB_SSL=true` for TLS. The runtime database client verifies the server certificate.

| Optional setting | When to set it |
| --- | --- |
| `EMAIL_USER`, `EMAIL_PASS` | Gmail credentials for verification and password reset emails. Links point to `FRONTEND_URL`. |
| `GOOGLE_CLIENT_ID` | Google sign-in. Use the same client ID as the frontend. |
| `COOKIE_SAME_SITE` | Override the refresh cookie policy. The defaults are `lax` in development and `none` in production. |
| `AI_SERVICE_TIMEOUT_MS` | Override the API's 30,000 ms timeout for AI requests. |
| `INTERNAL_SERVICE_KEY` | Set the value the API sends in the `X-Internal-Service-Key` header to the AI service. |
| `RENDER_EXTERNAL_URL` | Override the server URL shown in Swagger. |

### 3. Configure AI guidance

If you already have a running AI service, point `AI_SERVICE_URL` to it. Otherwise, create the local service configuration.

```powershell
if (!(Test-Path Ai_Service/.env)) {
    Copy-Item Ai_Service/.env.example Ai_Service/.env
}
```

Set `GEMINI_API_KEY` in `Ai_Service/.env`. The local AI service requires this key outside test mode. See [the example configuration](Ai_Service/.env.example) for model selection, retries, and request limits.

### 4. Start the API

```powershell
npm run dev
```

The server connects to the database, calls `sequelize.sync()` to create missing model tables, then checks the AI service at `/health`. If that check fails, it attempts to start the bundled service. The API can start even if the AI process fails, so check both services.

For a single run without automatic restarts, use `npm start`.

### 5. Verify the connection

Open [Swagger UI](http://localhost:5002/api-docs/) or run these read-only checks in another terminal.

```powershell
$api = 'http://localhost:5002/api'
(Invoke-RestMethod "$api/homepage").data.stats
(Invoke-RestMethod "$api/universities?location=Phnom%20Penh&type=public&page=1&limit=5").pagination
(Invoke-RestMethod "$api/ai/health").data.status
```

The three requests return catalog counts, pagination details, and AI availability. A new database may have zero records. Startup creates tables without importing catalog data.

### 6. Connect the frontend

In the **frontend** project's `.env.development.local`, set the API base URL and restart Vite.

```dotenv
VITE_API_BASE_URL=http://localhost:5002/api
```

If you run both the Docker and local backends, check which one the browser uses. The two instances can connect to different databases.

## Admin account

After the first successful startup, set a unique email and password in the backend `.env`. The name and phone are optional.

```dotenv
ADMIN_NAME="EduPath Admin"
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_a_unique_password
ADMIN_PHONE=012000000
```

**Check the target database and email before running the seeder.** If the email already exists, [the seeder](src/seeders/admin.js) changes that account's role to `admin`, replaces its password, updates its name and phone, and marks its email as verified. If the email is new, it creates a verified admin. Set your own credentials to avoid the built-in defaults.

```powershell
npm run seed:admin
```

Sign in with the configured account at [the admin dashboard](http://localhost:5173/admin).

## API reference

All paths below are relative to `/api`. Use [Swagger UI](http://localhost:5002/api-docs/) for request schemas and [the frontend integration guide](FRONTEND_API_GUIDE.md) for examples.

| Area | Requests | Access |
| --- | --- | --- |
| Discovery | `GET /homepage`, `GET /universities/filters` | Public |
| Catalog | `GET /universities`, `GET /majors`, `GET /scholarships`, `GET /events`. Append `/:id` for details. | Public |
| Accounts | `POST /auth/register`, `POST /auth/login`, `POST /auth/google`, `GET /auth/verify-email` | Public |
| Passwords | `POST /auth/forgot-password`, `POST /auth/reset-password`, `PUT /auth/change-password` | Changing a password requires sign-in |
| Profiles | `GET` or `PATCH /users/profile` and `/students/profile` | Signed-in user or student, respectively |
| Shortlist | `GET` or `POST` on `/saved-universities`, `/saved-majors`, `/saved-scholarships`, `/saved-events`. Use `DELETE /saved-majors/:id` and equivalent paths to unsave. | Student |
| Event registration | `GET /events/:id/registration`, `POST /events/:id/registration` | Student |
| Newsletter | `POST /newsletter/subscriptions` | Public |
| AI guidance | `GET /ai/health`, `GET /ai/major-assessment/questions`, `POST /ai/major-assessment/analyze`, `POST /ai/chat`, `POST /ai/recommend-major`, `POST /ai/generate` | Public API routes |

### Authentication

1. Register a student and verify the email address, or use an existing verified account.
2. Send `email` and `password` as JSON to `POST /api/auth/login`. The response contains `user` and a 15-minute `accessToken`. The server also sets an HTTP-only `refreshToken` cookie for seven days.
3. Send the access token as `Authorization: Bearer <accessToken>` on protected requests. In Swagger, use **Authorize** and paste the access token.
4. Use `POST /api/auth/refresh` to rotate the refresh cookie and get a new access token. Use `POST /api/auth/logout` to revoke the refresh session. Browser clients must include credentials for cookie-based requests.

### Admin catalog operations

Create records with `POST` on the collection. Update universities with `PATCH /universities/:id` and other catalog records with `PUT` on the item path. Use `DELETE /:collection/:id` for majors, scholarships, and events.

For universities, the dashboard checks `GET /universities/:id/guarded-delete` before sending `DELETE` to the same path. The backend checks for linked records inside a transaction. A `409` means the university still has references. A `503` means the server could not verify that deletion was safe. The TiDB path requires version 8.5 or later, enabled foreign-key checks, pessimistic transactions, and the expected relationship metadata.

## Database maintenance

| Command | Effect |
| --- | --- |
| `npm run db:discovery` | Creates missing university, major, and university–major tables only. |
| `npm run migrate` | Applies pending Sequelize CLI migrations. |
| `npm run migrate:undo` | Reverts the latest CLI migration. Review its `down` function first because it may drop data. |

For a fresh local database, use the startup procedure above. For an existing database, inspect the schema and migration history before applying migrations. Startup synchronization does not record migrations in `SequelizeMeta`, and some older migrations assume tables such as `users` already exist.

The runtime uses [database.js](src/config/database.js). The migration CLI uses [config.cjs](src/config/config.cjs), which defines the `development` environment. When SSL is enabled, the CLI currently disables certificate verification. Review this difference before running migrations against a remote database.

## Tests

For a quick check that uses a mock discovery repository, run `npm run test:discovery`. To exercise the university deletion guards with module mocks, run the following on Node.js 24.

```powershell
node --experimental-test-module-mocks --test test/universityDelete.test.js
```

**Use a dedicated test database for integration tests.** These suites create, update, and delete records. The API suite also exercises email flows. Use test email credentials or a stubbed mail transport.

1. Create an empty `edupath_test` database. In two fresh terminals, set the same test database connection settings and access-token secret. Run the following in **both** terminals, adjusting the connection values as needed.

   ```powershell
   $env:NODE_ENV = 'test'
   $env:DB_HOST = '127.0.0.1'
   $env:DB_PORT = '3306'
   $env:DB_NAME = 'edupath_test'
   $env:DB_USER = 'edupath_test'
   $env:DB_PASSWORD = 'replace_with_test_database_password'
   $env:DB_SSL = 'false'
   $env:ACCESS_TOKEN_SECRET = 'replace_with_shared_test_secret'
   $env:PORT = '5058'
   $env:TEST_API_URL = 'http://127.0.0.1:5058'
   ```

2. In the first terminal, run `npm start` and wait for the server to listen on port `5058`.
3. The [API suite](test/api.complete.test.js) expects a university with ID `1` and no university with ID `99999`. For a fresh test database, run this once in your SQL client after the server creates the tables.

   ```sql
   INSERT INTO edupath_test.universities
     (id, name, slug, type, province, createdAt, updatedAt)
   VALUES
     (1, 'Test Institute of Technology', 'test-institute', 'public', 'Phnom Penh', NOW(), NOW());
   ```

4. In the second terminal, choose a test command.

| Command | Coverage |
| --- | --- |
| `npm run test:api` | Authentication, profiles, and discovery against the running API. `TEST_API_URL` defaults to `http://127.0.0.1:5000` and excludes `/api`. |
| `npm run test:ai` | AI gateway and service tests. Live Gemini tests run when a key is available, including one loaded from `Ai_Service/.env`. |
| `npm test` | All tests discovered by Node. Some mock-based tests require the experimental flag shown above. |

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `EADDRINUSE` | Check which process owns `PORT`. The included Compose file maps `5000:5000` and reads `.env.docker`. Keep the frontend URL aligned with the backend you start. |
| Database connection retries | Check the database exists, credentials, host, port, and `DB_SSL`. The server tries ten times with five seconds between attempts. |
| Admin login fails after seeding | Compare the database used by the seeder with the one serving the frontend. Check the API's homepage counts before rerunning the seeder. |
| `Cannot find package '@google/genai'` | Run `npm ci --prefix Ai_Service` from the backend root. |
| AI reports `offline` | Check `AI_SERVICE_URL`, the service's `/health` response, and `GEMINI_API_KEY`. Run `npm start --prefix Ai_Service` separately to see startup errors. |
| Refresh fails in the browser | Include credentials and use the same hostname consistently. Production refresh cookies require HTTPS. |

## Code map

- [src/server.js](src/server.js) starts the database connection, AI service, and HTTP listener.
- [src/app.js](src/app.js) mounts middleware, routes, Swagger, and error handlers. The current CORS callback accepts unlisted origins even when `CORS_ORIGIN` is set.
- [src/Route](src/Route) defines endpoints and Swagger annotations. [Controllers](src/controller) handle HTTP requests and [services](src/service) implement application logic.
- [Models](src/model), [repositories](src/repository), and [migrations](src/migrations) define storage and database operations.
- [Ai_Service](Ai_Service) contains the Gemini service. The [backend tests](test) and [AI service tests](Ai_Service/test) cover both applications.
