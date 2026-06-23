export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type IncidentStatus = 'OPEN' | 'INVESTIGATING' | 'RESOLVED';

export interface TimelineEvent {
  id: string;
  timestamp: string;
  description: string;
  eventType: string;
  serviceName: string | null;
  severity: Severity | null;
}

export interface ImpactedService {
  id: string;
  name: string;
  impact: string | null;
}

export interface ChatMessage {
  id: string;
  incidentId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface Incident {
  id: string;
  title: string;
  filename: string;
  severity: Severity;
  status: IncidentStatus;
  summary: string;
  rootCause: string;
  recommendation: string;
  mttrMinutes: number;
  errorRate: number;
  affectedEndpoints: string[];
  eventTypeCounts: Record<string, number>;
  createdAt: string;
  timelineEvents: TimelineEvent[];
  impactedServices: ImpactedService[];
}

export interface IncidentListItem {
  id: string;
  title: string;
  filename: string;
  severity: Severity;
  status: IncidentStatus;
  summary: string;
  createdAt: string;
  mttrMinutes: number;
  errorRate: number;
}

export interface IncidentStats {
  total: number;
  severityCounts: Record<Severity, number>;
  statusCounts: Record<IncidentStatus, number>;
  avgMttrMinutes: number;
  avgErrorRate: number;
  eventTypeTotals: Record<string, number>;
}
