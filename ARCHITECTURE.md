# Police Record Management System - Architecture Documentation

## System Architecture

The PRMS follows a modern, cloud-native architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  ┌────────────────────────────────────────────────────┐     │
│  │         React SPA (TypeScript + Tailwind)          │     │
│  │  - Authentication Context                          │     │
│  │  - Protected Routes                                │     │
│  │  - Feature Components                              │     │
│  └────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ HTTPS/JWT
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Supabase Platform                       │
│  ┌────────────────┐  ┌──────────────────────────────┐      │
│  │  Supabase Auth │  │    Edge Functions (API)       │      │
│  │  - JWT Tokens  │  │  - users-api                  │      │
│  │  - Sessions    │  │  - firs-api                   │      │
│  └────────────────┘  │  - criminal-records-api       │      │
│                      │  - cases-api                  │      │
│                      └──────────────────────────────┘      │
│                               │                             │
│                               │ SQL                         │
│                               ▼                             │
│  ┌──────────────────────────────────────────────────┐      │
│  │         PostgreSQL Database                       │      │
│  │  - Row Level Security (RLS)                       │      │
│  │  - Foreign Keys & Constraints                     │      │
│  │  - Triggers & Functions                           │      │
│  │  - Indexes for Performance                        │      │
│  └──────────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

## Layered Architecture

### Presentation Layer (React Frontend)

**Responsibilities:**
- User interface rendering
- Form validation
- State management
- Route protection
- User interactions

**Components:**
```
components/
├── Layout.tsx              # Main layout with navigation
├── Dashboard.tsx           # Statistics and overview
├── FIRManagement.tsx       # FIR CRUD operations
├── CriminalRecords.tsx     # Criminal records management
├── CaseTracking.tsx        # Case lifecycle management
├── UserManagement.tsx      # User administration
├── Login.tsx               # Authentication UI
└── ProtectedRoute.tsx      # Authorization wrapper
```

**Context:**
```
contexts/
└── AuthContext.tsx         # Authentication state management
```

### API Layer (Supabase Edge Functions)

**Responsibilities:**
- Request validation
- Business logic
- Authorization checks
- Audit logging
- Database operations

**Edge Functions:**
```
functions/
├── users-api/              # User management endpoint
├── firs-api/               # FIR operations endpoint
├── criminal-records-api/   # Criminal records endpoint
└── cases-api/              # Case tracking endpoint
```

**Each function handles:**
- CORS headers
- JWT validation
- Role-based access control
- Error handling
- Response formatting

### Data Layer (PostgreSQL)

**Responsibilities:**
- Data persistence
- Data integrity
- Access control
- Query optimization
- Audit trail

**Tables:**
```
Database Schema:
├── user_profiles           # User information & roles
├── firs                    # First Information Reports
├── criminal_records        # Criminal database
├── criminal_record_updates # Pending updates queue
├── cases                   # Investigation cases
├── case_notes              # Case investigation notes
└── audit_logs              # System activity log
```

## Security Architecture

### Authentication Flow

```
1. User Login (Email + Password)
   ↓
2. Supabase Auth validates credentials
   ↓
3. JWT token generated & returned
   ↓
4. Token stored in AuthContext
   ↓
5. Token sent with every API request
   ↓
6. Edge Function validates token
   ↓
7. User profile loaded from database
   ↓
8. Role checked for authorization
```

### Authorization Hierarchy

```
Admin (Highest Privilege)
├── All Officer permissions
├── User management (create, update, deactivate)
├── Approve/reject criminal record updates
├── View audit logs
└── System configuration

Officer (Medium Privilege)
├── All Viewer permissions
├── Create & edit FIRs
├── Create & edit criminal records
├── Create & manage cases
├── Add case notes
└── Request criminal record updates

Viewer (Lowest Privilege)
├── View FIRs
├── View criminal records
├── View cases
└── View case notes
```

### Row Level Security (RLS)

Each table has RLS policies that enforce:

1. **user_profiles**
   - Users can view their own profile
   - Admins can view all profiles
   - Only admins can create/update profiles

2. **firs**
   - All authenticated users can view
   - Officers/Admins can create
   - Creators and assigned officers can update

3. **criminal_records**
   - All authenticated users can view
   - Officers/Admins can create
   - Only admins can update directly

4. **cases**
   - All authenticated users can view
   - Officers/Admins can create
   - Creators and assigned officers can update

5. **audit_logs**
   - Only admins can view
   - All authenticated users can insert (via triggers)

## Data Flow Patterns

### Creating a New FIR

```
User Action (Frontend)
   ↓
Form Validation (Client-side)
   ↓
POST /firs-api (with JWT)
   ↓
Edge Function validates JWT
   ↓
Check user role (Officer/Admin)
   ↓
Generate FIR number (server-side)
   ↓
Insert into database
   ↓
RLS checks permission
   ↓
Log audit entry
   ↓
Return created FIR
   ↓
Update UI with new data
```

### Updating Criminal Records (with Approval)

```
Officer Request
   ↓
POST /criminal-records-api?action=request-update
   ↓
Create update request record
   ↓
Status: pending
   ↓
Admin Reviews
   ↓
POST /criminal-records-api?action=approve-update
   ↓
Validate admin role
   ↓
Fetch original record
   ↓
Apply changes
   ↓
Increment version number
   ↓
Update status: approved
   ↓
Log audit entry
```

