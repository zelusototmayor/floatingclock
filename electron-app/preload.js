const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
    createFloatingWindow: () => ipcRenderer.invoke('create-floating-window'),
    closeFloatingWindow: () => ipcRenderer.invoke('close-floating-window'),
    updateFloatingTimer: (data) => ipcRenderer.invoke('update-floating-timer', data),
    getAppPath: () => ipcRenderer.invoke('get-app-path'),
    moveFloatingWindow: (deltaX, deltaY) => ipcRenderer.invoke('move-floating-window', deltaX, deltaY),
    
    // Timer control methods for floating window
    floatingToggleTimer: () => ipcRenderer.invoke('floating-toggle-timer'),
    floatingSkipInterval: () => ipcRenderer.invoke('floating-skip-interval'),
    floatingResetTimer: () => ipcRenderer.invoke('floating-reset-timer'),
    
    // Listen for timer updates in floating window
    onTimerUpdate: (callback) => {
        ipcRenderer.on('timer-update', (event, data) => callback(data));
    },
    
    // Listen for timer actions in main window
    onTimerAction: (callback) => {
        ipcRenderer.on('timer-action', (event, action) => callback(action));
    },
    
    // Clean up listeners
    removeAllListeners: (channel) => {
        ipcRenderer.removeAllListeners(channel);
    }
});