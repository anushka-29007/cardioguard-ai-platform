import React, { useEffect, useState } from 'react';
import { CalendarClock, CalendarPlus, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';

export default function AppointmentsTab({ appointments = [], checkups = [], careLinkAlerts = [], onRefresh }) {
  const { notify } = useApp();
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState({
    doctorId: '',
    date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    time: '10:30',
    type: 'Consultation',
    reason: '',
  });

  useEffect(() => {
    apiRequest('/patient/doctors')
      .then((res) => {
        setDoctors(res.doctors || []);
        if (res.doctors?.[0]) setForm((f) => ({ ...f, doctorId: res.doctors[0].id }));
      })
      .catch(() => {});
  }, []);

  const book = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/patient/appointments', { method: 'POST', body: form });
      notify('Appointment request sent! You will receive confirmation shortly.', 'success');
      setForm({ ...form, reason: '' });
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const cancel = async (id) => {
    try {
      await apiRequest(`/patient/appointments/${id}`, { method: 'PATCH', body: { status: 'cancelled' } });
      notify('Appointment cancelled.', 'info');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
      {careLinkAlerts.length > 0 && (
        <div className="alert alert-warning">
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>CareLink Pre-Travel Equipment Alert:</strong> {careLinkAlerts[0].equipmentName} is currently out of service.
            Your <strong>{careLinkAlerts[0].appointmentType}</strong> on {careLinkAlerts[0].appointmentDate} at {careLinkAlerts[0].appointmentTime} is being coordinated.
            <div className="text-xs mt-1">
              Suggested slot: <strong>{careLinkAlerts[0].suggestedSlot}</strong> · Alternate facility: <strong>{careLinkAlerts[0].alternateFacility}</strong>
            </div>
          </div>
        </div>
      )}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form className="card" onSubmit={book}>
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <CalendarPlus size={18} style={{ color: 'var(--primary)' }} /> Book Cardiologist Appointment
              </h3>
              <p className="card-subtitle">Choose visit type — diagnostic tests auto-link to CareLink equipment monitoring.</p>
            </div>
          </div>

          <div className="flex" style={{ flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label>Select Cardiologist</label>
              <select className="select" value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {d.specialization} ({d.hospital})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid-2" style={{ gap: 10 }}>
              <div className="field">
                <label>Date</label>
                <input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
              <div className="field">
                <label>Slot Time</label>
                <select className="select" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })}>
                  <option>09:30</option>
                  <option>10:30</option>
                  <option>11:30</option>
                  <option>14:30</option>
                  <option>15:30</option>
                  <option>16:30</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label>Appointment Type</label>
              <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="Consultation">Consultation</option>
                <option value="ECG Check">ECG Check (links ECG machine)</option>
                <option value="Echo Test">Echo Test (links Echo machine)</option>
                <option value="Follow-up">Follow-up</option>
                <option value="Online Consult">Online Consultation</option>
              </select>
            </div>
            <div className="field">
              <label>Reason / Questions for Doctor</label>
              <input className="input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="e.g. BP follow-up & review lipid report" />
            </div>
            <button type="submit" className="btn btn-primary w-full">
              <CalendarPlus size={15} /> Book Appointment
            </button>
          </div>
        </form>

        {/* Feature 6: Regular Check-ups & Follow-ups */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Clock size={18} style={{ color: 'var(--emerald)' }} /> Regular Check-ups & Follow-ups
              </h3>
              <p className="card-subtitle">Continuous monitoring reminders linked to your cardiac record</p>
            </div>
          </div>

          <div className="flex" style={{ flexDirection: 'column', gap: 10 }}>
            {checkups.map((c) => (
              <div key={c.id} className="card-soft" style={{ padding: 12 }}>
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm">{c.title}</strong>
                  <span
                    className={`badge ${
                      c.status === 'completed' ? 'badge-emerald' : c.status === 'overdue' ? 'badge-rose' : 'badge-teal'
                    }`}
                  >
                    {c.status === 'completed' && <CheckCircle2 size={12} />}
                    {c.status}
                  </span>
                </div>
                <div className="text-xs text-muted mt-1">
                  Due: <strong>{c.dueDate}</strong> {c.notes ? `· ${c.notes}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <CalendarClock size={18} style={{ color: 'var(--primary)' }} /> My Appointments ({appointments.length})
          </h3>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Type</th>
                <th>Cardiologist</th>
                <th>Status</th>
                <th>Notes</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a.id}>
                  <td className="font-bold">{a.date} · {a.time}</td>
                  <td>{a.type}</td>
                  <td>{a.doctorName}</td>
                  <td>
                    <span
                      className={`badge ${
                        a.status === 'confirmed'
                          ? 'badge-emerald'
                          : a.status === 'reschedule-suggested'
                          ? 'badge-amber'
                          : a.status === 'missed' || a.status === 'cancelled'
                          ? 'badge-rose'
                          : 'badge-teal'
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="text-xs text-muted">{a.notes || a.reason || '—'}</td>
                  <td>
                    {['pending', 'confirmed', 'reschedule-suggested'].includes(a.status) && (
                      <button className="btn btn-outline btn-sm" onClick={() => cancel(a.id)}>
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
