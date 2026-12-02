import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, ShieldCheck, UserCheck } from 'lucide-react';
import { useEHR } from '../context/EHRContext';
import { UserRole } from '../types/ehr';

export function LoginPage() {
  const { role: routeRole } = useParams<{ role?: string }>();
  const { login, hospitals } = useEHR();
  const navigate = useNavigate();

  const initialRole: UserRole =
    routeRole === 'hospital' || routeRole === 'admin' || routeRole === 'patient'
      ? routeRole
      : 'patient';

  const [role, setRole] = useState<UserRole>(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (routeRole === 'hospital' || routeRole === 'admin' || routeRole === 'patient') {
      setRole(routeRole);
    }
  }, [routeRole]);

  useEffect(() => {
    setError('');
    if (role === 'patient') {
      setEmail('patient@demo.com');
      setPassword('patient123');
    } else if (role === 'hospital') {
      setEmail('hospital@demo.com');
      setPassword('hospital123');
    } else {
      setEmail('admin@demo.com');
      setPassword('admin123');
    }
  }, [role]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = login(role, email, password);
    if (!result.ok) {
      setError(result.error || 'Authentication failed.');
      return;
    }
    if (role === 'patient') navigate('/patient');
    if (role === 'hospital') navigate('/hospital');
    if (role === 'admin') navigate('/admin');
  };

  const approvedHospitals = hospitals.filter((h) => h.status === 'approved');
  const logoSrc = `${import.meta.env.BASE_URL}images/medwallet-logo.png`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between">
        <Link
          to="/"
          className="flex items-center"
          aria-label="MedWallet home"
        >
          <img
            src={logoSrc}
            alt="MedWallet"
            className="h-12 w-auto max-w-[200px] object-contain object-left"
            onError={(event) => {
              event.currentTarget.style.display = 'none';
            }}
          />
        </Link>

        <Link
          to="/register"
          className="text-xs font-semibold text-teal-800 hover:underline whitespace-nowrap"
        >
          New Patient Registration
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>

          <h1 className="font-display text-2xl font-bold text-slate-900">Portal Sign In</h1>
          <p className="text-sm text-slate-600 mt-1">
            Select a role portal to sign in with demo or newly registered credentials.
          </p>

          {/* Role Switcher */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl mt-6">
            <button
              type="button"
              onClick={() => setRole('patient')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                role === 'patient'
                  ? 'bg-white text-teal-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Patient</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('hospital')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                role === 'hospital'
                  ? 'bg-white text-teal-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Hospital</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('admin')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                role === 'admin'
                  ? 'bg-white text-teal-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Super Admin</span>
            </button>
          </div>

          {error && (
            <div className="mt-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors"
            >
              Sign In to {role === 'patient' ? 'Patient' : role === 'hospital' ? 'Hospital' : 'Super Admin'} Portal
            </button>
          </form>

          {/* Quick Demo Helpers */}
          <div className="mt-6 pt-5 border-t border-slate-200 space-y-2.5">
            <p className="text-xs font-semibold text-slate-500">Quick Demo Presets</p>
            {role === 'patient' && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('patient@demo.com');
                    setPassword('patient123');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-teal-900"
                >
                  Arun Kumar (MED-2026-000001)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('priya.nair@demo.com');
                    setPassword('patient123');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-teal-900"
                >
                  Priya Nair (MED-2026-000002)
                </button>
              </div>
            )}

            {role === 'hospital' && (
              <div className="flex flex-wrap gap-2">
                {approvedHospitals.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      setEmail(h.email);
                      setPassword(h.password);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-teal-900"
                  >
                    {h.name}
                  </button>
                ))}
              </div>
            )}

            {role === 'admin' && (
              <p className="text-xs font-mono text-slate-600">
                admin@demo.com Â· admin123
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

