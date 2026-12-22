import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, ShieldCheck, LogOut, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, isStaff, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  return (
    <>
      <header className={`navbar ${scrolled ? 'scrolled' : ''}`}>
        <div className="container navbar-inner">
          <Link to="/" className="brand-mark" id="nav-brand-logo" onClick={() => setOpen(false)}>
            <span className="brand-slash" aria-hidden="true" />
            <span>IVIRRAL DRIVE</span>
          </Link>

          <nav className="nav-links" aria-label="Primary navigation">
            <NavLink to="/" end className="nav-link" id="nav-link-home">
              Experience
            </NavLink>
            <NavLink to="/showroom" className="nav-link" id="nav-link-showroom">
              3D Showroom
            </NavLink>
            <NavLink to="/fleet" className="nav-link" id="nav-link-fleet">
              Fleet (10)
            </NavLink>
            <NavLink to="/book" className="nav-link" id="nav-link-book">
              Reserve
            </NavLink>
            {user && (
              <NavLink to="/bookings" className="nav-link" id="nav-link-my-bookings">
                My Bookings
              </NavLink>
            )}
            {isStaff && (
              <NavLink to="/admin" className="nav-link" id="nav-link-admin">
                Admin
              </NavLink>
            )}
          </nav>

          <div className="nav-actions">
            {user ? (
              <>
                <Link to={isStaff ? '/admin' : '/bookings'} className="btn btn-ghost btn-sm" id="nav-user-pill">
                  {isStaff ? <ShieldCheck size={15} /> : <User size={15} />}
                  {user.fullName.split(' ')[0]}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-ghost btn-sm"
                  id="nav-logout-btn"
                  aria-label="Log out"
                >
                  <LogOut size={15} />
                </button>
              </>
            ) : (
              <>
                <Link to="/auth" className="btn btn-ghost btn-sm" id="nav-signin-btn">
                  Sign In
                </Link>
                <Link to="/book" className="btn btn-primary btn-sm" id="nav-reserve-cta">
                  Book Now
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="nav-mobile-toggle"
            id="nav-mobile-toggle"
            aria-label="Toggle menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {open && (
        <div className="mobile-drawer" role="dialog" aria-label="Mobile navigation">
          <Link to="/" onClick={() => setOpen(false)}>Experience</Link>
          <Link to="/showroom" onClick={() => setOpen(false)}>3D Showroom</Link>
          <Link to="/fleet" onClick={() => setOpen(false)}>Fleet (10)</Link>
          <Link to="/book" onClick={() => setOpen(false)}>Reserve a Vehicle</Link>
          {user && <Link to="/bookings" onClick={() => setOpen(false)}>My Bookings</Link>}
          {isStaff && <Link to="/admin" onClick={() => setOpen(false)}>Admin Dashboard</Link>}
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {user ? (
              <button type="button" className="btn btn-secondary" onClick={handleLogout}>
                Sign Out ({user.fullName})
              </button>
            ) : (
              <Link to="/auth" className="btn btn-primary" onClick={() => setOpen(false)}>
                Sign In / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
};
