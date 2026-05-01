# Ethara — Premium Project Management App

A full-stack, premium project management platform built with Node.js, Express, Sequelize, and Vanilla JS. It features a responsive, dynamic UI with role-based access control, kanban boards, and task tracking.

## 🚀 Key Features
- **Authentication**: Secure login/signup with JWT and bcrypt.
- **Role-Based Access Control**: Admins can manage users, projects, and all tasks. Members have restricted access.
- **Project Management**: Create, edit, and organize projects with custom colors and deadlines.
- **Task Tracking**: Assign tasks, update statuses via Kanban or list views, and track overdue items.
- **Premium UI**: Glassmorphism, modern gradients, micro-animations, and dynamic interactions without heavy frameworks.

## ⚙️ Tech Stack
- **Backend**: Node.js, Express.js
- **Database**: MongoDB (via Mongoose)
- **Frontend**: Vanilla HTML/CSS/JS with a custom SPA router
- **Deployment**: Railway

## 🛠️ Local Development

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Database Setup**
   You need a MongoDB connection. The `.env` is already pre-configured to use the provided MongoDB URI.
   ```bash
   # Copy env file
   cp .env.example .env
   ```

3. **Run the App**
   ```bash
   npm run dev
   ```
   The app will run at `http://localhost:3000`.

## 🌐 Railway Deployment

This app is production-ready for Railway:
1. Create a new **GitHub Repo** from this project and link it to a new Railway App.
2. Add the following **Environment Variables** in your Railway App:
   - `MONGODB_URI` (Use your MongoDB connection string)
   - `JWT_SECRET` (A secure random string)
   - `JWT_EXPIRES_IN` (e.g., `7d`)
3. Railway will automatically detect `server.js` as the entry point and deploy.

## 📦 Submission Deliverables
- The code in this repository satisfies all requirements (Auth, RBAC, REST APIs, UI).
- Use the included video for the demo submission.
