# Police Record Management System (PRMS)

A comprehensive, secure, and scalable web-based Police Record Management System built with React, TypeScript, Supabase, and modern web technologies.

## Overview

The Police Record Management System (PRMS) enables police departments to efficiently manage First Information Reports (FIRs), criminal records, case tracking, and user roles through a secure, role-based access control system.

## Features

### Core Functionality

- **FIR Management**: Register, track, and manage First Information Reports with auto-generated FIR numbers
- **Criminal Records**: Maintain comprehensive criminal records with version control and approval workflows
- **Case Tracking**: Track investigation cases with notes, priorities, and status updates
- **User Management**: Role-based user administration with granular permissions
- **Audit Logging**: Complete audit trail of all system activities

### Security Features

- JWT-based authentication via Supabase Auth
- Role-based access control (Admin, Officer, Viewer)
- Row-level security (RLS) on all database tables
- Secure password hashing
- Audit logging for sensitive operations
- Environment-based configuration

### User Roles

#### Admin
- Full system access
- User management (create, update, deactivate)
- Approve/reject criminal record updates
- View audit logs
- All officer and viewer permissions

#### Officer
- Register and manage FIRs
- Create and update criminal records
- Create and manage investigation cases
- Add case notes
- Request criminal record updates
- View all records

#### Viewer
- Read-only access to all records
- View FIRs, criminal records, and cases
- No create or modify permissions

## Technology Stack

### Frontend
- **React 18** - UI library
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **Vite** - Build tool and dev server
- **Lucide React** - Icon library

### Backend
- **Supabase** - Backend as a Service
  - PostgreSQL database
  - Authentication
  - Row-level security
  - Edge Functions (REST API)

### Database
- **PostgreSQL** via Supabase
- Full relational schema with foreign keys
- Indexed for performance
- Automatic timestamp management
- Soft deletes for critical records

## Project Structure

```
prms/
├── src/
│   ├── components/
│   │   ├── CaseTracking.tsx       # Case management UI
│   │   ├── CriminalRecords.tsx    # Criminal records UI
│   │   ├── Dashboard.tsx          # Main dashboard
│   │   ├── FIRManagement.tsx      # FIR management UI
│   │   ├── Layout.tsx             # App layout & navigation
│   │   ├── Login.tsx              # Login page
│   │   ├── ProtectedRoute.tsx     # Route protection
│   │   └── UserManagement.tsx     # User admin UI
│   ├── contexts/
│   │   └── AuthContext.tsx        # Auth state management
│   ├── lib/
│   │   └── supabase.ts            # Supabase client & types
│   ├── App.tsx                    # Main app component
│   ├── main.tsx                   # App entry point
│   └── index.css                  # Global styles
├── supabase/
│   └── functions/
│       ├── users-api/             # User management API
│       ├── firs-api/              # FIR operations API
│       ├── criminal-records-api/  # Criminal records API
│       └── cases-api/             # Case tracking API
├── API_DOCUMENTATION.md           # Complete API docs
├── SETUP.md                       # Setup instructions
└── README.md                      # This file
```

## Database Schema

### Tables

1. **user_profiles** - User information and roles
2. **firs** - First Information Reports
3. **criminal_records** - Criminal records database
4. **criminal_record_updates** - Pending record updates
5. **cases** - Investigation cases
6. **case_notes** - Case investigation notes
7. **audit_logs** - System audit trail

### Key Features

- Auto-generated unique identifiers (FIR/2026/000001, etc.)
- Foreign key constraints for data integrity
- Indexed columns for fast searches
- Row-level security policies
- Automatic timestamp management
- Version control for criminal records

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Supabase account
- Modern web browser

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd prms
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment:
```bash
cp .env.example .env
# Edit .env with your Supabase credentials
```

4. Create your first admin user (see SETUP.md)

5. Start development server:
```bash
npm run dev
```

6. Open http://localhost:5173

### Building for Production

```bash
npm run build
```

The production build will be in the `dist` directory.

## API Endpoints

All endpoints require JWT authentication:

- `POST /functions/v1/users-api` - User management
- `GET/POST/PUT /functions/v1/firs-api` - FIR operations
- `GET/POST /functions/v1/criminal-records-api` - Criminal records
- `GET/POST/PUT /functions/v1/cases-api` - Case tracking

See [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for complete API reference.

## Key Workflows

### Registering a New FIR

1. Officer logs in
2. Navigate to FIRs section
3. Click "Register FIR"
4. Fill in complainant and incident details
5. Assign to investigating officer
6. Submit - FIR number auto-generated

### Creating a Case

1. Officer navigates to Cases
2. Click "Create Case"
3. Optionally link to existing FIR
4. Set priority and assign officer
5. Add initial description
6. Submit - Case number auto-generated

### Updating Criminal Records

1. Officer requests update via form
2. Admin reviews pending requests
3. Admin approves or rejects with notes
4. If approved, record version increments
5. All changes are audit logged

### Managing Users (Admin)

1. Admin navigates to User Management
2. Click "Add User"
3. Enter user details and assign role
4. User receives credentials
5. Admin can activate/deactivate accounts

## Security Best Practices

1. **Never commit credentials** - Use environment variables
2. **Regular password updates** - Enforce strong passwords
3. **Principle of least privilege** - Assign minimum required roles
4. **Monitor audit logs** - Review system activities regularly
5. **Keep dependencies updated** - Regular security updates

## Development

### Code Organization

- Components follow single responsibility principle
- Reusable components for common UI elements
- Centralized state management via Context API
- Type-safe development with TypeScript
- Clean separation of concerns

### Styling Guidelines

- Tailwind CSS utility classes
- Consistent spacing (8px system)
- Professional color scheme
- Responsive design (mobile-first)
- Accessible UI components

## Testing

To run type checking:
```bash
npm run typecheck
```

To run linting:
```bash
npm run lint
```

## Deployment

### Deploying to Production

1. Build the project:
```bash
npm run build
```

2. Deploy the `dist` folder to your hosting provider

3. Ensure environment variables are set in production

4. Edge Functions are already deployed via Supabase

### Recommended Hosting

- **Frontend**: Vercel, Netlify, or Cloudflare Pages
- **Backend**: Supabase (included)
- **Database**: Supabase PostgreSQL (included)

## Performance Considerations

- Indexed database columns for fast queries
- Lazy loading of components
- Optimized bundle size with Vite
- Edge Functions for low-latency API
- Efficient React rendering

## Limitations & Future Enhancements

### Current Limitations
- Single department support
- No file upload for evidence
- No real-time notifications
- No advanced analytics dashboard

### Planned Enhancements
- Multi-department support
- Document/evidence management
- Real-time updates via Supabase Realtime
- Advanced reporting and analytics
- Mobile app version
- Export to PDF functionality

## Contributing

This is an academic/demonstration project. For production use:

1. Implement comprehensive testing
2. Add input validation on all forms
3. Implement rate limiting
4. Add monitoring and logging
5. Security audit before deployment

## License

This project is for educational and demonstration purposes.

## Support

For setup assistance, see [SETUP.md](SETUP.md)

For API documentation, see [API_DOCUMENTATION.md](API_DOCUMENTATION.md)

## Acknowledgments

Built with:
- React & TypeScript
- Supabase
- Tailwind CSS
- Vite
- Lucide Icons

---

**Note**: This is a demonstration project for academic purposes. Ensure proper security audits and compliance with local regulations before deploying in a production law enforcement environment.
#   s u j a l  
 #   s u j a l  
 