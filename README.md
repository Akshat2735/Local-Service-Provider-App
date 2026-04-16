# SmartLocal Service Provider

A full-stack local service provider platform with a Node.js/Express backend and a React frontend. The application supports user authentication, provider discovery, bookings, admin management, and real-time chat.

## 🚀 Project structure

- `backend/`
  - `server.js` - Express app entry point
  - `config/` - database connection configuration
  - `middleware/` - request and auth middleware
  - `models/` - Mongoose models for users, providers, bookings
  - `routes/` - API endpoints for auth, providers, bookings, admin
  - `.env.example` - example environment variables
- `frontend-web/`
  - `public/` - static public assets
  - `src/` - React source code
  - `src/components/` - reusable UI components
  - `src/pages/` - application page views
  - `src/services/api.js` - API client configuration
  - `build/` - generated production build

## 🧩 Key features

- User registration and login
- Role-based access control for normal users and admin users
- Provider discovery and booking system
- Real-time chat using Socket.IO
- Map integration via Leaflet
- Theme switching and session management

## 🛠️ Technologies

- Backend: Node.js, Express, MongoDB, Mongoose, JWT, Socket.IO
- Frontend: React, React Router, Axios, Leaflet, Socket.IO client

## 💻 Setup

### 1. Backend setup

```bash
cd backend
npm install
```

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Update `.env` values as needed.

Start the backend server:

```bash
npm start
```

The backend runs on `http://localhost:5000` by default.

### 2. Frontend setup

```bash
cd ../frontend-web
npm install
npm start
```

The frontend runs on `http://localhost:3000` by default.

## 📡 Environment variables

The backend expects these variables in `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/smartlocal
JWT_SECRET=replace_with_a_secure_secret
CLIENT_URL=http://localhost:3000
```

## 🔧 Available scripts

### Backend

- `npm start` - start the Express server
- `npm run dev` - start the backend in development mode

### Frontend

- `npm start` - run the React development server
- `npm run build` - create a production build
- `npm test` - run tests

## 📁 Notes

- The frontend uses `localStorage` for auth tokens and theme preference.
- The backend exposes API routes under `/api/auth`, `/api/providers`, `/api/bookings`, and `/api/admin`.
- The production-ready frontend build is located in `frontend-web/build/`.

## ✅ Getting started

1. Start MongoDB locally or configure a remote MongoDB URI.
2. Start the backend first.
3. Start the frontend and open `http://localhost:3000`.

Enjoy building and extending the SmartLocal platform!