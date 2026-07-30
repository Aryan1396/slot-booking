import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-field-500 font-display text-sm font-bold text-white">
            S
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">Slotline</span>
        </Link>

        <nav className="flex items-center gap-4">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="text-sm font-medium text-muted transition hover:text-ink">
                Dashboard
              </Link>
              <Link to="/availability" className="text-sm font-medium text-muted transition hover:text-ink">
                Availability
              </Link>
              <span className="hidden text-sm text-muted sm:inline">Hi, {user?.name?.split(' ')[0]}</span>
              <button type="button" onClick={handleLogout} className="btn-secondary !px-4 !py-2 text-xs">
                Log out
              </button>
            </>
          ) : (
            <Link to="/login" className="btn-primary !px-4 !py-2 text-xs">
              Log in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
