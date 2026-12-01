import { useId, useState } from 'react';
import { NavLink, Link, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/Button.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import NotificationBell from '../components/NotificationBell.jsx';
import { CloseIcon, MenuIcon } from '../components/Icons.jsx';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(null);
  const menuId = useId();

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setLogoutError(null);
    try {
      await logout();
    } catch (error) {
      setLogoutError(error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const navLinks = [
    { to: '/', label: 'Dashboard' },
    { to: '/projects', label: 'Projects' },
    { to: '/my-projects', label: 'My Projects' },
    { to: '/applications', label: 'My applications' },
    { to: '/exchanges', label: 'Exchanges' },
    { to: '/people', label: 'People' },
    { to: '/trends', label: 'Trends' },
  ];

  const profileUrl = user?.id ? `/users/${user.id}` : '/profile/edit';
  const userInitial = (user?.fullName || user?.email || 'U')[0].toUpperCase();

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white border-b border-line">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 xl:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Logo */}
            <div className="flex items-center gap-3 xl:gap-4">
              <Link to="/" className="font-display text-xl font-semibold text-ink tracking-tight no-underline">
                SkillBridge
              </Link>

              {/* Desktop Nav Links */}
              <nav aria-label="Main navigation" className="hidden xl:flex items-center">
                {navLinks.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      `whitespace-nowrap px-2 py-2 text-sm font-medium transition-colors border-b-2 ${
                        isActive
                          ? 'border-teal-soft text-teal-strong font-semibold'
                          : 'border-transparent text-ink-muted hover:text-ink hover:border-line'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
              </nav>
            </div>

            {/* Desktop User Actions */}
            <div className="hidden xl:flex items-center gap-3 whitespace-nowrap">
              <Link to="/projects/new" className="text-sm font-medium text-teal-strong hover:text-teal">Create project</Link>
              {user && (
                <div className="flex items-center gap-2">
                  <Link
                    to={profileUrl}
                    className="flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-teal-strong transition-colors no-underline"
                    aria-label="View your public profile"
                  >
                    <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-paper-strong text-xs font-semibold text-ink border border-line">
                      {userInitial}
                    </span>
                    <span className="max-w-[104px] truncate">
                      {user.fullName || user.email}
                    </span>
                  </Link>
                  <Button variant="secondary" size="sm" loading={isLoggingOut} onClick={handleLogout}>
                    Log out
                  </Button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 xl:gap-0">
              <NotificationBell onClick={() => setMobileMenuOpen(false)} />
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-controls={menuId}
                aria-label="Toggle navigation menu"
                className="xl:hidden p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-paper-muted focus-visible:outline-2 focus-visible:outline-teal-soft"
              >
                <span className="block size-6">{mobileMenuOpen ? <CloseIcon /> : <MenuIcon />}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        <nav id={menuId} aria-label="Mobile navigation" hidden={!mobileMenuOpen} className="xl:hidden border-t border-line bg-white px-4 pt-2 pb-4 space-y-1 [overflow-wrap:anywhere]">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-lg text-base font-medium ${
                  isActive
                  ? 'bg-paper-muted text-teal-strong font-semibold'
                    : 'text-ink-muted hover:text-ink hover:bg-paper-muted'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}

          <div className="pt-4 border-t border-line mt-2 flex flex-col gap-2">
            {user && (
              <>
                <div className="px-3 py-1 text-sm font-medium text-ink-muted">
                  Signed in as <span className="font-semibold">{user.fullName || user.email}</span>
                </div>
                <Link
                  to={profileUrl}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 text-sm text-ink-muted hover:text-teal-strong font-medium"
                >
                  Public profile
                </Link>
                <Link
                  to="/profile/edit"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 text-sm text-teal-strong font-medium"
                >
                  Edit profile
                </Link>
                <Link
                  to="/projects/new"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 text-sm text-teal-strong font-medium"
                >
                  Create project
                </Link>
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full mt-1"
                  loading={isLoggingOut}
                  onClick={handleLogout}
                >
                  Log out
                </Button>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1120px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 [overflow-wrap:anywhere]">
        <ErrorBanner error={logoutError} onRetry={handleLogout} className="mb-4" />
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-white py-4 text-center text-xs text-ink-muted">
        <div className="max-w-[1120px] mx-auto px-4">
          SkillBridge &copy; {new Date().getFullYear()} — Student Collaboration Platform
        </div>
      </footer>
    </div>
  );
}
