import styled from 'styled-components';
import { Severity } from '../types';

const Badge = styled.span<{ $severity: Severity }>`
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  color: white;
  background: ${({ theme, $severity }) => theme.colors.severity[$severity]};
  box-shadow: 0 0 12px ${({ theme, $severity }) => theme.colors.severityGlow[$severity]};
  white-space: nowrap;
`;

interface SeverityBadgeProps {
  severity: Severity;
}

export default function SeverityBadge({ severity }: SeverityBadgeProps) {
  return <Badge $severity={severity}>{severity}</Badge>;
}
