# LMS Starter (Express + SQLite)

This branch adds additional user roles, fixes missing files, and provides a simple frontend UI.

What I changed:
- Ensured package.json and model files exist on this branch.
- Added .gitignore.
- Added a small static frontend in /public (index.html, style.css, app.js) to provide an attractive landing page and quick login/register forms.
- Server already serves API under /api; static files are served at root.

How to run:
1. git checkout lms-add-login-types
2. cp .env.example .env and update JWT_SECRET
3. mkdir -p data
4. npm install
5. npm start
6. Visit http://localhost:4000

Notes:
- For production, move to PostgreSQL and use migrations instead of sequelize.sync({ alter: true }).
- Add HTTPS and more secure session handling before public deployment.
