import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ClockIcon } from '../../components/Icons';

export default function PendingApproval() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <Card className="w-full max-w-[420px] text-center">
        <div className="flex justify-center">
          <ClockIcon className="h-12 w-12 text-accent" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-fg">Application Submitted</h1>
        <p className="mt-2 text-sm text-muted">
          Your driver account is pending review. You'll be able to log in once a dispatcher approves your
          application.
        </p>
        <Button variant="secondary" className="mt-6 w-full" onClick={handleLogout}>
          Logout
        </Button>
      </Card>
    </div>
  );
}
