import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { Timetable, SchoolClass, DayOfWeek, Subject, StudentDto, SubjectDto } from '../types';

interface TeacherTimetableManagementProps {
  teacherId: number;
  onClose: () => void;
}

const TeacherTimetableManagement: React.FC<TeacherTimetableManagementProps> = ({ teacherId, onClose }) => {
  const [timetables, setTimetables] = useState<Timetable[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [filteredSubjects, setFilteredSubjects] = useState<SubjectDto[]>([]);
  const [actualTeacherId, setActualTeacherId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTimetable, setEditingTimetable] = useState<Timetable | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    classId: 0,
    subjectId: 0,
    dayOfWeek: DayOfWeek.MONDAY,
    startTime: '',
    endTime: '',
    room: ''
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
      const [timetablesData, classesData, studentsData, subjectsData] = await Promise.allSettled([
        apiService.getMyTimetables(teacherId, teacherId), // Pass as userId to find teacher
        apiService.getMyClasses(teacherId, teacherId), // Pass as userId to find teacher
        apiService.getMyStudents(teacherId, teacherId), // Pass as userId to find teacher - for fallback
        apiService.getAllSubjectsForTeacher() // Get all active subjects from API
      ]);
      
      // Extract data from Promise.allSettled results
      const safeTimetables = timetablesData.status === 'fulfilled' && Array.isArray(timetablesData.value) 
        ? timetablesData.value 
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
        console.warn('TeacherTimetableManagement: No classes returned, extracting from students...');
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
        console.log('TeacherTimetableManagement: Extracted classes from students:', safeClasses);
      }
      
      setTimetables(safeTimetables);
      setClasses(safeClasses);
      setSubjects(safeSubjects as SubjectDto[]);
      setFilteredSubjects([]); // Will be populated when class is selected
      
      // Extract actual teacherId from first timetable if available
      if (safeTimetables.length > 0 && safeTimetables[0].teacherId) {
        setActualTeacherId(safeTimetables[0].teacherId);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      // Ensure state is set to empty arrays on error
      setTimetables([]);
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
    if (formData.classId === 0 || formData.classId === null) {
      setError('Please select a class');
      return;
    }
    if (formData.subjectId === 0 || formData.subjectId === null) {
      setError('Please select a subject');
      return;
    }
    if (!formData.startTime || !formData.endTime) {
      setError('Start time and end time are required');
      return;
    }
    if (!formData.room || formData.room.trim() === '') {
      setError('Room is required');
      return;
    }
    
    try {
      const timetableData = {
        classId: formData.classId,
        subjectId: formData.subjectId,
        teacherId: teacherId,
        dayOfWeek: formData.dayOfWeek,
        startTime: formData.startTime,
        endTime: formData.endTime,
        room: formData.room.trim()
      };

      console.log('TeacherTimetableManagement: Submitting timetable:', timetableData);

      if (editingTimetable) {
        await apiService.updateTimetable(editingTimetable.id, timetableData);
        setSuccess('Timetable updated successfully!');
      } else {
        await apiService.createTimetable(timetableData);
        setSuccess('Timetable created successfully!');
      }

      await fetchData();
      resetForm();
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error saving timetable:', error);
      
      // Extract error message from response
      let errorMessage = 'Failed to save timetable';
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

  const handleEdit = (timetable: Timetable) => {
    setEditingTimetable(timetable);
    setFormData({
      classId: timetable.classId,
      subjectId: timetable.subjectId || 0,
      dayOfWeek: timetable.dayOfWeek,
      startTime: timetable.startTime || '',
      endTime: timetable.endTime || '',
      room: timetable.room || ''
    });
    setShowForm(true);
    setError(null);
    setSuccess(null);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this timetable entry?')) {
      try {
        await apiService.deleteTimetable(id);
        await fetchData();
      } catch (error) {
        console.error('Error deleting timetable:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      classId: 0,
      subjectId: 0,
      dayOfWeek: DayOfWeek.MONDAY,
      startTime: '',
      endTime: '',
      room: ''
    });
    setEditingTimetable(null);
    setShowForm(false);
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
          <h3 className="text-lg font-medium text-gray-900">Timetable Management</h3>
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

        {(!Array.isArray(classes) || classes.length === 0) && (
          <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800">You are not assigned to any classes yet. Please contact the administrator.</p>
          </div>
        )}

        <div className="mb-4 flex justify-end">
          <button
            onClick={() => setShowForm(true)}
            disabled={!Array.isArray(classes) || classes.length === 0}
            className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            Create Timetable Entry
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
              {editingTimetable ? 'Edit Timetable Entry' : 'Create New Timetable Entry'}
            </h4>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">Class</label>
                <select
                  required
                  value={formData.classId}
                  onChange={async (e) => {
                    const classId = parseInt(e.target.value);
                    setFormData({ ...formData, classId, subjectId: 0 }); // Reset subject when class changes
                    
                    // Load subjects for this teacher and class
                    if (classId > 0) {
                      try {
                        const teacherIdValue = actualTeacherId || teacherId;
                        const subjectsForClass = await apiService.getSubjectsForClass(classId, teacherIdValue, teacherId);
                        setFilteredSubjects(subjectsForClass);
                      } catch (error) {
                        console.error('Error loading subjects for class:', error);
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
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Subject</label>
                <select
                  required
                  value={formData.subjectId}
                  onChange={(e) => setFormData({ ...formData, subjectId: parseInt(e.target.value) })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={0}>Select Subject</option>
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
                  ) : (
                    <option value={0} disabled>Select a class first</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Day of Week</label>
                <select
                  required
                  value={formData.dayOfWeek}
                  onChange={(e) => setFormData({ ...formData, dayOfWeek: e.target.value as DayOfWeek })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {Object.values(DayOfWeek).map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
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
                  required
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Room</label>
                <input
                  type="text"
                  value={formData.room}
                  onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                  placeholder="Optional"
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
                  {editingTimetable ? 'Update' : 'Create'} Timetable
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
                  Class
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Subject
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Day
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Room
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Array.isArray(timetables) && timetables.length > 0 ? (
                timetables.map((timetable) => (
                  <tr key={timetable.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {timetable.className}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {timetable.subjectName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {timetable.dayOfWeek}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {timetable.startTime} - {timetable.endTime}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {timetable.room || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleEdit(timetable)}
                        className="text-green-600 hover:text-green-900 mr-3"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(timetable.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">
                    No timetable entries found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {(!Array.isArray(timetables) || timetables.length === 0) && (
          <div className="text-center py-8">
            <p className="text-gray-500">No timetable entries found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherTimetableManagement;

