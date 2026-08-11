import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { getUsers, updateUserRole, deleteUser } from '../api/users';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ROLES = ['admin', 'manager', 'contributor', 'viewer'];

const ROLE_COLORS = {
  admin: 'text-accent',
  manager: 'text-status-review',
  contributor: 'text-status-progress',
  viewer: 'text-text-dim',
};

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const loadUsers = async () => {
    try {
      const data = await getUsers();
      setUsers(data.users);
    } catch (err) {
      setError('Could not load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await updateUserRole(userId, newRole);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, role: newRole } : u))
      );
      showToast('Role updated.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update role.', 'error');
    }
  };

  const handleDelete = async (userId, name) => {
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    try {
      await deleteUser(userId);
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      showToast(`${name} was removed.`, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not delete user.', 'error');
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="h-6 w-32 bg-surface animate-pulse mb-2" />
        <div className="h-4 w-56 bg-surface animate-pulse mb-6" />
        <div className="border border-border bg-surface p-4 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 bg-bg/40 animate-pulse" />
          ))}
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="font-display text-xl font-bold tracking-tight">Admin</h1>
        <p className="text-text-dim text-sm mt-1">
          {users.length} user{users.length !== 1 ? 's' : ''} · manage roles and access
        </p>
      </div>

      {error && (
        <div className="mb-4 px-3 py-2 bg-red-950/40 border border-red-800/50 text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="border border-border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left px-4 py-3 font-display text-xs uppercase tracking-wider text-text-dim">
                Name
              </th>
              <th className="text-left px-4 py-3 font-display text-xs uppercase tracking-wider text-text-dim">
                Email
              </th>
              <th className="text-left px-4 py-3 font-display text-xs uppercase tracking-wider text-text-dim">
                Role
              </th>
              <th className="text-left px-4 py-3 font-display text-xs uppercase tracking-wider text-text-dim">
                Joined
              </th>
              <th className="text-right px-4 py-3 font-display text-xs uppercase tracking-wider text-text-dim">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u._id === currentUser?.id;
              return (
                <tr key={u._id} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-3 text-text">
                    {u.name} {isSelf && <span className="text-text-dim text-xs">(you)</span>}
                  </td>
                  <td className="px-4 py-3 text-text-dim">{u.email}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      disabled={isSelf}
                      onChange={(e) => handleRoleChange(u._id, e.target.value)}
                      className={`bg-bg border border-border text-xs font-display uppercase py-1 px-1.5 focus:outline-none focus:border-accent disabled:opacity-50 ${ROLE_COLORS[u.role]}`}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-text-dim">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(u._id, u.name)}
                      disabled={isSelf}
                      className="text-xs font-display uppercase tracking-wider text-red-400 hover:text-red-300 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}