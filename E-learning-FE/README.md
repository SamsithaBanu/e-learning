# LearnHub — E-Learning Frontend

React 19 + Vite + Tailwind CSS v4 + shadcn/ui (JavaScript).

## Run locally

1. Start the backend (`E-learning-BE`, port 5000).
2. Create an admin once (from `E-learning-BE`):
   `ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=yourpass123 npm run seed:admin`
3. In this folder:
   ```bash
   npm install
   npm run dev        # http://localhost:5173
   ```
   The dev server proxies `/api` and `/uploads` to the backend (see `.env.example`).

Students register themselves at `/register`; admins log in with the seeded account.

## Structure

```
src/
  lib/          api client (axios + JWT), error helpers, validators, formatters
  services/     one file per API area (auth, courses, tests, admin)
  context/      AuthContext — session, login/register/logout, 401 handling
  hooks/        useAsync — loading / error / reload for any request
  components/
    ui/         shadcn components
    common/     PageHeader, StatCard, EmptyState, ErrorState, ConfirmDialog, FormField, …
    layout/     AppLayout (sidebar + mobile menu), ProtectedRoute / GuestRoute
    courses/    CourseCard, CourseFormDialog
    tests/      TestFormDialog, QuestionFormDialog
  pages/
    auth/       Login, Register
    student/    Dashboard, Browse courses, Course details, My courses, Tests, Take test, Results
    admin/      Dashboard, Courses, Enrolled students, Tests, Test editor (questions)
```

## Routes

| Role    | Path                          | Page |
|---------|-------------------------------|------|
| guest   | `/login`, `/register`         | Authentication |
| student | `/dashboard`                  | Personal dashboard & progress |
| student | `/courses`, `/courses/:id`    | Browse, details, enroll |
| student | `/my-courses`                 | Enrolled courses with progress |
| student | `/tests`, `/tests/:id/take`   | Available tests, timed test |
| student | `/results`                    | Test history |
| admin   | `/admin`                      | Statistics, recent enrollments & submissions |
| admin   | `/admin/courses`              | Create / edit / delete / enable courses |
| admin   | `/admin/courses/:id/students` | Enrolled students |
| admin   | `/admin/tests`, `/admin/tests/:id` | Tests, questions, activate |

Wrong-role access goes to `/forbidden`; an expired token logs the user out.

## Tests

```bash
npm test               # run all tests once (Vitest)
npm run test:watch     # watch mode — re-runs tests related to files you change
npx vitest run src/lib # run only the tests in one folder
```

Tests run in a simulated browser (jsdom); the API is mocked, so the backend does not need to be running.

| File | What it checks |
|------|----------------|
| `src/lib/validators.test.js` | Form validation rules (login, register, course, test, question) |
| `src/lib/errors.test.js` | API error → user message, backend field errors → form fields |
| `src/lib/format.test.js` | Timer formatting, initials, plurals |
| `src/pages/auth/LoginPage.test.jsx` | Validation, API error shown, JWT stored, redirect by role |
| `src/components/layout/ProtectedRoute.test.jsx` | Guests → `/login`, wrong role → `/forbidden`, expired token |
| `src/components/tests/QuestionFormDialog.test.jsx` | 2–6 options, exactly one correct answer, payload sent to API |
| `src/pages/student/TakeTestPage.test.jsx` | Start → answer → submit → score; no re-take after submission |

Shared setup lives in `src/test/` (`setup.js` for browser polyfills, `utils.jsx` for rendering with router + auth).

A passing run ends with:

```
 Test Files  7 passed (7)
      Tests  51 passed (51)
```
