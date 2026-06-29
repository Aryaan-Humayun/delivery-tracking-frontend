import { createContext, useContext, useEffect, useState } from 'react';
import { connect as connectSocket, disconnect as disconnectSocket } from '../socket/socket';

const AuthContext = createContext(null);

function readStoredUser() {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');
  const userId = localStorage.getItem('userId');
  if (!token || !role || !userId) return null;
  return { token, role, userId };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  // Owns the socket connection lifecycle so it's always in sync with auth
  // state - covers a fresh login, a page refresh that restores the token
  // from localStorage (the socket otherwise never reconnects on its own),
  // and logout, in one place instead of three.
  useEffect(() => {
    if (user?.token) {
      connectSocket(user.token);
    } else {
      disconnectSocket();
    }
  }, [user]);

  function login(token, role, userId) {
    localStorage.setItem('token', token);
    localStorage.setItem('role', role);
    localStorage.setItem('userId', userId);
    setUser({ token, role, userId });
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('userId');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
