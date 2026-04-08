# Authentication — Interior App Backend

---

## Big Picture

```
┌─────────────────────┐     ┌─────────────────────┐     ┌─────────────────────┐
│   Flutter App        │     │   React Vendor Web   │     │  React Admin Web    │
│   (Abhiraj builds)   │     │   (You build later)  │     │  (Planned — future) │
└──────────┬──────────┘     └──────────┬──────────┘     └─────────────────────┘
           │                           │
           │ Guest by default          │ Always login
           │ Login only when:          │ Phone OTP only
           │ Buy / Book / Pay          │
           │                           │
           └─────────────┬─────────────┘
                         │
                         ▼
              ┌─────────────────────┐
              │   Node.js Backend   │
              │  Express + Prisma   │
              │  /api/v1/...        │
              └──────────┬──────────┘
                         │
           ┌─────────────┼─────────────┐
           ▼             ▼             ▼
    ┌────────────┐ ┌──────────┐ ┌────────────┐
    │ PostgreSQL │ │ Firebase │ │ Cloudinary │
    │  Prisma    │ │   Auth   │ │  (images)  │
    └────────────┘ └──────────┘ └────────────┘
```

---

## How Auth Works (Step by Step)

### Firebase handles identity. Your backend handles everything else.

```
Flutter / React
      │
      │  1. User enters phone number
      │
      ▼
  Firebase
      │
      │  2. Firebase sends OTP SMS
      │  3. User enters OTP
      │  4. Firebase verifies OTP ✓
      │  5. Firebase issues ID Token (short-lived, 1hr)
      │
      ▼
  Your Backend  ←── POST /api/auth/login
                     Authorization: Bearer <firebase_id_token>
      │
      │  6. Firebase Admin SDK verifies the token
      │  7. Extracts uid + phone_number from token
      │  8. Finds or creates User in PostgreSQL
      │  9. Issues YOUR OWN JWT (30 days)
      │
      ▼
  Flutter / React
      │
      │  10. Stores YOUR JWT locally
      │  11. Uses YOUR JWT for ALL future API calls
      │      (never sends Firebase token again)
```

**Why three tokens?**
- Firebase token = just proves "this phone number is real" — expires in 1 hour
- accessToken = short-lived (15 min), used for every API call
- refreshToken = long-lived (30 days), used only to silently get a new accessToken

**Token lifecycle:**
```
Login → get accessToken (15 min) + refreshToken (30 days)
        refreshToken also saved in DB
                │
                ▼
        Use accessToken for all API calls
                │
        accessToken expires (15 min)
                │
                ▼
        POST /api/auth/refresh  ← sends refreshToken
                │
        Backend checks:
          1. Is JWT signature valid?
          2. Does token match what's in DB? (revocation check)
                │
                ▼
        Get new accessToken → continue silently
        (user never sees login screen)
                │
        User taps Logout
                │
                ▼
        POST /api/auth/logout  ← sends refreshToken
        Backend clears refreshToken from DB
        Old refreshToken now rejected forever
                │
        refreshToken expires (30 days, no logout)
                │
                ▼
        User logs in again with OTP
```

---

## User App — Guest by Default

Users do not need to log in to browse. Login only interrupts when the action requires it.

```
User opens app
      │
      ▼
Browse freely (no login needed):
  ✓ Home screen
  ✓ View all vendors & profiles
  ✓ Browse services
  ✓ Browse products (sofa, chair, etc.)
  ✓ View product detail page
  ✓ Read blogs & inspiration
  ✓ View ratings & reviews
      │
      │  User taps "Buy" / "Book" / "Pay"
      ▼
Login screen appears (Firebase OTP)
      │
      ▼
POST /api/auth/login  (Firebase token)
      │
      ▼
Backend returns YOUR JWT + user profile
      │
      ▼
User lands back exactly where they were
Proceeds with the action
```

**Rule for future routes:**
- `GET /api/vendors`, `GET /api/products`, `GET /api/services` → **no middleware** (public)
- `POST /api/orders`, `POST /api/bookings`, `POST /api/reviews` → **verifyJWT** (protected)

