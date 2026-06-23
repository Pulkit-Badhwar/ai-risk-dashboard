import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import { generateAnalysis } from './mockAi';

interface ParsedEvent {
  timestamp: Date;
  description: string;
  eventType: string;
  serviceName: string | null;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | null;
}

export interface AnalysisResult {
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

const MODEL_NAME = 'gemini-2.5-flash-lite';

let model: GenerativeModel | null = null;

function getModel(): GenerativeModel | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  if (!model) {
    const genAI = new GoogleGenerativeAI(key);
    model = genAI.getGenerativeModel({ model: MODEL_NAME });
  }
  return model;
}

function countEventTypes(events: ParsedEvent[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const e of events) {
    counts[e.eventType] = (counts[e.eventType] || 0) + 1;
  }
  return counts;
}

function calcErrorRate(events: ParsedEvent[]): number {
  if (events.length === 0) return 0;
  const errorCount = events.filter(
    (e) => e.severity === 'CRITICAL' || e.severity === 'HIGH' || e.eventType === 'ERROR'
  ).length;
  return Math.round((errorCount / events.length) * 100);
}

function calcMttr(events: ParsedEvent[]): number {
  if (events.length < 2) return 0;
  const firstError = events.find((e) => e.severity === 'CRITICAL' || e.severity === 'HIGH');
  const lastRecovery = [...events]
    .reverse()
    .find((e) => e.eventType === 'RECOVERY' || e.eventType === 'INFO');
  if (!firstError || !lastRecovery) {
    return Math.round(
      (events[events.length - 1].timestamp.getTime() - events[0].timestamp.getTime()) / 60000
    );
  }
  return Math.max(
    1,
    Math.round(
      (lastRecovery.timestamp.getTime() - firstError.timestamp.getTime()) / 60000
    )
  );
}

function buildPrompt(events: ParsedEvent[], filename: string): string {
  // Summarize events to stay within token limits — send at most 80 events
  const sample = events.length > 80 ? events.slice(0, 80) : events;

  const eventLines = sample
    .map((e) => {
      const ts = e.timestamp.toISOString();
      const svc = e.serviceName ? `[${e.serviceName}]` : '';
      const sev = e.severity ? `<${e.severity}>` : '';
      return `${ts} ${e.eventType} ${svc} ${sev} ${e.description}`;
    })
    .join('\n');

  const truncationNote =
    events.length > 80 ? `\n(Showing first 80 of ${events.length} total events)` : '';

  return `You are an expert SRE / DevOps engineer analyzing a production incident log.

Filename: ${filename}
Total events: ${events.length}${truncationNote}

--- LOG EVENTS ---
${eventLines}
--- END LOG ---

Analyze the log and return ONLY a valid JSON object with NO markdown fences, NO explanation text — just the raw JSON.

Required JSON schema:
{
  "title": "string — concise incident title (max 80 chars)",
  "summary": "string — 2-3 sentence executive summary of what happened and its impact",
  "rootCause": "string — 2-3 sentence technical root cause analysis",
  "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
  "recommendation": "string — 3-5 actionable remediation steps as a single paragraph",
  "affectedEndpoints": ["string"],
  "impactedServices": [{ "name": "string", "impact": "string (one sentence)" }]
}

Rules:
- severity must be exactly one of: CRITICAL, HIGH, MEDIUM, LOW
- affectedEndpoints: list API paths or service URLs mentioned or inferred (e.g. /api/orders). If none, return []
- impactedServices: extract from serviceName fields or infer from context. Max 6 services.
- Be specific and technical. Reference actual service names, error codes, or timestamps from the log.
- Return ONLY the JSON object, nothing else.`;
}

function parseGeminiResponse(text: string): Partial<AnalysisResult> {
  // Strip markdown code fences if model adds them despite instructions
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim();

  const parsed = JSON.parse(cleaned);

  const validSeverities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  const severity = validSeverities.includes(parsed.severity) ? parsed.severity : 'MEDIUM';

  return {
    title: String(parsed.title || '').slice(0, 255),
    summary: String(parsed.summary || ''),
    rootCause: String(parsed.rootCause || ''),
    severity,
    recommendation: String(parsed.recommendation || ''),
    affectedEndpoints: Array.isArray(parsed.affectedEndpoints)
      ? parsed.affectedEndpoints.map(String)
      : [],
    impactedServices: Array.isArray(parsed.impactedServices)
      ? parsed.impactedServices.map((s: { name?: unknown; impact?: unknown }) => ({
          name: String(s.name || 'unknown'),
          impact: String(s.impact || ''),
        }))
      : [],
  };
}

