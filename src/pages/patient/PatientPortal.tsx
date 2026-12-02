import React, { useMemo, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  CreditCard,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Pill,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Upload,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useEHR } from '../../context/EHRContext';
import { PortalShell, NavItem } from '../../components/PortalShell';
import { DigitalHealthCard } from '../../components/DigitalHealthCard';
import { RecordDetailModal } from '../../components/RecordDetailModal';
import { DEMO_IMAGES } from '../../data/seedData';
import {
  MedicalRecord,
  Patient,
  RECORD_CATEGORIES,
  RecordCategory,
  UploadedReport,
} from '../../types/ehr';

export function PatientPortal() {
  const {
    session,
    patients,
    records,
    consents,
    auditLogs,
    login,
    updateConsentStatus,
    addMedicalRecord,
  } = useEHR();
  const navigate = useNavigate();

  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);

  const activePatient = useMemo(() => {
    if (session?.role === 'patient') {
      return patients.find((p) => p.id === session.userId) || null;
    }
    return null;
  }, [session, patients]);

  const patientRecords = useMemo(
    () =>
      records
        .filter((r) => r.patientId === activePatient?.id)
        .sort((a, b) => b.visitDate.localeCompare(a.visitDate)),
    [records, activePatient?.id]
  );

  const patientConsents = useMemo(
    () => consents.filter((c) => c.patientId === activePatient?.id),
    [consents, activePatient?.id]
  );

  const pendingConsents = patientConsents.filter((c) => c.status === 'pending');

  const patientLogs = useMemo(
    () => auditLogs.filter((l) => l.patientId === activePatient?.id),
    [auditLogs, activePatient?.id]
  );

  const navItems: NavItem[] = [
    { label: 'Overview', to: '/patient', icon: LayoutDashboard },
    { label: 'Medical Timeline', to: '/patient/timeline', icon: Clock },
    { label: 'Records Vault (10)', to: '/patient/records', icon: FolderOpen },
    { label: 'Health ID Card', to: '/patient/health-card', icon: CreditCard },
    {
      label: 'Consent & Privacy',
      to: '/patient/consent',
      icon: ShieldCheck,
      badge: pendingConsents.length,
    },
  ];

  const distinctHospitals = new Set(patientRecords.map((r) => r.hospitalId)).size;
  const totalConsultations = patientRecords.filter(
    (r) => r.category === 'Consultation History'
  ).length;
  const totalPrescriptions = patientRecords.reduce(
    (acc, r) => acc + r.prescriptions.length,
    0
  );
  const totalLabReports = patientRecords.filter(
    (r) =>
      r.category === 'Laboratory Reports' ||
      r.category === 'X-Ray Reports' ||
      r.category === 'MRI / CT Scan Reports'
  ).length;

  // Keep the authentication guard after hooks so signing in never changes hook order.
  if (!activePatient) return <PatientEntryScreen />;

  return (
    <PortalShell
      portalTitle="Patient Portal"
      portalSubtitle={activePatient.id}
      navItems={navItems}
      breadcrumb={`${activePatient.fullName} · Unified Health Profile`}
      headerAction={
        <Link
          to="/patient/health-card"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap"
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Health ID Card</span>
        </Link>
      }
    >
      <Routes>
        <Route
          index
          element={
            <PatientOverview
              patient={activePatient}
              records={patientRecords}
              pendingConsents={pendingConsents}
              stats={{
                distinctHospitals,
                totalConsultations,
                totalPrescriptions,
                totalLabReports,
              }}
              onApproveConsent={(id) => updateConsentStatus(id, 'approved')}
              onRevokeConsent={(id) => updateConsentStatus(id, 'revoked')}
              onSelectRecord={setSelectedRecord}
              onOpenConsent={() => navigate('/patient/consent')}
            />
          }
        />
        <Route
          path="timeline"
          element={
            <PatientTimeline
              records={patientRecords}
              onSelectRecord={setSelectedRecord}
            />
          }
        />
        <Route
          path="records"
          element={
            <PatientRecordsVault
              patientId={activePatient.id}
              records={patientRecords}
              onSelectRecord={setSelectedRecord}
              onUploadRecord={addMedicalRecord}
            />
          }
        />
        <Route
          path="health-card"
          element={
            <div className="max-w-2xl space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Digital Patient Health ID Card
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Present this QR code or unique Patient ID at any registered hospital reception to
                  link visits into your unified history.
                </p>
              </div>
              <DigitalHealthCard patient={activePatient} />
            </div>
          }
        />
        <Route
          path="consent"
          element={
            <PatientConsentManager
              consents={patientConsents}
              logs={patientLogs}
              onApprove={(id) => updateConsentStatus(id, 'approved')}
              onRevoke={(id) => updateConsentStatus(id, 'revoked')}
            />
          }
        />
      </Routes>

      <RecordDetailModal
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
      />
    </PortalShell>
  );
}


