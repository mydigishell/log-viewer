import { LogStats, getLevelColor } from '../utils/logParser';

interface FilterPanelProps {
  stats: LogStats;
  hiddenLevels: Set<string>;
  selectedServices: Set<string>;
  onToggleLevel: (level: string) => void;
  onToggleService: (service: string) => void;
  onShowAll: () => void;
  onHideAll: () => void;
  onClearServices: () => void;
}

const LEVEL_ORDER = ['ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE', 'META', 'UNKNOWN'];

function FilterPanel({
  stats,
  hiddenLevels,
  selectedServices,
  onToggleLevel,
  onToggleService,
  onShowAll,
  onHideAll,
  onClearServices,
}: FilterPanelProps) {
  const sortedLevels = Object.entries(stats.levels).sort((a, b) => {
    const aIndex = LEVEL_ORDER.indexOf(a[0]);
    const bIndex = LEVEL_ORDER.indexOf(b[0]);
    return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
  });

  const sortedServices = Object.entries(stats.services).sort((a, b) => b[1] - a[1]);

  return (
    <div className="filter-panel">
      <div className="filter-section">
        <div className="filter-header">
          <h3>Log Levels</h3>
          <div className="filter-actions">
            <button className="btn-link" onClick={onShowAll}>Show All</button>
            <button className="btn-link" onClick={onHideAll}>Hide All</button>
          </div>
        </div>
        <div className="filter-list">
          {sortedLevels.map(([level, count]) => {
            const isHidden = hiddenLevels.has(level);
            return (
              <label
                key={level}
                className={`filter-item ${isHidden ? 'hidden' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={!isHidden}
                  onChange={() => onToggleLevel(level)}
                />
                <span
                  className="level-badge"
                  style={{ backgroundColor: getLevelColor(level) }}
                >
                  {level}
                </span>
                <span className="count">{count.toLocaleString()}</span>
              </label>
            );
          })}
        </div>
      </div>

      {sortedServices.length > 0 && (
        <div className="filter-section">
          <div className="filter-header">
            <h3>Services</h3>
            {selectedServices.size > 0 && (
              <button className="btn-link" onClick={onClearServices}>
                Clear ({selectedServices.size})
              </button>
            )}
          </div>
          <div className="filter-list services-list">
            {sortedServices.map(([service, count]) => {
              const isSelected = selectedServices.has(service);
              return (
                <label
                  key={service}
                  className={`filter-item ${isSelected ? 'selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleService(service)}
                  />
                  <span className="service-name" title={service}>
                    {service}
                  </span>
                  <span className="count">{count.toLocaleString()}</span>
                </label>
              );
            })}
          </div>
          <p className="filter-hint">
            {selectedServices.size === 0
              ? 'Click to filter by service'
              : `Showing ${selectedServices.size} service(s)`}
          </p>
        </div>
      )}
    </div>
  );
}

export default FilterPanel;
