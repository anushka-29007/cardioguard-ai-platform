import React, { useState } from 'react';
import { FileText, Upload, Share2, CheckCircle2, AlertTriangle, ScanLine } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import TrustBadge from '../common/TrustBadge';

export default function MedicalReportsTab({ reports = [], onRefresh }) {
  const { notify } = useApp();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Cholesterol');
  const [reportDate, setReportDate] = useState(new Date().toISOString().slice(0, 10));
  const [rawText, setRawText] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e) => {
    e.preventDefault();
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('title', title || `${category} Lab Report`);
      fd.append('category', category);
      fd.append('reportDate', reportDate);
      fd.append('rawText', rawText);
      fd.append('sharedWithDoctor', 'true');
      if (file) fd.append('file', file);

      const res = await apiRequest('/patient/reports', { method: 'POST', body: fd, isForm: true });
      notify(`Report uploaded & parsed by AI Reader (${res.extraction?.engine}). Please confirm extracted values.`, 'success');
      setTitle('');
      setRawText('');
      setFile(null);
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const confirmReport = async (rep) => {
    try {
      await apiRequest(`/patient/reports/${rep.id}/confirm`, {
        method: 'PATCH',
        body: { extractedValues: rep.extractedValues },
      });
      notify('Values confirmed! Awaiting cardiologist verification for Doctor-Verified badge.', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleShare = async (rep) => {
    try {
      await apiRequest(`/patient/reports/${rep.id}/share`, {
        method: 'PATCH',
        body: { sharedWithDoctor: !rep.sharedWithDoctor },
      });
      notify(!rep.sharedWithDoctor ? 'Report shared with your cardiologist.' : 'Sharing withdrawn.', 'info');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
      {/* Upload & AI OCR Reader (Feature 2 + Feature 20) */}
      <form className="card" onSubmit={handleUpload}>
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <ScanLine size={18} style={{ color: 'var(--primary)' }} /> Upload Report & AI Medical Report Reader
            </h3>
            <p className="card-subtitle">
              Upload ECG, blood test, or cholesterol PDF/image — AI extracts values and tags them as <strong>OCR-Extracted</strong> until confirmed and doctor-verified.
            </p>
          </div>
          <span className="badge badge-amber">PyMuPDF / OCR Ready</span>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>Report Title</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Lipid Profile March 2026" />
          </div>
          <div className="field">
            <label>Category</label>
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="ECG">ECG</option>
              <option value="Blood Test">Blood Test</option>
              <option value="Cholesterol">Cholesterol</option>
              <option value="Echo">Echo</option>
              <option value="Prescription">Prescription</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="field">
            <label>Report Date</label>
            <input className="input" type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} />
          </div>
          <div className="field">
            <label>Upload PDF / Image / TXT</label>
            <input className="input" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>
        </div>

        <div className="field mt-3">
          <label>Optional: Paste report text for instant parser testing (e.g. "BP: 142/90, Total Cholesterol: 218, LDL: 140, HDL: 44, Fasting Sugar: 116")</label>
          <textarea className="textarea" value={rawText} onChange={(e) => setRawText(e.target.value)} placeholder="Paste lab values or leave blank to run sample OCR demo extraction..." />
        </div>

        <div className="flex justify-between items-center flex-wrap gap-2 mt-3">
          <span className="text-xs text-muted">
            Consent-based storage: You can revoke cardiologist sharing on any report at any time.
          </span>
          <button type="submit" className="btn btn-primary" disabled={uploading}>
            <Upload size={15} />
            <span>{uploading ? 'Extracting Values...' : 'Upload & Run AI Reader'}</span>
          </button>
        </div>
      </form>

      {/* Chronological Report List */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <FileText size={18} style={{ color: 'var(--primary)' }} /> Chronological Digital Medical Records ({reports.length})
            </h3>
            <p className="card-subtitle">Compare extracted lab values and track doctor verification status</p>
          </div>
        </div>

        {reports.length === 0 ? (
          <p className="text-muted text-sm">No reports uploaded yet.</p>
        ) : (
          <div className="flex" style={{ flexDirection: 'column', gap: 14 }}>
            {reports.map((rep) => (
              <div key={rep.id} className="card-soft">
                <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong>{rep.title}</strong>
                      <span className="badge badge-teal">{rep.category}</span>
                      <TrustBadge source={rep.ocrStatus === 'doctor-verified' ? 'doctor-verified' : 'ocr-extracted'} date={rep.reportDate} />
                    </div>
                    <div className="text-xs text-muted mt-1">
                      File: {rep.fileName} {rep.verifiedByDoctor ? `· Verified by ${rep.verifiedByDoctor}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button className={`btn btn-sm ${rep.sharedWithDoctor ? 'btn-soft' : 'btn-outline'}`} onClick={() => toggleShare(rep)}>
                      <Share2 size={13} />
                      <span>{rep.sharedWithDoctor ? 'Shared with Doctor' : 'Private (Share)'}</span>
                    </button>
                    {rep.ocrStatus === 'extracted' && (
                      <button className="btn btn-emerald btn-sm" onClick={() => confirmReport(rep)}>
                        <CheckCircle2 size={13} />
                        <span>Confirm Extracted Values</span>
                      </button>
                    )}
                  </div>
                </div>

                {rep.notes && <p className="text-sm text-muted" style={{ margin: '4px 0 10px' }}>{rep.notes}</p>}

                {rep.extractedValues?.length > 0 && (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Measurement</th>
                          <th>Value</th>
                          <th>Trust Label</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rep.extractedValues.map((ev, idx) => (
                          <tr key={idx}>
                            <td className="font-bold">{ev.label}</td>
                            <td>
                              {ev.value} {ev.unit}
                            </td>
                            <td>
                              <TrustBadge source={ev.source} confidence={ev.confidence} />
                            </td>
                            <td>
                              {ev.unclear ? (
                                <span className="badge badge-amber">
                                  <AlertTriangle size={12} /> Unclear — Verify
                                </span>
                              ) : (
                                <span className="badge badge-emerald">Clear</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
