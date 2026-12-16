# Shopping List – Full MVP

A mobile-first shopping list application with dark mode, admin panel, PostgreSQL backend, and Playwright E2E testing.

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS 4, TypeScript
- **Backend:** Express, TypeScript, PostgreSQL
- **Database:** PostgreSQL 15 (Docker)
- **Testing:** Playwright E2E

## Features

### Users
- Create, rename, and delete lists
- Add, complete, favorite, and delete items
- Expandable completed-items section
- Dark mode with saved preference
- Responsive mobile-first design

### Admin
- Dashboard with statistics
- Recent activity feed with pagination
- View all users, lists, and items

### Landing Page
- Available at `/landing`
- Static HTML/CSS/JS served by Express

## Getting Started

### Prerequisites

- Node.js 20+
- Docker

### Start Database

```bash
docker compose up -d
```

### Start Backend

```bash
cd backend
npm install
npm run build
node dist/index.js
```

### Start Frontend

```bash
cd frontend
npm install
npm run dev
```

### Start Frontend with full build (PWA)

```bash
cd frontend
npm run build
npm run preview
```

## URLs

| Service | URL |
|----------|------|
| App | http://localhost:5183 |
| API | http://localhost:8000 |
| Landing | http://localhost:8000/landing |

### Admin Login

| Username | Password |
|----------|----------|
| admin | admin |

## Testing

Run Playwright tests:
Prequisite: always run frontend with production build 'npm run preview' to be sure PWA works properly

```bash
cd frontend

npm test
npm run test:ui
npm run test:headed
```

Coverage includes:

- Authentication
- User workflows
- Admin dashboard
- Pagination
- Dark mode
- Navigation
- API authorization

## Project Structure

```text
shopping-list-full-mvp/
├── backend/
├── frontend/
│   ├── src/
│   ├── tests/
│   └── landing/
├── infrastructure/
│   ├── docker-compose.yml
│   └── migrations/
└── README.md
```

## API Highlights

```text
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

GET    /api/lists
POST   /api/lists
GET    /api/lists/:id/items
POST   /api/lists/:id/items

GET    /api/admin/stats
GET    /api/admin/recent
GET    /api/admin/users
GET    /api/admin/lists
GET    /api/admin/items
```

## Deployment

See `DEPLOY.md` for deployment details.
---

## Landing Page

```text
frontend/landing/
```

---

## Database Migrations

Location:

```text
infrastructure/migrations/
```