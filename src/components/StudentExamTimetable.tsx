import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { Exam, ExamTimetable } from '../types';

interface StudentExamTimetableProps {
  studentId: number;
  onClose: () => void;
}

const StudentExamTimetable: React.FC<StudentExamTimetableProps> = ({ studentId, onClose }) => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [timetable, setTimetable] = useState<ExamTimetable[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'timetable'>('timetable');

  useEffect(() => {
    fetchData();
  }, [studentId]);

  const fetchData = async () => {
    try {
      const [examsData, timetableData] = await Promise.all([
        apiService.getMyExamsForStudent(studentId),
        apiService.getExamTimetableForStudent(studentId)
      ]);
      setExams(examsData);
      setTimetable(timetableData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getExamTypeColor = (examType: string) => {
    switch (examType) {
      case 'QUIZ':
        return 'bg-blue-100 text-blue-800';
      case 'MIDTERM':
        return 'bg-yellow-100 text-yellow-800';
      case 'FINAL':
        return 'bg-red-100 text-red-800';
      case 'ASSIGNMENT':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const isUpcoming = (examDate: string) => {
    const today = new Date();
    const exam = new Date(examDate);
    return exam >= today;
  };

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
          <h3 className="text-lg font-medium text-gray-900">Exam Information</h3>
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

        <div className="mb-4 flex justify-center space-x-4">
          <button
            onClick={() => setViewMode('timetable')}
            className={`px-4 py-2 rounded-md text-sm font-medium ${
              viewMode === 'timetable'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Timetable View
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 rounded-md text-sm font-medium ${
              viewMode === 'list'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            List View
          </button>
        </div>

        {viewMode === 'timetable' ? (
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
                    <div key={exam.id} className={`p-3 rounded-lg border-l-4 ${
                      isUpcoming(day.examDate) 
                        ? 'bg-blue-50 border-blue-400' 
                        : 'bg-gray-50 border-gray-400'
                    }`}>
                      <div className="flex justify-between items-start mb-2">
                        <h5 className="text-sm font-medium text-gray-900">{exam.examName}</h5>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getExamTypeColor(exam.examType)}`}>
                          {exam.examType}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 space-y-1">
                        <div><strong>Subject:</strong> {exam.subjectName}</div>
                        <div><strong>Class:</strong> {exam.className}</div>
                        <div><strong>Time:</strong> {exam.startTime} - {exam.endTime}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {timetable.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">No exams scheduled</p>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Exam
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Subject
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Max Marks
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {exams.map((exam) => (
                  <tr key={exam.id} className={isUpcoming(exam.examDate) ? 'bg-blue-50' : 'bg-gray-50'}>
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
                      {exam.subjectName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(exam.examDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {exam.startTime} - {exam.endTime}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getExamTypeColor(exam.examType)}`}>
                        {exam.examType}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {exam.maxMarks}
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
      </div>
    </div>
  );
};

export default StudentExamTimetable;


