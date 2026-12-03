import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';
import { Assignment, AssignmentSubmission, Result, Exam, SchoolClass, StudentDto } from '../types';
import TeacherAssignmentManagement from '../components/TeacherAssignmentManagement';
import TeacherExamManagement from '../components/TeacherExamManagement';
import TeacherTimetableManagement from '../components/TeacherTimetableManagement';

type ActiveView = 'dashboard' | 'assignments' | 'timetable' | 'students' | 'results';

interface TeacherDashboardProps {
  activeView: ActiveView;
  onNavigationChange: (view: ActiveView) => void;
}

const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ activeView, onNavigationChange }) => {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions] = useState<AssignmentSubmission[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [students, setStudents] = useState<StudentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAssignmentManagement, setShowAssignmentManagement] = useState(false);
  const [showExamManagement, setShowExamManagement] = useState(false);
  const [showTimetableManagement, setShowTimetableManagement] = useState(false);

  // Function to fetch all dashboard data
  const fetchData = useCallback(async () => {
    try {
      if (user?.id) {
        console.log('TeacherDashboard: Fetching data for userId:', user.id);
        setLoading(true);
        
        // Fetch critical data - removed results endpoint as it doesn't exist
        const [assignmentsData, examsData, classesData, studentsData] = await Promise.allSettled([
          apiService.getMyAssignments(user.id, user.id), // Pass userId to get teacherId
          apiService.getMyExams(user.id, user.id), // Pass userId to get teacherId
          apiService.getMyClasses(user.id, user.id), // Pass userId to get teacherId
          apiService.getMyStudents(user.id, user.id) // Pass userId to get teacherId
        ]);
        
        // Results will always be empty since endpoint doesn't exist
        const resultsData = { status: 'fulfilled' as const, value: [] };
        
        // Extract data from Promise.allSettled results
        const safeAssignments = assignmentsData.status === 'fulfilled' && Array.isArray(assignmentsData.value) 
          ? assignmentsData.value 
          : [];
        const safeExams = examsData.status === 'fulfilled' && Array.isArray(examsData.value) 
          ? examsData.value 
          : [];
        const safeClasses = classesData.status === 'fulfilled' && Array.isArray(classesData.value) 
          ? classesData.value 
          : [];
        const safeStudents = studentsData.status === 'fulfilled' && Array.isArray(studentsData.value) 
          ? studentsData.value 
          : [];
        const safeResults = resultsData.status === 'fulfilled' && Array.isArray(resultsData.value) 
          ? resultsData.value 
          : [];
        
        console.log('TeacherDashboard: Data received:', {
          assignments: safeAssignments.length,
          results: safeResults.length,
          exams: safeExams.length,
          classes: safeClasses.length,
          students: safeStudents.length
        });
        
        // Log any rejected promises
        if (assignmentsData.status === 'rejected') {
          console.warn('TeacherDashboard: Failed to fetch assignments:', assignmentsData.reason);
        }
        if (examsData.status === 'rejected') {
          console.warn('TeacherDashboard: Failed to fetch exams:', examsData.reason);
        }
        if (classesData.status === 'rejected') {
          console.warn('TeacherDashboard: Failed to fetch classes:', classesData.reason);
        }
        if (studentsData.status === 'rejected') {
          console.warn('TeacherDashboard: Failed to fetch students:', studentsData.reason);
        }
        if (resultsData.status === 'rejected') {
          console.warn('TeacherDashboard: Failed to fetch results (optional):', resultsData.reason);
        }
        
        setAssignments(safeAssignments);
        setResults(safeResults);
        setExams(safeExams);
        setClasses(safeClasses);
        setStudents(safeStudents);
        
        console.log('TeacherDashboard: Classes data:', safeClasses);
        console.log('TeacherDashboard: Students data:', safeStudents);
        
        // If we have students but no classes, extract class info from students
        if (safeClasses.length === 0 && safeStudents.length > 0) {
          console.warn('TeacherDashboard: No classes returned, but students found. Extracting class info from students...');
          // Extract unique classes from students
          const classesFromStudents = safeStudents
            .filter(s => s.classId && s.className)
            .reduce((acc, student) => {
              if (!acc.find(c => c.id === student.classId)) {
                acc.push({
                  id: student.classId,
                  className: student.className || `Class ${student.classId}`,
                  classLevel: 1, // Default value
                  description: '',
                  capacity: 30,
                  isActive: true
                });
              }
              return acc;
            }, [] as SchoolClass[]);
          
          if (classesFromStudents.length > 0) {
            console.log('TeacherDashboard: Extracted classes from students:', classesFromStudents);
            setClasses(classesFromStudents);
          }
        }
      } else {
        console.warn('TeacherDashboard: No user ID available');
      }
    } catch (error) {
      console.error('TeacherDashboard: Error fetching data:', error);
      if (error instanceof Error) {
        console.error('TeacherDashboard: Error message:', error.message);
        console.error('TeacherDashboard: Error stack:', error.stack);
      }
      // Set empty arrays on error to prevent crashes
      setAssignments([]);
      setResults([]);
      setExams([]);
      setClasses([]);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Fetch data when component mounts
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Refresh data when navigating between views
  useEffect(() => {
    if (activeView && user?.id) {
      fetchData();
    }
  }, [activeView, user?.id, fetchData]);

  const renderDashboardContent = () => (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.username}!
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Teacher Dashboard
          </p>
          {classes.length > 0 && (
            <p className="mt-2 text-sm text-gray-600">
              Assigned Classes: {classes.map(c => c.className).join(', ')}
            </p>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <span className="text-2xl">📝</span>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Assignments</dt>
                  <dd className="text-lg font-medium text-gray-900">{assignments.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <span className="text-2xl">📋</span>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Pending Grading</dt>
                  <dd className="text-lg font-medium text-gray-900">{submissions.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <span className="text-2xl">📈</span>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Results Entered</dt>
                  <dd className="text-lg font-medium text-gray-900">{results.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <span className="text-2xl">📚</span>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Exams Created</dt>
                  <dd className="text-lg font-medium text-gray-900">{exams.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Assignments */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Recent Assignments</h3>
          <div className="space-y-3">
            {assignments.slice(0, 5).map((assignment) => (
              <div key={assignment.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">{assignment.title}</h4>
                  <p className="text-sm text-gray-500">{assignment.subjectName} • {assignment.className}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Due: {new Date(assignment.dueDate || '').toLocaleDateString()}</p>
                  <p className="text-sm font-medium text-gray-900">{assignment.maxMarks} marks</p>
                </div>
              </div>
            ))}
            {assignments.length === 0 && (
              <p className="text-gray-500 text-center py-4">No assignments found</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <button 
              onClick={() => setShowAssignmentManagement(true)}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-left"
            >
              <div className="flex items-center">
                <span className="text-2xl mr-3">➕</span>
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Manage Assignments</h4>
                  <p className="text-sm text-gray-500">Create and manage assignments</p>
                </div>
              </div>
            </button>
            
            <button 
              onClick={() => setShowExamManagement(true)}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-left"
            >
              <div className="flex items-center">
                <span className="text-2xl mr-3">📚</span>
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Manage Exams</h4>
                  <p className="text-sm text-gray-500">Create and manage exams</p>
                </div>
              </div>
            </button>
            
            <button 
              onClick={() => setShowTimetableManagement(true)}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-left"
            >
              <div className="flex items-center">
                <span className="text-2xl mr-3">📅</span>
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Manage Timetable</h4>
                  <p className="text-sm text-gray-500">Create and manage lesson timetables</p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Management Modals */}
      {showAssignmentManagement && user?.id && (
        <TeacherAssignmentManagement 
          teacherId={user.id} 
          onClose={() => setShowAssignmentManagement(false)} 
        />
      )}
      {showExamManagement && user?.id && (
        <TeacherExamManagement 
          teacherId={user.id} 
          onClose={() => setShowExamManagement(false)} 
        />
      )}
      {showTimetableManagement && user?.id && (
        <TeacherTimetableManagement 
          teacherId={user.id} 
          onClose={() => setShowTimetableManagement(false)} 
        />
      )}
    </div>
  );

  const renderAssignmentsView = () => (
    <div className="space-y-6">
      {user?.id && (
        <TeacherAssignmentManagement 
          teacherId={user.id} 
          onClose={() => {
            // Refresh data when assignment management is updated
            fetchData();
          }} 
        />
      )}
    </div>
  );

  const renderTimetableView = () => (
    <div className="space-y-6">
      {user?.id && (
        <TeacherTimetableManagement 
          teacherId={user.id} 
          onClose={() => {
            // Refresh data when timetable management is updated
            fetchData();
          }} 
        />
      )}
    </div>
  );

  const renderStudentsView = () => {
    console.log('TeacherDashboard: Rendering students view with:', {
      studentsCount: students.length,
      classesCount: classes.length,
      students: students,
      classes: classes
    });
    
    // Group students by class
    const studentsByClass = students.reduce((acc, student) => {
      const className = student.className || 'Unassigned';
      if (!acc[className]) {
        acc[className] = [];
      }
      acc[className].push(student);
      return acc;
    }, {} as Record<string, StudentDto[]>);

    return (
      <div className="space-y-6">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">My Students</h3>
            {classes.length > 0 && (
              <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Assigned Classes:</strong> {classes.map(c => c.className).join(', ')}
                </p>
              </div>
            )}
            {Object.keys(studentsByClass).length > 0 ? (
              <div className="space-y-6">
                {Object.entries(studentsByClass).map(([className, classStudents]) => (
                  <div key={className} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-md font-semibold text-gray-900">{className}</h4>
                      <span className="text-sm text-gray-500">{classStudents.length} student{classStudents.length !== 1 ? 's' : ''}</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Student Number
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Name
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Email
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Phone
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {classStudents.map((student) => (
                            <tr key={student.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {student.studentNumber}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                {student.firstName} {student.lastName}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {student.email || '-'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {student.phoneNumber || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">
                {classes.length > 0 
                  ? "No students enrolled in your assigned classes yet." 
                  : "You are not assigned to any classes yet. Please contact the administrator."}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderResultsView = () => (
    <div className="space-y-6">
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Results Management</h3>
            {user?.id && (
              <button
                onClick={() => setShowExamManagement(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
              >
                Manage Exams
              </button>
            )}
          </div>
          <div className="space-y-3">
            {results.slice(0, 10).map((result) => (
              <div key={result.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">{result.exam.examName}</h4>
                  <p className="text-sm text-gray-500">{result.student.firstName} {result.student.lastName}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{result.marks} / {result.exam.maxMarks}</p>
                  <p className="text-sm text-gray-500">Grade: {result.grade}</p>
                </div>
              </div>
            ))}
            {results.length === 0 && (
              <p className="text-gray-500 text-center py-4">No results found</p>
            )}
          </div>
          {user?.id && showExamManagement && (
            <TeacherExamManagement 
              teacherId={user.id} 
              onClose={() => {
                setShowExamManagement(false);
                // Refresh data when exam management is closed
                fetchData();
              }} 
            />
          )}
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Render content based on active view
  switch (activeView) {
    case 'assignments':
      return renderAssignmentsView();
    case 'timetable':
      return renderTimetableView();
    case 'students':
      return renderStudentsView();
    case 'results':
      return renderResultsView();
    case 'dashboard':
    default:
      return (
        <>
          {renderDashboardContent()}
          {/* Management Modals */}
          {showAssignmentManagement && user?.id && (
            <TeacherAssignmentManagement 
              teacherId={user.id} 
              onClose={() => {
                setShowAssignmentManagement(false);
                // Refresh data when assignment management is closed
                fetchData();
              }} 
            />
          )}
          {showExamManagement && user?.id && (
            <TeacherExamManagement 
              teacherId={user.id} 
              onClose={() => {
                setShowExamManagement(false);
                // Refresh data when exam management is closed
                fetchData();
              }} 
            />
          )}
          {showTimetableManagement && user?.id && (
            <TeacherTimetableManagement 
              teacherId={user.id} 
              onClose={() => {
                setShowTimetableManagement(false);
                // Refresh data when timetable management is closed
                fetchData();
              }} 
            />
          )}
        </>
      );
  }
};

export default TeacherDashboard;



