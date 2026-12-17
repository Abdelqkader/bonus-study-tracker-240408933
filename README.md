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

---

## 4. Testing evidence (Section 7)

All commands were run on my Mac against the Compose stack (`docker compose up -d --build`, then `docker compose exec api node seed.js`). Some response headers (Date, ETag, Connection...) are left out to keep it short.

### 4.1 `docker compose ps` – only nginx publishes a port

```
$ docker compose ps
NAME                    IMAGE                 COMMAND                  SERVICE   CREATED              STATUS                        PORTS
study-tracker-api-1     study-tracker-api     "docker-entrypoint.s…"   api       About a minute ago   Up About a minute             3000/tcp
study-tracker-mongo-1   mongo:8               "docker-entrypoint.s…"   mongo     About a minute ago   Up About a minute (healthy)   27017/tcp
study-tracker-nginx-1   study-tracker-nginx   "/docker-entrypoint.…"   nginx     About a minute ago   Up About a minute             0.0.0.0:8080->8080/tcp, [::]:8080->8080/tcp
```

`api` shows `3000/tcp` and `mongo` `27017/tcp`: these are only the ports the containers listen on inside the Compose network. Only `nginx` has a mapping to the host (`0.0.0.0:8080->8080/tcp`).

### 4.2 Error responses (one JSON shape)

**Malformed JSON → 400**

```
$ curl -s -i -X POST http://localhost:8080/api/tasks -H 'Content-Type: application/json' -d '{"title": "Broken",'
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":{"status":400,"message":"Invalid JSON","details":[]}}
```

**Malformed id → 400**

```
$ curl -s -i http://localhost:8080/api/tasks/not-an-id
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":{"status":400,"message":"Invalid id","details":[{"field":"id","message":"\"not-an-id\" is not a valid id"}]}}
```

**Unknown id → 404**

```
$ curl -s -i http://localhost:8080/api/tasks/6650f0f0f0f0f0f0f0f0f0f0
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8

{"error":{"status":404,"message":"Task not found","details":[]}}
```

**Validation failure → 400 with the failed fields**

```
$ curl -s -i -X POST http://localhost:8080/api/tasks -H 'Content-Type: application/json' -d '{"title":"","course":"6b240bc81dae1f5a87bb5946","status":"later"}'
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":{"status":400,"message":"Validation failed","details":[{"field":"title","message":"Title is required"},{"field":"status","message":"Status must be one of: todo, doing, done"}]}}
```

**Duplicate course code → 409 (unique index, error 11000)**

```
$ curl -s -i -X POST http://localhost:8080/api/courses -H 'Content-Type: application/json' -d '{"name":"Web Programming again","code":"cmp309"}'
HTTP/1.1 409 Conflict
Content-Type: application/json; charset=utf-8

{"error":{"status":409,"message":"Duplicate value","details":[{"field":"code","message":"This code is already used"}]}}
```

**Deleting a course that still has tasks → 409**

```
$ curl -s -i -X DELETE http://localhost:8080/api/courses/6b240bc81dae1f5a87bb5946
HTTP/1.1 409 Conflict
Content-Type: application/json; charset=utf-8

{"error":{"status":409,"message":"Course CMP309 still has 4 task(s). Delete its tasks first.","details":[]}}
```

**Unknown URL → 404 (JSON, not HTML)**

```
$ curl -s -i http://localhost:8080/api/does-not-exist
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8

{"error":{"status":404,"message":"Cannot GET /api/does-not-exist","details":[]}}
```

**Creating a task for a course that does not exist → 404**

```
$ curl -s -i -X POST http://localhost:8080/api/tasks -H 'Content-Type: application/json' -d '{"title":"Ghost","course":"6650f0f0f0f0f0f0f0f0f0f0"}'
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8

{"error":{"status":404,"message":"Course 6650f0f0f0f0f0f0f0f0f0f0 does not exist","details":[]}}
```

### 4.3 Task listing

**Status filter**

```
$ curl -s 'http://localhost:8080/api/tasks?status=doing'
{"items":[{"title":"Finish the project delivery report","course":{"code":"CMP307","name":"Database Management Systems","id":"6b240bc81dae1f5a87bb5947"},"createdAt":"2026-12-17T16:20:24.073Z","dueDate":"2026-12-21T00:00:00.000Z","status":"doing","updatedAt":"2026-12-17T16:20:24.073Z","id":"6b240bc81dae1f5a87bb594d"},{"title":"Build the client Docker image","course":{"code":"CMP309","name":"Web Programming","id":"6b240bc81dae1f5a87bb5946"},"createdAt":"2026-12-17T16:20:24.072Z","status":"doing","updatedAt":"2026-12-17T16:20:24.072Z","id":"6b240bc81dae1f5a87bb594b"}],"page":1,"limit":10,"total":2}
```

