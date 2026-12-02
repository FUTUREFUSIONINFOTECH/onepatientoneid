
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { EHRProvider } from './context/EHRContext';
import { LandingPage } from './pages/LandingPage';
import { RegisterPatientPage } from './pages/RegisterPatientPage';
import { LoginPage } from './pages/LoginPage';
import { PatientPortal } from './pages/patient/PatientPortal';
import { HospitalPortal } from './pages/hospital/HospitalPortal';
import { AdminPortal } from './pages/admin/AdminPortal';
import { PatientMobileApp } from './pages/patient/PatientMobileApp';

export default function App() {
  return (
    <EHRProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegisterPatientPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login/:role" element={<LoginPage />} />
          <Route path="/patient/*" element={<PatientPortal />} />
          <Route path="/patient-app" element={<PatientMobileApp />} />
          <Route path="/hospital/*" element={<HospitalPortal />} />
          <Route path="/admin/*" element={<AdminPortal />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </EHRProvider>
  );
}
