interface ParsedEvent {
  timestamp: Date;
  description: string;
  eventType: string;
  serviceName: string | null;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | null;
}

interface AnalysisResult {
  title: string;
  summary: string;
  rootCause: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  impactedServices: Array<{ name: string; impact: string }>;
  mttrMinutes: number;
  affectedEndpoints: string[];
  recommendation: string;
  errorRate: number;
  eventTypeCounts: Record<string, number>;
}

const INCIDENT_TEMPLATES = [
  {
    keywords: ['database', 'db', 'connection', 'pool', 'query', 'sql', 'postgres', 'mysql'],
    titleTemplate: 'Database Connection Failure',
    summaryTemplate: 'A database connectivity issue was detected causing cascading failures across dependent services. Multiple connection timeouts were observed, leading to degraded service availability and failed transactions.',
    rootCauseTemplate: 'Connection pool exhaustion due to long-running queries combined with a sudden traffic spike. The connection pool reached its maximum capacity, causing new connection requests to timeout.',
    recommendation: 'Increase connection pool size and add query timeout enforcement. Consider adding a read replica to offload analytics queries. Implement circuit breaker pattern on database-dependent services.',
    affectedEndpointsTemplate: ['/api/users', '/api/orders', '/api/payments'],
  },
  {
    keywords: ['deploy', 'deployment', 'release', 'rollback', 'version', 'upgrade'],
    titleTemplate: 'Failed Deployment Rollback',
    summaryTemplate: 'A deployment failure was detected triggering an automated rollback sequence. Services experienced intermittent errors during the rollback window, with some requests being routed to incompatible service versions.',
    rootCauseTemplate: 'Incompatible schema migration deployed ahead of application code update. The new database schema was not backward-compatible with the running application version, causing serialization errors.',
    recommendation: 'Enforce backward-compatible migrations with expand-contract pattern. Add pre-deployment smoke tests. Use feature flags to decouple code deploys from schema changes.',
    affectedEndpointsTemplate: ['/api/v2/*', '/api/auth', '/api/health'],
  },
  {
    keywords: ['memory', 'oom', 'heap', 'gc', 'garbage', 'leak'],
    titleTemplate: 'Memory Exhaustion Incident',
    summaryTemplate: 'A memory exhaustion event was detected across multiple service instances. Garbage collection pauses increased significantly before instances were terminated by the orchestrator due to OOM conditions.',
    rootCauseTemplate: 'Memory leak in request handler caused by unclosed stream objects accumulating over time. Each request allocated a buffer that was never released, leading to gradual memory growth until OOM.',
    recommendation: 'Add heap memory alerts at 75% threshold. Implement automatic pod restart policy on memory threshold breach. Conduct heap dump analysis post-incident to identify leak source.',
    affectedEndpointsTemplate: ['/api/users', '/api/sessions', '/api/profile'],
  },
  {
    keywords: ['api', 'gateway', 'http', '503', '502', '500', 'timeout', 'latency'],
    titleTemplate: 'API Gateway Service Disruption',
    summaryTemplate: 'The API gateway experienced elevated error rates and increased latency. Downstream services reported connection timeouts and intermittent failures, impacting end-user request processing.',
    rootCauseTemplate: 'Upstream DNS resolution failures caused the API gateway to lose connectivity to backend services. The DNS cache TTL expired during a DNS provider outage, causing fresh lookups to fail.',
    recommendation: 'Implement DNS caching with fallback to last-known-good IPs. Add active health checks with automatic failover. Consider a service mesh for resilient inter-service communication.',
    affectedEndpointsTemplate: ['/api/*', '/health', '/metrics'],
  },
  {
    keywords: ['auth', 'authentication', 'token', 'jwt', 'session', 'login'],
    titleTemplate: 'Authentication Service Outage',
    summaryTemplate: 'The authentication service became unresponsive, preventing users from logging in and causing token validation failures across all protected endpoints.',
    rootCauseTemplate: 'Certificate expiration on the authentication service TLS endpoint. The auto-renewal process failed silently, and the expired certificate caused all new TLS handshakes to fail.',
    recommendation: 'Set up certificate expiry monitoring with 30-day advance alerts. Add redundant certificate renewal paths. Implement graceful degradation for non-critical auth checks.',
    affectedEndpointsTemplate: ['/api/login', '/api/token/refresh', '/api/logout'],
  },
];

