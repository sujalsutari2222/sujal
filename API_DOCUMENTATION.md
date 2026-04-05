# Police Record Management System - API Documentation

## Overview

The PRMS API is built using Supabase Edge Functions and follows REST principles. All endpoints require JWT authentication via the Authorization header.

## Base URL

```
https://your-project.supabase.co/functions/v1
```

## Authentication

All API requests must include the Authorization header with a valid JWT token:

```
Authorization: Bearer <your-jwt-token>
```

You can obtain the JWT token after successful login via Supabase Auth.

## Common Headers

```
Authorization: Bearer <token>
Content-Type: application/json
```

## Response Format

### Success Response
```json
{
  "data": {...},
  "count": 10
}
```

### Error Response
```json
{
  "error": "Error message"
}
```

---

## User Management API

**Base Path:** `/users-api`

**Access:** Admin only

### Get All Users

```http
GET /users-api
```

**Response:**
```json
[
  {
    "id": "uuid",
    "full_name": "John Doe",
    "role": "officer",
    "department": "Investigation",
    "badge_number": "OFF001",
    "is_active": true,
    "created_at": "2026-01-14T10:00:00Z",
    "updated_at": "2026-01-14T10:00:00Z"
  }
]
```

### Get User by ID

```http
GET /users-api/{userId}
```

**Response:**
```json
{
  "id": "uuid",
  "full_name": "John Doe",
  "role": "officer",
  "department": "Investigation",
  "badge_number": "OFF001",
  "is_active": true,
  "created_at": "2026-01-14T10:00:00Z",
  "updated_at": "2026-01-14T10:00:00Z"
}
```

### Create User

```http
POST /users-api
```

**Request Body:**
```json
{
  "email": "officer@police.gov",
  "password": "securepassword",
  "full_name": "John Doe",
  "role": "officer",
  "department": "Investigation",
  "badge_number": "OFF001"
}
```

**Response:**
```json
{
  "id": "uuid",
  "full_name": "John Doe",
  "role": "officer",
  "department": "Investigation",
  "badge_number": "OFF001",
  "is_active": true,
  "created_at": "2026-01-14T10:00:00Z",
  "updated_at": "2026-01-14T10:00:00Z"
}
```

### Update User

```http
PUT /users-api/{userId}
```

**Request Body:**
```json
{
  "full_name": "John Doe Updated",
  "role": "admin",
  "department": "Administration",
  "badge_number": "ADM001",
  "is_active": false
}
```

**Response:**
```json
{
  "id": "uuid",
  "full_name": "John Doe Updated",
  "role": "admin",
  "department": "Administration",
  "badge_number": "ADM001",
  "is_active": false,
  "created_at": "2026-01-14T10:00:00Z",
  "updated_at": "2026-01-14T11:00:00Z"
}
```

---

## FIR Management API

**Base Path:** `/firs-api`

**Access:** All authenticated users (create/update: Officer/Admin only)

### Get All FIRs

```http
GET /firs-api
```

