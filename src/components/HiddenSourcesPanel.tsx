import { LogEntry } from '../utils/logParser';

interface HiddenSourcesPanelProps {
  hiddenSources: Set<string>;
  logs: LogEntry[];
  onShowSource: (source: string) => void;
  onShowAllSources: () => void;
}

function HiddenSourcesPanel({ 
  hiddenSources, 
  logs,
  onShowSource, 
  onShowAllSources 
}: HiddenSourcesPanelProps) {
  if (hiddenSources.size === 0) return null;

  // Calculate count for each hidden source
  const sourceCounts = new Map<string, number>();
  logs.forEach(log => {
    const source = log.source?.function || '';
    if (hiddenSources.has(source)) {
      sourceCounts.set(source, (sourceCounts.get(source) || 0) + 1);
    }
  });

  const sources = Array.from(hiddenSources);
  const totalHidden = Array.from(sourceCounts.values()).reduce((a, b) => a + b, 0);

  return (
    <div className="hidden-sources-panel">
      <div className="filter-header">
        <h3>Hidden Sources ({hiddenSources.size})</h3>
        <button className="btn-link" onClick={onShowAllSources}>
          Show All
        </button>
      </div>
      <div className="hidden-total">
        {totalHidden.toLocaleString()} logs hidden
      </div>
      <div className="hidden-sources-list">
        {sources.map((source) => (
          <div key={source} className="hidden-source-item">
            <span className="hidden-source-name" title={source}>
              {source}
            </span>
            <span className="hidden-source-count">
              {(sourceCounts.get(source) || 0).toLocaleString()}
            </span>
            <button
              className="show-source-btn"
              onClick={() => onShowSource(source)}
              title="Show this source"
            >
              👁️
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default HiddenSourcesPanel;