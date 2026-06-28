import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="w-2 h-2 bg-accent inline-block" />
            <span className="font-display text-xs tracking-widest text-text-dim uppercase">
              System Access
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-text tracking-tight">
            TeamOps
          </h1>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-surface border border-border p-6"
        >
          {error && (
            <div className="mb-4 px-3 py-2 bg-red-950/40 border border-red-800/50 text-red-400 text-sm font-body">
              {error}
            </div>
          )}

          <label className="block mb-4">
            <span className="block text-xs font-display uppercase tracking-wider text-text-dim mb-1.5">
              Email
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-bg border border-border px-3 py-2 text-text font-body text-sm focus:outline-none focus:border-accent transition-colors"
              placeholder="you@teamops.com"
            />
          </label>

          <label className="block mb-6">
            <span className="block text-xs font-display uppercase tracking-wider text-text-dim mb-1.5">
              Password
            </span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-bg border border-border px-3 py-2 text-text font-body text-sm focus:outline-none focus:border-accent transition-colors"
              placeholder="••••••••"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent text-bg font-display text-sm font-bold uppercase tracking-wider py-2.5 hover:bg-accent/90 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-text-dim font-body mt-4">
          Internal access only · contact your administrator for credentials
        </p>
      </div>
    </div>
  );
}