**Course filter (limit=3)**

```
$ curl -s 'http://localhost:8080/api/tasks?course=6b240bc81dae1f5a87bb5946&limit=3'
{"items":[{"title":"Write the README evidence","course":{"code":"CMP309","name":"Web Programming","id":"6b240bc81dae1f5a87bb5946"},"createdAt":"2026-12-17T16:20:24.072Z","dueDate":"2026-12-17T00:00:00.000Z","status":"todo","updatedAt":"2026-12-17T16:20:24.072Z","id":"6b240bc81dae1f5a87bb594c"},{"title":"Build the client Docker image","course":{"code":"CMP309","name":"Web Programming","id":"6b240bc81dae1f5a87bb5946"},"createdAt":"2026-12-17T16:20:24.072Z","status":"doing","updatedAt":"2026-12-17T16:20:24.072Z","id":"6b240bc81dae1f5a87bb594b"},{"title":"Write the central error handler","course":{"code":"CMP309","name":"Web Programming","id":"6b240bc81dae1f5a87bb5946"},"createdAt":"2026-12-17T16:20:24.071Z","status":"done","updatedAt":"2026-12-17T16:20:24.071Z","id":"6b240bc81dae1f5a87bb594a"}],"page":1,"limit":3,"total":4}
```

**Page two with limit=2**

```
$ curl -s 'http://localhost:8080/api/tasks?page=2&limit=2'
{"items":[{"title":"Revise normalisation","course":{"code":"CMP307","name":"Database Management Systems","id":"6b240bc81dae1f5a87bb5947"},"createdAt":"2026-12-17T16:20:24.074Z","status":"todo","updatedAt":"2026-12-17T16:20:24.074Z","id":"6b240bc81dae1f5a87bb594f"},{"title":"Record the demo video","course":{"code":"CMP307","name":"Database Management Systems","id":"6b240bc81dae1f5a87bb5947"},"createdAt":"2026-12-17T16:20:24.073Z","dueDate":"2026-12-20T00:00:00.000Z","status":"todo","updatedAt":"2026-12-17T16:20:24.073Z","id":"6b240bc81dae1f5a87bb594e"}],"page":2,"limit":2,"total":9}
```

**Invalid query value → 400**

```
$ curl -s -i 'http://localhost:8080/api/tasks?status=later&limit=500'
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":{"status":400,"message":"Invalid query parameters","details":[{"field":"status","message":"status must be one of: todo, doing, done"}]}}
```

Tasks are sorted newest first, and the `course` field is the course object (`id`, `name`, `code`).

### 4.4 Persistence across `docker compose down`

```
$ curl -s -X POST http://localhost:8080/api/tasks -H 'Content-Type: application/json' -d '{"title":"Survive docker compose down","course":"6b240bc81dae1f5a87bb5946"}'
{"title":"Survive docker compose down","course":{"code":"CMP309","name":"Web Programming","id":"6b240bc81dae1f5a87bb5946"},"status":"todo","createdAt":"2026-12-17T16:21:36.485Z","updatedAt":"2026-12-17T16:21:36.485Z","id":"6b240c10de59b969f3d6d17b"}

$ docker compose down
 Container study-tracker-nginx-1 Stopping 
 Container study-tracker-nginx-1 Stopped 
 Container study-tracker-nginx-1 Removing 
 Container study-tracker-nginx-1 Removed 
 Container study-tracker-api-1 Stopping 
 Container study-tracker-api-1 Stopped 
 Container study-tracker-api-1 Removing 
 Container study-tracker-api-1 Removed 
 Container study-tracker-mongo-1 Stopping 
 Container study-tracker-mongo-1 Stopped 
 Container study-tracker-mongo-1 Removing 
 Container study-tracker-mongo-1 Removed 
 Network study-tracker_default Removing 
 Network study-tracker_default Removed 

$ docker compose up -d
 Network study-tracker_default Creating 
 Network study-tracker_default Created 
 Container study-tracker-mongo-1 Creating 
 Container study-tracker-mongo-1 Created 
 Container study-tracker-api-1 Creating 
 Container study-tracker-api-1 Created 
 Container study-tracker-nginx-1 Creating 
 Container study-tracker-nginx-1 Created 
 Container study-tracker-mongo-1 Starting 
 Container study-tracker-mongo-1 Started 
 Container study-tracker-mongo-1 Waiting 
 Container study-tracker-mongo-1 Healthy 
 Container study-tracker-api-1 Starting 
 Container study-tracker-api-1 Started 
 Container study-tracker-nginx-1 Starting 
 Container study-tracker-nginx-1 Started 

$ curl -s 'http://localhost:8080/api/tasks?limit=1'
{"items":[{"title":"Survive docker compose down","course":{"code":"CMP309","name":"Web Programming","id":"6b240bc81dae1f5a87bb5946"},"status":"todo","createdAt":"2026-12-17T16:21:36.485Z","updatedAt":"2026-12-17T16:21:36.485Z","id":"6b240c10de59b969f3d6d17b"}],"page":1,"limit":1,"total":10}
```