/**
 * Independent patient onboarding. The patient gets one global MedWallet ID;
 * hospitals only use that ID to attach visit records to the same profile.
 */
function PatientEntryScreen() {
  const { registerPatient, login } = useEHR();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [error, setError] = useState('');
  const [createdPatient, setCreatedPatient] = useState<Patient | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    dob: '',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    mobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    bloodGroup: 'Unknown',
    address: '',
    emergencyContact: '',
  });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });

  const update = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleRegister = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must contain at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }
    if (!/^[0-9+()\s-]{10,16}$/.test(form.mobile.trim())) {
      setError('Please enter a valid mobile number.');
      return;
    }

    try {
      const patient = registerPatient({
        fullName: form.fullName,
        dob: form.dob,
        gender: form.gender,
        mobile: form.mobile,
        email: form.email,
        password: form.password,
        bloodGroup: form.bloodGroup as Patient['bloodGroup'],
        address: form.address,
        emergencyContact: form.emergencyContact,
      });
      setCreatedPatient(patient);
      setLoginForm({ email: patient.email, password: form.password });
    } catch (registrationError) {
      setError(
        registrationError instanceof Error
          ? registrationError.message
          : 'Unable to complete registration. Please try again.'
      );
    }
  };

  const handleLogin = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const result = login('patient', loginForm.email, loginForm.password);
    if (!result.ok) {
      setError(result.error || 'Unable to sign in. Check your email and password.');
      return;
    }
    navigate('/patient');
  };

  const continueToPortal = () => {
    if (!createdPatient) return;
    const result = login('patient', createdPatient.email, loginForm.password);
    if (!result.ok) {
      setMode('login');
      setError(result.error || 'Registration completed. Please sign in.');
      return;
    }
    navigate('/patient');
  };

  const fieldClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100';
  const labelClass = 'mb-1.5 block text-xs font-semibold text-slate-700';

  return (
    <div className="min-h-screen bg-[#f3f8f7] px-4 py-8 sm:py-12">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-[0.85fr_1.15fr]">
        <aside className="relative flex flex-col justify-between overflow-hidden bg-[#0f766e] p-7 text-white sm:p-9">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border-[30px] border-white/10" />
          <div className="absolute -bottom-20 -left-16 h-64 w-64 rounded-full border-[35px] border-white/10" />
          <div className="relative">
            <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-100">
              MedWallet · Unified Health ID
            </p>
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight sm:text-4xl">
              Your health records. One identity.
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-teal-50">
              Register once and receive a permanent Patient ID. Use the same ID at every
              participating hospital and keep your medical history connected.
            </p>
          </div>
          <div className="relative mt-10 space-y-4">
            {[
              'One-time patient registration',
              'Permanent unique MedWallet ID',
              'Same ID at every hospital',
              'You control hospital record access',
            ].map((item, index) => (
              <div key={item} className="flex items-center gap-3 text-sm text-white">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-bold">
                  {index + 1}
                </span>
                {item}
              </div>
            ))}
          </div>
          <p className="relative mt-10 text-[11px] text-teal-100">
            Demo mode stores registration data in this browser only.
          </p>
        </aside>

        <main className="p-5 sm:p-8 lg:p-10">
          <div className="mb-7 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                Patient account
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
                {createdPatient ? 'Registration successful' : mode === 'register' ? 'Create your account' : 'Welcome back'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {createdPatient
                  ? 'Your permanent MedWallet Patient ID has been generated.'
                  : mode === 'register'
                    ? 'Register independently — no hospital selection is required.'
                    : 'Sign in using your registered email and password.'}
              </p>
            </div>
            {!createdPatient && (
              <div className="flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(''); }}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${mode === 'register' ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-500'}`}
                >
                  Register
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); }}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${mode === 'login' ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-500'}`}
                >
                  Sign in
                </button>
              </div>
            )}
          </div>

          {error && (
            <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {createdPatient ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                  <Check className="h-5 w-5" /> Patient registered successfully
                </div>
                <p className="mt-4 text-xs font-medium uppercase tracking-wider text-slate-500">
                  Your permanent MedWallet Patient ID
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-2xl font-bold tracking-wide text-teal-900">
                    {createdPatient.id}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(createdPatient.id)}
                    className="rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-emerald-100"
                  >
                    Copy ID
                  </button>
                </div>
                <p className="mt-3 text-xs leading-5 text-emerald-900">
                  Save this ID and show it whenever you visit a participating hospital. Do not
                  register again at another hospital.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-semibold text-slate-900">{createdPatient.fullName}</p>
                <p className="mt-1 text-xs text-slate-500">{createdPatient.email} · {createdPatient.mobile}</p>
              </div>
              <button
                type="button"
                onClick={continueToPortal}
                className="w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
              >
                Continue to My Patient Portal
              </button>
            </div>
          ) : mode === 'register' ? (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Full name *</label>
                  <input required value={form.fullName} onChange={(e) => update('fullName', e.target.value)} className={fieldClass} placeholder="Enter your full name" autoComplete="name" />
                </div>
                <div>
                  <label className={labelClass}>Date of birth *</label>
                  <input required type="date" value={form.dob} onChange={(e) => update('dob', e.target.value)} className={fieldClass} max={new Date().toISOString().slice(0, 10)} />
                </div>
                <div>
                  <label className={labelClass}>Gender *</label>
                  <select required value={form.gender} onChange={(e) => update('gender', e.target.value)} className={fieldClass}>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Mobile number *</label>
                  <input required type="tel" value={form.mobile} onChange={(e) => update('mobile', e.target.value)} className={fieldClass} placeholder="10-digit mobile number" autoComplete="tel" />
                </div>
                <div>
                  <label className={labelClass}>Email address *</label>
                  <input required type="email" value={form.email} onChange={(e) => update('email', e.target.value)} className={fieldClass} placeholder="you@example.com" autoComplete="email" />
                </div>
                <div>
                  <label className={labelClass}>Blood group</label>
                  <select value={form.bloodGroup} onChange={(e) => update('bloodGroup', e.target.value)} className={fieldClass}>
                    {['Unknown', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => <option key={group}>{group}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Emergency contact</label>
                  <input type="tel" value={form.emergencyContact} onChange={(e) => update('emergencyContact', e.target.value)} className={fieldClass} placeholder="Emergency phone number" />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Address</label>
                  <textarea rows={2} value={form.address} onChange={(e) => update('address', e.target.value)} className={fieldClass} placeholder="Your residential address" />
                </div>
                <div>
                  <label className={labelClass}>Create password *</label>
                  <input required minLength={6} type="password" value={form.password} onChange={(e) => update('password', e.target.value)} className={fieldClass} autoComplete="new-password" placeholder="At least 6 characters" />
                </div>
                <div>
                  <label className={labelClass}>Confirm password *</label>
                  <input required minLength={6} type="password" value={form.confirmPassword} onChange={(e) => update('confirmPassword', e.target.value)} className={fieldClass} autoComplete="new-password" placeholder="Re-enter password" />
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
                Your MedWallet ID is generated once after registration. Hospitals will use this same ID
                to add visit records to your profile.
              </div>
              <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800">
                <UserPlus className="h-4 w-4" /> Create Patient Account
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className={labelClass}>Email address</label>
                <input required type="email" value={loginForm.email} onChange={(e) => setLoginForm((v) => ({ ...v, email: e.target.value }))} className={fieldClass} autoComplete="email" placeholder="Registered email address" />
              </div>
              <div>
                <label className={labelClass}>Password</label>
                <input required type="password" value={loginForm.password} onChange={(e) => setLoginForm((v) => ({ ...v, password: e.target.value }))} className={fieldClass} autoComplete="current-password" placeholder="Your password" />
              </div>
              <button type="submit" className="w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800">
                Sign in to Patient Portal
              </button>
              <p className="text-center text-xs text-slate-500">
                New to MedWallet?{' '}
                <button type="button" onClick={() => { setMode('register'); setError(''); }} className="font-semibold text-teal-800 hover:underline">
                  Create a patient account
                </button>
              </p>
            </form>
          )}
          <p className="mt-7 text-center text-[11px] leading-5 text-slate-400">
            By continuing, you agree to use your MedWallet Patient ID responsibly and share medical
            records with hospitals only through the platform's consent process.
          </p>
        </main>
      </div>
    </div>
  );
}

