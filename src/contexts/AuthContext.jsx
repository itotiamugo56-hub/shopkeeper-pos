import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      const savedUser = localStorage.getItem('pos_user');
      if (savedUser) {
        try {
          const userData = JSON.parse(savedUser);
          // Verify session still valid
          if (typeof window.electronAPI !== 'undefined') {
            const health = await window.electronAPI.health();
            if (health.success) {
              setUser(userData);
            } else {
              localStorage.removeItem('pos_user');
            }
          } else {
            // No electronAPI yet, just clear
            localStorage.removeItem('pos_user');
          }
        } catch (e) {
          localStorage.removeItem('pos_user');
        }
      }
      setLoading(false);
    };
    
    checkSession();
  }, []);

  const login = async (username, password) => {
    if (typeof window.electronAPI === 'undefined') {
      return { success: false, error: 'Electron API not available' };
    }
    
    const result = await window.electronAPI.login(username, password);
    if (result.success) {
      localStorage.setItem('pos_user', JSON.stringify(result.user));
      setUser(result.user);
      return { success: true };
    }
    return { success: false, error: result.error };
  };

  const logout = async () => {
    if (user && typeof window.electronAPI !== 'undefined') {
      try {
        await window.electronAPI.users.recordLogout(user.id);
      } catch (error) {
        console.error('Failed to record logout:', error);
      }
    }
    localStorage.removeItem('pos_user');
    setUser(null);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div>
          <div style={{ width: '40px', height: '40px', border: '3px solid #334155', borderTopColor: '#10B981', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          <p>Loading...</p>
        </div>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}