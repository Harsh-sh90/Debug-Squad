# InternShield X - Backend

A Node.js/Express backend API for AI-powered scam detection.

## Features

- 🔍 **Real-time Scam Detection** - Analyzes text for scam indicators using keyword-based rules and pattern analysis
- 👤 **User Authentication** - JWT-based authentication system
- 📊 **Scan History** - Track and view past scans
- 📈 **Global Statistics** - View aggregated scam detection trends
- 🔒 **Rate Limiting** - Free tier: 100 scans/day, Premium: 1000 scans/day

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn

## Installation

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file (optional - .env is already created):
```bash
cp .env.example .env
```

4. Start the server:
```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The server will run at `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Scam Detection
- `POST /api/scan/analyze` - Analyze text (requires auth)
- `POST /api/scan/analyze-free` - Analyze text (no auth, limited)
- `GET /api/scan/history` - Get user's scan history
- `GET /api/scan/stats/global` - Get global statistics
- `GET /api/scan/categories` - Get detection categories

### User Profile
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update profile
- `PUT /api/user/password` - Change password
- `DELETE /api/user/account` - Delete account

See [API.md](./API.md) for detailed documentation.

## Connecting Frontend

Update your frontend to use the backend API. In `script.js`:

```javascript
const API_BASE = 'http://localhost:3000/api';

// For authenticated requests
async function analyzeWithAuth(text, token) {
  const response = await fetch(`${API_BASE}/scan/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ text })
  });
  return response.json();
}

// For free (unauthenticated) requests
async function analyzeFree(text) {
  const response = await fetch(`${API_BASE}/scan/analyze-free`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ text })
  });
  return response.json();
}
```

## Project Structure

```
backend/
├── middleware/
│   ├── auth.js          # JWT authentication
│   └── errorHandler.js  # Error handling
├── routes/
│   ├── auth.js          # Auth routes
│   ├── scan.js          # Scan routes
│   └── user.js          # User routes
├── services/
│   └── scanService.js   # Scan business logic
├── utils/
│   └── scamDetector.js  # Scam detection engine
├── .env                 # Environment variables
├── package.json
├── server.js            # Express server
└── API.md              # API documentation
```

## Production Deployment

1. Set `NODE_ENV=production` in `.env`
2. Use a database (MongoDB, PostgreSQL) instead of in-memory storage
3. Add HTTPS/SSL
4. Configure CORS properly for production domain
5. Use PM2 or similar for process management

## License

MIT

