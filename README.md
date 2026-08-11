# LMS Starter (Express + SQLite)

This branch adds additional user roles and role-based registration rules.

Roles available:
- admin
- campus
- instructor
- student (default)
- parent

Registration rules:
- Anyone may register as a `student` or `parent`.
- `instructor` may be requested at registration (no additional checks in this starter).
- Creating `admin` or `campus` accounts requires an existing admin to perform the creation. Exception: if there are no admin users in the DB yet, the first created `admin` is allowed (bootstrap).

Quickstart:
1. Copy files into a new folder or pull branch `lms-add-login-types`.
2. cp .env.example .env and update values if desired.
3. npm install
4. npm start
5. Server runs on http://localhost:4000

Notes:
- Uses SQLite for zero-config local dev (file at ./data/lms.sqlite).
- Sequelize `sync({ alter: true })` is used for ease during development — replace with migrations for production.
- JWT secret must be changed in .env before sharing or production use.
- Add .gitignore (node_modules, data/lms.sqlite, .env) if not present.
