import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout as logoutRequest } from '../api/auth';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logoutRequest();
    } catch {
      // Logging out locally should succeed even if the server-side revoke fails.
    } finally {
      // logout() clears the token, which AuthContext's own effect picks up
      // to disconnect the socket - no need to do it here too.
      logout();
      navigate('/login');
      setLoggingOut(false);
    }
  }

  return (
    <nav className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-3">
      <span className="text-sm font-semibold text-gray-900">Delivery Tracking</span>
      <div className="flex items-center gap-4">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium capitalize text-indigo-700">
          {user?.role}
        </span>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loggingOut ? 'Logging out...' : 'Logout'}
        </button>
      </div>
    </nav>
  );
}