The task created before `down` is still the newest task after `up -d`, because MongoDB keeps its files in the named volume `mongo-data`, which `down` does not remove. **`docker compose down -v` would also have deleted the named volume, so the whole database (all courses and tasks, and the root user) would be gone and MongoDB would start empty.**

### 4.5 Client refresh on `/courses/<id>` in the Compose stack

I opened `http://localhost:8080/courses/6b240bc81dae1f5a87bb5946` directly in a new tab (same as pressing F5 on that page). nginx has no file with that path, so `try_files $uri $uri/ /index.html` returned `index.html` with status 200, React Router read the URL and the course page loaded its data from `/api/courses/<id>` and `/api/tasks?course=<id>`:

![Course page after a browser refresh](docs/course-page-after-refresh.jpg)

```
$ curl -s -o /dev/null -w '%{http_code} %{content_type}\n' http://localhost:8080/courses/6b240bc81dae1f5a87bb5946
200 text/html
```

The same works in development: Vite's dev server also falls back to `index.html` for unknown paths, so refreshing `http://localhost:5173/courses/<id>` shows the course page.

### 4.6 A deliberate failure: the API container is stopped

```
$ docker compose stop api
 Container study-tracker-api-1 Stopping 
 Container study-tracker-api-1 Stopped 

$ curl -s -i http://localhost:8080/api/tasks
HTTP/1.1 502 Bad Gateway
Content-Type: application/json

{"error":{"status":502,"message":"The API is not available right now","details":[]}}


$ docker compose start api
 Container study-tracker-mongo-1 Waiting 
 Container study-tracker-mongo-1 Healthy 
 Container study-tracker-api-1 Starting 
 Container study-tracker-api-1 Started 

$ curl -s -o /dev/null -w '%{http_code}
' http://localhost:8080/api/tasks
200
```

With the API stopped, nginx is still running and receives the request, but it cannot open a connection to `api:3000`, so it answers **502 Bad Gateway** (the upstream server is not available). I added an `error_page 502 503 504` rule for `/api/`, so even this answer uses the API's JSON error shape instead of nginx's HTML page. After `docker compose start api` the same request returns 200 again; nobody had to restart nginx.

### 4.7 MongoDB requires authentication

```
$ docker compose exec mongo mongosh --quiet study_tracker --eval 'db.tasks.countDocuments()'
MongoServerError: Command aggregate requires authentication

$ docker compose exec mongo mongosh --quiet -u "$MONGO_ROOT_USER" -p "$MONGO_ROOT_PASSWORD" --authenticationDatabase admin study_tracker --eval 'db.tasks.countDocuments()'
10
```

Without a user, MongoDB refuses the command (`requires authentication`). With the root user from `.env` the same command works. (The variables are read from my shell so the password does not appear here.)

---

## 5. Reasoning questions (Section 8)

**Why are `app.js` and `server.js` separate files?**
`app.js` only describes the application: middleware, routers and error handling. `server.js` does the side effects: it connects to MongoDB, waits for the connection and then calls `listen`. Because of this split the app can be imported without opening a port or a database connection (for example by tests, or by another entry point), and starting/stopping logic (retries, graceful shutdown on SIGTERM) stays in one place and does not mix with the routes.

**Why must the error-handling middleware be registered last? What would happen if it were registered before the routers?**
Express runs middleware in the order of registration, and `next(err)` (or a rejected promise in Express 5) jumps to the next *error* middleware that comes **after** the current position. If the handler were registered before the routers, an error thrown in a route would find no error middleware after it, so Express would use its default handler and send an HTML page with a stack trace (in development) instead of our JSON shape. The not-found middleware also has to be after the routers, otherwise every request would become a 404.

