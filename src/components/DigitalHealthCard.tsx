import React, { useMemo, useState } from 'react';
import { Printer, RotateCw, ShieldCheck, User } from 'lucide-react';
import { Patient } from '../types/ehr';

interface DigitalHealthCardProps {
  patient: Patient;
  compact?: boolean;
}

// Deterministic 21x21 QR-like matrix seeded by Patient ID for crisp vector rendering
function buildQrMatrix(seed: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isInner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 3) % 2 === 0;
    }
  }

  return grid;
}

export function QrCodeSvg({ value, size = 96 }: { value: string; size?: number }) {
  const matrix = useMemo(() => buildQrMatrix(value), [value]);
  const n = matrix.length;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${n} ${n}`}
      className="bg-white p-1.5 rounded-lg border border-slate-200 shrink-0"
      role="img"
      aria-label={`Health ID QR code for ${value}`}
    >
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell ? (
            <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0F172A" />
          ) : null
        )
      )}
    </svg>
  );
}

export function DigitalHealthCard({ patient, compact = false }: DigitalHealthCardProps) {
  const [showBack, setShowBack] = useState(false);
  const [imgError, setImgError] = useState(false);

  return (
    <div className="space-y-3">
      <div
        className={`relative overflow-hidden rounded-2xl border border-teal-800/30 bg-teal-950 text-white ${
          compact ? 'p-5' : 'p-6 sm:p-7'
        }`}
      >
        {/* Subtle geometric accent grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-15"
          style={{
            backgroundImage:
              'radial-gradient(circle at 90% 15%, #34D399 0%, transparent 45%), radial-gradient(circle at 10% 90%, #0D9488 0%, transparent 40%)',
          }}
        />

        {!showBack ? (
          <div className="relative z-10 flex flex-col justify-between gap-6">
            {/* Header Row */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-emerald-300 text-xs font-medium">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>MedWallet Unified Health ID</span>
                </div>
                <p className="font-mono text-lg sm:text-xl font-semibold tracking-wide text-white mt-1 tabular-nums">
                  {patient.id}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-teal-200/80">Blood Group</p>
                <p className="font-display text-xl font-bold text-emerald-300 tabular-nums">
                  {patient.bloodGroup}
                </p>
              </div>
            </div>

            {/* Body Row */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
              <div className="flex items-center gap-4 min-w-0">
                {!imgError && patient.avatarUrl ? (
                  <img
                    src={patient.avatarUrl}
                    alt={patient.fullName}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-16 h-16 rounded-xl object-cover border border-teal-700/80 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-teal-900 border border-teal-700 flex items-center justify-center shrink-0">
                    <User className="w-7 h-7 text-emerald-300" />
                  </div>
                )}

                <div className="min-w-0">
                  <p className="text-[11px] text-teal-200/80">Cardholder Name</p>
                  <p className="font-display text-lg font-bold text-white truncate">
                    {patient.fullName}
                  </p>
                  <p className="text-xs text-teal-100/90 mt-1 tabular-nums">
                    DOB: {patient.dob} <span aria-hidden="true">·</span> {patient.gender}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 self-start sm:self-end">
                <QrCodeSvg value={patient.id} size={compact ? 78 : 92} />
              </div>
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col justify-between gap-5 min-h-[188px]">
            <div className="flex items-center justify-between border-b border-teal-800 pb-3">
              <span className="text-xs font-semibold text-emerald-300">
                Emergency & Verification Details
              </span>
              <span className="font-mono text-xs text-teal-200 tabular-nums">{patient.id}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-teal-300/80">Mobile Number</p>
                <p className="font-mono text-white mt-0.5 tabular-nums">{patient.mobile}</p>
              </div>
              <div>
                <p className="text-teal-300/80">Emergency Contact</p>
                <p className="text-white mt-0.5">{patient.emergencyContact}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-teal-300/80">Known Allergies</p>
                <p className="text-white mt-0.5">
                  {patient.allergies.length > 0
                    ? patient.allergies.join(' · ')
                    : 'No documented allergies'}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-teal-300/80">Registered Address</p>
                <p className="text-teal-100 mt-0.5">{patient.address}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 no-print">
        <button
          type="button"
          onClick={() => setShowBack((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-800 hover:text-teal-950 transition-colors"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>{showBack ? 'View Front of Card' : 'View Emergency Info (Back)'}</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Health ID</span>
        </button>
      </div>
    </div>
  );
}
