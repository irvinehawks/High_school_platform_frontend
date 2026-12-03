import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';
import { StudentDto, SchoolClass, SignupRequest, Role, User, Teacher, ClassWithDetailsDto } from '../types';
import { Link } from 'react-router-dom';
import StudentManagement from '../components/StudentManagement';
import TeacherManagement from '../components/TeacherManagement';
import ClassManagement from '../components/ClassManagement';
import AdminReports from '../components/AdminReports';
import SubjectManagement from '../components/SubjectManagement';
import ParentManagement from '../components/ParentManagement';

type ActiveView = 'dashboard' | 'students' | 'classes' | 'teachers' | 'parents' | 'reports' | 'subjects';

interface AdminDashboardProps {
  activeView: ActiveView;
  onNavigationChange: (view: ActiveView) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ activeView, onNavigationChange }) => {
  const { user } = useAuth();
  const [students, setStudents] = useState<StudentDto[]>([]);
  const [classes, setClasses] = useState<ClassWithDetailsDto[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [showStudentManagement, setShowStudentManagement] = useState<boolean>(false);
  const [showTeacherManagement, setShowTeacherManagement] = useState<boolean>(false);
  const [showSubjectManagement, setShowSubjectManagement] = useState<boolean>(false);

  // Function to fetch all dashboard data
  const fetchData = React.useCallback(async () => {
    try {
      setLoading(true);
      const [studentsData, classesData, usersData, teachersData] = await Promise.all([
        apiService.getAllStudents(),
        apiService.getAllClassesWithDetails(),
        apiService.getAllUsers(),
        apiService.getAllTeachers()
      ]);
      
      // Ensure arrays are set properly
      setStudents(Array.isArray(studentsData) ? studentsData : []);
      setClasses(Array.isArray(classesData) ? classesData : []);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setTeachers(Array.isArray(teachersData) ? teachersData : []);
    } catch (error) {
      console.error('Error fetching data:', error);
      // Set empty arrays on error
      setStudents([]);
      setClasses([]);
      setUsers([]);
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch data when component mounts
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Refresh stats when navigating back to dashboard view
  useEffect(() => {
    if (activeView === 'dashboard') {
      fetchData();
    }
  }, [activeView, fetchData]);


  const renderDashboardContent = () => (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
          <div className="p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">👥</span>
                </div>
              </div>
              <div className="ml-4 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Students</dt>
                  <dd className="text-xl font-semibold text-gray-900">{students.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
          <div className="p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">🏫</span>
                </div>
              </div>
              <div className="ml-4 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Classes</dt>
                  <dd className="text-xl font-semibold text-gray-900">{classes.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
          <div className="p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">👨‍🏫</span>
                </div>
              </div>
              <div className="ml-4 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Teachers</dt>
                  <dd className="text-xl font-semibold text-gray-900">{teachers.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200">
          <div className="p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">✅</span>
                </div>
              </div>
              <div className="ml-4 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Active Students</dt>
                  <dd className="text-xl font-semibold text-gray-900">
                    {students.filter(s => s.isActive).length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Recent Students */}
      <div className="bg-white shadow-sm rounded-lg border border-gray-200">
        <div className="px-4 py-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Recent Students</h3>
          <div className="space-y-2">
            {students.slice(0, 5).map((student) => (
              <div key={student.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {student.firstName} {student.lastName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {student.studentNumber} • {student.className || 'No class assigned'}
                  </p>
                </div>
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                  student.isActive 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {student.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
            {students.length === 0 && (
              <p className="text-gray-500 text-center py-3">No students found</p>
            )}
          </div>
        </div>
      </div>

      {/* Classes Overview */}
      <div className="bg-white shadow-sm rounded-lg border border-gray-200">
        <div className="px-4 py-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Classes Overview</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((schoolClass) => (
              <div key={schoolClass.id} className="p-3 border border-gray-200 rounded-lg hover:shadow-md transition-shadow duration-200">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="text-base font-semibold text-gray-900">{schoolClass.className}</h4>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    schoolClass.isActive 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {schoolClass.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="space-y-1 text-sm text-gray-600">
                  <div className="flex justify-between">
                    <span>Level:</span>
                    <span className="font-medium">{schoolClass.classLevel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Students:</span>
                    <span className="font-medium">{schoolClass.studentCount}/{schoolClass.capacity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Teacher:</span>
                    <span className="font-medium text-xs">
                      {schoolClass.classTeacherName || 'Not assigned'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {classes.length === 0 && (
              <p className="text-gray-500 text-center py-3 col-span-full">No classes found</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderStudentsContent = () => (
    <div className="space-y-6">
      <div className="bg-white shadow-sm rounded-lg border border-gray-200">
        <div className="px-4 lg:px-6 py-4 lg:py-6">
          <h3 className="text-lg lg:text-xl font-semibold text-gray-900 mb-2">Student Management</h3>
          <p className="text-sm lg:text-base text-gray-600 mb-4 lg:mb-6">
            Manage student accounts, enrollments, and information. You can add new students, 
            edit existing ones, and assign them to classes.
          </p>
          {/* Button to open Student Management modal */}
          <button
            className="mb-4 px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
            onClick={() => setShowStudentManagement(true)}
          >
            Launch Student Management
          </button>
          {/* StudentManagement modal (closes via onClose) */}
          {showStudentManagement && (
            <StudentManagement 
              onClose={() => {
                setShowStudentManagement(false);
                // Refresh data when student management is closed
                fetchData();
              }} 
            />
          )}
        </div>
      </div>
    </div>
  );

  const renderClassesContent = () => (
    <div className="space-y-6">
      <div className="bg-white shadow-sm rounded-lg border border-gray-200">
        <div className="px-4 lg:px-6 py-4 lg:py-6">
          <h3 className="text-lg lg:text-xl font-semibold text-gray-900 mb-2">Class Management</h3>
          <p className="text-sm lg:text-base text-gray-600 mb-4 lg:mb-6">
            Create and manage classes, enroll students, and assign teachers. 
            Monitor class capacity and student distribution.
          </p>
          <ClassManagement 
            onClose={() => {
              // Refresh data when class management is updated
              fetchData();
            }} 
          />
        </div>
      </div>
    </div>
  );

  const renderTeachersContent = () => (
    <div className="space-y-6">
      <div className="bg-white shadow-sm rounded-lg border border-gray-200">
        <div className="px-4 lg:px-6 py-4 lg:py-6">
          <h3 className="text-lg lg:text-xl font-semibold text-gray-900 mb-2">Teacher Management</h3>
          <p className="text-sm lg:text-base text-gray-600 mb-4 lg:mb-6">
            Manage teacher accounts, qualifications, and class assignments. 
            You can add new teachers, edit their information, and assign them to classes.
          </p>
          {/* Button to open Teacher Management modal */}
          <button
            className="mb-4 px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
            onClick={() => setShowTeacherManagement(true)}
          >
            Launch Teacher Management
          </button>
          {/* TeacherManagement modal (closes via onClose) */}
          {showTeacherManagement && (
            <TeacherManagement 
              onClose={() => {
                setShowTeacherManagement(false);
                // Refresh data when teacher management is closed
                fetchData();
              }}
            />
          )}
          {showSubjectManagement && (
            <SubjectManagement 
              onClose={() => {
                setShowSubjectManagement(false);
                // Refresh data when subject management is closed
                fetchData();
              }}
            />
          )}
        </div>
      </div>
    </div>
  );

  const renderReportsContent = () => (
    <div className="space-y-6">
      <div className="bg-white shadow-sm rounded-lg border border-gray-200">
        <div className="px-4 lg:px-6 py-4 lg:py-6">
          <h3 className="text-lg lg:text-xl font-semibold text-gray-900 mb-2">Reports & Analytics</h3>
          <p className="text-sm lg:text-base text-gray-600 mb-4 lg:mb-6">
            Comprehensive reports and analytics for school management. View enrollment statistics, 
            class capacity utilization, teacher assignments, and detailed class information.
          </p>
          <AdminReports 
            onClose={() => {
              // Refresh data when reports view is closed
              fetchData();
            }} 
          />
        </div>
      </div>
    </div>
  );


  const renderSubjectsContent = () => (
    <div className="space-y-6">
      <div className="bg-white shadow-sm rounded-lg border border-gray-200">
        <div className="px-4 lg:px-6 py-4 lg:py-6">
          <h3 className="text-lg lg:text-xl font-semibold text-gray-900 mb-2">Subject Management</h3>
          <p className="text-sm lg:text-base text-gray-600 mb-4 lg:mb-6">
            Manage ZIMSEC secondary school subjects. Create, edit, and delete subjects. 
            Assign subjects to classes as compulsory or elective. Initialize all ZIMSEC subjects with one click.
          </p>
          <button
            className="mb-4 px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
            onClick={() => setShowSubjectManagement(true)}
          >
            Launch Subject Management
          </button>
          {showSubjectManagement && (
            <SubjectManagement 
              onClose={() => {
                setShowSubjectManagement(false);
                // Refresh data when subject management is closed
                fetchData();
              }}
            />
          )}
        </div>
      </div>
    </div>
  );

  const renderParentsContent = () => (
    <div className="space-y-6">
      <div className="bg-white shadow-sm rounded-lg border border-gray-200">
        <div className="px-4 lg:px-6 py-4 lg:py-6">
          <h3 className="text-lg lg:text-xl font-semibold text-gray-900 mb-2">Parent Management</h3>
          <p className="text-sm lg:text-base text-gray-600 mb-4 lg:mb-6">
            Create and manage parent accounts, and link them to students using student numbers.
          </p>
          <ParentManagement />
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return renderDashboardContent();
      case 'students':
        return renderStudentsContent();
      case 'classes':
        return renderClassesContent();
      case 'teachers':
        return renderTeachersContent();
      case 'parents':
        return renderParentsContent();
      case 'reports':
        return renderReportsContent();
      case 'subjects':
        return renderSubjectsContent();
      default:
        return (
          <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6 lg:p-8">
            <div className="text-center">
              <div className="text-4xl lg:text-6xl mb-4">📊</div>
              <h2 className="text-xl lg:text-2xl font-bold text-gray-900 mb-2">Welcome to Admin Dashboard</h2>
              <p className="text-sm lg:text-base text-gray-600 mb-6">
                Use the sidebar navigation to access different sections of the admin panel.
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="p-4 lg:p-6 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors duration-200">
                  <div className="text-2xl lg:text-3xl mb-2">👥</div>
                  <h3 className="font-semibold text-gray-900 text-sm lg:text-base">Students</h3>
                  <p className="text-xs lg:text-sm text-gray-600">Manage student accounts and enrollments</p>
                </div>
                <div className="p-4 lg:p-6 bg-green-50 rounded-lg hover:bg-green-100 transition-colors duration-200">
                  <div className="text-2xl lg:text-3xl mb-2">🏫</div>
                  <h3 className="font-semibold text-gray-900 text-sm lg:text-base">Classes</h3>
                  <p className="text-xs lg:text-sm text-gray-600">Create and manage classes</p>
                </div>
                <div className="p-4 lg:p-6 bg-yellow-50 rounded-lg hover:bg-yellow-100 transition-colors duration-200">
                  <div className="text-2xl lg:text-3xl mb-2">👨‍🏫</div>
                  <h3 className="font-semibold text-gray-900 text-sm lg:text-base">Teachers</h3>
                  <p className="text-xs lg:text-sm text-gray-600">Manage teacher accounts and assignments</p>
                </div>
                <div className="p-4 lg:p-6 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors duration-200">
                  <div className="text-2xl lg:text-3xl mb-2">📊</div>
                  <h3 className="font-semibold text-gray-900 text-sm lg:text-base">Reports</h3>
                  <p className="text-xs lg:text-sm text-gray-600">View analytics and reports</p>
                </div>
              </div>
            </div>
          </div>
        );
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {renderContent()}
    </div>
  );
};

export default AdminDashboard;