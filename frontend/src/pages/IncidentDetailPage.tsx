import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Incident, IncidentStatus } from '../types';
import { fetchIncidentById, deleteIncident } from '../api/incidents';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import SeverityBadge from '../components/SeverityBadge';
import StatusSelector from '../components/StatusSelector';
import Timeline from '../components/Timeline';
import IncidentChat from '../components/IncidentChat';

// ─── Layout ──────────────────────────────────────────────────────────────────

const Container = styled(motion.div)`
  max-width: 960px;
  margin: 0 auto;
`;

const BackButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  background: none;
  border: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 500;
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  transition: all ${({ theme }) => theme.transitions.base};
  cursor: pointer;
  font-family: ${({ theme }) => theme.typography.fontFamily};

  &:hover {
    color: ${({ theme }) => theme.colors.text};
    border-color: ${({ theme }) => theme.colors.borderLight};
    background: ${({ theme }) => theme.colors.surfaceElevated};
  }
`;

const PageHeader = styled.div`
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const TitleRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
  flex-wrap: wrap;
`;

const Title = styled.h1`
  font-size: ${({ theme }) => theme.typography.fontSize['2xl']};
  font-weight: 800;
  letter-spacing: -0.03em;
  color: ${({ theme }) => theme.colors.text};
  flex: 1;
  line-height: 1.2;
`;

const FileMeta = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
`;

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: ${({ theme }) => theme.spacing.xl};
  gap: ${({ theme }) => theme.spacing.sm};
`;

const DeleteIncidentButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.md}`};
  background: none;
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: ${({ theme }) => theme.borderRadius.md};
  color: rgba(239, 68, 68, 0.7);
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 500;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  transition: all ${({ theme }) => theme.transitions.base};

  &:hover {
    background: rgba(239, 68, 68, 0.1);
    border-color: #ef4444;
    color: #ef4444;
  }
`;

// ─── Confirm Modal ─────────────────────────────────────────────────────────────

const Overlay = styled(motion.div)`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing.lg};
`;

const ModalBox = styled(motion.div)`
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.xl};
  padding: ${({ theme }) => theme.spacing.xl};
  max-width: 420px;
  width: 100%;
  box-shadow: ${({ theme }) => theme.shadows.xl};
`;

const ModalTitle = styled.h3`
  font-size: ${({ theme }) => theme.typography.fontSize.lg};
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const ModalBody = styled.p`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
  line-height: 1.6;
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const ModalActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const CancelBtn = styled.button`
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.lg}`};
  background: none;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 500;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  transition: all ${({ theme }) => theme.transitions.base};

  &:hover {
    border-color: ${({ theme }) => theme.colors.borderLight};
    color: ${({ theme }) => theme.colors.text};
    background: ${({ theme }) => theme.colors.surface};
  }
`;

const ConfirmDeleteBtn = styled(motion.button)<{ $loading: boolean }>`
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.lg}`};
  background: ${({ $loading }) => ($loading ? 'rgba(239,68,68,0.5)' : '#ef4444')};
  border: none;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  color: white;
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 600;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  opacity: ${({ $loading }) => ($loading ? 0.7 : 1)};
`;

const FilenameTag = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: ${({ theme }) => theme.typography.fontFamilyMono};
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  padding: 3px 10px;
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  color: ${({ theme }) => theme.colors.textSecondary};
`;

// ─── Metrics Row ──────────────────────────────────────────────────────────────

const MetricsRow = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const MetricCard = styled(motion.div)`
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.lg};
  text-align: center;
`;

const MetricLabel = styled.div`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const MetricValue = styled.div`
  font-size: ${({ theme }) => theme.typography.fontSize['2xl']};
  font-weight: 800;
  letter-spacing: -0.03em;
  color: ${({ theme }) => theme.colors.text};
`;

const MetricUnit = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 500;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-left: 3px;
`;

// ─── Two-column layout ────────────────────────────────────────────────────────

const TwoCol = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.md};

  @media (max-width: 720px) {
    grid-template-columns: 1fr;
  }
`;

// ─── Section card ─────────────────────────────────────────────────────────────

const Section = styled(motion.section)`
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.lg};
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

