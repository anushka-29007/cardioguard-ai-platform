import React, { useEffect, useState, useCallback } from 'react';
import { Building2, Wrench, AlertTriangle, Users, CheckCircle2, ShieldCheck } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import Sidebar from '../common/Sidebar';

export default function AdminDashboard() {
  const { user, tr, notify } = useApp();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest('/admin/overview');
      setData(res);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const updateIssue = async (id, status, resolutionNotes) => {
    try {
      await apiRequest(`/admin/issues/${id}`, {
        method: 'PATCH',
        body: { status, assignedTo: status === 'in-progress' ? 'Biomedical Team A' : undefined, resolutionNotes },
      });
      notify(`Ticket marked ${status.toUpperCase()}.`, 'success');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const approveCareLink = async (id, action) => {
    try {
      await apiRequest(`/admin/carelink/${id}/approve`, { method: 'PATCH', body: { action } });
      notify(`CareLink pre-travel notice approved & sent (${action}).`, 'success');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const sections = [
    {
      label: 'Hospital Operations',
      items: [
        { id: 'overview', label: tr('nav.admOverview'), icon: <Building2 size={17} /> },
        { id: 'carelink', label: tr('nav.admCareLink'), icon: <AlertTriangle size={17} />, badge: data?.stats?.affectedAppointments || 0, badgeColor: 'amber' },
        { id: 'issues', label: tr('nav.admIssues'), icon: <Wrench size={17} />, badge: (data?.stats?.pendingIssues || 0) + (data?.stats?.inProgressIssues || 0) },
        { id: 'users', label: tr('nav.admUsers'), icon: <Users size={17} /> },
      ],
    },
  ];

  if (loading) {
    return (
      <div className="shell-body">
        <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 40 }}>
          Loading hospital operations console...
        </div>
      </div>
    );
  }

  const chartData = [
    { name: 'Pending', count: data?.stats?.pendingIssues || 0, color: '#c62e3d' },
    { name: 'In Progress', count: data?.stats?.inProgressIssues || 0, color: '#a85f07' },
    { name: 'Resolved', count: data?.stats?.resolvedIssues || 0, color: '#0d8a6b' },
  ];

  return (
    <div className="shell-body">
      <Sidebar sections={sections} activeTab={activeTab} onSelect={setActiveTab} />

      <main className="main-content">
        <div className="page-hero">
          <div>
            <div className="badge badge-violet mb-2">
              <ShieldCheck size={13} />
              <span>Privacy-Protected Operations Console (No Clinical Records Exposed)</span>
            </div>
            <h1>Hospital Administrator — {user?.name}</h1>
            <p>{user?.hospital} · Maintenance, Equipment Readiness & CareLink Coordination</p>
          </div>
        </div>

        {activeTab === 'overview' && (
          <>
            <div className="grid-4">
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">Total Issue Tickets</div>
                  <div className="kpi-value">{data?.stats?.totalIssues || 0}</div>
                  <div className="kpi-hint">{data?.stats?.pendingIssues || 0} pending</div>
                </div>
                <div className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                  <Wrench size={20} />
                </div>
              </div>
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">Equipment Down</div>
                  <div className="kpi-value">{data?.stats?.equipmentDown || 0}</div>
                  <div className="kpi-hint">{data?.stats?.equipmentOperational || 0} operational</div>
                </div>
                <div className="kpi-icon" style={{ background: 'var(--rose-soft)', color: 'var(--rose)' }}>
                  <AlertTriangle size={20} />
                </div>
              </div>
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">CareLink Affected Appts</div>
                  <div className="kpi-value">{data?.stats?.affectedAppointments || 0}</div>
                  <div className="kpi-hint">Awaiting approval</div>
                </div>
                <div className="kpi-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
                  <AlertTriangle size={20} />
                </div>
              </div>
              <div className="kpi-card">
                <div>
                  <div className="kpi-label">Authorised Accounts</div>
                  <div className="kpi-value">{data?.users?.length || 0}</div>
                  <div className="kpi-hint">{data?.stats?.doctorsCount || 0} doctors · {data?.stats?.patientsCount || 0} patients</div>
                </div>
                <div className="kpi-icon" style={{ background: 'var(--emerald-soft)', color: 'var(--emerald)' }}>
                  <Users size={20} />
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <h3 className="card-title mb-3">Hospital Equipment Registry</h3>
                <div className="flex" style={{ flexDirection: 'column', gap: 10 }}>
                  {(data?.equipment || []).map((eq) => (
                    <div key={eq.id} className="card-soft flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <strong>{eq.name}</strong>
                        <div className="text-xs text-muted">{eq.location} · Last serviced: {eq.lastServiced}</div>
                      </div>
                      <span className={`badge ${eq.status === 'operational' ? 'badge-emerald' : eq.status === 'down' ? 'badge-rose' : 'badge-amber'}`}>
                        {eq.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <h3 className="card-title mb-3">Ticket Resolution Status</h3>
                <div style={{ width: '100%', height: 220 }}>
                  <ResponsiveContainer>
                    <BarChart data={chartData}>
                      <XAxis dataKey="name" fontSize={12} stroke="#415c74" />
                      <YAxis allowDecimals={false} fontSize={12} stroke="#627d98" />
                      <Tooltip />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                        {chartData.map((d, i) => (
                          <Cell key={i} fill={d.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'carelink' && (
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  <AlertTriangle size={18} style={{ color: 'var(--amber)' }} /> CareLink: Equipment-to-Patient Impact Alerts [NEW]
                </h3>
                <p className="card-subtitle">
                  <strong>Privacy Notice:</strong> Administrators see appointment impact aliases & time slots — <em>never</em> clinical diagnoses or reports.
                </p>
              </div>
            </div>
            {(data?.careLinkAlerts || []).length === 0 ? (
              <div className="alert alert-success">No active CareLink impact alerts.</div>
            ) : (
              (data?.careLinkAlerts || []).map((cl) => (
                <div key={cl.id} className="card-soft mb-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <strong>{cl.patientAlias}</strong> · {cl.appointmentType} ({cl.appointmentDate} at {cl.appointmentTime})
                      <div className="text-xs text-muted">
                        Doctor: {cl.doctorName} · Blocked by: <strong>{cl.equipmentName}</strong> ({cl.ticketCode})
                      </div>
                      <div className="text-xs text-muted">
                        Suggested Slot: <strong>{cl.suggestedSlot}</strong> · Alternate Facility: {cl.alternateFacility}
                      </div>
                    </div>
                    {cl.status === 'awaiting-approval' ? (
                      <div className="flex gap-2 flex-wrap">
                        <button className="btn btn-primary btn-sm" onClick={() => approveCareLink(cl.id, 'reschedule')}>
                          Approve Reschedule
                        </button>
                        <button className="btn btn-emerald btn-sm" onClick={() => approveCareLink(cl.id, 'alternate')}>
                          Approve Alternate Facility
                        </button>
                      </div>
                    ) : (
                      <span className="badge badge-emerald">
                        <CheckCircle2 size={12} /> {cl.status}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'issues' && (
          <div className="card">
            <h3 className="card-title mb-3">Hospital Issue & Maintenance Tracker (Feature 18)</h3>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Equipment / Category</th>
                    <th>Description</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.issues || []).map((iss) => (
                    <tr key={iss.id}>
                      <td>
                        <strong>{iss.ticketCode}</strong>
                        <div className="text-xs text-muted">By {iss.reportedByName}</div>
                      </td>
                      <td>
                        {iss.equipmentName}
                        <div className="text-xs text-muted">AI: {iss.aiCategory} (x{iss.repeatCount})</div>
                      </td>
                      <td className="text-sm">{iss.description}</td>
                      <td>
                        <span className={`badge ${iss.priority === 'Critical' ? 'badge-rose' : iss.priority === 'High' ? 'badge-orange' : 'badge-amber'}`}>
                          {iss.priority}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${iss.status === 'resolved' ? 'badge-emerald' : iss.status === 'in-progress' ? 'badge-amber' : 'badge-rose'}`}>
                          {iss.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-2 flex-wrap">
                          {iss.status === 'pending' && (
                            <button className="btn btn-soft btn-sm" onClick={() => updateIssue(iss.id, 'in-progress', 'Biomedical engineer dispatched.')}>
                              Start Repair
                            </button>
                          )}
                          {iss.status !== 'resolved' && (
                            <button className="btn btn-emerald btn-sm" onClick={() => updateIssue(iss.id, 'resolved', 'Equipment repaired, tested & restored to service.')}>
                              Resolve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
            <div className="card">
              <h3 className="card-title mb-3">Authorised Accounts & Role-Based Access Control (DPDP-Aware)</h3>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Language</th>
                      <th>Location / Hospital</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.users || []).map((u) => (
                      <tr key={u.id}>
                        <td className="font-bold">{u.name}</td>
                        <td>{u.email}</td>
                        <td><span className={`badge ${u.role === 'cardiologist' ? 'badge-emerald' : u.role === 'admin' ? 'badge-violet' : 'badge-teal'}`}>{u.role}</span></td>
                        <td>{u.preferredLanguage?.toUpperCase()}</td>
                        <td className="text-xs text-muted">{u.village || u.hospital || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h3 className="card-title mb-3">Recent Security Audit Log</h3>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Role</th>
                      <th>Action</th>
                      <th>Target</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.auditLogs || []).slice(0, 15).map((log) => (
                      <tr key={log.id}>
                        <td className="text-xs">{new Date(log.timestamp).toLocaleString()}</td>
                        <td><span className="badge badge-slate">{log.actorRole}</span></td>
                        <td className="font-bold text-xs">{log.action}</td>
                        <td className="text-xs text-muted">{log.target}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
