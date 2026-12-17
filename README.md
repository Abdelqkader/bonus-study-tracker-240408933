# Study Tracker

**CMP309 Web Programming – Bonus Assignment** · Abdulkader Almslem · 240408933

Repository: <https://github.com/Abdelqkader/bonus-study-tracker-240408933>

Study Tracker organises study work: a **course** (for example *Web Programming*, code `CMP309`) groups **tasks**, and every task has a status `todo`, `doing` or `done` and an optional due date.

| Part | Technology |
|---|---|
| Client | React 19 (function components, hooks), React Router, Vite, Fetch API |
| Web server / reverse proxy | nginx (unprivileged official image) |
| API | Node.js 24, Express 5, ES modules |
| Database | MongoDB 8 (official image) with Mongoose 9 |
| Packaging | Dockerfiles (multi-stage) + Docker Compose (`compose.yaml`) |

```
browser ──► nginx :8080 (published) ──► /            built React files (try_files → index.html)
                                    └─► /api/...     api:3000  (Express, not published)
                                                        └─► mongo:27017 (authenticated, not published, named volume)
```

---

## 1. Run the whole stack from a clean clone

Requirements: Docker with the Compose plugin.

```bash
git clone https://github.com/Abdelqkader/bonus-study-tracker-240408933.git study-tracker
cd study-tracker
cp .env.example .env        # then edit .env and put real values
docker compose up -d --build
docker compose exec api node seed.js      # optional: example courses and tasks
```

Open **http://localhost:8080** (or the port you set in `HTTP_PORT`).

Variables of the root `.env` (all documented in `.env.example`):

| Variable | Meaning |
|---|---|
| `MONGO_ROOT_USER` | MongoDB root user, created on the first start of the `mongo` container |
| `MONGO_ROOT_PASSWORD` | Its password (use a long random value, letters and digits only because it is placed in a connection URI) |
| `MONGO_DB` | Database used by the API (default `study_tracker`) |
| `HTTP_PORT` | Port of your computer that nginx is published on (default `8080`) |

Compose builds the API's `MONGODB_URI` from these values; nothing secret is written in `compose.yaml`. If a required variable is missing, `docker compose` stops with a message (`${VAR:?...}`).

Useful commands:

```bash
docker compose ps                 # state of the three services
docker compose logs -f api        # API logs
docker compose down               # stop and remove containers (data stays in the volume)
docker compose down -v            # ... and ALSO delete the database volume
```

## 2. Run without Docker (development)

You need Node.js 24 and a MongoDB you can reach (for example a local container:
`docker run -d --name dev-mongo -e MONGO_INITDB_ROOT_USERNAME=dev -e MONGO_INITDB_ROOT_PASSWORD=devpass -p 127.0.0.1:27017:27017 mongo:8`).

```bash
# API – http://localhost:3000
cd server
cp .env.example .env              # set MONGODB_URI, e.g. mongodb://dev:devpass@localhost:27017/study_tracker?authSource=admin
npm install
npm run dev                       # node --env-file=.env --watch server.js
npm run seed                      # optional example data

# Client – http://localhost:5173 (second terminal)
cd client
npm install
npm run dev
```

The client only calls relative URLs (`/api/...`). In development the **Vite proxy** (`vite.config.js`) forwards `/api` to `http://localhost:3000`; in the Compose stack **nginx** does the same job. So the client code never contains a host name or a port, and there is no CORS.

**Loading the `.env` file:** I use Node's built-in **`--env-file`** option (in the `dev` and `seed` npm scripts) instead of `dotenv`. It needs no extra package, and it keeps loading the file outside the code: `config.js` only reads `process.env`, so in a container (where Compose supplies the variables and there is no `.env` file) exactly the same code runs with `npm start` / `node server.js`.

## 3. File organisation

```
study-tracker/
├─ compose.yaml            three services: nginx, api, mongo + named volume mongo-data
├─ .env.example            variables of the root .env used by Compose
├─ server/
│  ├─ config.js            the ONLY reader of process.env: checks required vars (exit 1), converts PORT, frozen object
│  ├─ app.js               builds the Express app: json parser, routers under /api, notFound, errorHandler (last)
│  ├─ server.js            connects to MongoDB (with retries), syncs indexes, then listens on 0.0.0.0
│  ├─ seed.js              idempotent example data (upserts by course code and by course + title)
│  ├─ models/
│  │  ├─ toJSON.js         shared transform: id instead of _id, no __v
│  │  ├─ Course.js         name (2–80), code (upper case, unique index)
│  │  └─ Task.js           title (1–120), course ref, status enum, dueDate
│  ├─ routes/
│  │  ├─ courses.js        /api/courses router (CRUD, 409 when deleting a course that has tasks)
│  │  ├─ tasks.js          /api/tasks router (filters, pagination, populated course, 404 unknown course)
│  │  └─ pick.js           copies only the allowed body fields (id, createdAt, updatedAt are ignored)
│  ├─ middleware/
│  │  ├─ HttpError.js      error class with status, message, details
│  │  ├─ notFound.js       every unmatched URL → HttpError 404 "Cannot GET /api/..."
│  │  └─ errorHandler.js   the single 4-parameter error handler → { error: { status, message, details } }
│  ├─ Dockerfile           multi-stage: deps (npm ci --omit=dev) → runtime as user "node"
│  └─ .dockerignore        keeps node_modules, .env out of the image
└─ client/
   ├─ src/api/             request.js (fetch wrapper, throws ApiError with the server message), courses.js, tasks.js
   ├─ src/pages/           TasksPage (/), CoursePage (/courses/:id), NotFoundPage, useTasks hook
   ├─ src/components/      TaskList, TaskItem, TaskForm, CoursesPanel, Pager, StatusMessage (loading / error)
   ├─ nginx.conf           static files + try_files fallback + /api/ reverse proxy to api:3000
   ├─ Dockerfile           multi-stage: node build → nginx-unprivileged runtime
   └─ vite.config.js       dev server with the /api proxy
```

### API summary

| Method and path | Success | Errors |
|---|---|---|
| `GET /api/courses` | 200 | |
| `GET /api/courses/:id` | 200 | 400, 404 |
| `POST /api/courses` | 201 | 400, 409 |
| `PATCH /api/courses/:id` | 200 | 400, 404, 409 |
| `DELETE /api/courses/:id` | 204 | 400, 404, 409 (course still has tasks) |
| `GET /api/tasks?status=&course=&page=&limit=` | 200 `{ items, page, limit, total }` | 400 |
| `GET /api/tasks/:id` | 200 | 400, 404 |
| `POST /api/tasks` | 201 | 400, 404 (unknown course) |
| `PATCH /api/tasks/:id` | 200 | 400, 404 |
| `DELETE /api/tasks/:id` | 204 | 400, 404 |

Every error has the same shape:

```json
{ "error": { "status": 400, "message": "Validation failed", "details": [ { "field": "title", "message": "Title is required" } ] } }
```
