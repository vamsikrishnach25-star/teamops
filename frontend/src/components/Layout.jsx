import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Workflow', roles: null },
  { to: '/dashboard/reports', label: 'Reports', roles: ['admin', 'manager'] },
  { to: '/dashboard/admin', label: 'Admin', roles: ['admin'] },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visibleItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(user?.role)
  );

  return (
    <div className="min-h-screen bg-bg text-text font-body flex">
      {/* Sidebar */}
      <aside className="w-56 border-r border-border flex flex-col">
        <div className="px-5 py-5 border-b border-border">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-accent inline-block" />
            <span className="font-display font-bold text-sm tracking-tight">TeamOps</span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              className={({ isActive }) =>
                `block px-3 py-2 text-sm font-display uppercase tracking-wider transition-colors ${
                  isActive
                    ? 'bg-accent/10 text-accent border-l-2 border-accent'
                    : 'text-text-dim hover:text-text border-l-2 border-transparent'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="px-5 py-4 border-t border-border">
          <p className="text-xs text-text-dim font-body truncate">{user?.name}</p>
          <p className="text-xs font-display uppercase tracking-wider text-accent mb-3">
            {user?.role}
          </p>
          <button
            onClick={handleLogout}
            className="text-xs font-display uppercase tracking-wider text-text-dim hover:text-text transition-colors"
          >
            Sign Out →
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}