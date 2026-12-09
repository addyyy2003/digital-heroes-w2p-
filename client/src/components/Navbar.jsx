import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Layers, LogOut, Menu, X, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  const navItems = [
    { to: '/', label: 'Platform & Pricing' },
    { to: '/studio', label: 'Print Studio' },
    ...(user ? [{ to: '/dashboard', label: 'My Orders & Proofs' }] : []),
    ...(profile?.role === 'admin' ? [{ to: '/admin', label: 'Production Floor' }] : [])
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-[#0B0F19] text-white flex items-center justify-center shadow-sm group-hover:bg-[#2563EB] transition-colors">
            <Layers className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2.5">
            <span className="font-bold text-[15px] tracking-tight text-[#0B0F19]">
              Digital Heroes
            </span>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-[11px] font-medium">
              W2P Studio
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-all ${
                isActive(item.to)
                  ? 'bg-white text-[#0B0F19] shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-[#0B0F19]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <div className="text-right">
                <p className="text-xs font-semibold text-[#0B0F19] leading-none">
                  {profile?.full_name || user.email}
                </p>
                <p className="text-[11px] font-mono text-[#2563EB] mt-1 capitalize">
                  {profile?.role || 'customer'} account
                </p>
              </div>
              <button
                onClick={async () => { await signOut(); navigate('/'); }}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50/50 transition-colors"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/auth"
                className="px-3.5 py-2 text-[13px] font-semibold text-slate-700 hover:text-[#0B0F19] transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/studio"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B0F19] hover:bg-[#2563EB] text-white text-[13px] font-semibold shadow-sm transition-all"
              >
                Open Studio
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="md:hidden p-2 rounded-xl border border-slate-200 text-slate-700"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-slate-100">
            {user ? (
              <button
                onClick={() => { signOut(); setOpen(false); }}
                className="w-full text-left px-3 py-2 text-sm font-semibold text-red-600"
              >
                Sign out
              </button>
            ) : (
              <Link
                to="/auth"
                onClick={() => setOpen(false)}
                className="block w-full text-center py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
              >
                Sign in / Start Order
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
