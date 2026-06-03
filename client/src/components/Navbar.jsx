import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function navClass({ isActive }) {
  return `px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
    isActive
      ? 'bg-zinc-800 text-white'
      : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
  }`;
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-10 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold">
          <span>🔥</span>
          <span>
            Roast<span className="text-orange-400">My</span>Code
          </span>
        </Link>

        <div className="flex items-center gap-1">
          <NavLink to="/roast" className={navClass}>
            Roast
          </NavLink>
          <NavLink to="/compare" className={navClass}>
            Compare
          </NavLink>
          <NavLink to="/pr" className={navClass}>
            PR
          </NavLink>
          {user && (
            <>
              <NavLink to="/history" className={navClass}>
                History
              </NavLink>
              <NavLink to="/dashboard" className={navClass}>
                Dashboard
              </NavLink>
            </>
          )}
          {user ? (
            <div className="ml-2 flex items-center gap-2">
              <span className="hidden text-sm text-zinc-500 sm:inline">
                {user.email}
              </span>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="rounded-md px-3 py-1.5 text-sm font-medium text-zinc-400 hover:bg-zinc-800/60 hover:text-white"
              >
                Log out
              </button>
            </div>
          ) : (
            <>
              <NavLink to="/login" className={navClass}>
                Log in
              </NavLink>
              <Link
                to="/signup"
                className="ml-1 rounded-md bg-orange-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-orange-400"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
