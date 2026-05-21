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
        this.infiniteLoopMode = false;
        
        // Consolidated interval management
        this.activeIntervals = [];
        this.focusCheckInterval = null;
        this.autoSaveInterval = null;
        
        this.settings = {
            notificationsEnabled: true,
            soundAlertsEnabled: true,
            alwaysOnTopEnabled: true
        };
        
        this.initializeElements();
        this.loadState();
        this.bindEvents();
        this.updateDisplay();
        this.setupVisibilityDetection();
        this.startAutoSave();
        this.requestNotificationPermission();
    }
    
    clearAllIntervals() {
        // CRITICAL FIX: Force clear ALL possible intervals
        console.debug('Clearing all intervals - preventing timer acceleration bug');
        
        // Clear main timer
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        
        // Clear focus management intervals
        if (this.focusCheckInterval) {
            clearInterval(this.focusCheckInterval);
            this.focusCheckInterval = null;
        }
        
        // Clear auto-save interval
        if (this.autoSaveInterval) {
            clearInterval(this.autoSaveInterval);
            this.autoSaveInterval = null;
        }
        
        // Clear any tracked intervals
        this.activeIntervals.forEach(id => clearInterval(id));
        this.activeIntervals = [];
        
        // Reset running state to prevent stale timer state
        this.isRunning = false;
    }
    
    addInterval(intervalId) {
        this.activeIntervals.push(intervalId);
        return intervalId;
    }
    
    startAutoSave() {
        if (this.autoSaveInterval) {
            clearInterval(this.autoSaveInterval);
        }
        this.autoSaveInterval = setInterval(() => this.saveState(), 5000);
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
        this.alwaysOnTopCheckbox = document.getElementById('always-on-top');
        this.customizeIntervalsBtn = document.getElementById('customize-intervals');
        this.intervalsModal = document.getElementById('intervals-modal');
        this.infiniteLoopCheckbox = document.getElementById('infinite-loop');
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
        
        this.alwaysOnTopCheckbox.addEventListener('change', (e) => {
            this.settings.alwaysOnTopEnabled = e.target.checked;
            if (!e.target.checked) {
                // Stop focus enforcement when disabled
                this.stopFocusEnforcement();
            } else if (this.isFloatingMode && this.floatingWindow && !this.floatingWindow.closed) {
                // Re-enable focus enforcement
                this.startFocusEnforcement();
            }
            this.saveState();
        });
        
        this.customizeIntervalsBtn.addEventListener('click', () => this.showIntervalsModal());
        
        if (this.infiniteLoopCheckbox) {
            this.infiniteLoopCheckbox.addEventListener('change', (e) => {
                this.infiniteLoopMode = e.target.checked;
                this.saveState();
            });
        }
        
        this.setupFloatingWidgetDrag();
        this.setupFloatingWidgetResize();
        this.setupDownloadSection();
        
        window.addEventListener('beforeunload', () => this.clearAllIntervals());
    }
    
    startFocusEnforcement() {
        this.stopFocusEnforcement();
        if (this.settings.alwaysOnTopEnabled && this.isFloatingMode && this.floatingWindow && !this.floatingWindow.closed) {
            // CRITICAL FIX: Debounced focus management to prevent rapid refocus loops
            let lastFocusTime = 0;
            this.focusCheckInterval = setInterval(() => {
                if (this.floatingWindow && !this.floatingWindow.closed && this.isFloatingMode) {
                    const now = Date.now();
                    if (now - lastFocusTime > 3000) { // 3-second debounce
                        this.enforceAlwaysOnTop();
                        lastFocusTime = now;
                    }
                }
            }, 5000); // Reduced frequency to every 5 seconds
        }
    }
    
    stopFocusEnforcement() {
        if (this.focusCheckInterval) {
            clearInterval(this.focusCheckInterval);
            this.focusCheckInterval = null;
        }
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
        
        // Handle window close/beforeunload - cleanup is now handled centrally
    }
    
    switchToFloatingMode() {
        if (!this.isFloatingMode) {
            this.isFloatingMode = true;
            
            // Try to reuse existing window first
            if (this.floatingWindow && !this.floatingWindow.closed) {
                console.log('Reusing existing floating window');
                this.floatingWindow.focus();
                this.enforceAlwaysOnTop();
            } else {
                this.createFloatingWindow();
                console.log('Created new floating window');
            }
        }
    }
    
    switchToInPageMode() {
        if (this.isFloatingMode) {
            this.isFloatingMode = false;
            // Keep the floating window open - don't close it
            // User must manually close it if they want it gone
            console.log('Switched to in-page mode - floating window remains open');
        }
    }
    
    createFloatingWindow() {
        if (this.floatingWindow && !this.floatingWindow.closed) {
            this.floatingWindow.focus();
            return;
        }
        
        // Feature detection for popup support
        if (!this.isPopupSupported()) {
            console.warn('Popup windows not supported in this browser/environment');
            this.showInlineWarning();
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
            alwaysOnTop=yes,
            topmost=yes,
            stay-in-front=yes,
            dependent=yes,
            location=no,
            z-lock=yes
        `.replace(/\s+/g, '');
        
        try {
            this.floatingWindow = window.open('', 'floatingTimer', features);
            
            if (this.floatingWindow && this.floatingWindow !== window) {
                this.setupFloatingWindowContent();
                
                // Start focus enforcement with new consolidated method
                this.startFocusEnforcement();
                
                // Handle window close
                this.floatingWindow.addEventListener('beforeunload', () => {
                    this.isFloatingMode = false;
                    this.floatingWindow = null;
                    this.stopFocusEnforcement();
                });
                
            } else {
                console.warn('Popup blocked or failed to create');
                this.showInlineWarning();
                this.isFloatingMode = false;
            }
        } catch (error) {
            console.error('Error creating popup window:', error);
            this.showInlineWarning();
            this.isFloatingMode = false;
        }
    }
    
    enforceAlwaysOnTop() {
        if (!this.floatingWindow || this.floatingWindow.closed || !this.settings.alwaysOnTopEnabled) return;
        
        try {
            // Simple, reliable focus strategy
            this.floatingWindow.focus();
            
        } catch (e) {
            // Silently ignore focus errors
            console.debug('Focus enforcement error:', e);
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
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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
                        border: 1px solid rgba(255, 255, 255, 0.2);
                        box-shadow: 0 8px 32px rgba(102, 126, 234, 0.3);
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
                        background: rgba(255, 255, 255, 0.2);
                        color: white;
                        cursor: pointer;
                        font-size: 0.7rem;
                        transition: all 0.2s ease;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        backdrop-filter: blur(10px);
                        border: 1px solid rgba(255, 255, 255, 0.3);
                    }
                    .btn:hover {
                        background: rgba(255, 255, 255, 0.35);
                        transform: scale(1.1);
                        box-shadow: 0 2px 8px rgba(255, 255, 255, 0.2);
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
        
        // Add self-focus message listener
        this.floatingWindow.addEventListener('message', (event) => {
            if (event.data === 'focus') {
                this.floatingWindow.focus();
            }
        });
        
        // CRITICAL FIX: Remove aggressive blur handler to prevent timer multiplication
        // Focus management is now handled by centralized startFocusEnforcement()
        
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
        // CRITICAL FIX: Ensure no duplicate timers
        console.debug('🚀 Starting timer - clearing any existing timers first');
        this.pauseTimer();
        
        this.isRunning = true;
        this.intervalId = setInterval(() => {
            this.timeRemaining--;
            this.updateDisplay();
            
            if (this.timeRemaining <= 0) {
                this.completeInterval();
            }
        }, 1000);
        
        console.debug('✅ Timer started with intervalId:', this.intervalId);
        this.updateControls();
    }
    
    pauseTimer() {
        console.debug('⏸️ Pausing timer, intervalId:', this.intervalId);
        this.isRunning = false;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            console.debug('✅ Timer cleared successfully');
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
        this.showNotification();
        this.playSound();
        this.nextInterval();
        this.startTimer();
    }
    
    nextInterval() {
        if (this.infiniteLoopMode && this.intervals.length === 1) {
            // In infinite loop mode with single interval, just restart same interval
            this.timeRemaining = this.intervals[this.currentIntervalIndex].duration;
        } else {
            this.currentIntervalIndex = (this.currentIntervalIndex + 1) % this.intervals.length;
            this.timeRemaining = this.intervals[this.currentIntervalIndex].duration;
        }
        this.updateDisplay();
        this.updateIntervalsList();
    }
    
    updateDisplay() {
        const minutes = Math.floor(this.timeRemaining / 60);
        const seconds = this.timeRemaining % 60;
        const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        this.timeDisplay.textContent = timeString;
        this.currentSessionElement.textContent = this.intervals[this.currentIntervalIndex].name;
        this.sessionProgressElement.textContent = `${this.currentIntervalIndex + 1} of ${this.intervals.length}`;
        
        // Update floating window if it exists
        if (this.isFloatingMode) {
            this.updateFloatingWindow();
        }
        
        // Update global widget if visible
        this.updateGlobalWidget();
        
        document.title = `${timeString} - ${this.intervals[this.currentIntervalIndex].name}`;
    }

    updateGlobalWidget() {
        // Update the floating widget if it exists
        const widget = document.getElementById('floating-widget');
        if (widget && !widget.classList.contains('hidden')) {
            const widgetTime = document.getElementById('widget-time');
            const widgetSession = document.getElementById('widget-session-name');
            const widgetProgress = document.getElementById('widget-progress');

            if (widgetTime) {
                const minutes = Math.floor(this.timeRemaining / 60);
                const seconds = this.timeRemaining % 60;
                widgetTime.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }

            if (widgetSession) {
                widgetSession.textContent = this.intervals[this.currentIntervalIndex].name;
            }

            if (widgetProgress) {
                const totalTime = this.intervals[this.currentIntervalIndex].duration;
                const progress = ((totalTime - this.timeRemaining) / totalTime) * 100;
                widgetProgress.style.width = `${progress}%`;
            }
        }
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
        
        // Preserve existing input values before clearing
        const existingValues = {};
        const existingInputs = editor.querySelectorAll('input');
        existingInputs.forEach(input => {
            const key = `${input.dataset.index}-${input.dataset.field}`;
            existingValues[key] = input.value;
        });
        
        editor.innerHTML = '';
        
        this.intervals.forEach((interval, index) => {
            const intervalDiv = document.createElement('div');
            intervalDiv.className = 'interval-editor';
            
            // Use preserved values if available, otherwise use interval data
            const nameValue = existingValues[`${index}-name`] || interval.name;
            const durationValue = existingValues[`${index}-duration`] || Math.floor(interval.duration / 60);
            
            intervalDiv.innerHTML = `
                <div class="interval-row">
                    <input type="text" value="${nameValue}" data-index="${index}" data-field="name" placeholder="Interval name">
                    <input type="number" value="${durationValue}" data-index="${index}" data-field="duration" min="1" max="120">
                    <span>minutes</span>
                    <button class="btn primary small remove-btn" onclick="timer.removeInterval(${index})">Remove</button>
                </div>
            `;
            editor.appendChild(intervalDiv);
        });
        
        const addButton = document.createElement('button');
        addButton.className = 'btn secondary add-interval-btn';
        addButton.textContent = 'Add Interval';
        addButton.onclick = () => this.addNewInterval();
        editor.appendChild(addButton);
        
        const saveBtn = document.getElementById('save-intervals');
        const cancelBtn = document.getElementById('cancel-intervals');
        
        saveBtn.onclick = () => this.saveIntervals();
        cancelBtn.onclick = () => this.intervalsModal.classList.add('hidden');
    }
    
    addNewInterval() {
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
        
        // Don't reset current interval unless the current one was deleted
        if (this.currentIntervalIndex >= this.intervals.length) {
            this.currentIntervalIndex = 0;
            this.timeRemaining = this.intervals[0].duration;
        }
        // If timer is not running, update time remaining for current interval
        else if (!this.isRunning) {
            this.timeRemaining = this.intervals[this.currentIntervalIndex].duration;
        }
        // If timer is running, keep current timeRemaining as is
        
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
            settings: this.settings,
            infiniteLoopMode: this.infiniteLoopMode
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
            this.infiniteLoopMode = state.infiniteLoopMode || false;
            
            this.notificationsCheckbox.checked = this.settings.notificationsEnabled;
            this.soundAlertsCheckbox.checked = this.settings.soundAlertsEnabled;
            this.alwaysOnTopCheckbox.checked = this.settings.alwaysOnTopEnabled;
            if (this.infiniteLoopCheckbox) {
                this.infiniteLoopCheckbox.checked = this.infiniteLoopMode;
            }
        }
        this.updateIntervalsList();
    }
    
    isPopupSupported() {
        // Check if window.open is available and not blocked
        try {
            if (typeof window.open !== 'function') return false;
            
            // Try to detect if we're in an environment that blocks popups
            if (window.navigator && window.navigator.userAgent) {
                const userAgent = window.navigator.userAgent.toLowerCase();
                // Some basic checks for environments that commonly block popups
                if (userAgent.includes('mobile') && userAgent.includes('safari') && !userAgent.includes('chrome')) {
                    return false; // iOS Safari in some modes
                }
            }
            
            return true;
        } catch (e) {
            return false;
        }
    }
    
    setupDownloadSection() {
        const downloadBtn = document.getElementById('download-app');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleDownload();
            });
        }
    }
    
    handleDownload() {
        // Start direct download immediately
        this.startDirectDownload();
        
        // Then show the modal with options and information
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 650px;">
                <h2 style="color: #2c3e50; margin-bottom: 1rem; text-align: center;">
                    🎉 Download Started!
                </h2>
                
                <div style="background: #e8f5e8; padding: 1.5rem; border-radius: 10px; margin-bottom: 1.5rem; border-left: 4px solid #27ae60;">
                    <h3 style="color: #27ae60; margin-bottom: 1rem;">📱 Your download should begin shortly</h3>
                    <p style="color: #2c3e50; line-height: 1.6; margin-bottom: 1rem;">
                        <strong>FloatingTimer-1.0.0.dmg</strong> (92MB) is downloading...
                    </p>
                    <div style="background: #f8f9fa; padding: 1rem; border-radius: 8px;">
                        <strong>Installation:</strong> Open the .dmg file and drag the app to your Applications folder
                    </div>
                </div>
                
                <div style="background: #f8f9fa; padding: 1.5rem; border-radius: 10px; margin-bottom: 1.5rem;">
                    <h3 style="color: #e74c3c; margin-bottom: 1rem;">✨ Why the Native App?</h3>
                    <ul style="color: #2c3e50; line-height: 1.6; margin-left: 1rem;">
                        <li><strong>True Always-On-Top:</strong> Stays above ALL apps (VS Code, Cursor, etc.)</li>
                        <li><strong>Desktop Spaces:</strong> Visible across all macOS desktop spaces</li>
                        <li><strong>Better Performance:</strong> Native app runs smoother than browser version</li>
                        <li><strong>No Browser Needed:</strong> Works completely independently</li>
                    </ul>
                </div>
                
                <details style="margin-bottom: 1.5rem;">
                    <summary style="cursor: pointer; color: #667eea; font-weight: 600; margin-bottom: 1rem;">
                        🛠️ Alternative: Build from Source
                    </summary>
                    <div style="background: #fff3cd; padding: 1.5rem; border-radius: 10px; border-left: 4px solid #ffc107;">
                        <p style="color: #856404; margin-bottom: 1rem;">If you prefer to build from source:</p>
                        <div style="background: #2c3e50; color: #ecf0f1; padding: 1rem; border-radius: 5px; font-family: monospace; font-size: 0.9rem;">
                            git clone https://github.com/zelusottomayor/floating-timer<br>
                            cd floating-timer/electron-app<br>
                            ./install.sh<br>
                            npm run build-mac
                        </div>
                    </div>
                </details>
                
                <div class="modal-actions">
                    <button class="btn secondary" onclick="this.closest('.modal').remove()">
                        Close
                    </button>
                    <button class="btn primary" onclick="this.startDirectDownload(); this.textContent='Downloaded!';" style="min-width: 150px;">
                        Download Again
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Remove modal when clicking outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }
    
    startDirectDownload() {
        // Create a temporary link to trigger download
        const link = document.createElement('a');
        link.href = '/downloads/FloatingTimer-1.0.0.dmg';
        link.download = 'FloatingTimer-1.0.0.dmg';
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Optional: Track download analytics
        if (typeof gtag !== 'undefined') {
            gtag('event', 'download', {
                event_category: 'app',
                event_label: 'macOS_app',
                value: 1
            });
        }
    }
    
    showInlineWarning() {
        // Create a temporary warning message
        const warning = document.createElement('div');
        warning.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #ff6b6b;
            color: white;
            padding: 12px 16px;
            border-radius: 8px;
            font-size: 14px;
            z-index: 10000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideIn 0.3s ease;
        `;
        warning.textContent = 'Popup blocked - enable popups for always-on-top timer';
        
        // Add animation keyframes if not already present
        if (!document.getElementById('popup-warning-styles')) {
            const style = document.createElement('style');
            style.id = 'popup-warning-styles';
            style.textContent = `
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(warning);
        
        // Remove warning after 5 seconds
        setTimeout(() => {
            if (warning.parentNode) {
                warning.style.animation = 'slideIn 0.3s ease reverse';
                setTimeout(() => warning.remove(), 300);
            }
        }, 5000);
    }
}

// Initialize timer when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.timer = new FocusTimer();
});
