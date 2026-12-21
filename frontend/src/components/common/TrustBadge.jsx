import React from 'react';
import { ShieldCheck, ScanLine, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function TrustBadge({ source = 'patient-entered', date, confidence }) {
  const { tr } = useApp();

  const meta = {
    'doctor-verified': {
      cls: 'badge badge-emerald',
      icon: <ShieldCheck size={12} />,
      label: tr('trust.doctor-verified'),
    },
    'ocr-extracted': {
      cls: 'badge badge-amber',
      icon: <ScanLine size={12} />,
      label: tr('trust.ocr-extracted'),
    },
    'patient-entered': {
      cls: 'badge badge-teal',
      icon: <UserCheck size={12} />,
      label: tr('trust.patient-entered'),
    },
  }[source] || {
    cls: 'badge badge-slate',
    icon: <UserCheck size={12} />,
    label: source,
  };

  return (
    <span className={meta.cls} title={`Source: ${meta.label}${date ? ` • Date: ${date}` : ''}`}>
      {meta.icon}
      <span>{meta.label}</span>
      {date && <span style={{ opacity: 0.78, fontWeight: 500 }}>· {date}</span>}
      {typeof confidence === 'number' && source === 'ocr-extracted' && (
        <span style={{ opacity: 0.78, fontWeight: 500 }}>· {Math.round(confidence * 100)}%</span>
      )}
    </span>
  );
}
