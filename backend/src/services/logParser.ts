interface ParsedEvent {
  timestamp: Date;
  description: string;
  eventType: string;
  serviceName: string | null;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | null;
}

const TIMESTAMP_PATTERNS = [
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)\s+/,
  /^(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}(?:\.\d+)?)\s+/,
  /^\[(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)\]\s*/,
  /^(\w{3}\s+\d{1,2}\s+\d{2}:\d{2}:\d{2})\s+/,
];

const SEVERITY_PATTERNS: Array<{ pattern: RegExp; severity: ParsedEvent['severity'] }> = [
  { pattern: /\b(CRITICAL|FATAL|EMERGENCY)\b/i, severity: 'CRITICAL' },
  { pattern: /\b(ERROR|ERR|SEVERE)\b/i, severity: 'HIGH' },
  { pattern: /\b(WARN|WARNING)\b/i, severity: 'MEDIUM' },
  { pattern: /\b(INFO|DEBUG|TRACE|NOTICE)\b/i, severity: 'LOW' },
];

const EVENT_TYPE_PATTERNS: Array<{ pattern: RegExp; type: string }> = [
  { pattern: /\b(deploy|deployment|release|rollback)\b/i, type: 'DEPLOY' },
  { pattern: /\b(config|configuration|setting)\b/i, type: 'CONFIG_CHANGE' },
  { pattern: /\b(alert|alarm|trigger|page)\b/i, type: 'ALERT' },
  { pattern: /\b(restart|reboot|recovery|restore)\b/i, type: 'RECOVERY' },
  { pattern: /\b(timeout|connection refused|503|502|500)\b/i, type: 'ERROR' },
  { pattern: /\b(error|err|fail|exception|crash)\b/i, type: 'ERROR' },
  { pattern: /\b(warn|warning|degraded)\b/i, type: 'WARNING' },
];

const SERVICE_PATTERN = /\b([a-z][\w-]*(?:-service|-api|-gateway|-worker|-db|-cache|service))\b/i;

function detectSeverity(line: string): ParsedEvent['severity'] {
  for (const { pattern, severity } of SEVERITY_PATTERNS) {
    if (pattern.test(line)) return severity;
  }
  return null;
}

function detectEventType(line: string): string {
  for (const { pattern, type } of EVENT_TYPE_PATTERNS) {
    if (pattern.test(line)) return type;
  }
  return 'INFO';
}

function detectServiceName(line: string): string | null {
  const match = line.match(SERVICE_PATTERN);
  return match ? match[1] : null;
}

function parseTimestamp(line: string): { timestamp: Date; remainder: string } | null {
  for (const pattern of TIMESTAMP_PATTERNS) {
    const match = line.match(pattern);
    if (match) {
      const parsed = new Date(match[1]);
      if (!isNaN(parsed.getTime())) {
        return { timestamp: parsed, remainder: line.slice(match[0].length) };
      }
    }
  }
  return null;
}

function parseTextLog(content: string): ParsedEvent[] {
  const lines = content.split('\n').filter((line) => line.trim().length > 0);
  const events: ParsedEvent[] = [];

  for (const line of lines) {
    const timestampResult = parseTimestamp(line);
    const timestamp = timestampResult?.timestamp || new Date();
    const remainder = timestampResult?.remainder || line;

    const cleaned = remainder
      .replace(/^\[?\w+\]?\s*/, '')
      .trim();

    events.push({
      timestamp,
      description: cleaned || line.trim(),
      eventType: detectEventType(line),
      serviceName: detectServiceName(line),
      severity: detectSeverity(line),
    });
  }

  return events;
}

function parseJsonLog(content: string): ParsedEvent[] {
  try {
    const data = JSON.parse(content);
    const entries = Array.isArray(data) ? data : [data];

    return entries.map((entry: Record<string, unknown>) => ({
      timestamp: new Date((entry.timestamp as string) || (entry.time as string) || (entry.date as string) || new Date().toISOString()),
      description: String(entry.message || entry.msg || entry.description || JSON.stringify(entry)),
      eventType: detectEventType(String(entry.level || entry.type || entry.message || '')),
      serviceName: String(entry.service || entry.serviceName || entry.source || '') || detectServiceName(String(entry.message || '')),
      severity: detectSeverity(String(entry.level || entry.severity || entry.message || '')),
    }));
  } catch {
    return [{
      timestamp: new Date(),
      description: 'Could not parse JSON content',
      eventType: 'ERROR',
      serviceName: null,
      severity: 'MEDIUM',
    }];
  }
}

function parseCsvLog(content: string): ParsedEvent[] {
  const lines = content.split('\n').filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const events: ParsedEvent[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map((v) => v.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] || '';
    });

    const fullLine = values.join(' ');
    events.push({
      timestamp: new Date(row.timestamp || row.time || row.date || new Date().toISOString()),
      description: row.message || row.description || row.event || fullLine,
      eventType: detectEventType(fullLine),
      serviceName: row.service || row.source || detectServiceName(fullLine),
      severity: detectSeverity(fullLine),
    });
  }

  return events;
}

export function parseLogFile(content: string, filename: string): ParsedEvent[] {
  const ext = filename.toLowerCase().split('.').pop();

  let events: ParsedEvent[];

  switch (ext) {
    case 'json':
      events = parseJsonLog(content);
      break;
    case 'csv':
      events = parseCsvLog(content);
      break;
    default:
      events = parseTextLog(content);
  }

  if (events.length === 0) {
    events = [{
      timestamp: new Date(),
      description: 'Could not extract structured events from file content',
      eventType: 'INFO',
      serviceName: null,
      severity: null,
    }];
  }

  return events.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}