---

## Vendor Web — Always Login, Phone OTP Only

Vendors must always log in. No guest mode.

```
Vendor opens web panel
      │
      ▼
Redirected to login (if no session)
      │
      ▼
Enter phone → Firebase OTP → React gets Firebase ID Token
      │
      ▼
POST /api/auth/vendor/login  (Firebase token)
      │
      ├── Vendor NOT found in DB ──→ { isRegistered: false }
      │                               React shows profile setup form
      │                               Vendor fills: name, company, city, phone
      │                               POST /api/vendors/register  (Firebase token)
      │                               Vendor created with status: PENDING
      │                               Call login again → get JWT
      │
      └── Vendor found in DB ──→ { success: true, token, vendor }
                                  React checks vendor.status:
                                    │
                                    ├── PENDING   → "Under review" screen
                                    ├── VERIFIED  → Full dashboard access
                                    ├── REJECTED  → Show reason + re-apply
                                    └── SUSPENDED → Show suspended message
```

**Note:** Cannot add products or services until status is VERIFIED.

---

## Two Separate Entities

User and Vendor are completely separate tables. A Vendor is NOT a User.

| | User | Vendor |
|---|---|---|
| Table | `users` | `vendors` |
| Used by | Flutter mobile app | React vendor web |
| Auth identifier | `firebaseUid` | `firebaseUid` |
| Role field | `role: USER/VENDOR/ADMIN` | `status: PENDING/VERIFIED/...` |
| Login endpoint | `POST /api/auth/login` | `POST /api/auth/vendor/login` |

---

## Middleware Flow

### Step 1 — At Login (Firebase token, one time only)

```
POST /api/auth/login
POST /api/auth/vendor/login
POST /api/vendors/register
         │
         ▼
  verifyFirebaseToken
         │
  Reads Authorization: Bearer <firebase_token>
         │
  Firebase Admin SDK verifies token
         │
  Attaches to req.user:
    req.user.uid           → Firebase UID
    req.user.phone_number  → "+919876543210"
    req.user.email         → if Google login
         │
         ▼
  Controller finds/creates user in DB
  Issues YOUR JWT
```

### Step 2 — All Other Protected Requests (your JWT)

```
GET /api/users/profile
POST /api/orders        (future)
POST /api/bookings      (future)
         │
         ▼
  verifyJWT
         │
  Reads Authorization: Bearer <your_jwt>
         │
  Verifies using JWT_SECRET
         │
  Attaches to req.user:
    req.user.id    → DB user/vendor UUID
    req.user.role  → "USER" or "VENDOR"
         │
         ▼
  Controller uses req.user.id directly
  No extra DB lookup needed for identity
```

---

## All Current API Endpoints

### Auth

| Method | Endpoint | Middleware | Who uses it |
|--------|----------|------------|-------------|
| POST | `/api/auth/login` | verifyFirebaseToken | Flutter — user login/register |
| POST | `/api/auth/vendor/login` | verifyFirebaseToken | React — vendor login |
| POST | `/api/auth/refresh` | none | Flutter/React — silent token refresh |
| POST | `/api/auth/logout` | none | Flutter/React — logout, revokes session |

### Users

| Method | Endpoint | Middleware | Description |
|--------|----------|------------|-------------|
| GET | `/api/users/profile` | verifyJWT | Get logged-in user profile |

### Vendors

| Method | Endpoint | Middleware | Description |
|--------|----------|------------|-------------|
| POST | `/api/vendors/register` | verifyFirebaseToken | First-time vendor registration |

---

## Endpoint Details

### POST /api/auth/login

```
Header:  Authorization: Bearer <firebase_id_token>
Body:    none

Response:
{
  "success": true,
  "accessToken": "eyJhbGci....",      ← use for every API call (expires 15 min)
  "refreshToken": "eyJhbGci....",     ← store safely, use only to refresh (expires 30 days)
  "user": {
    "id": "uuid",
    "firebaseUid": "abc123",
    "phone": "+919876543210",
    "email": null,
    "name": null,
    "role": "USER",
    "isProfileComplete": false
  }
}
```

