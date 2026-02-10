export interface LogSource {
  function?: string;
  file?: string;
  line?: number;
}

export interface LogEntry {
  id: number;
  datetime?: string;
  level: string;
  source?: LogSource;
  msg?: string;
  serviceName?: string;
  error?: string;
  extra: Record<string, unknown>;
  rawLine: string;
  lineNumber: number;
  isJson: boolean;
}

export interface LogStats {
  totalLines: number;
  jsonLines: number;
  nonJsonLines: number;
  levels: Record<string, number>;
  services: Record<string, number>;
}

export interface ParsedLogs {
  entries: LogEntry[];
  stats: LogStats;
}

function parseLogLine(line: string, lineNumber: number, id: number): LogEntry {
  const trimmed = line.trim();

  // Try to parse as JSON
  if (trimmed.startsWith('{')) {
    try {
      const json = JSON.parse(trimmed);
      
      const entry: LogEntry = {
        id,
        datetime: json.datetime,
        level: json.level || 'UNKNOWN',
        source: json.source ? {
          function: json.source.function,
          file: json.source.file,
          line: json.source.line,
        } : undefined,
        msg: json.msg,
        serviceName: json['service-name'],
        error: json.Error,
        extra: {},
        rawLine: line,
        lineNumber,
        isJson: true,
      };

      // Collect extra fields
      const knownFields = ['datetime', 'level', 'source', 'msg', 'service-name', 'Error'];
      for (const [key, value] of Object.entries(json)) {
        if (!knownFields.includes(key)) {
          entry.extra[key] = value;
        }
      }

      return entry;
    } catch {
      // Not valid JSON, fall through
    }
  }

  // Non-JSON line (header or other)
  return {
    id,
    datetime: undefined,
    level: 'META',
    source: undefined,
    msg: line,
    serviceName: undefined,
    error: undefined,
    extra: {},
    rawLine: line,
    lineNumber,
    isJson: false,
  };
}

export function parseLogsInBrowser(content: string): ParsedLogs {
  const entries: LogEntry[] = [];
  const levels: Record<string, number> = {};
  const services: Record<string, number> = {};
  let jsonLines = 0;
  let nonJsonLines = 0;

  const lines = content.split('\n');
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '') continue;

    const entry = parseLogLine(line, i + 1, entries.length);

    if (entry.isJson) {
      jsonLines++;
    } else {
      nonJsonLines++;
    }

    levels[entry.level] = (levels[entry.level] || 0) + 1;

    if (entry.serviceName) {
      services[entry.serviceName] = (services[entry.serviceName] || 0) + 1;
    }

    entries.push(entry);
  }

  return {
    entries,
    stats: {
      totalLines: entries.length,
      jsonLines,
      nonJsonLines,
      levels,
      services,
    },
  };
}

export function filterLogs(
  logs: LogEntry[],
  hiddenLevels: Set<string>,
  searchText: string,
  selectedServices: Set<string>
): LogEntry[] {
  const searchLower = searchText.toLowerCase();

  return logs.filter((entry) => {
    // Filter by level
    if (hiddenLevels.has(entry.level)) {
      return false;
    }

    // Filter by service (if any services are selected)
    if (selectedServices.size > 0) {
      if (!entry.serviceName || !selectedServices.has(entry.serviceName)) {
        return false;
      }
    }

    // Filter by search text
    if (searchText) {
      const matches =
        entry.rawLine.toLowerCase().includes(searchLower) ||
        (entry.msg?.toLowerCase().includes(searchLower)) ||
        (entry.error?.toLowerCase().includes(searchLower)) ||
        (entry.source?.function?.toLowerCase().includes(searchLower)) ||
        (entry.source?.file?.toLowerCase().includes(searchLower));

      if (!matches) {
        return false;
      }
    }

    return true;
  });
}

export function getLevelColor(level: string): string {
  const colors: Record<string, string> = {
    ERROR: '#ef4444',
    WARN: '#f59e0b',
    INFO: '#3b82f6',
    DEBUG: '#8b5cf6',
    TRACE: '#6b7280',
    META: '#10b981',
    UNKNOWN: '#9ca3af',
  };
  return colors[level] || colors.UNKNOWN;
}

export function formatTimestamp(datetime?: string): string {
  if (!datetime) return '';
  try {
    const date = new Date(datetime);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    const ms = date.getMilliseconds().toString().padStart(3, '0');
    return `${hours}:${minutes}:${seconds}.${ms}`;
  } catch {
    return datetime;
  }
}
