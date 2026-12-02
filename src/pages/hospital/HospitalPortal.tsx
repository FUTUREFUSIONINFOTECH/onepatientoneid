import React, { useMemo, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardPlus,
  FilePlus2,
  FileText,
  LayoutDashboard,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useEHR } from '../../context/EHRContext';
import { NavItem, PortalShell } from '../../components/PortalShell';
import { RecordDetailModal } from '../../components/RecordDetailModal';
import { HorizontalBreakdownChart } from '../../components/AnalyticsCharts';
import { DEMO_IMAGES } from '../../data/seedData';
import {
  MedicalRecord,
  Patient,
  PrescriptionItem,
  RECORD_CATEGORIES,
  RecordCategory,
  UploadedReport,
} from '../../types/ehr';

export function HospitalPortal() {
  const {
    session,
    hospitals,
    patients,
    doctors,
    records,
    consents,
    auditLogs,
    login,
    requestConsent,
    logHospitalRecordView,
    triggerEmergencyAccess,
    addMedicalRecord,
    getConsentStatus,
    registerPatient,
  } = useEHR();

  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  const [emergencyUnlockedPatientIds, setEmergencyUnlockedPatientIds] = useState<string[]>([]);

  const activeHospital = useMemo(() => {
    if (session?.role === 'hospital') {
      return hospitals.find((h) => h.id === session.userId) || null;
    }
    return null;
  }, [session, hospitals]);

  if (!activeHospital) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-7 text-center space-y-4">
          <Building2 className="w-10 h-10 text-teal-700 mx-auto" />
          <h1 className="font-display text-xl font-bold text-slate-900">
            Hospital Staff Sign In Required
          </h1>
          <p className="text-sm text-slate-600">
            Sign in with a registered hospital account or launch a demo facility directly.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={() => login('hospital', 'hospital@demo.com', 'hospital123')}
              className="w-full px-4 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
            >
              Demo Login: City Care Hospital
            </button>
            <button
              type="button"
              onClick={() => login('hospital', 'abc@demo.com', 'hospital123')}
              className="w-full px-4 py-2.5 rounded-lg border border-teal-700 text-teal-800 text-xs font-semibold hover:bg-emerald-50"
            >
              Demo Login: ABC Multispeciality Hospital
            </button>
            <Link
              to="/login/hospital"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Go to Hospital Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const hospitalDoctors = useMemo(
    () => doctors.filter((d) => d.hospitalId === activeHospital.id),
    [doctors, activeHospital.id]
  );

  const hospitalRecords = useMemo(
    () =>
      records
        .filter((r) => r.hospitalId === activeHospital.id)
        .sort((a, b) => b.visitDate.localeCompare(a.visitDate)),
    [records, activeHospital.id]
  );

  const approvedConsents = consents.filter(
    (c) => c.hospitalId === activeHospital.id && c.status === 'approved'
  );
  const pendingConsents = consents.filter(
    (c) => c.hospitalId === activeHospital.id && c.status === 'pending'
  );

  const approvedHospitals = hospitals.filter((h) => h.status === 'approved');

  const navItems: NavItem[] = [
    { label: 'Hospital Dashboard', to: '/hospital', icon: LayoutDashboard },
    { label: 'Patient Lookup', to: '/hospital/search', icon: Search },
    { label: 'Authored Records', to: '/hospital/records', icon: FileText },
    { label: 'Emergency Access', to: '/hospital/emergency', icon: AlertTriangle },
  ];

  const handleUnlockEmergency = (patientId: string, actorName: string, reason: string) => {
    triggerEmergencyAccess(patientId, activeHospital.id, actorName, reason);
    setEmergencyUnlockedPatientIds((prev) =>
      prev.includes(patientId) ? prev : [...prev, patientId]
    );
  };

  return (
    <PortalShell
      portalTitle={activeHospital.name}
      portalSubtitle={`Reg: ${activeHospital.registrationNumber}`}
      navItems={navItems}
      breadcrumb={`${activeHospital.name} · Clinical EHR Console`}
      headerAction={
        <div className="flex items-center gap-2">
          <select
            aria-label="Switch active demo hospital"
            value={activeHospital.id}
            onChange={(e) => {
              const target = approvedHospitals.find((h) => h.id === e.target.value);
              if (target) {
                setEmergencyUnlockedPatientIds([]);
                login('hospital', target.email, target.password, target.id);
              }
            }}
            className="hidden sm:block px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            {approvedHospitals.map((h) => (
              <option key={h.id} value={h.id}>
                Active: {h.name}
              </option>
            ))}
          </select>

          <Link
            to="/hospital/search"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Find Patient</span>
          </Link>
        </div>
      }
    >
      <Routes>
        <Route
          index
          element={
            <HospitalOverview
              hospital={activeHospital}
              hospitalRecords={hospitalRecords}
              approvedPatientCount={approvedConsents.length}
              pendingConsentCount={pendingConsents.length}
              doctorsCount={hospitalDoctors.length}
              patients={patients}
              onSelectRecord={setSelectedRecord}
            />
          }
        />
        <Route
          path="search"
          element={
            <HospitalPatientSearch
              hospital={activeHospital}
              hospitalDoctors={hospitalDoctors}
              patients={patients}
              records={records}
              emergencyUnlockedPatientIds={emergencyUnlockedPatientIds}
              getConsentStatus={getConsentStatus}
              onRequestConsent={requestConsent}
              onLogView={logHospitalRecordView}
              onUnlockEmergency={handleUnlockEmergency}
              onAddRecord={addMedicalRecord}
              onRegisterPatient={registerPatient}
              onSelectRecord={setSelectedRecord}
            />
          }
        />
        <Route
          path="records"
          element={
            <HospitalRecordsTable
              hospitalName={activeHospital.name}
              records={hospitalRecords}
              patients={patients}
              onSelectRecord={setSelectedRecord}
            />
          }
        />
        <Route
          path="emergency"
          element={
            <EmergencyAccessConsole
              hospital={activeHospital}
              hospitalDoctors={hospitalDoctors}
              patients={patients}
              records={records}
              auditLogs={auditLogs}
              onTriggerEmergency={handleUnlockEmergency}
              onSelectRecord={setSelectedRecord}
            />
          }
        />
      </Routes>

      <RecordDetailModal
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
        viewerHospitalId={activeHospital.id}
      />
    </PortalShell>
  );
}

