import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';
import { Assignment, Result, Timetable, StudentDto, Exam, StudentSubjectDto, TeacherSubjectDto, SchoolClass } from '../types';
import StudentAssignmentSubmission from '../components/StudentAssignmentSubmission';
import StudentExamTimetable from '../components/StudentExamTimetable';

type ActiveView = 'dashboard' | 'assignments' | 'results' | 'timetable';

interface StudentDashboardProps {
  activeView?: ActiveView;
  onNavigationChange?: (view: string) => void;
}

const StudentDashboard: React.FC<StudentDashboardProps> = ({ activeView = 'dashboard', onNavigationChange }) => {
  const { user } = useAuth();
  const [student, setStudent] = useState<StudentDto | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [timetable, setTimetable] = useState<Timetable[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [studentSubjects, setStudentSubjects] = useState<StudentSubjectDto[]>([]);
  const [teacherSubjects, setTeacherSubjects] = useState<TeacherSubjectDto[]>([]);
  const [studentClass, setStudentClass] = useState<SchoolClass | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAssignmentSubmission, setShowAssignmentSubmission] = useState(false);
  const [showExamTimetable, setShowExamTimetable] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  const [notificationType, setNotificationType] = useState<'assignment' | 'timetable' | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      try {
        const [studentData, assignmentsData, resultsData, timetableData, examsData] = await Promise.all([
          apiService.getStudentProfile(0, user.id), // Pass userId to resolve to studentId
          user.id ? apiService.getMyAssignmentsForStudent(undefined as any, user.id) : Promise.resolve([]),
          apiService.getStudentResults(undefined, user.id), // Pass userId to resolve to studentId
          user.id ? apiService.getMyTimetableForStudent(undefined as any, user.id) : Promise.resolve([]),
          user.id ? apiService.getMyExamsForStudent(undefined as any, user.id) : Promise.resolve([])
        ]);
        
        setStudent(studentData);
        setAssignments(assignmentsData);
        setResults(resultsData);
        setTimetable(timetableData);
        setExams(examsData);

        // Fetch student subjects and class details if student data is available
        if (studentData && studentData.id) {
          const [subjectsData, classData, teacherSubjectsData] = await Promise.all([
            apiService.getStudentSubjects(studentData.id),
            studentData.classId ? apiService.getClassById(studentData.classId) : Promise.resolve(null),
            studentData.classId ? apiService.getTeacherSubjectsByClass(studentData.classId).catch(() => []) : Promise.resolve([])
          ]);
          
          setStudentSubjects(subjectsData);
          setStudentClass(classData);
          setTeacherSubjects(teacherSubjectsData);
        }

        // Check for new assignments (created in last 24 hours)
        const now = new Date();
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const newAssignments = assignmentsData.filter(a => {
          if (!a.createdAt) return false;
          const createdDate = new Date(a.createdAt);
          return createdDate >= yesterday;
        });

        // Check for new timetables (created in last 24 hours)
        const newTimetables = timetableData.filter(t => {
          if (!t.createdAt) return false;
          const createdDate = new Date(t.createdAt);
          return createdDate >= yesterday;
        });

        // Show notification if there are new items
        if (newAssignments.length > 0 || newTimetables.length > 0) {
          let message = '';
          if (newAssignments.length > 0 && newTimetables.length > 0) {
            message = `You have ${newAssignments.length} new assignment(s) and ${newTimetables.length} new timetable update(s)!`;
            setNotificationType('assignment');
          } else if (newAssignments.length > 0) {
            message = `You have ${newAssignments.length} new assignment(s)!`;
            setNotificationType('assignment');
          } else {
            message = `You have ${newTimetables.length} new timetable update(s)!`;
            setNotificationType('timetable');
          }
          setNotificationMessage(message);
          setShowNotification(true);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  // Handle download assignment file
  const handleDownloadAssignment = async (assignmentId: number, filename?: string) => {
    try {
      const blob = await apiService.downloadAssignmentFile(assignmentId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || `assignment-${assignmentId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading file:', error);
      alert('Failed to download file. Please try again.');
    }
  };

  // Render Assignments View
  const renderAssignmentsView = () => (
    <div className="space-y-6">
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">My Assignments</h3>
            <button 
              onClick={() => setShowAssignmentSubmission(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Submit Assignment
            </button>
          </div>
          <div className="space-y-3">
            {assignments.map((assignment) => {
              const isNew = assignment.createdAt ? new Date(assignment.createdAt) >= new Date(Date.now() - 24 * 60 * 60 * 1000) : false;
              const hasFile = assignment.filePath != null && assignment.filePath !== '';
              return (
                <div 
                  key={assignment.id} 
                  className={`flex items-center justify-between p-4 border rounded-lg ${
                    isNew 
                      ? 'border-blue-500 bg-blue-50 shadow-md' 
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex-1">
                    <div className="flex items-center mb-2">
                      {isNew && (
                        <span className="mr-2 px-2 py-1 bg-blue-600 text-white text-xs font-bold rounded-full">
                          NEW
                        </span>
                      )}
                      <h4 className="text-lg font-semibold text-gray-900">{assignment.title}</h4>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{assignment.subjectName}</p>
                    {assignment.description && (
                      <p className="text-sm text-gray-500 mb-2">{assignment.description}</p>
                    )}
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <span>Due: {new Date(assignment.dueDate || '').toLocaleDateString()}</span>
                      <span>Max Marks: {assignment.maxMarks}</span>
                      {hasFile && (
                        <span className="flex items-center space-x-1 text-blue-600 font-medium">
                          <span>📎</span>
                          <span>Document Available</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    {hasFile && (
                      <button
                        onClick={() => handleDownloadAssignment(assignment.id, assignment.filePath)}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium flex items-center space-x-2 shadow-md"
                        title="Download Teacher's Assignment Document"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        <span>Download Document</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {assignments.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">No assignments found</p>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {showAssignmentSubmission && user?.id && (
        <StudentAssignmentSubmission 
          onClose={() => setShowAssignmentSubmission(false)} 
        />
      )}
    </div>
  );

  // Render Results View
  const renderResultsView = () => (
    <div className="space-y-6">
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">My Exam Results</h3>
          <div className="space-y-4">
            {results.map((result) => {
              const gradeColor = 
                result.grade === 'A' ? 'bg-green-100 text-green-800' :
                result.grade === 'B' ? 'bg-blue-100 text-blue-800' :
                result.grade === 'C' ? 'bg-yellow-100 text-yellow-800' :
                result.grade === 'D' ? 'bg-orange-100 text-orange-800' :
                'bg-red-100 text-red-800';
              
              return (
                <div key={result.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors">
                  <div className="flex-1">
                    <div className="flex items-center mb-2">
                      <h4 className="text-lg font-semibold text-gray-900 mr-3">Exam ID: {result.exam.id}</h4>
                      <span className={`px-3 py-1 rounded-full text-sm font-bold ${gradeColor}`}>
                        Grade: {result.grade}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <span className="font-medium">Marks: {result.marks}</span>
                      {result.remarks && (
                        <span>Remarks: {result.remarks}</span>
                      )}
                      <span>Date: {new Date(result.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            {results.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">No results available</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // Render Timetable View
  const renderTimetableView = () => (
    <div className="space-y-6">
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Lesson Timetable</h3>
          <div className="space-y-3">
            {timetable.map((item) => {
              const isNew = item.createdAt ? new Date(item.createdAt) >= new Date(Date.now() - 24 * 60 * 60 * 1000) : false;
              const dayColors: { [key: string]: string } = {
                'Monday': 'bg-red-100 text-red-800',
                'Tuesday': 'bg-orange-100 text-orange-800',
                'Wednesday': 'bg-yellow-100 text-yellow-800',
                'Thursday': 'bg-green-100 text-green-800',
                'Friday': 'bg-blue-100 text-blue-800',
                'Saturday': 'bg-purple-100 text-purple-800',
                'Sunday': 'bg-pink-100 text-pink-800',
              };
              const dayColor = dayColors[item.dayOfWeek] || 'bg-gray-100 text-gray-800';
              
              return (
                <div 
                  key={item.id} 
                  className={`flex items-center justify-between p-4 border rounded-lg ${
                    isNew 
                      ? 'border-green-500 bg-green-50 shadow-md' 
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center flex-1">
                    {isNew && (
                      <span className="mr-3 px-2 py-1 bg-green-600 text-white text-xs font-bold rounded-full">
                        NEW
                      </span>
                    )}
                    <span className={`mr-4 px-3 py-1 rounded-full text-sm font-semibold ${dayColor}`}>
                      {item.dayOfWeek}
                    </span>
                    <div className="flex-1">
                      <h4 className="text-lg font-semibold text-gray-900">{item.subjectName}</h4>
                      <p className="text-sm text-gray-600">with {item.teacherName}</p>
                      {item.room && (
                        <p className="text-sm text-gray-500">Room: {item.room}</p>
                      )}
                    </div>
                    <div className="text-right ml-4">
                      <p className="text-sm font-medium text-gray-900">{item.startTime} - {item.endTime}</p>
                    </div>
                  </div>
                </div>
              );
            })}
            {timetable.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">No timetable entries found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // Render Dashboard Content
  const renderDashboardContent = () => (
    <div className="space-y-6">
      {/* Notification Pop-up */}
      {showNotification && (
        <div className="fixed top-4 right-4 z-50 max-w-md w-full">
          <div className="bg-blue-600 text-white p-4 rounded-lg shadow-lg flex items-center justify-between animate-slide-in">
            <div className="flex items-center">
              <span className="text-2xl mr-3">🔔</span>
              <p className="text-sm font-medium">{notificationMessage}</p>
            </div>
            <button
              onClick={() => setShowNotification(false)}
              className="ml-4 text-white hover:text-gray-200"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Welcome Section */}
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {student?.firstName || user?.username}!
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {student?.className} • Student ID: {student?.studentNumber}
          </p>
        </div>
      </div>

      {/* Student Details Section */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Student Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <p className="text-sm font-medium text-gray-500">Class</p>
              <p className="mt-1 text-sm text-gray-900">{student?.className || 'Not assigned'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Level</p>
              <p className="mt-1 text-sm text-gray-900">
                {studentClass?.classLevel ? `Form ${studentClass.classLevel}` : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Student Number</p>
              <p className="mt-1 text-sm text-gray-900">{student?.studentNumber || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Enrollment Date</p>
              <p className="mt-1 text-sm text-gray-900">
                {student?.enrollmentDate ? new Date(student.enrollmentDate).toLocaleDateString() : 'N/A'}
              </p>
            </div>
          </div>

          {/* Subjects Section */}
          <div className="mt-6">
            <h4 className="text-md font-medium text-gray-900 mb-3">My Subjects & Teachers</h4>
            {studentSubjects.length === 0 ? (
              <p className="text-sm text-gray-500 py-4">No subjects enrolled</p>
            ) : (
              <div className="space-y-3">
                {studentSubjects.filter(s => s.isActive).map((studentSubject) => {
                  // Find teachers for this subject in the student's class
                  const subjectTeachers = teacherSubjects.filter(
                    ts => ts.subjectId === studentSubject.subjectId && ts.classId === student?.classId && ts.isActive
                  );
                  
                  return (
                    <div key={studentSubject.id} className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h5 className="text-base font-semibold text-gray-900">{studentSubject.subjectName}</h5>
                            {studentSubject.subjectCode && (
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">
                                {studentSubject.subjectCode}
                              </span>
                            )}
                          </div>
                          {subjectTeachers.length > 0 ? (
                            <div className="mt-2">
                              <p className="text-sm font-medium text-gray-500 mb-1">Teacher(s):</p>
                              <div className="flex flex-wrap gap-2">
                                {subjectTeachers.map((ts) => (
                                  <span key={ts.id} className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                                    {ts.teacherName || `Teacher ID: ${ts.teacherId}`}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500 mt-2">No teacher assigned yet</p>
                          )}
                        </div>
                        {studentSubject.enrollmentDate && (
                          <p className="text-xs text-gray-400 ml-4">
                            Enrolled: {new Date(studentSubject.enrollmentDate).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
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
                  <dt className="text-sm font-medium text-gray-500 truncate">Pending Assignments</dt>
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
                <span className="text-2xl">📈</span>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Recent Results</dt>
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
                  <dt className="text-sm font-medium text-gray-500 truncate">Upcoming Exams</dt>
                  <dd className="text-lg font-medium text-gray-900">{exams.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <span className="text-2xl">⭐</span>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Average Grade</dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {results.length > 0 
                      ? (results.reduce((sum, result) => sum + result.marks, 0) / results.length).toFixed(1)
                      : 'N/A'
                    }
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Assignments */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Recent Assignments</h3>
            {onNavigationChange && (
              <button 
                onClick={() => onNavigationChange('assignments')}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                View All →
              </button>
            )}
          </div>
          <div className="space-y-3">
            {assignments.slice(0, 5).map((assignment) => {
              const isNew = assignment.createdAt ? new Date(assignment.createdAt) >= new Date(Date.now() - 24 * 60 * 60 * 1000) : false;
              const hasFile = assignment.filePath != null && assignment.filePath !== '';
              return (
                <div 
                  key={assignment.id} 
                  className={`flex items-center justify-between p-3 border rounded-lg ${
                    isNew 
                      ? 'border-blue-500 bg-blue-50 shadow-md' 
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center flex-1">
                    {isNew && (
                      <span className="mr-2 px-2 py-1 bg-blue-600 text-white text-xs font-bold rounded-full">
                        NEW
                      </span>
                    )}
                    <div className="flex-1">
                      <h4 className="text-sm font-medium text-gray-900">{assignment.title}</h4>
                      <p className="text-sm text-gray-500">{assignment.subjectName}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="text-right">
                      <p className="text-sm text-gray-500">Due: {new Date(assignment.dueDate || '').toLocaleDateString()}</p>
                      <p className="text-sm font-medium text-gray-900">{assignment.maxMarks} marks</p>
                      {hasFile && (
                        <p className="text-xs text-blue-600 font-medium mt-1 flex items-center justify-end space-x-1">
                          <span>📎</span>
                          <span>Document</span>
                        </p>
                      )}
                    </div>
                    {hasFile && (
                      <button
                        onClick={() => handleDownloadAssignment(assignment.id, assignment.filePath)}
                        className="px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-xs font-medium flex items-center space-x-1 shadow"
                        title="Download Teacher's Assignment Document"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        <span>Download</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {assignments.length === 0 && (
              <p className="text-gray-500 text-center py-4">No assignments found</p>
            )}
          </div>
        </div>
      </div>

      {/* Lesson Timetable */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Lesson Timetable</h3>
            <button className="text-sm text-blue-600 hover:text-blue-800">
              View Full Timetable
            </button>
          </div>
          <div className="space-y-3">
            {timetable.slice(0, 10).map((item) => {
              const isNew = item.createdAt ? new Date(item.createdAt) >= new Date(Date.now() - 24 * 60 * 60 * 1000) : false;
              return (
                <div 
                  key={item.id} 
                  className={`flex items-center justify-between p-3 border rounded-lg ${
                    isNew 
                      ? 'border-green-500 bg-green-50 shadow-md' 
                      : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-center">
                    {isNew && (
                      <span className="mr-2 px-2 py-1 bg-green-600 text-white text-xs font-bold rounded-full">
                        NEW
                      </span>
                    )}
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">{item.subjectName}</h4>
                      <p className="text-sm text-gray-500">with {item.teacherName}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">{item.dayOfWeek}</p>
                    <p className="text-sm font-medium text-gray-900">{item.startTime} - {item.endTime}</p>
                    {item.room && (
                      <p className="text-xs text-gray-500">Room: {item.room}</p>
                    )}
                  </div>
                </div>
              );
            })}
            {timetable.length === 0 && (
              <p className="text-gray-500 text-center py-4">No timetable entries found</p>
            )}
          </div>
        </div>
      </div>

      {/* Upcoming Exams */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Upcoming Exams</h3>
          <div className="space-y-3">
            {exams.slice(0, 5).map((exam) => {
              const examDate = exam.examDate ? new Date(exam.examDate) : null;
              const isUpcoming = examDate && examDate >= new Date();
              return (
                <div 
                  key={exam.id} 
                  className={`flex items-center justify-between p-3 border rounded-lg ${
                    isUpcoming 
                      ? 'border-orange-500 bg-orange-50 shadow-md' 
                      : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-center">
                    {isUpcoming && (
                      <span className="mr-2 px-2 py-1 bg-orange-600 text-white text-xs font-bold rounded-full">
                        UPCOMING
                      </span>
                    )}
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">{exam.examName || exam.subjectName}</h4>
                      <p className="text-sm text-gray-500">{exam.subjectName} {exam.teacherName ? `with ${exam.teacherName}` : ''}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">{examDate ? examDate.toLocaleDateString() : 'No date'}</p>
                    <p className="text-sm font-medium text-gray-900">{exam.startTime} - {exam.endTime}</p>
                    <p className="text-xs text-gray-500">Max: {exam.maxMarks} marks</p>
                  </div>
                </div>
              );
            })}
            {exams.length === 0 && (
              <p className="text-gray-500 text-center py-4">No exams found</p>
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
              onClick={() => setShowAssignmentSubmission(true)}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-left"
            >
              <div className="flex items-center">
                <span className="text-2xl mr-3">📝</span>
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Submit Assignments</h4>
                  <p className="text-sm text-gray-500">View and submit assignments</p>
                </div>
              </div>
            </button>
            
            <button 
              onClick={() => setShowExamTimetable(true)}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-left"
            >
              <div className="flex items-center">
                <span className="text-2xl mr-3">📚</span>
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Exam Timetable</h4>
                  <p className="text-sm text-gray-500">View exam schedule</p>
                </div>
              </div>
            </button>
            
            <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-left">
              <div className="flex items-center">
                <span className="text-2xl mr-3">📊</span>
                <div>
                  <h4 className="text-sm font-medium text-gray-900">View Results</h4>
                  <p className="text-sm text-gray-500">Check your grades</p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Management Modals */}
      {showAssignmentSubmission && user?.id && (
        <StudentAssignmentSubmission 
          onClose={() => setShowAssignmentSubmission(false)} 
        />
      )}
      {showExamTimetable && user?.id && (
        <StudentExamTimetable 
          studentId={user.id} 
          onClose={() => setShowExamTimetable(false)} 
        />
      )}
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
    case 'results':
      return renderResultsView();
    case 'timetable':
      return renderTimetableView();
    case 'dashboard':
    default:
      return (
        <>
          {renderDashboardContent()}
          {/* Management Modals */}
          {showAssignmentSubmission && user?.id && (
            <StudentAssignmentSubmission 
              onClose={() => setShowAssignmentSubmission(false)} 
            />
          )}
          {showExamTimetable && user?.id && (
            <StudentExamTimetable 
              studentId={user.id} 
              onClose={() => setShowExamTimetable(false)} 
            />
          )}
        </>
      );
  }
};

export default StudentDashboard;



