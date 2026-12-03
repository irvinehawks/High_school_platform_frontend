# Siyansundu School Frontend

A modern React TypeScript frontend application for the Siyansundu School Management System, built with Vite and Tailwind CSS v3.

## Features

- **Authentication**: JWT-based authentication with role-based access control
- **User Registration**: Complete signup functionality for new users
- **Role-based Dashboards**: 
  - Student Dashboard: View assignments, results, and timetable
  - Teacher Dashboard: Manage assignments, grade submissions, and enter results
  - Admin Dashboard: Manage students, classes, and teachers
- **Responsive Design**: Mobile-first design with Tailwind CSS v3
- **TypeScript**: Full type safety with interfaces matching backend DTOs
- **Modern UI**: Clean, professional interface with intuitive navigation
- **Form Validation**: Comprehensive client-side validation with React Hook Form

## Tech Stack

- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS v3** for styling
- **React Router** for navigation
- **React Hook Form** for form handling
- **Axios** for API communication
- **Context API** for state management

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Backend server running on `http://localhost:8080`

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:5173`

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Project Structure

```
src/
├── components/          # Reusable UI components
├── contexts/           # React contexts (Auth, etc.)
├── hooks/              # Custom React hooks
├── pages/              # Page components
├── services/           # API service layer
├── types/              # TypeScript type definitions
└── App.tsx            # Main application component
```

## API Integration

The frontend integrates with the Siyansundu backend API:

- **Authentication**: 
  - `/api/auth/signin` - User login
  - `/api/auth/signup` - User registration
- **Student endpoints**: `/api/student/*`
- **Teacher endpoints**: `/api/teacher/*`
- **Admin endpoints**: `/api/admin/*`

## User Registration & Authentication

### Admin User Creation
**Only administrators can create new user accounts.** Regular users cannot self-register.

1. **Admin Access:** Log in as admin and navigate to the admin dashboard
2. **Create User:** Click "Create New User" button or navigate to `/signup`
3. **Fill Form:** Complete the registration form with user details
4. **Account Types:**
   - **Student**: Can view assignments, submit work, and check results
   - **Teacher**: Can create assignments, grade submissions, and enter results
   - **Staff**: Additional staff functionality (extensible)
   - **Admin**: Full system access (created by default)

### Login Process
1. Navigate to `/login` in your browser
2. Enter your username and password
3. Click "Sign in" to access your dashboard

### User Management
- Admins can view all created users in the dashboard
- User status (Active/Inactive) can be managed
- Users are organized by role and creation date

## User Roles

- **ADMIN**: Full system access, can manage students, classes, and teachers
- **TEACHER**: Can create assignments, grade submissions, and enter results
- **STUDENT**: Can view assignments, submit work, and check results
- **STAFF**: Additional staff functionality (extensible)

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Environment Variables

Create a `.env` file in the root directory:

```
VITE_API_BASE_URL=http://localhost:8080/api
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is part of the Siyansundu School Management System.