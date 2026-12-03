import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { SchoolClass, ClassWithDetailsDto, TeacherDto, TeacherAssignmentDto, SubjectDto, TeacherSubjectDto, ClassSubjectDto } from '../types';

interface ClassManagementProps {
  onClose: () => void;
}

const ClassManagement: React.FC<ClassManagementProps> = ({ onClose }) => {
  const [classes, setClasses] = useState<ClassWithDetailsDto[]>([]);
  const [teachers, setTeachers] = useState<TeacherDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showTeacherAssignmentModal, setShowTeacherAssignmentModal] = useState(false);
  const [showSubjectAssignmentModal, setShowSubjectAssignmentModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<ClassWithDetailsDto | null>(null);
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [classSubjects, setClassSubjects] = useState<SubjectDto[]>([]);
  const [teacherSubjects, setTeacherSubjects] = useState<TeacherSubjectDto[]>([]);

  const [formData, setFormData] = useState({
    className: '',
    classLevel: 1,
    description: '',
    capacity: 30
  });

  const [teacherAssignmentData, setTeacherAssignmentData] = useState({
    teacherId: 0,
    classId: 0
  });

  const [subjectAssignmentData, setSubjectAssignmentData] = useState({
    teacherId: 0,
    subjectId: 0,
    classId: 0
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [classesData, teachersData, subjectsData] = await Promise.all([
        apiService.getAllClassesWithDetails(),
        apiService.getAllTeachers(),
        apiService.getAllActiveSubjectsOrdered()
      ]);
      setClasses(classesData);
      setTeachers(teachersData);
      setSubjects(subjectsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingClass) {
        await apiService.updateClass(editingClass.id, formData);
      } else {
        await apiService.createClass(formData);
      }
      await fetchData();
      resetForm();
    } catch (error) {
      console.error('Error saving class:', error);
    }
  };

  const handleEdit = (schoolClass: SchoolClass) => {
    setEditingClass(schoolClass);
    setFormData({
      className: schoolClass.className,
      classLevel: schoolClass.classLevel,
      description: schoolClass.description || '',
      capacity: schoolClass.capacity
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this class?')) {
      try {
        await apiService.deleteClass(id);
        await fetchData();
      } catch (error) {
        console.error('Error deleting class:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      className: '',
      classLevel: 1,
      description: '',
      capacity: 30
    });
    setEditingClass(null);
    setShowForm(false);
  };

  const handleAssignTeacher = async () => {
    try {
      await apiService.assignTeacherToClass(teacherAssignmentData);
      await fetchData();
      setShowTeacherAssignmentModal(false);
      setTeacherAssignmentData({ teacherId: 0, classId: 0 });
      alert('Teacher assigned successfully!');
    } catch (error) {
      console.error('Error assigning teacher:', error);
      alert('Failed to assign teacher. Please try again.');
    }
  };

  const handleRemoveStudent = async (classId: number, studentId: number) => {
    if (window.confirm('Are you sure you want to remove this student from the class?')) {
      try {
        await apiService.removeStudentFromClass(classId, studentId);
        await fetchData();
        alert('Student removed successfully!');
      } catch (error) {
        console.error('Error removing student:', error);
        alert('Failed to remove student. Please try again.');
      }
    }
  };

  const handleRemoveTeacher = async (classId: number) => {
    if (window.confirm('Are you sure you want to remove the teacher from this class?')) {
      try {
        await apiService.removeTeacherFromClass(classId);
        await fetchData();
        alert('Teacher removed successfully!');
      } catch (error) {
        console.error('Error removing teacher:', error);
        alert('Failed to remove teacher. Please try again.');
      }
    }
  };

  const openTeacherAssignmentModal = (schoolClass: ClassWithDetailsDto) => {
    setSelectedClass(schoolClass);
    setTeacherAssignmentData({ teacherId: 0, classId: schoolClass.id });
    setShowTeacherAssignmentModal(true);
  };

  const openSubjectAssignmentModal = async (schoolClass: ClassWithDetailsDto) => {
    setSelectedClass(schoolClass);
    setSubjectAssignmentData({ teacherId: 0, subjectId: 0, classId: schoolClass.id });
    // Fetch subjects for this specific class
    try {
      const classSubjectsData = await apiService.adminGetClassSubjects(schoolClass.id);
      // Convert ClassSubjectDto[] to SubjectDto[] format for display
      const subjectsForClass: SubjectDto[] = classSubjectsData.map((cs: ClassSubjectDto) => ({
        id: cs.subjectId,
        subjectName: cs.subjectName || '',
        subjectCode: '',
        description: '',
        isTypicallyCompulsory: cs.isCompulsory,
        isActive: true
      }));
      setClassSubjects(subjectsForClass);
    } catch (error) {
      console.error('Error fetching subjects for class:', error);
      // Fallback to empty array if there's an error
      setClassSubjects([]);
    }
    setShowSubjectAssignmentModal(true);
  };

  const loadTeacherSubjects = async (teacherId: number, classId: number) => {
    try {
      const teacherSubjectsData = await apiService.getTeacherSubjects(teacherId);
      // Filter subjects for this specific class
      const filtered = teacherSubjectsData.filter(ts => ts.classId === classId);
      setTeacherSubjects(filtered);
    } catch (error) {
      console.error('Error loading teacher subjects:', error);
      setTeacherSubjects([]);
    }
  };

  const handleAssignSubjectToTeacher = async () => {
    if (subjectAssignmentData.teacherId === 0 || subjectAssignmentData.subjectId === 0) {
      alert('Please select a teacher and subject');
      return;
    }
    try {
      await apiService.adminAssignSubjectToTeacher(
        subjectAssignmentData.teacherId,
        subjectAssignmentData.subjectId,
        subjectAssignmentData.classId
      );
      await loadTeacherSubjects(subjectAssignmentData.teacherId, subjectAssignmentData.classId);
      alert('Subject assigned to teacher successfully!');
    } catch (error) {
      console.error('Error assigning subject:', error);
      alert('Failed to assign subject. Please try again.');
    }
  };

  const handleRemoveSubjectFromTeacher = async (teacherId: number, subjectId: number) => {
    if (window.confirm('Are you sure you want to remove this subject from the teacher?')) {
      try {
        await apiService.adminRemoveSubjectFromTeacher(teacherId, subjectId, subjectAssignmentData.classId);
        await loadTeacherSubjects(teacherId, subjectAssignmentData.classId);
        alert('Subject removed from teacher successfully!');
      } catch (error) {
        console.error('Error removing subject:', error);
        alert('Failed to remove subject. Please try again.');
      }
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
    <>
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900">Class Management</h3>
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors duration-200"
          >
            Add Class
          </button>
        </div>

        {showForm && (
          <div className="p-4 border border-gray-200 rounded-lg bg-gray-50">
            <h4 className="text-base font-semibold text-gray-900 mb-3">
              {editingClass ? 'Edit Class' : 'Add New Class'}
            </h4>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">Class Name</label>
                <input
                  type="text"
                  required
                  value={formData.className}
                  onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Form 1A, Grade 10B"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Class Level</label>
                <select
                  value={formData.classLevel}
                  onChange={(e) => setFormData({ ...formData, classLevel: parseInt(e.target.value) })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={1}>Level 1</option>
                  <option value={2}>Level 2</option>
                  <option value={3}>Level 3</option>
                  <option value={4}>Level 4</option>
                  <option value={5}>Level 5</option>
                  <option value={6}>Level 6</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Capacity</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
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
                  placeholder="Optional description for the class"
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
                  {editingClass ? 'Update' : 'Create'} Class
                </button>
              </div>
            </form>
          </div>
        )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {classes.map((schoolClass) => (
          <div key={schoolClass.id} className="p-4 border border-gray-200 rounded-lg bg-white shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-start mb-3">
              <h4 className="text-lg font-semibold text-gray-900">{schoolClass.className}</h4>
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                schoolClass.isActive 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                {schoolClass.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Level:</span>
                <span className="font-medium">{schoolClass.classLevel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Students:</span>
                <span className="font-medium">{schoolClass.studentCount}/{schoolClass.capacity}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Teacher:</span>
                <span className="font-medium text-xs">
                  {schoolClass.classTeacherName || 'Not assigned'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Created:</span>
                <span className="font-medium text-xs">
                  {new Date(schoolClass.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            {schoolClass.description && (
              <p className="mb-3 text-sm text-gray-500">{schoolClass.description}</p>
            )}

            {/* Students List */}
            {schoolClass.students && schoolClass.students.length > 0 && (
              <div className="mb-3">
                <h5 className="text-sm font-medium text-gray-700 mb-2">Students ({schoolClass.students.length})</h5>
                <div className="max-h-24 overflow-y-auto">
                  {schoolClass.students.map((student) => (
                    <div key={student.id} className="flex justify-between items-center py-1 text-sm">
                      <span className="text-gray-600">{student.firstName} {student.lastName}</span>
                      <button
                        onClick={() => handleRemoveStudent(schoolClass.id, student.id)}
                        className="text-red-600 hover:text-red-800 text-xs px-2 py-1 rounded hover:bg-red-50"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => openTeacherAssignmentModal(schoolClass)}
                className="px-3 py-1 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 transition-colors duration-200"
              >
                Assign Teacher
              </button>
              {schoolClass.classTeacherId && (
                <>
                  <button
                    onClick={() => openSubjectAssignmentModal(schoolClass)}
                    className="px-3 py-1 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700 transition-colors duration-200"
                  >
                    Assign Subjects
                  </button>
                  <button
                    onClick={() => handleRemoveTeacher(schoolClass.id)}
                    className="px-3 py-1 bg-orange-600 text-white text-xs rounded-lg hover:bg-orange-700 transition-colors duration-200"
                  >
                    Remove Teacher
                  </button>
                </>
              )}
              <button
                onClick={() => handleEdit(schoolClass)}
                className="px-3 py-1 bg-gray-600 text-white text-xs rounded-lg hover:bg-gray-700 transition-colors duration-200"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(schoolClass.id)}
                className="px-3 py-1 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700 transition-colors duration-200"
              >
                Delete
              </button>
            </div>
            </div>
          ))}
        </div>

      {classes.length === 0 && (
        <div className="text-center py-6">
          <p className="text-gray-500">No classes found</p>
        </div>
      )}

        {/* Teacher Assignment Modal */}
        {showTeacherAssignmentModal && selectedClass && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Assign Teacher to {selectedClass.className}
                </h3>
                <button
                  onClick={() => setShowTeacherAssignmentModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="sr-only">Close</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Teacher
                </label>
                <select
                  value={teacherAssignmentData.teacherId}
                  onChange={(e) => setTeacherAssignmentData({ ...teacherAssignmentData, teacherId: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={0}>Choose a teacher...</option>
                  {teachers
                    .filter(teacher => teacher.isActive)
                    .map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.firstName} {teacher.lastName} ({teacher.employeeNumber})
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowTeacherAssignmentModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAssignTeacher}
                  disabled={teacherAssignmentData.teacherId === 0}
                  className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 disabled:bg-gray-400"
                >
                  Assign Teacher
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Subject Assignment Modal */}
        {showSubjectAssignmentModal && selectedClass && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Assign Subjects to Teacher for {selectedClass.className}
                </h3>
                <button
                  onClick={() => setShowSubjectAssignmentModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="sr-only">Close</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Teacher
                </label>
                <select
                  value={subjectAssignmentData.teacherId}
                  onChange={async (e) => {
                    const teacherId = parseInt(e.target.value);
                    setSubjectAssignmentData({ ...subjectAssignmentData, teacherId });
                    if (teacherId > 0) {
                      await loadTeacherSubjects(teacherId, selectedClass.id);
                    } else {
                      setTeacherSubjects([]);
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={0}>Choose a teacher...</option>
                  {teachers
                    .filter(teacher => teacher.isActive)
                    .map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.firstName} {teacher.lastName} ({teacher.employeeNumber})
                      </option>
                    ))}
                </select>
              </div>

              {subjectAssignmentData.teacherId > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Available Subjects to Assign */}
                  <div className="border border-gray-200 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-900 mb-3">Available Subjects</h4>
                    <div className="max-h-60 overflow-y-auto space-y-2">
                      {classSubjects.length === 0 ? (
                        <p className="text-sm text-gray-500">No subjects available in this class. Please assign subjects to the class first.</p>
                      ) : (
                        classSubjects.map((subject) => {
                          const isAlreadyAssigned = teacherSubjects.some(ts => ts.subjectId === subject.id);
                          return (
                            <div key={subject.id} className={`flex items-center justify-between p-2 border rounded ${isAlreadyAssigned ? 'bg-gray-100 border-gray-300' : 'border-gray-200'}`}>
                              <span className="text-sm">{subject.subjectName}</span>
                              {isAlreadyAssigned ? (
                                <span className="text-xs text-green-600">✓ Assigned</span>
                              ) : (
                                <button
                                  onClick={async () => {
                                    try {
                                      await apiService.adminAssignSubjectToTeacher(
                                        subjectAssignmentData.teacherId,
                                        subject.id,
                                        selectedClass.id
                                      );
                                      await loadTeacherSubjects(subjectAssignmentData.teacherId, selectedClass.id);
                                    } catch (error) {
                                      console.error('Error assigning subject:', error);
                                      alert('Failed to assign subject');
                                    }
                                  }}
                                  className="px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                                >
                                  Assign
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Currently Assigned Subjects */}
                  <div className="border border-gray-200 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-900 mb-3">Assigned Subjects</h4>
                    <div className="max-h-60 overflow-y-auto space-y-2">
                      {teacherSubjects.length === 0 ? (
                        <p className="text-sm text-gray-500">No subjects assigned yet</p>
                      ) : (
                        teacherSubjects.map((teacherSubject) => (
                          <div key={teacherSubject.id} className="flex items-center justify-between p-2 border border-gray-200 rounded bg-green-50">
                            <span className="text-sm">{teacherSubject.subjectName}</span>
                            <button
                              onClick={() => handleRemoveSubjectFromTeacher(teacherSubject.teacherId, teacherSubject.subjectId)}
                              className="px-2 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700"
                            >
                              Remove
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-3 mt-4">
                <button
                  onClick={() => setShowSubjectAssignmentModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default ClassManagement;
