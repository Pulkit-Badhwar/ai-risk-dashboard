import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { IncidentListItem, IncidentStats, Severity } from '../types';
import { fetchIncidents, fetchStats, deleteIncident } from '../api/incidents';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';

const SEVERITY_ORDER: Severity[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const SEVERITY_COLORS: Record<Severity, string> = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#eab308',
  LOW: '#22c55e',
};

// ─── Layout ──────────────────────────────────────────────────────────────────

const PageContainer = styled(motion.div)``;

const PageHeader = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: ${({ theme }) => theme.spacing.xl};
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.md};
`;

const TitleGroup = styled.div``;

const PageTitle = styled.h1`
  font-size: ${({ theme }) => theme.typography.fontSize['3xl']};
  font-weight: 800;
  letter-spacing: -0.03em;
  background: linear-gradient(135deg, #f1f5f9 0%, #94a3b8 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 4px;
`;

const PageSubtitle = styled.p`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.colors.textMuted};
`;

const SearchInput = styled.input`
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  width: 260px;
  outline: none;
  transition: all ${({ theme }) => theme.transitions.base};
  font-family: ${({ theme }) => theme.typography.fontFamily};

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
  }

  &:focus {
    border-color: ${({ theme }) => theme.colors.primary};
    box-shadow: 0 0 0 3px ${({ theme }) => theme.colors.primaryGlow};
  }
`;

// ─── Stats Row ────────────────────────────────────────────────────────────────

const StatsRow = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const StatCard = styled(motion.div)`
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.lg};
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: ${({ theme }) => theme.gradients.primary};
  }
`;

const StatLabel = styled.div`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const StatValue = styled.div`
  font-size: ${({ theme }) => theme.typography.fontSize['3xl']};
  font-weight: 800;
  letter-spacing: -0.03em;
  color: ${({ theme }) => theme.colors.text};
  line-height: 1;
`;

const StatUnit = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 500;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-left: 4px;
`;

// ─── Charts Row ───────────────────────────────────────────────────────────────

const ChartsRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1.6fr;
  gap: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.xl};
`;

const ChartCard = styled(motion.div)`
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.lg};
`;

const ChartTitle = styled.h3`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
`;

const PieLegend = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-top: ${({ theme }) => theme.spacing.md};
  justify-content: center;
`;

const LegendItem = styled.div<{ $color: string }>`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.colors.textSecondary};

  &::before {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 2px;
    background: ${({ $color }) => $color};
    flex-shrink: 0;
  }
`;

// ─── Incident List ────────────────────────────────────────────────────────────

const SectionTitle = styled.h2`
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing.md};
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

const IncidentCount = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: 600;
  padding: 2px 8px;
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.full};
  color: ${({ theme }) => theme.colors.textMuted};
`;

const Grid = styled(motion.div)`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: ${({ theme }) => theme.spacing.md};
`;

const Card = styled(motion.div)`
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.lg};
  cursor: pointer;
  transition: border-color ${({ theme }) => theme.transitions.base},
    box-shadow ${({ theme }) => theme.transitions.base};
  position: relative;
  overflow: hidden;

  &:hover {
    border-color: ${({ theme }) => theme.colors.borderLight};
    box-shadow: ${({ theme }) => theme.shadows.lg};
  }
`;

const CardHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
`;

const CardTitle = styled.h3`
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
  flex: 1;
  line-height: 1.3;
`;

const CardActions = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  flex-shrink: 0;
`;

const DeleteButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: none;
  border: 1px solid transparent;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 0.85rem;
  transition: all ${({ theme }) => theme.transitions.fast};
  flex-shrink: 0;

  &:hover {
    background: rgba(239, 68, 68, 0.1);
    border-color: rgba(239, 68, 68, 0.3);
    color: #ef4444;
  }
`;

const CardMeta = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

const CardDate = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.colors.textMuted};
`;

const CardMetric = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  display: flex;
  align-items: center;
  gap: 4px;
`;

const MetricValue = styled.span`
  color: ${({ theme }) => theme.colors.textSecondary};
  font-weight: 600;
`;

const CardSummary = styled.p`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const NoResults = styled.div`
  text-align: center;
  padding: ${({ theme }) => theme.spacing.xxl};
  color: ${({ theme }) => theme.colors.textSecondary};
`;

// ─── Confirm Modal ────────────────────────────────────────────────────────────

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
  transition: all ${({ theme }) => theme.transitions.base};
  font-family: ${({ theme }) => theme.typography.fontFamily};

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

// ─── Custom chart tooltip ─────────────────────────────────────────────────────

const TooltipBox = styled.div`
  background: ${({ theme }) => theme.colors.surfaceElevated};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.colors.text};
