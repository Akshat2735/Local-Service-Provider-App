import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

function Navbar({ theme, onToggleTheme }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const token = localStorage.getItem('smartlocal_token');
  const user = localStorage.getItem('smartlocal_user');
  const parsedUser = useMemo(() => (user ? JSON.parse(user) : null), [user]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('smartlocal_token');
    localStorage.removeItem('smartlocal_user');
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="container navbar-content">
        <Link to="/" className="brand">
          <span className="brand-mark">SL</span>
          <span>SmartLocal</span>
        </Link>

        <button
          type="button"
          className={menuOpen ? 'nav-menu-toggle nav-menu-toggle-open' : 'nav-menu-toggle'}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((currentOpen) => !currentOpen)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={menuOpen ? 'nav-links nav-links-open' : 'nav-links'}>
          <Link
            to="/"
            className={location.pathname === '/' ? 'nav-link active' : 'nav-link'}
          >
            Home
          </Link>
          <Link
            to={token ? '/account' : '/login'}
            className={
              location.pathname === '/login' || location.pathname === '/account'
                ? 'nav-link active'
                : 'nav-link'
            }
          >
            {token ? 'Profile' : 'Login'}
          </Link>
          <Link
            to="/dashboard"
            className={
              location.pathname === '/dashboard' ? 'nav-link active' : 'nav-link'
            }
          >
            Dashboard
          </Link>
          {parsedUser?.role === 'admin' ? (
            <Link
              to="/admin"
              className={location.pathname === '/admin' ? 'nav-link active' : 'nav-link'}
            >
              Admin
            </Link>
          ) : null}

          <button type="button" className="theme-toggle" onClick={onToggleTheme}>
            <span className="theme-toggle-orb" />
            {theme === 'light' ? 'Dark mode' : 'Light mode'}
          </button>
          {token ? (
            <>
              <span className="nav-user-pill">
                {parsedUser ? parsedUser.name : 'Signed in'}
              </span>
              <button
                type="button"
                className="btn btn-secondary nav-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : null}
        </nav>
      </div>
    </header>
  );
}

export default React.memo(Navbar);
