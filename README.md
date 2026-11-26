# Student Management System

**Submitted by:** Sunny Tiwari  
**College:** Quad ai  
**Assignment:** CSP201 Full Stack Web Development, Assignment 1 — Backend API for student records with authentication and role-based access, with a React dashboard.

## Live demo

- Frontend (React dashboard): https://student-management-frontend-a1.onrender.com
- Backend API: https://student-management-api-a1.onrender.com
- Health check: https://student-management-api-a1.onrender.com/health

Both run on Render's free tier: the API as a Node web service, the frontend as a static site. Free instances sleep when idle, so the first request after a quiet period can take up to a minute.

Demo accounts (passwords are private, not in this repo):

- **Admin:** `admin@quad-ai.example` — full create, update and delete access.
- **View-only student:** `student@quad-ai.example` — read-only dashboard.

## Stack and structure

- `backend/`: Node.js, Express, MongoDB Atlas, Mongoose, bcrypt, JWT, dotenv, CORS — a single `index.js`.
- `frontend/`: React + Vite dashboard, one file per component: login, student table, add/edit forms, filters and pagination.

## Run locally

Use Node.js 18+ and a MongoDB Atlas connection string (or a local MongoDB).

```sh
cd backend
npm ci
# create .env with MONGO_URI and a strong random JWT_SECRET (see below)
npm start
```

In a second terminal:

```sh
cd frontend
npm ci
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`). In dev, Vite proxies `/api` to the backend on `localhost:4000`. Never commit `.env`, database credentials, JWT secrets, or admin passwords.

Backend environment variables:

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string (use a dedicated `student_management` database) |
| `JWT_SECRET` | yes | Secret for signing login tokens |
| `ADMIN_INVITE_CODE` | no | When set, admin self-registration requires this code |
| `FRONTEND_URL` | no | Locks CORS to this exact origin; unset means open CORS (local dev) |
| `PORT` | no | Listen port, default `4000` (Render supplies it) |

Frontend environment variables:

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_URL` | production | Backend origin, no `/api` suffix. Public config, never a secret |

## Authentication and roles

Register with name, email and password. Passwords must be 8–72 bytes; bcrypt hashes them with 12 salt rounds. Login returns a JWT valid for 2 hours. Send it as `Authorization: Bearer <token>`. The frontend keeps the session in localStorage and confirms it with `GET /api/auth/me` on load.

- **Student:** can list and view student records only.
- **Admin:** can also add, update and delete records.

The backend enforces roles, not just the frontend buttons. Role is re-read from MongoDB on each authenticated request, so role changes and deleted accounts take effect immediately. Registration defaults to student. Admin registration is disabled unless `ADMIN_INVITE_CODE` is set; then it requires that code, so nobody on the public demo can grant themselves admin access.

## API endpoints

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | API and database status |
| POST | `/api/auth/register` | Public | Register account |
| POST | `/api/auth/login` | Public | Login and issue JWT |
| GET | `/api/auth/me` | Authenticated | Current user profile |
| GET | `/api/students` | Admin / Student | List and filter |
| GET | `/api/students/:id` | Admin / Student | View one |
| POST | `/api/students` | Admin | Add |
| PUT | `/api/students/:id` | Admin | Update |
| DELETE | `/api/students/:id` | Admin | Delete |

Student fields: `name`, `email` (unique), `age` (integer 1-120), `marks` (0-100), `city`, `department`. PUT accepts any subset of these six fields. Unknown fields are ignored, and invalid data returns 400. Duplicate email returns 409, missing records 404, missing/invalid authentication 401 and insufficient role 403.

Registration example:

```json
{"name":"Demo Student","email":"student@example.com","password":"choose-your-own-password"}
```

Student record example (fictional):

```json
{"name":"Aarav Demo","email":"demo1@example.com","age":20,"marks":86,"city":"Patna","department":"Computer Science"}
```

### Filters, sorting and pagination

`GET /api/students?city=Patna&department=Computer&marksGt=70&ageMin=18&ageMax=25&sort=desc&page=1&limit=10`

City and department use case-insensitive literal substring matching, not user-supplied regex. `marksGt` is strictly greater than. Age bounds are inclusive. `sort=asc` or `desc` sorts marks; default is newest first. `page` starts at 1; `limit` is 1-100, default 10. Combined filters use AND. Response:

```json
{"students":[],"pagination":{"page":1,"limit":10,"total":0,"pages":0}}
```

## Deployment (Render, free tier)

### Backend web service

New **Free** Node web service connected to this repo. Root directory `backend`; build command `npm install`; start command `node index.js`; health check path `/health`. Set `MONGO_URI`, `JWT_SECRET`, `ADMIN_INVITE_CODE`, and `FRONTEND_URL` to the exact frontend production origin (locks CORS to the dashboard). Render supplies `PORT`.

Use a separate Atlas database named `student_management` and a database user with read/write access only to that database. Do not reuse or modify any other existing databases. Configure Atlas network access for the Render service's outbound addresses.

### Frontend static site

New **Static Site** connected to this repo. Root directory `frontend`; build command `npm install && npm run build`; publish directory `dist`. Set `VITE_API_URL` to the backend origin without `/api`. This is public configuration, never a secret. Changing it needs a frontend redeploy.

## Submission / demo checklist

1. Show register and login, then the student role's view-only dashboard.
2. Show admin creating a fictional record, viewing it, updating it and deleting it.
3. Demonstrate city/department filters, marks threshold, age range, ascending/descending marks and page/limit.
4. Show direct API requests: unauthenticated reads return 401 and student writes return 403.
5. Explain bcrypt password hashing, JWT middleware, Mongoose validation and server-side role checks.
6. Submit this repo, README and the verified live links. The repo is private by default; give the evaluator access or choose visibility before submission.

This is a classroom demo, not a production student information system. Use fictional records, not real personal information. No paid tier is required.

## Verified deployment tests

Live deployment tested on 25 November 2026 against the Render URLs above: health check with database connection, admin and student login, unauthenticated list request returning 401, student write attempt returning 403, and a full browser round-trip on the live dashboard (added a student, edited marks, deleted the record, original six demo students restored). CORS is locked to the frontend origin. Admin login is `admin@quad-ai.example` and the view-only test user is `student@quad-ai.example`; both passwords are saved privately, not in this repo.