`;

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number; name?: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <TooltipBox>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{label || payload[0]?.name}</div>
      <div>{payload[0]?.value}</div>
    </TooltipBox>
  );
}

// ─── Variants ─────────────────────────────────────────────────────────────────

const pageVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.4, staggerChildren: 0.08 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

const gridVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<IncidentListItem[]>([]);
  const [stats, setStats] = useState<IncidentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<IncidentListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([fetchIncidents(), fetchStats()])
      .then(([inc, st]) => {
        setIncidents(inc);
        setStats(st);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteIncident(deleteTarget.id);
      setIncidents((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      setDeleteTarget(null);
      // Refresh stats
      fetchStats().then(setStats).catch(() => {});
    } catch {
      // keep modal open on error; user can retry
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;
  if (incidents.length === 0) return <EmptyState />;

  const filtered = searchTerm
    ? incidents.filter(
        (inc) =>
          inc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          inc.summary.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : incidents;

  const severityData = stats
    ? SEVERITY_ORDER.filter((s) => stats.severityCounts[s] > 0).map((s) => ({
        name: s,
        value: stats.severityCounts[s],
        color: SEVERITY_COLORS[s],
      }))
    : [];

  const eventTypeData = stats
    ? Object.entries(stats.eventTypeTotals)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([name, value]) => ({ name, value }))
    : [];

  return (
    <>
      <PageContainer variants={pageVariants} initial="hidden" animate="visible">
        <PageHeader>
          <TitleGroup>
            <PageTitle>Incident Dashboard</PageTitle>
            <PageSubtitle>AI-powered log analysis and incident insights</PageSubtitle>
          </TitleGroup>
          <SearchInput
            type="text"
            placeholder="Search incidents..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </PageHeader>

        {stats && (
          <StatsRow>
            <StatCard variants={fadeUp}>
              <StatLabel>Total Incidents</StatLabel>
              <StatValue>{stats.total}</StatValue>
            </StatCard>
            <StatCard variants={fadeUp}>
              <StatLabel>Avg MTTR</StatLabel>
              <StatValue>
                {stats.avgMttrMinutes}
                <StatUnit>min</StatUnit>
              </StatValue>
            </StatCard>
            <StatCard variants={fadeUp}>
              <StatLabel>Avg Error Rate</StatLabel>
              <StatValue>
                {stats.avgErrorRate}
                <StatUnit>%</StatUnit>
              </StatValue>
            </StatCard>
            <StatCard variants={fadeUp}>
              <StatLabel>Critical Events</StatLabel>
              <StatValue style={{ color: SEVERITY_COLORS.CRITICAL }}>
                {stats.severityCounts.CRITICAL || 0}
              </StatValue>
            </StatCard>
          </StatsRow>
        )}

        {stats && (severityData.length > 0 || eventTypeData.length > 0) && (
          <ChartsRow>
            {severityData.length > 0 && (
              <ChartCard variants={fadeUp}>
                <ChartTitle>Severity Distribution</ChartTitle>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={severityData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {severityData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <PieLegend>
                  {severityData.map((entry) => (
                    <LegendItem key={entry.name} $color={entry.color}>
                      {entry.name} ({entry.value})
                    </LegendItem>
                  ))}
                </PieLegend>
              </ChartCard>
            )}

            {eventTypeData.length > 0 && (
              <ChartCard variants={fadeUp}>
                <ChartTitle>Event Type Breakdown</ChartTitle>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart
                    data={eventTypeData}
                    barSize={20}
                    margin={{ top: 4, right: 8, left: -20, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.04)"
                      vertical={false}
                    />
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
                    <Tooltip
                      content={<CustomTooltip />}
                      cursor={{ fill: 'rgba(99,102,241,0.08)' }}
                    />
                    <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            )}
          </ChartsRow>
        )}

        <SectionTitle>
          Recent Incidents
          <IncidentCount>{filtered.length}</IncidentCount>
        </SectionTitle>

        {filtered.length === 0 ? (
          <NoResults>No incidents match your search.</NoResults>
        ) : (
          <Grid variants={gridVariants} initial="hidden" animate="visible">
            <AnimatePresence mode="popLayout">
              {filtered.map((incident) => (
                <Card
                  key={incident.id}
                  variants={cardVariants}
                  exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                  layout
                  whileHover={{ y: -3, transition: { duration: 0.15 } }}
                  onClick={() => navigate(`/incidents/${incident.id}`)}
                >
                  <CardHeader>
                    <CardTitle>{incident.title}</CardTitle>
                    <CardActions onClick={(e) => e.stopPropagation()}>
                      <SeverityBadge severity={incident.severity} />
                      <StatusBadge status={incident.status} />
                      <DeleteButton
                        title="Delete incident"
                        onClick={() => setDeleteTarget(incident)}
                      >
                        🗑
                      </DeleteButton>
                    </CardActions>
                  </CardHeader>
                  <CardMeta>
                    <CardDate>{formatDate(incident.createdAt)}</CardDate>
                    {incident.mttrMinutes > 0 && (
                      <CardMetric>
                        MTTR <MetricValue>{incident.mttrMinutes}m</MetricValue>
                      </CardMetric>
                    )}
                    {incident.errorRate > 0 && (
                      <CardMetric>
                        Errors <MetricValue>{incident.errorRate}%</MetricValue>
                      </CardMetric>
                    )}
                  </CardMeta>
                  <CardSummary>{incident.summary}</CardSummary>
                </Card>
              ))}
            </AnimatePresence>
          </Grid>
        )}
      </PageContainer>

      {/* Confirm delete modal */}
      <AnimatePresence>
        {deleteTarget && (
          <Overlay
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !deleting && setDeleteTarget(null)}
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
                <strong style={{ color: '#f1f5f9' }}>{deleteTarget.title}</strong>
                <br />
                This will permanently remove the incident, all timeline events, and impacted
                service data. This cannot be undone.
              </ModalBody>
              <ModalActions>
                <CancelBtn disabled={deleting} onClick={() => setDeleteTarget(null)}>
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
