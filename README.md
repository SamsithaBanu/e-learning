# E-Learning Assessment Platform

A role-based e-learning web application where **Admins** manage courses and online tests, and **Students** enroll in courses, take timed multiple-choice tests, and view their scores and history.

---

## Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [System Architecture](#system-architecture)
4. [Database Design](#database-design)
5. [Business Rules](#business-rules)
6. [Test Submission Flow](#test-submission-flow)
7. [API Reference](#api-reference)
8. [Error Handling](#error-handling)
9. [File Uploads](#file-uploads)
10. [Frontend Screens](#frontend-screens)
11. [Project Structure](#project-structure)
12. [Getting Started](#getting-started)
13. [Testing](#testing)
14. [Security Notes](#security-notes)
15. [Known Limitations](#known-limitations)
16. [Future Improvements](#future-improvements)

---

## Features

### Authentication and Roles
- User registration and login
- Two roles: `admin` and `student`
- JWT-based authentication
- Passwords stored as bcrypt hashes
- Page and API access restricted by role
- Consistent authentication (401) and authorization (403) errors

### Admin
- Create, edit and delete courses (title, description, thumbnail, status)
- Enable or disable courses
- View all courses and the students enrolled in each, with their progress
- Create and manage tests: multiple-choice questions, 2–6 options, one correct answer, duration
- Activate or deactivate tests
- Dashboard: total students, courses, tests, test attempts, recent enrollments, recent submissions

### Student
- Browse available courses and view details
- Enroll in courses, view enrolled courses and learning progress
- View available tests and attend them with a countdown timer
- Submit answers and see an automatically calculated score
- View test history and previous results
- Personal dashboard

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, JavaScript (ES6+), Tailwind CSS v4, shadcn/ui (Radix UI), React Router, Axios, Sonner (toasts), Lucide icons |
| Backend | Node.js, Express 5 (REST API), express-validator, Helmet, CORS, Morgan |
| Database | MongoDB with Mongoose |
| Auth | JSON Web Tokens (jsonwebtoken), bcryptjs |
| File upload | Multer (local disk, `uploads/`) |
| Testing | Backend: Node.js test runner (`node:test`), Supertest, mongodb-memory-server. Frontend: Vitest, React Testing Library, user-event, jest-dom |

---

## System Architecture

```mermaid
flowchart TD
    A["Web Client (React + Vite)<br/>Admin and Student pages"] -->|"/api, /uploads (Vite proxy in dev)"| B

    subgraph B["Backend REST API (Express)"]
        direction TB
        V["Request validation (express-validator)"] --> J["authenticate (JWT)"]
        J --> R["authorize (admin / student)"]
        R --> M1["auth<br/>register, login, me"]
        R --> M2["courses<br/>admin CRUD, student browse"]
        R --> M3["enrollments<br/>my courses, progress, dashboard"]
        R --> M4["tests + attempts<br/>start, submit, auto-scoring"]
        R --> M5["admin<br/>dashboard stats"]
    end

    B --> D[("MongoDB")]
    B --> F[["uploads/<br/>course thumbnails"]]
```

Request path: **Client → Route → authenticate (JWT) → authorize (role) → validation → Controller → Service → Model / file storage**. Errors are thrown as `ApiError` (or come from Mongoose, Multer or JWT) and are converted to JSON by a central error handler.

---

## Database Design

MongoDB collections: `users`, `courses`, `enrollments`, `tests`, `attempts`.
Questions and options are **embedded inside each test document**, and a student's answers are **embedded inside their attempt**, so there are no separate question, option or answer collections.

```mermaid
erDiagram
    USERS ||--o{ ENROLLMENTS : has
    COURSES ||--o{ ENROLLMENTS : has
    COURSES ||--o{ TESTS : contains
    USERS ||--o{ ATTEMPTS : makes
    TESTS ||--o{ ATTEMPTS : receives
    TESTS ||--|{ QUESTION : "embeds questions[]"
    QUESTION ||--|{ OPTION : "embeds options[]"
    ATTEMPTS ||--o{ ANSWER : "embeds answers[]"

    USERS {
        ObjectId _id PK
        string name
        string email UK
        string password "bcrypt hash, select false"
        string role "admin | student"
        date createdAt
        date updatedAt
    }
    COURSES {
        ObjectId _id PK
        string title "max 150"
        string description "max 5000"
        string thumbnail "e.g. /uploads/file.png, nullable"
        boolean isActive
        ObjectId createdBy FK
        date createdAt
        date updatedAt
    }
    ENROLLMENTS {
        ObjectId _id PK
        ObjectId user FK
        ObjectId course FK
        number progressPercent "legacy, not used"
        date createdAt "enrolled at"
    }
    TESTS {
        ObjectId _id PK
        ObjectId course FK
        string title "max 150"
        number durationMinutes "1 to 300"
        boolean isActive "default false"
        ObjectId createdBy FK
        date createdAt
    }
    QUESTION {
        ObjectId _id PK
        string questionText "max 1000"
    }
    OPTION {
        ObjectId _id PK
        string optionText "max 500"
        boolean isCorrect
    }
    ATTEMPTS {
        ObjectId _id PK
        ObjectId user FK
        ObjectId test FK
        date startedAt
        date submittedAt "nullable"
        string status "in_progress | submitted | expired"
        number score
        number total "number of questions"
    }
    ANSWER {
        ObjectId question FK
        ObjectId selectedOption FK
    }
```

### Constraints and indexes

| Collection | Constraint |
|---|---|
| `users` | Unique index on `email` (stored lowercase); `role` limited to `admin` or `student` |
| `enrollments` | Unique compound index `(user, course)` |
| `attempts` | Unique compound index `(user, test)`: one attempt per student per test |
| `tests` | Index on `course` |
| `tests.questions` | 2–6 options per question and exactly 1 correct option (validated in express-validator **and** the Mongoose schema) |
| `attempts.answers` | Each question answered at most once and each option must belong to its question (checked in the submit service) |

### Progress calculation
`progressPercent = (finished tests in the course / active tests in the course) × 100`, where a finished test is a `submitted` or `expired` attempt. It is calculated each time it is requested and is not stored, so it never goes stale. A course counts as completed when progress is 100%.

---

## Business Rules

| # | Rule | How it is enforced |
|---|---|---|
| 1 | A student can submit a test only once | Unique index on `(user, test)`, and submission is a single atomic update that only matches an `in_progress` attempt, so parallel requests cannot both succeed. A second submit or start returns `409`. |
| 2 | Correct answers are never visible before submission | The start endpoint returns only `_id`, `questionText` and options with `_id` and `optionText`. `isCorrect` is never sent to students, and the results endpoints don't return it either. |
| 3 | Scores are calculated securely on the backend | The server compares each `selectedOptionId` with `isCorrect`. Any score sent by the client is ignored. |
| 4 | Only enrolled students can attend a course's tests | Enrollment check on both start and submit (`403`). The tests list only shows tests from enrolled courses. |
| 5 | Tests must be active and the time limit is enforced | Start requires an active test in an active course (`404` otherwise). The deadline is `startedAt + durationMinutes`, plus a 30-second grace period. After that, the attempt is closed as `expired` with score 0. |
| 6 | Only admins can manage courses and tests | The `authorize('admin')` role guard returns `403` for students. |
| 7 | Tests can't be changed under students | After any attempt exists, a test's questions, duration and the test itself can't be edited or deleted (`409`). A test needs at least one question to be activated (`400`). |
| 8 | Courses with students can't be deleted | Returns `409`. Disable the course instead. |

---

## Test Submission Flow

```mermaid
flowchart TD
    S["Student clicks Start"] --> A{"Valid JWT and<br/>student role?"}
    A -- no --> E1["401 / 403"]
    A -- yes --> B{"Test and course<br/>active?"}
    B -- no --> E2["404 Test not available"]
    B -- yes --> C{"Enrolled in<br/>the course?"}
    C -- no --> E3["403 Not enrolled"]
    C -- yes --> D{"Attempt already<br/>submitted / expired?"}
    D -- yes --> E4["409 Already taken"]
    D -- no --> T{"Deadline passed?"}
    T -- yes --> E5["409, attempt closed with 0"]
    T -- no --> Q["Return questions without answers<br/>+ remainingSeconds"]

    Q --> U["Student submits answers"]
    U --> V{"Attempt in progress<br/>and within time?"}
    V -- "not started" --> E6["400 Start the test first"]
    V -- "already submitted" --> E7["409 Already submitted"]
    V -- "time over" --> E8["400 Time limit exceeded, score 0"]
    V -- yes --> W{"Answers valid?<br/>question in test, option in question,<br/>no duplicates"}
    W -- no --> E9["400 Invalid answers"]
    W -- yes --> X["Score on server, atomically save<br/>status = submitted, return result"]
```

Two-step approach, so the timer is controlled by the server:

1. **Start test** creates the attempt (or resumes the existing in-progress one) with `startedAt`. It returns the questions without correct answers, plus `expiresAt` and `remainingSeconds`.
2. **Submit test** checks that the attempt belongs to the user, is still `in_progress` and is within time. It then checks that every `questionId` belongs to the test and every `selectedOptionId` belongs to its question, calculates the score on the server, and saves everything in one atomic update. Unanswered questions are left out of `answers` and score 0.

---

## API Reference

> Base URL: `http://localhost:5000/api`. Send `Authorization: Bearer <token>` on protected routes.
> All responses use `{ "success": true, "data": { ... } }`, and list endpoints also include `count`.

### Health

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | API status |

### Auth

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register (always creates a `student`). Body: `name`, `email`, `password` (min 8) |
| POST | `/auth/login` | Public | Login, returns `{ user, token }` |
| GET | `/auth/me` | Logged in | Current user profile |
| GET | `/auth/admin-check` | Admin | Checks that the token belongs to an admin |

### Courses

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/courses` | Student | Active courses, each with `isEnrolled` |
| GET | `/courses/:id` | Student | Details of an active course, with `isEnrolled` |
| POST | `/courses/:id/enroll` | Student | Enroll in an active course (`409` if already enrolled) |
| GET | `/courses/admin` | Admin | All courses, including inactive |
| POST | `/courses` | Admin | Create a course (`multipart/form-data`: `title`, `description`, `isActive`, optional file `thumbnail`) |
| PUT | `/courses/:id` | Admin | Edit a course (`multipart/form-data`, all fields optional) |
| PATCH | `/courses/:id/status` | Admin | Enable or disable. Body: `{ "isActive": true }` |
| DELETE | `/courses/:id` | Admin | Delete (`409` if students are enrolled) |
| GET | `/courses/:id/students` | Admin | Enrolled students, with progress |

### Student area (`/me`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/me/courses` | Student | Enrolled courses with `progressPercent`, `completedTests`, `totalTests` |
| GET | `/me/dashboard` | Student | Stats (enrolled, completed, average progress), courses and 5 recent results |
| GET | `/me/results` | Student | Test history (submitted and expired attempts) |
| GET | `/me/results/:testId` | Student | Result of one test |

### Tests (student)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/tests` | Student | Active tests of enrolled, active courses, with your status and score |
| POST | `/tests/:id/start` | Student | Start or resume an attempt and get the questions (no answers) |
| POST | `/tests/:id/submit` | Student | Submit answers and get the score |

### Tests (admin)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/admin/tests` | Admin | All tests with `questionCount` (optional `?course=<id>`) |
| POST | `/admin/tests` | Admin | Create a test. Body: `course`, `title`, `durationMinutes`. It starts inactive. |
| GET | `/admin/tests/:id` | Admin | Full test, including correct answers |
| PUT | `/admin/tests/:id` | Admin | Edit `title` and `durationMinutes` |
| PATCH | `/admin/tests/:id/status` | Admin | Activate or deactivate. Body: `{ "isActive": true }` |
| DELETE | `/admin/tests/:id` | Admin | Delete (`409` once attempted) |
| POST | `/admin/tests/:id/questions` | Admin | Add a question. Body: `questionText`, `options: [{ optionText, isCorrect }]` |
| PUT | `/admin/tests/:id/questions/:questionId` | Admin | Edit a question |
| DELETE | `/admin/tests/:id/questions/:questionId` | Admin | Remove a question |

### Admin dashboard

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/admin/dashboard` | Admin | Totals, 5 recent enrollments and 5 recent submissions |

### Example: start test

```http
POST /api/tests/64f1.../start
Authorization: Bearer <token>
```

```json
{
  "success": true,
  "data": {
    "attemptId": "6501...",
    "test": { "_id": "64f1...", "title": "Quiz 1", "durationMinutes": 10 },
    "startedAt": "2026-12-05T10:00:00.000Z",
    "expiresAt": "2026-12-05T10:10:00.000Z",
    "remainingSeconds": 600,
    "questions": [
      {
        "_id": "64a...",
        "questionText": "2 + 2 = ?",
        "options": [
          { "_id": "64b...", "optionText": "3" },
          { "_id": "64c...", "optionText": "4" }
        ]
      }
    ]
  }
}
```

### Example: submit test

```http
POST /api/tests/64f1.../submit
Authorization: Bearer <token>
Content-Type: application/json

{
  "answers": [
    { "questionId": "64a...", "selectedOptionId": "64c..." }
  ]
}
```

Leave unanswered questions out of `answers` (`selectedOptionId` must be a valid id and can't be `null`).

```json
{
  "success": true,
  "data": {
    "result": {
      "testId": "64f1...",
      "title": "Quiz 1",
      "status": "submitted",
      "score": 8,
      "total": 10,
      "percentage": 80,
      "submittedAt": "2026-12-05T10:07:12.000Z"
    }
  }
}
```

---

## Error Handling

All errors use one JSON shape, produced by `ApiError` and the central error middleware:

```json
{ "success": false, "message": "You have already submitted this test" }
```

Validation errors also include `details`:

```json
{
  "success": false,
  "message": "Validation failed",
  "details": [{ "field": "email", "message": "A valid email is required" }]
}
```

| Status | When |
|---|---|
| 400 | Validation failure (`details`), malformed id (`Invalid <field>`), bad thumbnail file, invalid answers, submitting before starting, time limit exceeded, activating a test with no questions |
| 401 | Missing token, invalid or expired token (`Invalid or expired token`), wrong email or password, user no longer exists |
| 403 | Wrong role, not enrolled in the course |
| 404 | Resource not found, inactive course or test (for students), unknown route |
| 409 | Duplicate email, already enrolled, already submitted or taken, deleting a course with students, editing or deleting an attempted test |
| 500 | Unexpected error (message hidden when `NODE_ENV=production`) |

How the frontend reacts:
- It reads the HTTP status and `message`.
- Any `401` from the API clears the session, shows a toast and redirects to login.
- Opening a page for the wrong role redirects to the `/forbidden` page.
- Validation `details` are shown next to the matching form fields.
- Other errors are shown as an inline alert or toast with a **Try again** button.

---

## File Uploads

Course thumbnails are uploaded with Multer and stored on disk.

- Field name: `thumbnail`
- Allowed types: JPG, PNG, WEBP (checked by MIME type)
- Max size: 2 MB
- Files get random names (`<timestamp>-<random>.<ext>`), and only the public path (for example `/uploads/1733390000000-a1b2c3d4e5f6.jpg`) is saved in `courses.thumbnail`
- The `uploads/` folder is created automatically on startup
- The old file is deleted when a thumbnail is replaced or a course is deleted, and an upload is removed again if validation fails
- Files are served from `/uploads`

On hosts with a temporary (ephemeral) filesystem, switch to Cloudinary or AWS S3. The schema stays the same.

---

## Frontend Screens

| Area | Route | Screen |
|---|---|---|
| Public | `/login`, `/register` | Login, Register |
| Admin | `/admin` | Dashboard |
| Admin | `/admin/courses` | Courses list, with create and edit dialog |
| Admin | `/admin/courses/:id/students` | Enrolled students and progress |
| Admin | `/admin/tests` | Tests list |
| Admin | `/admin/tests/:id` | Test editor (questions, activate) |
| Student | `/dashboard` | Personal dashboard |
| Student | `/courses`, `/courses/:id` | Browse courses, course details |
| Student | `/my-courses` | Enrolled courses with progress |
| Student | `/tests`, `/tests/:id/take` | Available tests, take test |
| Student | `/results` | Result history |
| Common | `/forbidden`, `*` | 403 Forbidden, 404 Not Found |

UI conventions:
- Reusable components and a responsive layout (the sidebar becomes a slide-out menu on mobile)
- Form validation with inline messages, mirroring the backend rules
- Loading skeletons, empty states, error states with retry, and toasts
- On the test page:
  - the countdown is based on the server's `remainingSeconds` and submits automatically at 0
  - answers are kept in `sessionStorage` so a page refresh doesn't lose them
  - a warning appears before leaving mid-test

---

## Project Structure

The backend is organized **by feature module** (each module has its own model, service, controller, routes and validator).

```
Harvee Designs/
├── README.md
├── E-learning-BE/
│   ├── src/
│   │   ├── config/            # env.js, db.js, paths.js
│   │   ├── middlewares/       # auth (authenticate, authorize), upload, validate, error
│   │   ├── modules/
│   │   │   ├── auth/          # user.model, auth.routes/controller/service/validator
│   │   │   ├── courses/
│   │   │   ├── enrollments/
│   │   │   ├── tests/         # admin test + question management
│   │   │   ├── attempts/      # student start / submit / results
│   │   │   └── admin/         # dashboard stats
│   │   ├── scripts/           # seedAdmin.js
│   │   ├── utils/             # apiError, asyncHandler, deleteFile
│   │   ├── app.js             # express app (exported for tests)
│   │   └── server.js          # connects DB and starts the server
│   ├── tests/                 # API tests (node:test + supertest)
│   ├── uploads/               # thumbnails (git-ignored)
│   ├── .env.example
│   └── README.md
└── E-learning-FE/
    ├── src/
    │   ├── lib/               # axios instance (api.js), errors, validators, format, utils
    │   ├── services/          # API calls: auth, course, test, admin
    │   ├── context/           # AuthContext
    │   ├── hooks/             # useAsync (loading / error / reload)
    │   ├── components/
    │   │   ├── ui/            # shadcn/ui components
    │   │   ├── common/        # PageHeader, StatCard, EmptyState, ErrorState, ConfirmDialog, FormField…
    │   │   ├── layout/        # AppLayout, ProtectedRoute / GuestRoute
    │   │   ├── courses/       # CourseCard, CourseFormDialog
    │   │   └── tests/         # TestFormDialog, QuestionFormDialog
    │   ├── pages/             # auth/, admin/, student/, ForbiddenPage, NotFoundPage
    │   ├── test/              # test setup and render helpers
    │   └── App.jsx            # routes
    ├── .env.example
    └── README.md
```

---

## Getting Started

### Prerequisites
- Node.js **20.19+** or **22.12+** (required by Vite 8 and Mongoose 9; developed on Node 24)
- MongoDB (local or MongoDB Atlas)

### Backend

```bash
cd E-learning-BE
npm install
cp .env.example .env     # then fill in the values
npm run dev              # http://localhost:5000
```

`.env` example:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/elearning
JWT_SECRET=change-this-to-a-long-random-string
JWT_EXPIRES_IN=1h
CLIENT_ORIGIN=http://localhost:5173
```

`MONGODB_URI` and `JWT_SECRET` are required, and the server won't start without them. `JWT_EXPIRES_IN` defaults to `1h` and `CLIENT_ORIGIN` (allowed CORS origin) defaults to `http://localhost:5173`.

> If your password contains special characters (`@ : / ? # %`), URL-encode them in `MONGODB_URI`.

### Frontend

```bash
cd E-learning-FE
npm install
npm run dev              # http://localhost:5173
```

In development, no `.env` is needed: the Vite dev server forwards `/api` and `/uploads` to `http://localhost:5000`. Optional variables (see `E-learning-FE/.env.example`):

```env
# Dev: where the Vite proxy sends /api and /uploads
VITE_PROXY_TARGET=http://localhost:5000

# Production only, when the API is on a different origin
VITE_API_URL=https://api.example.com/api
VITE_FILES_URL=https://api.example.com
```

### Creating the first admin
Public registration only creates students. Create an admin with the seed script (it creates the user, or promotes an existing user with that email):

```bash
cd E-learning-BE
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=admin12345 npm run seed:admin
```

---

## Testing

```bash
# Backend: Node.js test runner + Supertest + mongodb-memory-server (40 tests)
cd E-learning-BE
npm test

# Frontend: Vitest + React Testing Library (51 tests)
cd E-learning-FE
npm test
```

- **Backend tests** start a temporary in-memory MongoDB, so they never touch the database in `.env`. The first run downloads the MongoDB binary (about 100 MB, cached afterwards).
- **Frontend tests** run in jsdom with the API mocked, so the backend doesn't need to be running.
- Use `npm run test:watch` in either project to re-run tests whenever you save a file.

What is covered:

- **Auth:** hashing, duplicate email, wrong password, missing or invalid token, can't self-register as admin, role restrictions (401/403)
- **Courses:** create, edit, delete, enable, thumbnail type check, enrollment, enrolled students
- **Test module:**
  - no `isCorrect` in student responses
  - enrollment and active checks
  - server-side scoring that ignores a score sent by the client
  - duplicate and parallel submissions
  - time expiry
  - option-belongs-to-question validation
  - no editing or deleting after attempts
- **Admin dashboard:** totals and recent activity
- **Frontend:** route guards and redirects, login form validation and errors, question form (2–6 options, exactly one correct), take-test flow (start, answer, submit, score, no retake), validators and error helpers

See `E-learning-BE/README.md` and `E-learning-FE/README.md` for the per-file list.

---

## Security Notes

- `.env` and `uploads/` are git-ignored. Never commit them.
- Use a long random `JWT_SECRET`. The password hash is never returned (`select: false` and removed in `toJSON`).
- Passwords are hashed with bcrypt (cost 12).
- Self-registration as admin is blocked: the server always sets `role: 'student'` on register.
- All input is validated with express-validator. Uploads use an allow-list of types and a 2 MB cap.
- CORS only allows `CLIENT_ORIGIN`, and Helmet sets secure HTTP headers.
- The JWT is stored in `localStorage`. That is simple, but readable by any script on the page. For higher security, use an httpOnly cookie.

---

## Known Limitations

- There is **no rate limiting** on login yet.
- Deleting a course that has no enrolled students does not delete its tests.
- An attempt that is started but never submitted stays `in_progress` until the student opens or submits it again. Only then is it marked `expired`.
- The `progressPercent` field on enrollments is legacy and unused, because progress is calculated from test results.

---

## Future Improvements

- Rate limiting on login and register (for example `express-rate-limit`)
- Lessons or content modules, with progress based on completed lessons
- Question shuffling and option randomization
- Review screen showing correct answers after submission
- Retake policy configurable per test
- Email verification and password reset
- Cloud storage (S3 or Cloudinary) for thumbnails
- Server-side pagination, search and filters on all lists
- End-to-end tests with Playwright or Cypress
- CI pipeline running lint and tests on every pull request

---

## License

`TODO`: add a license (for example MIT).
