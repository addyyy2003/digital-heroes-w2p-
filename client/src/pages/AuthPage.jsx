import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Printer, Shield, UserCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('customer');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn({ email, password });
        navigate('/dashboard');
      } else {
        await signUp({ email, password, fullName, companyName, role });
        navigate(role === 'admin' ? '/admin' : '/dashboard');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-[#0B0F19] rounded-lg p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-2 text-[#2563EB] font-mono text-xs uppercase tracking-wider mb-2">
          <Printer className="w-4 h-4" />
          Digital Heroes Account Access
        </div>
        <h1 className="text-2xl font-bold text-[#0B0F19]">
          {mode === 'login' ? 'Sign in to Print Portal' : 'Create Production Account'}
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          {mode === 'login'
            ? 'Access saved artwork, approve proofs, or manage the production floor.'
            : 'Configure custom runs, approve versioned proofs, and reorder in one click.'}
        </p>

        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F8F9FB] rounded-md mt-6 border border-[#0B0F19]">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              mode === 'login' ? 'bg-white text-[#0B0F19] shadow-sm' : 'text-[#64748B]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              mode === 'signup' ? 'bg-white text-[#0B0F19] shadow-sm' : 'text-[#64748B]'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#64748B] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#0B0F19] text-sm focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#64748B] mb-1">Company / Race Club (Optional)</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Apex Enduro Racing"
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#0B0F19] text-sm focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#64748B] mb-1.5">Account Role (Evaluation Selector)</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('customer')}
                    className={`p-2.5 rounded-md border text-left flex items-center gap-2 ${
                      role === 'customer' ? 'border-[#2563EB] bg-[#2563EB]/5' : 'border-[#0B0F19]'
                    }`}
                  >
                    <UserCheck className="w-4 h-4 text-[#2563EB]" />
                    <div>
                      <div className="text-xs font-bold">Customer</div>
                      <div className="text-[10px] text-[#64748B]">Order & Proof</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`p-2.5 rounded-md border text-left flex items-center gap-2 ${
                      role === 'admin' ? 'border-[#2563EB] bg-[#2563EB]/5' : 'border-[#0B0F19]'
                    }`}
                  >
                    <Shield className="w-4 h-4 text-[#2563EB]" />
                    <div>
                      <div className="text-xs font-bold">Staff Admin</div>
                      <div className="text-[10px] text-[#64748B]">Production Floor</div>
                    </div>
                  </button>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-[#64748B] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full px-3.5 py-2.5 rounded-md border border-[#0B0F19] text-sm focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#64748B] mb-1">Password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-md border border-[#0B0F19] text-sm focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {busy ? 'Authenticating...' : mode === 'login' ? 'Sign In to Platform' : 'Register Account'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
