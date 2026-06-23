import styled from 'styled-components';
import { motion } from 'framer-motion';
import { TimelineEvent, Severity } from '../types';
import SeverityBadge from './SeverityBadge';

const EVENT_TYPE_COLORS: Record<string, string> = {
  ERROR: '#ef4444',
  CRITICAL: '#ef4444',
  WARNING: '#f59e0b',
  INFO: '#6366f1',
  RECOVERY: '#22c55e',
  DEPLOY: '#06b6d4',
  ALERT: '#f97316',
};

function getDotColor(event: TimelineEvent, severityColors: Record<Severity, string>): string {
  if (event.severity && severityColors[event.severity]) {
    return severityColors[event.severity];
  }
  return EVENT_TYPE_COLORS[event.eventType] || '#6366f1';
}

const Container = styled.div`
  position: relative;
  padding-left: 36px;
`;

const Line = styled(motion.div)`
  position: absolute;
  left: 13px;
  top: 8px;
  bottom: 8px;
  width: 2px;
  background: linear-gradient(
    to bottom,
    ${({ theme }) => theme.colors.border} 0%,
    transparent 100%
  );
  transform-origin: top;
`;

const EventCard = styled(motion.div)<{ $dotColor: string }>`
  position: relative;
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  transition: border-color 0.2s;

  &:hover {
    border-color: ${({ theme }) => theme.colors.borderLight};
  }

  &::before {
    content: '';
    position: absolute;
    left: -28px;
    top: 16px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: ${({ $dotColor }) => $dotColor};
    border: 2px solid ${({ theme }) => theme.colors.background};
    box-shadow: 0 0 8px ${({ $dotColor }) => $dotColor}60;
  }

  &:last-child {
    margin-bottom: 0;
  }
`;

const EventHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
  flex-wrap: wrap;
`;

const Timestamp = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  font-family: ${({ theme }) => theme.typography.fontFamilyMono};
`;

const EventType = styled.span<{ $color?: string }>`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: 700;
  padding: 2px 8px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  background: ${({ $color }) => ($color ? `${$color}18` : 'rgba(99,102,241,0.1)')};
  color: ${({ $color }) => $color || '#6366f1'};
  border: 1px solid ${({ $color }) => ($color ? `${$color}30` : 'rgba(99,102,241,0.2)')};
`;

const ServiceName = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.colors.accent};
  font-weight: 600;
  padding: 2px 8px;
  background: rgba(6, 182, 212, 0.08);
  border: 1px solid rgba(6, 182, 212, 0.2);
  border-radius: ${({ theme }) => theme.borderRadius.full};
`;

const Description = styled.p`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
  line-height: 1.6;
`;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, x: -16 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3 } },
};

function formatTimestamp(ts: string): string {
  const d = new Date(ts);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

interface TimelineProps {
  events: TimelineEvent[];
}

export default function Timeline({ events }: TimelineProps) {
  const severityColors = {
    CRITICAL: '#ef4444',
    HIGH: '#f97316',
    MEDIUM: '#eab308',
    LOW: '#22c55e',
  };

  return (
    <Container>
      <Line
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
      <motion.div variants={containerVariants} initial="hidden" animate="visible">
        {events.map((event) => {
          const dotColor = getDotColor(event, severityColors);
          const typeColor = EVENT_TYPE_COLORS[event.eventType];
          return (
            <EventCard key={event.id} $dotColor={dotColor} variants={cardVariants}>
              <EventHeader>
                <Timestamp>{formatTimestamp(event.timestamp)}</Timestamp>
                <EventType $color={typeColor}>{event.eventType}</EventType>
                {event.serviceName && <ServiceName>{event.serviceName}</ServiceName>}
                {event.severity && <SeverityBadge severity={event.severity} />}
              </EventHeader>
              <Description>{event.description}</Description>
            </EventCard>
          );
        })}
      </motion.div>
    </Container>
  );
}
