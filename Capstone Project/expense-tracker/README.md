# Paisa Panna – Personal Finance & Expense Management System (MERN)

Capstone project (Theme 5). Users record income/expenses, set monthly budgets, track savings goals and see analytics charts.

## Features
- Signup / Login / Logout (JWT + bcrypt), role-based access (user, admin)
- Transactions: full CRUD, categories, search, filters, pagination
- Monthly budget with progress bar and over-budget warning
- Analytics: category pie chart + 6-month income/expense bar chart
- **Extra feature 1:** Savings goals (CRUD + progress)
- **Extra feature 2:** CSV report download
- **Extra feature 3:** Admin panel (list/delete users)
- Frontend + backend validation, responsive UI

## Tech stack
React (Vite), React Router, Axios, Recharts | Node.js, Express.js | MongoDB (Mongoose) | JWT, express-validator

## Folder structure
```
backend/   server.js, config/, models/, middleware/, routes/, utils/
frontend/  src/pages, src/components, src/context, src/api.js
```

## Run locally
Requirements: Node.js 18+, a MongoDB Atlas connection string.

```bash
# 1) Backend
cd backend
npm install
cp .env.example .env      # .env me MONGO_URI aur JWT_SECRET bhariye
npm run dev               # http://localhost:5000

# 2) Frontend (naya terminal)
cd frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000
npm run dev               # http://localhost:5173
```

## API endpoints (base: /api)
| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/register, /auth/login | Signup, Login |
| GET | /auth/me | Current user |
| GET/POST | /transactions | List (filters, pagination) / Create |
| PUT/DELETE | /transactions/:id | Update / Delete |
| GET | /transactions/export | CSV download |
| GET/PUT/DELETE | /budgets | Month budget (upsert) |
| GET | /analytics/summary | Totals, category split, 6-month trend |
| GET/POST/PUT/DELETE | /goals, /goals/:id | Savings goals |
| GET/DELETE | /admin/users, /admin/users/:id | Admin only |

## Database schema
- **User**: name, email (unique), password (hashed), role
- **Transaction**: user, type, amount, category, description, date
- **Budget**: user, month (YYYY-MM), amount (unique per user+month)
- **Goal**: user, title, targetAmount, savedAmount, deadline

## Deployment
Backend: Render | Frontend: Vercel | Database: MongoDB Atlas
Live links: (yahan apne links likhein)
