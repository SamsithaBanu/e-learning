# E-Learning Backend

Express 5 + MongoDB (Mongoose) + JWT.

## Run

```bash
npm install
npm run dev                 # http://localhost:5000 (nodemon)
```

`.env` needs `MONGODB_URI` and `JWT_SECRET` (optional: `PORT`, `JWT_EXPIRES_IN`, `CLIENT_ORIGIN`).

Create an admin (registration only creates students):

```bash
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=admin12345 npm run seed:admin
```

## Tests

```bash
npm test                    # run all API tests once
npm run test:watch          # re-run on file changes
node --test tests/auth.test.js   # run a single file
```

The tests start a **temporary in-memory MongoDB** for each file, so they never touch the
database in `.env`. The first run downloads the MongoDB binary (~100 MB, cached afterwards).

| File | What it checks |
|------|----------------|
| `tests/auth.test.js` | Register, login, hashed passwords, JWT, `/me`, 401/403 role checks |
| `tests/courses.test.js` | Create/edit/delete/enable courses, thumbnail upload, enroll, enrolled students |
| `tests/onlineTests.test.js` | Tests & questions, plus every business rule: one submission only (also under concurrent requests), no correct answers sent to students, backend scoring, enrolled-only access, time limit |
| `tests/adminDashboard.test.js` | Totals and recent enrollments / submissions |
| `tests/helpers.js` | Shared setup (in-memory DB, creating admin/student/course/test) |

A passing run ends with:

```
ℹ tests 40
ℹ pass 40
ℹ fail 0
```

A failing test is marked `✖` with the expected vs actual value printed below it.
