# Team Task Manager

A full-stack web application for managing teams and tasks. Built with React + Tailwind CSS (frontend) and Node.js + Express + PostgreSQL (backend), deployed on Google Cloud Platform via Cloud Run.

---

## Features

- **Authentication** — Register/login with PassportJS + HTTP-only session cookies
- **Teams** — Create teams, manage members, role-based access (owner/member)
- **Tasks** — Create, assign, update, delete tasks with status and priority
- **Search & Filter** — Filter tasks by team, assignee, status, priority, or keyword
- **Responsive UI** — Clean sidebar layout that works on mobile and desktop
- **Bonus: Due-date reminders** — Banner on dashboard for tasks due within 48 hours
- **Bonus: Role-based access** — Only team owners can delete teams or manage members
- **Bonus: Email invite (stubbed)** — Invite flow UI with no SMTP required

---

## Tech Stack

| Layer         | Technology                                          |
|---------------|-----------------------------------------------------|
| Frontend      | React 18, Vite, Tailwind CSS, React Router v6, Axios |
| Backend       | Node.js 20, Express 4, PassportJS, express-session  |
| Database      | PostgreSQL (GCP Cloud SQL)                          |
| Auth          | Passport local strategy, bcryptjs, HTTP-only cookies |
| Session store | connect-pg-simple (PostgreSQL) / MemoryStore (dev)  |
| Validation    | Joi                                                 |
| Deployment    | Docker + GCP Cloud Run (backend + frontend)         |

---

## Project Structure

```
team-task-manager/
├── backend/
│   ├── src/
│   │   ├── app.js                    # Express entry point
│   │   ├── config/
│   │   │   ├── db.js                 # PostgreSQL pool
│   │   │   └── passport.js           # PassportJS local strategy
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── teamsController.js
│   │   │   ├── tasksController.js
│   │   │   └── inviteController.js   # Bonus: stubbed invite
│   │   ├── middleware/
│   │   │   ├── auth.js               # requireAuth, requireTeamOwner
│   │   │   └── errorHandler.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── teams.js
│   │   │   └── tasks.js
│   │   ├── validators/
│   │   │   └── schemas.js            # Joi schemas
│   │   └── db/
│   │       └── migrate.js            # DB schema migration
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/                      # Axios service modules
│   │   ├── components/
│   │   │   ├── layout/               # Layout, ProtectedRoute
│   │   │   ├── tasks/                # TaskModal
│   │   │   └── ui/                   # Modal, Spinner
│   │   ├── context/
│   │   │   └── AuthContext.jsx       # Global auth state
│   │   ├── pages/
│   │   │   ├── AuthPage.jsx          # Login + Register
│   │   │   ├── DashboardPage.jsx     # Stats + reminders
│   │   │   ├── TeamsPage.jsx
│   │   │   ├── TeamDetailPage.jsx    # Members + tasks + invite
│   │   │   └── TasksPage.jsx         # Full task list + filters
│   │   ├── App.jsx                   # Router
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
│
├── GIT_WORKFLOW.md                   # Branching strategy + PR guide
└── README.md
```

---

## Local Development Setup

### Prerequisites
- Node.js >= 18
- PostgreSQL running locally

### 1. Clone and set up backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env — set DB_PASSWORD and SESSION_SECRET

# Create the database
psql -U postgres -c "CREATE DATABASE team_task_manager;"

# Run migrations (creates all tables)
npm run db:migrate

# Start dev server (http://localhost:5000)
npm run dev
```

### 2. Set up frontend

```bash
cd frontend
npm install
cp .env.example .env
# VITE_API_URL can stay empty — Vite proxies /auth /teams /tasks to localhost:5000

# Start dev server (http://localhost:5173)
npm run dev
```

### 3. Open the app

Visit [http://localhost:5173](http://localhost:5173) — register an account and start creating teams and tasks.

---

## GCP Cloud Run Deployment

### Prerequisites
- `gcloud` CLI installed and authenticated
- GCP project with Cloud SQL (PostgreSQL) instance

### Environment variables

Store secrets in GCP Secret Manager:
```bash
echo -n "your_db_password"    | gcloud secrets create db-password      --data-file=-
echo -n "your_session_secret" | gcloud secrets create session-secret   --data-file=-
```

### Deploy backend

```bash
export PROJECT_ID=your-gcp-project-id
export REGION=us-central1
export DB_INSTANCE=your-cloudsql-instance-name

