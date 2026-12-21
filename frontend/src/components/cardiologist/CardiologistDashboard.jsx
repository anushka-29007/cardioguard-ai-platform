import React, { useEffect, useState, useCallback } from 'react';
import {
  Stethoscope,
  Users,
  Radar,
  CalendarClock,
  FileHeart,
  Wrench,
  AlertTriangle,
  ShieldCheck,
  Activity,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import Sidebar from '../common/Sidebar';
import PatientsListTab from './PatientsListTab';
import CareGapRadarTab from './CareGapRadarTab';
import DoctorAppointmentsTab from './DoctorAppointmentsTab';
import CarePlansTab from './CarePlansTab';
import ReportIssueTab from './ReportIssueTab';

export default function CardiologistDashboard() {
  const { user, tr, notify } = useApp();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest('/cardiologist/overview');
      setData(res);
      if (!selectedPatientId && res.patients?.[0]) {
        setSelectedPatientId(res.patients[0].id);
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify, selectedPatientId]);

  useEffect(() => {
    load();
  }, [load]);

  const careLinkPending = (data?.careLinkAlerts || []).filter((c) => c.status === 'awaiting-approval');
  const highGap = (data?.careGapRadar || []).filter((g) => g.priority === 'High');

  const sections = [
    {
      label: 'Clinical Management',
      items: [
        { id: 'overview', label: tr('nav.docOverview'), icon: <Stethoscope size={17} /> },
        { id: 'patients', label: tr('nav.docPatients'), icon: <Users size={17} />, badge: data?.patients?.length || 0, badgeColor: 'teal' },
        { id: 'caregap', label: tr('nav.docCareGap'), icon: <Radar size={17} />, badge: (data?.careGapRadar?.length || 0) },
        { id: 'appointments', label: tr('nav.docAppointments'), icon: <CalendarClock size={17} />, badge: careLinkPending.length, badgeColor: 'amber' },
        { id: 'careplans', label: tr('nav.docCarePlans'), icon: <FileHeart size={17} /> },
      ],
    },
    {
      label: 'Hospital Support',
      items: [{ id: 'issues', label: tr('nav.docIssues'), icon: <Wrench size={17} /> }],
    },
  ];

  if (loading) {
    return (
      <div className="shell-body">
        <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 40 }}>
          Loading cardiologist workspace...
        </div>
      </div>
    );
  }

  return (
    <div className="shell-body">
      <Sidebar sections={sections} activeTab={activeTab} onSelect={setActiveTab} />

      <main className="main-content">
        {activeTab === 'overview' && (
          <>
            <div className="page-hero">
              <div>
                <div className="badge badge-emerald mb-2">
                  <ShieldCheck size={13} />
                  <span>Doctor-Validated AI Clinical Console</span>
                </div>
                <h1>{user?.name}</h1>
                <p>{user?.specialization} · {user?.hospital}</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button className="btn btn-primary btn-sm" onClick={() => setActiveTab('patients')}>
                  Review Pending AI & OCR
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => setActiveTab('caregap')}>
                  Open Care-Gap Radar
                </button>
              </div>
            </div>

            {careLinkPending.length > 0 && (
              <div className="alert alert-warning">
                <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ flex: 1 }}>
                  <strong>CareLink Flagship Alert:</strong> {careLinkPending.length} upcoming appointment(s) are impacted by{' '}
                  <strong>{careLinkPending[0].equipmentName}</strong> outage. Staff approval required before notifying rural patients!
                </div>
                <button className="btn btn-outline btn-sm" onClick={() => setActiveTab('appointments')}>
                  Approve Alerts
                </button>
              </div>
            )}

            <div className="grid-4">
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">Assigned Patients</div>
                  <div className="kpi-value">{data?.patients?.length || 0}</div>
                  <div className="kpi-hint">With digital records</div>
                </div>
                <div className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                  <Users size={20} />
                </div>
              </div>
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">High Care-Gap Flags</div>
                  <div className="kpi-value">{highGap.length}</div>
                  <div className="kpi-hint">{data?.teachBackFlagged?.length || 0} Teach-Back flagged</div>
                </div>
                <div className="kpi-icon" style={{ background: 'var(--rose-soft)', color: 'var(--rose)' }}>
                  <Radar size={20} />
                </div>
              </div>
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">CareLink Impact Alerts</div>
                  <div className="kpi-value">{careLinkPending.length}</div>
                  <div className="kpi-hint">Awaiting approval</div>
                </div>
                <div className="kpi-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
                  <AlertTriangle size={20} />
                </div>
              </div>
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">Equipment Down</div>
                  <div className="kpi-value">{(data?.equipment || []).filter((e) => e.status === 'down').length}</div>
                  <div className="kpi-hint">{(data?.issues || []).filter((i) => i.status !== 'resolved').length} open tickets</div>
                </div>
                <div className="kpi-icon" style={{ background: 'var(--violet-soft)', color: 'var(--violet)' }}>
                  <Wrench size={20} />
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <h3 className="card-title mb-3">
                  <Activity size={18} style={{ color: 'var(--primary)' }} /> Patients Needing AI / OCR Review
                </h3>
                <div className="flex" style={{ flexDirection: 'column', gap: 10 }}>
                  {(data?.patients || []).map((p) => (
                    <div key={p.id} className="card-soft flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <strong>{p.name}</strong>
                        <div className="text-xs text-muted">{p.village} · Data Quality: {p.dataQuality?.score}%</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`badge ${p.latestRisk?.category === 'High' ? 'badge-rose' : p.latestRisk?.category === 'Moderate' ? 'badge-amber' : 'badge-emerald'}`}>
                          {p.latestRisk?.category || 'No risk'}
                        </span>
                        <button
                          className="btn btn-soft btn-sm"
                          onClick={() => {
                            setSelectedPatientId(p.id);
                            setActiveTab('patients');
                          }}
                        >
                          Open Chart
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <h3 className="card-title mb-3">
                  <Radar size={18} style={{ color: 'var(--rose)' }} /> Priority Care-Gap Radar Preview
                </h3>
                {(data?.careGapRadar || []).slice(0, 4).map((g) => (
                  <div key={g.patientId} className="card-soft mb-2" style={{ padding: 12 }}>
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-sm">{g.patientName}</strong>
                      <span className={`badge ${g.priority === 'High' ? 'badge-rose' : 'badge-amber'}`}>
                        {g.priority} ({g.urgencyScore})
                      </span>
                    </div>
                    <div className="chip-list mt-2">
                      {g.reasons.slice(0, 3).map((r, i) => (
                        <span key={i} className="badge badge-slate">{r.label}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'patients' && (
          <PatientsListTab
            patients={data?.patients || []}
            selectedPatientId={selectedPatientId}
            onSelectPatient={setSelectedPatientId}
            onRefresh={load}
          />
        )}
        {activeTab === 'caregap' && (
          <CareGapRadarTab
            radar={data?.careGapRadar || []}
            teachBackFlagged={data?.teachBackFlagged || []}
            onOpenPatient={(pid) => {
              setSelectedPatientId(pid);
              setActiveTab('patients');
            }}
            onRefresh={load}
          />
        )}
        {activeTab === 'appointments' && (
          <DoctorAppointmentsTab
            appointments={data?.appointments || []}
            careLinkAlerts={data?.careLinkAlerts || []}
            doctorSlots={data?.doctorSlots || []}
            onRefresh={load}
          />
        )}
        {activeTab === 'careplans' && (
          <CarePlansTab
            patients={data?.patients || []}
            selectedPatientId={selectedPatientId}
            onSelectPatient={setSelectedPatientId}
            onRefresh={load}
          />
        )}
        {activeTab === 'issues' && (
          <ReportIssueTab equipment={data?.equipment || []} issues={data?.issues || []} onRefresh={load} />
        )}
      </main>
    </div>
  );
}
