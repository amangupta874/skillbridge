import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import Brand from '../components/Brand.jsx';
import Button from '../components/Button.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Icon from '../components/Icon.jsx';
import NotificationBell from '../components/NotificationBell.jsx';

const navigation = [
  { label: 'Workspace', links: [
    { to: '/', label: 'Dashboard', icon: 'home' },
    { to: '/my-projects', label: 'My projects', icon: 'folder' },
    { to: '/applications', label: 'My applications', icon: 'file' },
    { to: '/exchanges', label: 'Skill exchanges', icon: 'exchange' },
  ] },
  { label: 'Discover', links: [
    { to: '/projects', label: 'Explore projects', icon: 'compass' },
    { to: '/people', label: 'Find people', icon: 'people' },
    { to: '/trends', label: 'Skill trends', icon: 'trend' },
  ] },
];

function getCurrentSection(pathname) {
  if (pathname.startsWith('/notifications')) return 'Notifications';
  if (pathname.startsWith('/profile')) return 'Edit profile';
  if (pathname.startsWith('/users/')) return 'Student profile';
  if (pathname === '/projects/new') return 'Create project';
  return navigation.flatMap(({ links }) => links).find(({ to }) => (
    pathname === to || pathname.startsWith(`${to}/`)
  ))?.label || 'Workspace';
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [openedFrom, setOpenedFrom] = useState(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(null);
  const menuId = useId();
  const menuButton = useRef(null);
  const sidebar = useRef(null);
  const main = useRef(null);
  const previousPath = useRef(location.pathname);
  const menuOpen = openedFrom === location.key;
  const userName = user?.fullName || user?.email || 'Student';
  const currentSection = getCurrentSection(location.pathname);

  function closeMenu() {
    setOpenedFrom(null);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const active = sidebar.current?.querySelector('[aria-current="page"]');
    (active || sidebar.current?.querySelector('nav a'))?.focus();

    function closeOnEscape(event) {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        setOpenedFrom(null);
        menuButton.current?.focus();
      }
    }

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  useEffect(() => {
    if (previousPath.current === location.pathname) return;
    previousPath.current = location.pathname;
    if (!location.hash) main.current?.focus();
  }, [location.pathname, location.hash]);

  async function handleLogout() {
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
  }

  return (
    <div className="workspace">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="workspace-bar">
        <div className="workspace-bar-start">
          <button
            ref={menuButton}
            type="button"
            onClick={() => setOpenedFrom(menuOpen ? null : location.key)}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label="Toggle navigation menu"
            className="icon-button workspace-menu"
          >
            <Icon name={menuOpen ? 'close' : 'menu'} />
          </button>
          <Brand onClick={closeMenu} />
          <div className="workspace-location">
            <span>Workspace</span>
            <Icon name="chevron" className="size-3.5" />
            <span>{currentSection}</span>
          </div>
        </div>
        <div className="workspace-actions">
          <NotificationBell onClick={closeMenu} />
          {location.pathname !== '/projects/new' && (
            <Button to="/projects/new" aria-label="Create project" onClick={closeMenu} className="workspace-create">
              <Icon name="plus" className="size-4" />
              <span>Create project</span>
            </Button>
          )}
        </div>
      </header>

      <aside ref={sidebar} className="workspace-sidebar" id={menuId} data-open={menuOpen}>
        <nav aria-label="Main navigation" className="workspace-nav">
          {navigation.map(({ label, links }) => (
            <div key={label} className="workspace-nav-group">
              <p className="workspace-nav-label">{label}</p>
              <ul role="list">
                {links.map(({ to, label: linkLabel, icon }) => (
                  <li key={to}>
                    <NavLink to={to} end={to === '/'} onClick={closeMenu} className="workspace-nav-link">
                      <Icon name={icon} className="size-4.5" />
                      {linkLabel}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        {user && (
          <div className="workspace-account">
            <Link to={`/users/${user.id}`} className="workspace-account-link" onClick={closeMenu}>
              <Avatar name={userName} />
              <span className="min-w-0">
                <span className="block truncate font-bold">{userName}</span>
                <span className="block text-xs text-slate-600">View public profile</span>
              </span>
              <Icon name="chevron" className="ml-auto size-4 shrink-0 text-slate-600" />
            </Link>
            <div className="workspace-account-actions">
              <NavLink to="/profile/edit" onClick={closeMenu} className="workspace-nav-link">
                <Icon name="edit" className="size-4" /> Edit profile
              </NavLink>
              <Button variant="secondary" size="sm" onClick={handleLogout} loading={isLoggingOut} className="workspace-logout">
                <Icon name="logout" className="size-4" /> Log out
              </Button>
            </div>
            <ErrorBanner error={logoutError} onRetry={handleLogout} className="mt-3" />
          </div>
        )}
      </aside>

      <main ref={main} id="main-content" tabIndex={-1} onFocus={closeMenu} className="workspace-main">
        <Outlet />
      </main>
    </div>
  );
}
