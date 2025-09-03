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
        this.focusIntervalId = null;
        this.ultraFocusIntervalId = null;
        this.popupCheckIntervalId = null;
        this.infiniteLoopMode = false;
        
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
        this.setupPopupMonitoring();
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
                if (this.focusIntervalId) {
                    clearInterval(this.focusIntervalId);
                    this.focusIntervalId = null;
                }
                if (this.ultraFocusIntervalId) {
                    clearInterval(this.ultraFocusIntervalId);
                    this.ultraFocusIntervalId = null;
                }
            } else if (this.isFloatingMode && this.floatingWindow && !this.floatingWindow.closed) {
                // Re-enable focus enforcement
                this.focusIntervalId = setInterval(() => {
                    if (this.floatingWindow && !this.floatingWindow.closed && this.isFloatingMode) {
                        this.enforceAlwaysOnTop();
                    }
                }, 200);
                this.ultraFocusIntervalId = setInterval(() => {
                    if (this.floatingWindow && !this.floatingWindow.closed && this.isFloatingMode && this.settings.alwaysOnTopEnabled) {
                        this.ultraAggressiveFocus();
                    }
                }, 50);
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
            if (this.focusIntervalId) {
                clearInterval(this.focusIntervalId);
            }
            if (this.ultraFocusIntervalId) {
                clearInterval(this.ultraFocusIntervalId);
            }
            if (this.popupCheckIntervalId) {
                clearInterval(this.popupCheckIntervalId);
            }
            if (this.floatingWindow && !this.floatingWindow.closed) {
                this.floatingWindow.close();
            }
        });
    }
    
    setupPopupMonitoring() {
        // Check popup state every few seconds and resurrect if needed
        this.popupCheckIntervalId = setInterval(() => {
            if (this.isFloatingMode && this.settings.alwaysOnTopEnabled) {
                if (!this.floatingWindow || this.floatingWindow.closed) {
                    console.log('Popup was closed, resurrecting...');
                    this.createFloatingWindow();
                }
            }
        }, 3000);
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
                
                // Ultra-aggressive always-on-top management
                this.focusIntervalId = setInterval(() => {
                    if (this.floatingWindow && !this.floatingWindow.closed && this.isFloatingMode) {
                        this.enforceAlwaysOnTop();
                    }
                }, 200); // Much more frequent
                
                // Additional ultra-aggressive focus strategy
                this.ultraFocusIntervalId = setInterval(() => {
                    if (this.floatingWindow && !this.floatingWindow.closed && this.isFloatingMode && this.settings.alwaysOnTopEnabled) {
                        this.ultraAggressiveFocus();
                    }
                }, 50); // Very frequent micro-adjustments
                
                // Handle window close
                this.floatingWindow.addEventListener('beforeunload', () => {
                    this.isFloatingMode = false;
                    this.floatingWindow = null;
                    if (this.focusIntervalId) {
                        clearInterval(this.focusIntervalId);
                        this.focusIntervalId = null;
                    }
                    if (this.ultraFocusIntervalId) {
                        clearInterval(this.ultraFocusIntervalId);
                        this.ultraFocusIntervalId = null;
                    }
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
            // Strategy 1: Basic focus
            this.floatingWindow.focus();
            
            // Strategy 2: Move window slightly to trigger OS attention
            if (this.floatingWindow.moveBy) {
                this.floatingWindow.moveBy(0, 0);
            }
            
            // Strategy 3: Resize trick to force repainting and focus
            if (Math.random() < 0.1 && this.floatingWindow.resizeTo && this.floatingWindow.outerWidth) { 
                const currentWidth = this.floatingWindow.outerWidth;
                const currentHeight = this.floatingWindow.outerHeight;
                if (currentWidth > 0 && currentHeight > 0) {
                    this.floatingWindow.resizeTo(currentWidth + 1, currentHeight);
                    setTimeout(() => {
                        if (this.floatingWindow && !this.floatingWindow.closed) {
                            this.floatingWindow.resizeTo(currentWidth, currentHeight);
                        }
                    }, 50);
                }
            }
            
            // Strategy 4: Bring to front using multiple methods
            if (this.floatingWindow.blur && this.floatingWindow.focus) {
                this.floatingWindow.blur();
                this.floatingWindow.focus();
            }
            
            // Strategy 5: Use requestAnimationFrame for smoother operation
            requestAnimationFrame(() => {
                if (this.floatingWindow && !this.floatingWindow.closed) {
                    this.floatingWindow.focus();
                }
            });
            
        } catch (e) {
            // Silently ignore focus errors but log for debugging
            console.debug('Focus enforcement error:', e);
        }
    }
    
    ultraAggressiveFocus() {
        if (!this.floatingWindow || this.floatingWindow.closed || !this.settings.alwaysOnTopEnabled) return;
        
        try {
            // Strategy 1: Rapid-fire focus attempts
            this.floatingWindow.focus();
            
            // Strategy 2: Force focus through multiple requestAnimationFrame cycles
            let focusCount = 0;
            const rapidFocus = () => {
                if (focusCount < 3 && this.floatingWindow && !this.floatingWindow.closed) {
                    this.floatingWindow.focus();
                    focusCount++;
                    requestAnimationFrame(rapidFocus);
                }
            };
            requestAnimationFrame(rapidFocus);
            
            // Strategy 3: Micro window movements to trigger OS attention
            if (Math.random() < 0.3 && this.floatingWindow.moveBy) {
                const movements = [
                    [1, 0], [-1, 0], [0, 1], [0, -1]
                ];
                const movement = movements[Math.floor(Math.random() * movements.length)];
                this.floatingWindow.moveBy(movement[0], movement[1]);
                setTimeout(() => {
                    if (this.floatingWindow && !this.floatingWindow.closed) {
                        this.floatingWindow.moveBy(-movement[0], -movement[1]);
                    }
                }, 20);
            }
            
            // Strategy 4: Use window.postMessage for self-focus trigger
            if (this.floatingWindow.postMessage) {
                this.floatingWindow.postMessage('focus', '*');
            }
            
            // Strategy 5: Aggressive z-index manipulation via document title changes
            if (this.floatingWindow.document && this.floatingWindow.document.title) {
                const currentTitle = this.floatingWindow.document.title;
                this.floatingWindow.document.title = currentTitle + ' ';
                setTimeout(() => {
                    if (this.floatingWindow && !this.floatingWindow.closed && this.floatingWindow.document) {
                        this.floatingWindow.document.title = currentTitle;
                    }
                }, 10);
            }
            
            // Strategy 6: Silent audio trigger to gain OS attention (very occasionally)
            if (Math.random() < 0.05) { // Only 5% of the time to avoid annoyance
                try {
                    const AudioContext = this.floatingWindow.AudioContext || this.floatingWindow.webkitAudioContext;
                    if (AudioContext) {
                        const audioContext = new AudioContext();
                        const oscillator = audioContext.createOscillator();
                        const gainNode = audioContext.createGain();
                        
                        oscillator.connect(gainNode);
                        gainNode.connect(audioContext.destination);
                        
                        // Completely silent but triggers audio system
                        gainNode.gain.setValueAtTime(0.0001, audioContext.currentTime);
                        oscillator.frequency.setValueAtTime(20, audioContext.currentTime); // Very low frequency
                        
                        oscillator.start(audioContext.currentTime);
                        oscillator.stop(audioContext.currentTime + 0.01); // Very brief
                    }
                } catch (audioError) {
                    // Ignore audio errors
                }
            }
            
        } catch (e) {
            // Silently ignore ultra-aggressive focus errors
            console.debug('Ultra-aggressive focus error:', e);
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
        
        // Ultra-aggressive visibility change detection
        if (doc.addEventListener) {
            doc.addEventListener('visibilitychange', () => {
                if (doc.visibilityState === 'hidden' && this.settings.alwaysOnTopEnabled) {
                    // Popup lost focus - ultra-aggressive recovery
                    setTimeout(() => {
                        for (let i = 0; i < 5; i++) {
                            setTimeout(() => {
                                if (this.floatingWindow && !this.floatingWindow.closed) {
                                    this.floatingWindow.focus();
                                }
                            }, i * 10);
                        }
                    }, 100);
                }
            });
            
            // Focus/blur events for additional aggressive behavior
            this.floatingWindow.addEventListener('blur', () => {
                if (this.settings.alwaysOnTopEnabled) {
                    setTimeout(() => {
                        if (this.floatingWindow && !this.floatingWindow.closed) {
                            this.floatingWindow.focus();
                        }
                    }, 50);
                }
            });
        }
        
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
        // Create a modal explaining the download process
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <h2 style="color: #2c3e50; margin-bottom: 1.5rem; text-align: center;">
                    📱 Download Native macOS App
                </h2>
                
                <div style="background: #f8f9fa; padding: 1.5rem; border-radius: 10px; margin-bottom: 1.5rem;">
                    <h3 style="color: #e74c3c; margin-bottom: 1rem;">🎯 Why Download the Native App?</h3>
                    <ul style="color: #2c3e50; line-height: 1.6; margin-left: 1rem;">
                        <li><strong>True Always-On-Top:</strong> Stays above ALL apps (Cursor, VSCode, etc.)</li>
                        <li><strong>Desktop Space Persistence:</strong> Visible across all macOS desktop spaces</li>
                        <li><strong>Better Performance:</strong> Native app runs smoother than web version</li>
                        <li><strong>No Browser Dependency:</strong> Works completely independently</li>
                    </ul>
                </div>
                
                <div style="background: #e8f5e8; padding: 1.5rem; border-radius: 10px; margin-bottom: 1.5rem; border-left: 4px solid #27ae60;">
                    <h3 style="color: #27ae60; margin-bottom: 1rem;">📥 How to Download & Install:</h3>
                    <ol style="color: #2c3e50; line-height: 1.8; margin-left: 1rem;">
                        <li>The app source code is in the <code>electron-app</code> folder of this project</li>
                        <li>Follow the instructions in the README to build the app</li>
                        <li>Run the built app and enjoy true always-on-top functionality!</li>
                    </ol>
                </div>
                
                <div style="background: #fff3cd; padding: 1.5rem; border-radius: 10px; margin-bottom: 2rem; border-left: 4px solid #ffc107;">
                    <h3 style="color: #856404; margin-bottom: 1rem;">⚡ Quick Start Commands:</h3>
                    <div style="background: #2c3e50; color: #ecf0f1; padding: 1rem; border-radius: 5px; font-family: monospace; font-size: 0.9rem;">
                        cd electron-app<br>
                        ./install.sh<br>
                        npm start  # Development mode<br>
                        npm run build-mac  # Build app
                    </div>
                </div>
                
                <div class="modal-actions">
                    <button class="btn secondary" onclick="this.closest('.modal').remove()">
                        Got It!
                    </button>
                    <button class="btn primary" onclick="window.open('https://github.com/your-username/floating-timer', '_blank'); this.closest('.modal').remove();">
                        View Documentation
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
