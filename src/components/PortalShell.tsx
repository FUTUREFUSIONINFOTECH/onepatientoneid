import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Menu,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEHR } from '../context/EHRContext';

export interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface PortalShellProps {
  portalTitle: string;
  portalSubtitle: string;
  navItems: NavItem[];
  breadcrumb: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export function PortalShell({
  portalTitle,
  portalSubtitle,
  navItems,
  breadcrumb,
  headerAction,
  children,
}: PortalShellProps) {
  const { session, logout, resetDemoData } = useEHR();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleReset = () => {
    resetDemoData();
    navigate('/');
  };

  const isActive = (to: string) => {
    if (to === '/patient' || to === '/hospital' || to === '/admin') {
      return location.pathname === to;
    }
    return location.pathname.startsWith(to);
  };

  const logoSrc = `${import.meta.env.BASE_URL}images/medwallet-logo.webp`;

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 py-5 border-b border-slate-200">
        <Link to="/" className="flex items-center gap-2.5 group">
          <img
            src={logoSrc}
            alt="MedWallet logo"
            className="w-9 h-9 rounded-lg object-contain shrink-0"
            onError={(event) => {
              event.currentTarget.style.display = 'none';
            }}
          />
          <span className="font-display font-bold text-lg tracking-tight text-slate-900 whitespace-nowrap">
            MedWallet
          </span>
        </Link>
        <div className="mt-3 pt-3 border-t border-slate-100">
          <p className="text-xs font-semibold text-teal-800 truncate">{portalTitle}</p>
          <p className="text-xs text-slate-500 truncate mt-0.5">{portalSubtitle}</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Portal navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-emerald-50 text-teal-900 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-teal-700' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="text-xs font-mono tabular-nums font-semibold text-teal-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-2">
        {session && (
          <div className="px-2 py-1.5">
            <p className="text-xs font-semibold text-slate-900 truncate">{session.displayName}</p>
            <p className="text-xs text-slate-500 font-mono truncate">{session.email}</p>
          </div>
        )}
        <div className="flex flex-col gap-1">
          <Link
            to="/login"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-teal-700 shrink-0" />
            <span>Switch Portal Role</span>
          </Link>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors text-left"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Reset Demo Data</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors text-left"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 p-2 text-slate-500 hover:text-slate-900"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">
                MedWallet Network <span aria-hidden="true">·</span> {portalTitle}
              </p>
              <h1 className="text-sm sm:text-base font-display font-semibold text-slate-900 truncate">
                {breadcrumb}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerAction}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
