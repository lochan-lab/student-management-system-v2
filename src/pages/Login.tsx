import { useState } from 'react';
import { GraduationCap, Mail, Lock, Loader2, Database } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { isDemoMode } from '@/lib/db';
import { Alert } from '@/components/ui';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState(isDemoMode ? 'admin@college.edu' : '');
  const [password, setPassword] = useState(isDemoMode ? 'admin123' : '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setBusy(true);
    const { error: err } = await signIn(email, password);
    setBusy(false);
    if (err) setError(err);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-800 via-blue-700 to-blue-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-white flex items-center justify-center shadow-lg">
            <GraduationCap className="w-9 h-9 text-blue-700" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-white">Student Management System</h1>
          <p className="text-blue-200 text-sm mt-1">College Admin Portal</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-gray-900">Admin Login</h2>
          <p className="text-sm text-gray-500 mt-1 mb-6">Sign in to manage student records.</p>

          {error && (
            <div className="mb-4">
              <Alert kind="error" message={error} />
            </div>
          )}

          {isDemoMode && (
            <div className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
              <Database className="w-5 h-5 shrink-0 mt-0.5" />
              <span>
                <span className="font-semibold">Demo Mode:</span> no database is connected. Sign in
                with <span className="font-mono">admin@college.edu</span> /{' '}
                <span className="font-mono">admin123</span>. Data is stored in this browser only.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <label className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1">Email</span>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@college.edu"
                  autoComplete="email"
                  className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </label>

            <label className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1">Password</span>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
