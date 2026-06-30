import { createContext, useContext, useEffect, useState } from 'react';
import { connect as connectSocket, disconnect as disconnectSocket } from '../socket/socket';

const AuthContext = createContext(null);

function readStoredUser() {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');
  const userId = localStorage.getItem('userId');
  const email = localStorage.getItem('email');
  if (!token || !role || !userId) return null;
  return { token, role, userId, email };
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

  function login(token, role, userId, email) {
    localStorage.setItem('token', token);
    localStorage.setItem('role', role);
    localStorage.setItem('userId', userId);
    if (email) localStorage.setItem('email', email);
    setUser({ token, role, userId, email });
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('userId');
    localStorage.removeItem('email');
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
