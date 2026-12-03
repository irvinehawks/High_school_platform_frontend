import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { ClassWithDetailsDto, StudentDto, TeacherDto, SchoolClass, ParentDto } from '../types';

interface AdminReportsProps {
  onClose: () => void;
}

const AdminReports: React.FC<AdminReportsProps> = ({ onClose }) => {
  const [classes, setClasses] = useState<ClassWithDetailsDto[]>([]);
  const [students, setStudents] = useState<StudentDto[]>([]);
  const [teachers, setTeachers] = useState<TeacherDto[]>([]);
  const [parents, setParents] = useState<ParentDto[]>([]);
  const [classesWithoutTeacher, setClassesWithoutTeacher] = useState<SchoolClass[]>([]);
  const [classesWithTeacher, setClassesWithTeacher] = useState<SchoolClass[]>([]);
  const [assignedTeachers, setAssignedTeachers] = useState<TeacherDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [
        classesData,
        studentsData,
        teachersData,
        classesWithoutTeacherData,
        classesWithTeacherData,
        assignedTeachersData
      ] = await Promise.all([
        apiService.getAllClassesWithDetails(),
        apiService.getAllStudents(),
        apiService.getAllTeachers(),
        apiService.getClassesWithoutTeacher(),
        apiService.getClassesWithTeacher(),
        apiService.getAssignedTeachers()
      ]);
      
      setClasses(classesData);
      setStudents(studentsData);
      setTeachers(teachersData);
      setClassesWithoutTeacher(classesWithoutTeacherData);
      setClassesWithTeacher(classesWithTeacherData);
      setAssignedTeachers(assignedTeachersData);
      await apiService.getAllParents().then(setParents).catch(error => {
        console.error('Error fetching parents:', error);
      });
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTotalEnrolledStudents = () => {
    return students.filter(student => student.className && student.className !== '').length;
  };

  const getUnenrolledStudents = () => {
    return students.filter(student => !student.className || student.className === '').length;
  };

  const getActiveStudents = () => {
    return students.filter(student => student.isActive).length;
  };

  const getActiveTeachers = () => {
    return teachers.filter(teacher => teacher.isActive).length;
  };

  const getTotalParents = () => parents.length;

  const getClassCapacityUtilization = () => {
    const totalCapacity = classes.reduce((sum, cls) => sum + cls.capacity, 0);
    const totalEnrolled = classes.reduce((sum, cls) => sum + cls.studentCount, 0);
    return totalCapacity > 0 ? Math.round((totalEnrolled / totalCapacity) * 100) : 0;
  };

  const getClassesByLevel = () => {
    const levelCounts: { [key: number]: number } = {};
    classes.forEach(cls => {
      levelCounts[cls.classLevel] = (levelCounts[cls.classLevel] || 0) + 1;
    });
    return levelCounts;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm">👥</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Students</dt>
                  <dd className="text-lg font-medium text-gray-900">{students.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm">📚</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Enrolled Students</dt>
                  <dd className="text-lg font-medium text-gray-900">{getTotalEnrolledStudents()}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm">👨‍🏫</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Active Teachers</dt>
                  <dd className="text-lg font-medium text-gray-900">{getActiveTeachers()}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm">🏫</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Classes</dt>
                  <dd className="text-lg font-medium text-gray-900">{classes.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-orange-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm">👨‍👩‍👧</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Parents</dt>
                  <dd className="text-lg font-medium text-gray-900">{getTotalParents()}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Reports */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Enrollment Status */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Enrollment Status</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-green-800">Enrolled Students</p>
                  <p className="text-sm text-green-600">{getTotalEnrolledStudents()} students</p>
                </div>
                <div className="text-2xl font-bold text-green-600">{getTotalEnrolledStudents()}</div>
              </div>
              
              <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-yellow-800">Unenrolled Students</p>
                  <p className="text-sm text-yellow-600">{getUnenrolledStudents()} students</p>
                </div>
                <div className="text-2xl font-bold text-yellow-600">{getUnenrolledStudents()}</div>
              </div>
              
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-blue-800">Active Students</p>
                  <p className="text-sm text-blue-600">{getActiveStudents()} students</p>
                </div>
                <div className="text-2xl font-bold text-blue-600">{getActiveStudents()}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Class Capacity Utilization */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Class Capacity</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-blue-800">Capacity Utilization</p>
                  <p className="text-sm text-blue-600">{getClassCapacityUtilization()}% of total capacity</p>
                </div>
                <div className="text-2xl font-bold text-blue-600">{getClassCapacityUtilization()}%</div>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full" 
                  style={{ width: `${getClassCapacityUtilization()}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Teacher Assignment Status */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Teacher Assignments</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-green-800">Classes with Teachers</p>
                  <p className="text-sm text-green-600">{classesWithTeacher.length} classes</p>
                </div>
                <div className="text-2xl font-bold text-green-600">{classesWithTeacher.length}</div>
              </div>
              
              <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-red-800">Classes without Teachers</p>
                  <p className="text-sm text-red-600">{classesWithoutTeacher.length} classes</p>
                </div>
                <div className="text-2xl font-bold text-red-600">{classesWithoutTeacher.length}</div>
              </div>
              
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-blue-800">Assigned Teachers</p>
                  <p className="text-sm text-blue-600">{assignedTeachers.length} teachers</p>
                </div>
                <div className="text-2xl font-bold text-blue-600">{assignedTeachers.length}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Classes by Level */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Classes by Level</h3>
            <div className="space-y-3">
              {Object.entries(getClassesByLevel()).map(([level, count]) => (
                <div key={level} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-800">Level {level}</p>
                    <p className="text-sm text-gray-600">{count} classes</p>
                  </div>
                  <div className="text-xl font-bold text-gray-600">{count}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Class Details Table */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Class Details</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Class
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Level
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Students
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Capacity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Teacher
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {classes.map((schoolClass) => (
                  <tr key={schoolClass.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {schoolClass.className}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {schoolClass.classLevel}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {schoolClass.studentCount}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {schoolClass.capacity}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {schoolClass.classTeacherName || 'Not assigned'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        schoolClass.isActive 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {schoolClass.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminReports;

