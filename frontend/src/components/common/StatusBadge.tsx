import React from 'react';

interface StatusBadgeProps {
  status: string;
  label?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const key = status.toLowerCase();
  const display = label ?? status.replace(/_/g, ' ');
  return (
    <span className={`status-badge status-${key}`}>
      <span className="status-dot" />
      {display}
    </span>
  );
};
