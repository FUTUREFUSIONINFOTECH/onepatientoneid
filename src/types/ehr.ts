export type UserRole = 'patient' | 'hospital' | 'admin';

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export type RecordCategory =
  | 'Consultation History'
  | 'Prescription History'
  | 'Laboratory Reports'
  | 'X-Ray Reports'
  | 'MRI / CT Scan Reports'
  | 'Surgery History'
  | 'Vaccination History'
  | 'Allergy History'
  | 'Medication History'
  | 'Discharge Summaries';

export const RECORD_CATEGORIES: RecordCategory[] = [
  'Consultation History',
  'Prescription History',
  'Laboratory Reports',
  'X-Ray Reports',
  'MRI / CT Scan Reports',
  'Surgery History',
  'Vaccination History',
  'Allergy History',
  'Medication History',
  'Discharge Summaries',
];

export interface Appointment {
  id: string;
  hospitalName: string;
  doctorName: string;
  department: string;
  date: string;
  time: string;
  reason: string;
}

export interface Patient {
  id: string; // e.g., MED-2026-000001
  fullName: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  mobile: string;
  email: string;
  password: string;
  bloodGroup: BloodGroup;
  address: string;
  emergencyContact: string;
  avatarUrl: string;
  allergies: string[];
  currentMedications: string[];
  upcomingAppointments: Appointment[];
  registeredAt: string;
}

export type HospitalStatus = 'approved' | 'pending' | 'rejected';

export interface Hospital {
  id: string;
  name: string;
  registrationNumber: string;
  email: string;
  password: string;
  type: string;
  city: string;
  phone: string;
  address: string;
  status: HospitalStatus;
  requestedAt: string;
}

export interface Doctor {
  id: string;
  name: string;
  qualification: string;
  specialization: string;
  hospitalId: string;
  hospitalName: string;
  registrationCode: string;
  avatarUrl: string;
}

export interface PrescriptionItem {
  medicine: string;
  dosage: string;
  frequency: string;
  duration: string;
  notes?: string;
}

export interface UploadedReport {
  id: string;
  fileName: string;
  fileType: 'PDF' | 'IMAGE';
  sizeLabel: string;
  uploadedAt: string;
  previewUrl?: string;
  summaryText?: string;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  category: RecordCategory;
  title: string;
  hospitalId: string;
  hospitalName: string;
  doctorName: string;
  department: string;
  visitDate: string; // YYYY-MM-DD
  diagnosis: string;
  treatment: string;
  prescriptions: PrescriptionItem[];
  reports: UploadedReport[];
  followUpInstructions: string;
  createdAt: string;
}

export type ConsentStatus = 'pending' | 'approved' | 'revoked';

export interface ConsentRecord {
  id: string;
  patientId: string;
  hospitalId: string;
  hospitalName: string;
  purpose: string;
  status: ConsentStatus;
  requestedAt: string;
  updatedAt: string;
}

export type AuditAction =
  | 'PATIENT_REGISTERED'
  | 'CONSENT_REQUESTED'
  | 'CONSENT_APPROVED'
  | 'CONSENT_REVOKED'
  | 'VIEW_RECORDS'
  | 'ADD_RECORD'
  | 'EMERGENCY_ACCESS'
  | 'HOSPITAL_APPROVED'
  | 'HOSPITAL_REJECTED'
  | 'HOSPITAL_REGISTERED';

export interface AuditLog {
  id: string;
  patientId?: string;
  patientName?: string;
  hospitalId?: string;
  hospitalName?: string;
  actorName: string;
  actorRole: UserRole | 'system';
  action: AuditAction;
  purpose: string;
  timestamp: string;
  isEmergency?: boolean;
}

export interface AuthSession {
  role: UserRole;
  userId: string;
  displayName: string;
  email: string;
}