**Query Parameters:**
- `status` (optional): Filter by status (registered, under_investigation, closed)
- `search` (optional): Search by FIR number or complainant name

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "fir_number": "FIR/2026/000001",
      "complainant_name": "Robert Williams",
      "complainant_contact": "+1-555-0101",
      "complainant_address": "123 Main Street",
      "incident_date": "2026-01-10T14:30:00Z",
      "incident_location": "Main Street Market",
      "incident_description": "Theft of personal belongings...",
      "assigned_officer_id": "uuid",
      "status": "under_investigation",
      "created_by": "uuid",
      "created_at": "2026-01-10T15:00:00Z",
      "updated_at": "2026-01-10T15:00:00Z",
      "assigned_officer": {
        "id": "uuid",
        "full_name": "John Smith",
        "badge_number": "OFF001"
      },
      "created_by_user": {
        "id": "uuid",
        "full_name": "Sarah Johnson",
        "badge_number": "OFF002"
      }
    }
  ],
  "count": 1
}
```

### Get FIR by ID

```http
GET /firs-api/{firId}
```

**Response:**
```json
{
  "id": "uuid",
  "fir_number": "FIR/2026/000001",
  "complainant_name": "Robert Williams",
  "complainant_contact": "+1-555-0101",
  "complainant_address": "123 Main Street",
  "incident_date": "2026-01-10T14:30:00Z",
  "incident_location": "Main Street Market",
  "incident_description": "Theft of personal belongings...",
  "assigned_officer_id": "uuid",
  "status": "under_investigation",
  "created_by": "uuid",
  "created_at": "2026-01-10T15:00:00Z",
  "updated_at": "2026-01-10T15:00:00Z",
  "assigned_officer": {...},
  "created_by_user": {...}
}
```

### Create FIR

```http
POST /firs-api
```

**Access:** Officer/Admin only

**Request Body:**
```json
{
  "complainant_name": "Robert Williams",
  "complainant_contact": "+1-555-0101",
  "complainant_address": "123 Main Street",
  "incident_date": "2026-01-10T14:30:00Z",
  "incident_location": "Main Street Market",
  "incident_description": "Theft of personal belongings including wallet and phone",
  "assigned_officer_id": "uuid"
}
```

**Response:**
```json
{
  "id": "uuid",
  "fir_number": "FIR/2026/000003",
  "complainant_name": "Robert Williams",
  "status": "registered",
  ...
}
```

### Update FIR

```http
PUT /firs-api/{firId}
```

**Access:** Officer/Admin (must be creator or assigned officer)

**Request Body:**
```json
{
  "complainant_name": "Robert Williams",
  "complainant_contact": "+1-555-0101",
  "complainant_address": "123 Main Street, Apt 4B",
  "incident_date": "2026-01-10T14:30:00Z",
  "incident_location": "Main Street Market",
  "incident_description": "Updated description...",
  "assigned_officer_id": "uuid",
  "status": "under_investigation"
}
```

---

## Criminal Records API

**Base Path:** `/criminal-records-api`

**Access:** All authenticated users (create: Officer/Admin, update: Admin only)

### Get All Criminal Records

```http
GET /criminal-records-api
```

**Query Parameters:**
- `search` (optional): Search by criminal number or name

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "criminal_number": "CR/2026/000001",
      "full_name": "Michael Thompson",
      "aliases": ["Mike T", "Tommy"],
      "date_of_birth": "1985-05-15",
      "gender": "male",
      "address": "789 Elm Street",
      "identification_marks": "Scar on left cheek",
      "criminal_history": [...],
      "version": 1,
      "is_active": true,
      "created_by": "uuid",
      "created_at": "2026-01-10T10:00:00Z",
      "updated_at": "2026-01-10T10:00:00Z",
      "created_by_user": {...}
    }
  ],
  "count": 1
}
```

### Get Criminal Record by ID

```http
GET /criminal-records-api/{recordId}
```

### Create Criminal Record

```http
POST /criminal-records-api
```

**Access:** Officer/Admin only

**Request Body:**
```json
{
  "full_name": "Michael Thompson",
  "aliases": ["Mike T", "Tommy"],
  "date_of_birth": "1985-05-15",
  "gender": "male",
  "address": "789 Elm Street",
  "identification_marks": "Scar on left cheek",
  "photo_url": "https://...",
  "fingerprint_data": "...",
  "criminal_history": [
    {
      "date": "2024-03-15",
      "offense": "Theft",
      "sentence": "6 months"
    }
  ]
}
```

### Get Pending Update Requests

```http
GET /criminal-records-api?action=updates
```

**Access:** All authenticated users

**Response:**
```json
[
  {
    "id": "uuid",
    "criminal_record_id": "uuid",
    "requested_by": "uuid",
    "requested_changes": {...},
    "status": "pending",
    "reviewed_by": null,
    "review_notes": null,
    "created_at": "2026-01-14T10:00:00Z",
    "updated_at": "2026-01-14T10:00:00Z",
    "criminal_record": {...},
    "requested_by_user": {...}
  }
]
```

