import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { LoginRequest, LoginResponse, SignupRequest, SignupResponse, StudentDto, SchoolClass, Assignment, AssignmentSubmission, Result, Timetable, User, UserDto, Teacher, Exam, ExamTimetable, ClassEnrollmentDto, TeacherAssignmentDto, ClassWithDetailsDto, TeacherDto, Role, SubjectDto, Subject, ClassSubjectDto, StudentSubjectDto, TeacherSubjectDto, ParentDto } from '../types';
import { authManager } from '../utils/authManager';

const API_BASE_URL = 'http://localhost:8080/api';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle auth errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Use auth manager to clear authentication state
          authManager.clearAuth();
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    try {
      const response: AxiosResponse<LoginResponse> = await this.api.post('/auth/signin', credentials);
      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  async signup(userData: SignupRequest): Promise<SignupResponse> {
    const response: AxiosResponse<SignupResponse> = await this.api.post('/auth/signup', userData);
    return response.data;
  }

  async testAuth(): Promise<any> {
    const response: AxiosResponse<any> = await this.api.get('/auth/test');
    return response.data;
  }

  // Student endpoints
  async getStudentProfile(id: number, userId?: number): Promise<StudentDto> {
    // If userId is provided, use the by-user endpoint, otherwise use the id endpoint
    if (userId !== undefined && userId !== null) {
      const response: AxiosResponse<StudentDto> = await this.api.get(`/student/profile/by-user`, {
        params: { userId }
      });
      return response.data;
    }
    const response: AxiosResponse<StudentDto> = await this.api.get(`/student/profile/${id}`, {
      params: userId ? { userId } : {}
    });
    return response.data;
  }

  async getAssignmentsByClass(classId: number): Promise<Assignment[]> {
    const response: AxiosResponse<Assignment[]> = await this.api.get(`/student/assignments/class/${classId}`);
    return response.data;
  }

  async submitAssignment(assignmentId: number, studentId: number, submissionText?: string, filePath?: string): Promise<AssignmentSubmission> {
    const response: AxiosResponse<AssignmentSubmission> = await this.api.post(`/student/assignments/${assignmentId}/submit`, null, {
      params: { studentId, submissionText, filePath }
    });
    return response.data;
  }

  async getStudentResults(studentId?: number, userId?: number): Promise<Result[]> {
    // If userId is provided, use the query parameter endpoint
    if (userId !== undefined && userId !== null) {
      const response: AxiosResponse<Result[]> = await this.api.get(`/student/results`, {
        params: { userId }
      });
      return response.data;
    }
    // Otherwise use the path parameter endpoint
    if (studentId !== undefined && studentId !== null) {
      const response: AxiosResponse<Result[]> = await this.api.get(`/student/results/${studentId}`);
      return response.data;
    }
    // If neither is provided, return empty array
    return Promise.resolve([]);
  }

  async getTimetableByClass(classId: number): Promise<Timetable[]> {
    const response: AxiosResponse<Timetable[]> = await this.api.get(`/student/timetable/class/${classId}`);
    return response.data;
  }

  async getMyTimetableForStudent(studentId?: number, userId?: number): Promise<Timetable[]> {
    const params: any = {};
    // Only add userId if provided and studentId is not provided or is 0/null
    if ((studentId === undefined || studentId === null || studentId === 0) && userId !== undefined && userId !== null) {
      params.userId = userId;
    } else if (studentId !== undefined && studentId !== null && studentId !== 0) {
      params.studentId = studentId;
    } else if (userId !== undefined && userId !== null) {
      // Fallback to userId if studentId is invalid
      params.userId = userId;
    }
    const response: AxiosResponse<Timetable[]> = await this.api.get('/student/timetable', {
      params
    });
    return response.data;
  }

  // Teacher endpoints
  async getAllAssignments(): Promise<Assignment[]> {
    const response: AxiosResponse<Assignment[]> = await this.api.get('/teacher/assignments');
    return response.data;
  }

  async getAssignmentsByClassForTeacher(classId: number): Promise<Assignment[]> {
    const response: AxiosResponse<Assignment[]> = await this.api.get(`/teacher/assignments/class/${classId}`);
    return response.data;
  }

  async createAssignment(assignment: Partial<Assignment>): Promise<Assignment> {
    const response: AxiosResponse<Assignment> = await this.api.post('/teacher/assignments', assignment);
    return response.data;
  }

  async updateAssignment(id: number, assignment: Partial<Assignment>): Promise<Assignment> {
    const response: AxiosResponse<Assignment> = await this.api.put(`/teacher/assignments/${id}`, assignment);
    return response.data;
  }

  async deleteAssignment(id: number): Promise<void> {
    await this.api.delete(`/teacher/assignments/${id}`);
  }

  async getAssignmentSubmissions(assignmentId: number): Promise<AssignmentSubmission[]> {
    const response: AxiosResponse<AssignmentSubmission[]> = await this.api.get(`/teacher/assignments/${assignmentId}/submissions`);
    return response.data;
  }

  async gradeSubmission(submissionId: number, marks: number, feedback?: string): Promise<AssignmentSubmission> {
    const response: AxiosResponse<AssignmentSubmission> = await this.api.post(`/teacher/submissions/${submissionId}/grade`, null, {
      params: { marks, feedback }
    });
    return response.data;
  }

  async getResultsByExam(examId: number): Promise<Result[]> {
    const response: AxiosResponse<Result[]> = await this.api.get(`/teacher/results/exam/${examId}`);
    return response.data;
  }

  async createResult(result: Partial<Result>): Promise<Result> {
    const response: AxiosResponse<Result> = await this.api.post('/teacher/results', result);
    return response.data;
  }

  async updateResult(id: number, result: Partial<Result>): Promise<Result> {
    const response: AxiosResponse<Result> = await this.api.put(`/teacher/results/${id}`, result);
    return response.data;
  }

  async deleteResult(id: number): Promise<void> {
    await this.api.delete(`/teacher/results/${id}`);
  }

  // Admin endpoints
  async getAllStudents(): Promise<StudentDto[]> {
    try {
      const response: AxiosResponse<StudentDto[]> = await this.api.get('/admin/students');
      // Ensure we always return an array
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      console.error('Error fetching students:', error);
      return [];
    }
  }

  async getStudentById(id: number): Promise<StudentDto> {
    const response: AxiosResponse<StudentDto> = await this.api.get(`/admin/students/${id}`);
    return response.data;
  }

  async createStudent(student: Partial<StudentDto>): Promise<StudentDto> {
    const response: AxiosResponse<StudentDto> = await this.api.post('/admin/students', student);
    return response.data;
  }

  async updateStudent(id: number, student: Partial<StudentDto>): Promise<StudentDto> {
    const response: AxiosResponse<StudentDto> = await this.api.put(`/admin/students/${id}`, student);
    return response.data;
  }

  async deleteStudent(id: number): Promise<void> {
    await this.api.delete(`/admin/students/${id}`);
  }

  async searchStudents(name: string): Promise<StudentDto[]> {
    const response: AxiosResponse<StudentDto[]> = await this.api.get('/admin/students/search', {
      params: { name }
    });
    return response.data;
  }

  async getAllClasses(): Promise<SchoolClass[]> {
    try {
      console.log('API - getAllClasses: Making request to /admin/classes');
      const token = localStorage.getItem('token');
      console.log('API - getAllClasses: Token present:', !!token);
      
      const response: AxiosResponse<SchoolClass[]> = await this.api.get('/admin/classes');
      console.log('API - getAllClasses: Response status:', response.status);
      console.log('API - getAllClasses: Response data:', response.data);
      console.log('API - getAllClasses: Response data type:', typeof response.data);
      console.log('API - getAllClasses: Is array?', Array.isArray(response.data));
      
      // Ensure we always return an array
      let result: SchoolClass[] = [];
      if (Array.isArray(response.data)) {
        result = response.data;
      } else if (response.data && typeof response.data === 'object') {
        // Sometimes backend returns wrapped in data property
        const data = (response.data as any).data || response.data;
        result = Array.isArray(data) ? data : [];
      }
      
      // Filter out any null/undefined values and ensure all classes have required fields
      result = result.filter(cls => cls != null && cls.id != null);
      
      console.log('API - getAllClasses: Returning result:', result);
      console.log('API - getAllClasses: Result length:', result.length);
      console.log('API - getAllClasses: Result details:', result.map(c => ({ id: c.id, name: c.className, active: c.isActive })));
      return result;
    } catch (error: any) {
      console.error('API - getAllClasses: Error occurred:', error);
      console.error('API - getAllClasses: Error response:', error.response);
      console.error('API - getAllClasses: Error status:', error.response?.status);
      console.error('API - getAllClasses: Error data:', error.response?.data);
      console.error('API - getAllClasses: Error message:', error.message);
      
      // Return empty array on error to prevent UI crashes
      return [];
    }
  }

  async getClassById(id: number): Promise<SchoolClass> {
    const response: AxiosResponse<SchoolClass> = await this.api.get(`/admin/classes/${id}`);
    return response.data;
  }

  async createClass(schoolClass: Partial<SchoolClass>): Promise<SchoolClass> {
    const response: AxiosResponse<SchoolClass> = await this.api.post('/admin/classes', schoolClass);
    return response.data;
  }

  async updateClass(id: number, schoolClass: Partial<SchoolClass>): Promise<SchoolClass> {
    const response: AxiosResponse<SchoolClass> = await this.api.put(`/admin/classes/${id}`, schoolClass);
    return response.data;
  }

  async deleteClass(id: number): Promise<void> {
    await this.api.delete(`/admin/classes/${id}`);
  }

  async getClassesByLevel(level: number): Promise<SchoolClass[]> {
    const response: AxiosResponse<SchoolClass[]> = await this.api.get(`/admin/classes/level/${level}`);
    return response.data;
  }

  // (removed duplicate older User management methods)

  // Teacher Management
  async getAllTeachers(): Promise<TeacherDto[]> {
    const response: AxiosResponse<TeacherDto[]> = await this.api.get('/admin/teachers');
    return response.data;
  }

  async getTeacherById(id: number): Promise<Teacher> {
    const response: AxiosResponse<Teacher> = await this.api.get(`/admin/teachers/${id}`);
    return response.data;
  }

  async createTeacher(teacher: Partial<Teacher>): Promise<Teacher> {
    const response: AxiosResponse<Teacher> = await this.api.post('/admin/teachers', teacher);
    return response.data;
  }

  async updateTeacher(id: number, teacher: Partial<Teacher>): Promise<Teacher> {
    const response: AxiosResponse<Teacher> = await this.api.put(`/admin/teachers/${id}`, teacher);
    return response.data;
  }

  async deleteTeacher(id: number): Promise<void> {
    await this.api.delete(`/admin/teachers/${id}`);
  }

  async searchTeachers(name: string): Promise<Teacher[]> {
    const response: AxiosResponse<Teacher[]> = await this.api.get('/admin/teachers/search', {
      params: { name }
    });
    return response.data;
  }

  async getActiveTeachers(): Promise<Teacher[]> {
    const response: AxiosResponse<Teacher[]> = await this.api.get('/admin/teachers/active');
    return response.data;
  }

  async getTeachersWithClasses(): Promise<Teacher[]> {
    const response: AxiosResponse<Teacher[]> = await this.api.get('/admin/teachers/with-classes');
    return response.data;
  }

  async getTeacherWithClasses(id: number): Promise<Teacher> {
    const response: AxiosResponse<Teacher> = await this.api.get(`/admin/teachers/${id}/with-classes`);
    return response.data;
  }

  // Teacher Assignment Management
  async getMyAssignments(teacherId: number, userId?: number): Promise<Assignment[]> {
    const response: AxiosResponse<Assignment[]> = await this.api.get('/teacher/assignments', {
      params: userId ? { userId } : { teacherId }
    });
    return response.data;
  }

  async uploadAssignmentFile(assignmentId: number, file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    
    const response: AxiosResponse<string> = await this.api.post(`/teacher/assignments/${assignmentId}/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  // Teacher Class Management
  async getMyClasses(teacherId: number, userId?: number): Promise<SchoolClass[]> {
    const response: AxiosResponse<SchoolClass[]> = await this.api.get('/teacher/classes', {
      params: userId ? { userId } : { teacherId }
    });
    return response.data;
  }

  // Teacher Student Management
  async getMyStudents(teacherId: number, userId?: number): Promise<StudentDto[]> {
    const response: AxiosResponse<StudentDto[]> = await this.api.get('/teacher/students', {
      params: userId ? { userId } : { teacherId }
    });
    return response.data;
  }

  // Teacher Subject Management
  async getAllSubjects(): Promise<Subject[]> {
    const response: AxiosResponse<Subject[]> = await this.api.get('/teacher/subjects');
    return response.data;
  }

  async getSubjectsForClass(classId: number, teacherId?: number, userId?: number): Promise<SubjectDto[]> {
    const response: AxiosResponse<SubjectDto[]> = await this.api.get(`/teacher/subjects/class/${classId}`, {
      params: userId ? { userId } : teacherId ? { teacherId } : {}
    });
    return response.data;
  }

  // Teacher Timetable Management
  async getMyTimetables(teacherId: number, userId?: number): Promise<Timetable[]> {
    const response: AxiosResponse<Timetable[]> = await this.api.get('/teacher/timetables', {
      params: userId ? { userId } : { teacherId }
    });
    return response.data;
  }

  async createTimetable(timetable: Partial<Timetable>): Promise<Timetable> {
    const response: AxiosResponse<Timetable> = await this.api.post('/teacher/timetables', timetable);
    return response.data;
  }

  async updateTimetable(id: number, timetable: Partial<Timetable>): Promise<Timetable> {
    const response: AxiosResponse<Timetable> = await this.api.put(`/teacher/timetables/${id}`, timetable);
    return response.data;
  }

  async deleteTimetable(id: number): Promise<void> {
    await this.api.delete(`/teacher/timetables/${id}`);
  }

  // Teacher Exam Management
  async getMyExams(teacherId: number, userId?: number): Promise<Exam[]> {
    const response: AxiosResponse<Exam[]> = await this.api.get('/teacher/exams', {
      params: userId ? { userId } : { teacherId }
    });
    return response.data;
  }

  async createExam(exam: Partial<Exam>): Promise<Exam> {
    const response: AxiosResponse<Exam> = await this.api.post('/teacher/exams', exam);
    return response.data;
  }

  async updateExam(id: number, exam: Partial<Exam>): Promise<Exam> {
    const response: AxiosResponse<Exam> = await this.api.put(`/teacher/exams/${id}`, exam);
    return response.data;
  }

  async deleteExam(id: number): Promise<void> {
    await this.api.delete(`/teacher/exams/${id}`);
  }

  async getExamTimetable(): Promise<ExamTimetable[]> {
    const response: AxiosResponse<ExamTimetable[]> = await this.api.get('/teacher/exams/timetable');
    return response.data;
  }

  // Student Assignment Management
  async getMyAssignmentsForStudent(studentId?: number, userId?: number): Promise<Assignment[]> {
    const params: any = {};
    // Only add userId if provided and studentId is not provided or is 0/null
    if ((studentId === undefined || studentId === null || studentId === 0) && userId !== undefined && userId !== null) {
      params.userId = userId;
    } else if (studentId !== undefined && studentId !== null && studentId !== 0) {
      params.studentId = studentId;
    } else if (userId !== undefined && userId !== null) {
      // Fallback to userId if studentId is invalid
      params.userId = userId;
    }
    const response: AxiosResponse<Assignment[]> = await this.api.get('/student/assignments', {
      params
    });
    return response.data;
  }

  async getActiveAssignmentsForStudent(studentId?: number, userId?: number): Promise<Assignment[]> {
    const params: any = {};
    // Only add userId if provided and studentId is not provided or is 0/null
    if ((studentId === undefined || studentId === null || studentId === 0) && userId !== undefined && userId !== null) {
      params.userId = userId;
    } else if (studentId !== undefined && studentId !== null && studentId !== 0) {
      params.studentId = studentId;
    } else if (userId !== undefined && userId !== null) {
      // Fallback to userId if studentId is invalid
      params.userId = userId;
    }
    const response: AxiosResponse<Assignment[]> = await this.api.get('/student/assignments/active', {
      params
    });
    return response.data;
  }

  async submitAssignmentWithFile(assignmentId: number, studentId?: number, userId?: number, submissionText?: string, file?: File): Promise<AssignmentSubmission> {
    const formData = new FormData();
    if (submissionText) formData.append('submissionText', submissionText);
    if (file) formData.append('file', file);
    // Only add userId if provided and studentId is not provided or is 0/null
    if ((studentId === undefined || studentId === null || studentId === 0) && userId !== undefined && userId !== null) {
      formData.append('userId', userId.toString());
    } else if (studentId !== undefined && studentId !== null && studentId !== 0) {
      formData.append('studentId', studentId.toString());
    } else if (userId !== undefined && userId !== null) {
      // Fallback to userId if studentId is invalid
      formData.append('userId', userId.toString());
    }

    const response: AxiosResponse<AssignmentSubmission> = await this.api.post(`/student/assignments/${assignmentId}/submit`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  async getMySubmissions(studentId?: number, userId?: number): Promise<AssignmentSubmission[]> {
    const params: any = {};
    // Only add userId if provided and studentId is not provided or is 0/null
    if ((studentId === undefined || studentId === null || studentId === 0) && userId !== undefined && userId !== null) {
      params.userId = userId;
    } else if (studentId !== undefined && studentId !== null && studentId !== 0) {
      params.studentId = studentId;
    } else if (userId !== undefined && userId !== null) {
      // Fallback to userId if studentId is invalid
      params.userId = userId;
    }
    const response: AxiosResponse<AssignmentSubmission[]> = await this.api.get('/student/submissions', {
      params
    });
    return response.data;
  }

  async downloadAssignmentFile(assignmentId: number): Promise<Blob> {
    const response: AxiosResponse<Blob> = await this.api.get(`/student/assignments/${assignmentId}/download`, {
      responseType: 'blob'
    });
    return response.data;
  }

  // Student Exam Management
  async getMyExamsForStudent(studentId?: number, userId?: number): Promise<Exam[]> {
    const params: any = {};
    // Only add userId if provided and studentId is not provided or is 0/null
    if ((studentId === undefined || studentId === null || studentId === 0) && userId !== undefined && userId !== null) {
      params.userId = userId;
    } else if (studentId !== undefined && studentId !== null && studentId !== 0) {
      params.studentId = studentId;
    } else if (userId !== undefined && userId !== null) {
      // Fallback to userId if studentId is invalid
      params.userId = userId;
    }
    const response: AxiosResponse<Exam[]> = await this.api.get('/student/exams', {
      params
    });
    return response.data;
  }

  async getExamTimetableForStudent(studentId?: number, userId?: number): Promise<ExamTimetable[]> {
    const params: any = {};
    // Only add userId if provided and studentId is not provided or is 0/null
    if ((studentId === undefined || studentId === null || studentId === 0) && userId !== undefined && userId !== null) {
      params.userId = userId;
    } else if (studentId !== undefined && studentId !== null && studentId !== 0) {
      params.studentId = studentId;
    } else if (userId !== undefined && userId !== null) {
      // Fallback to userId if studentId is invalid
      params.userId = userId;
    }
    const response: AxiosResponse<ExamTimetable[]> = await this.api.get('/student/exams/timetable', {
      params
    });
    return response.data;
  }

  // Class Enrollment Management
  async enrollStudentInClass(enrollment: ClassEnrollmentDto): Promise<ClassEnrollmentDto> {
    const response: AxiosResponse<ClassEnrollmentDto> = await this.api.post('/admin/classes/enroll', enrollment);
    return response.data;
  }

  async removeStudentFromClass(classId: number, studentId: number): Promise<void> {
    await this.api.delete(`/admin/classes/${classId}/students/${studentId}`);
  }
  
  // Class Advancement
  async advanceStudentToNextLevel(studentId: number): Promise<ClassEnrollmentDto> {
    const response: AxiosResponse<ClassEnrollmentDto> = await this.api.post(`/admin/students/${studentId}/advance-to-next-level`);
    return response.data;
  }
  
  async advanceStudentToSpecificClass(studentId: number, classId: number): Promise<ClassEnrollmentDto> {
    const response: AxiosResponse<ClassEnrollmentDto> = await this.api.post(`/admin/students/${studentId}/advance-to-class/${classId}`);
    return response.data;
  }

  // Teacher Assignment Management
  async assignTeacherToClass(assignment: TeacherAssignmentDto): Promise<TeacherAssignmentDto> {
    const response: AxiosResponse<TeacherAssignmentDto> = await this.api.post('/admin/classes/assign-teacher', assignment);
    return response.data;
  }

  async removeTeacherFromClass(classId: number): Promise<void> {
    await this.api.delete(`/admin/classes/${classId}/teacher`);
  }

  // Enhanced Class Management
  async getAllClassesWithDetails(): Promise<ClassWithDetailsDto[]> {
    const response: AxiosResponse<ClassWithDetailsDto[]> = await this.api.get('/admin/classes/with-details');
    return response.data;
  }

  async getClassWithDetails(classId: number): Promise<ClassWithDetailsDto> {
    const response: AxiosResponse<ClassWithDetailsDto> = await this.api.get(`/admin/classes/${classId}/with-details`);
    return response.data;
  }

  async getClassesWithoutTeacher(): Promise<SchoolClass[]> {
    const response: AxiosResponse<SchoolClass[]> = await this.api.get('/admin/classes/without-teacher');
    return response.data;
  }

  async getClassesWithTeacher(): Promise<SchoolClass[]> {
    const response: AxiosResponse<SchoolClass[]> = await this.api.get('/admin/classes/with-teacher');
    return response.data;
  }

  async getAssignedTeachers(): Promise<TeacherDto[]> {
    const response: AxiosResponse<TeacherDto[]> = await this.api.get('/admin/teachers/assigned');
    return response.data;
  }

  // User Management
  async getAllUsers(): Promise<UserDto[]> {
    const response: AxiosResponse<UserDto[]> = await this.api.get('/admin/users');
    return response.data;
  }

  async getUserById(id: number): Promise<UserDto> {
    const response: AxiosResponse<UserDto> = await this.api.get(`/admin/users/${id}`);
    return response.data;
  }

  async getUserByUsername(username: string): Promise<UserDto> {
    const response: AxiosResponse<UserDto> = await this.api.get(`/admin/users/username/${username}`);
    return response.data;
  }

  async getUsersByRole(role: Role): Promise<UserDto[]> {
    const response: AxiosResponse<UserDto[]> = await this.api.get(`/admin/users/role/${role}`);
    return response.data;
  }

  async getActiveUsers(): Promise<UserDto[]> {
    const response: AxiosResponse<UserDto[]> = await this.api.get('/admin/users/active');
    return response.data;
  }

  async searchUsers(searchTerm: string): Promise<UserDto[]> {
    const response: AxiosResponse<UserDto[]> = await this.api.get(`/admin/users/search?searchTerm=${searchTerm}`);
    return response.data;
  }

  async createUser(user: UserDto): Promise<UserDto> {
    const response: AxiosResponse<UserDto> = await this.api.post('/admin/users', user);
    return response.data;
  }

  async updateUser(id: number, user: UserDto): Promise<UserDto> {
    const response: AxiosResponse<UserDto> = await this.api.put(`/admin/users/${id}`, user);
    return response.data;
  }

  async updateUserPassword(id: number, newPassword: string): Promise<UserDto> {
    const response: AxiosResponse<UserDto> = await this.api.put(`/admin/users/${id}/password?newPassword=${newPassword}`);
    return response.data;
  }

  async updateUserStatus(id: number, isActive: boolean): Promise<UserDto> {
    const response: AxiosResponse<UserDto> = await this.api.put(`/admin/users/${id}/status?isActive=${isActive}`);
    return response.data;
  }

  async resetUserPassword(id: number, newPassword: string): Promise<UserDto> {
    const response: AxiosResponse<UserDto> = await this.api.put(`/admin/users/${id}/reset-password?newPassword=${newPassword}`);
    return response.data;
  }

  async deleteUser(id: number): Promise<void> {
    await this.api.delete(`/admin/users/${id}`);
  }


  // Subject Management
  async initializeZimsecSubjects(): Promise<void> {
    await this.api.post('/admin/subjects/initialize-zimsec');
  }

  async getAllSubjects(): Promise<SubjectDto[]> {
    const response: AxiosResponse<SubjectDto[]> = await this.api.get('/subjects');
    return response.data;
  }

  async getActiveSubjects(): Promise<SubjectDto[]> {
    const response: AxiosResponse<SubjectDto[]> = await this.api.get('/subjects/active');
    return response.data;
  }

  async getAllActiveSubjectsOrdered(): Promise<SubjectDto[]> {
    try {
      const response: AxiosResponse<SubjectDto[]> = await this.api.get('/subjects/active/ordered');
      // Ensure we always return an array
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      console.error('Error fetching subjects:', error);
      return [];
    }
  }

  async getSubjectById(id: number): Promise<SubjectDto> {
    const response: AxiosResponse<SubjectDto> = await this.api.get(`/subjects/${id}`);
    return response.data;
  }

  async createSubject(subject: SubjectDto): Promise<SubjectDto> {
    const response: AxiosResponse<SubjectDto> = await this.api.post('/subjects', subject);
    return response.data;
  }

  async updateSubject(id: number, subject: SubjectDto): Promise<SubjectDto> {
    const response: AxiosResponse<SubjectDto> = await this.api.put(`/subjects/${id}`, subject);
    return response.data;
  }

  async deleteSubject(id: number): Promise<void> {
    await this.api.delete(`/subjects/${id}`);
  }

  async searchSubjects(name: string): Promise<SubjectDto[]> {
    const response: AxiosResponse<SubjectDto[]> = await this.api.get(`/subjects/search?name=${name}`);
    return response.data;
  }

  // Class-Subject Management
  async getClassSubjects(classId: number): Promise<ClassSubjectDto[]> {
    const response: AxiosResponse<ClassSubjectDto[]> = await this.api.get(`/subjects/class/${classId}`);
    return response.data;
  }

  async getCompulsorySubjectsForClass(classId: number): Promise<SubjectDto[]> {
    const response: AxiosResponse<SubjectDto[]> = await this.api.get(`/subjects/class/${classId}/compulsory`);
    return response.data;
  }

  async getElectiveSubjectsForClass(classId: number): Promise<SubjectDto[]> {
    const response: AxiosResponse<SubjectDto[]> = await this.api.get(`/subjects/class/${classId}/elective`);
    return response.data;
  }

  async assignSubjectToClass(classId: number, subjectId: number, isCompulsory: boolean = true): Promise<ClassSubjectDto> {
    const response: AxiosResponse<ClassSubjectDto> = await this.api.post(`/subjects/class/${classId}/subject/${subjectId}?isCompulsory=${isCompulsory}`);
    return response.data;
  }

  async removeSubjectFromClass(classId: number, subjectId: number): Promise<void> {
    await this.api.delete(`/subjects/class/${classId}/subject/${subjectId}`);
  }

  // Student-Subject Management
  async getStudentSubjects(studentId: number): Promise<StudentSubjectDto[]> {
    const response: AxiosResponse<StudentSubjectDto[]> = await this.api.get(`/subjects/student/${studentId}`);
    return response.data;
  }

  async enrollStudentInSubjects(studentId: number, subjectIds: number[]): Promise<void> {
    await this.api.post(`/subjects/student/${studentId}/enroll`, subjectIds);
  }

  // Teacher-Subject Management
  async getTeacherSubjects(teacherId: number): Promise<TeacherSubjectDto[]> {
    const response: AxiosResponse<TeacherSubjectDto[]> = await this.api.get(`/subjects/teacher/${teacherId}`);
    return response.data;
  }

  async getTeacherSubjectsByClass(classId: number): Promise<TeacherSubjectDto[]> {
    const response: AxiosResponse<TeacherSubjectDto[]> = await this.api.get(`/subjects/class/${classId}/teachers`);
    return response.data;
  }

  async removeStudentFromSubject(studentId: number, subjectId: number): Promise<void> {
    await this.api.delete(`/subjects/student/${studentId}/subject/${subjectId}`);
  }

  // Teacher-Subject Management
  async getTeacherSubjects(teacherId: number): Promise<TeacherSubjectDto[]> {
    const response: AxiosResponse<TeacherSubjectDto[]> = await this.api.get(`/subjects/teacher/${teacherId}`);
    return response.data;
  }

  async getSubjectsForTeacherAndClass(teacherId: number, classId: number): Promise<SubjectDto[]> {
    const response: AxiosResponse<SubjectDto[]> = await this.api.get(`/subjects/teacher/${teacherId}/class/${classId}`);
    return response.data;
  }

  async assignSubjectToTeacher(teacherId: number, subjectId: number, classId: number): Promise<TeacherSubjectDto> {
    const response: AxiosResponse<TeacherSubjectDto> = await this.api.post(`/subjects/teacher/${teacherId}/subject/${subjectId}/class/${classId}`);
    return response.data;
  }

  async removeSubjectFromTeacher(teacherId: number, subjectId: number, classId: number): Promise<void> {
    await this.api.delete(`/subjects/teacher/${teacherId}/subject/${subjectId}/class/${classId}`);
  }

  // Admin shortcuts for class-subject management
  async adminAssignSubjectToClass(classId: number, subjectId: number, isCompulsory: boolean = true): Promise<ClassSubjectDto> {
    const response: AxiosResponse<ClassSubjectDto> = await this.api.post(`/admin/classes/${classId}/subjects/${subjectId}?isCompulsory=${isCompulsory}`);
    return response.data;
  }

  async adminRemoveSubjectFromClass(classId: number, subjectId: number): Promise<void> {
    await this.api.delete(`/admin/classes/${classId}/subjects/${subjectId}`);
  }

  async adminGetClassSubjects(classId: number): Promise<ClassSubjectDto[]> {
    const response: AxiosResponse<ClassSubjectDto[]> = await this.api.get(`/admin/classes/${classId}/subjects`);
    return response.data;
  }

  // Admin shortcuts for teacher-subject management
  async adminAssignSubjectToTeacher(teacherId: number, subjectId: number, classId: number): Promise<TeacherSubjectDto> {
    const response: AxiosResponse<TeacherSubjectDto> = await this.api.post(`/admin/teachers/${teacherId}/subjects/${subjectId}/classes/${classId}`);
    return response.data;
  }

  async adminRemoveSubjectFromTeacher(teacherId: number, subjectId: number, classId: number): Promise<void> {
    await this.api.delete(`/admin/teachers/${teacherId}/subjects/${subjectId}/classes/${classId}`);
  }

  async adminGetTeacherSubjects(teacherId: number): Promise<TeacherSubjectDto[]> {
    const response: AxiosResponse<TeacherSubjectDto[]> = await this.api.get(`/admin/teachers/${teacherId}/subjects`);
    return response.data;
  }

  // Parent Management (Admin)
  async getAllParents(): Promise<ParentDto[]> {
    const response: AxiosResponse<ParentDto[]> = await this.api.get('/admin/parents');
    return response.data;
  }

  async getParentById(id: number): Promise<ParentDto> {
    const response: AxiosResponse<ParentDto> = await this.api.get(`/admin/parents/${id}`);
    return response.data;
  }

  async createParent(parent: ParentDto): Promise<ParentDto> {
    const response: AxiosResponse<ParentDto> = await this.api.post('/admin/parents', parent);
    return response.data;
  }

  async updateParent(id: number, parent: Partial<ParentDto>): Promise<ParentDto> {
    const response: AxiosResponse<ParentDto> = await this.api.put(`/admin/parents/${id}`, parent);
    return response.data;
  }

  async updateParentStatus(id: number, isActive: boolean): Promise<ParentDto> {
    const response: AxiosResponse<ParentDto> = await this.api.put(`/admin/parents/${id}/status?isActive=${isActive}`);
    return response.data;
  }

  async deleteParent(id: number): Promise<void> {
    await this.api.delete(`/admin/parents/${id}`);
  }
}

export const apiService = new ApiService();

