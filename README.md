# MedWallet — Unified Patient Medical Record System

This archive contains the uploaded `src/` application source, the updated identity workflow, and a small SQLite-backed API service for shared **demo** state.

## Patient identity rules implemented

1. Only patient self-registration (`/register`, Patient Portal / App flow) creates a permanent `MED-YYYY-XXXXXX` ID.
2. Hospital lookup searches the existing patient registry. A hospital cannot create a permanent Patient ID.
3. When a valid permanent ID is found, `Register Existing Patient at This Hospital` creates a hospital-local ID (`HPR-<HOSPITAL>-XXXXXX`) and links it to the unchanged permanent ID.
4. A patient can have one local registration per hospital. Re-registering at the same hospital returns the existing link.
5. Medical records continue to reference the permanent `patientId`, not the hospital-local ID.
6. A missing permanent ID displays instructions to register through the Patient Portal first; it does not create a new patient at the hospital.

## Run the frontend

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, copy the env file with:

```powershell
Copy-Item .env.example .env
```

## Run the shared demo API

In another terminal:

```bash
npm run api
```

The API listens on `http://localhost:4000` and stores the shared demo snapshot in `server/MedWallet-demo.sqlite`.

The frontend reads `VITE_EHR_API_URL` from `.env`. Restart Vite after changing `.env`.

Health check: `http://localhost:4000/api/health`

## Important limitations — read before deployment

- The uploaded archive contained only the `src/` directory, not the original root project files, lockfile, deployment configuration, or an existing backend. A minimal Vite project shell and demo API have therefore been added around the supplied source.
- The SQLite API stores one whole-app JSON snapshot. It demonstrates shared data across browsers/devices that point to the same API, but concurrent writes can overwrite one another. It is not a production multi-tenant EHR database.
- The current demo login is not production authentication. The API does not implement user-level authorization, tenant isolation, encryption-at-rest, field-level permissions, consent enforcement at the API boundary, immutable audit storage, backups, or regulatory compliance.
- **Do not put real patient/medical data on this demo API or expose it publicly.** Before real use, replace the snapshot endpoint with authenticated, role-based, hospital-scoped APIs and a properly secured PostgreSQL database; enforce consent and emergency access on the server, encrypt sensitive data, and add audit/backup controls.
- If `VITE_EHR_API_URL` is empty or the API is unavailable, the app falls back to browser LocalStorage. That fallback is local to one browser profile and does not synchronize between hospitals.

## Main changed files

- `src/context/EHRContext.tsx` — permanent ID is issued only by patient registration; hospital registration links an existing patient and creates only a local Hospital Patient ID; optional API snapshot hydration/sync.
- `src/pages/hospital/HospitalPortal.tsx` — a missing ID explains that the patient must first register in the Patient Portal; it never creates a permanent ID.
- `server/index.cjs` — SQLite-backed shared demo API.
