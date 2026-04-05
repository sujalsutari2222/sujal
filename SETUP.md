# Police Record Management System - Setup Guide

## Prerequisites

Before running the application, ensure you have:
- Node.js (v18 or higher)
- npm or yarn
- Supabase account

## Environment Setup

1. Copy the `.env.example` file to `.env`:
```bash
cp .env.example .env
```

2. Fill in your Supabase credentials in `.env`:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Database Setup

The database schema has been automatically created with the following tables:
- `user_profiles` - User information and roles
- `firs` - First Information Reports
- `criminal_records` - Criminal records database
- `criminal_record_updates` - Pending criminal record updates
- `cases` - Investigation cases
- `case_notes` - Case investigation notes
- `audit_logs` - System audit trail

## Creating the First Admin User

Since the system uses role-based access control, you need to create your first admin user:

### Method 1: Using Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to Authentication > Users
3. Click "Add user" and create a user with email and password
4. Copy the user's UUID
5. Go to the SQL Editor and run:

```sql
INSERT INTO user_profiles (id, full_name, role, department, badge_number, is_active)
VALUES (
  'paste-user-uuid-here',
  'Admin User',
  'admin',
  'Administration',
  'ADM001',
  true
);
```

### Method 2: Using SQL (if auth.users table is accessible)

```sql
-- This creates both the auth user and profile in one go
-- Note: Replace with your desired credentials
DO $$
DECLARE
  new_user_id uuid;
BEGIN
  -- The auth.users insertion would need to be done via Supabase Auth API
  -- This is just for reference

  -- After creating user via Auth API, create profile:
  INSERT INTO user_profiles (id, full_name, role, department, badge_number, is_active)
  VALUES (
    new_user_id,
    'Admin User',
    'admin',
    'Administration',
    'ADM001',
    true
  );
END $$;
```

## Running the Application

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. The application will be available at `http://localhost:5173`

## User Roles

The system supports three user roles:

### Admin
- Full system access
- User management (create, update, deactivate users)
- Approve/reject criminal record updates
- View all records and cases
- Access audit logs
- Manage FIRs, cases, and criminal records

### Officer
- Register and manage FIRs
- Create and update criminal records
- Request updates to criminal records (requires admin approval)
- Create and manage cases
- Add case investigation notes
- View all records

### Viewer
- Read-only access to all records
- Can view FIRs, criminal records, and cases
- Cannot create or modify any records

## Default Test Users

After creating your first admin user, you can use the User Management interface to create additional test users:

### Sample Officer
- Email: officer@police.gov
- Role: Officer
- Department: Investigation
- Badge Number: OFF001

### Sample Viewer
- Email: viewer@police.gov
- Role: Viewer
- Department: Records
- Badge Number: VIEW001

## API Endpoints

The system uses Supabase Edge Functions for the REST API:

- `/functions/v1/users-api` - User management (admin only)
- `/functions/v1/firs-api` - FIR operations
- `/functions/v1/criminal-records-api` - Criminal records management
- `/functions/v1/cases-api` - Case tracking and notes

All endpoints require authentication via JWT token.

## Features

### FIR Management
- Register new FIRs with auto-generated FIR numbers
- Assign officers to investigations
- Search by FIR number or complainant name
- Filter by status (registered, under investigation, closed)
- View detailed FIR information

### Criminal Records
- Add criminal records with auto-generated criminal numbers
- Track criminal history and offense records
- Version control for record updates
- Update requests require admin approval
- Search by criminal number or name

### Case Tracking
- Create cases linked to FIRs
- Track case lifecycle (open, under investigation, closed)
- Add timestamped investigation notes
- Assign priority levels (low, medium, high, critical)
- Search and filter cases

### User Management (Admin Only)
- Create new users with roles
- Activate/deactivate user accounts
- Manage user permissions
- View user activity

## Security Features

- JWT-based authentication
- Role-based access control (RBAC)
- Row-level security (RLS) on all tables
- Audit logging for sensitive operations
- Secure password hashing
- Environment-based configuration

## Building for Production

```bash
npm run build
```

The build output will be in the `dist` directory.

## Troubleshooting

### Cannot login
- Ensure you've created a user via Supabase Auth
- Verify you've created the corresponding user_profile record
- Check that `is_active` is set to `true`

### Database errors
- Verify all migrations have been applied
- Check Supabase project status
- Ensure RLS policies are enabled

### API errors
- Verify Edge Functions are deployed
- Check that environment variables are set correctly
- Ensure you're passing the Authorization header

## Support

For issues or questions, please refer to the project documentation or contact your system administrator.