const SectionIcon = styled.span`
  font-size: 1rem;
  opacity: 0.85;
`;

const SectionTitle = styled.h2`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: ${({ theme }) => theme.colors.textMuted};
`;

const SectionContent = styled.p`
  color: ${({ theme }) => theme.colors.textSecondary};
  line-height: 1.75;
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
`;

// ─── Services ─────────────────────────────────────────────────────────────────

const ServiceGrid = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const ServiceChip = styled.div`
  display: inline-flex;
  flex-direction: column;
  gap: 3px;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  max-width: 280px;
`;

const ServiceName = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 700;
  color: ${({ theme }) => theme.colors.primary};
`;

const ServiceImpact = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

// ─── Endpoints ────────────────────────────────────────────────────────────────

const EndpointList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const EndpointTag = styled.span`
  font-family: ${({ theme }) => theme.typography.fontFamilyMono};
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  padding: 4px 10px;
  background: rgba(99, 102, 241, 0.08);
  border: 1px solid rgba(99, 102, 241, 0.25);
  border-radius: ${({ theme }) => theme.borderRadius.md};
  color: ${({ theme }) => theme.colors.primary};
`;

// ─── Chart ────────────────────────────────────────────────────────────────────

const ChartTitle = styled.h3`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

// ─── Timeline section ─────────────────────────────────────────────────────────

const TimelineSection = styled.div`
  margin-top: ${({ theme }) => theme.spacing.xl};
`;

const TimelineHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
`;

const TimelineTitle = styled.h2`
  font-size: ${({ theme }) => theme.typography.fontSize.lg};
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
`;

const EventCountBadge = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: 600;
  padding: 2px 10px;
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.full};
  color: ${({ theme }) => theme.colors.textMuted};
`;

// ─── Custom tooltip ───────────────────────────────────────────────────────────

const TooltipBox = styled.div`
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.colors.text};
`;

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <TooltipBox>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{label}</div>
      <div>{payload[0]?.value} events</div>
    </TooltipBox>
  );
}

// ─── Animation variants ───────────────────────────────────────────────────────

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, delay } },
});

// ─── Component ────────────────────────────────────────────────────────────────

