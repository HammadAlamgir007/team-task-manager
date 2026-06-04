# Team Task Manager — Backend

Node.js + Express REST API with PostgreSQL, PassportJS sessions, and GCP Cloud Run deployment.

---

## Tech Stack

| Layer       | Technology                                    |
|-------------|-----------------------------------------------|
| Runtime     | Node.js 20                                    |
| Framework   | Express 4                                     |
| Auth        | PassportJS (local strategy) + express-session |
| Database    | PostgreSQL (GCP Cloud SQL in production)      |
| Session Store | connect-pg-simple (PostgreSQL) / MemoryStore (dev) |
| Validation  | Joi                                           |
| Security    | bcrypt, helmet, HTTP-only cookies             |
| Deployment  | Docker + GCP Cloud Run                        |

---

## Local Setup

### Prerequisites
- Node.js >= 18
- PostgreSQL running locally

### 1. Install dependencies
```bash
cd backend
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env — set DB_PASSWORD and SESSION_SECRET at minimum
```

### 3. Create the database
```bash
psql -U postgres -c "CREATE DATABASE team_task_manager;"
```

### 4. Run migrations
```bash
npm run db:migrate
```

### 5. Start the dev server
```bash
npm run dev
# Server starts on http://localhost:5000
```

---

## API Reference

### Auth — `/auth`

| Method | Path             | Body                          | Description          |
|--------|------------------|-------------------------------|----------------------|
| POST   | /auth/register   | `name, email, password`       | Register + auto-login |
| POST   | /auth/login      | `email, password`             | Login                |
| POST   | /auth/logout     | —                             | Logout               |
| GET    | /auth/me         | —                             | Current session user |

### Teams — `/teams`

| Method | Path                              | Auth  | Body / Params              | Description              |
|--------|-----------------------------------|-------|----------------------------|--------------------------|
| GET    | /teams                            | ✅    | —                          | List my teams            |
| GET    | /teams/:id                        | ✅    | —                          | Team detail + members    |
| POST   | /teams                            | ✅    | `name, description?`       | Create team              |
| PUT    | /teams/:id                        | Owner | `name?, description?`      | Update team              |
| DELETE | /teams/:id                        | Owner | —                          | Delete team              |
| POST   | /teams/:teamId/members            | Owner | `email`                    | Add member by email      |
| DELETE | /teams/:teamId/members/:userId    | Owner | —                          | Remove member            |

### Tasks — `/tasks`

| Method | Path         | Auth | Query / Body                                             | Description        |
|--------|--------------|------|----------------------------------------------------------|--------------------|
| GET    | /tasks       | ✅   | `?team_id=&assigned_to=&status=&priority=&search=`       | List + filter tasks |
| GET    | /tasks/:id   | ✅   | —                                                        | Task detail        |
| POST   | /tasks       | ✅   | `title, team_id, description?, status?, priority?, assigned_to?, due_date?` | Create task |
| PUT    | /tasks/:id   | ✅   | Any task fields (at least one)                           | Update task        |
| DELETE | /tasks/:id   | Creator/Owner | —                                               | Delete task        |

---

## GCP Cloud Run Deployment

### Prerequisites
- `gcloud` CLI installed and authenticated
- GCP project with Cloud SQL (PostgreSQL) instance created

### 1. Set environment variables
```bash
export PROJECT_ID=your-gcp-project-id
export REGION=us-central1
export SERVICE_NAME=team-task-manager-api
export DB_INSTANCE=your-cloudsql-instance-name
```

### 2. Build and push Docker image
```bash
gcloud builds submit --tag gcr.io/$PROJECT_ID/$SERVICE_NAME
```

### 3. Deploy to Cloud Run
```bash
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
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
  --set-env-vars CLIENT_URL=https://your-frontend-url.com
```

> **Note:** Store `DB_PASSWORD` and `SESSION_SECRET` in GCP Secret Manager, not as plain env vars.

### 4. Run migrations on Cloud SQL
Connect via Cloud SQL Auth Proxy and run:
```bash
npm run db:migrate
```

---

## Project Structure

```
backend/
├── src/
│   ├── app.js                  # Express app entry point
│   ├── config/
│   │   ├── db.js               # PostgreSQL pool
│   │   └── passport.js         # Passport local strategy
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── teamsController.js
│   │   └── tasksController.js
│   ├── middleware/
│   │   ├── auth.js             # requireAuth, requireTeamOwner
│   │   └── errorHandler.js     # Global error handler
│   ├── routes/
│   │   ├── auth.js
│   │   ├── teams.js
│   │   └── tasks.js
│   ├── validators/
│   │   └── schemas.js          # Joi schemas + validate() middleware
│   └── db/
│       └── migrate.js          # DB schema migration script
├── Dockerfile
├── .env.example
├── .gitignore
└── package.json
```

---

## Security Checklist

- ✅ Passwords hashed with bcrypt (12 salt rounds)
- ✅ Sessions stored server-side (HTTP-only cookies)
- ✅ All non-auth routes protected by `requireAuth`
- ✅ Role-based actions (team owner vs member)
- ✅ Input validation + sanitisation via Joi
- ✅ SQL injection prevention via parameterised queries
- ✅ `helmet` HTTP security headers
- ✅ CORS restricted to frontend origin
- ✅ Secrets stored in GCP Secret Manager (production)
