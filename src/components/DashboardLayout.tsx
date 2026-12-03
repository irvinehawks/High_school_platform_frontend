import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Role } from '../types';
import { LayoutDashboard, FileText, TrendingUp, Calendar, Users, School, UserCheck, UserCog, BarChart3, Search, LogOut, GraduationCap, BookOpen } from 'lucide-react';

interface DashboardLayoutProps {
  children: React.ReactNode;
  activeView?: string;
  onNavigationChange?: (view: string) => void;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, activeView, onNavigationChange }) => {
  const { user, logout } = useAuth();

  const getRoleDisplayName = (role: Role) => {
    switch (role) {
      case Role.ADMIN:
        return 'Administrator';
      case Role.TEACHER:
        return 'Teacher';
      case Role.STUDENT:
        return 'Student';
      case Role.PARENT:
        return 'Parent';
      default:
        return role;
    }
  };

  // <CHANGE> Added proper icon components for each navigation item
  const getNavigationItems = () => {
    if (!user) return [];
    
    switch (user.role) {
        case Role.STUDENT:
          return [
            { id: 'dashboard', name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
            { id: 'assignments', name: 'Assignments', href: '/assignments', icon: FileText },
            { id: 'results', name: 'Results', href: '/results', icon: TrendingUp },
            { id: 'timetable', name: 'Timetable', href: '/timetable', icon: Calendar },
          ];
        case Role.PARENT:
          return [
            { id: 'dashboard', name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
            { id: 'assignments', name: 'Assignments', href: '/assignments', icon: FileText },
            { id: 'results', name: 'Results', href: '/results', icon: TrendingUp },
            { id: 'timetable', name: 'Timetable', href: '/timetable', icon: Calendar },
          ];
        case Role.TEACHER:
          return [
            { id: 'dashboard', name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
            { id: 'assignments', name: 'Assignments', href: '/assignments', icon: FileText },
            { id: 'timetable', name: 'Timetable', href: '/timetable', icon: Calendar },
            { id: 'students', name: 'Students', href: '/students', icon: Users },
            { id: 'results', name: 'Results', href: '/results', icon: TrendingUp },
          ];
          case Role.ADMIN:
            return [
              { id: 'dashboard', name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
              { id: 'students', name: 'Students', href: '/students', icon: Users },
              { id: 'classes', name: 'Classes', href: '/classes', icon: School },
              { id: 'teachers', name: 'Teachers', href: '/teachers', icon: UserCheck },
              { id: 'parents', name: 'Parents', href: '/parents', icon: UserCog },
              { id: 'subjects', name: 'Subjects', href: '/subjects', icon: BookOpen },
              { id: 'reports', name: 'Reports', href: '/reports', icon: BarChart3 },
            ];
      default:
        return [];
    }
  };

  // <CHANGE> Added function to get role-specific gradient colors
  const getRoleGradient = () => {
    switch (user?.role) {
      case Role.ADMIN:
        return 'from-purple-600 to-pink-600';
      case Role.TEACHER:
        return 'from-blue-600 to-cyan-600';
      case Role.STUDENT:
        return 'from-emerald-600 to-teal-600';
      case Role.PARENT:
        return 'from-orange-600 to-amber-600';
      default:
        return 'from-gray-600 to-gray-800';
    }
  };

  // <CHANGE> Added function to get user initials for avatar
  const getUserInitials = () => {
    if (!user?.username) return 'U';
    return user.username.substring(0, 2).toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      {/* Responsive Layout Container */}
      <div className="flex flex-col lg:flex-row min-h-screen">
        
        {/* Sidebar - Stacked on mobile, Side by side on desktop */}
        <div className="flex-shrink-0 w-full lg:w-72 xl:w-80">
          <div className="h-full lg:h-screen bg-white/80 backdrop-blur-xl border-r border-gray-200/50 shadow-xl">
            <div className="flex flex-col h-full">
              {/* Enhanced header with gradient and icon */}
              <div className={`flex items-center flex-shrink-0 px-4 lg:px-6 py-4 lg:py-6 bg-gradient-to-r ${getRoleGradient()} relative overflow-hidden`}>
                <div className="absolute inset-0 bg-white/10 backdrop-blur-sm"></div>
                <GraduationCap className="h-8 lg:h-10 w-8 lg:w-10 text-white mr-3 relative z-10" />
                <div className="relative z-10">
                  <h1 className="text-lg lg:text-xl font-bold text-white">Siansundu</h1>
                  <p className="text-xs lg:text-sm text-white/90">High School</p>
                </div>
              </div>
              
              {/* Enhanced navigation with better spacing and hover effects */}
              <nav className="flex-1 px-3 lg:px-4 py-4 lg:py-6 space-y-1 lg:space-y-2 overflow-y-auto">
                {getNavigationItems().map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.name}
                      onClick={() => {
                        console.log('Navigation clicked:', item.name, 'id:', item.id, 'onNavigationChange exists:', !!onNavigationChange);
                        if (onNavigationChange) {
                          onNavigationChange(item.id);
                          console.log('Called onNavigationChange with:', item.id);
                        } else {
                          console.warn('onNavigationChange is not defined for', item.name);
                        }
                      }}
                      className={`w-full text-left group flex items-center px-3 lg:px-4 py-2 lg:py-3 text-sm font-medium rounded-lg lg:rounded-xl transition-all duration-200 ${
                        activeView === item.id
                          ? `bg-gradient-to-r ${getRoleGradient()} text-white shadow-lg shadow-blue-500/30`
                          : 'text-gray-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 hover:text-gray-900'
                      }`}
                    >
                      <Icon className={`mr-2 lg:mr-3 h-4 lg:w-5 w-4 lg:w-5 transition-transform duration-200 ${activeView === item.id ? 'scale-110' : 'group-hover:scale-110'}`} />
                      <span className="text-xs lg:text-sm">{item.name}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>

        {/* Main content - Full width on mobile, Remaining space on desktop */}
        <div className="flex-1 flex flex-col min-h-screen lg:min-h-0">
          {/* Top navigation - Responsive design */}
          <div className="sticky top-0 z-10 flex-shrink-0 flex h-16 lg:h-20 bg-white/80 backdrop-blur-xl border-b border-gray-200/50 shadow-sm">
            <div className="flex-1 px-4 lg:px-6 flex justify-between items-center">
              {/* Enhanced search bar with responsive design */}
              <div className="flex-1 flex max-w-2xl">
                <div className="relative w-full">
                  <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none pl-3 lg:pl-4">
                    <Search className="h-4 lg:h-5 w-4 lg:w-5 text-gray-400" />
                  </div>
                  <input
                    className="block w-full h-10 lg:h-12 pl-10 lg:pl-12 pr-3 lg:pr-4 py-2 lg:py-3 border border-gray-200 rounded-lg lg:rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-gray-50/50 hover:bg-gray-50 transition-all duration-200"
                    placeholder="Search..."
                    type="search"
                  />
                </div>
              </div>
              
              {/* Enhanced user profile section with responsive design */}
              <div className="ml-3 lg:ml-6 flex items-center space-x-2 lg:space-x-4">
                <div className="flex items-center space-x-2 lg:space-x-3 bg-gradient-to-r from-gray-50 to-blue-50 px-3 lg:px-4 py-2 rounded-lg lg:rounded-xl border border-gray-200/50">
                  <div className={`w-8 lg:w-10 h-8 lg:h-10 rounded-full bg-gradient-to-br ${getRoleGradient()} flex items-center justify-center text-white font-bold text-xs lg:text-sm shadow-lg`}>
                    {getUserInitials()}
                  </div>
                  <div className="hidden sm:block text-sm">
                    <p className="text-gray-900 font-semibold">{user?.username}</p>
                    <p className="text-gray-500 text-xs">{getRoleDisplayName(user?.role || Role.STUDENT)}</p>
                  </div>
                </div>
                <button
                  onClick={logout}
                  className="bg-gradient-to-r from-red-50 to-pink-50 hover:from-red-100 hover:to-pink-100 p-2 lg:p-3 rounded-lg lg:rounded-xl text-red-600 hover:text-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-200 border border-red-200/50"
                >
                  <span className="sr-only">Logout</span>
                  <LogOut className="h-4 lg:h-5 w-4 lg:w-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Enhanced page content with responsive spacing */}
          <main className="flex-1 overflow-y-auto">
            <div className="py-4 lg:py-6 xl:py-8">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
                {children}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
