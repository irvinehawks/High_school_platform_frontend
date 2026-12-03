import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { StudentDto, SchoolClass, Gender, SubjectDto } from '../types';

interface StudentManagementProps {
  onClose: () => void;
}

const StudentManagement: React.FC<StudentManagementProps> = ({ onClose }) => {
  const [students, setStudents] = useState<StudentDto[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [compulsorySubjects, setCompulsorySubjects] = useState<SubjectDto[]>([]);
  const [electiveSubjects, setElectiveSubjects] = useState<SubjectDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentDto | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [selectedStudentForAdvancement, setSelectedStudentForAdvancement] = useState<StudentDto | null>(null);
  const [targetClassId, setTargetClassId] = useState<number>(0);

  const [formData, setFormData] = useState({
    studentNumber: '',
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    dateOfBirth: '',
    gender: Gender.MALE,
    address: '',
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    classId: 0,
    enrollmentDate: '',
    username: '',
    password: '',
    subjectIds: [] as number[]
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch classes separately first to debug
      let classesData: SchoolClass[] = [];
      try {
        classesData = await apiService.getAllClasses();
        console.log('StudentManagement - Classes fetched successfully:', classesData);
      } catch (classesError: any) {
        console.error('StudentManagement - Error fetching classes:', classesError);
        console.error('Classes error details:', classesError.response?.data || classesError.message);
      }
      
      // Fetch other data
      const [studentsData, subjectsData] = await Promise.all([
        apiService.getAllStudents(),
        apiService.getAllActiveSubjectsOrdered()
      ]);
      
      // Ensure arrays are set properly with defensive checks
      const safeStudents = Array.isArray(studentsData) ? studentsData : [];
      const safeClasses = Array.isArray(classesData) ? classesData : [];
      const safeSubjects = Array.isArray(subjectsData) ? subjectsData : [];
      
      console.log('StudentManagement - Setting state with:', {
        students: safeStudents.length,
        classes: safeClasses.length,
        subjects: safeSubjects.length,
        classesData: safeClasses
      });
      
      console.log('StudentManagement - Classes before setting state:', safeClasses);
      console.log('StudentManagement - Classes array details:', {
        isArray: Array.isArray(safeClasses),
        length: safeClasses.length,
        items: safeClasses.map(c => ({ id: c.id, name: c.className, active: c.isActive }))
      });
      
      setStudents(safeStudents);
      setClasses(safeClasses);
      setSubjects(safeSubjects);
      
      // Log after state is set (use setTimeout to see state after React updates)
      setTimeout(() => {
        console.log('StudentManagement - State updated, classes should now be:', safeClasses);
      }, 100);
    } catch (error) {
      console.error('Error fetching data:', error);
      // Set empty arrays on error
      setStudents([]);
      setClasses([]);
      setSubjects([]);
    } finally {
      setLoading(false);
    }
  };

  const loadClassSubjects = async (classId: number) => {
    if (classId === 0) {
      setCompulsorySubjects([]);
      setElectiveSubjects([]);
      return;
    }
    try {
      const [compulsory, elective] = await Promise.all([
        apiService.getCompulsorySubjectsForClass(classId),
        apiService.getElectiveSubjectsForClass(classId)
      ]);
      setCompulsorySubjects(compulsory);
      setElectiveSubjects(elective);
      
      // Auto-select compulsory subjects
      const compulsoryIds = compulsory.map(s => s.id);
      setFormData(prev => ({
        ...prev,
        subjectIds: [...new Set([...compulsoryIds, ...(prev.subjectIds || [])])]
      }));
    } catch (error) {
      console.error('Error loading class subjects:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      console.log('Submitting student form:', formData);
      console.log('Username:', formData.username);
      console.log('Password:', formData.password);
      console.log('ClassId:', formData.classId);
      
      // Validate required fields (creds optional; will be auto-generated if omitted)
      if (!formData.classId || formData.classId === 0) {
        alert('Please select a class');
        return;
      }
      
      if (editingStudent) {
        console.log('Updating student:', editingStudent.id);
        await apiService.updateStudent(editingStudent.id, formData);
      } else {
        console.log('Creating new student');
        const created = await apiService.createStudent(formData);
        if (created?.username && created?.password) {
          alert(`Credentials generated:\nUsername: ${created.username}\nPassword: ${created.password}`);
        }
      }
      console.log('Student saved successfully');
      await fetchData();
      resetForm();
      alert(`Student ${editingStudent ? 'updated' : 'created'} successfully!`);
    } catch (error: any) {
      console.error('Error saving student:', error);
      let errorMessage = 'Unknown error occurred';
      
      if (error.response) {
        // Server responded with error status
        errorMessage = error.response.data?.message || `Server error: ${error.response.status}`;
        console.log('Server response:', error.response.data);
      } else if (error.request) {
        // Request was made but no response received
        errorMessage = 'Unable to connect to server. Please check if the backend is running.';
      } else {
        // Something else happened
        errorMessage = error.message || 'Unknown error occurred';
      }
      
      alert(`Error saving student: ${errorMessage}`);
    }
  };

  const handleEdit = (student: StudentDto) => {
    setEditingStudent(student);
    setFormData({
      studentNumber: student.studentNumber,
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email || '',
      phoneNumber: student.phoneNumber || '',
      dateOfBirth: student.dateOfBirth || '',
      gender: student.gender || Gender.MALE,
      address: student.address || '',
      parentName: student.parentName || '',
      parentPhone: student.parentPhone || '',
      parentEmail: student.parentEmail || '',
      classId: student.classId,
      enrollmentDate: student.enrollmentDate || '',
      username: student.username || '',
      password: '', // Don't show password for security
      subjectIds: student.subjectIds || []
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      try {
        await apiService.deleteStudent(id);
        await fetchData();
      } catch (error) {
        console.error('Error deleting student:', error);
      }
    }
  };

  const handleAdvanceToNextLevel = async (student: StudentDto) => {
    if (!student.classId) {
      alert('Student is not assigned to a class. Please assign a class first.');
      return;
    }
    
    if (window.confirm(`Advance ${student.firstName} ${student.lastName} to the next level?`)) {
      try {
        const result = await apiService.advanceStudentToNextLevel(student.id);
        alert(`Student advanced successfully to ${result.className} (${result.classLevel})`);
        await fetchData();
        setShowAdvanceModal(false);
        setSelectedStudentForAdvancement(null);
      } catch (error: any) {
        console.error('Error advancing student:', error);
        alert(error.response?.data?.error || error.message || 'Failed to advance student');
      }
    }
  };

  const handleAdvanceToSpecificClass = async () => {
    if (!selectedStudentForAdvancement) return;
    
    if (targetClassId === 0) {
      alert('Please select a target class');
      return;
    }
    
    if (window.confirm(`Advance ${selectedStudentForAdvancement.firstName} ${selectedStudentForAdvancement.lastName} to the selected class?`)) {
      try {
        const result = await apiService.advanceStudentToSpecificClass(selectedStudentForAdvancement.id, targetClassId);
        alert(`Student advanced successfully to ${result.className} (${result.classLevel})`);
        await fetchData();
        setShowAdvanceModal(false);
        setSelectedStudentForAdvancement(null);
        setTargetClassId(0);
      } catch (error: any) {
        console.error('Error advancing student:', error);
        alert(error.response?.data?.error || error.message || 'Failed to advance student');
      }
    }
  };

  const openAdvanceModal = (student: StudentDto) => {
    setSelectedStudentForAdvancement(student);
    setTargetClassId(0);
    setShowAdvanceModal(true);
  };

  const resetForm = () => {
    setFormData({
      studentNumber: '',
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
      dateOfBirth: '',
      gender: Gender.MALE,
      address: '',
      parentName: '',
      parentPhone: '',
      parentEmail: '',
      classId: 0,
      enrollmentDate: '',
      username: '',
      password: '',
      subjectIds: []
    });
    setCompulsorySubjects([]);
    setElectiveSubjects([]);
    setEditingStudent(null);
    setShowForm(false);
  };

  const filteredStudents = students.filter(student =>
    student.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.studentNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-6xl shadow-lg rounded-md bg-white">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">Student Management</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <span className="sr-only">Close</span>
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-4 flex justify-between items-center">
          <div className="flex-1 max-w-lg">
            <input
              type="text"
              placeholder="Search students..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="ml-4 bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
          >
            Add Student
          </button>
        </div>

        {showForm && (
          <div className="mb-6 p-4 border border-gray-200 rounded-lg bg-gray-50">
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-md font-medium text-gray-900">
                {editingStudent ? 'Edit Student' : 'Add New Student'}
              </h4>
              <button
                type="button"
                onClick={resetForm}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
                title="Close form"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">Student Number</label>
                <input
                  type="text"
                  required
                  value={formData.studentNumber}
                  onChange={(e) => setFormData({ ...formData, studentNumber: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">First Name</label>
                <input
                  type="text"
                  required
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Last Name</label>
                <input
                  type="text"
                  required
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Phone Number</label>
                <input
                  type="tel"
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
                <input
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Gender</label>
                <select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value as Gender })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={Gender.MALE}>Male</option>
                  <option value={Gender.FEMALE}>Female</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Class *</label>
                <select
                  value={formData.classId}
                  onChange={(e) => {
                    const classId = parseInt(e.target.value);
                    setFormData({ ...formData, classId, subjectIds: [] });
                    loadClassSubjects(classId);
                  }}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value={0}>Select Class</option>
                  {!Array.isArray(classes) ? (
                    <option value={0} disabled>
                      Error: Classes data is not an array
                    </option>
                  ) : classes.length === 0 ? (
                    <option value={0} disabled>
                      {loading ? 'Loading classes...' : 'No classes available. Classes will be created automatically on server startup (Form 1A-6B).'}
                    </option>
                  ) : (
                    classes
                      .filter(cls => cls && cls.id && (cls.isActive === true || cls.isActive === null || cls.isActive === undefined)) // Show active or null (default active)
                      .sort((a, b) => {
                        // Sort by level first, then by class name
                        if (a.classLevel !== b.classLevel) {
                          return (a.classLevel || 0) - (b.classLevel || 0);
                        }
                        return (a.className || '').localeCompare(b.className || '');
                      })
                      .map((cls) => {
                        return (
                          <option key={cls.id} value={cls.id}>
                            {cls.className || `Class ${cls.id}`} {cls.classLevel ? `(Level ${cls.classLevel})` : ''}
                          </option>
                        );
                      })
                  )}
                </select>
                {/* Debug info - remove in production */}
                <div className="mt-1 text-xs text-gray-500">
                  Debug: Classes count: {Array.isArray(classes) ? classes.length : 'N/A (not array)'}, 
                  Loading: {loading ? 'Yes' : 'No'}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Enrollment Date</label>
                <input
                  type="date"
                  value={formData.enrollmentDate}
                  onChange={(e) => setFormData({ ...formData, enrollmentDate: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Parent Name</label>
                <input
                  type="text"
                  value={formData.parentName}
                  onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Parent Phone</label>
                <input
                  type="tel"
                  value={formData.parentPhone}
                  onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Parent Email</label>
                <input
                  type="email"
                  value={formData.parentEmail}
                  onChange={(e) => setFormData({ ...formData, parentEmail: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700">Address</label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  rows={2}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              {/* Login Credentials Section */}
              <div className="sm:col-span-2">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Login Credentials</h3>
              </div>
              
              {/* Subject Selection */}
              {formData.classId > 0 && (compulsorySubjects.length > 0 || electiveSubjects.length > 0) && (
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Subject Selection
                  </label>
                  <div className="bg-gray-50 p-4 rounded-md border border-gray-200 space-y-4">
                    {/* Compulsory Subjects */}
                    {compulsorySubjects.length > 0 && (
                      <div>
                        <h5 className="text-sm font-semibold text-gray-700 mb-2">
                          Compulsory Subjects (Required)
                        </h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {compulsorySubjects.map((subject) => (
                            <label key={subject.id} className="flex items-center space-x-2 p-2 bg-white rounded border border-gray-200 hover:bg-gray-50">
                              <input
                                type="checkbox"
                                checked={formData.subjectIds?.includes(subject.id) || false}
                                onChange={(e) => {
                                  const newIds = e.target.checked
                                    ? [...(formData.subjectIds || []), subject.id]
                                    : (formData.subjectIds || []).filter(id => id !== subject.id);
                                  setFormData({ ...formData, subjectIds: newIds });
                                }}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              />
                              <span className="text-sm text-gray-700">{subject.subjectName}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Elective Subjects */}
                    {electiveSubjects.length > 0 && (
                      <div>
                        <h5 className="text-sm font-semibold text-gray-700 mb-2">
                          Elective Subjects (Optional)
                        </h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {electiveSubjects.map((subject) => (
                            <label key={subject.id} className="flex items-center space-x-2 p-2 bg-white rounded border border-gray-200 hover:bg-gray-50">
                              <input
                                type="checkbox"
                                checked={formData.subjectIds?.includes(subject.id) || false}
                                onChange={(e) => {
                                  const newIds = e.target.checked
                                    ? [...(formData.subjectIds || []), subject.id]
                                    : (formData.subjectIds || []).filter(id => id !== subject.id);
                                  setFormData({ ...formData, subjectIds: newIds });
                                }}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              />
                              <span className="text-sm text-gray-700">{subject.subjectName}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {compulsorySubjects.length === 0 && electiveSubjects.length === 0 && (
                      <p className="text-sm text-gray-500">
                        No subjects assigned to this class. Please assign subjects to the class first.
                      </p>
                    )}
                  </div>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Username (optional)</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="Enter username for login"
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Password (optional)</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Enter password for login"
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
                  {editingStudent ? 'Update' : 'Create'} Student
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
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Username
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Class
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Parent
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStudents.map((student) => (
                <tr key={student.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {student.firstName} {student.lastName}
                      </div>
                      <div className="text-sm text-gray-500">
                        {student.gender}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.studentNumber}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.username || 'Not set'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.className}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{student.email}</div>
                    <div className="text-sm text-gray-500">{student.phoneNumber}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{student.parentName}</div>
                    <div className="text-sm text-gray-500">{student.parentPhone}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      student.isActive 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {student.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex flex-col space-y-1">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEdit(student)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(student.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          Delete
                        </button>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleAdvanceToNextLevel(student)}
                          className="text-green-600 hover:text-green-900 text-xs"
                          title="Advance to next level"
                        >
                          Next Level
                        </button>
                        <button
                          onClick={() => openAdvanceModal(student)}
                          className="text-purple-600 hover:text-purple-900 text-xs"
                          title="Advance to specific class"
                        >
                          Select Class
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredStudents.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">No students found</p>
          </div>
        )}
      </div>
      
      {/* Class Advancement Modal */}
      {showAdvanceModal && selectedStudentForAdvancement && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-md shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Advance Student to Class
              </h3>
              <button
                onClick={() => {
                  setShowAdvanceModal(false);
                  setSelectedStudentForAdvancement(null);
                  setTargetClassId(0);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <span className="sr-only">Close</span>
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="mb-4">
              <p className="text-sm text-gray-700 mb-2">
                <strong>Student:</strong> {selectedStudentForAdvancement.firstName} {selectedStudentForAdvancement.lastName}
              </p>
              <p className="text-sm text-gray-700 mb-4">
                <strong>Current Class:</strong> {selectedStudentForAdvancement.className || 'Not assigned'}
              </p>
              
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Target Class:
              </label>
              <select
                value={targetClassId}
                onChange={(e) => setTargetClassId(parseInt(e.target.value))}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value={0}>Select Class</option>
                {Array.isArray(classes) && classes.length > 0 ? (
                  classes
                    .filter(cls => cls && cls.id && cls.id !== selectedStudentForAdvancement.classId)
                    .filter(cls => cls.isActive === true || cls.isActive === null || cls.isActive === undefined)
                    .map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.className} (Level {cls.classLevel || 'N/A'})
                      </option>
                    ))
                ) : (
                  <option value={0} disabled>No classes available</option>
                )}
              </select>
            </div>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowAdvanceModal(false);
                  setSelectedStudentForAdvancement(null);
                  setTargetClassId(0);
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleAdvanceToSpecificClass}
                className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700"
                disabled={targetClassId === 0}
              >
                Advance Student
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentManagement;

