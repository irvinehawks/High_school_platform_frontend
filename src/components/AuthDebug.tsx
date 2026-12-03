import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api';

const AuthDebug: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [testResult, setTestResult] = useState<string>('');
  const [loginTest, setLoginTest] = useState<string>('');

  const testAuth = async () => {
    try {
      const result = await apiService.testAuth();
      setTestResult(JSON.stringify(result, null, 2));
    } catch (error: any) {
      setTestResult(`Error: ${error.message}`);
    }
  };

  const testLogin = async () => {
    try {
      // Test with admin account first
      const credentials = {
        username: 'admin',
        password: 'admin123'
      };
      
      console.log('Testing login with:', credentials);
      const result = await apiService.login(credentials);
      setLoginTest(JSON.stringify(result, null, 2));
    } catch (error: any) {
      setLoginTest(`Login Error: ${error.message} - Status: ${error.response?.status} - Data: ${JSON.stringify(error.response?.data)}`);
      console.error('Login test error:', error);
    }
  };

  const testStudentUser = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/auth/test-student-login');
      const result = await response.json();
      setLoginTest(`Student User Check: ${JSON.stringify(result, null, 2)}`);
    } catch (error: any) {
      setLoginTest(`Student User Check Error: ${error.message}`);
    }
  };

  const testSpecificUser = async () => {
    const username = prompt('Enter username to check:');
    if (username) {
      try {
        const response = await fetch(`http://localhost:8080/api/auth/test-user-login/${username}`);
        const result = await response.json();
        setLoginTest(`User Check for ${username}: ${JSON.stringify(result, null, 2)}`);
      } catch (error: any) {
        setLoginTest(`User Check Error: ${error.message}`);
      }
    }
  };

  const testDirectLogin = async () => {
    const username = prompt('Enter username:');
    const password = prompt('Enter password:');
    if (username && password) {
      try {
        const response = await fetch('http://localhost:8080/api/auth/test-login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ username, password }),
        });
        const result = await response.json();
        setLoginTest(`Direct Login Test: ${JSON.stringify(result, null, 2)}`);
      } catch (error: any) {
        setLoginTest(`Direct Login Error: ${error.message}`);
      }
    }
  };

  const checkAllUsers = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/auth/check-admin');
      const adminResult = await response.json();
      
      const studentResponse = await fetch('http://localhost:8080/api/auth/test-student-login');
      const studentResult = await studentResponse.json();
      
      setLoginTest(`Admin Check: ${JSON.stringify(adminResult, null, 2)}\n\nStudent Check: ${JSON.stringify(studentResult, null, 2)}`);
    } catch (error: any) {
      setLoginTest(`User Check Error: ${error.message}`);
    }
  };

  const resetPassword = async () => {
    const username = prompt('Enter username to reset password:');
    const newPassword = prompt('Enter new password:');
    if (username && newPassword) {
      try {
        const response = await fetch(`http://localhost:8080/api/auth/reset-password/${username}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ newPassword }),
        });
        const result = await response.json();
        setLoginTest(`Password Reset: ${JSON.stringify(result, null, 2)}`);
      } catch (error: any) {
        setLoginTest(`Password Reset Error: ${error.message}`);
      }
    }
  };

  const checkLocalStorage = () => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    return {
      token: token ? `${token.substring(0, 20)}...` : 'Missing',
      userData: userData ? JSON.parse(userData) : 'Missing'
    };
  };

  const storage = checkLocalStorage();

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', margin: '20px', backgroundColor: '#f9f9f9' }}>
      <h3>Authentication Debug</h3>
      
      <div style={{ marginBottom: '20px' }}>
        <h4>Auth Context State:</h4>
        <p><strong>Loading:</strong> {isLoading ? 'Yes' : 'No'}</p>
        <p><strong>Authenticated:</strong> {isAuthenticated ? 'Yes' : 'No'}</p>
        <p><strong>User:</strong> {user ? user.username : 'None'}</p>
        <p><strong>User Role:</strong> {user ? user.role : 'None'}</p>
        <p><strong>User ID:</strong> {user ? user.id : 'None'}</p>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h4>Local Storage:</h4>
        <p><strong>Token:</strong> {storage.token}</p>
        <p><strong>User Data:</strong> {JSON.stringify(storage.userData, null, 2)}</p>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <button onClick={testAuth} style={{ marginRight: '10px', padding: '10px' }}>
          Test Auth API
        </button>
        <button onClick={testLogin} style={{ marginRight: '10px', padding: '10px' }}>
          Test Login
        </button>
        <button onClick={testStudentUser} style={{ marginRight: '10px', padding: '10px' }}>
          Check Student User
        </button>
        <button onClick={testSpecificUser} style={{ marginRight: '10px', padding: '10px' }}>
          Check Specific User
        </button>
        <button onClick={testDirectLogin} style={{ marginRight: '10px', padding: '10px' }}>
          Test Direct Login
        </button>
        <button onClick={checkAllUsers} style={{ marginRight: '10px', padding: '10px' }}>
          Check All Users
        </button>
        <button onClick={resetPassword} style={{ padding: '10px' }}>
          Reset Password
        </button>
      </div>

      {testResult && (
        <div style={{ marginBottom: '20px' }}>
          <h4>Auth API Test Result:</h4>
          <pre style={{ backgroundColor: '#fff', padding: '10px', border: '1px solid #ddd' }}>
            {testResult}
          </pre>
        </div>
      )}

      {loginTest && (
        <div style={{ marginBottom: '20px' }}>
          <h4>Login Test Result:</h4>
          <pre style={{ backgroundColor: '#fff', padding: '10px', border: '1px solid #ddd' }}>
            {loginTest}
          </pre>
        </div>
      )}
    </div>
  );
};

export default AuthDebug;