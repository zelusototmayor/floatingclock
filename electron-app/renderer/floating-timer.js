class FloatingTimer {
    constructor() {
        this.initializeElements();
        this.bindEvents();
        this.setupIPC();
    }
    
    initializeElements() {
        this.timeDisplay = document.getElementById('floating-time');
        this.sessionDisplay = document.getElementById('floating-session');
        this.playPauseBtn = document.getElementById('floating-play-pause');
        this.skipBtn = document.getElementById('floating-skip');
        this.resetBtn = document.getElementById('floating-reset');
        this.progressBar = document.getElementById('floating-progress');
        this.closeBtn = document.getElementById('close-btn');
    }
    
    bindEvents() {
        this.playPauseBtn.addEventListener('click', () => {
            // Send timer toggle to main window
            this.sendToMainWindow('toggle-timer');
        });
        
        this.skipBtn.addEventListener('click', () => {
            this.sendToMainWindow('skip-interval');
        });
        
        this.resetBtn.addEventListener('click', () => {
            this.sendToMainWindow('reset-timer');
        });
        
        this.closeBtn.addEventListener('click', () => {
            if (window.electronAPI) {
                window.electronAPI.closeFloatingWindow();
            }
        });
        
        // Make window draggable
        let isDragging = false;
        let startX, startY;
        let lastMoveX = 0, lastMoveY = 0;
        
        document.body.addEventListener('mousedown', (e) => {
            if (e.target === this.closeBtn || e.target.closest('.controls')) {
                return;
            }
            
            isDragging = true;
            startX = e.screenX;
            startY = e.screenY;
            lastMoveX = 0;
            lastMoveY = 0;
            
            document.body.style.cursor = 'grabbing';
            e.preventDefault();
        });
        
        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            
            e.preventDefault();
            
            const deltaX = e.screenX - startX - lastMoveX;
            const deltaY = e.screenY - startY - lastMoveY;
            
            lastMoveX = e.screenX - startX;
            lastMoveY = e.screenY - startY;
            
            // Send move command to Electron
            if (window.electronAPI && window.electronAPI.moveFloatingWindow) {
                window.electronAPI.moveFloatingWindow(deltaX, deltaY);
            }
        });
        
        document.addEventListener('mouseup', () => {
            isDragging = false;
            document.body.style.cursor = 'move';
        });
        
        // Set default cursor to indicate draggable
        document.body.style.cursor = 'move';
    }
    
    setupIPC() {
        if (window.electronAPI && window.electronAPI.onTimerUpdate) {
            window.electronAPI.onTimerUpdate((data) => {
                this.updateDisplay(data);
            });
        }
    }
    
    updateDisplay(data) {
        if (!data) return;
        
        const minutes = Math.floor(data.timeRemaining / 60);
        const seconds = data.timeRemaining % 60;
        const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        this.timeDisplay.textContent = timeString;
        this.sessionDisplay.textContent = data.sessionName;
        this.playPauseBtn.textContent = data.isRunning ? '⏸' : '▶';
        
        // Update progress bar
        const progressPercent = Math.max(0, Math.min(100, data.progress * 100));
        this.progressBar.style.width = `${progressPercent}%`;
        
        // Update window title
        document.title = `${timeString} - ${data.sessionName}`;
    }
    
    sendToMainWindow(action) {
        // In a real implementation, you'd send this via IPC to the main window
        // For now, we'll just log it
        console.log('Action sent to main window:', action);
        
        // You could implement this by having the main process relay messages
        // between windows, or by using a shared state mechanism
    }
}

// Initialize floating timer when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new FloatingTimer();
});