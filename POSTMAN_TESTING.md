# Postman Testing Guide

## Base URL
```
http://localhost:5000
```
Start the server first:
```bash
npm run dev
```

---

## Step 1 — Get a Firebase ID Token (required for all endpoints)

All endpoints need this header:
```
Authorization: Bearer <FIREBASE_ID_TOKEN>
```

Firebase ID tokens are not static — they expire after 1 hour. Here's how to get one in Postman using Firebase's REST API.

### 1.1 — Get your Firebase Web API Key

Go to: **Firebase Console → Project Settings → General → Web API Key**  
It looks like: `AIzaSyXXXXXXXXXXXXXXXXXXXXXX`

### 1.2 — Set up a Test Phone Number in Firebase

Go to: **Firebase Console → Authentication → Sign-in method → Phone → Phone numbers for testing**  
Add a test number, e.g.:
- Phone: `+919999999999`
- OTP code: `123456`

This lets you get a real Firebase token without needing a real phone.

### 1.3 — Step A: Send OTP

**POST** `https://identitytoolkit.googleapis.com/v1/accounts:sendVerificationCode?key=YOUR_WEB_API_KEY`

Headers:
```
Content-Type: application/json
```

Body (raw JSON):
```json
{
  "phoneNumber": "+919999999999",
  "recaptchaToken": "test-reCAPTCHA-token"
}
```

> For test phone numbers, use `"recaptchaToken": "test-reCAPTCHA-token"` exactly as shown.

Response — save the `sessionInfo` value:
```json
{
  "sessionInfo": "XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
}
```

---

### 1.4 — Step B: Verify OTP and Get ID Token

**POST** `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPhoneNumber?key=YOUR_WEB_API_KEY`

Headers:
```
Content-Type: application/json
```

Body (raw JSON):
```json
{
  "sessionInfo": "paste-sessionInfo-from-step-A",
  "code": "123456"
}
```

Response — save the `idToken` value:
```json
{
  "idToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6...",
  "refreshToken": "...",
  "expiresIn": "3600",
  "localId": "...",
  "phoneNumber": "+919999999999",
  "isNewUser": true
}
```

Copy the `idToken` — you'll use this as the Bearer token in all backend requests below.

---

## Step 2 — Test Backend Endpoints

### Endpoint 1 — User Login / Register

**POST** `http://localhost:5000/api/auth/login`

Headers:
```
Authorization: Bearer <idToken from Step 1>
Content-Type: application/json
```

Body: none (leave empty)

**Expected Response (first time — new user created):**
```json
{
  "success": true,
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "firebaseUid": "AbCdEfGhIjKlMnOpQrSt",
    "name": null,
    "phone": "+919999999999",
    "email": null,
    "avatar": null,
    "role": "USER",
    "isProfileComplete": false,
    "createdAt": "2026-04-07T10:00:00.000Z",
    "updatedAt": "2026-04-07T10:00:00.000Z"
  }
}
```

**Expected Response (returning user — same token):**
```json
{
  "success": true,
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "firebaseUid": "AbCdEfGhIjKlMnOpQrSt",
    "phone": "+919999999999",
    "role": "USER",
    ...
  }
}
```

**Failure cases:**
| Scenario | Status | Response |
|----------|--------|----------|
| No Authorization header | 401 | `{ "message": "No token provided" }` |
| Wrong / expired token | 401 | `{ "message": "Unauthorized" }` |

---

### Endpoint 2 — Get User Profile

**GET** `http://localhost:5000/api/users/profile`

Headers:
```
Authorization: Bearer <idToken from Step 1>
```

Body: none

**Expected Response:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "firebaseUid": "AbCdEfGhIjKlMnOpQrSt",
  "name": null,
  "phone": "+919999999999",
  "email": null,
  "role": "USER",
  "isProfileComplete": false,
  "createdAt": "2026-04-07T10:00:00.000Z",
  "updatedAt": "2026-04-07T10:00:00.000Z"
}
```

> Note: Call `POST /api/auth/login` at least once before this — profile won't exist otherwise.

---

### Endpoint 3 — Vendor Login

First, add a **second test phone number** in Firebase Console for the vendor:
- Phone: `+918888888888`
- OTP: `654321`

Get a new `idToken` for this vendor phone number (repeat Step 1 with the vendor number).

**POST** `http://localhost:5000/api/auth/vendor/login`

