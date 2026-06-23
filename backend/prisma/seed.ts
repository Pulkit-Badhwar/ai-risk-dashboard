import { PrismaClient, Severity } from '@prisma/client';

const prisma = new PrismaClient();

const incidents = [
  {
    title: 'Database Connection Pool Exhausted — Production',
    filename: 'prod-db-outage-2026-05-18.log',
    severity: 'HIGH' as Severity,
    summary: 'A cascading database connectivity failure was detected in production. Connection pool exhaustion caused downstream services to queue requests, resulting in 503 errors for 7 minutes.',
    rootCause: 'Connection pool exhaustion triggered by a surge in long-running analytics queries. The pool reached 100% capacity, blocking all new connection attempts.',
    recommendation: 'Increase connection pool size and enforce query timeouts. Add a read replica for analytics. Implement circuit breaker pattern on database-dependent services.',
    mttrMinutes: 7,
    errorRate: 62,
    affectedEndpoints: ['/api/users', '/api/orders', '/api/payments'],
    eventTypeCounts: { ERROR: 5, WARNING: 2, ALERT: 1, RECOVERY: 2, INFO: 2 },
    timelineEvents: [
      { timestamp: new Date('2026-05-18T14:23:00Z'), description: 'Connection timeout detected on api-gateway → database-primary', eventType: 'ERROR', serviceName: 'api-gateway', severity: 'MEDIUM' as Severity },
      { timestamp: new Date('2026-05-18T14:23:15Z'), description: 'Connection pool at 90% capacity — threshold warning triggered', eventType: 'WARNING', serviceName: 'database-primary', severity: 'MEDIUM' as Severity },
      { timestamp: new Date('2026-05-18T14:23:30Z'), description: 'Payment service database query failed — connection refused', eventType: 'ERROR', serviceName: 'payment-service', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-18T14:23:45Z'), description: 'Connection pool at 100% — all new requests queued', eventType: 'ERROR', serviceName: 'database-primary', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-18T14:24:00Z'), description: 'Alert triggered: database connection pool exhausted — paging on-call', eventType: 'ALERT', serviceName: 'monitoring', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-18T14:24:30Z'), description: '503 Service Unavailable returned to 47 concurrent requests', eventType: 'ERROR', serviceName: 'api-gateway', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-18T14:25:00Z'), description: 'Auth service failover initiated to read replica', eventType: 'RECOVERY', serviceName: 'auth-service', severity: 'MEDIUM' as Severity },
      { timestamp: new Date('2026-05-18T14:26:00Z'), description: 'On-call engineer acknowledged — pool recycle initiated', eventType: 'INFO', serviceName: 'database-primary', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-18T14:27:30Z'), description: 'Stale connections drained — pool restarting with fresh connections', eventType: 'RECOVERY', serviceName: 'database-primary', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-18T14:30:00Z'), description: 'All services restored — connection pool healthy at 22% utilization', eventType: 'INFO', serviceName: 'api-gateway', severity: 'LOW' as Severity },
    ],
    impactedServices: [
      { name: 'api-gateway', impact: '503 errors for 7 minutes affecting all API consumers' },
      { name: 'payment-service', impact: '12 failed transaction attempts during outage' },
      { name: 'auth-service', impact: 'Elevated latency — failover triggered' },
      { name: 'database-primary', impact: 'Connection pool exhausted, blocking all new connections' },
    ],
  },
  {
    title: 'Deployment Rollback — API Gateway v2.4.1 Schema Mismatch',
    filename: 'deployment-failure-2026-05-17.log',
    severity: 'CRITICAL' as Severity,
    summary: 'Rolling deployment of api-gateway v2.4.1 failed due to an incompatible schema migration. Mixed-version traffic caused 34% error spike. Automated rollback completed in 4 minutes.',
    rootCause: 'Schema migration added a non-nullable column without default. Old pods (v2.4.0) failed constraint checks when inserting rows during the rolling update window.',
    recommendation: 'Enforce backward-compatible migrations with expand-contract pattern. Add pre-deployment smoke tests and feature flags to decouple deploys from schema changes.',
    mttrMinutes: 4,
    errorRate: 55,
    affectedEndpoints: ['/api/v2/*', '/api/auth', '/api/health'],
    eventTypeCounts: { DEPLOY: 4, ERROR: 3, WARNING: 2, ALERT: 1, RECOVERY: 3, INFO: 2 },
    timelineEvents: [
      { timestamp: new Date('2026-05-17T09:00:00Z'), description: 'Deployment started: api-gateway v2.4.0 → v2.4.1 (rolling update)', eventType: 'DEPLOY', serviceName: 'deploy-service', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-17T09:00:15Z'), description: 'Schema migration applied: added column user_metadata (NOT NULL)', eventType: 'CONFIG_CHANGE', serviceName: 'database-primary', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-17T09:01:00Z'), description: 'Rolling update 2/5 pods updated to v2.4.1', eventType: 'DEPLOY', serviceName: 'deploy-service', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-17T09:01:30Z'), description: 'CrashLoopBackOff on pod api-gateway-7f8b9 — health check returning 500', eventType: 'ERROR', serviceName: 'api-gateway', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-17T09:01:45Z'), description: 'Mixed version traffic detected — v2.4.0 and v2.4.1 serving simultaneously', eventType: 'WARNING', serviceName: 'monitoring', severity: 'MEDIUM' as Severity },
      { timestamp: new Date('2026-05-17T09:02:00Z'), description: 'Constraint violation: NOT NULL constraint failed on user_metadata', eventType: 'ERROR', serviceName: 'api-gateway', severity: 'CRITICAL' as Severity },
      { timestamp: new Date('2026-05-17T09:02:30Z'), description: 'Error rate spike to 34% — rollback threshold exceeded', eventType: 'ALERT', serviceName: 'monitoring', severity: 'CRITICAL' as Severity },
      { timestamp: new Date('2026-05-17T09:03:00Z'), description: 'Automatic rollback initiated to api-gateway v2.4.0', eventType: 'RECOVERY', serviceName: 'deploy-service', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-17T09:03:30Z'), description: 'Rollback progress: 3/5 pods reverted to v2.4.0', eventType: 'RECOVERY', serviceName: 'deploy-service', severity: 'MEDIUM' as Severity },
      { timestamp: new Date('2026-05-17T09:04:00Z'), description: 'All pods running v2.4.0 — rollback complete', eventType: 'DEPLOY', serviceName: 'deploy-service', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-17T09:04:15Z'), description: 'Error rate returning to baseline — incident resolved', eventType: 'INFO', serviceName: 'monitoring', severity: 'LOW' as Severity },
    ],
    impactedServices: [
      { name: 'api-gateway', impact: 'CrashLoopBackOff on 2 pods, 34% error rate for ~2 min' },
      { name: 'deploy-service', impact: 'Rollback triggered automatically, delaying release' },
      { name: 'database-primary', impact: 'Schema migration had to be reverted post-rollback' },
    ],
  },
  {
    title: 'API Latency SLA Breach — Elasticsearch Node Failure',
    filename: 'latency-incident-2026-05-19.log',
    severity: 'HIGH' as Severity,
    summary: 'Elasticsearch node es-data-02 became unresponsive, causing search-service query timeouts. P99 latency hit 2200ms, breaching the 500ms SLA for 6 minutes. Auto-scaling and rate limiting were applied while the cluster self-healed.',
    rootCause: 'Elasticsearch data node ran out of disk space due to uncontrolled index growth from debug-level logging accidentally enabled in the previous deployment.',
    recommendation: 'Set disk usage alerts at 70% and 85% thresholds. Implement ILM policies for automatic index rollover. Add log level validation to deployment checklist.',
    mttrMinutes: 6,
    errorRate: 45,
    affectedEndpoints: ['/api/search', '/api/products', '/api/recommendations'],
    eventTypeCounts: { WARNING: 3, ERROR: 3, ALERT: 1, INFO: 3, RECOVERY: 2 },
    timelineEvents: [
      { timestamp: new Date('2026-05-19T03:10:00Z'), description: 'p99 latency on /api/search increased to 850ms (SLA: 500ms)', eventType: 'WARNING', serviceName: 'api-gateway', severity: 'MEDIUM' as Severity },
      { timestamp: new Date('2026-05-19T03:10:30Z'), description: 'Request queue depth growing — 342 pending in search-service', eventType: 'WARNING', serviceName: 'search-service', severity: 'MEDIUM' as Severity },
      { timestamp: new Date('2026-05-19T03:11:00Z'), description: 'HTTP 504 Gateway Timeout on /api/search — 12 requests timed out', eventType: 'ERROR', serviceName: 'api-gateway', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-19T03:11:15Z'), description: 'Elasticsearch cluster yellow — node es-data-02 unresponsive', eventType: 'ERROR', serviceName: 'search-service', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-19T03:11:30Z'), description: 'Index query timeout on products_v2 — disk full on es-data-02', eventType: 'ERROR', serviceName: 'search-service', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-19T03:12:00Z'), description: 'SLA breach: p95 latency 2200ms — alert triggered, paging team', eventType: 'ALERT', serviceName: 'monitoring', severity: 'CRITICAL' as Severity },
      { timestamp: new Date('2026-05-19T03:12:30Z'), description: 'Auto-scaling triggered — provisioning 3 additional api-gateway instances', eventType: 'INFO', serviceName: 'api-gateway', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-19T03:13:00Z'), description: 'Rate limiting activated — 429 on /api/recommendations, /api/trending', eventType: 'INFO', serviceName: 'api-gateway', severity: 'MEDIUM' as Severity },
      { timestamp: new Date('2026-05-19T03:14:00Z'), description: 'es-data-02 recovered — debug indices purged, disk at 68%', eventType: 'RECOVERY', serviceName: 'search-service', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-19T03:14:30Z'), description: 'Elasticsearch cluster green — all nodes responsive', eventType: 'RECOVERY', serviceName: 'search-service', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-19T03:16:00Z'), description: 'p99 latency 210ms — SLA restored, incident closed', eventType: 'INFO', serviceName: 'monitoring', severity: 'LOW' as Severity },
    ],
    impactedServices: [
      { name: 'api-gateway', impact: '504 timeouts on search endpoint, auto-scaled' },
      { name: 'search-service', impact: 'Query timeouts for 6 minutes' },
      { name: 'monitoring', impact: 'SLA breach alert triggered, on-call paged at 03:12' },
    ],
  },
  {
    title: 'Memory Leak — User Service OOM After 6-Hour Runtime',
    filename: 'oom-incident-2026-05-16.log',
    severity: 'MEDIUM' as Severity,
    summary: 'User-service experienced progressive heap memory growth over 6 hours due to a memory leak in v3.1.2. All 4 instances were OOM-killed. Root cause: unclosed Redis client connections accumulating per request.',
    rootCause: 'A Redis client was instantiated per request in middleware without closing connections. Over 400k requests, leaked connections accumulated until heap exceeded the 512MB container limit.',
    recommendation: 'Add heap memory alerts at 75% threshold. Implement automatic restart policy on memory breach. Reuse singleton Redis client instances. Conduct heap dump analysis after next deployment.',
    mttrMinutes: 10,
    errorRate: 38,
    affectedEndpoints: ['/api/users', '/api/sessions', '/api/profile'],
    eventTypeCounts: { WARNING: 3, ERROR: 3, DEPLOY: 1, RECOVERY: 2, INFO: 1 },
    timelineEvents: [
      { timestamp: new Date('2026-05-16T08:00:00Z'), description: 'user-service v3.1.2 deployed — heap at baseline 180MB', eventType: 'DEPLOY', serviceName: 'user-service', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-16T10:30:00Z'), description: 'Heap memory trending up — instances averaging 280MB', eventType: 'WARNING', serviceName: 'monitoring', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-16T12:45:00Z'), description: 'GC pause duration increasing — avg 450ms pause detected', eventType: 'WARNING', serviceName: 'user-service', severity: 'MEDIUM' as Severity },
      { timestamp: new Date('2026-05-16T13:30:00Z'), description: 'Heap at 480MB — approaching 512MB limit on all 4 instances', eventType: 'WARNING', serviceName: 'monitoring', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-16T13:58:00Z'), description: 'OOM kill: user-service instance 1 terminated by orchestrator', eventType: 'ERROR', serviceName: 'user-service', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-16T14:01:00Z'), description: 'OOM kill: instances 2, 3, 4 terminated within 3 minutes', eventType: 'ERROR', serviceName: 'user-service', severity: 'CRITICAL' as Severity },
      { timestamp: new Date('2026-05-16T14:02:00Z'), description: 'User profile and session endpoints returning 503', eventType: 'ERROR', serviceName: 'api-gateway', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-16T14:05:00Z'), description: 'Rolling restart initiated — fresh instances starting at 180MB', eventType: 'RECOVERY', serviceName: 'user-service', severity: 'MEDIUM' as Severity },
      { timestamp: new Date('2026-05-16T14:08:00Z'), description: 'All user-service instances healthy — leak root cause identified', eventType: 'INFO', serviceName: 'user-service', severity: 'LOW' as Severity },
    ],
    impactedServices: [
      { name: 'user-service', impact: 'All 4 instances OOM-killed, 7 min unavailability' },
      { name: 'api-gateway', impact: '503 on /api/users and /api/sessions for 7 minutes' },
      { name: 'monitoring', impact: 'Memory alert fired but rollback was manual' },
    ],
  },
  {
    title: 'Config Drift — Payment Gateway Timeout Misconfiguration',
    filename: 'config-incident-2026-05-15.log',
    severity: 'LOW' as Severity,
    summary: 'A manual config change set the payment gateway timeout too low (2s vs 15s), causing 8% payment failure rate during peak hours. Corrected within 20 minutes after config drift was detected via environment diff.',
    rootCause: 'Engineer applied a hotfix directly to production environment variables, bypassing the GitOps pipeline. PAYMENT_TIMEOUT_MS set to 2000ms instead of 15000ms.',
    recommendation: 'Enforce all production config changes through GitOps pipeline. Add automated config drift detection. Implement change approval workflow for environment variables in payment-critical services.',
    mttrMinutes: 20,
    errorRate: 25,
    affectedEndpoints: ['/api/checkout', '/api/payments/process', '/api/orders'],
    eventTypeCounts: { CONFIG_CHANGE: 2, WARNING: 2, ERROR: 1, ALERT: 1, INFO: 2, RECOVERY: 1 },
    timelineEvents: [
      { timestamp: new Date('2026-05-15T16:10:00Z'), description: 'Manual config change: PAYMENT_TIMEOUT_MS=2000 (was 15000)', eventType: 'CONFIG_CHANGE', serviceName: 'payment-service', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-15T16:15:00Z'), description: 'Payment timeout errors starting — 2% failure rate', eventType: 'WARNING', serviceName: 'payment-service', severity: 'MEDIUM' as Severity },
      { timestamp: new Date('2026-05-15T16:20:00Z'), description: 'Peak traffic hour — payment failure rate climbed to 8%', eventType: 'ERROR', serviceName: 'payment-service', severity: 'HIGH' as Severity },
      { timestamp: new Date('2026-05-15T16:22:00Z'), description: 'Customer support tickets opened — 14 failed checkout reports', eventType: 'ALERT', serviceName: 'monitoring', severity: 'MEDIUM' as Severity },
      { timestamp: new Date('2026-05-15T16:25:00Z'), description: 'Engineer identified config drift via environment diff', eventType: 'INFO', serviceName: 'payment-service', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-15T16:28:00Z'), description: 'Config change approved and queued through GitOps pipeline', eventType: 'CONFIG_CHANGE', serviceName: 'deploy-service', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-15T16:30:00Z'), description: 'PAYMENT_TIMEOUT_MS restored to 15000 — applied to all instances', eventType: 'RECOVERY', serviceName: 'payment-service', severity: 'LOW' as Severity },
      { timestamp: new Date('2026-05-15T16:31:00Z'), description: 'Payment failure rate 0% — incident resolved', eventType: 'INFO', serviceName: 'monitoring', severity: 'LOW' as Severity },
    ],
    impactedServices: [
      { name: 'payment-service', impact: '8% payment failure rate for 20-minute window' },
      { name: 'monitoring', impact: 'Config drift not auto-detected — manual discovery' },
    ],
  },
];

async function seed() {
  console.log('Clearing existing data...');
  await prisma.impactedService.deleteMany();
  await prisma.timelineEvent.deleteMany();
  await prisma.incident.deleteMany();

  console.log('Seeding 5 incidents...');
  for (const data of incidents) {
    const { timelineEvents, impactedServices, ...incidentData } = data;
    await prisma.incident.create({
      data: {
        ...incidentData,
        timelineEvents: { create: timelineEvents },
        impactedServices: { create: impactedServices },
      },
    });
    console.log(`  ✓ ${incidentData.title}`);
  }
  console.log('\nDone.');
}

seed()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
