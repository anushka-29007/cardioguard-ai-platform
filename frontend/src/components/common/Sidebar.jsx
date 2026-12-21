import React from 'react';

export default function Sidebar({ sections = [], activeTab, onSelect }) {
  return (
    <aside className="sidebar no-print">
      {sections.map((section) => (
        <React.Fragment key={section.label}>
          <div className="sidebar-section-label">{section.label}</div>
          {section.items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => onSelect(item.id)}
            >
              <span className="nav-item-left">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge !== null && item.badge !== 0 && (
                <span className={`nav-badge ${item.badgeColor || ''}`}>{item.badge}</span>
              )}
            </button>
          ))}
        </React.Fragment>
      ))}
    </aside>
  );
}