Headers:
```
Authorization: Bearer <vendor idToken>
Content-Type: application/json
```

Body: none

**Expected Response (vendor not registered yet):**
```json
{
  "success": false,
  "isRegistered": false,
  "message": "Vendor not registered. Please complete registration."
}
```

HTTP Status: `404`

---

### Endpoint 4 — Vendor Registration

Use the same vendor `idToken` from Endpoint 3.

**POST** `http://localhost:5000/api/vendors/register`

Headers:
```
Authorization: Bearer <vendor idToken>
Content-Type: application/json
```

Body (raw JSON):
```json
{
  "name": "John Doe",
  "companyName": "ABC Interiors",
  "phone": "+918888888888",
  "email": "john@abcinteriors.com",
  "city": "Mumbai",
  "address": "123 Main Street, Andheri West",
  "description": "We specialize in modular kitchens and living room design",
  "experience": 5
}
```

**Expected Response:**
```json
{
  "success": true,
  "vendor": {
    "id": "660e8400-e29b-41d4-a716-446655440000",
    "firebaseUid": "XyZaBcDeFgHiJkLmNoPq",
    "name": "John Doe",
    "companyName": "ABC Interiors",
    "phone": "+918888888888",
    "email": "john@abcinteriors.com",
    "city": "Mumbai",
    "address": "123 Main Street, Andheri West",
    "description": "We specialize in modular kitchens and living room design",
    "experience": 5,
    "profileImage": null,
    "coverImage": null,
    "gstNumber": null,
    "panNumber": null,
    "bankAccount": null,
    "upiId": null,
    "status": "PENDING",
    "rating": 0,
    "totalReviews": 0,
    "createdAt": "2026-04-07T10:05:00.000Z",
    "updatedAt": "2026-04-07T10:05:00.000Z"
  }
}
```

**Failure — missing required fields:**
```json
{ "message": "..." }
```
HTTP Status: `500`

**Failure — already registered:**
```json
{ "message": "Vendor already registered." }
```
HTTP Status: `400`

---

### Endpoint 5 — Vendor Login (after registration)

Now call vendor login again with the same vendor `idToken`:

**POST** `http://localhost:5000/api/auth/vendor/login`

**Expected Response:**
```json
{
  "success": true,
  "vendor": {
    "id": "660e8400-e29b-41d4-a716-446655440000",
    "firebaseUid": "XyZaBcDeFgHiJkLmNoPq",
    "name": "John Doe",
    "companyName": "ABC Interiors",
    "status": "PENDING",
    ...
  }
}
```

React frontend reads `vendor.status`:
- `PENDING` → show "under review" screen
- `VERIFIED` → full dashboard
- `REJECTED` → show reason + re-apply

---

## Quick Test Order (Checklist)

```
□ 1. Start server: npm run dev
□ 2. Get Firebase Web API Key from Firebase Console
□ 3. Add test phone +919999999999 (OTP: 123456) in Firebase Console
□ 4. Add test phone +918888888888 (OTP: 654321) in Firebase Console
□ 5. Get idToken for +919999999999 (Steps 1.3 + 1.4 above)
□ 6. POST /api/auth/login              → user created, role: USER
□ 7. GET  /api/users/profile           → returns user profile
□ 8. Get idToken for +918888888888
□ 9. POST /api/auth/vendor/login       → { isRegistered: false }
□ 10. POST /api/vendors/register       → vendor created, status: PENDING
□ 11. POST /api/auth/vendor/login      → { success: true, vendor: { status: "PENDING" } }
```

---

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| `No token provided` | Missing Authorization header | Add `Authorization: Bearer <token>` |
| `Unauthorized` | Token expired or wrong | Get a fresh token (Step 1) |
| `Cannot GET /api/...` | Wrong URL or method | Check URL and HTTP method |
| `Vendor already registered` | Calling register twice | Use vendor login instead |
| Server not responding | Server not running | Run `npm run dev` |
| `Firebase: Error (auth/...)` | Wrong Web API Key | Double-check key from Firebase Console |

---

## Token Tips

- Firebase ID tokens **expire after 1 hour**
- When you get `401 Unauthorized`, just repeat Step 1 to get a fresh token
- User token and Vendor token are different — use the matching phone number for each
- Keep both tokens open in separate Postman tabs for easy switching
