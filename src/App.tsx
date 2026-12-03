import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardLayout from './components/DashboardLayout';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AuthDebug from './components/AuthDebug';
import { Role } from './types';

// Wrapper component for AdminDashboard with navigation state
const AdminDashboardWrapper: React.FC = () => {
  const [activeView, setActiveView] = useState<string>('dashboard');
  
  return (
    <DashboardLayout 
      activeView={activeView} 
      onNavigationChange={(view) => setActiveView(view)}
    >
      <AdminDashboard 
        activeView={activeView as 'dashboard' | 'students' | 'classes' | 'teachers' | 'reports' | 'subjects'}
        onNavigationChange={(view) => setActiveView(view)}
      />
    </DashboardLayout>
  );
};

// Wrapper component for StudentDashboard with navigation state
const StudentDashboardWrapper: React.FC = () => {
  const [activeView, setActiveView] = useState<string>('dashboard');
  
  return (
    <DashboardLayout 
      activeView={activeView} 
      onNavigationChange={(view) => setActiveView(view)}
    >
      <StudentDashboard 
        activeView={activeView as 'dashboard' | 'assignments' | 'results' | 'timetable'}
        onNavigationChange={(view) => setActiveView(view)}
      />
    </DashboardLayout>
  );
};

// Wrapper component for TeacherDashboard with navigation state
const TeacherDashboardWrapper: React.FC = () => {
  const [activeView, setActiveView] = useState<string>('dashboard');
  
  return (
    <DashboardLayout 
      activeView={activeView} 
      onNavigationChange={(view) => setActiveView(view)}
    >
      <TeacherDashboard 
        activeView={activeView as 'dashboard' | 'assignments' | 'timetable' | 'students' | 'results'}
        onNavigationChange={(view) => setActiveView(view)}
      />
    </DashboardLayout>
  );
};

const ProtectedRoute: React.FC<{ children: React.ReactNode; allowedRoles: Role[] }> = ({ 
  children, 
  allowedRoles 
}) => {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  const { isAuthenticated, user } = useAuth();

  return (
    <Routes>
      <Route 
        path="/login" 
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />} 
      />
      
      <Route 
        path="/signup" 
        element={
          <ProtectedRoute allowedRoles={[Role.ADMIN]}>
            <SignupPage />
          </ProtectedRoute>
        } 
      />
      
      <Route 
        path="/dashboard" 
        element={
          <ProtectedRoute allowedRoles={[Role.ADMIN, Role.TEACHER, Role.STUDENT]}>
            {user?.role === Role.STUDENT && <StudentDashboardWrapper />}
            {user?.role === Role.TEACHER && <TeacherDashboardWrapper />}
            {user?.role === Role.ADMIN && <AdminDashboardWrapper />}
          </ProtectedRoute>
        } 
      />

      <Route 
        path="/student/dashboard" 
        element={
          <ProtectedRoute allowedRoles={[Role.STUDENT]}>
            <StudentDashboardWrapper />
          </ProtectedRoute>
        }
      />
      <Route 
        path="/teacher/dashboard" 
        element={
          <ProtectedRoute allowedRoles={[Role.TEACHER]}>
            <TeacherDashboardWrapper />
          </ProtectedRoute>
        }
      />
<Route 
        path="/admin/dashboard" 
        element={
          <ProtectedRoute allowedRoles={[Role.ADMIN]}>
            <AdminDashboardWrapper />
          </ProtectedRoute>
        }
      />
      
      <Route path="/unauthorized" element={
        isAuthenticated && user ? (
          user.role === Role.ADMIN ? <Navigate to="/admin/dashboard" replace /> :
          user.role === Role.TEACHER ? <Navigate to="/teacher/dashboard" replace /> :
          user.role === Role.STUDENT ? <Navigate to="/student/dashboard" replace /> :
          <Navigate to="/dashboard" replace />
        ) : (
          <Navigate to="/login" replace />
        )
      } />
      
      <Route path="/" element={
        isAuthenticated && user ? (
          user.role === Role.ADMIN ? <Navigate to="/admin/dashboard" replace /> :
          user.role === Role.TEACHER ? <Navigate to="/teacher/dashboard" replace /> :
          user.role === Role.STUDENT ? <Navigate to="/student/dashboard" replace /> :
          <Navigate to="/dashboard" replace />
        ) : (
          <Navigate to="/login" replace />
        )
      } />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <AppRoutes />
          <AuthDebug />
        </div>
      </Router>
    </AuthProvider>
  );
};

export default App;