**Why does refreshing the browser on `/courses/:id` return 404 when the server only serves files, and how does `try_files` fix it?**
`/courses/:id` is a route that only exists inside React Router in the browser; there is no file `courses/6b24…` in the `dist` folder. When the user clicks a link, React changes the URL without asking the server, but a refresh sends a real request for that path and a plain file server answers 404. `try_files $uri $uri/ /index.html;` tells nginx to serve the file if it exists, otherwise to answer with `index.html`; the browser then loads the React app, which reads the URL and shows the right page.

**Why does the API connect to `mongo:27017` inside Compose, and why would `localhost:27017` fail?**
Every container has its own network namespace, so inside the API container `localhost` is the API container itself, where nothing listens on 27017. Compose puts all services on one network with an internal DNS server, and each service name (`mongo`) resolves to that service's container. So `mongo:27017` reaches the database container, and it works without publishing the database port to the host.

## 6. Self-study notes

**Waiting for MongoDB in Compose.**
`depends_on` alone only waits until the container is *started*, not until the database accepts connections. A `healthcheck` runs a command in the container (here `mongosh --eval "db.adminCommand('ping').ok"` every 5 s) and marks it `healthy` when the command succeeds; `depends_on: mongo: condition: service_healthy` makes Compose start the API only after that. I used **both** approaches: the healthcheck + `service_healthy` for a clean start order, and a retry loop in `server.js` (20 attempts, 3 s apart) because the database can also be restarted later; with `restart: unless-stopped` the API container also comes back if it ever exits.

**Pagination with Mongoose.**
`find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)` returns one page, and `countDocuments(filter)` returns the total so the client can compute the number of pages; I run both with `Promise.all`. A stable `sort` is required, otherwise the same document can appear on two pages. `limit` needs a maximum (50 here) because a client could otherwise ask for `limit=1000000` and make the server read and send the whole collection, which costs memory and time (an easy denial of service). `skip` still walks over the skipped documents, so very deep pages are slow; an index on the sort field helps.

**Compose environment handling.**
`environment:` sets variables directly in a container (`NODE_ENV: production`). `env_file:` loads every line of a file into the container as variables. `${VARIABLE}` interpolation is different: Compose reads the root `.env` (next to `compose.yaml`) and replaces `${...}` *in the YAML file itself* before anything starts; the values do not automatically go into containers. I use interpolation so the root `.env` is the single place for credentials, and `environment:` to give each container exactly what it needs (for example the API gets only `MONGODB_URI`, not the raw root password variable). `${VAR:?message}` makes Compose stop when a required value is missing, and `${VAR:-default}` gives a default.

## 7. Challenges

- **One error shape for everything.** Express' JSON parser throws its own `SyntaxError` for a broken body; I recognise it by `err.type === 'entity.parse.failed'`. Mongoose `CastError` reports the path `_id`, which I rename to `id` so the details match the public field name.
- **Express 5 and async routes.** No route contains a try/catch: Express 5 forwards rejected promises to the error handler by itself, so the routes just `throw new HttpError(...)` or let Mongoose errors propagate.
- **Validators on update.** `findByIdAndUpdate` skips schema validation unless `runValidators: true` is passed, so I pass it on every update (an invalid status in a PATCH gives 400). Mongoose 9 printed a warning that the `new: true` option is deprecated, so I switched to `returnDocument: 'after'`.
- **Status filter vs. immutable updates.** When the list is filtered by `todo` and a task is changed to `done`, only replacing the item in the array would leave a `done` task in a `todo` list. The hook replaces the item with `map` when it still matches the filter and reloads the page when it does not.
- **nginx and the API container's IP.** nginx resolves `proxy_pass http://api:3000` once at start-up. After re-creating only the API container it could keep an old address, so I use Docker's DNS (`resolver 127.0.0.11`) with a variable in `proxy_pass`, which resolves `api` at request time. I also return the API's JSON error shape when the API is down (502).
- **Non-root images.** The normal nginx image starts as root and listens on 80; I switched to `nginxinc/nginx-unprivileged`, which runs as a normal user and listens on 8080, and the API image runs as the `node` user.
- **Compose project name.** My local folder name contains spaces and brackets, so Compose generated an ugly project name; `name: study-tracker` in `compose.yaml` makes container and volume names the same on every machine.
