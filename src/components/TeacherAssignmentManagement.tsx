import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { Assignment, AssignmentSubmission, SchoolClass, ExamType, StudentDto, SubjectDto } from '../types';

interface TeacherAssignmentManagementProps {
  teacherId: number;
  onClose: () => void;
}

const TeacherAssignmentManagement: React.FC<TeacherAssignmentManagementProps> = ({ teacherId, onClose }) => {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [filteredSubjects, setFilteredSubjects] = useState<SubjectDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [showSubmissions, setShowSubmissions] = useState(false);
  const [actualTeacherId, setActualTeacherId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    classId: 0,
    subjectId: 0,
    dueDate: '',
    maxMarks: 100,
    file: null as File | null
  });

  useEffect(() => {
    fetchData();
  }, [teacherId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      // Note: teacherId here is actually userId from context
      // We need to pass it as userId to the API
      const [assignmentsData, classesData, studentsData, subjectsData] = await Promise.allSettled([
        apiService.getMyAssignments(teacherId, teacherId), // Pass as userId to find teacher
        apiService.getMyClasses(teacherId, teacherId), // Pass as userId to find teacher
        apiService.getMyStudents(teacherId, teacherId), // Pass as userId to find teacher - for fallback
        apiService.getAllSubjectsForTeacher() // Get all active subjects as fallback
      ]);
      
      // Extract data from Promise.allSettled results
      const safeAssignments = assignmentsData.status === 'fulfilled' && Array.isArray(assignmentsData.value) 
        ? assignmentsData.value 
        : [];
      let safeClasses = classesData.status === 'fulfilled' && Array.isArray(classesData.value) 
        ? classesData.value 
        : [];
      const safeStudents = studentsData.status === 'fulfilled' && Array.isArray(studentsData.value) 
        ? studentsData.value 
        : [];
      const safeSubjects = subjectsData.status === 'fulfilled' && Array.isArray(subjectsData.value) 
        ? subjectsData.value 
        : [];
      
      // If classes are empty but students are found, extract class info from students
      if (safeClasses.length === 0 && safeStudents.length > 0) {
        console.warn('TeacherAssignmentManagement: No classes returned, extracting from students...');
        safeClasses = safeStudents
          .filter(s => s.classId && s.className)
          .reduce((acc, student) => {
            if (!acc.find(c => c.id === student.classId)) {
              acc.push({
                id: student.classId,
                className: student.className || `Class ${student.classId}`,
                classLevel: 1,
                description: '',
                capacity: 30,
                isActive: true
              });
            }
            return acc;
          }, [] as SchoolClass[]);
        console.log('TeacherAssignmentManagement: Extracted classes from students:', safeClasses);
      }
      
      setAssignments(safeAssignments);
      setClasses(safeClasses);
      setSubjects(safeSubjects as SubjectDto[]);
      setFilteredSubjects([]); // Will be populated when class is selected
      
      // Extract actual teacherId from first assignment if available
      if (safeAssignments.length > 0 && safeAssignments[0].teacherId) {
        setActualTeacherId(safeAssignments[0].teacherId);
      }
      // Note: We don't need to get teacher profile separately since backend handles userId conversion
    } catch (error) {
      console.error('Error fetching data:', error);
      // Ensure state is set to empty arrays on error
      setAssignments([]);
      setClasses([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    // Validate form data
    if (!formData.title || formData.title.trim() === '') {
      setError('Assignment title is required');
      return;
    }
    if (formData.classId === 0 || formData.classId === null) {
      setError('Please select a class');
      return;
    }
    if (formData.subjectId === 0 || formData.subjectId === null) {
      setError('Please select a subject');
      return;
    }
    if (!formData.dueDate) {
      setError('Due date is required');
      return;
    }
    if (formData.maxMarks <= 0) {
      setError('Maximum marks must be greater than 0');
      return;
    }
    
    try {
      // Get actual teacherId if not already available
      let actualTeacherIdValue = actualTeacherId;
      if (!actualTeacherIdValue) {
        // Try to get from assignments or classes
        if (assignments.length > 0 && assignments[0].teacherId) {
          actualTeacherIdValue = assignments[0].teacherId;
        } else {
          // Fallback: use teacherId (userId) - backend should handle conversion
          actualTeacherIdValue = teacherId;
        }
      }
      
      const assignmentData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        classId: formData.classId,
        dueDate: formData.dueDate,
        maxMarks: formData.maxMarks,
        teacherId: actualTeacherIdValue || teacherId, // Use actual teacherId if available
        subjectId: formData.subjectId
      };

      console.log('TeacherAssignmentManagement: Submitting assignment:', assignmentData);

      let assignment;
      if (editingAssignment) {
        assignment = await apiService.updateAssignment(editingAssignment.id, assignmentData);
        setSuccess('Assignment updated successfully!');
      } else {
        assignment = await apiService.createAssignment(assignmentData);
        setSuccess('Assignment created successfully!');
      }

      // Upload file if provided
      if (formData.file && assignment) {
        try {
          await apiService.uploadAssignmentFile(assignment.id, formData.file);
          setSuccess((prev) => prev + ' File uploaded successfully!');
        } catch (fileError: any) {
          console.warn('File upload failed (assignment still created):', fileError);
          setError((prev) => (prev || 'Assignment created, but file upload failed: ' + (fileError.response?.data?.message || fileError.message || 'Unknown error')));
        }
      }

      await fetchData();
      resetForm();
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error saving assignment:', error);
      
      // Extract error message from response
      let errorMessage = 'Failed to save assignment';
      if (error.response) {
        // Server responded with error status
        const errorData = error.response.data;
        if (errorData?.message) {
          errorMessage = errorData.message;
        } else if (errorData?.error) {
          errorMessage = errorData.error;
        } else if (typeof errorData === 'string') {
          errorMessage = errorData;
        } else {
          errorMessage = `Server error: ${error.response.status}`;
        }
      } else if (error.request) {
        // Request was made but no response received
        errorMessage = 'Unable to connect to server. Please check if the backend is running.';
      } else if (error.message) {
        // Something else happened
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      
      // Clear error message after 5 seconds
      setTimeout(() => setError(null), 5000);
    }
  };

  const loadSubjectsForClass = async (classId: number) => {
    if (classId > 0) {
      try {
        console.log('Loading subjects for class:', classId, 'teacherId:', teacherId);
        // Pass userId (teacherId prop) as the third parameter so backend can resolve actual teacherId
        const subjectsForClass = await apiService.getSubjectsForClass(classId, undefined, teacherId);
        console.log('Received subjects for class:', subjectsForClass);
        
        // Ensure we have an array and it's not empty
        if (Array.isArray(subjectsForClass) && subjectsForClass.length > 0) {
          console.log('Setting filtered subjects:', subjectsForClass.length, 'subjects');
          setFilteredSubjects(subjectsForClass);
        } else {
          console.warn('No subjects found for class:', classId);
          setFilteredSubjects([]);
        }
      } catch (error: any) {
        console.error('Error loading subjects for class:', error);
        console.error('Error details:', error.response?.data || error.message);
        setFilteredSubjects([]);
      }
    } else {
      setFilteredSubjects([]);
    }
  };

  const handleEdit = async (assignment: Assignment) => {
    setEditingAssignment(assignment);
    const newFormData = {
      title: assignment.title,
      description: assignment.description || '',
      classId: assignment.classId,
      subjectId: assignment.subjectId || 0,
      dueDate: assignment.dueDate || '',
      maxMarks: assignment.maxMarks || 100,
      file: null as File | null
    };
    setFormData(newFormData);
    setShowForm(true);
    setError(null);
    setSuccess(null);
    
    // Load subjects for the class when editing
    if (assignment.classId > 0) {
      await loadSubjectsForClass(assignment.classId);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this assignment?')) {
      try {
        await apiService.deleteAssignment(id);
        await fetchData();
      } catch (error) {
        console.error('Error deleting assignment:', error);
      }
    }
  };

  const handleViewSubmissions = async (assignment: Assignment) => {
    try {
      const submissionsData = await apiService.getAssignmentSubmissions(assignment.id);
      setSubmissions(submissionsData);
      setSelectedAssignment(assignment);
      setShowSubmissions(true);
    } catch (error) {
      console.error('Error fetching submissions:', error);
    }
  };

  const handleGradeSubmission = async (submissionId: number, marks: number, feedback: string) => {
    try {
      await apiService.gradeSubmission(submissionId, marks, feedback);
      if (selectedAssignment) {
        await handleViewSubmissions(selectedAssignment);
      }
    } catch (error) {
      console.error('Error grading submission:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      classId: 0,
      subjectId: 0,
      dueDate: '',
      maxMarks: 100,
      file: null
    });
    setEditingAssignment(null);
    setShowForm(false);
    setError(null);
    setSuccess(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow rounded-lg">
      <div className="px-4 py-5 sm:p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">Assignment Management</h3>
          {onClose && onClose.toString() !== '() => {}' && (
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <span className="sr-only">Close</span>
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        <div className="mb-4 flex justify-end">
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
          >
            Create Assignment
          </button>
        </div>

        {/* Error and Success Messages */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <svg className="h-5 w-5 text-red-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <p className="text-sm text-red-800">{error}</p>
            </div>
          </div>
        )}
        {success && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center">
              <svg className="h-5 w-5 text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-sm text-green-800">{success}</p>
            </div>
          </div>
        )}

        {showForm && (
          <div className="mb-6 p-4 border border-gray-200 rounded-lg bg-gray-50">
            <h4 className="text-md font-medium text-gray-900 mb-4">
              {editingAssignment ? 'Edit Assignment' : 'Create New Assignment'}
            </h4>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Class</label>
                <select
                  required
                  value={formData.classId}
                  onChange={async (e) => {
                    const classId = parseInt(e.target.value);
                    console.log('Class selected:', classId);
                    setFormData({ ...formData, classId, subjectId: 0 }); // Reset subject when class changes
                    
                    // Load subjects for this teacher and class
                    if (classId > 0) {
                      await loadSubjectsForClass(classId);
                    } else {
                      setFilteredSubjects([]);
                    }
                  }}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={0}>Select Class</option>
                  {Array.isArray(classes) && classes.length > 0 ? (
                    classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.className}
                      </option>
                    ))
                  ) : (
                    <option value={0} disabled>No assigned classes available</option>
                  )}
                </select>
                {(!Array.isArray(classes) || classes.length === 0) && (
                  <p className="mt-1 text-sm text-red-600">You are not assigned to any classes yet. Please contact the administrator.</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Subject <span className="text-red-500">*</span></label>
                <select
                  required
                  disabled={formData.classId === 0 || formData.classId === null}
                  value={formData.subjectId}
                  onChange={(e) => setFormData({ ...formData, subjectId: parseInt(e.target.value) })}
                  className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    formData.classId === 0 || formData.classId === null 
                      ? 'bg-gray-100 cursor-not-allowed' 
                      : ''
                  }`}
                >
                  <option value={0}>
                    {formData.classId > 0 
                      ? 'Select Subject' 
                      : 'Select a class first'}
                  </option>
                  {formData.classId > 0 ? (
                    filteredSubjects.length > 0 ? (
                      filteredSubjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.subjectName} {subject.subjectCode ? `(${subject.subjectCode})` : ''}
                        </option>
                      ))
                    ) : (
                      <option value={0} disabled>No subjects assigned for this class</option>
                    )
                  ) : null}
                </select>
                {formData.classId === 0 || formData.classId === null ? (
                  <p className="mt-1 text-sm text-gray-500">
                    Please select a class first to enable subject selection
                  </p>
                ) : formData.classId > 0 && filteredSubjects.length === 0 ? (
                  <p className="mt-1 text-sm text-red-600">
                    No subjects assigned to you for this class. Please contact the administrator to assign subjects.
                  </p>
                ) : null}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Due Date</label>
                <input
                  type="date"
                  required
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Max Marks</label>
                <input
                  type="number"
                  min="1"
                  value={formData.maxMarks}
                  onChange={(e) => setFormData({ ...formData, maxMarks: parseInt(e.target.value) })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700">Assignment File</label>
                <input
                  type="file"
                  onChange={(e) => setFormData({ ...formData, file: e.target.files?.[0] || null })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  accept=".pdf,.doc,.docx,.txt"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  {editingAssignment ? 'Update' : 'Create'} Assignment
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Assignment
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Class
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Due Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Max Marks
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {assignments.map((assignment) => (
                <tr key={assignment.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {assignment.title}
                      </div>
                      <div className="text-sm text-gray-500">
                        {assignment.description}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {assignment.className}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {assignment.dueDate ? new Date(assignment.dueDate).toLocaleDateString() : 'No due date'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {assignment.maxMarks}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => handleViewSubmissions(assignment)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      View Submissions
                    </button>
                    <button
                      onClick={() => handleEdit(assignment)}
                      className="text-green-600 hover:text-green-900 mr-3"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(assignment.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {assignments.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">No assignments found</p>
          </div>
        )}

        {/* Submissions Modal */}
        {showSubmissions && selectedAssignment && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-60">
            <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Submissions for {selectedAssignment.title}
                </h3>
                <button
                  onClick={() => setShowSubmissions(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="sr-only">Close</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Student
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Submitted At
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Marks
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {submissions.map((submission) => (
                      <tr key={submission.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {submission.studentName}
                            </div>
                            <div className="text-sm text-gray-500">
                              {submission.studentNumber}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {new Date(submission.submittedAt).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {submission.isGraded ? (
                            <span className="font-medium">{submission.marksObtained}</span>
                          ) : (
                            <span className="text-gray-500">Not graded</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          {!submission.isGraded && (
                            <button
                              onClick={() => {
                                const marks = prompt('Enter marks:');
                                const feedback = prompt('Enter feedback (optional):');
                                if (marks) {
                                  handleGradeSubmission(submission.id, parseFloat(marks), feedback || '');
                                }
                              }}
                              className="text-green-600 hover:text-green-900"
                            >
                              Grade
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {submissions.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-500">No submissions found</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherAssignmentManagement;