function PatientOverview({
  patient,
  records,
  pendingConsents,
  stats,
  onApproveConsent,
  onRevokeConsent,
  onSelectRecord,
  onOpenConsent,
}: {
  patient: NonNullable<ReturnType<typeof useEHR>['patients'][number]>;
  records: MedicalRecord[];
  pendingConsents: ReturnType<typeof useEHR>['consents'];
  stats: {
    distinctHospitals: number;
    totalConsultations: number;
    totalPrescriptions: number;
    totalLabReports: number;
  };
  onApproveConsent: (id: string) => void;
  onRevokeConsent: (id: string) => void;
  onSelectRecord: (rec: MedicalRecord) => void;
  onOpenConsent: () => void;
}) {
  const [imgErr, setImgErr] = useState(false);

  return (
    <div className="space-y-6">
      {/* Pending Consent Action Banner */}
      {pendingConsents.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-teal-800 mt-0.5 shrink-0" />
              <div>
                <h2 className="font-display text-sm font-bold text-teal-950">
                  {pendingConsents.length} Pending Hospital Access{' '}
                  {pendingConsents.length === 1 ? 'Request' : 'Requests'}
                </h2>
                <p className="text-xs text-teal-900 mt-0.5">
                  Review and authorize facilities requesting read/write access to your unified
                  medical records.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenConsent}
              className="text-xs font-semibold text-teal-900 hover:underline self-start sm:self-center whitespace-nowrap"
            >
              Manage All Consents
            </button>
          </div>

          <div className="space-y-2">
            {pendingConsents.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-lg border border-emerald-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{c.hospitalName}</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Purpose: {c.purpose} <span aria-hidden="true">·</span> Requested{' '}
                    {new Date(c.requestedAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRevokeConsent(c.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => onApproveConsent(c.id)}
                    className="px-3.5 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
                  >
                    Approve Access
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Patient Profile Summary */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          {!imgErr && patient.avatarUrl ? (
            <img
              src={patient.avatarUrl}
              alt={patient.fullName}
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <User className="w-7 h-7 text-teal-700" />
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-teal-800 tabular-nums">
                {patient.id}
              </span>
              <span aria-hidden="true">·</span>
              <span>Blood Group {patient.bloodGroup}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">DOB {patient.dob}</span>
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
              {patient.fullName}
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              {patient.mobile} <span aria-hidden="true">·</span> {patient.email}{' '}
              <span aria-hidden="true">·</span> Emergency: {patient.emergencyContact}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/patient/timeline"
            className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Full Timeline
          </Link>
          <Link
            to="/patient/consent"
            className="px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-teal-900 hover:bg-emerald-100"
          >
            Consent Settings
          </Link>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Total Hospital Visits</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {records.length}
          </p>
          <p className="text-xs text-teal-800 mt-1 tabular-nums">
            Across {stats.distinctHospitals} {stats.distinctHospitals === 1 ? 'hospital' : 'hospitals'}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Total Consultations</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {stats.totalConsultations}
          </p>
          <p className="text-xs text-slate-500 mt-1">Outpatient & specialist</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Total Prescriptions</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {stats.totalPrescriptions}
          </p>
          <p className="text-xs text-slate-500 mt-1">Active & historical Rx</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Lab & Diagnostic Reports</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {stats.totalLabReports}
          </p>
          <p className="text-xs text-slate-500 mt-1">Blood tests, X-Rays & MRI</p>
        </div>
      </div>

      {/* Clinical Summary Grid: Current Medications, Known Allergies, Upcoming Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Current Medications
            </h3>
            <Pill className="w-4 h-4 text-teal-700" />
          </div>
          {patient.currentMedications.length > 0 ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {patient.currentMedications.map((med, i) => (
                <li key={i} className="py-2.5 text-slate-700">
                  {med}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 py-3">No active medications documented.</p>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-bold text-slate-900">Known Allergies</h3>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          {patient.allergies.length > 0 ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {patient.allergies.map((allergy, i) => (
                <li key={i} className="py-2.5 font-medium text-amber-900">
                  {allergy}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 py-3">No known drug or food allergies.</p>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Upcoming Appointments
            </h3>
            <Calendar className="w-4 h-4 text-teal-700" />
          </div>
          {patient.upcomingAppointments.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {patient.upcomingAppointments.map((apt) => (
                <div key={apt.id} className="py-2.5">
                  <p className="text-xs font-mono font-semibold text-teal-800 tabular-nums">
                    {apt.date} · {apt.time}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">
                    {apt.hospitalName}
                  </p>
                  <p className="text-xs text-slate-600">
                    {apt.doctorName} ({apt.department})
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-3">No upcoming scheduled appointments.</p>
          )}
        </div>
      </div>

      {/* Unified Chronological Timeline Preview */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Recent Cross-Hospital Medical History
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chronological records aggregated from all authorized facilities
            </p>
          </div>
          <Link
            to="/patient/timeline"
            className="text-xs font-semibold text-teal-800 hover:underline whitespace-nowrap"
          >
            View Complete Timeline
          </Link>
        </div>

        {records.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No medical records recorded yet under your Patient ID.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {records.slice(0, 5).map((rec) => (
              <div
                key={rec.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums font-medium text-teal-800">
                      {rec.visitDate}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-700">{rec.hospitalName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rec.category}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-1">{rec.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">
                    {rec.doctorName} — {rec.diagnosis}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectRecord(rec)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-teal-800 hover:bg-emerald-50 transition-colors self-start sm:self-center shrink-0"
                >
                  Open Record
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PatientTimeline({
  records,
  onSelectRecord,
}: {
  records: MedicalRecord[];
  onSelectRecord: (rec: MedicalRecord) => void;
}) {
  const [hospitalFilter, setHospitalFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const hospitalNames = useMemo(
    () => Array.from(new Set(records.map((r) => r.hospitalName))),
    [records]
  );

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (hospitalFilter !== 'ALL' && r.hospitalName !== hospitalFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.title.toLowerCase().includes(q) ||
          r.diagnosis.toLowerCase().includes(q) ||
          r.doctorName.toLowerCase().includes(q) ||
          r.hospitalName.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [records, hospitalFilter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Complete Medical History Timeline
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Unified chronological log of every consultation, test, scan, and prescription across
            all hospitals.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search diagnosis, doctor, medicine, or hospital..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>
        <select
          value={hospitalFilter}
          onChange={(e) => setHospitalFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
        >
          <option value="ALL">All Participating Hospitals</option>
          {hospitalNames.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
      </div>

      {/* Timeline Feed */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No records match your current search or hospital filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((rec) => (
            <div
              key={rec.id}
              className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 hover:border-teal-300 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-teal-800 tabular-nums">
                      {rec.visitDate}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-800">{rec.hospitalName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rec.doctorName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 font-medium">{rec.category}</span>
                  </div>

                  <h3 className="font-display text-base font-bold text-slate-900">
                    {rec.title}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-sm">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">Diagnosis</p>
                      <p className="text-slate-700 mt-0.5">{rec.diagnosis}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500">Treatment</p>
                      <p className="text-slate-700 mt-0.5">{rec.treatment}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-2 text-xs text-slate-500">
                    <span>
                      Prescriptions: <strong className="text-slate-800 tabular-nums">{rec.prescriptions.length}</strong>
                    </span>
                    <span>
                      Reports Attached: <strong className="text-slate-800 tabular-nums">{rec.reports.length}</strong>
                    </span>
                    <span className="truncate max-w-md">
                      Follow-up: <span className="text-slate-700">{rec.followUpInstructions}</span>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectRecord(rec)}
                  className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors shrink-0 self-start"
                >
                  Inspect Full Record
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PatientRecordsVault({
  patientId,
  records,
  onSelectRecord,
  onUploadRecord,
}: {
  patientId: string;
  records: MedicalRecord[];
  onSelectRecord: (rec: MedicalRecord) => void;
  onUploadRecord: ReturnType<typeof useEHR>['addMedicalRecord'];
}) {
  const [activeCategory, setActiveCategory] = useState<RecordCategory>('Consultation History');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  // Upload simulation state
  const [title, setTitle] = useState('');
  const [hospitalName, setHospitalName] = useState('Self-Uploaded External Clinic');
  const [doctorName, setDoctorName] = useState('Dr. External Specialist');
  const [visitDate, setVisitDate] = useState('2026-11-20');
  const [diagnosis, setDiagnosis] = useState('');
  const [fileName, setFileName] = useState('External_Medical_Report_2026.pdf');
  const [fileType, setFileType] = useState<'PDF' | 'IMAGE'>('PDF');

  const categoryRecords = useMemo(
    () => records.filter((r) => r.category === activeCategory),
    [records, activeCategory]
  );

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const cat of RECORD_CATEGORIES) {
      map[cat] = records.filter((r) => r.category === cat).length;
    }
    return map;
  }, [records]);

  const handleSimulatedFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileName(f.name);
    setFileType(f.type.startsWith('image/') ? 'IMAGE' : 'PDF');
  };

  const handleCreateUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const report: UploadedReport = {
      id: `RPT-${Date.now().toString().slice(-5)}`,
      fileName,
      fileType,
      sizeLabel: fileType === 'IMAGE' ? '1.4 MB' : '540 KB',
      uploadedAt: new Date().toISOString(),
      previewUrl: fileType === 'IMAGE' ? DEMO_IMAGES.xrayChest : undefined,
      summaryText: diagnosis || 'Patient-uploaded external medical document.',
    };

    onUploadRecord({
      patientId,
      category: activeCategory,
      title: title.trim(),
      hospitalId: 'HOSP-EXT',
      hospitalName: hospitalName.trim() || 'Self-Uploaded External Clinic',
      doctorName: doctorName.trim() || 'External Clinician',
      department: activeCategory,
      visitDate,
      diagnosis: diagnosis.trim() || 'External clinical report uploaded by patient.',
      treatment: 'Attached for unified longitudinal physician review.',
      prescriptions: [],
      reports: [report],
      followUpInstructions: 'Share with attending specialist during next visit.',
    });

    setTitle('');
    setDiagnosis('');
    setUploadModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Medical Records Management (10 Categories)
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Structured EHR sections covering clinical visits, labs, imaging, procedures, and
            medications.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setUploadModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Upload External Report</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 10 Category Selector */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-2 space-y-1">
          {RECORD_CATEGORIES.map((cat, idx) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors text-left ${
                  active
                    ? 'bg-emerald-50 text-teal-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="truncate">
                  {String(idx + 1).padStart(2, '0')}. {cat}
                </span>
                <span className="font-mono tabular-nums text-[11px] text-slate-500">
                  {categoryCounts[cat] || 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Category Records Table */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                {activeCategory}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {categoryRecords.length} {categoryRecords.length === 1 ? 'record' : 'records'} in
                this section
              </p>
            </div>
            <FileText className="w-4 h-4 text-teal-700" />
          </div>

          {categoryRecords.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-600">
                No entries found in <strong>{activeCategory}</strong> yet.
              </p>
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Simulated PDF / Image</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {categoryRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums text-teal-800 font-semibold">
                        {rec.visitDate}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-700">{rec.hospitalName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{rec.doctorName}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{rec.title}</p>
                    <p className="text-xs text-slate-600 line-clamp-2">{rec.diagnosis}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectRecord(rec)}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-teal-800 hover:bg-emerald-50 shrink-0 self-start sm:self-center"
                  >
                    View Details
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Simulated Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Upload Report to {activeCategory}
              </h3>
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Report / Record Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., External Thyroid Ultrasound Report"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Facility / Lab Name
                  </label>
                  <input
                    type="text"
                    value={hospitalName}
                    onChange={(e) => setHospitalName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Findings / Summary
                </label>
                <textarea
                  rows={2}
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="Enter key findings or lab values..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  Attachment Simulation (PDF or Diagnostic Image)
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-100">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Choose Local File</span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={handleSimulatedFilePick}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setFileName('Sample_Diagnostic_Scan.jpg');
                      setFileType('IMAGE');
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs text-teal-800 hover:bg-emerald-50"
                  >
                    Attach Sample X-Ray Image
                  </button>
                </div>
                <p className="text-xs font-mono text-slate-600">
                  Selected: {fileName} ({fileType})
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
                >
                  Save to Medical Vault
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function PatientConsentManager({
  consents,
  logs,
  onApprove,
  onRevoke,
}: {
  consents: ReturnType<typeof useEHR>['consents'];
  logs: ReturnType<typeof useEHR>['auditLogs'];
  onApprove: (id: string) => void;
  onRevoke: (id: string) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          Patient Consent & Privacy Governance
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Approve or revoke hospital permissions and audit every clinician access timestamp and
          purpose.
        </p>
      </div>

      {/* Hospital Permissions Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="font-display text-base font-bold text-slate-900">
            Hospital Access Permissions
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Only hospitals with &ldquo;Approved&rdquo; status can view your longitudinal medical
            history.
          </p>
        </div>

        {consents.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No hospitals have requested access to your records yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {consents.map((c) => (
              <div
                key={c.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`font-semibold ${
                        c.status === 'approved'
                          ? 'text-emerald-700'
                          : c.status === 'pending'
                          ? 'text-amber-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {c.status === 'approved'
                        ? 'Authorized'
                        : c.status === 'pending'
                        ? 'Pending Approval'
                        : 'Access Revoked'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      Updated {new Date(c.updatedAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{c.hospitalName}</p>
                  <p className="text-xs text-slate-600">Purpose: {c.purpose}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {c.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => onApprove(c.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve Access</span>
                    </button>
                  )}
                  {c.status !== 'revoked' && (
                    <button
                      type="button"
                      onClick={() => onRevoke(c.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Revoke Access</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Record Access Audit Log */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="font-display text-base font-bold text-slate-900">
            Access & Consent Audit History
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable log of who accessed your medical history, when, and for what clinical purpose.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Date & Time</th>
                <th className="py-3 px-4 font-semibold">Hospital / Actor</th>
                <th className="py-3 px-4 font-semibold">Event</th>
                <th className="py-3 px-4 font-semibold">Purpose of Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} className={log.isEmergency ? 'bg-amber-50/70' : ''}>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-900">
                      {log.hospitalName || 'MedWallet Platform'}
                    </p>
                    <p className="text-xs text-slate-500">{log.actorName}</p>
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                    <span
                      className={
                        log.isEmergency
                          ? 'text-rose-700'
                          : log.action === 'CONSENT_REVOKED'
                          ? 'text-amber-700'
                          : 'text-teal-800'
                      }
                    >
                      {log.action.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">{log.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