const DEFAULT_TEMPLATE = {
  titleTemplate: 'Production Service Incident',
  summaryTemplate: 'A service disruption was detected affecting normal operations. Multiple error events were observed in the logs indicating degraded functionality across one or more system components.',
  rootCauseTemplate: 'Cascading failure triggered by an unexpected error condition in the service processing pipeline.',
  recommendation: 'Review error logs and implement better observability around the affected service. Add structured logging and distributed tracing to speed up future root cause analysis.',
  affectedEndpointsTemplate: ['/api/*'],
};

function selectTemplate(events: ParsedEvent[]) {
  const allText = events.map((e) => `${e.description} ${e.serviceName || ''}`).join(' ').toLowerCase();
  for (const t of INCIDENT_TEMPLATES) {
    if (t.keywords.filter((k) => allText.includes(k)).length >= 2) return t;
  }
  for (const t of INCIDENT_TEMPLATES) {
    if (t.keywords.filter((k) => allText.includes(k)).length >= 1) return t;
  }
  return DEFAULT_TEMPLATE;
}

function determineSeverity(events: ParsedEvent[]): AnalysisResult['severity'] {
  const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const e of events) if (e.severity) counts[e.severity]++;
  if (counts.CRITICAL > 0) return 'CRITICAL';
  if (counts.HIGH >= 3) return 'CRITICAL';
  if (counts.HIGH > 0) return 'HIGH';
  if (counts.MEDIUM > 0) return 'MEDIUM';
  return 'LOW';
}

function extractImpactedServices(events: ParsedEvent[]): AnalysisResult['impactedServices'] {
  const map = new Map<string, string[]>();
  for (const e of events) {
    if (e.serviceName) {
      const arr = map.get(e.serviceName) || [];
      arr.push(e.description);
      map.set(e.serviceName, arr);
    }
  }
  return Array.from(map.entries()).map(([name, descs]) => ({
    name,
    impact: `Affected by ${descs.length} event(s): ${descs[0].substring(0, 100)}`,
  }));
}

function calcMttr(events: ParsedEvent[]): number {
  if (events.length < 2) return 0;
  const firstError = events.find((e) => e.severity === 'CRITICAL' || e.severity === 'HIGH');
  const lastRecovery = [...events].reverse().find((e) => e.eventType === 'RECOVERY' || e.eventType === 'INFO');
  if (!firstError || !lastRecovery) {
    return Math.round((events[events.length - 1].timestamp.getTime() - events[0].timestamp.getTime()) / 60000);
  }
  return Math.max(1, Math.round((lastRecovery.timestamp.getTime() - firstError.timestamp.getTime()) / 60000));
}

function calcErrorRate(events: ParsedEvent[]): number {
  if (events.length === 0) return 0;
  const errorCount = events.filter((e) => e.severity === 'CRITICAL' || e.severity === 'HIGH' || e.eventType === 'ERROR').length;
  return Math.round((errorCount / events.length) * 100);
}

function countEventTypes(events: ParsedEvent[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const e of events) {
    counts[e.eventType] = (counts[e.eventType] || 0) + 1;
  }
  return counts;
}

export function generateAnalysis(events: ParsedEvent[], filename: string): AnalysisResult {
  const template = selectTemplate(events);
  const severity = determineSeverity(events);
  const impactedServices = extractImpactedServices(events);
  const mttrMinutes = calcMttr(events);
  const errorRate = calcErrorRate(events);
  const eventTypeCounts = countEventTypes(events);

  const dateMatch = filename.match(/(\d{4}[-_]\d{2}[-_]\d{2})/);
  const dateStr = dateMatch ? ` (${dateMatch[1].replace(/_/g, '-')})` : '';
  const title = `${template.titleTemplate}${dateStr}`;

  const duration = events.length >= 2
    ? Math.round((events[events.length - 1].timestamp.getTime() - events[0].timestamp.getTime()) / 60000)
    : 0;
  const durationStr = duration > 0 ? ` The incident spanned approximately ${duration} minutes.` : '';
  const svcStr = impactedServices.length > 0 ? ` ${impactedServices.length} service(s) identified as impacted.` : '';

  return {
    title,
    summary: `${template.summaryTemplate}${durationStr}${svcStr}`,
    rootCause: template.rootCauseTemplate,
    severity,
    impactedServices: impactedServices.length > 0
      ? impactedServices
      : [{ name: 'unknown-service', impact: 'Service details could not be extracted from log content' }],
    mttrMinutes,
    affectedEndpoints: template.affectedEndpointsTemplate,
    recommendation: template.recommendation,
    errorRate,
    eventTypeCounts,
  };
}
