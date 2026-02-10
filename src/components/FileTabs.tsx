import { FileData } from '../App';

interface FileTabsProps {
  files: FileData[];
  activeFileId: string | null;
  onSelectFile: (id: string) => void;
  onCloseFile: (id: string) => void;
}

function FileTabs({ files, activeFileId, onSelectFile, onCloseFile }: FileTabsProps) {
  if (files.length === 0) return null;

  return (
    <div className="file-tabs">
      {files.map((file) => (
        <div
          key={file.id}
          className={`file-tab ${file.id === activeFileId ? 'active' : ''}`}
          onClick={() => onSelectFile(file.id)}
        >
          <span className="file-tab-icon">📄</span>
          <span className="file-tab-name" title={file.name}>
            {file.name}
          </span>
          <span className="file-tab-count">
            {file.stats.totalLines.toLocaleString()}
          </span>
          <button
            className="file-tab-close"
            onClick={(e) => {
              e.stopPropagation();
              onCloseFile(file.id);
            }}
            title="Close file"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

export default FileTabs;