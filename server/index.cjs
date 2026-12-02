const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT || 4000);
const DB_PATH = process.env.EHR_DB_PATH || path.join(__dirname, 'MedWallet-demo.sqlite');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS ehr_snapshot (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    state_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`);

const allowedOrigins = (process.env.CORS_ORIGINS || '*').split(',').map(v => v.trim());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
}));
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'MedWallet demo API', storage: 'SQLite' });
});

app.get('/api/state', (_req, res) => {
  const row = db.prepare('SELECT state_json, updated_at FROM ehr_snapshot WHERE id = 1').get();
  if (!row) return res.json({ state: null, updatedAt: null });
  try {
    return res.json({ state: JSON.parse(row.state_json), updatedAt: row.updated_at });
  } catch {
    return res.status(500).json({ error: 'Stored state is invalid JSON' });
  }
});

app.put('/api/state', (req, res) => {
  const state = req.body && req.body.state;
  if (!state || !Array.isArray(state.patients) || !Array.isArray(state.hospitals) ||
      !Array.isArray(state.records) || !Array.isArray(state.hospitalRegistrations)) {
    return res.status(400).json({ error: 'Invalid MedWallet state payload' });
  }
  // Enforce the identity invariant at the API boundary: every hospital link
  // must point to an existing permanent patient and approved/known hospital.
  const patientIds = new Set(state.patients.map(p => p.id));
  const hospitalIds = new Set(state.hospitals.map(h => h.id));
  const uniqueLinks = new Set();
  for (const link of state.hospitalRegistrations) {
    const key = `${link.patientId}::${link.hospitalId}`;
    if (!patientIds.has(link.patientId) || !hospitalIds.has(link.hospitalId) || uniqueLinks.has(key)) {
      return res.status(400).json({ error: 'Invalid or duplicate patient-hospital registration link' });
    }
    uniqueLinks.add(key);
    if (!link.hospitalPatientId || !link.patientId.startsWith('MED-')) {
      return res.status(400).json({ error: 'Hospital links must retain the existing permanent Patient ID and have a local Hospital Patient ID' });
    }
  }
  const updatedAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO ehr_snapshot (id, state_json, updated_at) VALUES (1, ?, ?)
    ON CONFLICT(id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at
  `).run(JSON.stringify(state), updatedAt);
  return res.json({ ok: true, updatedAt });
});

app.listen(PORT, () => {
  console.log(`MedWallet demo API listening on http://localhost:${PORT}`);
  console.log(`SQLite database: ${DB_PATH}`);
});