### Request Criminal Record Update

```http
POST /criminal-records-api?action=request-update
```

**Access:** Officer/Admin

**Request Body:**
```json
{
  "criminal_record_id": "uuid",
  "changes": {
    "address": "New address",
    "identification_marks": "Additional marks..."
  }
}
```

### Approve Update Request

```http
POST /criminal-records-api?action=approve-update
```

**Access:** Admin only

**Request Body:**
```json
{
  "update_id": "uuid",
  "review_notes": "Approved after verification"
}
```

### Reject Update Request

```http
POST /criminal-records-api?action=reject-update
```

**Access:** Admin only

**Request Body:**
```json
{
  "update_id": "uuid",
  "review_notes": "Insufficient evidence"
}
```

---

## Case Tracking API

**Base Path:** `/cases-api`

**Access:** All authenticated users (create/update: Officer/Admin only)

### Get All Cases

```http
GET /cases-api
```

**Query Parameters:**
- `status` (optional): Filter by status (open, under_investigation, closed)
- `priority` (optional): Filter by priority (low, medium, high, critical)
- `search` (optional): Search by case number or title

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "case_number": "CASE/2026/000001",
      "fir_id": "uuid",
      "title": "Downtown Market Theft Investigation",
      "description": "Investigation into organized theft ring...",
      "status": "under_investigation",
      "assigned_officer_id": "uuid",
      "priority": "high",
      "created_by": "uuid",
      "created_at": "2026-01-10T16:00:00Z",
      "updated_at": "2026-01-10T16:00:00Z",
      "closed_at": null,
      "fir": {...},
      "assigned_officer": {...},
      "created_by_user": {...}
    }
  ],
  "count": 1
}
```

### Get Case by ID

```http
GET /cases-api/{caseId}
```

### Create Case

```http
POST /cases-api
```

**Access:** Officer/Admin only

**Request Body:**
```json
{
  "fir_id": "uuid",
  "title": "Downtown Market Theft Investigation",
  "description": "Investigation into organized theft ring operating in downtown market area",
  "assigned_officer_id": "uuid",
  "priority": "high"
}
```

### Update Case

```http
PUT /cases-api/{caseId}
```

**Access:** Officer/Admin (must be creator or assigned officer)

**Request Body:**
```json
{
  "title": "Updated title",
  "description": "Updated description",
  "status": "closed",
  "assigned_officer_id": "uuid",
  "priority": "medium"
}
```

### Get Case Notes

```http
GET /cases-api/{caseId}?action=notes
```

**Response:**
```json
[
  {
    "id": "uuid",
    "case_id": "uuid",
    "note": "Initial investigation commenced. Reviewing CCTV footage.",
    "created_by": "uuid",
    "created_at": "2026-01-10T17:00:00Z",
    "created_by_user": {
      "id": "uuid",
      "full_name": "John Smith",
      "badge_number": "OFF001"
    }
  }
]
```

### Add Case Note

```http
POST /cases-api?action=add-note
```

**Access:** Officer/Admin only

**Request Body:**
```json
{
  "case_id": "uuid",
  "note": "Interviewed three witnesses. All reported seeing suspect on blue motorcycle."
}
```

---

## Error Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 405 | Method Not Allowed |
| 500 | Internal Server Error |

## Rate Limiting

Currently, there are no explicit rate limits, but please use the API responsibly.

## Audit Logging

All sensitive operations (create, update, delete) are automatically logged in the audit_logs table with:
- User ID
- Action performed
- Resource type and ID
- Timestamp
- Additional details

Admins can view audit logs through the database directly.

## Security Considerations

1. All endpoints require JWT authentication
2. Role-based access control is enforced
3. Row-level security (RLS) is enabled on all tables
4. Sensitive operations are logged
5. Input validation is performed on all requests
6. SQL injection protection via parameterized queries

## Support

For API issues or questions, please contact your system administrator.
