import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import StatusBadge from './StatusBadge';
import logoUrl from '../assets/teamup-logo.svg';

const SidebarLayout = ({ title, subtitle, actions, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', icon: 'bi-grid-1x2-fill', label: 'Dashboard' },
    { to: '/projects', icon: 'bi-kanban-fill', label: 'Explore Projects' },
    { to: '/teams', icon: 'bi-people-fill', label: 'Teams & Tasks' },
    { to: '/students', icon: 'bi-person-badge-fill', label: 'Student Directory' },
    { to: '/collaborations', icon: 'bi-envelope-paper-fill', label: 'Invites & Requests' },
    { to: '/profile', icon: 'bi-person-circle', label: 'My Profile' },
  ];

  if (user?.role === 'admin') {
    navItems.push({ to: '/admin', icon: 'bi-shield-lock-fill', label: 'Admin Panel' });
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div className="tu-sidebar-backdrop d-lg-none" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`tu-sidebar p-3 ${sidebarOpen ? 'show' : ''}`}>
        <div className="d-flex align-items-center justify-content-between mb-4 px-1">
          <div className="d-flex align-items-center gap-2">
            <img src={logoUrl} alt="TeamUp" width="36" height="36" />
            <div>
              <div className="fw-bold fs-5 lh-1 text-white">TeamUp</div>
              <div className="text-white-50" style={{ fontSize: '0.72rem' }}>
                Student Collaboration
              </div>
            </div>
          </div>
          <button
            className="btn btn-sm text-white d-lg-none"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <nav className="d-flex flex-column gap-1 flex-grow-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `tu-sidebar-link ${isActive ? 'active' : ''}`}
            >
              <i className={`bi ${item.icon}`} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto pt-3 border-top border-white border-opacity-25">
          <div className="d-flex align-items-center gap-2 mb-3 px-1">
            <Avatar name={user?.name} src={user?.avatar} size="sm" />
            <div className="min-w-0 flex-grow-1">
              <div className="text-white fw-semibold small text-truncate">{user?.name}</div>
              <div className="text-white-50 text-truncate" style={{ fontSize: '0.73rem' }}>
                {user?.department || user?.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-sm btn-outline-light w-100 d-flex align-items-center justify-content-center gap-2"
          >
            <i className="bi bi-box-arrow-right" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="tu-main">
        <header className="tu-topbar d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-3">
            <button
              className="btn btn-outline-primary btn-sm d-lg-none"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <i className="bi bi-list fs-5" />
            </button>
            <div>
              <h4 className="fw-bold mb-0 text-dark">{title}</h4>
              {subtitle && <div className="text-muted small">{subtitle}</div>}
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 flex-wrap">
            {actions}
            <StatusBadge status={user?.role} />
          </div>
        </header>

        <main className="p-3 p-md-4 flex-grow-1">{children}</main>
      </div>
    </div>
  );
};

export default SidebarLayout;
