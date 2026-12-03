import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { Exam, SchoolClass, ExamType, ExamTimetable, StudentDto, SubjectDto } from '../types';

interface TeacherExamManagementProps {
  teacherId: number;
  onClose: () => void;
}

const TeacherExamManagement: React.FC<TeacherExamManagementProps> = ({ teacherId, onClose }) => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [timetable, setTimetable] = useState<ExamTimetable[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [filteredSubjects, setFilteredSubjects] = useState<SubjectDto[]>([]);
  const [actualTeacherId, setActualTeacherId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showTimetable, setShowTimetable] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Validate teacherId - show error if invalid
  const isValidTeacherId = teacherId && teacherId > 0;

  const [formData, setFormData] = useState({
    examName: '',
    description: '',
    classId: 0,
    subjectId: 0,
    examDate: '',
    startTime: '',
    endTime: '',
    maxMarks: 100,
    examType: ExamType.QUIZ
  });

  useEffect(() => {
    fetchData();
  }, [teacherId]);

  const fetchData = async () => {
    try {
      // Note: teacherId here is actually userId from context
      // We need to pass it as userId to the API
      setLoading(true);
      setError(null);
      const [examsData, classesData, timetableData, studentsData, subjectsData] = await Promise.allSettled([
        apiService.getMyExams(teacherId, teacherId), // Pass as userId to find teacher
        apiService.getMyClasses(teacherId, teacherId), // Pass as userId to find teacher - use assigned classes only
        apiService.getExamTimetable(),
        apiService.getMyStudents(teacherId, teacherId), // Pass as userId to find teacher - for fallback
        apiService.getAllSubjectsForTeacher() // Get all active subjects
      ]);
      
      // Extract data from Promise.allSettled results
      const safeExams = examsData.status === 'fulfilled' && Array.isArray(examsData.value) 
        ? examsData.value 
        : [];
      let safeClasses = classesData.status === 'fulfilled' && Array.isArray(classesData.value) 
        ? classesData.value 
        : [];
      const safeTimetable = timetableData.status === 'fulfilled' && Array.isArray(timetableData.value) 
        ? timetableData.value 
        : [];
      const safeStudents = studentsData.status === 'fulfilled' && Array.isArray(studentsData.value) 
        ? studentsData.value 
        : [];
      const safeSubjects = subjectsData.status === 'fulfilled' && Array.isArray(subjectsData.value) 
        ? subjectsData.value 
        : [];
      
      // If classes are empty but students are found, extract class info from students
      if (safeClasses.length === 0 && safeStudents.length > 0) {
        console.warn('TeacherExamManagement: No classes returned, extracting from students...');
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
        console.log('TeacherExamManagement: Extracted classes from students:', safeClasses);
      }
      
      setExams(safeExams);
      setClasses(safeClasses);
      setTimetable(safeTimetable);
      setSubjects(safeSubjects as SubjectDto[]);
      setFilteredSubjects([]); // Will be populated when class is selected
      
      // Extract actual teacherId from first exam if available
      if (safeExams.length > 0 && safeExams[0].teacherId) {
        setActualTeacherId(safeExams[0].teacherId);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      // Ensure state is set to empty arrays on error
      setExams([]);
      setClasses([]);
      setTimetable([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    // Validate form data
    if (!formData.examName || formData.examName.trim() === '') {
      setError('Exam name is required');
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
    if (!formData.examDate) {
      setError('Exam date is required');
      return;
    }
    if (!formData.startTime || !formData.endTime) {
      setError('Start time and end time are required');
      return;
    }
    if (formData.maxMarks <= 0) {
      setError('Maximum marks must be greater than 0');
      return;
    }
    
    try {
      const examData = {
        examName: formData.examName.trim(),
        description: formData.description.trim(),
        classId: formData.classId,
        subjectId: formData.subjectId,
        examDate: formData.examDate,
        startTime: formData.startTime,
        endTime: formData.endTime,
        maxMarks: formData.maxMarks,
        examType: formData.examType,
        teacherId: teacherId
      };

      console.log('TeacherExamManagement: Submitting exam:', examData);

      if (editingExam) {
        await apiService.updateExam(editingExam.id, examData);
        setSuccess('Exam updated successfully!');
      } else {
        await apiService.createExam(examData);
        setSuccess('Exam created successfully!');
      }

      await fetchData();
      resetForm();
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error saving exam:', error);
      
      // Extract error message from response
      let errorMessage = 'Failed to save exam';
      if (error.response) {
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
        errorMessage = 'Unable to connect to server. Please check if the backend is running.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      setTimeout(() => setError(null), 5000);
    }
  };

  const handleEdit = (exam: Exam) => {
    setEditingExam(exam);
    setFormData({
      examName: exam.examName,
      description: exam.description || '',
      classId: exam.classId,
      subjectId: exam.subjectId || 0,
      examDate: exam.examDate || '',
      startTime: exam.startTime || '',
      endTime: exam.endTime || '',
      maxMarks: exam.maxMarks || 100,
      examType: exam.examType || ExamType.QUIZ
    });
    setShowForm(true);
    setError(null);
    setSuccess(null);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this exam?')) {
      try {
        await apiService.deleteExam(id);
        await fetchData();
      } catch (error) {
        console.error('Error deleting exam:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      examName: '',
      description: '',
      classId: 0,
      subjectId: 0,
      examDate: '',
      startTime: '',
      endTime: '',
      maxMarks: 100,
      examType: ExamType.QUIZ
    });
    setEditingExam(null);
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

  if (!isValidTeacherId) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
        <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-6xl shadow-lg rounded-md bg-white">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">Exam Management</h3>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <span className="sr-only">Close</span>
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-800">Error: Teacher ID is missing or invalid. Please refresh the page or contact support.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-6xl shadow-lg rounded-md bg-white">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">Exam Management</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <span className="sr-only">Close</span>
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-4 flex justify-between">
          <button
            type="button"
            onClick={() => setShowTimetable(true)}
            className="bg-green-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-700"
          >
            View Timetable
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowForm(true);
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
          >
            Create Exam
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
          <div className="mb-6 p-4 border-2 border-blue-300 rounded-lg bg-white shadow-lg">
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-lg font-semibold text-gray-900">
                {editingExam ? 'Edit Exam' : 'Create New Exam'}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <span className="sr-only">Close</span>
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">Exam Name</label>
                <input
                  type="text"
                  required
                  value={formData.examName}
                  onChange={(e) => setFormData({ ...formData, examName: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Exam Type</label>
                <select
                  value={formData.examType}
                  onChange={(e) => setFormData({ ...formData, examType: e.target.value as ExamType })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={ExamType.QUIZ}>Quiz</option>
                  <option value={ExamType.MIDTERM}>Midterm</option>
                  <option value={ExamType.FINAL}>Final</option>
                  <option value={ExamType.ASSIGNMENT}>Assignment</option>
                </select>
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
                      try {
                        const teacherIdValue = actualTeacherId || teacherId;
                        console.log('Loading subjects for class:', classId, 'teacherId:', teacherIdValue, 'userId:', teacherId);
                        const subjectsForClass = await apiService.getSubjectsForClass(classId, teacherIdValue, teacherId);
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
                <label className="block text-sm font-medium text-gray-700">Exam Date</label>
                <input
                  type="date"
                  required
                  value={formData.examDate}
                  onChange={(e) => setFormData({ ...formData, examDate: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Start Time</label>
                <input
                  type="time"
                  required
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">End Time</label>
                <input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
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
                  {editingExam ? 'Update' : 'Create'} Exam
                </button>
              </div>
            </form>
          </div>
        )}

        {!showForm && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Exam
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Class
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date & Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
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
              {exams.map((exam) => (
                <tr key={exam.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {exam.examName}
                      </div>
                      <div className="text-sm text-gray-500">
                        {exam.description}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {exam.className}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {new Date(exam.examDate).toLocaleDateString()}
                    </div>
                    <div className="text-sm text-gray-500">
                      {exam.startTime} - {exam.endTime}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {exam.examType}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {exam.maxMarks}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      type="button"
                      onClick={() => handleEdit(exam)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(exam.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {exams.length === 0 && (
            <div className="text-center py-8">
              <p className="text-gray-500">No exams found</p>
            </div>
          )}
        </div>
        )}

        {/* Timetable Modal */}
        {showTimetable && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-60">
            <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Exam Timetable</h3>
                <button
                  type="button"
                  onClick={() => setShowTimetable(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="sr-only">Close</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                {timetable.map((day) => (
                  <div key={day.examDate} className="border border-gray-200 rounded-lg p-4">
                    <h4 className="text-lg font-medium text-gray-900 mb-3">
                      {new Date(day.examDate).toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </h4>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {day.exams.map((exam) => (
                        <div key={exam.id} className="p-3 bg-gray-50 rounded-lg">
                          <div className="flex justify-between items-start mb-2">
                            <h5 className="text-sm font-medium text-gray-900">{exam.examName}</h5>
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              {exam.examType}
                            </span>
                          </div>
                          <div className="text-sm text-gray-600">
                            <div>{exam.subjectName}</div>
                            <div>{exam.className}</div>
                            <div className="font-medium">{exam.startTime} - {exam.endTime}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {timetable.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-500">No exams scheduled</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherExamManagement;


