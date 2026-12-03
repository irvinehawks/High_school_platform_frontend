// Global auth manager to handle authentication state
class AuthManager {
  private static instance: AuthManager;
  private clearAuthCallback: (() => void) | null = null;
  private isRedirecting: boolean = false;

  private constructor() {}

  static getInstance(): AuthManager {
    if (!AuthManager.instance) {
      AuthManager.instance = new AuthManager();
    }
    return AuthManager.instance;
  }

  setClearAuthCallback(callback: () => void) {
    this.clearAuthCallback = callback;
  }

  clearAuth() {
    // Prevent multiple redirects
    if (this.isRedirecting) {
      return;
    }
    
    this.isRedirecting = true;
    
    if (this.clearAuthCallback) {
      this.clearAuthCallback();
    }
    
    // Force page reload to ensure proper redirect and clean state
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }
}

export const authManager = AuthManager.getInstance();




