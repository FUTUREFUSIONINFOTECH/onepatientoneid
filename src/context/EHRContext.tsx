import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AuditAction,
  AuditLog,
  AuthSession,
  ConsentRecord,
  ConsentStatus,
  Doctor,
  Hospital,
  MedicalRecord,
  Patient,
  UserRole,
} from '../types/ehr';
import {
  DEMO_IMAGES,
  INITIAL_AUDIT_LOGS,
  INITIAL_CONSENTS,
  INITIAL_DOCTORS,
  INITIAL_HOSPITALS,
  INITIAL_PATIENTS,
  INITIAL_RECORDS,
} from '../data/seedData';

const STORAGE_KEY = 'medaxis_ehr_demo_state_v1';

export interface HospitalPatientRegistration {
  id: string;
  patientId: string;
  patientName: string;
  hospitalPatientId: string;
  hospitalId: string;
  hospitalName: string;
  registeredAt: string;
  registeredBy: string;
  status: 'active';
}

interface PersistedState {
  patients: Patient[];
  hospitals: Hospital[];
  doctors: Doctor[];
  records: MedicalRecord[];
  consents: ConsentRecord[];
  auditLogs: AuditLog[];
  hospitalRegistrations: HospitalPatientRegistration[];
  session: AuthSession | null;
}

interface RegisterPatientInput {
  fullName: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  mobile: string;
  email: string;
  password?: string;
  bloodGroup: Patient['bloodGroup'];
  address: string;
  emergencyContact: string;
  avatarUrl?: string;
  allergies?: string[];
  currentMedications?: string[];
}

interface RegisterHospitalInput {
  name: string;
  registrationNumber: string;
  email: string;
  type: string;
  city: string;
  phone: string;
  address: string;
}

interface AddRecordInput extends Omit<MedicalRecord, 'id' | 'createdAt'> {}

interface EHRContextValue extends PersistedState {
  login: (
    role: UserRole,
    email: string,
    password: string,
    hospitalOverrideId?: string
  ) => { ok: boolean; error?: string };
  logout: () => void;
  registerPatient: (input: RegisterPatientInput) => Patient;
  registerPatientAtHospital: (
    patientId: string,
    hospitalId: string,
    registeredBy: string
  ) => HospitalPatientRegistration;
  registerNewPatientAtHospital: (
    input: RegisterPatientInput,
    hospitalId: string,
    registeredBy: string
  ) => { patient: Patient; registration: HospitalPatientRegistration };
  requestConsent: (patientId: string, hospitalId: string, purpose: string) => void;
  updateConsentStatus: (consentId: string, status: ConsentStatus) => void;
  revokeHospitalAccess: (patientId: string, hospitalId: string) => void;
  logHospitalRecordView: (patientId: string, hospitalId: string, actorName: string, purpose: string) => void;
  triggerEmergencyAccess: (
    patientId: string,
    hospitalId: string,
    actorName: string,
    reason: string
  ) => void;
  addMedicalRecord: (input: AddRecordInput) => MedicalRecord;
  approveHospital: (hospitalId: string) => void;
  rejectHospital: (hospitalId: string) => void;
  registerHospital: (input: RegisterHospitalInput, autoApprove?: boolean) => Hospital;
  addDoctor: (doctor: Omit<Doctor, 'id'>) => Doctor;
  getConsentStatus: (patientId: string, hospitalId: string) => ConsentRecord | undefined;
  resetDemoData: () => void;
}

const defaultState = (): PersistedState => ({
  patients: INITIAL_PATIENTS,
  hospitals: INITIAL_HOSPITALS,
  doctors: INITIAL_DOCTORS,
  records: INITIAL_RECORDS,
  consents: INITIAL_CONSENTS,
  auditLogs: INITIAL_AUDIT_LOGS,
  hospitalRegistrations: [],
  session: null,
});