export async function analyzeIncident(
  events: ParsedEvent[],
  filename: string
): Promise<AnalysisResult> {
  const eventTypeCounts = countEventTypes(events);
  const errorRate = calcErrorRate(events);
  const mttrMinutes = calcMttr(events);

  const m = getModel();

  if (!m) {
    // No API key — fall back to mock
    const mock = generateAnalysis(events, filename);
    return { ...mock, eventTypeCounts };
  }

  try {
    const prompt = buildPrompt(events, filename);
    const result = await m.generateContent(prompt);
    const text = result.response.text();
    const aiFields = parseGeminiResponse(text);

    // Merge AI output with computed metrics
    const impactedServices =
      aiFields.impactedServices && aiFields.impactedServices.length > 0
        ? aiFields.impactedServices
        : [{ name: 'unknown-service', impact: 'Service details could not be extracted' }];

    return {
      title: aiFields.title || filename,
      summary: aiFields.summary || '',
      rootCause: aiFields.rootCause || '',
      severity: (aiFields.severity as AnalysisResult['severity']) || 'MEDIUM',
      recommendation: aiFields.recommendation || '',
      affectedEndpoints: aiFields.affectedEndpoints || [],
      impactedServices,
      eventTypeCounts,
      errorRate,
      mttrMinutes,
    };
  } catch (err) {
    console.error('[AI] Gemini call failed, falling back to mock:', err);
    const mock = generateAnalysis(events, filename);
    return { ...mock, eventTypeCounts };
  }
}

// ─── Chat ──────────────────────────────────────────────────────────────────────

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface IncidentContext {
  title: string;
  severity: string;
  summary: string;
  rootCause: string;
  recommendation: string;
  impactedServices: Array<{ name: string; impact: string | null }>;
  affectedEndpoints: string[];
  mttrMinutes: number;
  errorRate: number;
  eventTypeCounts: Record<string, number>;
  timelineEvents: Array<{
    timestamp: Date;
    eventType: string;
    severity: string | null;
    serviceName: string | null;
    description: string;
  }>;
}

function buildSystemPrompt(incident: IncidentContext): string {
  const services = incident.impactedServices.map((s) => `${s.name}: ${s.impact}`).join('\n  ');
  const endpoints = incident.affectedEndpoints.join(', ') || 'none identified';
  const eventSummary = Object.entries(incident.eventTypeCounts)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');

  // Send up to 30 most critical timeline events as context
  const criticalEvents = incident.timelineEvents
    .filter((e) => e.severity === 'CRITICAL' || e.severity === 'HIGH' || e.eventType === 'ERROR')
    .slice(0, 20);
  const allEvents = [...criticalEvents, ...incident.timelineEvents.slice(0, 10)];
  const uniqueEvents = [...new Map(allEvents.map((e) => [e.description, e])).values()].slice(0, 30);
  const eventLines = uniqueEvents
    .map(
      (e) =>
        `  [${e.eventType}${e.severity ? ' ' + e.severity : ''}] ${e.serviceName ? e.serviceName + ' - ' : ''}${e.description}`
    )
    .join('\n');

  return `You are an expert SRE and incident response engineer helping analyze a production incident.

INCIDENT CONTEXT:
Title: ${incident.title}
Severity: ${incident.severity}
MTTR: ${incident.mttrMinutes} minutes
Error Rate: ${incident.errorRate}%

Summary: ${incident.summary}

Root Cause: ${incident.rootCause}

Recommendation: ${incident.recommendation}

Impacted Services:
  ${services || 'none identified'}

Affected Endpoints: ${endpoints}

Event Type Breakdown: ${eventSummary}

Key Timeline Events:
${eventLines}

INSTRUCTIONS:
- Answer questions about this specific incident concisely and technically
- Reference actual details from the incident context above when relevant
- For remediation questions, give concrete actionable steps
- If asked about things not in the context, say so clearly
- Keep responses focused and under 300 words unless a longer answer is genuinely needed
- Use markdown formatting (bullet points, code blocks) when it improves clarity`;
}

export async function chatWithIncident(
  incident: IncidentContext,
  history: ChatMessage[],
  userMessage: string
): Promise<string> {
  const m = getModel();

  if (!m) {
    return "AI chat is not configured. Please add a GEMINI_API_KEY to the backend .env file.";
  }

  try {
    const systemPrompt = buildSystemPrompt(incident);

    // Build conversation turns for Gemini
    const historyContents = history.map((msg) => ({
      role: msg.role === 'user' ? ('user' as const) : ('model' as const),
      parts: [{ text: msg.content }],
    }));

    const chat = m.startChat({
      history: [
        { role: 'user', parts: [{ text: systemPrompt }] },
        { role: 'model', parts: [{ text: 'Understood. I am ready to help analyze this incident. What would you like to know?' }] },
        ...historyContents,
      ],
    });

    const result = await chat.sendMessage(userMessage);
    return result.response.text();
  } catch (err) {
    console.error('[AI] Chat failed:', err);
    throw new Error('AI chat request failed. Please try again.');
  }
}
