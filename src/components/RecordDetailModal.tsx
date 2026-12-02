import React, { useState } from 'react';
import {
  Building2,
  Calendar,
  FileImage,
  FileText,
  Lock,
  Stethoscope,
  X,
} from 'lucide-react';
import { MedicalRecord, UploadedReport } from '../types/ehr';

interface RecordDetailModalProps {
  record: MedicalRecord | null;
  onClose: () => void;
  viewerHospitalId?: string;
}

export function RecordDetailModal({
  record,
  onClose,
  viewerHospitalId,
}: RecordDetailModalProps) {
  const [previewReport, setPreviewReport] = useState<UploadedReport | null>(null);
  const [imagePreviewFailed, setImagePreviewFailed] = useState(false);

  if (!record) return null;

  const isExternalOrigin =
    Boolean(viewerHospitalId) && viewerHospitalId !== record.hospitalId;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-detail-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-teal-800">{record.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{record.id}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{record.visitDate}</span>
            </div>
            <h2
              id="record-detail-title"
              className="font-display text-lg sm:text-xl font-bold text-slate-900 mt-1"
            >
              {record.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
            aria-label="Close record details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {isExternalOrigin && (
            <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
              <Lock className="w-4 h-4 text-teal-700 shrink-0" />
              <span>
                Originated at <strong>{record.hospitalName}</strong>. External facilities have
                read-only clinical visibility and cannot alter original records.
              </span>
            </div>
          )}

          {/* Origin Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-slate-100">
            <div className="flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Hospital / Facility</p>
                <p className="text-sm font-semibold text-slate-900">{record.hospitalName}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Stethoscope className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Attending Clinician</p>
                <p className="text-sm font-semibold text-slate-900">{record.doctorName}</p>
                <p className="text-xs text-slate-500">{record.department}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Visit Date</p>
                <p className="text-sm font-semibold text-slate-900 tabular-nums">
                  {record.visitDate}
                </p>
              </div>
            </div>
          </div>

          {/* Clinical Diagnosis & Treatment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Clinical Diagnosis</h3>
              <p className="text-sm text-slate-800 leading-relaxed">{record.diagnosis}</p>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-1.5">
                Treatment & Clinical Notes
              </h3>
              <p className="text-sm text-slate-800 leading-relaxed">{record.treatment}</p>
            </div>
          </div>

          {/* Prescriptions */}
          {record.prescriptions.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-2.5">
                Prescribed Medications
              </h3>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Medication</th>
                      <th className="py-2.5 px-4 font-medium">Dosage</th>
                      <th className="py-2.5 px-4 font-medium">Frequency</th>
                      <th className="py-2.5 px-4 font-medium">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {record.prescriptions.map((rx, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-4 font-medium text-slate-900">{rx.medicine}</td>
                        <td className="py-2.5 px-4 text-slate-600 tabular-nums">{rx.dosage}</td>
                        <td className="py-2.5 px-4 text-slate-600">{rx.frequency}</td>
                        <td className="py-2.5 px-4 text-slate-600 tabular-nums">{rx.duration}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Uploaded Reports */}
          {record.reports.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-2.5">
                Diagnostic Attachments & Reports
              </h3>
              <div className="space-y-2.5">
                {record.reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {rep.fileType === 'IMAGE' ? (
                        <FileImage className="w-5 h-5 text-teal-700 mt-0.5 shrink-0" />
                      ) : (
                        <FileText className="w-5 h-5 text-teal-700 mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {rep.fileName}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {rep.fileType} <span aria-hidden="true">·</span> {rep.sizeLabel}
                        </p>
                        {rep.summaryText && (
                          <p className="text-xs text-slate-600 mt-1">{rep.summaryText}</p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        {
                          setImagePreviewFailed(false);
                          setPreviewReport(previewReport?.id === rep.id ? null : rep);
                        }
                      }
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-teal-800 hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0"
                    >
                      {previewReport?.id === rep.id ? 'Hide Preview' : 'Preview Report'}
                    </button>
                  </div>
                ))}
              </div>

              {previewReport && (
                <div className="mt-3 p-4 rounded-xl border border-slate-200 bg-slate-900 text-white">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono text-emerald-300">
                      {previewReport.fileName}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewReport(null);
                        setImagePreviewFailed(false);
                      }}
                      className="text-xs text-slate-300 hover:text-white"
                    >
                      Close Preview
                    </button>
                  </div>
                  {previewReport.fileType === 'IMAGE' && previewReport.previewUrl && !imagePreviewFailed ? (
                    <img
                      src={previewReport.previewUrl}
                      alt={previewReport.fileName}
                      className="mx-auto w-full max-h-[520px] object-contain rounded-lg bg-black"
                      onError={() => setImagePreviewFailed(true)}
                    />
                  ) : (
                    <div className="bg-white text-slate-900 rounded-lg p-5 space-y-3 text-sm">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <span className="font-display font-bold text-teal-900">
                          {previewReport.fileType === 'IMAGE' ? 'Image preview unavailable' : `${record.hospitalName} — Electronic Report`}
                        </span>
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {record.visitDate}
                        </span>
                      </div>
                      <p className="font-medium text-slate-800">{record.title}</p>
                      <p className="text-slate-600">
                        {previewReport.summaryText || record.diagnosis}
                      </p>
                      {previewReport.fileType === 'IMAGE' && imagePreviewFailed && (
                        <p className="text-xs text-amber-700">The image could not be loaded. Check the report image URL or upload the image again.</p>
                      )}
                      <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                        Digitally signed by {record.doctorName} ({record.department})
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Follow-up Instructions */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500 mb-1">Follow-Up Instructions</h3>
            <p className="text-sm text-slate-800">{record.followUpInstructions}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
