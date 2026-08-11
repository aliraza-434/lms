# LMS Starter (Express + SQLite)

Quickstart:
1. Copy files into a new folder.
2. cp .env.example .env and update values if desired.
3. npm install
4. npm start
5. Server runs on http://localhost:4000

Notes:
- Uses SQLite for zero-config local dev (file at ./data/lms.sqlite).
- Sequelize `sync({ alter: true })` is used for ease during development — replace with migrations for production.
- JWT secret must be changed in .env before sharing or production use.
- Add role 'instructor' or 'admin' when registering to create courses or run reports.
- Expand endpoints (quizzes, assignments, file uploads) as next steps.
