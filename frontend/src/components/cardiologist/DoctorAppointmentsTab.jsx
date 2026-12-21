import React, { useState } from 'react';
import { CalendarClock, AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';

export default function DoctorAppointmentsTab({ appointments = [], careLinkAlerts = [], doctorSlots = [], onRefresh }) {
  const { notify } = useApp();
  const [slotDate, setSlotDate] = useState(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [slotTimes, setSlotTimes] = useState('09:30, 11:00, 14:30, 16:00');

  const updateAppt = async (id, status) => {
    try {
      await apiRequest(`/cardiologist/appointments/${id}`, { method: 'PATCH', body: { status } });
      notify(`Appointment updated to ${status}.`, 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const approveCareLink = async (id, action) => {
    try {
      await apiRequest(`/cardiologist/carelink/${id}/approve`, { method: 'PATCH', body: { action } });
      notify(`CareLink ${action} approved — rural patient notified before travel!`, 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const addSlots = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/cardiologist/slots', {
        method: 'POST',
        body: { date: slotDate, slots: slotTimes.split(',').map((s) => s.trim()).filter(Boolean) },
      });
      notify('Appointment slots published.', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="flex" style={{ flexDirection: 'column', gap: 18 }}>
      {/* Feature 23: CareLink Doctor Approvals */}
      {careLinkAlerts.length > 0 && (
        <div className="card" style={{ borderColor: '#f2d594', background: '#fffcf4' }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <AlertTriangle size={18} style={{ color: 'var(--amber)' }} /> CareLink Equipment-to-Patient Impact Alerts [NEW]
              </h3>
              <p className="card-subtitle">Staff approve every change before patients receive pre-travel notifications.</p>
            </div>
          </div>
          {careLinkAlerts.map((cl) => (
            <div key={cl.id} className="card-soft mb-2" style={{ background: '#ffffff' }}>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <strong>{cl.patientAlias}</strong> — {cl.appointmentType} ({cl.appointmentDate} {cl.appointmentTime})
                  <div className="text-xs text-muted">
                    Blocked by: <strong>{cl.equipmentName}</strong> ({cl.ticketCode}) · Suggested: {cl.suggestedSlot}
                  </div>
                  <div className="text-xs text-muted">Alternate facility: {cl.alternateFacility}</div>
                </div>
                {cl.status === 'awaiting-approval' ? (
                  <div className="flex gap-2 flex-wrap">
                    <button className="btn btn-primary btn-sm" onClick={() => approveCareLink(cl.id, 'reschedule')}>
                      Approve Reschedule & Notify
                    </button>
                    <button className="btn btn-emerald btn-sm" onClick={() => approveCareLink(cl.id, 'alternate')}>
                      Route to Alternate Facility
                    </button>
                  </div>
                ) : (
                  <span className="badge badge-emerald">
                    <CheckCircle2 size={12} /> {cl.status}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Appointments Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <CalendarClock size={18} style={{ color: 'var(--primary)' }} /> Appointments & Follow-up Requests
          </h3>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Date / Time</th>
                <th>Type</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.patientName}</strong>
                    <div className="text-xs text-muted">{a.patientVillage}</div>
                  </td>
                  <td>{a.date} · {a.time}</td>
                  <td>{a.type}</td>
                  <td>
                    <span className={`badge ${a.status === 'confirmed' ? 'badge-emerald' : a.status === 'missed' || a.status === 'cancelled' ? 'badge-rose' : a.status === 'reschedule-suggested' ? 'badge-amber' : 'badge-teal'}`}>
                      {a.status}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-2 flex-wrap">
                      {a.status === 'pending' && (
                        <>
                          <button className="btn btn-emerald btn-sm" onClick={() => updateAppt(a.id, 'confirmed')}>Accept</button>
                          <button className="btn btn-outline btn-sm" onClick={() => updateAppt(a.id, 'cancelled')}>Reject</button>
                        </>
                      )}
                      {a.status === 'confirmed' && (
                        <>
                          <button className="btn btn-soft btn-sm" onClick={() => updateAppt(a.id, 'completed')}>Complete</button>
                          <button className="btn btn-outline btn-sm" onClick={() => updateAppt(a.id, 'missed')}>Mark Missed</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slot Publisher */}
      <form className="card" onSubmit={addSlots}>
        <h3 className="card-title mb-3">
          <Plus size={18} style={{ color: 'var(--primary)' }} /> Publish Available Appointment Slots
        </h3>
        <div className="form-grid">
          <div className="field">
            <label>Date</label>
            <input className="input" type="date" value={slotDate} onChange={(e) => setSlotDate(e.target.value)} />
          </div>
          <div className="field">
            <label>Slots (comma separated)</label>
            <input className="input" value={slotTimes} onChange={(e) => setSlotTimes(e.target.value)} />
          </div>
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">Save Slots</button>
          </div>
        </div>
      </form>
    </div>
  );
}
