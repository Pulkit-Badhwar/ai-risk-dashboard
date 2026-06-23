import styled from 'styled-components';
import { IncidentStatus } from '../types';

const STATUS_CONFIG: Record<IncidentStatus, { label: string; color: string; bg: string; border: string; dot: string }> = {
  OPEN: {
    label: 'Open',
    color: '#60a5fa',
    bg: 'rgba(96, 165, 250, 0.1)',
    border: 'rgba(96, 165, 250, 0.25)',
    dot: '#60a5fa',
  },
  INVESTIGATING: {
    label: 'Investigating',
    color: '#fb923c',
    bg: 'rgba(251, 146, 60, 0.1)',
    border: 'rgba(251, 146, 60, 0.25)',
    dot: '#fb923c',
  },
  RESOLVED: {
    label: 'Resolved',
    color: '#4ade80',
    bg: 'rgba(74, 222, 128, 0.1)',
    border: 'rgba(74, 222, 128, 0.25)',
    dot: '#4ade80',
  },
};

const Badge = styled.span<{ $cfg: typeof STATUS_CONFIG[IncidentStatus] }>`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: 600;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  color: ${({ $cfg }) => $cfg.color};
  background: ${({ $cfg }) => $cfg.bg};
  border: 1px solid ${({ $cfg }) => $cfg.border};
  white-space: nowrap;
`;

const Dot = styled.span<{ $color: string }>`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
  flex-shrink: 0;
`;

interface StatusBadgeProps {
  status: IncidentStatus;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status];
  return (
    <Badge $cfg={cfg}>
      <Dot $color={cfg.dot} />
      {cfg.label}
    </Badge>
  );
}
