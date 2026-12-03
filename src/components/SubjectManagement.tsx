import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { SubjectDto, SchoolClass, ClassSubjectDto } from '../types';
import { BookOpen, Plus, Search, Edit, Trash2, X, Check, RefreshCw, Book, GraduationCap } from 'lucide-react';

interface SubjectManagementProps {
  onClose: () => void;
}

const SubjectManagement: React.FC<SubjectManagementProps> = ({ onClose }) => {
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showClassSubjectModal, setShowClassSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectDto | null>(null);
  const [selectedClass, setSelectedClass] = useState<SchoolClass | null>(null);
  const [classSubjects, setClassSubjects] = useState<ClassSubjectDto[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    subjectName: '',
    subjectCode: '',
    description: '',
    isTypicallyCompulsory: false,
    isActive: true
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [subjectsData, classesData] = await Promise.all([
        apiService.getAllActiveSubjectsOrdered(),
        apiService.getAllClasses()
      ]);
      // Ensure arrays are set properly with defensive checks
      setSubjects(Array.isArray(subjectsData) ? subjectsData : []);
      const safeClasses = Array.isArray(classesData) ? classesData : [];
      // Show all classes - don't filter by isActive, admin should be able to assign to any class
      setClasses(safeClasses);
      console.log('SubjectManagement: Loaded classes:', safeClasses);
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Failed to load data');
      // Set empty arrays on error
      setSubjects([]);
      setClasses([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    try {
      if (editingSubject) {
        await apiService.updateSubject(editingSubject.id, formData);
        setSuccess('Subject updated successfully!');
      } else {
        await apiService.createSubject(formData);
        setSuccess('Subject created successfully!');
      }
      await fetchData();
      resetForm();
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (error: any) {
      console.error('Error saving subject:', error);
      setError(error.response?.data?.error || error.message || 'Failed to save subject');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this subject? This will deactivate it.')) {
      return;
    }
    try {
      await apiService.deleteSubject(id);
      await fetchData();
      setSuccess('Subject deleted successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error deleting subject:', error);
      setError(error.response?.data?.error || error.message || 'Failed to delete subject');
    }
  };

  const handleEdit = (subject: SubjectDto) => {
    setEditingSubject(subject);
    setFormData({
      subjectName: subject.subjectName,
      subjectCode: subject.subjectCode || '',
      description: subject.description || '',
      isTypicallyCompulsory: subject.isTypicallyCompulsory || false,
      isActive: subject.isActive !== undefined ? subject.isActive : true
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      subjectName: '',
      subjectCode: '',
      description: '',
      isTypicallyCompulsory: false,
      isActive: true
    });
    setEditingSubject(null);
    setShowForm(false);
  };

  const handleInitializeZimsec = async () => {
    if (!confirm('This will initialize all ZIMSEC subjects. Continue?')) {
      return;
    }
    try {
      await apiService.initializeZimsecSubjects();
      setSuccess('ZIMSEC subjects initialized successfully!');
      await fetchData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error initializing ZIMSEC subjects:', error);
      setError(error.response?.data?.error || error.message || 'Failed to initialize subjects');
    }
  };

  const handleClassSubjectClick = async (schoolClass: SchoolClass) => {
    setSelectedClass(schoolClass);
    try {
      // Use admin endpoint for consistency with other admin operations
      const subjects = await apiService.adminGetClassSubjects(schoolClass.id);
      setClassSubjects(subjects);
      setShowClassSubjectModal(true);
    } catch (error) {
      console.error('Error loading class subjects:', error);
      setError('Failed to load class subjects');
    }
  };

  const handleAssignSubjectToClass = async (subjectId: number, isCompulsory: boolean) => {
    if (!selectedClass) return;
    
    // Check if subject is already assigned to prevent duplicates
    const isAlreadyAssigned = classSubjects.some(cs => cs.subjectId === subjectId);
    if (isAlreadyAssigned) {
      setError('This subject is already assigned to this class');
      setTimeout(() => setError(null), 3000);
      return;
    }
    
    try {
      // Use admin endpoint for consistency with other admin operations
      await apiService.adminAssignSubjectToClass(selectedClass.id, subjectId, isCompulsory);
      await handleClassSubjectClick(selectedClass);
      setSuccess('Subject assigned to class successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error assigning subject:', error);
      const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to assign subject';
      setError(errorMessage);
      setTimeout(() => setError(null), 5000);
    }
  };

  const handleRemoveSubjectFromClass = async (subjectId: number) => {
    if (!selectedClass) return;
    if (!confirm('Are you sure you want to remove this subject from the class?')) {
      return;
    }
    try {
      // Use admin endpoint for consistency with other admin operations
      await apiService.adminRemoveSubjectFromClass(selectedClass.id, subjectId);
      await handleClassSubjectClick(selectedClass);
      setSuccess('Subject removed from class successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (error: any) {
      console.error('Error removing subject:', error);
      const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to remove subject';
      setError(errorMessage);
      setTimeout(() => setError(null), 5000);
    }
  };

  const filteredSubjects = subjects.filter(subject =>
    subject.subjectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (subject.subjectCode && subject.subjectCode.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
        <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-6xl shadow-lg rounded-md bg-white">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-6xl shadow-lg rounded-md bg-white">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center space-x-3">
            <BookOpen className="h-6 w-6 text-blue-600" />
            <h3 className="text-lg font-medium text-gray-900">Subject Management</h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md text-green-700">
            {success}
          </div>
        )}

        <div className="mb-4 flex justify-between items-center">
          <div className="flex-1 max-w-lg flex items-center space-x-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search subjects..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={handleInitializeZimsec}
              className="bg-purple-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-purple-700 flex items-center space-x-2"
            >
              <GraduationCap className="h-4 w-4" />
              <span>Init ZIMSEC</span>
            </button>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => fetchData()}
              className="bg-gray-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-700 flex items-center space-x-2"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Refresh</span>
            </button>
            <button
              onClick={() => setShowForm(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 flex items-center space-x-2"
            >
              <Plus className="h-4 w-4" />
              <span>Add Subject</span>
            </button>
          </div>
        </div>

        {showForm && (
          <div className="mb-4 p-4 bg-gray-50 rounded-md border border-gray-200">
            <h4 className="text-md font-medium text-gray-900 mb-3">
              {editingSubject ? 'Edit Subject' : 'Add New Subject'}
            </h4>
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subject Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.subjectName}
                    onChange={(e) => setFormData({ ...formData, subjectName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subject Code
                  </label>
                  <input
                    type="text"
                    value={formData.subjectCode}
                    onChange={(e) => setFormData({ ...formData, subjectCode: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={formData.isTypicallyCompulsory}
                      onChange={(e) => setFormData({ ...formData, isTypicallyCompulsory: e.target.checked })}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">Typically Compulsory</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">Active</span>
                  </label>
                </div>
              </div>
              <div className="mt-4 flex justify-end space-x-2">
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
                  {editingSubject ? 'Update' : 'Create'}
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
                  Subject Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Code
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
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
              {filteredSubjects.map((subject) => (
                <tr key={subject.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {subject.subjectName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {subject.subjectCode || '-'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {subject.description ? (subject.description.length > 50 
                      ? subject.description.substring(0, 50) + '...' 
                      : subject.description) : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      subject.isTypicallyCompulsory 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {subject.isTypicallyCompulsory ? 'Compulsory' : 'Elective'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      subject.isActive 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {subject.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => handleEdit(subject)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <Edit className="h-4 w-4 inline" />
                    </button>
                    <button
                      onClick={() => handleDelete(subject.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 className="h-4 w-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Class-Subject Assignment Section */}
        <div className="mt-6 p-4 bg-blue-50 rounded-md border border-blue-200">
          <h4 className="text-md font-medium text-gray-900 mb-3 flex items-center space-x-2">
            <Book className="h-5 w-5 text-blue-600" />
            <span>Assign Subjects to Classes</span>
          </h4>
          {classes.length === 0 ? (
            <p className="text-sm text-gray-600 italic">No classes available. Please create classes first.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {classes.map((schoolClass) => (
                <button
                  key={schoolClass.id}
                  onClick={() => handleClassSubjectClick(schoolClass)}
                  className="p-3 bg-white border-2 border-blue-300 rounded-md text-sm font-medium text-blue-700 hover:bg-blue-100 hover:border-blue-500 transition-colors duration-200 text-center shadow-sm"
                >
                  {schoolClass.className}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Class Subject Modal */}
        {showClassSubjectModal && selectedClass && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
            <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Subjects for {selectedClass.className}
                </h3>
                <button
                  onClick={() => setShowClassSubjectModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Available Subjects to Assign:</h4>
                {subjects.filter(s => !classSubjects.find(cs => cs.subjectId === s.id)).length === 0 ? (
                  <p className="text-sm text-gray-500 italic">All subjects have been assigned to this class.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2">
                    {subjects
                      .filter(s => !classSubjects.find(cs => cs.subjectId === s.id))
                      .map((subject) => (
                        <div key={subject.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md border border-gray-200 hover:bg-gray-100 transition-colors">
                          <span className="text-sm font-medium text-gray-700">{subject.subjectName}</span>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleAssignSubjectToClass(subject.id, true)}
                              className="px-3 py-1.5 bg-green-600 text-white text-xs font-medium rounded hover:bg-green-700 transition-colors shadow-sm"
                            >
                              Compulsory
                            </button>
                            <button
                              onClick={() => handleAssignSubjectToClass(subject.id, false)}
                              className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 transition-colors shadow-sm"
                            >
                              Elective
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Currently Assigned Subjects:</h4>
                {classSubjects.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">No subjects assigned to this class yet.</p>
                ) : (
                  <div className="space-y-2">
                    {classSubjects.map((cs) => (
                      <div key={cs.id} className="flex items-center justify-between p-3 bg-white border-2 border-gray-200 rounded-md hover:border-gray-300 transition-colors">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium text-gray-900">{cs.subjectName}</span>
                          <span className={`px-2 py-1 text-xs font-medium rounded ${
                            cs.isCompulsory 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {cs.isCompulsory ? 'Compulsory' : 'Elective'}
                          </span>
                        </div>
                        <button
                          onClick={() => handleRemoveSubjectFromClass(cs.subjectId)}
                          className="text-red-600 hover:text-red-900 p-1 hover:bg-red-50 rounded transition-colors"
                          title="Remove subject"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubjectManagement;