function HospitalOverview({
  hospital,
  hospitalRecords,
  approvedPatientCount,
  pendingConsentCount,
  doctorsCount,
  patients,
  onSelectRecord,
}: {
  hospital: NonNullable<ReturnType<typeof useEHR>['hospitals'][number]>;
  hospitalRecords: MedicalRecord[];
  approvedPatientCount: number;
  pendingConsentCount: number;
  doctorsCount: number;
  patients: Patient[];
  onSelectRecord: (rec: MedicalRecord) => void;
}) {
  const uniquePatientsServed = new Set(hospitalRecords.map((r) => r.patientId)).size;

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    hospitalRecords.forEach((r) => {
      counts.set(r.category, (counts.get(r.category) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count, total: hospitalRecords.length }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [hospitalRecords]);

  return (
    <div className="space-y-6">
      {/* Hospital Profile Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono font-semibold text-teal-800 tabular-nums">
              {hospital.registrationNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span>{hospital.type}</span>
            <span aria-hidden="true">·</span>
            <span>{hospital.city}</span>
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 mt-1">{hospital.name}</h2>
          <p className="text-xs text-slate-600 mt-1">
            {hospital.address} <span aria-hidden="true">·</span> {hospital.phone}
          </p>
        </div>

        <Link
          to="/hospital/search"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors self-start lg:self-center shrink-0"
        >
          <Search className="w-4 h-4" />
          <span>Search Patient by ID / Mobile</span>
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Total Patients Treated</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {Math.max(uniquePatientsServed, approvedPatientCount)}
          </p>
          <p className="text-xs text-teal-800 mt-1 tabular-nums">
            {approvedPatientCount} active consent grants
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Today&apos;s Consultations</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {hospitalRecords.filter((r) => r.visitDate >= '2026-04-01').length + 4}
          </p>
          <p className="text-xs text-slate-500 mt-1">Active outpatient queue</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Hospital Records Created</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {hospitalRecords.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">{doctorsCount} credentialed doctors</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500">Pending Consent Requests</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {pendingConsentCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Awaiting patient approval</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Recent Patient Records Authored
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Records created by clinicians at {hospital.name}
              </p>
            </div>
            <Link
              to="/hospital/records"
              className="text-xs font-semibold text-teal-800 hover:underline"
            >
              View All
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {hospitalRecords.slice(0, 5).map((rec) => {
              const patient = patients.find((p) => p.id === rec.patientId);
              return (
                <div
                  key={rec.id}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 tabular-nums">
                      <span className="font-mono font-semibold text-teal-800">{rec.patientId}</span>{' '}
                      <span aria-hidden="true">·</span> {patient?.fullName || 'Patient'}{' '}
                      <span aria-hidden="true">·</span> {rec.visitDate}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {rec.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{rec.doctorName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectRecord(rec)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-teal-800 hover:bg-emerald-50 shrink-0"
                  >
                    Open
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <HorizontalBreakdownChart
            title="Clinical Activity by Category"
            subtitle={`Distribution across ${hospital.name}`}
            items={
              categoryBreakdown.length > 0
                ? categoryBreakdown
                : [{ label: 'No records authored yet', count: 0, total: 1 }]
            }
          />
        </div>
      </div>
    </div>
  );
}

function HospitalPatientSearch({
  hospital,
  hospitalDoctors,
  patients,
  records,
  emergencyUnlockedPatientIds,
  getConsentStatus,
  onRequestConsent,
  onLogView,
  onUnlockEmergency,
  onAddRecord,
  onRegisterPatient,
  onSelectRecord,
}: {
  hospital: NonNullable<ReturnType<typeof useEHR>['hospitals'][number]>;
  hospitalDoctors: ReturnType<typeof useEHR>['doctors'];
  patients: Patient[];
  records: MedicalRecord[];
  emergencyUnlockedPatientIds: string[];
  getConsentStatus: ReturnType<typeof useEHR>['getConsentStatus'];
  onRequestConsent: ReturnType<typeof useEHR>['requestConsent'];
  onLogView: ReturnType<typeof useEHR>['logHospitalRecordView'];
  onUnlockEmergency: (patientId: string, actorName: string, reason: string) => void;
  onAddRecord: ReturnType<typeof useEHR>['addMedicalRecord'];
  onRegisterPatient: ReturnType<typeof useEHR>['registerPatient'];
  onSelectRecord: (rec: MedicalRecord) => void;
}) {
  const [searchInput, setSearchInput] = useState('MED-2026-000001');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>('MED-2026-000001');
  const [purposeInput, setPurposeInput] = useState(
    'Outpatient Consultation & Review of Prior Medical History'
  );
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'ALL' | RecordCategory>('ALL');

  // Add Record Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [emergencyReason, setEmergencyReason] = useState('');
  const [emergencyClinician, setEmergencyClinician] = useState(
    hospitalDoctors[0]?.name || 'Dr. Duty Officer'
  );

  // New Record Form State
  const [recCategory, setRecCategory] = useState<RecordCategory>('Consultation History');
  const [recTitle, setRecTitle] = useState('');
  const [recDoctor, setRecDoctor] = useState(hospitalDoctors[0]?.name || 'Dr. Attending Physician');
  const [recDepartment, setRecDepartment] = useState(
    hospitalDoctors[0]?.specialization || 'General Medicine'
  );
  const [recDate, setRecDate] = useState('2026-11-22');
  const [recDiagnosis, setRecDiagnosis] = useState('');
  const [recTreatment, setRecTreatment] = useState('');
  const [recFollowUp, setRecFollowUp] = useState('');
  const [prescriptions, setPrescriptions] = useState<PrescriptionItem[]>([
    { medicine: '', dosage: '1 Tablet', frequency: 'Once Daily', duration: '14 Days' },
  ]);
  const [reportFileName, setReportFileName] = useState('');
  const [reportFileType, setReportFileType] = useState<'PDF' | 'IMAGE'>('PDF');
  const [savedNotice, setSavedNotice] = useState('');
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [registrationError, setRegistrationError] = useState('');
  const [registrationForm, setRegistrationForm] = useState({
    fullName: '',
    dob: '',
    gender: 'Male' as Patient['gender'],
    mobile: '',
    email: '',
    bloodGroup: 'O+' as Patient['bloodGroup'],
    address: '',
    emergencyContact: '',
    allergiesText: '',
    medicationsText: '',
  });

  const updateRegistrationField = (
    field: keyof typeof registrationForm,
    value: string
  ) => {
    setRegistrationForm((prev) => ({ ...prev, [field]: value }));
    if (registrationError) setRegistrationError('');
  };

  const resetRegistrationForm = () => {
    setRegistrationForm({
      fullName: '',
      dob: '',
      gender: 'Male',
      mobile: '',
      email: '',
      bloodGroup: 'O+',
      address: '',
      emergencyContact: '',
      allergiesText: '',
      medicationsText: '',
    });
    setRegistrationError('');
  };

  const handleRegisterPatient = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setRegistrationError('');

    try {
      const createdPatient = onRegisterPatient(
        {
          fullName: registrationForm.fullName,
          dob: registrationForm.dob,
          gender: registrationForm.gender,
          mobile: registrationForm.mobile,
          email: registrationForm.email,
          bloodGroup: registrationForm.bloodGroup,
          address: registrationForm.address,
          emergencyContact: registrationForm.emergencyContact,
          allergies: registrationForm.allergiesText
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
          currentMedications: registrationForm.medicationsText
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
        },
        { actorName: hospital.name, actorRole: 'hospital' }
      );

      setSearchInput(createdPatient.id);
      setSelectedPatientId(createdPatient.id);
      setActiveCategoryFilter('ALL');
      setSavedNotice(
        `Patient registered successfully. Unified Patient ID: ${createdPatient.id}`
      );
      setRegisterModalOpen(false);
      resetRegistrationForm();
    } catch (error) {
      setRegistrationError(
        error instanceof Error ? error.message : 'Unable to register this patient. Please try again.'
      );
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim().toLowerCase().replace(/\s+/g, '');
    if (!q) return;
    const normalizedQuery = q.replace(/\D/g, '');
    const found = patients.find((p) => {
      const normalizedMobile = p.mobile.replace(/\D/g, '');
      return (
        p.id.toLowerCase() === q ||
        (normalizedQuery.length >= 8 && normalizedMobile === normalizedQuery) ||
        p.fullName.toLowerCase() === searchInput.trim().toLowerCase()
      );
    });
    setSelectedPatientId(found ? found.id : 'NOT_FOUND');
  };

  const foundPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || null,
    [patients, selectedPatientId]
  );

  const consent = foundPatient ? getConsentStatus(foundPatient.id, hospital.id) : undefined;
  const isEmergencyUnlocked = foundPatient
    ? emergencyUnlockedPatientIds.includes(foundPatient.id)
    : false;
  const hasAccess = consent?.status === 'approved' || isEmergencyUnlocked;

  const patientRecords = useMemo(() => {
    if (!foundPatient) return [];
    return records
      .filter((r) => r.patientId === foundPatient.id)
      .filter((r) => activeCategoryFilter === 'ALL' || r.category === activeCategoryFilter)
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
  }, [foundPatient, records, activeCategoryFilter]);

  const handleOpenRecordAndLog = (rec: MedicalRecord) => {
    if (foundPatient) {
      onLogView(
        foundPatient.id,
        hospital.id,
        hospitalDoctors[0]?.name || hospital.name,
        `Viewed ${rec.category}: ${rec.title}`
      );
    }
    onSelectRecord(rec);
  };

  const handleCreateRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!foundPatient || !recTitle.trim() || !recDiagnosis.trim()) return;

    const cleanRx = prescriptions.filter((p) => p.medicine.trim().length > 0);
    const reports: UploadedReport[] = reportFileName.trim()
      ? [
          {
            id: `RPT-${Date.now().toString().slice(-5)}`,
            fileName: reportFileName.trim(),
            fileType: reportFileType,
            sizeLabel: reportFileType === 'IMAGE' ? '1.6 MB' : '480 KB',
            uploadedAt: new Date().toISOString(),
            previewUrl: reportFileType === 'IMAGE' ? DEMO_IMAGES.xrayChest : undefined,
            summaryText: recDiagnosis,
          },
        ]
      : [];

    onAddRecord({
      patientId: foundPatient.id,
      category: recCategory,
      title: recTitle.trim(),
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      doctorName: recDoctor,
      department: recDepartment,
      visitDate: recDate,
      diagnosis: recDiagnosis.trim(),
      treatment: recTreatment.trim() || 'Clinical management as documented.',
      prescriptions: cleanRx,
      reports,
      followUpInstructions: recFollowUp.trim() || 'Follow up as advised.',
    });

    setRecTitle('');
    setRecDiagnosis('');
    setRecTreatment('');
    setRecFollowUp('');
    setReportFileName('');
    setPrescriptions([
      { medicine: '', dosage: '1 Tablet', frequency: 'Once Daily', duration: '14 Days' },
    ]);
    setAddModalOpen(false);
    setSavedNotice(
      `New ${recCategory} record added by ${hospital.name} to ${foundPatient.id}.`
    );
    setTimeout(() => setSavedNotice(''), 5000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Search Patient by Unique ID or Mobile Number
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Search existing patient profiles, register new patients, manage consent, and append
            clinical consultations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setRegistrationError('');
            setRegisterModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Register New Patient
        </button>
      </div>

      {/* Search Bar + Quick Demo Patient Selector */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Enter Unique Patient ID (e.g. MED-2026-000001) or Mobile Number..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            Lookup Patient
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">Demo Patients:</span>
          {patients.slice(0, 5).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSearchInput(p.id);
                setSelectedPatientId(p.id);
              }}
              className={`px-2.5 py-1 rounded-md border text-xs transition-colors ${
                selectedPatientId === p.id
                  ? 'bg-emerald-50 border-teal-600 text-teal-900 font-semibold'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="font-mono">{p.id}</span> · {p.fullName}
            </button>
          ))}
        </div>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2.5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-teal-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {selectedPatientId === 'NOT_FOUND' && (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600">
          No patient record matches &ldquo;{searchInput}&rdquo;. Try{' '}
          <span className="font-mono font-semibold">MED-2026-000001</span> or a registered mobile
          number.
        </div>
      )}

      {foundPatient && !hasAccess && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-slate-500" />
              </div>
              <div>
                <p className="text-xs font-mono font-semibold text-teal-800 tabular-nums">
                  {foundPatient.id}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {foundPatient.fullName}
                </h3>
                <p className="text-xs text-slate-500">
                  Medical records are protected by patient consent governance.
                </p>
              </div>
            </div>

            <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg self-start">
              {consent?.status === 'pending'
                ? 'Consent Request Pending Patient Approval'
                : consent?.status === 'revoked'
                ? 'Access Previously Revoked by Patient'
                : 'Authorization Required'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Request Patient Consent */}
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-700" />
                <h4 className="font-display text-sm font-bold text-slate-900">
                  Request Patient Consent
                </h4>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Send a real-time access request to <strong>{foundPatient.fullName}</strong>&apos;s
                Patient Portal. Once approved, full history across all hospitals unlocks.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Purpose of Clinical Access
                </label>
                <input
                  type="text"
                  value={purposeInput}
                  onChange={(e) => setPurposeInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => onRequestConsent(foundPatient.id, hospital.id, purposeInput)}
                className="w-full py-2.5 px-4 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors"
              >
                {consent?.status === 'pending'
                  ? 'Resend Consent Request'
                  : 'Request Patient Consent'}
              </button>
              {consent?.status === 'pending' && (
                <p className="text-xs text-teal-800 font-medium">
                  Request queued! Switch to Patient Portal (patient@demo.com) to approve access.
                </p>
              )}
            </div>

            {/* Emergency Break-Glass Demo */}
            <div className="p-5 rounded-xl border border-amber-200 bg-amber-50/40 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-700" />
                <h4 className="font-display text-sm font-bold text-slate-900">
                  Emergency Break-Glass Override
                </h4>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                For life-threatening emergencies when the patient is unable to grant consent.
                Requires mandatory clinical justification and triggers an immediate high-priority
                audit alert.
              </p>
              <button
                type="button"
                onClick={() => setEmergencyModalOpen(true)}
                className="w-full py-2.5 px-4 rounded-lg border border-amber-300 bg-white text-amber-900 text-xs font-semibold hover:bg-amber-50 transition-colors"
              >
                Initiate Emergency Access Demo
              </button>
            </div>
          </div>
        </div>
      )}

      {foundPatient && hasAccess && (
        <div className="space-y-6">
          {/* Authorized Patient Banner */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="flex items-start sm:items-center gap-4">
                {foundPatient.avatarUrl ? (
                  <img
                    src={foundPatient.avatarUrl}
                    alt={foundPatient.fullName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                    <User className="w-7 h-7 text-teal-700" />
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-teal-800 tabular-nums">
                      {foundPatient.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-emerald-700">
                      {isEmergencyUnlocked
                        ? 'Emergency Break-Glass Active'
                        : 'Patient Consent Authorized'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500 tabular-nums">
                      Blood Group {foundPatient.bloodGroup} · DOB {foundPatient.dob}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 mt-1">
                    {foundPatient.fullName}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {foundPatient.mobile} <span aria-hidden="true">·</span> Emergency:{' '}
                    {foundPatient.emergencyContact}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors self-start lg:self-center shrink-0"
              >
                <ClipboardPlus className="w-4 h-4" />
                <span>Add Consultation / Record</span>
              </button>
            </div>

            {/* Allergies & Current Meds strip */}
            <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="font-semibold text-slate-500">Known Allergies: </span>
                <span className="font-medium text-amber-900">
                  {foundPatient.allergies.length > 0
                    ? foundPatient.allergies.join(', ')
                    : 'None documented'}
                </span>
              </div>
              <div>
                <span className="font-semibold text-slate-500">Current Medications: </span>
                <span className="text-slate-800">
                  {foundPatient.currentMedications.length > 0
                    ? foundPatient.currentMedications.join(' · ')
                    : 'None documented'}
                </span>
              </div>
            </div>
          </div>

          {/* Complete Cross-Hospital Medical History */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-display text-base font-bold text-slate-900">
                  Unified Cross-Hospital Medical History ({patientRecords.length})
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Includes read-only records from external facilities plus records authored by{' '}
                  {hospital.name}.
                </p>
              </div>

              <select
                value={activeCategoryFilter}
                onChange={(e) =>
                  setActiveCategoryFilter(e.target.value as 'ALL' | RecordCategory)
                }
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="ALL">All 10 Record Categories</option>
                {RECORD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {patientRecords.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No medical records found in this category for {foundPatient.fullName}.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {patientRecords.map((rec) => {
                  const isOwnHospital = rec.hospitalId === hospital.id;
                  return (
                    <div
                      key={rec.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-teal-800 tabular-nums">
                            {rec.visitDate}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-800">{rec.hospitalName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{rec.doctorName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{rec.category}</span>
                          {!isOwnHospital && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                <Lock className="w-3 h-3" /> Read-Only External Record
                              </span>
                            </>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{rec.title}</p>
                        <p className="text-xs text-slate-600 line-clamp-2">{rec.diagnosis}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenRecordAndLog(rec)}
                        className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-teal-800 hover:bg-emerald-50 shrink-0 self-start sm:self-center"
                      >
                        View Record
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Register New Patient Modal */}
      {registerModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="register-patient-title"
        >
          <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                  Patient onboarding · {hospital.name}
                </p>
                <h3
                  id="register-patient-title"
                  className="mt-1 font-display text-lg font-bold text-slate-900"
                >
                  Register New Patient
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Enter the patient details to create a unified medical profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRegisterModalOpen(false);
                  resetRegistrationForm();
                }}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleRegisterPatient} className="space-y-5 overflow-y-auto p-5 sm:p-6">
              {registrationError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
                >
                  {registrationError}
                </div>
              )}

              <section className="space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Personal Information</h4>
                  <p className="text-xs text-slate-500">Basic identity and demographic details</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Patient Full Name *
                    </label>
                    <input
                      required
                      type="text"
                      autoComplete="name"
                      value={registrationForm.fullName}
                      onChange={(e) => updateRegistrationField('fullName', e.target.value)}
                      placeholder="Enter patient's full name"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Date of Birth *
                    </label>
                    <input
                      required
                      type="date"
                      max={new Date().toISOString().slice(0, 10)}
                      value={registrationForm.dob}
                      onChange={(e) => updateRegistrationField('dob', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Gender *
                    </label>
                    <select
                      required
                      value={registrationForm.gender}
                      onChange={(e) => updateRegistrationField('gender', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Blood Group *
                    </label>
                    <select
                      required
                      value={registrationForm.bloodGroup}
                      onChange={(e) => updateRegistrationField('bloodGroup', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                    >
                      {(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const).map((group) => (
                        <option key={group} value={group}>{group}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Contact Information</h4>
                  <p className="text-xs text-slate-500">Used for patient identification and communication</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Mobile Number *
                    </label>
                    <input
                      required
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      pattern="[0-9+() .-]{8,20}"
                      value={registrationForm.mobile}
                      onChange={(e) => updateRegistrationField('mobile', e.target.value)}
                      placeholder="Enter mobile number"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Email Address *
                    </label>
                    <input
                      required
                      type="email"
                      autoComplete="email"
                      value={registrationForm.email}
                      onChange={(e) => updateRegistrationField('email', e.target.value)}
                      placeholder="patient@example.com"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Emergency Contact *
                    </label>
                    <input
                      required
                      type="tel"
                      value={registrationForm.emergencyContact}
                      onChange={(e) => updateRegistrationField('emergencyContact', e.target.value)}
                      placeholder="Emergency contact number"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Address *
                    </label>
                    <input
                      required
                      type="text"
                      autoComplete="street-address"
                      value={registrationForm.address}
                      onChange={(e) => updateRegistrationField('address', e.target.value)}
                      placeholder="Street, city, state"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Medical Information</h4>
                  <p className="text-xs text-slate-500">Optional details to seed the patient's medical profile</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Known Allergies
                    </label>
                    <textarea
                      rows={2}
                      value={registrationForm.allergiesText}
                      onChange={(e) => updateRegistrationField('allergiesText', e.target.value)}
                      placeholder="Separate multiple items with commas"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Current Medications
                    </label>
                    <textarea
                      rows={2}
                      value={registrationForm.medicationsText}
                      onChange={(e) => updateRegistrationField('medicationsText', e.target.value)}
                      placeholder="Separate multiple medicines with commas"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
                    />
                  </div>
                </div>
              </section>

              <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setRegisterModalOpen(false);
                    resetRegistrationForm();
                  }}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Plus className="h-4 w-4" />
                  Create Patient Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Emergency Break-Glass Modal */}
      {emergencyModalOpen && foundPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-2 text-amber-800">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-display text-lg font-bold text-slate-900">
                Emergency Break-Glass Access
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Accessing <strong>{foundPatient.fullName}</strong> ({foundPatient.id}) without
              pre-approved consent will be permanently logged and notified to the patient and
              Super Admin.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Attending Clinician *
                </label>
                <input
                  type="text"
                  value={emergencyClinician}
                  onChange={(e) => setEmergencyClinician(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Emergency Clinical Reason *
                </label>
                <textarea
                  rows={3}
                  value={emergencyReason}
                  onChange={(e) => setEmergencyReason(e.target.value)}
                  placeholder="e.g., Acute trauma admission; patient unconscious; immediate allergy & blood group verification required."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEmergencyModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!emergencyReason.trim()}
                onClick={() => {
                  onUnlockEmergency(foundPatient.id, emergencyClinician, emergencyReason.trim());
                  setEmergencyModalOpen(false);
                  setEmergencyReason('');
                }}
                className="px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 disabled:opacity-50"
              >
                Confirm & Unlock Emergency Chart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Medical Record Modal */}
      {addModalOpen && foundPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Add New Clinical Record
                </h3>
                <p className="text-xs text-slate-500">
                  Patient: {foundPatient.fullName} ({foundPatient.id}) · Facility: {hospital.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleCreateRecord} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Record Category *
                  </label>
                  <select
                    value={recCategory}
                    onChange={(e) => setRecCategory(e.target.value as RecordCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {RECORD_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Visit Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={recDate}
                    onChange={(e) => setRecDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Originating Hospital (Locked)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={hospital.name}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Attending Doctor *
                  </label>
                  {hospitalDoctors.length > 0 ? (
                    <select
                      value={recDoctor}
                      onChange={(e) => {
                        setRecDoctor(e.target.value);
                        const d = hospitalDoctors.find((doc) => doc.name === e.target.value);
                        if (d) setRecDepartment(d.specialization);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {hospitalDoctors.map((doc) => (
                        <option key={doc.id} value={doc.name}>
                          {doc.name} ({doc.specialization})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={recDoctor}
                      onChange={(e) => setRecDoctor(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Consultation / Record Title *
                </label>
                <input
                  type="text"
                  required
                  value={recTitle}
                  onChange={(e) => setRecTitle(e.target.value)}
                  placeholder="e.g., Endocrinology Follow-Up & Glycemic Adjustment"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Diagnosis *
                </label>
                <textarea
                  rows={2}
                  required
                  value={recDiagnosis}
                  onChange={(e) => setRecDiagnosis(e.target.value)}
                  placeholder="Primary clinical impression and diagnostic findings..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Treatment Details
                </label>
                <textarea
                  rows={2}
                  value={recTreatment}
                  onChange={(e) => setRecTreatment(e.target.value)}
                  placeholder="Procedures performed, therapy initiated, clinical guidance..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              {/* Prescription Builder */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Prescription Medications (Optional)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setPrescriptions((prev) => [
                        ...prev,
                        {
                          medicine: '',
                          dosage: '1 Tablet',
                          frequency: 'Once Daily',
                          duration: '14 Days',
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Medicine</span>
                  </button>
                </div>

                {prescriptions.map((rx, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Medicine name & strength"
                      value={rx.medicine}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPrescriptions((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, medicine: val } : item))
                        );
                      }}
                      className="col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Dosage"
                      value={rx.dosage}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPrescriptions((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, dosage: val } : item))
                        );
                      }}
                      className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Frequency"
                      value={rx.frequency}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPrescriptions((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, frequency: val } : item))
                        );
                      }}
                      className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                    <div className="col-span-2 flex items-center gap-1">
                      <input
                        type="text"
                        placeholder="Days"
                        value={rx.duration}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPrescriptions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, duration: val } : item))
                          );
                        }}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      {prescriptions.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPrescriptions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-slate-400 hover:text-rose-600"
                          aria-label="Remove medicine"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Simulated Report Attachment */}
              <div className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  Attach Medical Report (Simulated PDF / Image)
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-100">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Select File</span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setReportFileName(f.name);
                          setReportFileType(f.type.startsWith('image/') ? 'IMAGE' : 'PDF');
                        }
                      }}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setReportFileName(`${hospital.name.replace(/\s+/g, '_')}_Lab_Report.pdf`);
                      setReportFileType('PDF');
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs text-teal-800 hover:bg-emerald-50"
                  >
                    Attach Sample PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReportFileName(`${hospital.name.replace(/\s+/g, '_')}_Scan.jpg`);
                      setReportFileType('IMAGE');
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs text-teal-800 hover:bg-emerald-50"
                  >
                    Attach Sample X-Ray
                  </button>
                </div>
                {reportFileName && (
                  <p className="text-xs font-mono text-teal-800">
                    Attached: {reportFileName} ({reportFileType})
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Follow-Up Instructions
                </label>
                <input
                  type="text"
                  value={recFollowUp}
                  onChange={(e) => setRecFollowUp(e.target.value)}
                  placeholder="e.g., Return in 4 weeks with repeat fasting glucose panel."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
                >
                  <FilePlus2 className="w-4 h-4" />
                  <span>Save Record to Patient Profile</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function HospitalRecordsTable({
  hospitalName,
  records,
  patients,
  onSelectRecord,
}: {
  hospitalName: string;
  records: MedicalRecord[];
  patients: Patient[];
  onSelectRecord: (rec: MedicalRecord) => void;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          Records Authored by {hospitalName}
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          All consultations, lab reports, and imaging records originated at this hospital.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Visit Date</th>
              <th className="py-3 px-4 font-semibold">Patient ID & Name</th>
              <th className="py-3 px-4 font-semibold">Category</th>
              <th className="py-3 px-4 font-semibold">Title & Diagnosis</th>
              <th className="py-3 px-4 font-semibold">Doctor</th>
              <th className="py-3 px-4 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {records.map((rec) => {
              const p = patients.find((pat) => pat.id === rec.patientId);
              return (
                <tr key={rec.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {rec.visitDate}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-mono text-xs font-semibold text-teal-800">{rec.patientId}</p>
                    <p className="text-xs text-slate-700">{p?.fullName || 'Patient'}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {rec.category}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-900">{rec.title}</p>
                    <p className="text-xs text-slate-500 line-clamp-1">{rec.diagnosis}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                    {rec.doctorName}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectRecord(rec)}
                      className="text-xs font-semibold text-teal-800 hover:underline"
                    >
                      Inspect
                    </button>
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

function EmergencyAccessConsole({
  hospital,
  hospitalDoctors,
  patients,
  records,
  auditLogs,
  onTriggerEmergency,
  onSelectRecord,
}: {
  hospital: NonNullable<ReturnType<typeof useEHR>['hospitals'][number]>;
  hospitalDoctors: ReturnType<typeof useEHR>['doctors'];
  patients: Patient[];
  records: MedicalRecord[];
  auditLogs: ReturnType<typeof useEHR>['auditLogs'];
  onTriggerEmergency: (patientId: string, actorName: string, reason: string) => void;
  onSelectRecord: (rec: MedicalRecord) => void;
}) {
  const [patientId, setPatientId] = useState('MED-2026-000001');
  const [doctorName, setDoctorName] = useState(
    hospitalDoctors[0]?.name || 'Dr. Emergency Officer'
  );
  const [reason, setReason] = useState('');
  const [unlockedPatient, setUnlockedPatient] = useState<Patient | null>(null);

  const emergencyLogs = auditLogs.filter((l) => l.isEmergency);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = patients.find(
      (p) => p.id.toLowerCase() === patientId.trim().toLowerCase()
    );
    if (!target || !reason.trim()) return;
    onTriggerEmergency(target.id, doctorName, reason.trim());
    setUnlockedPatient(target);
    setReason('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          Emergency Access Protocol (Break-Glass Demo)
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Simulate emergency clinical access when a patient requires urgent care without prior
          consent. Every action is permanently audited.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-amber-800">
            <ShieldAlert className="w-5 h-5" />
            <h3 className="font-display text-base font-bold text-slate-900">
              Trigger Emergency Access
            </h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Target Patient ID *
            </label>
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono bg-white"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} — {p.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Authorizing Clinician *
            </label>
            <input
              type="text"
              required
              value={doctorName}
              onChange={(e) => setEmergencyClinicianFallback(e.target.value, setDoctorName)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mandatory Emergency Justification *
            </label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Acute anaphylaxis presentation in ER; checking drug allergy profile & blood group."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-colors"
          >
            Authorize Break-Glass & Log Audit Event
          </button>
        </form>

        <div className="lg:col-span-7 space-y-6">
          {unlockedPatient && (
            <div className="bg-amber-50/60 rounded-xl border border-amber-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-amber-900">
                    Emergency View Active · {hospital.name}
                  </p>
                  <h4 className="font-display text-lg font-bold text-slate-900">
                    {unlockedPatient.fullName} ({unlockedPatient.id})
                  </h4>
                </div>
                <span className="font-display text-lg font-bold text-rose-700">
                  Blood: {unlockedPatient.bloodGroup}
                </span>
              </div>
              <p className="text-xs text-slate-800">
                <strong>Critical Allergies:</strong>{' '}
                {unlockedPatient.allergies.join(', ') || 'None documented'}
              </p>
              <div className="bg-white rounded-lg border border-amber-200 divide-y divide-slate-100">
                {records
                  .filter((r) => r.patientId === unlockedPatient.id)
                  .slice(0, 3)
                  .map((r) => (
                    <div key={r.id} className="p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 tabular-nums">
                          {r.visitDate} · {r.hospitalName}
                        </p>
                        <p className="text-xs font-semibold text-slate-900 truncate">{r.title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectRecord(r)}
                        className="text-xs font-semibold text-teal-800 hover:underline shrink-0"
                      >
                        View
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Emergency Access Audit Log ({emergencyLogs.length})
              </h3>
            </div>
            {emergencyLogs.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No emergency break-glass events logged yet. Submit the form to test.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {emergencyLogs.map((log) => (
                  <div key={log.id} className="p-4 text-xs space-y-1">
                    <div className="flex items-center justify-between text-slate-500 tabular-nums">
                      <span className="font-semibold text-rose-700">
                        {log.hospitalName} · {log.actorName}
                      </span>
                      <span className="font-mono">{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="font-semibold text-slate-900">
                      Patient: {log.patientName} ({log.patientId})
                    </p>
                    <p className="text-slate-600">Reason: {log.purpose}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function setEmergencyClinicianFallback(
  val: string,
  setter: React.Dispatch<React.SetStateAction<string>>
) {
  setter(val);
}
