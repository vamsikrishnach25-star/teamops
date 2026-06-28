import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-bg text-text font-body p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-xl font-bold">TeamOps</h1>
          <p className="text-text-dim text-sm">
            Logged in as <span className="text-accent">{user?.name}</span> ({user?.role})
          </p>
        </div>
        <button
          onClick={logout}
          className="border border-border px-3 py-1.5 text-sm font-display uppercase tracking-wider text-text-dim hover:text-text hover:border-text-dim transition-colors"
        >
          Sign Out
        </button>
      </div>
      <div className="border border-border bg-surface p-6">
        <p className="text-text-dim text-sm">Dashboard content coming next.</p>
      </div>
    </div>
  );
}