import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/stores/auth';
import { api } from '@/lib/api';
import { TID } from '@/lib/testIds';
import { Loader2, Lock } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuth();
  const [email, setEmail] = useState('admin@garments.local');
  const [password, setPassword] = useState('Admin@123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setAuth(data.user, data.token);
      const dest = location.state?.from?.pathname || '/';
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex items-stretch bg-zinc-50">
      <div className="hidden lg:flex w-1/2 relative overflow-hidden bg-zinc-950 text-white p-12 flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-md bg-white text-zinc-950 flex items-center justify-center font-bold">G</div>
          <div>
            <div className="font-semibold tracking-tight">Garments OS</div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">Inventory Control</div>
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-3">Built for operators</div>
          <h1 className="font-[Outfit] text-5xl font-semibold leading-tight tracking-tight">
            Run your warehouse,<br />stores & POS<br />from one console.
          </h1>
          <p className="mt-6 text-sm text-zinc-400 max-w-md">
            Inventory valuation, stock transfers, purchase orders, POS, RBAC and auditable history — all backed by a transactional SQL store.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-4 text-xs">
          {[
            { label: 'Modules', value: '13' },
            { label: 'Roles', value: '5' },
            { label: 'Reports', value: '7' },
          ].map((s) => (
            <div key={s.label} className="border border-zinc-800 rounded-md p-3">
              <div className="font-[Outfit] text-2xl font-semibold">{s.value}</div>
              <div className="text-zinc-500 uppercase tracking-wider text-[10px] mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-3 font-semibold">
              <Lock size={12} /> Secure sign-in
            </div>
            <h2 className="font-[Outfit] text-3xl font-semibold tracking-tight text-zinc-950">Welcome back</h2>
            <p className="text-sm text-zinc-500 mt-1">Sign in to access your dashboard.</p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">Email</label>
              <input
                data-testid={TID.loginEmail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                required
                className="w-full h-11 px-3 rounded-md border border-zinc-200 bg-white text-sm focus:outline-none focus:border-zinc-950 focus:ring-1 focus:ring-zinc-950 transition-colors"
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">Password</label>
              <input
                data-testid={TID.loginPassword}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                required
                className="w-full h-11 px-3 rounded-md border border-zinc-200 bg-white text-sm focus:outline-none focus:border-zinc-950 focus:ring-1 focus:ring-zinc-950 transition-colors"
                placeholder="••••••••"
              />
            </div>
            {error && (
              <div data-testid={TID.loginError} className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                {error}
              </div>
            )}
            <button
              data-testid={TID.loginSubmit}
              disabled={loading}
              className="w-full h-11 rounded-md bg-zinc-950 text-white font-medium text-sm hover:bg-zinc-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              Sign in
            </button>
          </form>

          <div className="mt-8 text-xs text-zinc-500 border-t border-zinc-200 pt-5">
            <div className="font-semibold uppercase tracking-wider text-[10px] mb-2 text-zinc-400">Demo accounts</div>
            <ul className="space-y-1.5 mono text-zinc-600">
              <li>admin@garments.local / Admin@123</li>
              <li>storemgr1@garments.local / Test@123</li>
              <li>cashier1@garments.local / Test@123</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
