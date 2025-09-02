class FocusTimer {
    constructor() {
        this.intervals = [
            { name: 'Focus', duration: 25 * 60 },
            { name: 'Short Break', duration: 5 * 60 },
            { name: 'Focus', duration: 25 * 60 },
            { name: 'Long Break', duration: 15 * 60 }
        ];
        
        this.currentIntervalIndex = 0;
        this.timeRemaining = this.intervals[0].duration;
        this.isRunning = false;
        this.isFloatingMode = false;
        this.intervalId = null;
        this.floatingWindow = null;
        
        this.settings = {
            notificationsEnabled: true,
            soundAlertsEnabled: true
        };
        
        this.initializeElements();
        this.loadState();
        this.bindEvents();
        this.updateDisplay();
        this.setupVisibilityDetection();
        this.requestNotificationPermission();
    }
    
    initializeElements() {
        this.timeDisplay = document.getElementById('time-display');
        this.currentSessionElement = document.getElementById('current-session');
        this.sessionProgressElement = document.getElementById('session-progress');
        this.startPauseBtn = document.getElementById('start-pause-btn');
        this.skipBtn = document.getElementById('skip-btn');
        this.resetBtn = document.getElementById('reset-btn');
        this.intervalsList = document.getElementById('intervals-list');
        
        this.floatingWidget = document.getElementById('floating-widget');
        this.widgetTime = document.getElementById('widget-time');
        this.widgetSessionName = document.getElementById('widget-session-name');
        this.widgetProgress = document.getElementById('widget-progress');
        this.widgetPlayPause = document.getElementById('widget-play-pause');
        this.widgetSkip = document.getElementById('widget-skip');
        this.widgetReset = document.getElementById('widget-reset');
        
        this.mainUI = document.getElementById('main-ui');
        this.notificationsCheckbox = document.getElementById('notifications-enabled');
        this.soundAlertsCheckbox = document.getElementById('sound-alerts');
        this.customizeIntervalsBtn = document.getElementById('customize-intervals');
        this.intervalsModal = document.getElementById('intervals-modal');
    }
    
    bindEvents() {
        this.startPauseBtn.addEventListener('click', () => this.toggleTimer());
        this.skipBtn.addEventListener('click', () => this.skipInterval());
        this.resetBtn.addEventListener('click', () => this.resetTimer());
        
        this.widgetPlayPause.addEventListener('click', () => this.toggleTimer());
        this.widgetSkip.addEventListener('click', () => this.skipInterval());
        this.widgetReset.addEventListener('click', () => this.resetTimer());
        
        this.notificationsCheckbox.addEventListener('change', (e) => {
            this.settings.notificationsEnabled = e.target.checked;
            this.saveState();
        });
        
        this.soundAlertsCheckbox.addEventListener('change', (e) => {
            this.settings.soundAlertsEnabled = e.target.checked;
            this.saveState();
        });
        
        this.customizeIntervalsBtn.addEventListener('click', () => this.showIntervalsModal());
        
        this.setupFloatingWidgetDrag();
        this.setupFloatingWidgetResize();
        
        window.addEventListener('beforeunload', () => this.saveState());
        
        setInterval(() => this.saveState(), 5000);
    }
    
    setupVisibilityDetection() {
        // Tab switching and page visibility
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                this.switchToFloatingMode();
            } else if (document.visibilityState === 'visible') {
                this.switchToInPageMode();
            }
        });
        
        // Window focus/blur for switching to other apps
        window.addEventListener('blur', () => {
            setTimeout(() => {
                if (!document.hasFocus() || document.hidden) {
                    this.switchToFloatingMode();
                }
            }, 200);
        });
        
        window.addEventListener('focus', () => {
            if (document.visibilityState === 'visible') {
                this.switchToInPageMode();
            }
        });
        
        // Handle window close/beforeunload
        window.addEventListener('beforeunload', () => {
            if (this.floatingWindow && !this.floatingWindow.closed) {
                this.floatingWindow.close();
            }
        });
    }
    
    switchToFloatingMode() {
        if (!this.isFloatingMode) {
            this.isFloatingMode = true;
            this.createFloatingWindow();
            console.log('Switched to floating mode - popup window created');
        }
    }
    
    switchToInPageMode() {
        if (this.isFloatingMode) {
            this.isFloatingMode = false;
            if (this.floatingWindow && !this.floatingWindow.closed) {
                this.floatingWindow.close();
                this.floatingWindow = null;
            }
            console.log('Switched to in-page mode - popup window closed');
        }
    }
    
    createFloatingWindow() {
        if (this.floatingWindow && !this.floatingWindow.closed) {
            this.floatingWindow.focus();
            return;
        }
        
        const width = 280;
        const height = 120;
        const left = screen.width - width - 30;
        const top = 30;
        
        const features = `
            width=${width},
            height=${height},
            left=${left},
            top=${top},
            toolbar=no,
            menubar=no,
            scrollbars=no,
            resizable=yes,
            status=no,
            directories=no,
            copyhistory=no,
            alwaysRaised=yes,
            dependent=yes,
            location=no
        `.replace(/\s+/g, '');
        
        try {
            this.floatingWindow = window.open('', 'floatingTimer', features);
            
            if (this.floatingWindow) {
                this.setupFloatingWindowContent();
                
                // Keep the window on top more aggressively
                setInterval(() => {
                    if (this.floatingWindow && !this.floatingWindow.closed && this.isFloatingMode) {
                        try {
                            // Only bring to front when needed, not constantly
                            if (!this.floatingWindow.document.hasFocus()) {
                                this.floatingWindow.focus();
                            }
                        } catch (e) {
                            // Ignore focus errors
                        }
                    }
                }, 2000);
                
                // Handle window close
                this.floatingWindow.addEventListener('beforeunload', () => {
                    this.isFloatingMode = false;
                    this.floatingWindow = null;
                });
                
            } else {
                console.log('Popup blocked - no floating widget available');
                this.isFloatingMode = false;
            }
        } catch (error) {
            console.log('Could not create popup window:', error);
            this.isFloatingMode = false;
        }
    }
    
    setupFloatingWindowContent() {
        if (!this.floatingWindow) return;
        
        const doc = this.floatingWindow.document;
        doc.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Focus Timer</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body {
                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        background: rgba(30, 30, 30, 0.95);
                        backdrop-filter: blur(20px);
                        color: white;
                        padding: 12px;
                        height: 100vh;
                        display: flex;
                        flex-direction: column;
                        justify-content: center;
                        align-items: center;
                        overflow: hidden;
                        border-radius: 12px;
                        border: 1px solid rgba(255, 255, 255, 0.1);
                    }
                    .container {
                        text-align: center;
                        width: 100%;
                    }
                    .timer-display {
                        font-size: 1.8rem;
                        font-weight: 500;
                        margin-bottom: 4px;
                        font-family: 'SF Mono', Monaco, monospace;
                        letter-spacing: 0.5px;
                        color: #ffffff;
                    }
                    .session-name {
                        font-size: 0.75rem;
                        margin-bottom: 8px;
                        opacity: 0.7;
                        text-transform: uppercase;
                        letter-spacing: 1px;
                        font-weight: 500;
                    }
                    .controls {
                        display: flex;
                        gap: 4px;
                        justify-content: center;
                        margin-bottom: 8px;
                    }
                    .btn {
                        width: 24px;
                        height: 24px;
                        border: none;
                        border-radius: 50%;
                        background: rgba(255, 255, 255, 0.15);
                        color: white;
                        cursor: pointer;
                        font-size: 0.7rem;
                        transition: all 0.2s ease;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        backdrop-filter: blur(10px);
                    }
                    .btn:hover {
                        background: rgba(255, 255, 255, 0.25);
                        transform: scale(1.1);
                    }
                    .btn:active {
                        transform: scale(0.95);
                    }
                    .progress-bar {
                        width: 100%;
                        height: 2px;
                        background: rgba(255, 255, 255, 0.2);
                        border-radius: 1px;
                        overflow: hidden;
                    }
                    .progress-fill {
                        height: 100%;
                        background: linear-gradient(90deg, #667eea, #764ba2);
                        transition: width 0.3s ease;
                        width: 0%;
                        border-radius: 1px;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="timer-display" id="popup-time">25:00</div>
                    <div class="session-name" id="popup-session">Focus</div>
                    <div class="controls">
                        <button class="btn" id="popup-play-pause">▶</button>
                        <button class="btn" id="popup-skip">⏭</button>
                        <button class="btn" id="popup-reset">⏹</button>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" id="popup-progress"></div>
                    </div>
                </div>
            </body>
            </html>
        `);
        doc.close();
        
        // Bind events to popup buttons
        const playPauseBtn = doc.getElementById('popup-play-pause');
        const skipBtn = doc.getElementById('popup-skip');
        const resetBtn = doc.getElementById('popup-reset');
        
        playPauseBtn.onclick = () => this.toggleTimer();
        skipBtn.onclick = () => this.skipInterval();
        resetBtn.onclick = () => this.resetTimer();
        
        // Initial update
        this.updateFloatingWindow();
    }
    
    updateFloatingWindow() {
        if (!this.floatingWindow || this.floatingWindow.closed) return;
        
        const doc = this.floatingWindow.document;
        const timeElement = doc.getElementById('popup-time');
        const sessionElement = doc.getElementById('popup-session');
        const playPauseElement = doc.getElementById('popup-play-pause');
        const progressElement = doc.getElementById('popup-progress');
        
        if (timeElement && sessionElement && playPauseElement && progressElement) {
            const minutes = Math.floor(this.timeRemaining / 60);
            const seconds = this.timeRemaining % 60;
            const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            
            timeElement.textContent = timeString;
            sessionElement.textContent = this.intervals[this.currentIntervalIndex].name;
            playPauseElement.textContent = this.isRunning ? '⏸' : '▶';
            
            const progress = 1 - (this.timeRemaining / this.intervals[this.currentIntervalIndex].duration);
            progressElement.style.width = `${progress * 100}%`;
            
            // Update window title
            this.floatingWindow.document.title = `${timeString} - ${this.intervals[this.currentIntervalIndex].name}`;
        }
    }
    
    setupFloatingWidgetDrag() {
        let isDragging = false;
        let currentX;
        let currentY;
        let initialX;
        let initialY;
        let xOffset = 0;
        let yOffset = 0;
        
        this.floatingWidget.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('resize-handle') || 
                e.target.classList.contains('widget-btn')) {
                return;
            }
            
            initialX = e.clientX - xOffset;
            initialY = e.clientY - yOffset;
            
            if (e.target === this.floatingWidget || e.target.closest('.widget-header')) {
                isDragging = true;
                this.floatingWidget.style.cursor = 'grabbing';
            }
        });
        
        document.addEventListener('mousemove', (e) => {
            if (isDragging) {
                e.preventDefault();
                currentX = e.clientX - initialX;
                currentY = e.clientY - initialY;
                
                xOffset = currentX;
                yOffset = currentY;
                
                const maxX = window.innerWidth - this.floatingWidget.offsetWidth;
                const maxY = window.innerHeight - this.floatingWidget.offsetHeight;
                
                xOffset = Math.max(0, Math.min(maxX, xOffset));
                yOffset = Math.max(0, Math.min(maxY, yOffset));
                
                this.floatingWidget.style.transform = `translate(${xOffset}px, ${yOffset}px)`;
            }
        });
        
        document.addEventListener('mouseup', () => {
            isDragging = false;
            this.floatingWidget.style.cursor = 'move';
        });
    }
    
    setupFloatingWidgetResize() {
        const resizeHandle = this.floatingWidget.querySelector('.resize-handle');
        let isResizing = false;
        
        resizeHandle.addEventListener('mousedown', (e) => {
            isResizing = true;
            e.preventDefault();
            e.stopPropagation();
        });
        
        document.addEventListener('mousemove', (e) => {
            if (!isResizing) return;
            
            const rect = this.floatingWidget.getBoundingClientRect();
            const newWidth = e.clientX - rect.left;
            const newHeight = e.clientY - rect.top;
            
            if (newWidth >= 200) {
                this.floatingWidget.style.width = newWidth + 'px';
            }
            if (newHeight >= 80) {
                this.floatingWidget.style.height = newHeight + 'px';
            }
        });
        
        document.addEventListener('mouseup', () => {
            isResizing = false;
        });
    }
    
    toggleTimer() {
        if (this.isRunning) {
            this.pauseTimer();
        } else {
            this.startTimer();
        }
    }
    
    startTimer() {
        this.isRunning = true;
        this.intervalId = setInterval(() => {
            this.timeRemaining--;
            this.updateDisplay();
            
            if (this.timeRemaining <= 0) {
                this.completeInterval();
            }
        }, 1000);
        
        this.updateControls();
    }
    
    pauseTimer() {
        this.isRunning = false;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this.updateControls();
    }
    
    resetTimer() {
        this.pauseTimer();
        this.currentIntervalIndex = 0;
        this.timeRemaining = this.intervals[0].duration;
        this.updateDisplay();
        this.updateIntervalsList();
    }
    
    skipInterval() {
        this.pauseTimer();
        this.nextInterval();
    }
    
    completeInterval() {
        this.pauseTimer();
        this.showNotification();
        this.playSound();
        this.nextInterval();
    }
    
    nextInterval() {
        this.currentIntervalIndex = (this.currentIntervalIndex + 1) % this.intervals.length;
        this.timeRemaining = this.intervals[this.currentIntervalIndex].duration;
        this.updateDisplay();
        this.updateIntervalsList();
    }
    
    updateDisplay() {
        const minutes = Math.floor(this.timeRemaining / 60);
        const seconds = this.timeRemaining % 60;
        const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        // Always update main UI
        this.timeDisplay.textContent = timeString;
        this.currentSessionElement.textContent = this.intervals[this.currentIntervalIndex].name;
        this.sessionProgressElement.textContent = `${this.currentIntervalIndex + 1} of ${this.intervals.length}`;
        
        // Update floating window if it exists
        if (this.isFloatingMode) {
            this.updateFloatingWindow();
        }
        
        document.title = `${timeString} - ${this.intervals[this.currentIntervalIndex].name}`;
    }
    
    updateControls() {
        const buttonText = this.isRunning ? 'Pause' : 'Start';
        const widgetSymbol = this.isRunning ? '⏸' : '▶';
        
        this.startPauseBtn.textContent = buttonText;
        this.widgetPlayPause.textContent = widgetSymbol;
    }
    
    updateIntervalsList() {
        this.intervalsList.innerHTML = '';
        this.intervals.forEach((interval, index) => {
            const li = document.createElement('li');
            li.textContent = `${interval.name} - ${Math.floor(interval.duration / 60)}:${(interval.duration % 60).toString().padStart(2, '0')}`;
            
            if (index === this.currentIntervalIndex) {
                li.classList.add('active');
            }
            
            this.intervalsList.appendChild(li);
        });
    }
    
    showNotification() {
        if (!this.settings.notificationsEnabled || !('Notification' in window)) {
            return;
        }
        
        if (Notification.permission === 'granted') {
            const notification = new Notification('Focus Timer', {
                body: `${this.intervals[this.currentIntervalIndex].name} session completed!`,
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23e74c3c"><circle cx="12" cy="12" r="10"/></svg>',
                tag: 'focus-timer'
            });
            
            setTimeout(() => notification.close(), 5000);
        }
    }
    
    playSound() {
        if (!this.settings.soundAlertsEnabled) return;
        
        const audioContext = new (window.AudioContext || window.webkitAudioContext || null)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.2);
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
    }
    
    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }
    
    showIntervalsModal() {
        this.intervalsModal.classList.remove('hidden');
        this.renderIntervalsEditor();
    }
    
    renderIntervalsEditor() {
        const editor = document.getElementById('intervals-editor');
        editor.innerHTML = '';
        
        this.intervals.forEach((interval, index) => {
            const intervalDiv = document.createElement('div');
            intervalDiv.className = 'interval-editor';
            intervalDiv.innerHTML = `
                <div class="interval-row">
                    <input type="text" value="${interval.name}" data-index="${index}" data-field="name">
                    <input type="number" value="${Math.floor(interval.duration / 60)}" data-index="${index}" data-field="duration" min="1" max="120">
                    <span>minutes</span>
                    <button class="btn secondary small" onclick="timer.removeInterval(${index})">Remove</button>
                </div>
            `;
            editor.appendChild(intervalDiv);
        });
        
        const addButton = document.createElement('button');
        addButton.className = 'btn secondary';
        addButton.textContent = 'Add Interval';
        addButton.onclick = () => this.addInterval();
        editor.appendChild(addButton);
        
        const saveBtn = document.getElementById('save-intervals');
        const cancelBtn = document.getElementById('cancel-intervals');
        
        saveBtn.onclick = () => this.saveIntervals();
        cancelBtn.onclick = () => this.intervalsModal.classList.add('hidden');
    }
    
    addInterval() {
        this.intervals.push({ name: 'New Interval', duration: 25 * 60 });
        this.renderIntervalsEditor();
    }
    
    removeInterval(index) {
        if (this.intervals.length > 1) {
            this.intervals.splice(index, 1);
            this.renderIntervalsEditor();
        }
    }
    
    saveIntervals() {
        const inputs = this.intervalsModal.querySelectorAll('input');
        inputs.forEach(input => {
            const index = parseInt(input.dataset.index);
            const field = input.dataset.field;
            
            if (field === 'name') {
                this.intervals[index].name = input.value;
            } else if (field === 'duration') {
                this.intervals[index].duration = parseInt(input.value) * 60;
            }
        });
        
        this.currentIntervalIndex = 0;
        this.timeRemaining = this.intervals[0].duration;
        this.updateDisplay();
        this.updateIntervalsList();
        this.saveState();
        this.intervalsModal.classList.add('hidden');
    }
    
    saveState() {
        const state = {
            intervals: this.intervals,
            currentIntervalIndex: this.currentIntervalIndex,
            timeRemaining: this.timeRemaining,
            settings: this.settings
        };
        localStorage.setItem('focusTimerState', JSON.stringify(state));
    }
    
    loadState() {
        const savedState = localStorage.getItem('focusTimerState');
        if (savedState) {
            const state = JSON.parse(savedState);
            this.intervals = state.intervals || this.intervals;
            this.currentIntervalIndex = state.currentIntervalIndex || 0;
            this.timeRemaining = state.timeRemaining || this.intervals[0].duration;
            this.settings = { ...this.settings, ...state.settings };
            
            this.notificationsCheckbox.checked = this.settings.notificationsEnabled;
            this.soundAlertsCheckbox.checked = this.settings.soundAlertsEnabled;
        }
        this.updateIntervalsList();
    }
}

// Initialize timer when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.timer = new FocusTimer();
});
