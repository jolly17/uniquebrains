# UniqueBrains Technical Documentation

> **For Future Developers** - Everything you need to know to work on this codebase.

## Table of Contents
1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Getting Started](#getting-started)
5. [Architecture](#architecture)
6. [Design System](#design-system)
7. [Authentication](#authentication)
8. [Database Schema](#database-schema)
9. [API Services](#api-services)
10. [Deployment](#deployment)
11. [Environment Variables](#environment-variables)
12. [Key Features](#key-features)
13. [Testing](#testing)
14. [Troubleshooting](#troubleshooting)

---

## Project Overview

UniqueBrains is a platform for the neurodiverse community featuring:
- **Courses**: Free online courses for neurodivergent learners
- **Community**: Q&A forum for parents and caregivers
- **Content**: Educational resources about neurodiversity
- **Care**: Interactive roadmap for care journey milestones

**Live Site**: https://uniquebrains.org  
**Repository**: https://github.com/jolly17/uniquebrains

---

## Tech Stack

### Frontend
- **React 18** - UI framework
- **React Router v6** - Client-side routing
- **Vite** - Build tool and dev server
- **CSS Modules** - Styling (no CSS-in-JS)

### Backend
- **Supabase** - Backend as a Service
  - PostgreSQL database
  - Authentication (email + OAuth)
  - Row Level Security (RLS)
  - Edge Functions
  - Real-time subscriptions
  - File storage

### Deployment
- **GitHub Pages** - Static hosting
- **GitHub Actions** - CI/CD (optional)

### Third-Party Services
- **Sentry** - Error monitoring
- **Resend** - Email notifications
- **Google Analytics** - Analytics

---

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Layout.jsx       # Main layout with header/footer
│   ├── CourseCard.jsx   # Course display card
│   ├── EmptyState.jsx   # Empty state component
│   ├── Skeleton.jsx     # Loading skeletons
│   ├── Toast.jsx        # Toast notifications
│   └── ...
├── context/             # React Context providers
│   └── AuthContext.jsx  # Authentication state
├── data/                # Static data and constants
│   ├── constants.js     # App-wide constants
│   └── milestones.js    # Care roadmap milestones
├── lib/                 # Utility libraries
│   ├── supabase.js      # Supabase client
│   ├── auth.js          # Auth helper functions
│   ├── sentry.js        # Sentry configuration
│   └── errorHandler.js  # Error handling utilities
├── pages/               # Page components (routes)
│   ├── LandingPage.jsx  # Home page
│   ├── Courses.jsx      # Course marketplace
│   ├── Community.jsx    # Community Q&A
│   ├── Content.jsx      # Content resources
│   ├── CareTimeline.jsx # Care roadmap
│   └── ...
├── services/            # API service functions
│   ├── courseService.js # Course CRUD operations
│   ├── communityService.js # Community Q&A
│   ├── enrollmentService.js # Enrollments
│   └── ...
├── styles/              # Global styles and design system
│   ├── tokens.css       # Design tokens (colors, spacing)
│   ├── dark-mode.css    # Global dark mode overrides
│   ├── utilities.css    # Utility classes
│   ├── buttons.css      # Button styles
│   └── hero.css         # Shared hero section
├── utils/               # Utility functions
│   ├── timezoneUtils.js # Timezone conversion helpers
│   └── courseImageGenerator.js # Category icons & gradients
├── App.jsx              # Root component with routes
├── main.jsx             # Entry point
└── index.css            # Global styles

public/                  # Static assets
├── Uniquebrains-mascot.png  # Favicon/logo
└── ...

supabase/                # Supabase configuration
├── migrations/          # Database migrations
└── functions/           # Edge functions

scripts/                 # Build and utility scripts
├── generate-sitemap.js  # Sitemap generator
└── update-meta-tags.js  # SEO meta tags
```

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Supabase account (for backend)

### Installation

```bash
# Clone the repository
git clone https://github.com/jolly17/uniquebrains.git
cd uniquebrains

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start development server
npm run dev
```

### Environment Setup

Create a `.env` file with:
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_SENTRY_DSN=your_sentry_dsn (optional)
```

---

## Architecture

### Component Architecture

```
App.jsx
├── AuthProvider (context)
│   └── BrowserRouter
│       └── Routes
│           ├── Layout (shared header/footer)
│           │   ├── LandingPage
│           │   ├── Courses
│           │   ├── CourseDetail
│           │   ├── Community
│           │   ├── Content
│           │   ├── CareTimeline
│           │   └── ...
│           └── Auth pages (no layout)
│               ├── Login
│               ├── Register
│               └── AuthCallback
```

### Data Flow

1. **User Action** → Component
2. **Component** → Service Function (e.g., `courseService.js`)
3. **Service** → Supabase Client
4. **Supabase** → PostgreSQL (with RLS)
5. **Response** → Component State → UI Update

### State Management

- **AuthContext**: User authentication state, profile, active portal
- **Local State**: Component-specific state with `useState`
- **Server State**: Fetched via services, cached in component state

---

## Design System

### Design Tokens (`src/styles/tokens.css`)

```css
/* Colors */
--color-indigo: #4f46e5;      /* Primary brand color */
--color-purple: #7c3aed;      /* Secondary brand color */
--gradient-primary: linear-gradient(135deg, #667eea 0%, #764ba2 100%);

/* Typography */
--font-family: 'Inter', system-ui, sans-serif;
--font-size-base: 1rem;       /* 16px */
--font-size-lg: 1.125rem;     /* 18px */
--font-size-xl: 1.25rem;      /* 20px */

/* Spacing */
--spacing-1: 0.25rem;         /* 4px */
--spacing-2: 0.5rem;          /* 8px */
--spacing-4: 1rem;            /* 16px */
--spacing-8: 2rem;            /* 32px */

/* Shadows */
--shadow-card: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
--shadow-card-hover: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
```

### Dark Mode

The app supports automatic dark mode via `@media (prefers-color-scheme: dark)`:

- **`tokens.css`**: Overrides CSS variables (colors, backgrounds, borders) for dark mode
- **`dark-mode.css`**: Comprehensive overrides for all hardcoded light colors across pages/components

**Dark palette:**
| Token | Value | Usage |
|-------|-------|-------|
| `#111827` | Darkest | Page backgrounds |
| `#1f2937` | Dark | Cards, modals, containers |
| `#1e293b` | Alt dark | Secondary surfaces |
| `#374151` | Medium | Borders, hover states |
| `#4b5563` | Light | Active states |
| `#f9fafb` | Lightest | Primary text |
| `#e5e7eb` | Light gray | Secondary text |
| `#9ca3af` | Gray | Muted text |

When adding new components, prefer CSS variables from `tokens.css`. If you must use hardcoded colors, add corresponding dark mode overrides in `dark-mode.css`.

### Shared Components

- **Hero Section**: Use `.hero-section` class for consistent page headers
- **Buttons**: Use classes from `buttons.css` (`.btn`, `.btn-primary`, etc.)
- **Cards**: Use `.card` class for consistent card styling
- **Empty States**: Use `<EmptyState>` component
- **Loading**: Use `<Skeleton>` components

---

## Authentication

### Auth Flow

1. **Email Sign Up**: User registers → Email verification → Profile creation
2. **OAuth**: Google/GitHub → Callback → Profile creation
3. **Sign In**: Email/password or OAuth → JWT token → Session
4. **Forgot Password**: User enters email → Reset link sent → Click link → Set new password
5. **Change Password**: Logged-in user → Profile page → Password & Security section → Set new password

### Password Reset Flow (PKCE)

The password reset flow uses Supabase's PKCE (Proof Key for Code Exchange) flow:

1. User visits `/forgot-password` and enters their email
2. A `password_recovery_pending` flag is stored in `localStorage`
3. Supabase sends a reset email with a link to `https://uniquebrains.org/?code=xxx`
4. When the user clicks the link, Supabase's `detectSessionInUrl` automatically exchanges the code
5. `PasswordRecoveryDetector` component (in `App.jsx`) listens for `PASSWORD_RECOVERY` or `SIGNED_IN` auth events
6. When detected (combined with the localStorage flag), the user is redirected to `/auth/reset-password`
7. User sets their new password via `supabase.auth.updateUser({ password })`

**Key files:**
- `src/pages/ForgotPassword.jsx` — Email input form for requesting reset
- `src/pages/ResetPassword.jsx` — New password form after clicking email link
- `src/pages/StudentProfile.jsx` — Change Password section (for logged-in users)
- `src/lib/auth.js` — `resetPassword()` and `updatePassword()` functions

**Important:** The `PasswordRecoveryDetector` in `App.jsx` is critical because Supabase strips the redirect path and sends users to the root URL. The detector catches the auth event and navigates to the reset page without breaking the PKCE code verifier.

### Change Password (Profile Page)

Logged-in users can change their password from the Profile page (`/profile`):
- **Email users**: See "Change Password" button
- **Google OAuth users**: See "Set Password" button (allows adding email/password login to their account)

### Auth Context (`src/context/AuthContext.jsx`)

```jsx
const { 
  user,           // Supabase user object
  profile,        // User profile from profiles table
  loading,        // Auth loading state
  activePortal,   // 'learning' or 'teaching'
  availablePortals,
  login,
  logout,
  signUp
} = useAuth();
```

### Protected Routes

```jsx
// In App.jsx
<Route element={<ProtectedRoute />}>
  <Route path="/profile" element={<Profile />} />
  <Route path="/courses/my-courses" element={<MyCourses />} />
</Route>
```

---

## Database Schema

### Core Tables

```sql
-- Users (managed by Supabase Auth)
auth.users

-- User profiles
profiles (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES auth.users,
  first_name text,
  last_name text,
  role text, -- 'student', 'instructor', 'admin'
  bio text,
  expertise text[],
  created_at timestamp
)

-- Courses
courses (
  id uuid PRIMARY KEY,
  instructor_id uuid REFERENCES profiles,
  title text,
  description text,
  category text,
  course_type text, -- 'group', '1-on-1'
  is_published boolean,
  timezone text,
  meeting_link text,
  created_at timestamp
)

-- Enrollments
enrollments (
  id uuid PRIMARY KEY,
  course_id uuid REFERENCES courses,
  student_id uuid REFERENCES profiles,
  status text, -- 'enrolled', 'dropped'
  enrolled_at timestamp
)

-- Sessions
sessions (
  id uuid PRIMARY KEY,
  course_id uuid REFERENCES courses,
  title text,
  start_time timestamp,
  duration_minutes integer
)

-- Community Topics
community_topics (
  id uuid PRIMARY KEY,
  name text,
  slug text,
  description text,
  cover_image_url text
)

-- Community Questions
community_questions (
  id uuid PRIMARY KEY,
  topic_id uuid REFERENCES community_topics,
  user_id uuid REFERENCES profiles,
  title text,
  content text,
  created_at timestamp
)
```

### Row Level Security (RLS)

All tables have RLS policies. Key patterns:
- **Public read**: Courses, topics, questions
- **Authenticated write**: Own profile, own enrollments
- **Instructor access**: Own courses, enrolled students
- **Admin access**: All data

---

## API Services

### Service Pattern

```javascript
// src/services/courseService.js
import { supabase } from '../lib/supabase';

export async function getAllPublishedCourses() {
  const { data, error } = await supabase
    .from('courses')
    .select(`
      *,
      instructor:profiles!instructor_id(first_name, last_name)
    `)
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}
```

### Available Services

| Service | Purpose |
|---------|---------|
| `courseService.js` | Course CRUD, enrollment counts |
| `enrollmentService.js` | Enroll/unenroll students |
| `communityService.js` | Topics, questions, answers |
| `sessionService.js` | Course sessions |
| `messageService.js` | Chat messages |
| `accessService.js` | Access control checks |

---

## Deployment

### Build Process

```bash
# Build for production
npm run build

# Output goes to /docs folder (for GitHub Pages)
```

### GitHub Pages Setup

1. Repository Settings → Pages
2. Source: Deploy from branch
3. Branch: `main`, folder: `/docs`
4. Custom domain: `uniquebrains.org`

### Build Scripts

- `npm run build` - Full build with sitemap and meta tags
- `npm run dev` - Development server
- `npm run preview` - Preview production build

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | Yes | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase anonymous key |
| `VITE_SENTRY_DSN` | No | Sentry error tracking DSN |
| `VITE_GA_ID` | No | Google Analytics ID |

---

## Key Features

### 1. Course Marketplace
- Browse published courses
- Filter by category (Performing Arts 🎭, Visual Arts 🎨, Parenting 👨‍👩‍👧‍👦, Academics 📚, Language 🌍, Spirituality 🧘, Life Skills 🌱, Hobbies 🎮, Networking ☕)
- Search by title/description
- Enroll in courses
- Course card images generated from category (gradient + emoji icon via `courseImageGenerator.js`)
- Admin-configurable course display order (client-side sorting by `display_order`)
- Timezone-aware session scheduling (`timezoneUtils.js` handles 12h/24h format conversion)

### 2. Community Q&A
- Topic-based organization
- Ask and answer questions
- Upvote answers

### 3. Care Roadmap
- Interactive milestone timeline
- Resource listings by location
- Provider directory

### 4. Content Library
- Neurodiversity education
- Sensory differences guide
- Shareable resources

---

## Testing

### Manual Testing Checklist

- [ ] User registration (email)
- [ ] User login/logout
- [ ] OAuth (Google)
- [ ] Forgot password (email reset link)
- [ ] Reset password (via email link)
- [ ] Change password (from profile page)
- [ ] Course browsing
- [ ] Course enrollment
- [ ] Community Q&A
- [ ] Profile editing
- [ ] Mobile responsiveness
- [ ] Dark mode (toggle OS dark mode and verify all pages)

### Running Tests

```bash
# Run unit tests (if configured)
npm run test

# Run linting
npm run lint
```

---

## Troubleshooting

### Common Issues

**1. Supabase connection errors**
- Check `.env` file has correct credentials
- Verify Supabase project is active
- Check RLS policies allow the operation

**2. Build failures**
- Clear `node_modules` and reinstall
- Check for TypeScript/ESLint errors
- Verify all imports are correct

**3. Styling issues**
- Check CSS variable definitions in `tokens.css`
- Verify class names match CSS files
- Check for CSS specificity conflicts

**4. Auth issues**
- Clear browser storage
- Check Supabase auth settings
- Verify redirect URLs are configured

### Debug Mode

```javascript
// Enable Supabase debug logging
import { supabase } from './lib/supabase';
supabase.auth.onAuthStateChange((event, session) => {
  console.log('Auth event:', event, session);
});
```

---

## Contributing

### Code Style

- Use functional components with hooks
- Use CSS modules (no inline styles)
- Use design tokens for colors/spacing
- Follow existing file naming conventions

### Pull Request Process

1. Create feature branch from `main`
2. Make changes with clear commits
3. Test locally
4. Create PR with description
5. Wait for review

---

## Contact

- **Email**: hello@uniquebrains.org
- **GitHub Issues**: For bug reports and feature requests

---

*Last updated: March 2026*

## Analytics events

GA4, loaded by `src/utils/analytics.ts`. Analytics cookies stay off until the visitor accepts the banner (`src/lib/consent.ts`). The `Events` type in `analytics.ts` is the source for this table. Never put names, emails or child details in params.

| Event | Params |
|---|---|
| `sign_up_start` | `method` (email, google) |
| `sign_up_complete` | `method`, `role` |
| `login` | `method` |
| `enroll_click`, `enroll_success`, `enroll_blocked_login` | `course_id`, `paid` |
| `search` | `term` (scrubbed), `results` |
| `filter_change` | `filter`, `value`, `results` |
| `share` | `content_type` (question, reply, resource, article, course), `method` |
| `cta_click` | `location` (hero, band, footer), `label` |
| `donate_click`, `feedback_click` | none |
| `question_asked`, `answer_posted` | none |
| `notification_opened` | `type` |
| `preference_changed` | `type`, `channel` |
| `follow_toggled` | `kind` (topic, course_category, question), `following` |
| `claim_started`, `claim_submitted`, `claim_approved`, `professional_answer_viewed` | none |
| `report_submitted` | `kind` (answer, question, listing, profile) |

Two GA4 stream settings matter. Keep "Page changes based on browser history events" on, it sends every page view after the first. Turn on URL query parameter redaction for `q`, `code`, `token` and `email`, or search text reaches GA in those page views.

To see events in GA4 DebugView, run the app locally (dev builds send `debug_mode`). UTM parameters and referrer are collected by GA4 itself.
