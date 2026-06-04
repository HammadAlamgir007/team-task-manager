# Git Workflow — Team Task Manager

This document describes the branching strategy and PR workflow used in this project.

---

## Branch Structure

```
main
└── develop
    ├── feature/auth-system
    ├── feature/teams-api
    ├── feature/tasks-api
    ├── feature/frontend-scaffold
    ├── feature/dashboard
    ├── feature/task-modal
    ├── feature/search-filters
    ├── feature/role-based-access
    ├── feature/due-date-reminders
    └── feature/email-invite-stub
```

---

## Recommended Setup Commands

Run these after cloning to replicate the branch history:

```bash
git init
git add .
git commit -m "chore: initial project scaffold"
git branch develop

# Backend: Auth
git checkout develop
git checkout -b feature/auth-system
# ... implement auth ...
git add backend/src/controllers/authController.js backend/src/config/passport.js backend/src/routes/auth.js
git commit -m "feat(auth): add PassportJS local strategy, register/login/logout endpoints"
git checkout develop
git merge --no-ff feature/auth-system -m "Merge feature/auth-system into develop"

# Backend: Teams API
git checkout -b feature/teams-api
git add backend/src/controllers/teamsController.js backend/src/routes/teams.js
git commit -m "feat(teams): CRUD endpoints + team member management"
git checkout develop
git merge --no-ff feature/teams-api -m "Merge feature/teams-api into develop"

# Backend: Tasks API
git checkout -b feature/tasks-api
git add backend/src/controllers/tasksController.js backend/src/routes/tasks.js backend/src/validators/schemas.js
git commit -m "feat(tasks): CRUD endpoints with search and filter support"
git checkout develop
git merge --no-ff feature/tasks-api -m "Merge feature/tasks-api into develop"

# Backend: Role-based access (bonus)
git checkout -b feature/role-based-access
git add backend/src/middleware/auth.js
git commit -m "feat(auth): requireTeamOwner middleware for role-based route protection"
git checkout develop
git merge --no-ff feature/role-based-access -m "Merge feature/role-based-access into develop"

# Backend: Email invite stub (bonus)
git checkout -b feature/email-invite-stub
git add backend/src/controllers/inviteController.js
git commit -m "feat(teams): stubbed email invite endpoint — POST /teams/:id/invite"
git checkout develop
git merge --no-ff feature/email-invite-stub -m "Merge feature/email-invite-stub into develop"

# Frontend: Scaffold
git checkout -b feature/frontend-scaffold
git add frontend/package.json frontend/vite.config.js frontend/tailwind.config.js frontend/src/main.jsx frontend/src/App.jsx frontend/src/index.css frontend/src/api/ frontend/src/context/
git commit -m "feat(frontend): Vite + React + Tailwind scaffold, axios client, AuthContext"
git checkout develop
git merge --no-ff feature/frontend-scaffold -m "Merge feature/frontend-scaffold into develop"

# Frontend: Auth UI
git checkout -b feature/auth-ui
git add frontend/src/pages/AuthPage.jsx frontend/src/components/layout/ProtectedRoute.jsx
git commit -m "feat(frontend): login/register page with form validation"
git checkout develop
git merge --no-ff feature/auth-ui -m "Merge feature/auth-ui into develop"

# Frontend: Dashboard
git checkout -b feature/dashboard
git add frontend/src/pages/DashboardPage.jsx frontend/src/components/layout/Layout.jsx
git commit -m "feat(frontend): dashboard with stats, team list, recent tasks"
git checkout develop
git merge --no-ff feature/dashboard -m "Merge feature/dashboard into develop"

# Frontend: Task modal + tasks page
git checkout -b feature/task-modal
git add frontend/src/components/tasks/TaskModal.jsx frontend/src/pages/TasksPage.jsx
git commit -m "feat(frontend): task create/edit modal and full tasks list page"
git checkout develop
git merge --no-ff feature/task-modal -m "Merge feature/task-modal into develop"

# Frontend: Teams pages
git checkout -b feature/teams-ui
git add frontend/src/pages/TeamsPage.jsx frontend/src/pages/TeamDetailPage.jsx
git commit -m "feat(frontend): teams list, team detail with members and invite modal"
git checkout develop
git merge --no-ff feature/teams-ui -m "Merge feature/teams-ui into develop"

# Frontend: Due-date reminders (bonus)
git checkout -b feature/due-date-reminders
# (reminder logic is in DashboardPage.jsx)
git commit -m "feat(frontend): due-date reminder banner on dashboard for tasks due within 48h"
git checkout develop
git merge --no-ff feature/due-date-reminders -m "Merge feature/due-date-reminders into develop"

# Final: merge develop → main
git checkout main
git merge --no-ff develop -m "release: v1.0.0 — full feature complete"
git tag v1.0.0
```

---

## Pull Request Template

When opening PRs on GitHub, use this format:

```markdown
## What does this PR do?
Short description of the change.

## Type of change
- [ ] New feature
- [ ] Bug fix
- [ ] Refactor
- [ ] Docs

## Testing
- [ ] Tested locally
- [ ] API endpoints verified with Postman/curl
- [ ] UI tested on mobile viewport

## Screenshots (frontend PRs)
<!-- Add screenshots of UI changes -->
```

---

## Commit Convention

Format: `type(scope): description`

| Type     | When to use                         |
|----------|-------------------------------------|
| `feat`   | New feature                         |
| `fix`    | Bug fix                             |
| `chore`  | Config, deps, tooling               |
| `docs`   | Documentation only                  |
| `style`  | Formatting, no logic change         |
| `refactor` | Code restructure, no behavior change |

Examples:
```
feat(auth): add bcrypt password hashing on register
fix(tasks): prevent assignee from outside team being set
chore(deps): add dotenv to backend dependencies
docs(readme): add GCP Cloud Run deployment steps
```
