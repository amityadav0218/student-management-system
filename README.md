# AcadCore Enterprise — Student Management System

An enterprise-grade, full-stack **Student Management System (CRUD)** built with **Node.js + Express**, **MySQL 8.x**, and a **Vanilla HTML5 / CSS3 / JavaScript** frontend.

---

## Architecture Overview

The backend follows a strict **Layered MVC Architecture**:

```text
src/
├── config/          # Environment loading (env.js) & MySQL pool + transactions (db.js)
├── database/        # 3NF SQL schema (schema.sql), seed data (seed.sql), idempotent CLI (init.js)
├── validators/      # Backend request & business-rule validation (422 fieldErrors)
├── repositories/    # Pure parameterized SQL queries, whitelisted sorting, JOIN aggregations
├── services/        # Business logic, relational integrity checks, transactions, audit logging
├── controllers/     # Thin HTTP handlers translating requests/responses
├── routes/          # RESTful Express routers (/api/students, /courses, /departments, /enrollments)
├── middlewares/     # Centralized error handler (MySQL error mapping) & 404 handler
├── utils/           # QueryBuilder (WhereBuilder, resolveSort, parsePagination), AppError classes
├── app.js           # Express app factory with Helmet CSP & static serving
└── server.js        # Server entrypoint
```

The frontend is built with **zero external JS frameworks** in `public/`:
- `public/index.html` — Semantic enterprise console shell & modals
- `public/css/styles.css` — Responsive design system with validation states
- `public/js/api.js` — Typed Fetch wrapper preserving HTTP 422 field errors & 409 relational conflicts
- `public/js/validation.js` — Real-time & submit client-side validation mirroring backend rules
- `public/js/forms.js` — Reusable form renderers and payload extractors
- `public/js/ui.js` — XSS-safe HTML escaping, badges, pagination, sortable headers, toasts
- `public/js/app.js` — SPA state, filtering, sorting, CRUD workflows, student profile modal

---

## Relational Database Schema & Integrity

6 normalized InnoDB tables (`src/database/schema.sql`):

1. **`departments`** — Academic departments (`code` UNIQUE, `name` UNIQUE, `budget >= 0`)
2. **`courses`** — Course catalog (`department_id` FK -> `departments.id` `ON DELETE RESTRICT`, `credits BETWEEN 1 AND 12`, `max_capacity BETWEEN 1 AND 500`)
3. **`students`** — Student directory (`department_id` FK -> `departments.id` `ON DELETE RESTRICT`, `student_number` UNIQUE, `email` UNIQUE, `gpa BETWEEN 0.00 AND 4.00`)
4. **`guardians`** — Dependent emergency contacts (`student_id` FK -> `students.id` `ON DELETE CASCADE`)
5. **`enrollments`** — Associative junction table linking `students` and `courses` (`UNIQUE(student_id, course_id, semester, academic_year)`, both FKs `ON DELETE RESTRICT`)
6. **`audit_logs`** — Immutable activity trail of all `CREATE`, `UPDATE`, and `DELETE` operations

---

## Security & Validation Highlights

- **Parameterized SQL Queries**: Every SQL value uses `?` placeholders via `mysql2/promise` prepared execution (`pool.execute`).
- **SQL Injection-Safe Dynamic Sorting**: `resolveSort()` maps query `sortBy` keys through a strict column whitelist and enforces `ASC` / `DESC`.
- **LIKE Wildcard Escaping**: Search terms escape `%`, `_`, and `\` before parameterized `LIKE` matching.
- **Dual-Layer Validation**: Identical rules enforced on the frontend (`public/js/validation.js`) and backend (`src/validators/*`), with server `fieldErrors` mapped directly to form fields.
- **Relational Integrity Protection**: Service-layer checks + MySQL `RESTRICT` foreign keys prevent orphan records and return clear `409 Conflict` explanations.

---

## Setup & Running

1. **Configure Environment**
   Update `.env` with your MySQL 8.x credentials:
   ```env
   PORT=3000
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=student_management_enterprise
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Initialize Schema & Seed Data**
   Ensure MySQL Server is running, then run:
   ```bash
   npm run db:init
   ```

4. **Run Tests**
   ```bash
   npm test
   ```

5. **Start the Application**
   ```bash
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000).
