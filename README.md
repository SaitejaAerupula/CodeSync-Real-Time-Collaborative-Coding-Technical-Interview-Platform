# CodeSync – Real-Time Collaborative Coding & Technical Interview Platform

A production-grade full-stack web application where candidates and interviewers collaborate in real time on coding problems, execute code, chat, and review interview performance.

![Tech Stack](https://img.shields.io/badge/React-18-blue) ![Node.js](https://img.shields.io/badge/Node.js-20-green) ![MySQL](https://img.shields.io/badge/MySQL-8-orange) ![Socket.IO](https://img.shields.io/badge/Socket.IO-4-black) ![Docker](https://img.shields.io/badge/Docker-Ready-blue)

## Features

- **Authentication** — JWT-based auth with role-based access (Candidate, Interviewer, Admin)
- **Real-Time Coding Rooms** — Live synchronized code editing via Socket.IO
- **Online Code Editor** — Monaco editor with Java, Python, JavaScript support
- **Technical Interview Mode** — Live observation, private notes, performance ratings
- **Real-Time Chat** — Room chat with system messages and persistence
- **Interview Recording** — Code snapshots, chat history, execution history
- **Analytics Dashboard** — Bar charts, pie charts, trend graphs
- **Problem Library** — Searchable coding problems with categories and difficulty levels
- **Admin Dashboard** — User management, room moderation, platform statistics
- **Dark Mode** — Full dark/light theme support

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 18, Tailwind CSS, React Router, Axios, Monaco Editor, Recharts |
| Backend | Node.js, Express.js, Socket.IO |
| Database | MySQL 8 |
| Auth | JWT, bcrypt, Role-Based Access Control |
| Deployment | Docker, Docker Compose, AWS-ready |

## Project Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Client (React)                       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │
│  │  Auth    │ │Dashboard │ │  Room    │ │ Analytics │  │
│  │  Pages   │ │  Pages   │ │  Editor  │ │  Charts   │  │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └─────┬─────┘  │
│       │            │            │              │         │
│  ┌────┴────────────┴────────────┴──────────────┴─────┐  │
│  │         Axios (REST)  +  Socket.IO (WS)          │  │
│  └──────────────────────┬───────────────────────────┘  │
└─────────────────────────┼───────────────────────────────┘
                          │
┌─────────────────────────┼───────────────────────────────┐
│                    Express Server                       │
│  ┌──────────┐  ┌──────────────┐  ┌─────────────────┐  │
│  │  Routes  │→ │ Controllers  │→ │     Models      │  │
│  └──────────┘  └──────────────┘  └────────┬────────┘  │
│  ┌──────────────────────────────────────┐  │            │
│  │         Socket.IO Handlers           │  │            │
│  └──────────────────────────────────────┘  │            │
│  ┌──────────────┐  ┌──────────────────┐  │            │
│  │ Code Executor│  │ Analytics Service│  │            │
│  └──────────────┘  └──────────────────┘  │            │
└──────────────────────────────────────────┼──────────────┘
                                           │
                                    ┌──────┴──────┐
                                    │   MySQL 8   │
                                    └─────────────┘
```

## Folder Structure

```
major2/
├── backend/
│   ├── database/
│   │   └── schema.sql              # Database schema
│   ├── src/
│   │   ├── config/                 # Database & env config
│   │   ├── controllers/            # Request handlers (MVC)
│   │   ├── database/               # Migration & seed scripts
│   │   ├── middleware/             # Auth, validation, errors
│   │   ├── models/                 # Data access layer
│   │   ├── routes/                 # API route definitions
│   │   ├── services/               # Business logic services
│   │   ├── socket/                 # Socket.IO event handlers
│   │   ├── utils/                  # Helpers & error classes
│   │   ├── validators/             # Input validation rules
│   │   └── server.js               # Entry point
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/             # Reusable UI components
│   │   ├── contexts/               # Auth & theme providers
│   │   ├── pages/                  # Route pages
│   │   ├── services/               # API & socket clients
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docs/
│   └── AWS_DEPLOYMENT.md           # AWS deployment guide
├── docker-compose.yml
├── .env.example
└── README.md
```

## Database Design

### Entity Relationship

```
users ──┬── rooms (created_by)
        ├── participants (user_id)
        ├── messages (sender_id)
        ├── code_snapshots (user_id)
        ├── code_executions (user_id)
        └── interview_reports (candidate_id, interviewer_id)

problems ── rooms (problem_id)
rooms ──┬── participants
        ├── messages
        ├── code_snapshots
        ├── code_executions
        ├── interview_reports
        └── interview_recordings
```

### Tables

| Table | Purpose |
|-------|---------|
| `users` | User accounts with roles |
| `rooms` | Coding session rooms |
| `participants` | Room membership |
| `messages` | Chat messages |
| `code_snapshots` | Auto-saved code versions |
| `code_executions` | Code run history |
| `problems` | Coding problem library |
| `interview_reports` | Performance ratings |
| `interview_recordings` | Full session recordings |

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/profile` | Get profile |
| PUT | `/api/auth/profile` | Update profile |

### Rooms
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/rooms` | Create room |
| GET | `/api/rooms/my` | List user's rooms |
| POST | `/api/rooms/:code/join` | Join room |
| GET | `/api/rooms/:code` | Get room details |
| POST | `/api/rooms/:code/close` | Close room & save recording |
| POST | `/api/rooms/:code/run` | Execute code |
| POST | `/api/rooms/:code/report` | Submit interview report |
| GET | `/api/rooms/:code/recording` | Get session recording |

### Problems
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/problems` | List problems (search, filter, paginate) |
| GET | `/api/problems/:id` | Get problem details |
| POST | `/api/problems` | Create problem (auth required) |

### Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics/me` | User analytics |
| GET | `/api/analytics/performance` | Performance history |
| GET | `/api/analytics/executions` | Execution history |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Platform statistics |
| GET | `/api/admin/users` | List users |
| PUT | `/api/admin/users/:id` | Update user |
| DELETE | `/api/admin/users/:id` | Delete user |
| GET | `/api/admin/rooms` | List all rooms |
| PATCH | `/api/admin/rooms/:id` | Moderate room |

## Socket.IO Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `createRoom` | Client → Server | Create a new coding room |
| `joinRoom` | Client → Server | Join room by code |
| `leaveRoom` | Client → Server | Leave current room |
| `codeChange` | Bidirectional | Sync code edits |
| `chatMessage` | Bidirectional | Send/receive chat |
| `userTyping` | Bidirectional | Typing indicators |
| `codeRun` | Client → Server | Execute code |
| `roomClosed` | Server → Client | Room closed notification |
| `userJoined` | Server → Client | Participant joined |
| `userLeft` | Server → Client | Participant left |
| `codeRunResult` | Server → Client | Execution result |

## Authentication Flow

```
1. User submits login/register form
2. Frontend sends credentials to /api/auth/login or /api/auth/register
3. Backend validates, hashes password (bcrypt), returns JWT + user data
4. Frontend stores JWT in localStorage
5. Axios interceptor attaches Bearer token to all API requests
6. Socket.IO connects with token in auth handshake
7. Protected routes check user role before rendering
8. On 401 response, user is redirected to login
```

## Quick Start

### Prerequisites

- Node.js 20+
- MySQL 8.0+
- Python 3 (for code execution)
- Java JDK 17 (for Java code execution)

### Local Development

```bash
# 1. Clone and configure
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 2. Setup database
mysql -u root -p < backend/database/schema.sql

# 3. Install and start backend
cd backend
npm install
npm run seed    # Seed demo data
npm run dev     # http://localhost:5000

# 4. Install and start frontend (new terminal)
cd frontend
npm install
npm run dev     # http://localhost:5173
```

### Docker

```bash
# Start all services
docker-compose up -d

# Seed demo data
docker-compose --profile seed run seed

# Access
# Frontend: http://localhost
# Backend API: http://localhost:5000/api
```

### Demo Accounts

| Email | Password | Role |
|-------|----------|------|
| admin@codesync.com | password123 | Admin |
| interviewer@codesync.com | password123 | Interviewer |
| candidate@codesync.com | password123 | Candidate |

## AWS Deployment

See [docs/AWS_DEPLOYMENT.md](docs/AWS_DEPLOYMENT.md) for the complete guide covering:

- RDS MySQL setup
- ECR container registry
- ECS Fargate deployment
- Application Load Balancer configuration
- Secrets Manager integration
- Socket.IO scaling with Redis
- CI/CD with GitHub Actions

## Security Notes

- Passwords hashed with bcrypt (12 rounds)
- JWT tokens with configurable expiration
- Rate limiting on API endpoints
- Helmet.js security headers
- Code execution sandboxing with timeout and size limits
- Input validation on all endpoints
- Role-based access control on routes and socket events

## License

MIT
