import { useState, useCallback, useRef, useEffect } from 'react';
import Spinner from './Spinner';

interface DropZoneProps {
  onFileDrop: (file: File) => void;
  onFileContent?: (content: string, name: string) => void;
  onMultipleFiles?: (files: File[]) => void;
  isLoading: boolean;
  loadingText?: string;
  compact?: boolean;
}

const isTauri = typeof window !== 'undefined' && '__TAURI__' in window;

function DropZone({ 
  onFileDrop, 
  onFileContent, 
  onMultipleFiles,
  isLoading, 
  loadingText,
  compact = false 
}: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isTauri || !onFileContent) return;

    let unlistenDrop: (() => void) | undefined;
    let unlistenHover: (() => void) | undefined;
    let unlistenCancel: (() => void) | undefined;

    const setupTauriFileDrop = async () => {
      try {
        const { listen } = await import('@tauri-apps/api/event');
        const { readTextFile } = await import('@tauri-apps/api/fs');

        unlistenDrop = await listen<string[]>('tauri://file-drop', async (event) => {
          const files = event.payload;
          setIsDragging(false);
          
          if (files && files.length > 0) {
            for (const filePath of files) {
              const fileName = filePath.split(/[/\\]/).pop() || 'unknown';
              try {
                const content = await readTextFile(filePath);
                onFileContent(content, fileName);
              } catch (error) {
                console.error('Error reading file:', error);
              }
            }
          }
        });

        unlistenHover = await listen('tauri://file-drop-hover', () => {
          setIsDragging(true);
        });

        unlistenCancel = await listen('tauri://file-drop-cancelled', () => {
          setIsDragging(false);
        });
      } catch (error) {
        console.error('Error setting up Tauri file drop:', error);
      }
    };

    setupTauriFileDrop();

    return () => {
      if (unlistenDrop) unlistenDrop();
      if (unlistenHover) unlistenHover();
      if (unlistenCancel) unlistenCancel();
    };
  }, [onFileContent]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isTauri && !isLoading) {
      setIsDragging(true);
    }
  }, [isLoading]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isTauri) {
      setIsDragging(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!isTauri && !isLoading) {
      setIsDragging(false);
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) {
        if (onMultipleFiles && files.length > 1) {
          onMultipleFiles(files);
        } else {
          onFileDrop(files[0]);
        }
      }
    }
  }, [onFileDrop, onMultipleFiles, isLoading]);

  const handleClick = useCallback(async () => {
    if (isLoading) return;

    if (isTauri) {
      try {
        const { open } = await import('@tauri-apps/api/dialog');
        const { readTextFile } = await import('@tauri-apps/api/fs');

        const selected = await open({
          multiple: true,
          filters: [{
            name: 'Log Files',
            extensions: ['txt', 'log', 'json']
          }]
        });

        if (selected && onFileContent) {
          const files = Array.isArray(selected) ? selected : [selected];
          for (const filePath of files) {
            const fileName = filePath.split(/[/\\]/).pop() || 'unknown';
            const content = await readTextFile(filePath);
            onFileContent(content, fileName);
          }
        }
      } catch (error) {
        console.error('Error opening file dialog:', error);
      }
    } else {
      fileInputRef.current?.click();
    }
  }, [isLoading, onFileContent]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      if (onMultipleFiles && files.length > 1) {
        onMultipleFiles(files);
      } else {
        onFileDrop(files[0]);
      }
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [onFileDrop, onMultipleFiles]);

  // Don't render drop functionality while loading in compact mode
  if (compact && isLoading) {
    return (
      <div className="drop-zone compact loading">
        <div className="drop-zone-content">
          <Spinner size="small" text="Loading..." />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`drop-zone ${isDragging ? 'dragging' : ''} ${isLoading ? 'loading' : ''} ${compact ? 'compact' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={!isLoading ? handleClick : undefined}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.log,.json"
        multiple
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />
      {isLoading ? (
        <div className="drop-zone-content">
          <Spinner size={compact ? 'small' : 'large'} text={loadingText || 'Parsing logs...'} />
        </div>
      ) : (
        <div className="drop-zone-content">
          <div className="drop-icon">{compact ? '➕' : '📄'}</div>
          <h2>{compact ? 'Add More Files' : 'Drop your log files here'}</h2>
          <p>or click anywhere to browse</p>
          {!compact && <p className="hint">Supports multiple .txt, .log, and .json files</p>}
        </div>
      )}
    </div>
  );
}

export default DropZone;