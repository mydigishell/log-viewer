import { LogStats } from '../utils/logParser';

interface StatsPanelProps {
  stats: LogStats;
  filteredCount: number;
}

function StatsPanel({ stats, filteredCount }: StatsPanelProps) {
  const percentage = stats.totalLines > 0 
    ? Math.round((filteredCount / stats.totalLines) * 100) 
    : 0;

  return (
    <div className="stats-panel">
      <h3>Statistics</h3>
      <div className="stats-grid">
        <div className="stat-item">
          <span className="stat-value">{stats.totalLines.toLocaleString()}</span>
          <span className="stat-label">Total Lines</span>
        </div>
        <div className="stat-item">
          <span className="stat-value">{filteredCount.toLocaleString()}</span>
          <span className="stat-label">Showing ({percentage}%)</span>
        </div>
        <div className="stat-item">
          <span className="stat-value">{stats.jsonLines.toLocaleString()}</span>
          <span className="stat-label">JSON Lines</span>
        </div>
        <div className="stat-item">
          <span className="stat-value">{Object.keys(stats.services).length}</span>
          <span className="stat-label">Services</span>
        </div>
      </div>
    </div>
  );
}

export default StatsPanel;
