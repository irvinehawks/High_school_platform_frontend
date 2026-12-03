import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';
import { Assignment, AssignmentSubmission } from '../types';

interface StudentAssignmentSubmissionProps {
  studentId?: number;
  onClose: () => void;
}

const StudentAssignmentSubmission: React.FC<StudentAssignmentSubmissionProps> = ({ studentId, onClose }) => {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [showSubmissionForm, setShowSubmissionForm] = useState(false);
  const [showMarksModal, setShowMarksModal] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<AssignmentSubmission | null>(null);
  const [submissionText, setSubmissionText] = useState('');
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);

  const userId = user?.id;
  const actualStudentId = studentId || (user ? undefined : studentId);

  useEffect(() => {
    if (user?.id) {
      fetchData();
    }
  }, [user?.id]);

  const fetchData = async () => {
    if (!userId) return;
    try {
      const [assignmentsData, submissionsData] = await Promise.all([
        apiService.getActiveAssignmentsForStudent(undefined as any, userId),
        apiService.getMySubmissions(undefined as any, userId)
      ]);
      setAssignments(assignmentsData);
      setSubmissions(submissionsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment || !userId) return;

    try {
      await apiService.submitAssignmentWithFile(
        selectedAssignment.id,
        undefined as any,
        userId,
        submissionText,
        submissionFile || undefined
      );
      await fetchData();
      setShowSubmissionForm(false);
      setSelectedAssignment(null);
      setSubmissionText('');
      setSubmissionFile(null);
      alert('Assignment submitted successfully!');
    } catch (error) {
      console.error('Error submitting assignment:', error);
      alert('Failed to submit assignment. Please try again.');
    }
  };

  const handleDownloadFile = async (assignmentId: number, filename?: string) => {
    try {
      const blob = await apiService.downloadAssignmentFile(assignmentId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || `assignment-${assignmentId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading file:', error);
      alert('Failed to download file. Please try again.');
    }
  };

  const handleViewMarks = (submission: AssignmentSubmission) => {
    setSelectedSubmission(submission);
    setShowMarksModal(true);
  };

  const getSubmissionStatus = (assignmentId: number) => {
    const submission = submissions.find(s => s.assignmentId === assignmentId);
    if (!submission) return { status: 'not_submitted', submission: null };
    if (submission.isGraded) return { status: 'graded', submission };
    return { status: 'submitted', submission };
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
          <h3 className="text-lg font-medium text-gray-900">Assignment Submissions</h3>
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

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Assignment
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Subject
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Due Date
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
              {assignments.map((assignment) => {
                const { status, submission } = getSubmissionStatus(assignment.id);
                return (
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
                      {assignment.subjectName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {assignment.dueDate ? new Date(assignment.dueDate).toLocaleDateString() : 'No due date'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {status === 'not_submitted' && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          Not Submitted
                        </span>
                      )}
                      {status === 'submitted' && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          Submitted
                        </span>
                      )}
                      {status === 'graded' && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Graded ({submission?.marksObtained}/{assignment.maxMarks})
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      {assignment.filePath && (
                        <button
                          onClick={() => handleDownloadFile(assignment.id, `${assignment.title}.pdf`)}
                          className="text-blue-600 hover:text-blue-900"
                          title="Download Assignment"
                        >
                          📥 Download
                        </button>
                      )}
                      {status === 'not_submitted' && (
                        <button
                          onClick={() => {
                            setSelectedAssignment(assignment);
                            setShowSubmissionForm(true);
                          }}
                          className="text-green-600 hover:text-green-900"
                          title="Submit Assignment"
                        >
                          📤 Submit
                        </button>
                      )}
                      {status === 'graded' && submission && (
                        <button
                          onClick={() => handleViewMarks(submission)}
                          className="text-purple-600 hover:text-purple-900"
                          title="View Marks and Feedback"
                        >
                          📊 View Marks
                        </button>
                      )}
                      {status === 'submitted' && submission?.submissionFilePath && (
                        <button
                          onClick={() => {
                            // Show submission details
                            setSelectedSubmission(submission);
                            setShowMarksModal(true);
                          }}
                          className="text-blue-600 hover:text-blue-900"
                          title="View Submission Details"
                        >
                          📄 View Submission
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {assignments.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">No active assignments found</p>
          </div>
        )}

        {/* Submission Form Modal */}
        {showSubmissionForm && selectedAssignment && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-60">
            <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-2xl shadow-lg rounded-md bg-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Submit Assignment: {selectedAssignment.title}
                </h3>
                <button
                  onClick={() => {
                    setShowSubmissionForm(false);
                    setSelectedAssignment(null);
                    setSubmissionText('');
                    setSubmissionFile(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="sr-only">Close</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSubmitAssignment} className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-md">
                  <p className="text-sm text-gray-600"><strong>Subject:</strong> {selectedAssignment.subjectName}</p>
                  <p className="text-sm text-gray-600"><strong>Due Date:</strong> {selectedAssignment.dueDate ? new Date(selectedAssignment.dueDate).toLocaleDateString() : 'No due date'}</p>
                  <p className="text-sm text-gray-600"><strong>Max Marks:</strong> {selectedAssignment.maxMarks}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Submission Text (Optional)
                    <span className="ml-2 text-xs text-gray-500 font-normal">- You can provide text feedback or upload a file, or both</span>
                  </label>
                  <textarea
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    rows={6}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter your submission text here (optional)..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload Assignment File (DOCX or PDF)
                    <span className="ml-2 text-xs text-gray-500 font-normal">- Upload your assignment as a document file</span>
                  </label>
                  <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md hover:border-blue-400 transition-colors">
                    <div className="space-y-1 text-center">
                      <svg
                        className="mx-auto h-12 w-12 text-gray-400"
                        stroke="currentColor"
                        fill="none"
                        viewBox="0 0 48 48"
                        aria-hidden="true"
                      >
                        <path
                          d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                          strokeWidth={2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <div className="flex text-sm text-gray-600">
                        <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                          <span>Upload a file</span>
                          <input
                            id="file-upload"
                            name="file-upload"
                            type="file"
                            accept=".pdf,.doc,.docx"
                            onChange={(e) => setSubmissionFile(e.target.files?.[0] || null)}
                            className="sr-only"
                          />
                        </label>
                        <p className="pl-1">or drag and drop</p>
                      </div>
                      <p className="text-xs text-gray-500">PDF, DOC, or DOCX up to 10MB</p>
                    </div>
                  </div>
                  {submissionFile && (
                    <div className="mt-3 flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-md">
                      <div className="flex items-center space-x-2">
                        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-sm font-medium text-green-800">{submissionFile.name}</p>
                        <p className="text-xs text-green-600">({(submissionFile.size / 1024 / 1024).toFixed(2)} MB)</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSubmissionFile(null)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowSubmissionForm(false);
                      setSelectedAssignment(null);
                      setSubmissionText('');
                      setSubmissionFile(null);
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!submissionText && !submissionFile}
                    className={`px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 ${
                      !submissionText && !submissionFile ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    Submit Assignment
                  </button>
                  {!submissionText && !submissionFile && (
                    <p className="text-xs text-red-600 mt-1">Please provide either text or upload a file</p>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Marks and Feedback Modal */}
        {showMarksModal && selectedSubmission && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-60">
            <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-2xl shadow-lg rounded-md bg-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Marks and Feedback</h3>
                <button
                  onClick={() => {
                    setShowMarksModal(false);
                    setSelectedSubmission(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="sr-only">Close</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-md p-4">
                  <h4 className="text-lg font-semibold text-green-900 mb-2">Your Score</h4>
                  <p className="text-2xl font-bold text-green-700">
                    {selectedSubmission.marksObtained} / {assignments.find(a => a.id === selectedSubmission.assignmentId)?.maxMarks || 'N/A'}
                  </p>
                  {selectedSubmission.marksObtained !== undefined && assignments.find(a => a.id === selectedSubmission.assignmentId)?.maxMarks && (
                    <p className="text-sm text-green-600 mt-2">
                      Percentage: {((selectedSubmission.marksObtained / (assignments.find(a => a.id === selectedSubmission.assignmentId)?.maxMarks || 1)) * 100).toFixed(1)}%
                    </p>
                  )}
                </div>

                {selectedSubmission.feedback && (
                  <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                    <h4 className="text-lg font-semibold text-blue-900 mb-2">Teacher's Feedback</h4>
                    <p className="text-sm text-blue-800 whitespace-pre-wrap">{selectedSubmission.feedback}</p>
                  </div>
                )}

                {selectedSubmission.submissionFilePath && (
                  <div className="bg-purple-50 border border-purple-200 rounded-md p-4">
                    <h4 className="text-lg font-semibold text-purple-900 mb-2">Your Submitted File</h4>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-sm text-purple-800">
                          {selectedSubmission.submissionFilePath.split('/').pop() || selectedSubmission.submissionFilePath.split('\\').pop() || 'Submitted file'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-gray-50 rounded-md p-4">
                  <p className="text-sm text-gray-600"><strong>Submitted:</strong> {selectedSubmission.submittedAt ? new Date(selectedSubmission.submittedAt).toLocaleString() : 'N/A'}</p>
                  <p className="text-sm text-gray-600"><strong>Graded:</strong> {selectedSubmission.isGraded ? 'Yes' : 'No'}</p>
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => {
                    setShowMarksModal(false);
                    setSelectedSubmission(null);
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentAssignmentSubmission;