function loadInitialState(): PersistedState {
  try {
    if (typeof window === 'undefined') return defaultState();
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed.patients || !parsed.hospitals || !parsed.records) {
      return defaultState();
    }
    return {
      ...parsed,
      hospitalRegistrations: Array.isArray(parsed.hospitalRegistrations)
        ? parsed.hospitalRegistrations.map((link: any, index: number) => ({
            ...link,
            hospitalPatientId:
              link.hospitalPatientId ||
              `HPR-${String(link.hospitalId || 'HOSP').replace(/[^a-z0-9]/gi, '').slice(-5).toUpperCase()}-${String(index + 1).padStart(6, '0')}`,
          }))
        : [],
    };
  } catch {
    return defaultState();
  }
}

const EHRContext = createContext<EHRContextValue | null>(null);

export function EHRProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignore quota errors in restricted preview browsers
    }
  }, [state]);

  const appendAudit = (
    prevLogs: AuditLog[],
    entry: Omit<AuditLog, 'id' | 'timestamp'>
  ): AuditLog[] => {
    const newLog: AuditLog = {
      ...entry,
      id: `AUD-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`,
      timestamp: new Date().toISOString(),
    };
    return [newLog, ...prevLogs];
  };

  const login = (
    role: UserRole,
    email: string,
    password: string,
    hospitalOverrideId?: string
  ): { ok: boolean; error?: string } => {
    const cleanEmail = email.trim().toLowerCase();

    if (role === 'patient') {
      const patient = state.patients.find(
        (p) => p.email.toLowerCase() === cleanEmail && p.password === password
      );
      if (!patient) {
        return { ok: false, error: 'Invalid patient email or password. Try patient@demo.com / patient123.' };
      }
      setState((prev) => ({
        ...prev,
        session: {
          role: 'patient',
          userId: patient.id,
          displayName: patient.fullName,
          email: patient.email,
        },
      }));
      return { ok: true };
    }

    if (role === 'hospital') {
      let hospital: Hospital | undefined;
      if (hospitalOverrideId) {
        hospital = state.hospitals.find((h) => h.id === hospitalOverrideId);
      } else {
        hospital = state.hospitals.find(
          (h) => h.email.toLowerCase() === cleanEmail && h.password === password
        );
      }
      if (!hospital) {
        return { ok: false, error: 'Invalid hospital credentials. Try hospital@demo.com / hospital123.' };
      }
      if (hospital.status !== 'approved') {
        return {
          ok: false,
          error: `Hospital registration is currently "${hospital.status}". Super Admin approval is required before clinical access.`,
        };
      }
      setState((prev) => ({
        ...prev,
        session: {
          role: 'hospital',
          userId: hospital.id,
          displayName: hospital.name,
          email: hospital.email,
        },
      }));
      return { ok: true };
    }

    if (role === 'admin') {
      if (cleanEmail === 'admin@demo.com' && password === 'admin123') {
        setState((prev) => ({
          ...prev,
          session: {
            role: 'admin',
            userId: 'ADMIN-001',
            displayName: 'System Administrator',
            email: 'admin@demo.com',
          },
        }));
        return { ok: true };
      }
      return { ok: false, error: 'Invalid administrator credentials. Try admin@demo.com / admin123.' };
    }

    return { ok: false, error: 'Unsupported role.' };
  };

  const logout = () => {
    setState((prev) => ({ ...prev, session: null }));
  };

  const registerPatient = (input: RegisterPatientInput): Patient => {
    const fullName = input.fullName.trim();
    const mobile = input.mobile.trim();
    const email = input.email.trim().toLowerCase();

    if (!fullName || !input.dob || !mobile || !email) {
      throw new Error('Please complete the required patient details.');
    }

    const duplicateMobile = state.patients.some(
      (patient) => patient.mobile.replace(/\D/g, '') === mobile.replace(/\D/g, '')
    );
    if (duplicateMobile) {
      throw new Error('A patient is already registered with this mobile number.');
    }

    const duplicateEmail = state.patients.some(
      (patient) => patient.email.trim().toLowerCase() === email
    );
    if (duplicateEmail) {
      throw new Error('A patient is already registered with this email address.');
    }

    // Only independent patient registration creates a permanent global Patient ID.
    const highestExistingNumber = state.patients.reduce((highest, patient) => {
      const match = patient.id.match(/^MED-2026-(\d+)$/);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
    const newId = `MED-2026-${String(highestExistingNumber + 1).padStart(6, '0')}`;

    const newPatient: Patient = {
      id: newId,
      fullName,
      dob: input.dob,
      gender: input.gender,
      mobile,
      email,
      password: input.password?.trim() || 'patient123',
      bloodGroup: input.bloodGroup,
      address: input.address.trim(),
      emergencyContact: input.emergencyContact.trim(),
      avatarUrl:
        input.avatarUrl ||
        (input.gender === 'Female' ? DEMO_IMAGES.priya : DEMO_IMAGES.arun),
      allergies: input.allergies ?? [],
      currentMedications: input.currentMedications ?? [],
      upcomingAppointments: [],
      registeredAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      patients: [newPatient, ...prev.patients],
      auditLogs: appendAudit(prev.auditLogs, {
        patientId: newPatient.id,
        patientName: newPatient.fullName,
        actorName: newPatient.fullName,
        actorRole: 'patient',
        action: 'PATIENT_REGISTERED',
        purpose: `Issued permanent unified Patient ID ${newPatient.id}`,
      }),
    }));

    return newPatient;
  };

  const createHospitalPatientNumber = (
    hospitalId: string,
    currentLinks: HospitalPatientRegistration[]
  ) => {
    const hospitalCode = hospitalId.replace(/[^a-z0-9]/gi, '').slice(-5).toUpperCase() || 'HOSP';
    const nextNumber =
      currentLinks
        .filter((link) => link.hospitalId === hospitalId)
        .reduce((max, link) => {
          const match = link.hospitalPatientId?.match(/-(\d+)$/);
          return match ? Math.max(max, Number(match[1])) : max;
        }, 0) + 1;
    return `HPR-${hospitalCode}-${String(nextNumber).padStart(6, '0')}`;
  };

  // Links an existing global patient identity to this hospital. It never creates a Patient ID.
  const registerPatientAtHospital = (
    patientId: string,
    hospitalId: string,
    registeredBy: string
  ): HospitalPatientRegistration => {
    const patient = state.patients.find((p) => p.id === patientId);
    const hospital = state.hospitals.find((h) => h.id === hospitalId);

    if (!patient) throw new Error('Patient ID not found. Ask the patient to register first.');
    if (!hospital || hospital.status !== 'approved') {
      throw new Error('This hospital is not approved for patient registration.');
    }

    const existing = state.hospitalRegistrations.find(
      (link) => link.patientId === patientId && link.hospitalId === hospitalId
    );
    if (existing) return existing;

    const registration: HospitalPatientRegistration = {
      id: `HPR-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
      patientId: patient.id,
      patientName: patient.fullName,
      hospitalPatientId: createHospitalPatientNumber(hospital.id, state.hospitalRegistrations),
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      registeredAt: new Date().toISOString(),
      registeredBy: registeredBy.trim() || hospital.name,
      status: 'active',
    };

    setState((prev) => {
      // Re-check inside the state update to avoid duplicate patient-hospital links.
      const alreadyLinked = prev.hospitalRegistrations.some(
        (link) => link.patientId === patientId && link.hospitalId === hospitalId
      );
      if (alreadyLinked) return prev;
      return {
        ...prev,
        hospitalRegistrations: [registration, ...prev.hospitalRegistrations],
      };
    });

    return registration;
  };

  // Hospital walk-in registration: create one permanent global ID and one local hospital ID.
  // This is atomic so the hospital link is created together with the patient profile.
  const registerNewPatientAtHospital = (
    input: RegisterPatientInput,
    hospitalId: string,
    registeredBy: string
  ): { patient: Patient; registration: HospitalPatientRegistration } => {
    const hospital = state.hospitals.find((h) => h.id === hospitalId);
    if (!hospital || hospital.status !== 'approved') {
      throw new Error('This hospital is not approved for patient registration.');
    }

    const fullName = input.fullName.trim();
    const mobile = input.mobile.trim();
    const email = input.email.trim().toLowerCase();
    if (!fullName || !input.dob || !mobile || !email || !input.address.trim() || !input.emergencyContact.trim()) {
      throw new Error('Please complete all required patient details.');
    }
    const normalizedMobile = mobile.replace(/\D/g, '');
    if (normalizedMobile.length < 10) throw new Error('Enter a valid mobile number.');
    if (state.patients.some((p) => p.mobile.replace(/\D/g, '') === normalizedMobile)) {
      throw new Error('This mobile number is already registered. Search using the mobile number and link the existing Patient ID.');
    }
    if (state.patients.some((p) => p.email.trim().toLowerCase() === email)) {
      throw new Error('This email is already registered. Search using the patient mobile number or permanent ID.');
    }

    const highestExistingNumber = state.patients.reduce((highest, patient) => {
      const match = patient.id.match(/^MED-2026-(\d+)$/);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
    const patientId = `MED-2026-${String(highestExistingNumber + 1).padStart(6, '0')}`;
    const patient: Patient = {
      id: patientId,
      fullName,
      dob: input.dob,
      gender: input.gender,
      mobile,
      email,
      password: input.password?.trim() || 'patient123',
      bloodGroup: input.bloodGroup,
      address: input.address.trim(),
      emergencyContact: input.emergencyContact.trim(),
      avatarUrl: input.avatarUrl || (input.gender === 'Female' ? DEMO_IMAGES.priya : DEMO_IMAGES.arun),
      allergies: input.allergies ?? [],
      currentMedications: input.currentMedications ?? [],
      upcomingAppointments: [],
      registeredAt: new Date().toISOString(),
    };

    const registration: HospitalPatientRegistration = {
      id: `HPR-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
      patientId,
      patientName: fullName,
      hospitalPatientId: createHospitalPatientNumber(hospitalId, state.hospitalRegistrations),
      hospitalId,
      hospitalName: hospital.name,
      registeredAt: new Date().toISOString(),
      registeredBy: registeredBy.trim() || hospital.name,
      status: 'active',
    };

    setState((prev) => ({
      ...prev,
      patients: [patient, ...prev.patients],
      hospitalRegistrations: [registration, ...prev.hospitalRegistrations],
      auditLogs: appendAudit(prev.auditLogs, {
        patientId,
        patientName: fullName,
        hospitalId,
        hospitalName: hospital.name,
        actorName: registeredBy.trim() || hospital.name,
        actorRole: 'hospital',
        action: 'PATIENT_REGISTERED',
        purpose: `New patient registered at ${hospital.name}; permanent ID ${patientId}; local hospital ID ${registration.hospitalPatientId}`,
      }),
    }));

    return { patient, registration };
  };

  const requestConsent = (patientId: string, hospitalId: string, purpose: string) => {
    const patient = state.patients.find((p) => p.id === patientId);
    const hospital = state.hospitals.find((h) => h.id === hospitalId);
    if (!patient || !hospital) return;

    const now = new Date().toISOString();
    setState((prev) => {
      const existing = prev.consents.find(
        (c) => c.patientId === patientId && c.hospitalId === hospitalId
      );
      let nextConsents: ConsentRecord[];
      if (existing) {
        nextConsents = prev.consents.map((c) =>
          c.id === existing.id
            ? { ...c, status: 'pending', purpose, requestedAt: now, updatedAt: now }
            : c
        );
      } else {
        nextConsents = [
          {
            id: `CNS-${Date.now().toString().slice(-6)}`,
            patientId,
            hospitalId,
            hospitalName: hospital.name,
            purpose,
            status: 'pending',
            requestedAt: now,
            updatedAt: now,
          },
          ...prev.consents,
        ];
      }

      return {
        ...prev,
        consents: nextConsents,
        auditLogs: appendAudit(prev.auditLogs, {
          patientId,
          patientName: patient.fullName,
          hospitalId,
          hospitalName: hospital.name,
          actorName: hospital.name,
          actorRole: 'hospital',
          action: 'CONSENT_REQUESTED',
          purpose,
        }),
      };
    });
  };

  const updateConsentStatus = (consentId: string, status: ConsentStatus) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.consents.find((c) => c.id === consentId);
      if (!target) return prev;
      const patient = prev.patients.find((p) => p.id === target.patientId);
      const action: AuditAction = status === 'approved' ? 'CONSENT_APPROVED' : 'CONSENT_REVOKED';

      return {
        ...prev,
        consents: prev.consents.map((c) =>
          c.id === consentId ? { ...c, status, updatedAt: now } : c
        ),
        auditLogs: appendAudit(prev.auditLogs, {
          patientId: target.patientId,
          patientName: patient?.fullName || target.patientId,
          hospitalId: target.hospitalId,
          hospitalName: target.hospitalName,
          actorName: patient?.fullName || 'Patient',
          actorRole: 'patient',
          action,
          purpose: target.purpose,
        }),
      };
    });
  };

  const revokeHospitalAccess = (patientId: string, hospitalId: string) => {
    const existing = state.consents.find(
      (c) => c.patientId === patientId && c.hospitalId === hospitalId
    );
    if (existing) {
      updateConsentStatus(existing.id, 'revoked');
    }
  };

  const logHospitalRecordView = (
    patientId: string,
    hospitalId: string,
    actorName: string,
    purpose: string
  ) => {
    const patient = state.patients.find((p) => p.id === patientId);
    const hospital = state.hospitals.find((h) => h.id === hospitalId);
    if (!patient || !hospital) return;

    setState((prev) => ({
      ...prev,
      auditLogs: appendAudit(prev.auditLogs, {
        patientId,
        patientName: patient.fullName,
        hospitalId,
        hospitalName: hospital.name,
        actorName,
        actorRole: 'hospital',
        action: 'VIEW_RECORDS',
        purpose,
      }),
    }));
  };

  const triggerEmergencyAccess = (
    patientId: string,
    hospitalId: string,
    actorName: string,
    reason: string
  ) => {
    const patient = state.patients.find((p) => p.id === patientId);
    const hospital = state.hospitals.find((h) => h.id === hospitalId);
    if (!patient || !hospital) return;

    setState((prev) => ({
      ...prev,
      auditLogs: appendAudit(prev.auditLogs, {
        patientId,
        patientName: patient.fullName,
        hospitalId,
        hospitalName: hospital.name,
        actorName,
        actorRole: 'hospital',
        action: 'EMERGENCY_ACCESS',
        purpose: reason,
        isEmergency: true,
      }),
    }));
  };

  const addMedicalRecord = (input: AddRecordInput): MedicalRecord => {
    const newRecord: MedicalRecord = {
      ...input,
      id: `REC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => {
      const patient = prev.patients.find((p) => p.id === input.patientId);
      // Sync newly added prescriptions into current medications if applicable
      const updatedPatients = prev.patients.map((p) => {
        if (p.id !== input.patientId) return p;
        let nextMeds = [...p.currentMedications];
        if (input.prescriptions.length > 0) {
          const added = input.prescriptions.map((rx) => `${rx.medicine} · ${rx.frequency}`);
          nextMeds = Array.from(new Set([...added, ...nextMeds])).slice(0, 8);
        }
        let nextAllergies = [...p.allergies];
        if (input.category === 'Allergy History' && input.diagnosis) {
          nextAllergies = Array.from(new Set([input.diagnosis, ...nextAllergies]));
        }
        return { ...p, currentMedications: nextMeds, allergies: nextAllergies };
      });

      return {
        ...prev,
        patients: updatedPatients,
        records: [newRecord, ...prev.records],
        auditLogs: appendAudit(prev.auditLogs, {
          patientId: input.patientId,
          patientName: patient?.fullName || input.patientId,
          hospitalId: input.hospitalId,
          hospitalName: input.hospitalName,
          actorName: input.doctorName,
          actorRole: 'hospital',
          action: 'ADD_RECORD',
          purpose: `${input.category}: ${input.title}`,
        }),
      };
    });

    return newRecord;
  };

  const approveHospital = (hospitalId: string) => {
    setState((prev) => {
      const target = prev.hospitals.find((h) => h.id === hospitalId);
      if (!target) return prev;
      return {
        ...prev,
        hospitals: prev.hospitals.map((h) =>
          h.id === hospitalId ? { ...h, status: 'approved' } : h
        ),
        auditLogs: appendAudit(prev.auditLogs, {
          hospitalId: target.id,
          hospitalName: target.name,
          actorName: 'Super Admin',
          actorRole: 'admin',
          action: 'HOSPITAL_APPROVED',
          purpose: `Verified registration ${target.registrationNumber} and activated portal access`,
        }),
      };
    });
  };

  const rejectHospital = (hospitalId: string) => {
    setState((prev) => {
      const target = prev.hospitals.find((h) => h.id === hospitalId);
      if (!target) return prev;
      return {
        ...prev,
        hospitals: prev.hospitals.map((h) =>
          h.id === hospitalId ? { ...h, status: 'rejected' } : h
        ),
        auditLogs: appendAudit(prev.auditLogs, {
          hospitalId: target.id,
          hospitalName: target.name,
          actorName: 'Super Admin',
          actorRole: 'admin',
          action: 'HOSPITAL_REJECTED',
          purpose: `Declined onboarding request for ${target.registrationNumber}`,
        }),
      };
    });
  };

  const registerHospital = (input: RegisterHospitalInput, autoApprove = true): Hospital => {
    const newHosp: Hospital = {
      id: `HOSP-${String(state.hospitals.length + 1).padStart(3, '0')}`,
      name: input.name.trim(),
      registrationNumber: input.registrationNumber.trim().toUpperCase(),
      email: input.email.trim().toLowerCase(),
      password: 'hospital123',
      type: input.type.trim(),
      city: input.city.trim(),
      phone: input.phone.trim(),
      address: input.address.trim(),
      status: autoApprove ? 'approved' : 'pending',
      requestedAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      hospitals: [newHosp, ...prev.hospitals],
      auditLogs: appendAudit(prev.auditLogs, {
        hospitalId: newHosp.id,
        hospitalName: newHosp.name,
        actorName: autoApprove ? 'Super Admin' : newHosp.name,
        actorRole: autoApprove ? 'admin' : 'hospital',
        action: autoApprove ? 'HOSPITAL_APPROVED' : 'HOSPITAL_REGISTERED',
        purpose: `Registered ${newHosp.name} (${newHosp.registrationNumber})`,
      }),
    }));

    return newHosp;
  };

  const addDoctor = (doctorInput: Omit<Doctor, 'id'>): Doctor => {
    const doc: Doctor = {
      ...doctorInput,
      id: `DOC-${String(state.doctors.length + 1).padStart(3, '0')}`,
    };
    setState((prev) => ({
      ...prev,
      doctors: [doc, ...prev.doctors],
    }));
    return doc;
  };

  const getConsentStatus = (patientId: string, hospitalId: string) => {
    return state.consents.find(
      (c) => c.patientId === patientId && c.hospitalId === hospitalId
    );
  };

  const resetDemoData = () => {
    const fresh = defaultState();
    setState(fresh);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    }
  };

  return (
    <EHRContext.Provider
      value={{
        ...state,
        login,
        logout,
        registerPatient,
        registerPatientAtHospital,
        registerNewPatientAtHospital,
        requestConsent,
        updateConsentStatus,
        revokeHospitalAccess,
        logHospitalRecordView,
        triggerEmergencyAccess,
        addMedicalRecord,
        approveHospital,
        rejectHospital,
        registerHospital,
        addDoctor,
        getConsentStatus,
        resetDemoData,
      }}
    >
      {children}
    </EHRContext.Provider>
  );
}

export function useEHR() {
  const ctx = useContext(EHRContext);
  if (!ctx) {
    throw new Error('useEHR must be used inside EHRProvider');
  }
  return ctx;
}
