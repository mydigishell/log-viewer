import { useState, useCallback, useMemo } from 'react';
import { LogEntry, LogStats, parseLogsInBrowser, filterLogs } from './utils/logParser';
import TitleBar from './components/TitleBar';
import DropZone from './components/DropZone';
import FileTabs from './components/FileTabs';
import FilterPanel from './components/FilterPanel';
import LogTable from './components/LogTable';
import StatsPanel from './components/StatsPanel';
import HiddenSourcesPanel from './components/HiddenSourcesPanel';
import Spinner from './components/Spinner';

export interface FileData {
  id: string;
  name: string;
  logs: LogEntry[];
  stats: LogStats;
  hiddenLevels: Set<string>;
  selectedServices: Set<string>;
  hiddenSources: Set<string>;
  searchText: string;
}

function generateId(): string {
  return `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function App() {
  const [files, setFiles] = useState<FileData[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingFileName, setLoadingFileName] = useState<string>('');

  const activeFile = useMemo(() => {
    return files.find(f => f.id === activeFileId) || null;
  }, [files, activeFileId]);

  // This is called when we have the file content ready to parse
  const processFileContent = useCallback((content: string, name: string) => {
    // Use double requestAnimationFrame to ensure spinner renders first
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        try {
          const result = parseLogsInBrowser(content);
          const newFile: FileData = {
            id: generateId(),
            name,
            logs: result.entries,
            stats: result.stats,
            hiddenLevels: new Set(),
            selectedServices: new Set(),
            hiddenSources: new Set(),
            searchText: '',
          };

          setFiles(prev => [...prev, newFile]);
          setActiveFileId(newFile.id);
        } catch (error) {
          console.error('Error parsing logs:', error);
          alert(`Error parsing ${name}. Please check the file format.`);
        } finally {
          setIsLoading(false);
          setLoadingFileName('');
        }
      });
    });
  }, []);

  // Called immediately when file is selected - sets loading state first
  const handleFileContent = useCallback((content: string, name: string) => {
    setIsLoading(true);
    setLoadingFileName(name);
    
    // Delay processing to allow spinner to render
    setTimeout(() => {
      processFileContent(content, name);
    }, 100);
  }, [processFileContent]);

  // Called when file is dropped/selected from browser
  const handleFileDrop = useCallback((file: File) => {
    // Set loading immediately before reading file
    setIsLoading(true);
    setLoadingFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      // Delay to ensure spinner shows
      setTimeout(() => {
        processFileContent(content, file.name);
      }, 100);
    };
    reader.onerror = () => {
      setIsLoading(false);
      setLoadingFileName('');
      alert(`Error reading ${file.name}`);
    };
    reader.readAsText(file);
  }, [processFileContent]);

  const handleMultipleFiles = useCallback((fileList: File[]) => {
    let index = 0;
    
    const processNext = () => {
      if (index >= fileList.length) return;
      
      const file = fileList[index];
      setIsLoading(true);
      setLoadingFileName(file.name);

      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            try {
              const result = parseLogsInBrowser(content);
              const newFile: FileData = {
                id: generateId(),
                name: file.name,
                logs: result.entries,
                stats: result.stats,
                hiddenLevels: new Set(),
                selectedServices: new Set(),
                hiddenSources: new Set(),
                searchText: '',
              };

              setFiles(prev => [...prev, newFile]);
              setActiveFileId(newFile.id);
            } catch (error) {
              console.error('Error parsing logs:', error);
            }
            
            index++;
            if (index < fileList.length) {
              setTimeout(processNext, 200);
            } else {
              setIsLoading(false);
              setLoadingFileName('');
            }
          });
        });
      };
      reader.readAsText(file);
    };

    processNext();
  }, []);

  const handleSelectFile = useCallback((id: string) => {
    setActiveFileId(id);
  }, []);

  const handleCloseFile = useCallback((id: string) => {
    setFiles(prev => {
      const newFiles = prev.filter(f => f.id !== id);
      if (activeFileId === id && newFiles.length > 0) {
        setActiveFileId(newFiles[newFiles.length - 1].id);
      } else if (newFiles.length === 0) {
        setActiveFileId(null);
      }
      return newFiles;
    });
  }, [activeFileId]);

  const updateActiveFile = useCallback((updates: Partial<FileData>) => {
    setFiles(prev => prev.map(f => 
      f.id === activeFileId ? { ...f, ...updates } : f
    ));
  }, [activeFileId]);

  const toggleLevel = useCallback((level: string) => {
    if (!activeFile) return;
    const newHiddenLevels = new Set(activeFile.hiddenLevels);
    if (newHiddenLevels.has(level)) {
      newHiddenLevels.delete(level);
    } else {
      newHiddenLevels.add(level);
    }
    updateActiveFile({ hiddenLevels: newHiddenLevels });
  }, [activeFile, updateActiveFile]);

  const toggleService = useCallback((service: string) => {
    if (!activeFile) return;
    const newSelectedServices = new Set(activeFile.selectedServices);
    if (newSelectedServices.has(service)) {
      newSelectedServices.delete(service);
    } else {
      newSelectedServices.add(service);
    }
    updateActiveFile({ selectedServices: newSelectedServices });
  }, [activeFile, updateActiveFile]);

  const showAllLevels = useCallback(() => {
    updateActiveFile({ hiddenLevels: new Set() });
  }, [updateActiveFile]);

  const hideAllLevels = useCallback(() => {
    if (!activeFile) return;
    updateActiveFile({ hiddenLevels: new Set(Object.keys(activeFile.stats.levels)) });
  }, [activeFile, updateActiveFile]);

  const clearServiceFilter = useCallback(() => {
    updateActiveFile({ selectedServices: new Set() });
  }, [updateActiveFile]);

  const setSearchText = useCallback((searchText: string) => {
    updateActiveFile({ searchText });
  }, [updateActiveFile]);

  const handleHideSource = useCallback((source: string) => {
    if (!activeFile) return;
    const newHiddenSources = new Set(activeFile.hiddenSources);
    newHiddenSources.add(source);
    updateActiveFile({ hiddenSources: newHiddenSources });
  }, [activeFile, updateActiveFile]);

  const handleShowSource = useCallback((source: string) => {
    if (!activeFile) return;
    const newHiddenSources = new Set(activeFile.hiddenSources);
    newHiddenSources.delete(source);
    updateActiveFile({ hiddenSources: newHiddenSources });
  }, [activeFile, updateActiveFile]);

  const handleShowAllSources = useCallback(() => {
    updateActiveFile({ hiddenSources: new Set() });
  }, [updateActiveFile]);

  const filteredLogs = useMemo(() => {
    if (!activeFile) return [];
    
    let filtered = filterLogs(
      activeFile.logs, 
      activeFile.hiddenLevels, 
      activeFile.searchText, 
      activeFile.selectedServices
    );

    if (activeFile.hiddenSources.size > 0) {
      filtered = filtered.filter(log => {
        const source = log.source?.function || '';
        return !activeFile.hiddenSources.has(source);
      });
    }

    return filtered;
  }, [activeFile]);

  return (
    <div className="app">
      <TitleBar />
      
      {files.length > 0 && (
        <FileTabs
          files={files}
          activeFileId={activeFileId}
          onSelectFile={handleSelectFile}
          onCloseFile={handleCloseFile}
        />
      )}

      {/* Global Loading Overlay */}
      {isLoading && (
        <div className="global-loading-overlay">
          <Spinner size="large" text={`Loading ${loadingFileName}...`} />
        </div>
      )}

      <main className="app-main">
        {files.length === 0 && !isLoading ? (
          <div className="welcome-screen">
            <DropZone 
              onFileDrop={handleFileDrop}
              onFileContent={handleFileContent}
              onMultipleFiles={handleMultipleFiles}
              isLoading={isLoading}
              loadingText={`Loading ${loadingFileName}...`}
            />
          </div>
        ) : files.length === 0 && isLoading ? (
          <div className="welcome-screen">
            <Spinner size="large" text={`Loading ${loadingFileName}...`} />
          </div>
        ) : (
          <div className="viewer-layout">
            <aside className="sidebar">
              {activeFile && (
                <>
                  <StatsPanel stats={activeFile.stats} filteredCount={filteredLogs.length} />
                  <FilterPanel
                    stats={activeFile.stats}
                    hiddenLevels={activeFile.hiddenLevels}
                    selectedServices={activeFile.selectedServices}
                    onToggleLevel={toggleLevel}
                    onToggleService={toggleService}
                    onShowAll={showAllLevels}
                    onHideAll={hideAllLevels}
                    onClearServices={clearServiceFilter}
                  />
                  <HiddenSourcesPanel
                    hiddenSources={activeFile.hiddenSources}
                    logs={activeFile.logs}
                    onShowSource={handleShowSource}
                    onShowAllSources={handleShowAllSources}
                  />
                </>
              )}
              
              <div className="sidebar-dropzone">
                <DropZone 
                  onFileDrop={handleFileDrop}
                  onFileContent={handleFileContent}
                  onMultipleFiles={handleMultipleFiles}
                  isLoading={isLoading}
                  loadingText={`Loading ${loadingFileName}...`}
                  compact
                />
              </div>
            </aside>
            
            <section className="content">
              {activeFile && (
                <>
                  <div className="search-bar">
                    <input
                      type="text"
                      placeholder="🔍 Search logs (message, error, function, file...)"
                      value={activeFile.searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      className="search-input"
                    />
                    {activeFile.searchText && (
                      <button 
                        className="clear-search"
                        onClick={() => setSearchText('')}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  <LogTable 
                    logs={filteredLogs} 
                    onHideSource={handleHideSource}
                  />
                </>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;