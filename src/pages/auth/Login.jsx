import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login as loginRequest } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorBanner } from '../../components/ErrorBanner';

const ROLE_REDIRECTS = {
  customer: '/customer/orders',
  driver: '/driver/orders',
  dispatcher: '/dispatcher/dashboard',
};

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const { data } = await loginRequest(email, password);
      const { token, user } = data;

      login(token, user.role, user.id, user.email);
      navigate(ROLE_REDIRECTS[user.role] ?? '/login');
    } catch (err) {
      const serverMessage = err.response?.data?.error;
      if (err.response?.status === 403 && /pending/i.test(serverMessage ?? '')) {
        setError('Your account is pending approval. A dispatcher will review your application shortly.');
      } else if (err.response?.status === 403 && /suspended/i.test(serverMessage ?? '')) {
        setError('Your account has been suspended. Please contact support.');
      } else if (serverMessage) {
        setError(serverMessage);
      } else if (err.request) {
        setError('Could not reach the server. Please check your connection and try again.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <Card className="w-full max-w-[400px]">
        <h1 className="text-2xl font-semibold text-fg">
          Delivery <span className="text-accent">Tracking</span>
        </h1>
        <p className="mt-1 text-sm text-muted">Track and manage deliveries in real time</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-muted">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-muted">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          <ErrorBanner message={error} />

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted">
          Don't have an account?{' '}
          <Link to="/register" className="text-accent hover:underline">
            Register
          </Link>
        </p>
      </Card>
    </div>
  );
}
