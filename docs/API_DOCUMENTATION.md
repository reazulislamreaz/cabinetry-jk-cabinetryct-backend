# J&K Cabinetry API Documentation

REST API for the J&K Cabinetry wholesale cabinetry platform.

| Resource | URL |
|----------|-----|
| Production API | `https://api.jkcabinetryct.com/api/v1` |
| Interactive docs (Swagger UI) | `https://api.jkcabinetryct.com/api/v1/docs` |
| OpenAPI JSON | `https://api.jkcabinetryct.com/api/v1/docs.json` |
| Health check | `https://api.jkcabinetryct.com/health` |
| Static uploads | `https://api.jkcabinetryct.com/uploads/` |

---

## Table of contents

1. [Overview](#overview)
2. [Authentication](#authentication)
3. [Response format](#response-format)
4. [Pagination & filtering](#pagination--filtering)
5. [User roles](#user-roles)
6. [Rate limiting](#rate-limiting)
7. [System endpoints](#system-endpoints)
8. [Auth](#auth)
9. [Users](#users)
10. [Orders](#orders)
11. [Parts](#parts)
12. [Cabinetry](#cabinetry)
13. [Cabinetry categories](#cabinetry-categories)
14. [Collections](#collections)
15. [Stock items](#stock-items)
16. [Stock item titles](#stock-item-titles)
17. [Settings](#settings)
18. [Chat](#chat)
19. [Messages](#messages)
20. [Analytics](#analytics)
21. [Contact](#contact)
22. [Socket.IO (real-time)](#socketio-real-time)
23. [Error codes](#error-codes)

---

## Overview

- **Base path:** `/api/v1`
- **Content type:** `application/json` (unless noted for `multipart/form-data`)
- **Auth header:** `Authorization: Bearer <accessToken>`
- **Local dev default port:** `9879`

All authenticated routes validate the JWT, load the user from the database, and enforce role-based access.

---

## Authentication

### Login flow

1. `POST /auth/login` with email and password.
2. Response includes `accessToken` and `refreshToken` in `data.tokens`.
3. Send the access token on subsequent requests: `Authorization: Bearer <accessToken>`.
4. On **401**, call `POST /auth/refresh-token` with the refresh token to obtain new tokens.
5. `POST /auth/logout` invalidates the refresh token.

### Customer registration flow

1. `POST /user/create-user` (multipart form with business documents).
2. Admin verifies via `PATCH /user/get-all-users/verify/:userId`.
3. Customer receives OTP email; verifies with `POST /auth/verify-otp`.
4. Customer can then log in.

### Password reset flow

1. `POST /auth/forgot-password` → OTP emailed.
2. `POST /auth/verify-otp` (optional, depending on client flow).
3. `POST /auth/reset-password` with email and new password.

---

## Response format

### Success

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Operation completed successfully",
  "data": { },
  "meta": {
    "page": 1,
    "limit": 10,
    "totalResult": 42,
    "totalPages": 5
  },
  "timestamp": "2026-06-15T12:00:00.000Z"
}
```

`meta` is included on paginated list endpoints only.

### Error

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation error message",
  "timestamp": "2026-06-15T12:00:00.000Z"
}
```

---

## Pagination & filtering

Common query parameters on list endpoints:

| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | number | Page number (default: 1) |
| `limit` | number | Items per page (default: 10) |
| `sortBy` | string | Field to sort by |
| `sortOrder` | `asc` \| `desc` | Sort direction |
| `searchTerm` | string | Text search filter |

Module-specific filters are documented per endpoint below.

---

## User roles

| Role | Value | Access |
|------|-------|--------|
| Super Admin | `super_admin` | Full access |
| Admin | `admin` | Admin dashboard, user/order/inventory management |
| Supporting Admin | `supporting_admin` | Limited admin operations |
| Customer | `user` | Own profile, orders, catalog (authenticated), messaging |

Auth middleware accepts role groups such as `common` (any authenticated user) or specific roles like `super_admin`, `admin`.

---

## Rate limiting

| Scope | Limit |
|-------|-------|
| All routes | 2,000 req / 15 min per IP (production) |
| Auth routes (`login`, `register`, `forgot-password`, `reset-password`) | 100 req / 15 min per IP (production) |
| `/health` | Exempt |

---

## System endpoints

### `GET /health`

No authentication. Returns server status and uptime.

### `GET /`

API welcome message with version and documentation link.

### `GET /uploads/*`

Serves uploaded files (images, documents). Public read access with CORS enabled.

---

## Auth

Base path: `/api/v1/auth`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | Public | Register user (admin onboarding flow) |
| POST | `/login` | Public | Login and receive tokens |
| POST | `/verify-otp` | Public | Verify 6-digit email OTP |
| POST | `/forgot-password` | Public | Send password-reset OTP |
| POST | `/resend-otp` | Public | Resend verification OTP |
| POST | `/reset-password` | Public | Reset password after OTP verification |
| POST | `/change-password` | Bearer | Change password (requires old password) |
| PATCH | `/change-password` | Bearer | Alias for change password |
| POST | `/refresh-token` | Public | Exchange refresh token for new tokens |
| POST | `/logout` | Public | Invalidate refresh token |

### `POST /auth/login`

**Body:**

```json
{
  "email": "user@example.com",
  "password": "yourpassword"
}
```

**Response `data`:**

```json
{
  "user": {
    "_id": "...",
    "firstName": "Jane",
    "lastName": "Doe",
    "profileImage": "/uploads/users/...",
    "email": "user@example.com",
    "role": "user"
  },
  "tokens": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

### `POST /auth/register`

**Body:**

```json
{
  "fullName": "Jane Doe",
  "email": "admin@example.com",
  "password": "securepass",
  "role": "admin"
}
```

`role` must be one of: `admin`, `super_admin`, `supporting_admin`, `user`.

---

## Users

Base path: `/api/v1/user`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/create-user` | Public | Wholesale customer registration (multipart) |
| GET | `/get-my-profile` | Bearer | Current user profile |
| PATCH | `/update-my-profile` | Bearer | Update own profile (`profileImage` file) |
| PATCH | `/update-user-profile/` | Bearer | Update profile with documents (admin/self) |
| DELETE | `/delete-my-profile` | Bearer | Delete own account |
| GET | `/get-all-users` | Admin | List customers |
| GET | `/get-all-users/:userId` | Admin | Get customer by ID |
| PATCH | `/get-all-users/status/:userId` | Admin | Update customer status |
| PATCH | `/get-all-users/verify/:userId` | Admin | Approve customer registration |
| PATCH | `/get-all-users/reject/:userId` | Admin | Reject customer registration |
| POST | `/admin-supporting-admin` | Super Admin | Create admin/supporting admin |
| GET | `/admin-supporting-admin` | Admin | List admin users |
| GET | `/admin-supporting-admin/:userId` | Admin | Get admin user |
| DELETE | `/admin-supporting-admin/delete/:userId` | Admin | Delete admin user |

### `POST /user/create-user`

`Content-Type: multipart/form-data`

| Field | Required | Type |
|-------|----------|------|
| firstName | Yes | string |
| lastName | Yes | string |
| email | Yes | string |
| password | Yes | string (min 6) |
| phoneNumber | Yes | string |
| companyName | No | string |
| companyWebsite | No | URL |
| address, city, state, country, zipCode | No | string |
| businessType | No | enum (see below) |
| businessDocument | No | file |
| businessLicense | No | file |
| drivingLicense | No | file |
| salesTaxExemption | No | file |

**businessType values:** `contractor`, `dealer`, `salesRepresentative`, `showroom`, `builderDeveloper`, `distributor`, `retailer`, `onlineRetailer`, `other`

### `PATCH /user/get-all-users/status/:userId`

**Body:**

```json
{
  "status": "verified"
}
```

**status values:** `verified`, `unverified`, `blocked`, `deleted`, `banned`

---

## Orders

Base path: `/api/v1/order`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Admin | List all orders |
| POST | `/` | Bearer | Create order |
| GET | `/my-orders` | Bearer | Current user's orders |
| GET | `/my-orders/stats` | Bearer | Current user's order stats |
| GET | `/order-number/:orderNumber` | Bearer | Get order by order number |
| GET | `/:id` | Bearer | Get order by MongoDB ID |
| PATCH | `/:id` | Admin | Update order |
| PATCH | `/:id/status` | Admin | Update order status only |
| DELETE | `/:id` | Admin | Soft-delete order |
| POST | `/send-payment-link` | Bearer | Email payment link to customer |

### `POST /order`

**Body:**

```json
{
  "items": [
    {
      "partsId": "507f1f77bcf86cd799439011",
      "isAssemblyPrice": false,
      "quantity": 2,
      "totalPrice": 150.00
    }
  ],
  "subtotal": 150.00,
  "totalPrice": 150.00,
  "shippingAddress": {
    "firstName": "Jane",
    "lastName": "Doe",
    "phoneNumber": "2035551234",
    "address": "123 Main St",
    "email": "jane@example.com",
    "country": "US",
    "city": "Hartford",
    "state": "CT",
    "zipCode": "06103"
  },
  "notes": "Optional delivery notes"
}
```

### Order status values

`pending` → `confirmed` → `processing` → `shipped` → `delivered` | `cancelled`

### `POST /order/send-payment-link`

**Body:**

```json
{
  "orderId": "507f1f77bcf86cd799439011",
  "payableAmount": 1500.00,
  "paymentLink": "https://pay.example.com/checkout/abc"
}
```

---

## Parts

Base path: `/api/v1/parts`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Bearer | List parts (pricing visible when logged in) |
| POST | `/` | Admin | Create part (multipart images) |
| GET | `/slug/:slug` | Public | Get part by URL slug |
| GET | `/:id` | Public | Get part by ID |
| PATCH | `/:id` | Admin | Update part |
| DELETE | `/:id` | Admin | Delete part |

**Query params (GET `/`):** `stockItemId`, `stockItemTitleId`, `searchTerm`, `page`, `limit`, `sortBy`, `sortOrder`

### `POST /parts`

`Content-Type: multipart/form-data`

| Field | Required |
|-------|----------|
| title | Yes |
| code | Yes |
| description | Yes |
| stockItemId | Yes (MongoDB ObjectId) |
| stockItemTitleId | Yes (MongoDB ObjectId) |
| price | No |
| assemblyPrice | No |
| mainImage | No (file) |
| images | No (up to 10 files) |

---

## Cabinetry

Base path: `/api/v1/cabinetry`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | List cabinetry lines |
| POST | `/` | Admin | Create cabinetry line |
| GET | `/slug/:slug` | Public | Get by slug |
| GET | `/get-cabinetry-by-stock-item/:id` | Public | Get cabinetry for a stock item |
| GET | `/:id` | Bearer | Get by ID |
| PATCH | `/:id` | Admin | Update |
| DELETE | `/:id` | Admin | Delete |

**Query params (GET `/`):** `cabinetryCategoryId`, `searchTerm`

---

## Cabinetry categories

Base path: `/api/v1/cabinetry-category`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Bearer | List categories |
| POST | `/` | Admin | Create category |
| GET | `/:id` | Bearer | Get category |
| PATCH | `/:id` | Admin | Update category |
| DELETE | `/:id` | Admin | Delete category |

---

## Collections

Base path: `/api/v1/collections`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | List collections |
| POST | `/` | Admin | Create collection |
| GET | `/slug/:slug` | Public | Get by slug |
| GET | `/:id` | Bearer | Get by ID |
| PATCH | `/:id` | Admin | Update |
| DELETE | `/:id` | Admin | Delete |

---

## Stock items

Base path: `/api/v1/stock-item`

Admin-only CRUD for top-level stock categories (e.g. cabinet line groupings).

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Admin | List stock items |
| POST | `/` | Admin | Create (`{ "name": "..." }`) |
| GET | `/:id` | Admin | Get by ID |
| PATCH | `/:id` | Admin | Update name |
| DELETE | `/:id` | Admin | Delete |

---

## Stock item titles

Base path: `/api/v1/stock-item-title`

Admin-only. Titles belong to a parent stock item.

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Admin | List titles (`?stockItemId=`) |
| POST | `/` | Admin | Create (`title`, `stockItemId`) |
| GET | `/:id` | Admin | Get by ID |
| PATCH | `/:id` | Admin | Update title |
| DELETE | `/:id` | Admin | Delete |

---

## Settings

Base path: `/api/v1/settings`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/all` | Public | All CMS settings |
| GET | `/:type` | Public | Settings by type |
| POST | `/` | Admin | Create or update settings |

**type values:** `aboutUs`, `privacyPolicy`, `termsConditions`

### `POST /settings`

```json
{
  "type": "privacyPolicy",
  "content": "<html>或 plain text content</html>"
}
```

---

## Chat

Base path: `/api/v1/chat`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Bearer | List user's chats |
| POST | `/` | Bearer | Create 1:1 chat |
| POST | `/group-chat` | Bearer | Create group chat |
| GET | `/:chatId` | Bearer | Get chat details |
| DELETE | `/:chatId` | Bearer | Delete chat |
| POST | `/:chatId/participants` | Bearer | Add group member |
| DELETE | `/:chatId/participants` | Bearer | Remove group member |
| PATCH | `/:chatId/settings` | Bearer | Update group settings |

---

## Messages

Base path: `/api/v1/message`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/unviewed-count` | Bearer | Unread message count |
| POST | `/send-message` | Bearer | Send message (multipart, up to 10 files) |
| GET | `/get-all-messages/:receiverId` | Bearer | Conversation with user |
| PUT | `/:messageId` | Bearer | Edit message text |
| PATCH | `/:messageId` | Bearer | Mark message seen |
| DELETE | `/:messageId` | Bearer | Delete message |
| PATCH | `/view-all-messages/:chatId` | Bearer | Mark all messages in chat seen |
| POST | `/reaction/:messageId` | Bearer | Add emoji reaction |
| DELETE | `/reaction/:messageId` | Bearer | Remove reaction |
| POST | `/reply` | Bearer | Reply to message (multipart) |
| POST | `/:messageId/forward` | Bearer | Forward message |
| POST | `/:messageId/pin/:chatId` | Bearer | Pin message |
| POST | `/:messageId/unpin/:chatId` | Bearer | Unpin message |
| GET | `/:chatId/search` | Bearer | Search messages (`?searchTerm=`) |

### `POST /message/send-message`

`Content-Type: multipart/form-data`

| Field | Required |
|-------|----------|
| message | Yes |
| receiverId | Yes |
| files | No (up to 10) |

---

## Analytics

Base path: `/api/v1/analytics` (admin only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard-overview` | High-level dashboard metrics |
| GET | `/order-statistics` | Order stats by period |
| GET | `/recent-orders` | Latest orders |

### `GET /analytics/order-statistics`

| Query | Description |
|-------|-------------|
| `period` | `daily`, `weekly`, `monthly`, `yearly` (default: `daily`) |
| `year` | Required when `period=yearly` |

---

## Contact

Base path: `/api/v1/contact`

### `POST /contact` (public)

```json
{
  "fullName": "John Smith",
  "email": "john@example.com",
  "phoneNumber": "2035551234",
  "customerType": "homeowner",
  "howHearAboutUs": "Google",
  "message": "I would like a quote for a kitchen remodel.",
  "nearestLocation": "Hartford, CT"
}
```

Sends an email notification to admins and stores the message in the database.

---

## Socket.IO (real-time)

Connect to the same host as the API (e.g. `wss://api.jkcabinetryct.com`). Authenticate the socket connection with the access token.

### Client → Server events

| Event | Purpose |
|-------|---------|
| `send-message` | Send a real-time message |
| `get-messages` | Fetch messages for a conversation |
| `mark-seen` | Mark messages as read |
| `delete-message` | Delete a message |
| `update-message` | Edit message content |
| `add-reaction` / `remove-reaction` | Message reactions |
| `conversation-list` | List conversations |
| `create-conversation` | Start a conversation |
| `delete-conversation` | Remove a conversation |
| `typing-start` / `typing-stop` | Typing indicators |
| `get-online-users` | Online user list |
| `get-unviewed-message-count` | Unread count |

### Server → Client events

| Event | Purpose |
|-------|---------|
| `new-message` | Incoming message |
| `message-sent` / `message-delivered` / `message-seen` | Delivery receipts |
| `message-updated` / `message-deleted` | Message changes |
| `reaction-added` / `reaction-removed` | Reaction updates |
| `user-typing` | Typing status |
| `user:online` / `user:offline` | Presence |
| `conversation-list-response` | Conversation list result |
| `auth-error` | Authentication failure |

> Typing indicators are handled over Socket.IO, not the REST API.

---

## Error codes

| Code | Meaning |
|------|---------|
| 400 | Bad request / validation error |
| 401 | Missing or invalid token |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 409 | Conflict (e.g. duplicate) |
| 429 | Rate limit exceeded |
| 500 | Internal server error |

---

## Quick reference — all routes

```
GET    /health
GET    /

POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/verify-otp
POST   /api/v1/auth/forgot-password
POST   /api/v1/auth/resend-otp
POST   /api/v1/auth/reset-password
POST   /api/v1/auth/change-password
PATCH  /api/v1/auth/change-password
POST   /api/v1/auth/refresh-token
POST   /api/v1/auth/logout

POST   /api/v1/user/create-user
GET    /api/v1/user/get-my-profile
PATCH  /api/v1/user/update-my-profile
PATCH  /api/v1/user/update-user-profile/
DELETE /api/v1/user/delete-my-profile
GET    /api/v1/user/get-all-users
GET    /api/v1/user/get-all-users/:userId
PATCH  /api/v1/user/get-all-users/status/:userId
PATCH  /api/v1/user/get-all-users/verify/:userId
PATCH  /api/v1/user/get-all-users/reject/:userId
POST   /api/v1/user/admin-supporting-admin
GET    /api/v1/user/admin-supporting-admin
GET    /api/v1/user/admin-supporting-admin/:userId
DELETE /api/v1/user/admin-supporting-admin/delete/:userId

GET    /api/v1/order
POST   /api/v1/order
GET    /api/v1/order/my-orders
GET    /api/v1/order/my-orders/stats
GET    /api/v1/order/order-number/:orderNumber
POST   /api/v1/order/send-payment-link
GET    /api/v1/order/:id
PATCH  /api/v1/order/:id
PATCH  /api/v1/order/:id/status
DELETE /api/v1/order/:id

GET    /api/v1/parts
POST   /api/v1/parts
GET    /api/v1/parts/slug/:slug
GET    /api/v1/parts/:id
PATCH  /api/v1/parts/:id
DELETE /api/v1/parts/:id

GET    /api/v1/cabinetry
POST   /api/v1/cabinetry
GET    /api/v1/cabinetry/slug/:slug
GET    /api/v1/cabinetry/get-cabinetry-by-stock-item/:id
GET    /api/v1/cabinetry/:id
PATCH  /api/v1/cabinetry/:id
DELETE /api/v1/cabinetry/:id

GET    /api/v1/cabinetry-category
POST   /api/v1/cabinetry-category
GET    /api/v1/cabinetry-category/:id
PATCH  /api/v1/cabinetry-category/:id
DELETE /api/v1/cabinetry-category/:id

GET    /api/v1/collections
POST   /api/v1/collections
GET    /api/v1/collections/slug/:slug
GET    /api/v1/collections/:id
PATCH  /api/v1/collections/:id
DELETE /api/v1/collections/:id

GET    /api/v1/stock-item
POST   /api/v1/stock-item
GET    /api/v1/stock-item/:id
PATCH  /api/v1/stock-item/:id
DELETE /api/v1/stock-item/:id

GET    /api/v1/stock-item-title
POST   /api/v1/stock-item-title
GET    /api/v1/stock-item-title/:id
PATCH  /api/v1/stock-item-title/:id
DELETE /api/v1/stock-item-title/:id

GET    /api/v1/settings/all
GET    /api/v1/settings/:type
POST   /api/v1/settings

GET    /api/v1/chat
POST   /api/v1/chat
POST   /api/v1/chat/group-chat
GET    /api/v1/chat/:chatId
DELETE /api/v1/chat/:chatId
POST   /api/v1/chat/:chatId/participants
DELETE /api/v1/chat/:chatId/participants
PATCH  /api/v1/chat/:chatId/settings

GET    /api/v1/message/unviewed-count
POST   /api/v1/message/send-message
GET    /api/v1/message/get-all-messages/:receiverId
PUT    /api/v1/message/:messageId
PATCH  /api/v1/message/:messageId
DELETE /api/v1/message/:messageId
PATCH  /api/v1/message/view-all-messages/:chatId
POST   /api/v1/message/reaction/:messageId
DELETE /api/v1/message/reaction/:messageId
POST   /api/v1/message/reply
POST   /api/v1/message/:messageId/forward
POST   /api/v1/message/:messageId/pin/:chatId
POST   /api/v1/message/:messageId/unpin/:chatId
GET    /api/v1/message/:chatId/search

GET    /api/v1/analytics/dashboard-overview
GET    /api/v1/analytics/order-statistics
GET    /api/v1/analytics/recent-orders

POST   /api/v1/contact
```
