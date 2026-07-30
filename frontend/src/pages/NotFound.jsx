import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-73px)] max-w-md flex-col items-center justify-center px-6 text-center">
      <span className="font-mono text-6xl font-semibold text-field-500">404</span>
      <h1 className="mt-4 text-xl font-semibold">This link doesn't exist</h1>
      <p className="mt-2 text-sm text-muted">
        The booking link you followed hasn't been generated, or it's no longer active. Double-check the URL with
        whoever shared it.
      </p>
      <Link to="/" className="btn-primary mt-6">
        Go home
      </Link>
    </div>
  );
}
