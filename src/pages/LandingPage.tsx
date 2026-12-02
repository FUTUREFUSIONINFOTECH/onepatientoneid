import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  Lock,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useEHR } from '../context/EHRContext';
import { DEMO_IMAGES } from '../data/seedData';
import { UserRole } from '../types/ehr';

export function LandingPage() {
  const { patients, hospitals, doctors, records, login, resetDemoData } = useEHR();
  const navigate = useNavigate();
  const [heroImgError, setHeroImgError] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  const approvedHospitalsCount = hospitals.filter((h) => h.status === 'approved').length;

  const handleQuickDemoLogin = (
    role: UserRole,
    email: string,
    password: string,
    redirectPath: string
  ) => {
    const res = login(role, email, password);
    if (res.ok) {
      navigate(redirectPath);
    }
  };

  const handleReset = () => {
    resetDemoData();
    setResetNotice(true);
    setTimeout(() => setResetNotice(false), 3000);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <img
              src={`${import.meta.env.BASE_URL}images/medwallet-logo.png`}
              alt="MedWallet"
              className="h-11 w-auto max-w-[190px] object-contain"
            />
          </Link>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            aria-label="Primary navigation"
          >
            <a
              href="#portals"
              className="hover:text-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Portals
            </a>
            <a
              href="#demo-flow"
              className="hover:text-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Demo Flow
            </a>
            <Link
              to="/register"
              className="hover:text-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Register Patient
            </Link>
            <a
              href="#credentials"
              className="hover:text-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Credentials
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link to="/patient-app" className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100">
              <Activity className="h-3.5 w-3.5" /> Patient App
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Portal Login</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-[1240px] mx-auto px-4 sm:px-8 pt-10 pb-10 lg:pt-14 lg:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center py-2">
              <p className="text-xs font-semibold text-teal-800 tracking-wide">
                Unified Healthcare Record Network <span aria-hidden="true">Â·</span> Interactive Demo
              </p>

              <h1
                className="font-display font-bold text-slate-900 tracking-tight mt-3 leading-[1.12]"
                style={{ fontSize: 'clamp(2.15rem, 3.8vw, 3.25rem)', textWrap: 'balance' }}
              >
                One Patient. One ID. One Complete Medical History.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed mt-5 max-w-2xl">
                Issue every patient a permanent unique Health ID that connects consultations,
                prescriptions, lab assays, and imaging across participating hospitals under
                strict patient-approved consent.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 mt-7">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Register New Patient</span>
                </Link>

                <a
                  href="#portals"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <span>Explore 3 Demo Portals</span>
                </a>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
                <span>Consent-Gated Record Sharing</span>
                <span aria-hidden="true">Â·</span>
                <span>10 Clinical Record Categories</span>
                <span aria-hidden="true">Â·</span>
                <span>Immutable Cross-Hospital Audit Trail</span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[320px] rounded-2xl overflow-hidden border border-slate-200 bg-emerald-50">
                {!heroImgError ? (
                  <img
                    src={DEMO_IMAGES.clinicHero}
                    alt="Contemporary multispeciality medical facility atrium"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-emerald-50 to-teal-100">
                    <Building2 className="w-12 h-12 text-teal-700 mb-3" />
                    <p className="font-display font-semibold text-teal-900">
                      MedWallet Connected Hospital Network
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Live KPI Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70">
              <p className="text-xs text-slate-500">Registered Patients</p>
              <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {patients.length}
              </p>
              <p className="text-xs text-teal-800 mt-1">Unique MED-2026 IDs</p>
            </div>
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70">
              <p className="text-xs text-slate-500">Approved Hospitals</p>
              <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {approvedHospitalsCount}
              </p>
              <p className="text-xs text-teal-800 mt-1">Multi-city network</p>
            </div>
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70">
              <p className="text-xs text-slate-500">Credentialed Doctors</p>
              <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {doctors.length}
              </p>
              <p className="text-xs text-teal-800 mt-1">Active specialists</p>
            </div>
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70">
              <p className="text-xs text-slate-500">Unified Medical Records</p>
              <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {records.length}
              </p>
              <p className="text-xs text-teal-800 mt-1">10 clinical categories</p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-4 pb-12 sm:px-8">
          <div className="flex flex-col gap-4 rounded-2xl border border-teal-100 bg-teal-50/70 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-teal-800">New Â· Patient mobile experience</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">Your health records, ready on your phone.</h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-600">Open the mobile app preview to access your Health ID, medical records and privacy approvals in a smartphone-friendly experience.</p>
            </div>
            <Link to="/patient-app" className="inline-flex shrink-0 items-center justify-center rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800">Open Patient App <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </div>
        </section>

        {/* Three Portals Section */}
        <section id="portals" className="border-t border-slate-200 bg-slate-50 py-14">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-8">
            <div className="max-w-2xl mb-8">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Three Role-Based Clinical Portals
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-2">
                Launch any portal directly with pre-seeded demo credentials or sign in with your
                own registered patient account.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Patient Portal */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-teal-700 flex items-center justify-center mb-4">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Patient Portal
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Access your digital Health ID card, unified cross-hospital chronological
                    timeline, 10 medical record vaults, and granular hospital consent controls.
                  </p>
                  <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1 font-mono">
                    <p>Email: patient@demo.com</p>
                    <p>Pass: patient123 Â· ID: MED-2026-000001</p>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleQuickDemoLogin('patient', 'patient@demo.com', 'patient123', '/patient')
                    }
                    className="flex-1 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors"
                  >
                    Enter as Arun Kumar
                  </button>
                  <Link
                    to="/login/patient"
                    className="px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Sign In
                  </Link>
                </div>
              </div>

              {/* Hospital Portal */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-teal-700 flex items-center justify-center mb-4">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Hospital Portal
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Look up patients by Unique ID or mobile number, request consent, review
                    external hospital history read-only, add consultations, and log emergencies.
                  </p>
                  <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1 font-mono">
                    <p>City Care: hospital@demo.com / hospital123</p>
                    <p>ABC Multi: abc@demo.com / hospital123</p>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleQuickDemoLogin(
                        'hospital',
                        'abc@demo.com',
                        'hospital123',
                        '/hospital/search'
                      )
                    }
                    className="flex-1 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors"
                  >
                    Enter as ABC Hospital
                  </button>
                  <Link
                    to="/login/hospital"
                    className="px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Sign In
                  </Link>
                </div>
              </div>

              {/* Super Admin Portal */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-teal-700 flex items-center justify-center mb-4">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Super Admin Portal
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Govern hospital onboarding requests, register facilities and clinicians,
                    monitor network-wide records, and inspect real-time compliance audit logs.
                  </p>
                  <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1 font-mono">
                    <p>Email: admin@demo.com</p>
                    <p>Pass: admin123</p>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleQuickDemoLogin('admin', 'admin@demo.com', 'admin123', '/admin')
                    }
                    className="flex-1 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors"
                  >
                    Enter Super Admin
                  </button>
                  <Link
                    to="/login/admin"
                    className="px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Sign In
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cross-Hospital Demo Scenario */}
        <section id="demo-flow" className="max-w-[1240px] mx-auto px-4 sm:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Interactive Cross-Hospital Scenario
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
                Follow the end-to-end clinical workflow using Patient{' '}
                <span className="font-mono font-semibold text-slate-900">MED-2026-000001</span>{' '}
                (Arun Kumar) across City Care Hospital and ABC Multispeciality Hospital.
              </p>

              <div className="mt-6 p-5 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
                  <Lock className="w-4 h-4" />
                  <span>Privacy & Immutability Guarantees</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Hospitals cannot inspect another facility&apos;s records without active patient
                  consent (or a logged Emergency Break-Glass justification), and no hospital can
                  edit or delete records authored by another hospital.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  step: '01. Patient Onboarding',
                  desc: 'Register a new patient to generate a unique MED-2026 ID and QR Health Card, or use Arun Kumar (MED-2026-000001).',
                },
                {
                  step: '02. Hospital Lookup & Request',
                  desc: 'Sign in as ABC Multispeciality Hospital and search MED-2026-000001. Records remain locked until consent is requested.',
                },
                {
                  step: '03. Patient Consent Approval',
                  desc: 'Switch to Arun Kumarâ€™s Patient Portal, open Consent & Privacy, and approve ABC Multispeciality Hospital.',
                },
                {
                  step: '04. Add & Aggregate Timeline',
                  desc: 'ABC Hospital views City Careâ€™s history read-only, adds a new consultation & Rx, and Arun immediately sees both hospitals in one timeline.',
                },
              ].map((item) => (
                <div key={item.step} className="p-5 rounded-xl border border-slate-200 bg-white">
                  <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{item.step}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Credentials Reference */}
        <section id="credentials" className="border-t border-slate-200 bg-slate-50 py-12">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Demo Access Credentials
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  All changes persist in browser localStorage. Reset anytime for a fresh walkthrough.
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors self-start"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{resetNotice ? 'Demo Data Restored' : 'Reset Demo Data'}</span>
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Portal Role</th>
                    <th className="py-3 px-4 font-semibold">Account Identity</th>
                    <th className="py-3 px-4 font-semibold">Email</th>
                    <th className="py-3 px-4 font-semibold">Password</th>
                    <th className="py-3 px-4 font-semibold text-right">Quick Launch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 px-4 font-medium text-slate-900">Patient Portal</td>
                    <td className="py-3 px-4 text-slate-600">
                      Arun Kumar <span className="font-mono text-xs text-teal-800">(MED-2026-000001)</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">patient@demo.com</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">patient123</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickDemoLogin('patient', 'patient@demo.com', 'patient123', '/patient')
                        }
                        className="text-xs font-semibold text-teal-800 hover:underline"
                      >
                        Launch
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium text-slate-900">Hospital Portal (A)</td>
                    <td className="py-3 px-4 text-slate-600">City Care Hospital (Pre-authorized for Arun)</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">hospital@demo.com</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">hospital123</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickDemoLogin(
                            'hospital',
                            'hospital@demo.com',
                            'hospital123',
                            '/hospital'
                          )
                        }
                        className="text-xs font-semibold text-teal-800 hover:underline"
                      >
                        Launch
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium text-slate-900">Hospital Portal (B)</td>
                    <td className="py-3 px-4 text-slate-600">ABC Multispeciality (Consent Request Flow)</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">abc@demo.com</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">hospital123</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickDemoLogin(
                            'hospital',
                            'abc@demo.com',
                            'hospital123',
                            '/hospital/search'
                          )
                        }
                        className="text-xs font-semibold text-teal-800 hover:underline"
                      >
                        Launch
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium text-slate-900">Super Admin Portal</td>
                    <td className="py-3 px-4 text-slate-600">Network Governance Administrator</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">admin@demo.com</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">admin123</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickDemoLogin('admin', 'admin@demo.com', 'admin123', '/admin')
                        }
                        className="text-xs font-semibold text-teal-800 hover:underline"
                      >
                        Launch
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-teal-700" />
            <span>MedWallet Unified Patient Medical Record Platform Â· Client Presentation Demo</span>
          </div>
          <span>Fictional demonstration dataset only Â· No real patient health data</span>
        </div>
      </footer>
    </div>
  );
}