# Build and push
gcloud builds submit ./backend --tag gcr.io/$PROJECT_ID/ttm-backend

# Deploy
gcloud run deploy ttm-backend \
  --image gcr.io/$PROJECT_ID/ttm-backend \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --add-cloudsql-instances $PROJECT_ID:$REGION:$DB_INSTANCE \
  --set-env-vars NODE_ENV=production \
  --set-env-vars DB_NAME=team_task_manager \
  --set-env-vars DB_USER=postgres \
  --set-env-vars "DB_HOST=/cloudsql/$PROJECT_ID:$REGION:$DB_INSTANCE" \
  --set-secrets DB_PASSWORD=db-password:latest \
  --set-secrets SESSION_SECRET=session-secret:latest \
  --set-env-vars CLIENT_URL=https://your-frontend-url.run.app
```

### Run migrations on Cloud SQL

```bash
# Connect via Cloud SQL Auth Proxy, then:
cd backend && npm run db:migrate
```

### Deploy frontend

```bash
export BACKEND_URL=https://your-backend-url.run.app

# Build and push
gcloud builds submit ./frontend \
  --tag gcr.io/$PROJECT_ID/ttm-frontend \
  --build-arg VITE_API_URL=$BACKEND_URL

# Deploy
gcloud run deploy ttm-frontend \
  --image gcr.io/$PROJECT_ID/ttm-frontend \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --set-env-vars BACKEND_URL=$BACKEND_URL
```

---

## API Reference

### Auth `/auth`

| Method | Endpoint         | Body                     | Description          |
|--------|------------------|--------------------------|----------------------|
| POST   | /auth/register   | name, email, password    | Register + auto-login |
| POST   | /auth/login      | email, password          | Login                |
| POST   | /auth/logout     | —                        | Logout               |
| GET    | /auth/me         | —                        | Current session user |

### Teams `/teams`

| Method | Endpoint                           | Role  | Description              |
|--------|------------------------------------|-------|--------------------------|
| GET    | /teams                             | Any   | List my teams            |
| GET    | /teams/:id                         | Member | Team + members          |
| POST   | /teams                             | Any   | Create team              |
| PUT    | /teams/:id                         | Owner | Update team              |
| DELETE | /teams/:id                         | Owner | Delete team              |
| POST   | /teams/:id/members                 | Owner | Add member by email      |
| DELETE | /teams/:id/members/:userId         | Owner | Remove member            |
| POST   | /teams/:id/invite                  | Owner | Invite via email (stub)  |

### Tasks `/tasks`

| Method | Endpoint     | Query Params                                        | Description        |
|--------|--------------|-----------------------------------------------------|--------------------|
| GET    | /tasks       | team_id, assigned_to, status, priority, search      | List + filter tasks |
| GET    | /tasks/:id   | —                                                   | Task detail        |
| POST   | /tasks       | —                                                   | Create task        |
| PUT    | /tasks/:id   | —                                                   | Update task        |
| DELETE | /tasks/:id   | —                                                   | Delete task        |

---

## Security

- Passwords hashed with **bcryptjs** (12 salt rounds)
- Sessions stored server-side with **HTTP-only cookies** (not accessible via JS)
- All non-auth routes protected by `requireAuth` middleware
- Team-destructive actions protected by `requireTeamOwner` middleware
- Input validated and sanitised with **Joi** on every route
- SQL injection prevented via **parameterised queries** throughout
- `helmet` sets secure HTTP response headers
- CORS restricted to frontend origin only
- Secrets stored in **GCP Secret Manager** (never in env files or code)

---

## Git Workflow

See [GIT_WORKFLOW.md](./GIT_WORKFLOW.md) for the full branching strategy, commit convention, and PR template used in this project.