export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<IncidentStatus>('OPEN');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchIncidentById(id)
      .then((data) => { setIncident(data); setStatus(data.status); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDeleteConfirm = async () => {
    if (!incident || deleting) return;
    setDeleting(true);
    try {
      await deleteIncident(incident.id);
      navigate('/');
    } catch {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading incident..." />;
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;
  if (!incident) return <ErrorMessage message="Incident not found" />;

  const eventTypeData = Object.entries(incident.eventTypeCounts || {})
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value }));

  return (
    <>
    <Container {...fadeUp()}>
      <HeaderActions>
        <BackButton onClick={() => navigate('/')}>← Back to Dashboard</BackButton>
        <DeleteIncidentButton onClick={() => setShowDeleteModal(true)}>
          🗑 Delete
        </DeleteIncidentButton>
      </HeaderActions>

      <PageHeader>
        <TitleRow>
          <Title>{incident.title}</Title>
          <SeverityBadge severity={incident.severity} />
          <StatusSelector
            incidentId={incident.id}
            status={status}
            onChange={setStatus}
          />
        </TitleRow>
        <FileMeta>
          <FilenameTag>📄 {incident.filename}</FilenameTag>
          <span>
            {new Date(incident.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </FileMeta>
      </PageHeader>

      {/* Metrics */}
      <MetricsRow>
        <MetricCard {...fadeUp(0.05)}>
          <MetricLabel>MTTR</MetricLabel>
          <MetricValue>
            {incident.mttrMinutes}
            <MetricUnit>min</MetricUnit>
          </MetricValue>
        </MetricCard>
        <MetricCard {...fadeUp(0.1)}>
          <MetricLabel>Error Rate</MetricLabel>
          <MetricValue>
            {incident.errorRate}
            <MetricUnit>%</MetricUnit>
          </MetricValue>
        </MetricCard>
        <MetricCard {...fadeUp(0.15)}>
          <MetricLabel>Timeline Events</MetricLabel>
          <MetricValue>{incident.timelineEvents.length}</MetricValue>
        </MetricCard>
      </MetricsRow>

      {/* Summary + Root Cause */}
      <TwoCol>
        <Section {...fadeUp(0.1)}>
          <SectionHeader>
            <SectionIcon>📋</SectionIcon>
            <SectionTitle>Summary</SectionTitle>
          </SectionHeader>
          <SectionContent>{incident.summary}</SectionContent>
        </Section>

        <Section {...fadeUp(0.15)}>
          <SectionHeader>
            <SectionIcon>🔍</SectionIcon>
            <SectionTitle>Root Cause</SectionTitle>
          </SectionHeader>
          <SectionContent>{incident.rootCause}</SectionContent>
        </Section>
      </TwoCol>

      {/* Recommendation */}
      {incident.recommendation && (
        <Section {...fadeUp(0.2)}>
          <SectionHeader>
            <SectionIcon>💡</SectionIcon>
            <SectionTitle>Recommendations</SectionTitle>
          </SectionHeader>
          <SectionContent>{incident.recommendation}</SectionContent>
        </Section>
      )}

      {/* Impacted Services + Affected Endpoints */}
      <TwoCol>
        {incident.impactedServices.length > 0 && (
          <Section {...fadeUp(0.25)}>
            <SectionHeader>
              <SectionIcon>⚙️</SectionIcon>
              <SectionTitle>Impacted Services</SectionTitle>
            </SectionHeader>
            <ServiceGrid>
              {incident.impactedServices.map((svc) => (
                <ServiceChip key={svc.id}>
                  <ServiceName>{svc.name}</ServiceName>
                  {svc.impact && <ServiceImpact>{svc.impact}</ServiceImpact>}
                </ServiceChip>
              ))}
            </ServiceGrid>
          </Section>
        )}

        {incident.affectedEndpoints?.length > 0 && (
          <Section {...fadeUp(0.3)}>
            <SectionHeader>
              <SectionIcon>🔗</SectionIcon>
              <SectionTitle>Affected Endpoints</SectionTitle>
            </SectionHeader>
            <EndpointList>
              {incident.affectedEndpoints.map((ep) => (
                <EndpointTag key={ep}>{ep}</EndpointTag>
              ))}
            </EndpointList>
          </Section>
        )}
      </TwoCol>

      {/* Event type chart */}
      {eventTypeData.length > 0 && (
        <Section {...fadeUp(0.35)}>
          <SectionHeader>
            <SectionIcon>📊</SectionIcon>
            <SectionTitle>Event Type Breakdown</SectionTitle>
          </SectionHeader>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={eventTypeData} barSize={22} margin={{ top: 4, right: 8, left: -20, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#4b6080', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#4b6080', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99,102,241,0.08)' }} />
              <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Section>
      )}

      {/* AI Chat */}
      <IncidentChat incidentId={incident.id} />

      {/* Timeline */}
      <TimelineSection style={{ marginTop: '32px' }}>
        <TimelineHeader>
          <TimelineTitle>Event Timeline</TimelineTitle>
          <EventCountBadge>{incident.timelineEvents.length} events</EventCountBadge>
        </TimelineHeader>
        <Timeline events={incident.timelineEvents} />
      </TimelineSection>
    </Container>

    {/* Confirm delete modal */}
    <AnimatePresence>
      {showDeleteModal && (
        <Overlay
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !deleting && setShowDeleteModal(false)}
        >
          <ModalBox
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
          >
            <ModalTitle>Delete Incident?</ModalTitle>
            <ModalBody>
              <strong style={{ color: '#f1f5f9' }}>{incident.title}</strong>
              <br />
              This will permanently remove the incident, all timeline events, and impacted
              service data. This cannot be undone.
            </ModalBody>
            <ModalActions>
              <CancelBtn disabled={deleting} onClick={() => setShowDeleteModal(false)}>
                Cancel
              </CancelBtn>
              <ConfirmDeleteBtn
                $loading={deleting}
                disabled={deleting}
                onClick={handleDeleteConfirm}
                whileHover={{ scale: deleting ? 1 : 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </ConfirmDeleteBtn>
            </ModalActions>
          </ModalBox>
        </Overlay>
      )}
    </AnimatePresence>
    </>
  );
}
