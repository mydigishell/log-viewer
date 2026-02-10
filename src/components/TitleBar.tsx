import { useCallback, useEffect, useState } from 'react';

// Check if running in Tauri
const isTauri = typeof window !== 'undefined' && '__TAURI__' in window;

function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    if (!isTauri) return;

    const checkMaximized = async () => {
      const { appWindow } = await import('@tauri-apps/api/window');
      setIsMaximized(await appWindow.isMaximized());
    };

    checkMaximized();

    // Listen for window resize to update maximize state
    const handleResize = () => checkMaximized();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleMinimize = useCallback(async () => {
    if (!isTauri) return;
    const { appWindow } = await import('@tauri-apps/api/window');
    await appWindow.minimize();
  }, []);

  const handleMaximize = useCallback(async () => {
    if (!isTauri) return;
    const { appWindow } = await import('@tauri-apps/api/window');
    await appWindow.toggleMaximize();
    setIsMaximized(!isMaximized);
  }, [isMaximized]);

  const handleClose = useCallback(async () => {
    if (!isTauri) return;
    const { appWindow } = await import('@tauri-apps/api/window');
    await appWindow.close();
  }, []);

  const handleDoubleClick = useCallback(async () => {
    if (!isTauri) return;
    const { appWindow } = await import('@tauri-apps/api/window');
    await appWindow.toggleMaximize();
    setIsMaximized(!isMaximized);
  }, [isMaximized]);

  // For web mode, show a simple header
  if (!isTauri) {
    return (
      <div className="title-bar web-mode">
        <div className="title-bar-title">
          <span className="title-icon">📋</span>
          <span>Log Viewer</span>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="title-bar" 
      data-tauri-drag-region
      onDoubleClick={handleDoubleClick}
    >
      <div className="title-bar-title" data-tauri-drag-region>
        <span className="title-icon">📋</span>
        <span>Log Viewer</span>
      </div>
      
      <div className="title-bar-controls">
        <button 
          className="title-bar-btn minimize"
          onClick={handleMinimize}
          title="Minimize"
        >
          <svg width="12" height="12" viewBox="0 0 12 12">
            <rect width="10" height="1" x="1" y="6" fill="currentColor"/>
          </svg>
        </button>
        
        <button 
          className="title-bar-btn maximize"
          onClick={handleMaximize}
          title={isMaximized ? "Restore" : "Maximize"}
        >
          {isMaximized ? (
            <svg width="12" height="12" viewBox="0 0 12 12">
              <rect width="7" height="7" x="1.5" y="3.5" fill="none" stroke="currentColor" strokeWidth="1"/>
              <path d="M3.5 3.5V1.5H10.5V8.5H8.5" fill="none" stroke="currentColor" strokeWidth="1"/>
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12">
              <rect width="9" height="9" x="1.5" y="1.5" fill="none" stroke="currentColor" strokeWidth="1.2"/>
            </svg>
          )}
        </button>
        
        <button 
          className="title-bar-btn close"
          onClick={handleClose}
          title="Close"
        >
          <svg width="12" height="12" viewBox="0 0 12 12">
            <path d="M1 1L11 11M1 11L11 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
      </div>
    </div>
  );
}

export default TitleBar;