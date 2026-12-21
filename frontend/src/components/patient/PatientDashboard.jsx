import React, { useEffect, useState, useCallback } from 'react';
import {
  HeartPulse,
  UserRound,
  FileText,
  Activity,
  Pill,
  CalendarClock,
  Salad,
  TrendingUp,
  Landmark,
  MessageSquareHeart,
  QrCode,
  AlertTriangle,
  CheckCircle2,
  Bell,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import Sidebar from '../common/Sidebar';
import TrustBadge from '../common/TrustBadge';
import { ReadAloudButton } from '../common/VoiceControls';
import HealthProfileTab from './HealthProfileTab';
import MedicalReportsTab from './MedicalReportsTab';
import RiskAssessmentTab from './RiskAssessmentTab';
import MedicinesTab from './MedicinesTab';
import AppointmentsTab from './AppointmentsTab';
import PrecautionsTab from './PrecautionsTab';
import ProgressTab from './ProgressTab';
import SchemesTab from './SchemesTab';
import RuralAssistantTab from './RuralAssistantTab';
import SafetyCircleTab from './SafetyCircleTab';

export default function PatientDashboard() {
  const { user, tr, notify, triggerEmergency } = useApp();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiRequest('/patient/overview');
      setData(res);
      if (res.emergencyCheck?.isEmergency) {
        triggerEmergency(res.emergencyCheck);
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify, triggerEmergency]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const careLinkActive = (data?.careLinkAlerts || []).filter((c) => c.status !== 'resolved');
  const overdueCheckups = (data?.checkups || []).filter((c) => c.status === 'overdue');

  const sections = [
    {
      label: 'My Heart Care',
      items: [
        { id: 'overview', label: tr('nav.overview'), icon: <HeartPulse size={17} /> },
        { id: 'profile', label: tr('nav.profile'), icon: <UserRound size={17} />, badge: data?.dataQuality?.issues?.length || 0, badgeColor: 'amber' },
        { id: 'reports', label: tr('nav.reports'), icon: <FileText size={17} />, badge: data?.reports?.length || 0, badgeColor: 'teal' },
        { id: 'risk', label: tr('nav.risk'), icon: <Activity size={17} /> },
        { id: 'medicines', label: tr('nav.medicines'), icon: <Pill size={17} />, badge: data?.medicines?.length || 0, badgeColor: 'teal' },
        { id: 'appointments', label: tr('nav.appointments'), icon: <CalendarClock size={17} />, badge: overdueCheckups.length + careLinkActive.length || 0 },
        { id: 'precautions', label: tr('nav.precautions'), icon: <Salad size={17} /> },
        { id: 'progress', label: tr('nav.progress'), icon: <TrendingUp size={17} /> },
      ],
    },
    {
      label: 'Rural, Schemes & Safety',
      items: [
        { id: 'schemes', label: tr('nav.schemes'), icon: <Landmark size={17} /> },
        { id: 'assistant', label: tr('nav.assistant'), icon: <MessageSquareHeart size={17} /> },
        { id: 'safety', label: tr('nav.safety'), icon: <QrCode size={17} /> },
      ],
    },
  ];

  if (loading) {
    return (
      <div className="shell-body">
        <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 40 }}>
          Loading your heart-care workspace...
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
                <div className="badge badge-teal mb-2">
                  <ShieldCheck size={13} />
                  <span>{tr('demoNotice')}</span>
                </div>
                <h1>Welcome back, {user?.name}</h1>
                <p>
                  {user?.village ? `${user.village} · ` : ''}Connected to your cardiologist, trust-labelled reports,
                  daily medicines & government healthcare schemes.
                </p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <ReadAloudButton
                  text={`Welcome ${user?.name}. Your latest blood pressure is ${data?.profile?.systolicBP?.value || 'not recorded'} over ${data?.profile?.diastolicBP?.value || 'not recorded'}. You have ${data?.medicines?.length || 0} active medicines and ${overdueCheckups.length} overdue checkups.`}
                />
                <button className="btn btn-primary btn-sm" onClick={() => setActiveTab('risk')}>
                  Run 10-Year WHO Risk Check
                </button>
              </div>
            </div>

            {/* Flagship CareLink Patient Pre-Travel Alert */}
            {careLinkActive.length > 0 && (
              <div className="alert alert-warning">
                <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ flex: 1 }}>
                  <strong>CareLink Equipment Update — Check Before You Travel!</strong>
                  <p style={{ margin: '4px 0 0' }}>
                    {careLinkActive[0].equipmentName} is currently under maintenance. Your{' '}
                    <strong>{careLinkActive[0].appointmentType}</strong> on{' '}
                    <strong>
                      {careLinkActive[0].appointmentDate} at {careLinkActive[0].appointmentTime}
                    </strong>{' '}
                    is affected.{' '}
                    {careLinkActive[0].patientNotified
                      ? `Staff approved option: ${careLinkActive[0].approvedAction === 'alternate' ? careLinkActive[0].alternateFacility : `Reschedule to ${careLinkActive[0].suggestedSlot}`}.`
                      : 'Hospital staff are confirming your updated slot/alternate facility right now.'}
                  </p>
                </div>
                <button className="btn btn-outline btn-sm" onClick={() => setActiveTab('appointments')}>
                  View Details
                </button>
              </div>
            )}

            {/* KPI Summary Row */}
            <div className="grid-4">
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">Blood Pressure</div>
                  <div className="kpi-value">
                    {data?.profile?.systolicBP?.value
                      ? `${data.profile.systolicBP.value}/${data.profile.diastolicBP?.value || '—'}`
                      : '—'}
                  </div>
                  <div className="mt-2">
                    <TrustBadge
                      source={data?.profile?.systolicBP?.source || 'patient-entered'}
                      date={data?.profile?.systolicBP?.date}
                    />
                  </div>
                </div>
                <div className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                  <HeartPulse size={20} />
                </div>
              </div>

              <div className="kpi-card">
                <div>
                  <div className="kpi-label">Preliminary AI Risk (UCI Demo)</div>
                  <div className="kpi-value">{data?.latestRisk?.category || 'Not Run'}</div>
                  <div className="kpi-hint">
                    Review: <strong>{data?.latestRisk?.reviewStatus || '—'}</strong> (not a diagnosis)
                  </div>
                </div>
                <div className="kpi-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
                  <Activity size={20} />
                </div>
              </div>

              <div className="kpi-card">
                <div>
                  <div className="kpi-label">WHO 10-Yr Risk (South Asia)</div>
                  <div className="kpi-value">{data?.latestWho ? `${data.latestWho.category}` : 'Check Now'}</div>
                  <div className="kpi-hint">
                    {data?.latestWho ? `${data.latestWho.percent}% (${data.latestWho.variant})` : 'Ages 40–74 primary tool'}
                  </div>
                </div>
                <div className="kpi-icon" style={{ background: 'var(--rose-soft)', color: 'var(--rose)' }}>
                  <TrendingUp size={20} />
                </div>
              </div>

              <div className="kpi-card">
                <div>
                  <div className="kpi-label">Data Quality Score</div>
                  <div className="kpi-value">{data?.dataQuality?.score ?? 0}%</div>
                  <div className="kpi-hint">{data?.dataQuality?.issues?.length || 0} item(s) to check</div>
                </div>
                <div className="kpi-icon" style={{ background: 'var(--emerald-soft)', color: 'var(--emerald)' }}>
                  <CheckCircle2 size={20} />
                </div>
              </div>
            </div>

            {/* Quick Action Cards */}
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">
                      <Bell size={18} style={{ color: 'var(--primary)' }} /> Recent Notifications & Updates
                    </h3>
                    <p className="card-subtitle">Medicine alerts, doctor reviews & CareLink notices</p>
                  </div>
                </div>
                {(data?.notifications || []).length === 0 ? (
                  <p className="text-muted text-sm">No notifications yet.</p>
                ) : (
                  <div className="flex" style={{ flexDirection: 'column', gap: 10 }}>
                    {data.notifications.slice(0, 5).map((n) => (
                      <div key={n.id} className="card-soft" style={{ padding: 12 }}>
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-sm">{n.title}</strong>
                          <span className="badge badge-teal">{n.type}</span>
                        </div>
                        <p className="text-sm text-muted" style={{ margin: '4px 0 0' }}>
                          {n.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">Your Connected Care Journey</h3>
                    <p className="card-subtitle">One workflow from awareness to follow-up</p>
                  </div>
                </div>
                <div className="grid-2" style={{ gap: 10 }}>
                  <button className="demo-role-btn" onClick={() => setActiveTab('reports')}>
                    <FileText size={18} style={{ color: 'var(--primary)' }} />
                    <div className="font-bold text-sm mt-1">Upload Report (OCR)</div>
                    <div className="text-xs text-muted">ECG / Blood / Lipid PDF</div>
                  </button>
                  <button className="demo-role-btn" onClick={() => setActiveTab('medicines')}>
                    <Pill size={18} style={{ color: 'var(--emerald)' }} />
                    <div className="font-bold text-sm mt-1">Medicine Check-In</div>
                    <div className="text-xs text-muted">Mark Taken / Missed</div>
                  </button>
                  <button className="demo-role-btn" onClick={() => setActiveTab('schemes')}>
                    <Landmark size={18} style={{ color: 'var(--amber)' }} />
                    <div className="font-bold text-sm mt-1">MJPJAY / PM-JAY</div>
                    <div className="text-xs text-muted">Scheme checklist</div>
                  </button>
                  <button className="demo-role-btn" onClick={() => setActiveTab('safety')}>
                    <QrCode size={18} style={{ color: 'var(--rose)' }} />
                    <div className="font-bold text-sm mt-1">Emergency Heart Card</div>
                    <div className="text-xs text-muted">Printable QR + Caregivers</div>
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'profile' && <HealthProfileTab data={data} onRefresh={loadOverview} />}
        {activeTab === 'reports' && <MedicalReportsTab reports={data?.reports || []} onRefresh={loadOverview} />}
        {activeTab === 'risk' && <RiskAssessmentTab data={data} onRefresh={loadOverview} />}
        {activeTab === 'medicines' && <MedicinesTab medicines={data?.medicines || []} logs={data?.medicineLogs || []} onRefresh={loadOverview} />}
        {activeTab === 'appointments' && (
          <AppointmentsTab
            appointments={data?.appointments || []}
            checkups={data?.checkups || []}
            careLinkAlerts={careLinkActive}
            onRefresh={loadOverview}
          />
        )}
        {activeTab === 'precautions' && <PrecautionsTab carePlans={data?.carePlans || []} teachBackChecks={data?.teachBackChecks || []} onRefresh={loadOverview} />}
        {activeTab === 'progress' && <ProgressTab logs={data?.progressLogs || []} onRefresh={loadOverview} />}
        {activeTab === 'schemes' && <SchemesTab />}
        {activeTab === 'assistant' && <RuralAssistantTab />}
        {activeTab === 'safety' && <SafetyCircleTab />}
      </main>
    </div>
  );
}