## Database Design Patterns

### Auto-Generated Identifiers

All major entities have auto-generated identifiers:
- FIRs: `FIR/YYYY/NNNNNN`
- Criminal Records: `CR/YYYY/NNNNNN`
- Cases: `CASE/YYYY/NNNNNN`

Implemented via PostgreSQL functions called during INSERT.

### Audit Trail Pattern

```sql
CREATE TABLE audit_logs (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES user_profiles(id),
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id uuid,
  details jsonb,
  ip_address text,
  created_at timestamptz DEFAULT now()
);
```

Every sensitive operation creates an audit log entry.

### Soft Delete Pattern

Critical records use `is_active` flag instead of DELETE:
- Maintains referential integrity
- Preserves audit history
- Enables recovery

### Version Control Pattern

Criminal records track changes via version numbers:
```sql
version integer DEFAULT 1
```

Each approved update increments the version.

## Performance Optimizations

### Database Indexes

```sql
-- FIRs
CREATE INDEX idx_firs_fir_number ON firs(fir_number);
CREATE INDEX idx_firs_status ON firs(status);
CREATE INDEX idx_firs_assigned_officer ON firs(assigned_officer_id);

-- Criminal Records
CREATE INDEX idx_criminal_records_criminal_number ON criminal_records(criminal_number);
CREATE INDEX idx_criminal_records_full_name ON criminal_records(full_name);

-- Cases
CREATE INDEX idx_cases_case_number ON cases(case_number);
CREATE INDEX idx_cases_status ON cases(status);
```

### Query Optimization

- Use of `maybeSingle()` instead of `single()` to avoid errors
- Selective field fetching with `select()`
- Count queries use `{ count: 'exact', head: true }`
- Filtered queries pushed to database level

### Caching Strategy

- Session data cached in AuthContext
- User profile loaded once per session
- Static data cached in component state
- API responses not cached (real-time data)

## Scalability Considerations

### Horizontal Scaling

- **Frontend**: Stateless React app, easily replicated
- **API**: Edge Functions auto-scale
- **Database**: Supabase handles scaling

### Load Distribution

- Edge Functions run close to users (CDN)
- Database connection pooling via Supabase
- Read replicas for heavy read operations (future)

### Data Growth

- Indexed columns ensure fast queries at scale
- Partitioning strategy for large tables (future)
- Archive old records to separate tables (future)

## Error Handling Strategy

### Frontend

```typescript
try {
  // API call
} catch (err) {
  setError(err instanceof Error ? err.message : 'Operation failed');
} finally {
  setLoading(false);
}
```

### Backend (Edge Functions)

```typescript
try {
  // Operation
} catch (error) {
  return new Response(
    JSON.stringify({ error: error.message }),
    { status: 500, headers: corsHeaders }
  );
}
```

### Database

- Foreign key constraints prevent orphaned records
- Check constraints validate data
- RLS policies prevent unauthorized access
- Triggers maintain data consistency

## Deployment Architecture

### Development

```
Local Development
├── Vite Dev Server (localhost:5173)
├── Supabase Local (optional)
└── Environment: .env
```

### Production

```
Production
├── Static Hosting (Vercel/Netlify)
│   └── React SPA (dist/)
├── Supabase Cloud
│   ├── Edge Functions
│   ├── PostgreSQL
│   └── Auth Service
└── Environment: Platform Variables
```

## Monitoring & Logging

### Application Logs

- Frontend errors logged to console (dev)
- API errors returned in response
- Database errors caught and handled

### Audit Logs

All sensitive operations logged:
- User creation/updates
- FIR creation/updates
- Criminal record changes
- Case updates
- Admin actions

### Performance Monitoring

- Database query performance via Supabase dashboard
- API response times monitored
- Frontend bundle size optimized

## Security Considerations

### Data Protection

- Passwords hashed (Supabase Auth)
- JWTs for session management
- HTTPS enforced
- No sensitive data in logs

### Access Control

- Multi-layered security:
  1. JWT authentication
  2. Role-based authorization
  3. Row-level security
  4. Audit logging

### Compliance

- Audit trail for accountability
- Role separation for checks & balances
- Version control for record integrity
- Secure password policies

## Technology Choices

### Why React?
- Component-based architecture
- Rich ecosystem
- TypeScript support
- Virtual DOM performance

### Why Supabase?
- PostgreSQL (battle-tested)
- Built-in auth
- Row-level security
- Edge Functions
- Real-time capabilities (future)

### Why TypeScript?
- Type safety
- Better IDE support
- Catch errors at compile time
- Self-documenting code

### Why Tailwind CSS?
- Utility-first approach
- Consistent design system
- Small bundle size
- Rapid development

## Future Architecture Enhancements

### Phase 2
- Real-time updates via Supabase Realtime
- File upload for evidence/photos
- Advanced search with full-text indexing
- Export functionality (PDF/Excel)

### Phase 3
- Multi-department support
- Advanced analytics dashboard
- Mobile app (React Native)
- Notification system

### Phase 4
- AI-powered insights
- Predictive analytics
- Integration with external systems
- Advanced reporting tools

---

This architecture provides a solid foundation for a production-ready Police Record Management System with room for growth and enhancement.
