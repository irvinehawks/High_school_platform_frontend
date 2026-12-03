export enum Role {
  ADMIN = 'ADMIN',
  TEACHER = 'TEACHER',
  STUDENT = 'STUDENT',
  PARENT = 'PARENT',
  BURSER = 'BURSER',
  CASHIER = 'CASHIER',
  IT_TECHNICIAN = 'IT_TECHNICIAN',
  LIBRARIAN = 'LIBRARIAN',
  SECURITY = 'SECURITY',
  CLEANER = 'CLEANER',
  MAINTENANCE = 'MAINTENANCE',
  RECEPTIONIST = 'RECEPTIONIST',
  ACCOUNTANT = 'ACCOUNTANT',
  HUMAN_RESOURCES = 'HUMAN_RESOURCES'
}

export const STAFF_ROLES: Role[] = [
  Role.BURSER,
  Role.CASHIER,
  Role.IT_TECHNICIAN,
  Role.LIBRARIAN,
  Role.SECURITY,
  Role.CLEANER,
  Role.MAINTENANCE,
  Role.RECEPTIONIST,
  Role.ACCOUNTANT,
  Role.HUMAN_RESOURCES
];

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE'
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface SignupRequest {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role: Role;
}

export interface LoginResponse {
  accessToken: string;
  tokenType?: string;
  id: number;
  username: string;
  email: string;
  role: Role;
}

export interface SignupResponse {
  message: string;
  id: number;
  username: string;
  email: string;
  role: Role;
  firstName: string;
  lastName: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  role: Role;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserDto {
  id?: number;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  role: Role;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  password?: string;
}

export interface StaffDto {
  id?: number;
  staffNumber: string;
  firstName: string;
  lastName: string;
  email?: string;
  phoneNumber?: string;
  role: Role;
  department?: string;
  position?: string;
  employmentDate?: string;
  salary?: number;
  address?: string;
  dateOfBirth?: string;
  gender?: Gender;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  userId?: number;
  qualifications?: string;
  specialization?: string;
  yearsOfExperience?: number;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  notes?: string;
  username?: string;
  password?: string;
}

export interface StudentDto {
  id: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  email?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: Gender;
  address?: string;
  parentName?: string;
  parentPhone?: string;
  parentEmail?: string;
  classId: number;
  className?: string;
  enrollmentDate?: string;
  isActive: boolean;
  username?: string;
  password?: string;
  subjectIds?: number[]; // For student registration with subject enrollment
  studentPin?: string; // PIN for parent linking
}

export interface SchoolClass {
  id: number;
  className: string;
  classLevel: number;
  description?: string;
  capacity: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Subject {
  id: number;
  subjectName: string;
  subjectCode?: string;
  description?: string;
  isTypicallyCompulsory?: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassSubjectDto {
  id: number;
  classId: number;
  className?: string;
  subjectId: number;
  subjectName?: string;
  isCompulsory: boolean;
}

export interface StudentSubjectDto {
  id: number;
  studentId: number;
  studentName?: string;
  studentNumber?: string;
  subjectId: number;
  subjectName?: string;
  subjectCode?: string;
  isActive: boolean;
  enrollmentDate?: string;
}

export interface TeacherSubjectDto {
  id: number;
  teacherId: number;
  teacherName?: string;
  subjectId: number;
  subjectName?: string;
  classId: number;
  className?: string;
  isActive: boolean;
  assignmentDate?: string;
}

export interface SubjectDto {
  id: number;
  subjectName: string;
  subjectCode?: string;
  description?: string;
  isTypicallyCompulsory?: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Teacher {
  id: number;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  username?: string;
  email?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: Gender;
  address?: string;
  qualification?: string;
  specialization?: string;
  hireDate?: string;
  isActive: boolean;
  assignedClasses?: ClassInfo[];
  assignedClassCount?: number;
}

export interface ClassInfo {
  id: number;
  className: string;
  classLevel: number;
  description?: string;
  capacity: number;
  isActive: boolean;
}

export interface Assignment {
  id: number;
  title: string;
  description?: string;
  subjectId: number;
  subjectName: string;
  teacherId: number;
  teacherName: string;
  classId: number;
  className: string;
  dueDate?: string;
  maxMarks?: number;
  filePath?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssignmentSubmission {
  id: number;
  assignmentId: number;
  assignmentTitle: string;
  studentId: number;
  studentName: string;
  studentNumber: string;
  submissionText?: string;
  submissionFilePath?: string;
  submittedAt: string;
  marksObtained?: number;
  feedback?: string;
  isGraded: boolean;
}

export interface Result {
  id: number;
  student: StudentDto;
  exam: Exam;
  marks: number;
  grade: string;
  remarks?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Exam {
  id: number;
  examName: string;
  description?: string;
  subjectId: number;
  subjectName: string;
  teacherId?: number;
  teacherName?: string;
  classId: number;
  className: string;
  examDate: string;
  startTime: string;
  endTime: string;
  maxMarks: number;
  examType: ExamType;
  createdAt: string;
  updatedAt: string;
}

export enum ExamType {
  QUIZ = 'QUIZ',
  MIDTERM = 'MIDTERM',
  FINAL = 'FINAL',
  ASSIGNMENT = 'ASSIGNMENT'
}

export interface Timetable {
  id: number;
  classId: number;
  className: string;
  subjectId: number;
  subjectName: string;
  teacherId: number;
  teacherName: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  room?: string;
  createdAt?: string;
  updatedAt?: string;
}

export enum DayOfWeek {
  MONDAY = 'MONDAY',
  TUESDAY = 'TUESDAY',
  WEDNESDAY = 'WEDNESDAY',
  THURSDAY = 'THURSDAY',
  FRIDAY = 'FRIDAY',
  SATURDAY = 'SATURDAY',
  SUNDAY = 'SUNDAY'
}

export interface ExamTimetable {
  examDate: string;
  exams: ExamTimetableExam[];
}

export interface ExamTimetableExam {
  id: number;
  examName: string;
  subjectName: string;
  className: string;
  startTime: string;
  endTime: string;
  examType: ExamType;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

// New DTOs for class enrollment and teacher assignment
export interface ClassEnrollmentDto {
  studentId: number;
  classId: number;
  studentName?: string;
  className?: string;
  classLevel?: string;
}

export interface TeacherAssignmentDto {
  teacherId: number;
  classId: number;
  teacherName?: string;
  className?: string;
  classLevel?: string;
}

export interface ClassWithDetailsDto {
  id: number;
  className: string;
  classLevel: number;
  description?: string;
  capacity: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  classTeacherId?: number;
  classTeacherName?: string;
  classTeacherEmail?: string;
  studentCount: number;
  students: StudentDto[];
}

export interface TeacherDto {
  id: number;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: Gender;
  address?: string;
  qualification?: string;
  specialization?: string;
  hireDate?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  username?: string;
  password?: string;
}

export interface ParentDto {
  id?: number;
  firstName: string;
  lastName: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
  relationshipType?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  userId?: number;
  username?: string;
  password?: string;
  studentNumbers?: string[];
  students?: Array<{
    id: number;
    studentNumber: string;
    firstName: string;
    lastName: string;
    className?: string;
    relationshipType?: string;
  }>;
}

