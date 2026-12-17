import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <div className="page">
      <h2>Page not found</h2>
      <Link to="/">← Back to all tasks</Link>
    </div>
  );
}
