import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="not-found">
      <span className="hero-number">404</span>
      <h1>This page does not exist</h1>
      <Link to="/">Go to the dashboard</Link>
    </div>
  );
}