---

### POST /api/auth/vendor/login

```
Header:  Authorization: Bearer <firebase_id_token>
Body:    none

Response (registered vendor):
{
  "success": true,
  "accessToken": "eyJhbGci....",
  "refreshToken": "eyJhbGci....",
  "vendor": {
    "id": "uuid",
    "name": "John Doe",
    "companyName": "ABC Interiors",
    "status": "PENDING",          ← frontend decides which screen to show
    ...
  }
}

Response (not registered yet):
{
  "success": false,
  "isRegistered": false,
  "message": "Vendor not registered. Please complete registration."
}
```

---

### POST /api/auth/refresh

```
Header:  none
Body:
{
  "refreshToken": "eyJhbGci...."     ← the refreshToken saved at login
}

Response (success):
{
  "success": true,
  "accessToken": "eyJhbGci...."      ← new accessToken, use this going forward
}

Response (refresh token expired):
{
  "message": "Refresh token expired or invalid. Please login again."
}
```
When this fails → send user back to login screen (OTP again).

---

### POST /api/auth/logout

```
Header:  none
Body:
{
  "refreshToken": "eyJhbGci...."
}

Response:
{
  "success": true,
  "message": "Logged out successfully"
}
```
Clears `refreshToken` from DB. After this, calling `/api/auth/refresh` with the old token returns `"Session revoked"` — the user must log in again with OTP.

---

### POST /api/vendors/register

```
Header:  Authorization: Bearer <firebase_id_token>   ← Firebase, not JWT (no JWT yet)
Body:
{
  "name": "John Doe",
  "companyName": "ABC Interiors",
  "phone": "+918888888888",
  "city": "Mumbai",
  "email": "john@abc.com",         (optional)
  "address": "123 Main Street",    (optional)
  "description": "...",            (optional)
  "experience": 5                  (optional)
}

Response:
{
  "success": true,
  "vendor": {
    "id": "uuid",
    "status": "PENDING",
    ...
  }
}
```

After registration → call `POST /api/auth/vendor/login` to get your JWT.

---

### GET /api/users/profile

```
Header:  Authorization: Bearer <YOUR_JWT>    ← not Firebase token
Body:    none

Response:
{
  "id": "uuid",
  "firebaseUid": "abc123",
  "phone": "+919876543210",
  "role": "USER",
  "isProfileComplete": false,
  ...
}
```

---

## Environment Variables

```env
PORT=5000
DATABASE_URL="postgresql://user:password@localhost:5432/interior_app"

# Firebase Admin SDK (from Firebase Console → Project Settings → Service Accounts)
FIREBASE_PROJECT_ID="interiorapp-98446"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@interiorapp-98446.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Access token — short lived (15 min)
JWT_SECRET="make_this_a_long_random_string_123456"

# Refresh token — long lived (30 days), must be different from JWT_SECRET
REFRESH_TOKEN_SECRET="another_long_random_string_for_refresh_789"
```

---

## Files

```
src/
├── config/
│   ├── firebase.js           → Firebase Admin SDK init
│   └── prisma.js             → Prisma client singleton
│
├── middleware/
│   ├── firebaseAuth.js       → verifyFirebaseToken  (used only at login)
│   └── verifyJWT.js          → verifyJWT            (used for all protected routes)
│
├── utils/
│   └── generateToken.js      → generates your JWT after login
│
├── controllers/
│   ├── authController.js     → userLogin, vendorLogin  (verify Firebase → issue tokens)
│   ├── refreshController.js  → refreshAccessToken
│   ├── userController.js     → getProfile
│   └── vendorController.js   → registerVendor
│
└── routes/
    ├── authRoutes.js         → POST /api/auth/login
    │                            POST /api/auth/vendor/login
    │                            POST /api/auth/refresh
    ├── userRoutes.js         → GET /api/users/profile
    └── vendorRoutes.js       → POST /api/vendors/register
```
