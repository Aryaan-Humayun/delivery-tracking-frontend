import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { logout as logoutRequest } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { BoxIcon, GridIcon, PlusIcon, TruckIcon } from './Icons';

const ROLE_LINKS = {
  customer: [
    { to: '/customer/orders', label: 'My Orders', Icon: BoxIcon },
    { to: '/customer/create', label: 'Create Order', Icon: PlusIcon },
  ],
  driver: [{ to: '/driver/orders', label: 'My Deliveries', Icon: TruckIcon }],
  dispatcher: [{ to: '/dispatcher/dashboard', label: 'Dashboard', Icon: GridIcon }],
};

export function Sidebar() {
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

  const links = ROLE_LINKS[user?.role] ?? [];

  return (
    <aside className="fixed left-0 top-0 flex h-screen w-60 shrink-0 flex-col bg-surface">
      <div className="p-6">
        <span className="text-lg font-bold text-accent">🚚 Delivery Tracking</span>
      </div>
      <div className="border-t border-border" />

      <div className="my-4 flex justify-center">
        <span className="rounded-full bg-accent px-4 py-1 text-sm font-medium capitalize text-white">
          {user?.role}
        </span>
      </div>

      <nav className="flex-1">
        {links.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 border-l-4 px-6 py-3 text-sm text-white transition-colors hover:bg-border ${
                isActive ? 'border-l-accent bg-border' : 'border-l-transparent'
              }`
            }
          >
            <Icon className="h-5 w-5 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-border p-4">
        <p className="truncate text-xs text-muted">{user?.email}</p>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="mt-3 w-full rounded-lg px-3 py-2.5 text-sm font-medium text-danger transition-colors hover:bg-red-900/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loggingOut ? 'Logging out...' : 'Logout'}
        </button>
      </div>
    </aside>
  );
}
