# InternShield X API Documentation

## Base URL
```
http://localhost:3000/api
```

## Authentication
Most endpoints require a JWT token. Include it in the header:
```
Authorization: Bearer <your_token>
```

---

## Endpoints

### Health Check
**GET** `/health`

Returns API health status.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "version": "1.0.0"
}
```

---

## Authentication Routes

### Register
**POST** `/auth/register`

Register a new user account.

**Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Registration successful",
  "token": "eyJhbGciOiJIUzI1...",
  "user": {
    "id": "user_id",
    "email": "john@example.com",
    "name": "John Doe",
    "isVerified": true,
    "subscription": "free"
  }
}
```

### Login
**POST** `/auth/login`

Login with existing credentials.

**Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1...",
  "user": {
    "id": "user_id",
    "email": "john@example.com",
    "name": "John Doe",
    "isVerified": true,
    "subscription": "free",
    "scansUsed": 0
  }
}
```

### Get Current User
**GET** `/auth/me`

Get authenticated user's information.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": true,
  "user": {
    "id": "user_id",
    "email": "john@example.com",
    "name": "John Doe",
    "isVerified": true,
    "subscription": "free",
    "scansUsed": 10,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

---

## Scan Routes

### Analyze Text (Authenticated)
**POST** `/scan/analyze`

Analyze text for scam indicators (requires authentication).

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "text": "URGENT: Work from home opportunity! Earn $500/day. No experience needed. Pay registration fee of $50 to start immediately!"
}
```

**Response:**
```json
{
  "success": true,
  "result": {
    "id": "scan_abc123",
    "riskScore": 87,
    "riskLevel": "high",
    "factors": ["urgency", "upfront", "tooGood"],
    "keywords": {
      "urgency": ["URGENT", "immediately"],
      "upfront": ["registration fee", "$50"],
      "tooGood": ["earn $500/day"]
    },
    "analysis": "Found 3 risk factors...",
    "recommendation": "⚠️ HIGH RISK: Do not engage...",
    "timestamp": "2024-01-01T00:00:00.000Z"
  },
  "usage": {
    "limit": 100,
    "used": 1,
    "remaining": 99
  }
}
```

### Analyze Text (Free)
**POST** `/scan/analyze-free`

Analyze text without authentication (limited).

**Body:**
```json
{
  "text": "Your text here..."
}
```

### Get Scan History
**GET** `/scan/history`

Get authenticated user's scan history.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `limit` (optional): Number of scans to return (default: 50)

**Response:**
```json
{
  "success": true,
  "scans": [...],
  "count": 10
}
```

### Get Global Stats
**GET** `/scan/stats/global`

Get global scan statistics (public endpoint).

**Response:**
```json
{
  "success": true,
  "stats": {
    "totalScans": 1500,
    "highRiskCount": 450,
    "mediumRiskCount": 300,
    "lowRiskCount": 450,
    "safeCount": 300,
    "commonFactors": [
      { "factor": "urgency", "count": 450 },
      { "factor": "upfront", "count": 380 }
    ]
  }
}
```

### Get Categories
**GET** `/scan/categories`

Get all scam detection categories (public endpoint).

**Response:**
```json
{
  "success": true,
  "categories": [
    {
      "id": "urgency",
      "description": "Urgency tactics to pressure quick decisions",
      "keywords": ["act now", "urgent", "immediately", ...]
    }
  ]
}
```

---

## User Routes

### Get Profile
**GET** `/user/profile`

Get user profile.

**Headers:** `Authorization: Bearer <token>`

### Update Profile
**PUT** `/user/profile`

Update user profile.

**Body:**
```json
{
  "name": "New Name"
}
```

### Change Password
**PUT** `/user/password`

Change user password.

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{
  "currentPassword": "oldpassword",
  "newPassword": "newpassword123"
}
```

### Delete Account
**DELETE** `/user/account`

Delete user account.

**Headers:** `Authorization: Bearer <token>`

---

## Rate Limits

- **Free tier:** 100 scans/day
- **Premium tier:** 1000 scans/day

---

## Error Responses

**400 - Bad Request**
```json
{
  "success": false,
  "message": "Validation error message"
}
```

**401 - Unauthorized**
```json
{
  "success": false,
  "message": "Not authorized or invalid token"
}
```

**404 - Not Found**
```json
{
  "success": false,
  "message": "Resource not found"
}
```

**429 - Rate Limited**
```json
{
  "success": false,
  "message": "Daily scan limit reached",
  "limit": 100,
  "used": 100,
  "upgradeRequired": true
}
```

**500 - Server Error**
```json
{
  "success": false,
  "message": "Internal server error"
}
```

