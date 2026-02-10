import { useState, useRef, useEffect, useCallback } from 'react';
import { LogEntry, getLevelColor, formatTimestamp } from '../utils/logParser';

interface LogTableProps {
  logs: LogEntry[];
  onHideSource: (source: string) => void;
}

interface ExpandedState {
  [key: number]: boolean;
}

const ROW_HEIGHT = 42;
const BUFFER_SIZE = 20;

function LogTable({ logs, onHideSource }: LogTableProps) {
  const [expanded, setExpanded] = useState<ExpandedState>({});
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 50 });
  const containerRef = useRef<HTMLDivElement>(null);

  const toggleExpand = useCallback((id: number) => {
    setExpanded(prev => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const scrollTop = container.scrollTop;
    const clientHeight = container.clientHeight;

    const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - BUFFER_SIZE);
    const end = Math.min(
      logs.length,
      Math.ceil((scrollTop + clientHeight) / ROW_HEIGHT) + BUFFER_SIZE
    );

    setVisibleRange({ start, end });
  }, [logs.length]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('scroll', handleScroll);
    handleScroll();

    return () => {
      container.removeEventListener('scroll', handleScroll);
    };
  }, [handleScroll]);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
    setExpanded({});
    setVisibleRange({ start: 0, end: 50 });
  }, [logs]);

  const totalHeight = logs.length * ROW_HEIGHT;
  const visibleLogs = logs.slice(visibleRange.start, visibleRange.end);

  if (logs.length === 0) {
    return (
      <div className="log-table-empty">
        <p>No logs match the current filters</p>
      </div>
    );
  }

  return (
    <div className="log-table-container" ref={containerRef}>
      <div className="log-table-virtual" style={{ height: totalHeight }}>
        <div
          className="log-table-content"
          style={{ transform: `translateY(${visibleRange.start * ROW_HEIGHT}px)` }}
        >
          {visibleLogs.map((log) => (
            <LogRow
              key={log.id}
              log={log}
              isExpanded={expanded[log.id] || false}
              onToggle={() => toggleExpand(log.id)}
              onHideSource={onHideSource}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface LogRowProps {
  log: LogEntry;
  isExpanded: boolean;
  onToggle: () => void;
  onHideSource: (source: string) => void;
}

function LogRow({ log, isExpanded, onToggle, onHideSource }: LogRowProps) {
  const levelColor = getLevelColor(log.level);
  const timestamp = formatTimestamp(log.datetime);
  
  const functionName = log.source?.function || '';
  const mainMessage = log.msg || log.error || (log.isJson ? '(no message)' : log.rawLine);
  const hasExtra = log.error || Object.keys(log.extra).length > 0 || log.source;

  const handleHideSource = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (functionName) {
      onHideSource(functionName);
    }
  }, [functionName, onHideSource]);

  return (
    <div className={`log-row ${isExpanded ? 'expanded' : ''}`}>
      <div className="log-row-main" onClick={onToggle}>
        <span className="log-line-num">{log.lineNumber}</span>
        <span className="log-time">{timestamp}</span>
        <span
          className="log-level"
          style={{ backgroundColor: levelColor }}
        >
          {log.level}
        </span>
        {log.serviceName && (
          <span className="log-service" title={log.serviceName}>
            {log.serviceName.split('-').slice(-2).join('-')}
          </span>
        )}
        {functionName && (
          <span className="log-function" title={functionName}>
            {functionName}
          </span>
        )}
        <span className="log-message" title={mainMessage}>
          {mainMessage}
        </span>
        
        {functionName && (
          <button
            className="hide-source-btn"
            onClick={handleHideSource}
            title="Hide all logs from this source"
          >
            🚫
          </button>
        )}
        
        {hasExtra && (
          <span className="log-expand-hint">
            {isExpanded ? '▼' : '▶'}
          </span>
        )}
      </div>
      
      {isExpanded && (
        <div className="log-row-details">
          {log.source && (
            <div className="log-detail-section">
              <span className="detail-label">Source:</span>
              <span className="detail-value">
                {log.source.function && <span className="source-fn">{log.source.function}</span>}
                {log.source.file && (
                  <span className="source-file">
                    {log.source.file}
                    {log.source.line && `:${log.source.line}`}
                  </span>
                )}
              </span>
            </div>
          )}
          
          {log.error && (
            <div className="log-detail-section error">
              <span className="detail-label">Error:</span>
              <span className="detail-value">{log.error}</span>
            </div>
          )}
          
          {Object.keys(log.extra).length > 0 && (
            <div className="log-detail-section">
              <span className="detail-label">Extra:</span>
              <pre className="detail-json">
                {JSON.stringify(log.extra, null, 2)}
              </pre>
            </div>
          )}
          
          <div className="log-detail-section raw">
            <span className="detail-label">Raw:</span>
            <pre className="detail-raw">{log.rawLine}</pre>
          </div>
        </div>
      )}
    </div>
  );
}

export default LogTable;