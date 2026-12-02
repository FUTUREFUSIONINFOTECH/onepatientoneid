# MedAxis — Unified Patient Medical Record System

MedAxis is a React + TypeScript + Vite demo for a unified patient health record experience, including patient, hospital and admin portals.

## Requirements

- Node.js 20.19+ (or a version supported by the Vite version in `package.json`)
- npm

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Patient mobile app

Open `http://localhost:3000/patient-app` after starting the dev server.

The patient app is a mobile-first, smartphone-framed web experience that follows the supplied reference design:

- Home dashboard and patient Health ID summary
- Recent medical records and record detail view
- Upcoming appointments
- Digital Health ID card
- Hospital consent requests with approve, decline and revoke actions
- Notifications and patient profile
- Bottom navigation: Home, Records, Health ID, Privacy and Profile

The app uses the existing `EHRProvider` and local demo state, so patient details, records and consent changes are shared with the existing patient portal in the same browser. Demo data is stored in browser `localStorage`.

### Demo patient access

- Email: `patient@demo.com`
- Password: `patient123`

The patient app is a responsive web app, not a compiled native Android APK or iOS app.

## Other portals

- `/` — landing page
- `/login` — sign-in
- `/register` — patient registration
- `/patient` — patient web portal
- `/hospital` — hospital portal
- `/admin` — admin portal

## Build

```bash
npm run build
npm run preview
```

The Vite base path is configured for GitHub Pages at `/onepatientoneid/` in `vite.config.ts`. Update that value if deploying under a different repository path or custom domain.

## Demo data and security

This repository currently demonstrates workflows using browser-local demo data. It is not a production medical-record system. Do not enter real patient information. A production deployment requires a secure backend, verified authentication, authorization, encryption, audit logging, secure file storage and applicable healthcare/privacy compliance controls.
