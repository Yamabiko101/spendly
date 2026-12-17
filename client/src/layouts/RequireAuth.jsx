import { Navigate, useLocation } from 'react-router';
import { Spinner } from '../components/ui/Feedback.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// Only logged-in users see the children. Others go to /login and come back after.
export function RequireAuth({ children }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner label="Checking your session" />;
  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return children;
}

// The opposite: logged-in users do not need the login page.
export function RedirectIfAuthenticated({ children }) {
  const { status } = useAuth();
  if (status === 'loading') return <Spinner />;
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return children;
}
