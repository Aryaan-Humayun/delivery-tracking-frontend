import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login as loginRequest, register as registerRequest } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorBanner, getErrorMessage } from '../../components/ErrorBanner';

const VEHICLE_TYPES = ['Bike', 'Scooter', 'Car', 'Van'];

const INPUT_CLASSES =
  'mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent';
const LABEL_CLASSES = 'block text-sm font-medium text-muted';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [phone, setPhone] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  function validate() {
    const errors = {};
    if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await registerRequest({
        name,
        email,
        password,
        role,
        ...(role === 'driver' ? { phone, vehicleType } : {}),
      });

      if (role === 'driver') {
        navigate('/pending-approval');
        return;
      }

      try {
        const { data } = await loginRequest(email, password);
        login(data.token, data.user.role, data.user.id, data.user.email);
        navigate('/customer/orders');
      } catch {
        // Account was created successfully either way - fall back to a manual login.
        navigate('/login');
      }
    } catch (err) {
      setServerError(getErrorMessage(err, 'Could not create your account.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 py-8">
      <Card className="w-full max-w-[480px]">
        <h1 className="text-2xl font-semibold text-fg">
          Create <span className="text-accent">Account</span>
        </h1>
        <p className="mt-1 text-sm text-muted">Join the delivery tracking platform</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="name" className={LABEL_CLASSES}>
              Full name
            </label>
            <input id="name" type="text" required value={name} onChange={(e) => setName(e.target.value)} className={INPUT_CLASSES} />
          </div>

          <div>
            <label htmlFor="email" className={LABEL_CLASSES}>
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={INPUT_CLASSES}
            />
          </div>

          <div>
            <label htmlFor="password" className={LABEL_CLASSES}>
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={INPUT_CLASSES}
            />
            {fieldErrors.password && <p className="mt-1 text-xs text-danger">{fieldErrors.password}</p>}
          </div>

          <div>
            <label htmlFor="confirmPassword" className={LABEL_CLASSES}>
              Confirm password
            </label>
            <input
              id="confirmPassword"
              type="password"
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={INPUT_CLASSES}
            />
            {fieldErrors.confirmPassword && <p className="mt-1 text-xs text-danger">{fieldErrors.confirmPassword}</p>}
          </div>

          <div>
            <label htmlFor="role" className={LABEL_CLASSES}>
              I am a...
            </label>
            <select id="role" value={role} onChange={(e) => setRole(e.target.value)} className={INPUT_CLASSES}>
              <option value="customer">Customer</option>
              <option value="driver">Driver</option>
            </select>
          </div>

          {role === 'driver' && (
            <>
              <div>
                <label htmlFor="phone" className={LABEL_CLASSES}>
                  Phone number
                </label>
                <input id="phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className={INPUT_CLASSES} />
              </div>

              <div>
                <label htmlFor="vehicleType" className={LABEL_CLASSES}>
                  Vehicle type
                </label>
                <select
                  id="vehicleType"
                  required
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className={INPUT_CLASSES}
                >
                  <option value="" disabled>
                    Select a vehicle...
                  </option>
                  {VEHICLE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <ErrorBanner message={serverError} />

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="text-accent hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
