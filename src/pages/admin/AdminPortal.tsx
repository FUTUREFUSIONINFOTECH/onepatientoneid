import React, { useMemo, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import {
  Activity,
  Building2,
  Check,
  Download,
  FileText,
  LayoutDashboard,
  Plus,
  Search,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { useEHR } from '../../context/EHRContext';
import { NavItem, PortalShell } from '../../components/PortalShell';
import {
  HorizontalBreakdownChart,
  MonthlyActivityChart,
} from '../../components/AnalyticsCharts';
import { DEMO_IMAGES } from '../../data/seedData';
import { AuditAction, HospitalStatus } from '../../types/ehr';

export function AdminPortal() {
  const {
    session,
    patients,
    hospitals,
    doctors,
    records,
    auditLogs,
    hospitalRegistrations,
    login,
    approveHospital,
    rejectHospital,
    registerHospital,
    addDoctor,
  } = useEHR();

  if (session?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-7 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-teal-700 mx-auto" />
          <h1 className="font-display text-xl font-bold text-slate-900">
            Super Admin Authentication Required
          </h1>
          <p className="text-sm text-slate-600">
            Sign in with system administrator credentials (<span className="font-mono text-xs">admin@demo.com</span>) to govern hospitals and audit logs.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => login('admin', 'admin@demo.com', 'admin123')}
              className="flex-1 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
            >
              Demo Login (Super Admin)
            </button>
            <Link
              to="/login/admin"
              className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Go to Admin Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const pendingHospitals = hospitals.filter((h) => h.status === 'pending');

  const navItems: NavItem[] = [
    { label: 'Admin Dashboard', to: '/admin', icon: LayoutDashboard },
    {
      label: 'Manage Hospitals',
      to: '/admin/hospitals',
      icon: Building2,
      badge: pendingHospitals.length,
    },
    { label: 'Manage Patients', to: '/admin/patients', icon: Users },
    { label: 'Hospital Patient Links', to: '/admin/patient-links', icon: Activity },
    { label: 'Doctors Directory', to: '/admin/doctors', icon: Stethoscope },
    { label: 'System Audit Logs', to: '/admin/audit-logs', icon: Activity },
  ];

  return (
    <PortalShell
      portalTitle="Super Admin Portal"
      portalSubtitle="Central Governance Console"
      navItems={navItems}
      breadcrumb="MedWallet Network Governance & Compliance"
      headerAction={
        <Link
          to="/admin/hospitals"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap"
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Hospital Requests ({pendingHospitals.length})</span>
        </Link>
      }
    >
      <Routes>
        <Route
          index
          element={
            <AdminOverview
              patientsCount={patients.length}
              hospitals={hospitals}
              doctorsCount={doctors.length}
              records={records}
              auditLogs={auditLogs}
              hospitalRegistrations={hospitalRegistrations}
              onApproveHospital={approveHospital}
              onRejectHospital={rejectHospital}
            />
          }
        />
        <Route
          path="hospitals"
          element={
            <ManageHospitalsView
              hospitals={hospitals}
              onApprove={approveHospital}
              onReject={rejectHospital}
              onRegisterHospital={registerHospital}
            />
          }
        />
        <Route
          path="patients"
          element={<ManagePatientsView patients={patients} records={records} />}
        />
        <Route
          path="patient-links"
          element={
            <HospitalPatientLinksView
              registrations={hospitalRegistrations}
              patients={patients}
              hospitals={hospitals}
            />
          }
        />
        <Route
          path="doctors"
          element={
            <ManageDoctorsView
              doctors={doctors}
              hospitals={hospitals.filter((h) => h.status === 'approved')}
              onAddDoctor={addDoctor}
            />
          }
        />
        <Route path="audit-logs" element={<AuditLogsView auditLogs={auditLogs} />} />
      </Routes>
    </PortalShell>
  );
}

function AdminOverview({
  patientsCount,
  hospitals,
  doctorsCount,
  records,
  auditLogs,
  hospitalRegistrations,
  onApproveHospital,
  onRejectHospital,
}: {
  patientsCount: number;
  hospitals: ReturnType<typeof useEHR>['hospitals'];
  doctorsCount: number;
  records: ReturnType<typeof useEHR>['records'];
  auditLogs: ReturnType<typeof useEHR>['auditLogs'];
  hospitalRegistrations: ReturnType<typeof useEHR>['hospitalRegistrations'];
  onApproveHospital: (id: string) => void;
  onRejectHospital: (id: string) => void;
}) {
  const approvedHospitals = hospitals.filter((h) => h.status === 'approved');
  const pendingHospitals = hospitals.filter((h) => h.status === 'pending');

  const monthlyData = useMemo(() => {
    const months = [
      { key: '2026-01', label: 'Jan' },
      { key: '2026-02', label: 'Feb' },
      { key: '2026-03', label: 'Mar' },
      { key: '2026-04', label: 'Apr' },
      { key: '2026-05', label: 'May' },
      { key: '2026-06', label: 'Jun' },
    ];
    return months.map((m) => ({
      label: m.label,
      value: records.filter((r) => r.visitDate.startsWith(m.key)).length,
    }));
  }, [records]);

  const hospitalBreakdown = useMemo(() => {
    return approvedHospitals.map((h) => ({
      label: h.name,
      count: records.filter((r) => r.hospitalId === h.id).length,
      total: records.length,
    }));
  }, [approvedHospitals, records]);

  return (
    <div className="space-y-6">
      {/* 4-Column Network KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Total Registered Patients</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {patientsCount}
          </p>
          <p className="text-xs text-teal-800 mt-1">Unique MED-2026 identities</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Registered Hospitals</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {approvedHospitals.length}
          </p>
          <p className="text-xs text-amber-700 mt-1 tabular-nums">
            {pendingHospitals.length} pending verification
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Total Doctors</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {doctorsCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Verified practitioners</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Hospital Patient Registrations</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {hospitalRegistrations.length}
          </p>
          <p className="text-xs text-teal-800 mt-1">Patient-to-hospital links</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Total Medical Records</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {records.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Across 10 EHR categories</p>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-teal-100 bg-teal-50/60 px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">Patient registrations by hospital</p>
          <p className="text-xs text-slate-600 mt-0.5">
            Track the same permanent Patient ID across multiple approved hospitals.
          </p>
        </div>
        <Link to="/admin/patient-links" className="text-xs font-semibold text-teal-800 hover:underline">
          View registrations ({hospitalRegistrations.length})
        </Link>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <MonthlyActivityChart
            title="Unified Medical Records Volume (2026)"
            subtitle="Monthly clinical consultations, lab reports, and imaging uploads"
            data={monthlyData}
          />
        </div>
        <div className="lg:col-span-5">
          <HorizontalBreakdownChart
            title="Records Contribution by Hospital"
            subtitle="Share of longitudinal EHR records authored"
            items={hospitalBreakdown}
          />
        </div>
      </div>

      {/* Hospital Registration Requests Queue + Recent System Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Hospital Registration Requests ({pendingHospitals.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Verify facility credentials before granting patient lookup access
              </p>
            </div>
            <Link
              to="/admin/hospitals"
              className="text-xs font-semibold text-teal-800 hover:underline"
            >
              Manage All
            </Link>
          </div>

          {pendingHospitals.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              All hospital onboarding requests have been processed.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingHospitals.map((h) => (
                <div
                  key={h.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-mono text-xs text-teal-800 font-semibold">
                      {h.registrationNumber}
                    </p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">{h.name}</p>
                    <p className="text-xs text-slate-500">
                      {h.type} · {h.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onRejectHospital(h.id)}
                      className="px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => onApproveHospital(h.id)}
                      className="px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
                    >
                      Approve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Recent System Activity
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Live consent grants, record additions, and emergency overrides
              </p>
            </div>
            <Link
              to="/admin/audit-logs"
              className="text-xs font-semibold text-teal-800 hover:underline"
            >
              Full Audit Log
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {auditLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="p-4 text-xs">
                <div className="flex items-center justify-between text-slate-500 tabular-nums">
                  <span
                    className={`font-semibold ${
                      log.isEmergency ? 'text-rose-700' : 'text-teal-800'
                    }`}
                  >
                    {log.action.replace(/_/g, ' ')}
                  </span>
                  <span className="font-mono">{new Date(log.timestamp).toLocaleString()}</span>
                </div>
                <p className="font-medium text-slate-900 mt-1">{log.purpose}</p>
                <p className="text-slate-500 mt-0.5">
                  Actor: {log.actorName}
                  {log.patientId ? ` · Patient: ${log.patientId}` : ''}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ManageHospitalsView({
  hospitals,
  onApprove,
  onReject,
  onRegisterHospital,
}: {
  hospitals: ReturnType<typeof useEHR>['hospitals'];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onRegisterHospital: ReturnType<typeof useEHR>['registerHospital'];
}) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | HospitalStatus>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [regNo, setRegNo] = useState('');
  const [email, setEmail] = useState('');
  const [type, setType] = useState('Multi-Speciality Hospital');
  const [city, setCity] = useState('Bengaluru');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const filtered = hospitals.filter((h) => statusFilter === 'ALL' || h.status === statusFilter);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !regNo.trim() || !email.trim()) return;
    onRegisterHospital(
      {
        name,
        registrationNumber: regNo,
        email,
        type,
        city,
        phone: phone || '+91 80 4000 1000',
        address: address || `${city} Medical District`,
      },
      true
    );
    setName('');
    setRegNo('');
    setEmail('');
    setPhone('');
    setAddress('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Hospital Registry & Approvals
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Register new healthcare institutions and approve or reject onboarding requests.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Register Hospital</span>
        </button>
      </div>

      {/* Segmented Status Filter */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
        {(['ALL', 'approved', 'pending', 'rejected'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors ${
              statusFilter === st
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {st === 'ALL' ? 'All Facilities' : st}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Registration No.</th>
              <th className="py-3 px-4 font-semibold">Hospital Name</th>
              <th className="py-3 px-4 font-semibold">Type & City</th>
              <th className="py-3 px-4 font-semibold">Portal Email</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((h) => (
              <tr key={h.id} className="hover:bg-slate-50">
                <td className="py-3.5 px-4 font-mono text-xs text-teal-800 whitespace-nowrap">
                  {h.registrationNumber}
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-slate-900">{h.name}</p>
                  <p className="text-xs text-slate-500">{h.phone}</p>
                </td>
                <td className="py-3.5 px-4 text-xs text-slate-600">
                  <p>{h.type}</p>
                  <p className="text-slate-500">{h.city}</p>
                </td>
                <td className="py-3.5 px-4 font-mono text-xs text-slate-700">{h.email}</td>
                <td className="py-3.5 px-4 text-xs font-semibold capitalize">
                  <span
                    className={
                      h.status === 'approved'
                        ? 'text-emerald-700'
                        : h.status === 'pending'
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }
                  >
                    {h.status}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                  {h.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => onApprove(h.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
                    >
                      <Check className="w-3 h-3" />
                      <span>Approve</span>
                    </button>
                  )}
                  {h.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => onReject(h.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <X className="w-3 h-3" />
                      <span>{h.status === 'approved' ? 'Suspend' : 'Reject'}</span>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Register New Network Hospital
            </h3>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hospital Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Horizon Medical Institute"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Registration Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={regNo}
                    onChange={(e) => setRegNo(e.target.value)}
                    placeholder="KA-BLR-HOSP-2026-9910"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Portal Login Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@horizonmed.org"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Facility Type
                  </label>
                  <input
                    type="text"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
                >
                  Approve & Activate Hospital
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function ManagePatientsView({
  patients,
  records,
}: {
  patients: ReturnType<typeof useEHR>['patients'];
  records: ReturnType<typeof useEHR>['records'];
}) {
  const [query, setQuery] = useState('');

  const filtered = patients.filter((p) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      p.id.toLowerCase().includes(q) ||
      p.fullName.toLowerCase().includes(q) ||
      p.mobile.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Registered Patients Directory ({patients.length})
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Master index of unified MED-2026 Patient Health IDs across the network.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by ID, name, mobile..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Unique Patient ID</th>
              <th className="py-3 px-4 font-semibold">Full Name</th>
              <th className="py-3 px-4 font-semibold">DOB / Gender</th>
              <th className="py-3 px-4 font-semibold">Blood Group</th>
              <th className="py-3 px-4 font-semibold">Contact</th>
              <th className="py-3 px-4 font-semibold text-right">Records</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((p) => {
              const count = records.filter((r) => r.patientId === p.id).length;
              return (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-teal-800 whitespace-nowrap">
                    {p.id}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">{p.fullName}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums">
                    {p.dob} · {p.gender}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">{p.bloodGroup}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    <p className="font-mono">{p.mobile}</p>
                    <p className="text-slate-500">{p.email}</p>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums">
                    {count}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}


function HospitalPatientLinksView({
  registrations,
  patients,
  hospitals,
}: {
  registrations: ReturnType<typeof useEHR>['hospitalRegistrations'];
  patients: ReturnType<typeof useEHR>['patients'];
  hospitals: ReturnType<typeof useEHR>['hospitals'];
}) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return registrations
      .filter((item) => {
        if (!q) return true;
        return (
          item.patientId.toLowerCase().includes(q) ||
          item.patientName.toLowerCase().includes(q) ||
          item.hospitalName.toLowerCase().includes(q) ||
          item.registeredBy.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));
  }, [registrations, query]);

  const uniquePatients = new Set(registrations.map((item) => item.patientId)).size;
  const uniqueHospitals = new Set(registrations.map((item) => item.hospitalId)).size;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          Patient Registrations by Hospital ({registrations.length})
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Each row links an existing permanent Patient ID to a hospital. No new global Patient ID is created here.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Hospital Registrations</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{registrations.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Unique Patients Linked</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{uniquePatients}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Hospitals With Registrations</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{uniqueHospitals}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Patient ID, patient name, hospital, or staff..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Permanent Patient ID</th>
              <th className="py-3 px-4 font-semibold">Patient Name</th>
              <th className="py-3 px-4 font-semibold">Hospital</th>
              <th className="py-3 px-4 font-semibold">Registered By</th>
              <th className="py-3 px-4 font-semibold">Date & Time</th>
              <th className="py-3 px-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const patient = patients.find((p) => p.id === item.patientId);
              const hospital = hospitals.find((h) => h.id === item.hospitalId);
              return (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-teal-800 whitespace-nowrap">
                    {item.patientId}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-slate-900">
                    {patient?.fullName || item.patientName}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">
                    <p className="font-semibold">{hospital?.name || item.hospitalName}</p>
                    <p className="text-slate-500">{hospital?.city || ''}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">{item.registeredBy}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {new Date(item.registeredAt).toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                      {item.status}
                    </span>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 px-4 text-center text-xs text-slate-500">
                  {registrations.length === 0
                    ? 'No hospital patient registrations yet. Register an existing Patient ID from the Hospital Portal.'
                    : 'No registrations match your search.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ManageDoctorsView({
  doctors,
  hospitals,
  onAddDoctor,
}: {
  doctors: ReturnType<typeof useEHR>['doctors'];
  hospitals: ReturnType<typeof useEHR>['hospitals'];
  onAddDoctor: ReturnType<typeof useEHR>['addDoctor'];
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [qualification, setQualification] = useState('MBBS, MD');
  const [specialization, setSpecialization] = useState('General Medicine');
  const [hospitalId, setHospitalId] = useState(hospitals[0]?.id || 'HOSP-001');
  const [regCode, setRegCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hosp = hospitals.find((h) => h.id === hospitalId);
    if (!name.trim() || !hosp) return;
    onAddDoctor({
      name: name.trim(),
      qualification,
      specialization,
      hospitalId: hosp.id,
      hospitalName: hosp.name,
      registrationCode: regCode || `KMC-${Math.floor(10000 + Math.random() * 89999)}`,
      avatarUrl: DEMO_IMAGES.doctor,
    });
    setName('');
    setRegCode('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Credentialed Doctors Directory ({doctors.length})
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Practitioners authorized to create medical records across participating hospitals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add Doctor</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {doctors.map((doc) => (
          <div
            key={doc.id}
            className="bg-white rounded-xl border border-slate-200 p-5 flex items-start gap-4"
          >
            <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-teal-100 bg-teal-50 shrink-0">
              <div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-teal-800">
                {doc.name
                  .replace(/^Dr\\.\\s*/i, '')
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase())
                  .join('')}
              </div>

              {doc.avatarUrl && (
                <img
                  src={doc.avatarUrl}
                  alt={doc.name}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] text-teal-800 font-semibold">
                {doc.registrationCode}
              </p>
              <h3 className="font-display text-sm font-bold text-slate-900 truncate mt-0.5">
                {doc.name}
              </h3>
              <p className="text-xs text-slate-600 truncate">{doc.qualification}</p>
              <p className="text-xs text-slate-500 mt-1">
                {doc.specialization} · {doc.hospitalName}
              </p>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Add Credentialed Doctor
            </h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Doctor Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Meera Subramanian"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Affiliated Hospital *
                </label>
                <select
                  value={hospitalId}
                  onChange={(e) => setHospitalId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Qualification
                  </label>
                  <input
                    type="text"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Specialization
                  </label>
                  <input
                    type="text"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Medical Council Reg Code
                </label>
                <input
                  type="text"
                  value={regCode}
                  onChange={(e) => setRegCode(e.target.value)}
                  placeholder="KMC-88412"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
                >
                  Save Doctor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function AuditLogsView({ auditLogs }: { auditLogs: ReturnType<typeof useEHR>['auditLogs'] }) {
  const [actionFilter, setActionFilter] = useState<'ALL' | AuditAction>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return auditLogs.filter((log) => {
      if (actionFilter !== 'ALL' && log.action !== actionFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          log.actorName.toLowerCase().includes(q) ||
          log.purpose.toLowerCase().includes(q) ||
          (log.patientId || '').toLowerCase().includes(q) ||
          (log.hospitalName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLogs, actionFilter, query]);

  const handleExportCsv = () => {
    const header = ['Timestamp', 'Action', 'Actor', 'Hospital', 'Patient ID', 'Purpose'];
    const rows = filtered.map((l) => [
      l.timestamp,
      l.action,
      l.actorName,
      l.hospitalName || '',
      l.patientId || '',
      `"${l.purpose.replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'MedWallet_audit_logs.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Platform Compliance & Audit Logs ({filtered.length})
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Complete forensic record of registrations, consent updates, clinical views, and
            emergency overrides.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download CSV</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Patient ID, hospital, doctor, or purpose..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value as 'ALL' | AuditAction)}
          className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
        >
          <option value="ALL">All Event Types</option>
          <option value="VIEW_RECORDS">View Records</option>
          <option value="ADD_RECORD">Add Record</option>
          <option value="CONSENT_REQUESTED">Consent Requested</option>
          <option value="CONSENT_APPROVED">Consent Approved</option>
          <option value="CONSENT_REVOKED">Consent Revoked</option>
          <option value="EMERGENCY_ACCESS">Emergency Access</option>
          <option value="HOSPITAL_APPROVED">Hospital Approved</option>
          <option value="PATIENT_REGISTERED">Patient Registered</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Timestamp</th>
              <th className="py-3 px-4 font-semibold">Event Type</th>
              <th className="py-3 px-4 font-semibold">Actor & Hospital</th>
              <th className="py-3 px-4 font-semibold">Patient</th>
              <th className="py-3 px-4 font-semibold">Purpose / Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((log) => (
              <tr key={log.id} className={log.isEmergency ? 'bg-amber-50/60' : 'hover:bg-slate-50'}>
                <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                  {new Date(log.timestamp).toLocaleString()}
                </td>
                <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                  <span className={log.isEmergency ? 'text-rose-700' : 'text-teal-800'}>
                    {log.action.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="py-3 px-4 text-xs">
                  <p className="font-semibold text-slate-900">{log.actorName}</p>
                  {log.hospitalName && <p className="text-slate-500">{log.hospitalName}</p>}
                </td>
                <td className="py-3 px-4 text-xs">
                  {log.patientId ? (
                    <>
                      <p className="font-mono text-teal-800 font-semibold">{log.patientId}</p>
                      <p className="text-slate-600">{log.patientName}</p>
                    </>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
                <td className="py-3 px-4 text-xs text-slate-700">{log.purpose}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
