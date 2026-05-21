class ElectronFocusTimer {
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
        this.intervalId = null;
        this.infiniteLoopMode = false;
        
        // Consolidated interval management
        this.activeIntervals = [];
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
        this.startAutoSave();
        this.requestNotificationPermission();
    }
    
    clearAllIntervals() {
        console.debug('🧹 [Electron] Clearing all intervals - preventing timer acceleration bug');
        
        // Clear main timer
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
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
        this.floatingBtn = document.getElementById('floating-btn');
        this.intervalsList = document.getElementById('intervals-list');
        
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
        this.floatingBtn.addEventListener('click', () => this.createFloatingWindow());
        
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
            this.saveState();
        });
        
        this.customizeIntervalsBtn.addEventListener('click', () => this.showIntervalsModal());
        
        if (this.infiniteLoopCheckbox) {
            this.infiniteLoopCheckbox.addEventListener('change', (e) => {
                this.infiniteLoopMode = e.target.checked;
                this.saveState();
            });
        }
        
        window.addEventListener('beforeunload', () => this.clearAllIntervals());
        
        // Listen for timer actions from floating window
        if (window.electronAPI) {
            window.electronAPI.onTimerAction((action) => {
                switch (action) {
                    case 'toggle':
                        this.toggleTimer();
                        break;
                    case 'skip':
                        this.skipInterval();
                        break;
                    case 'reset':
                        this.resetTimer();
                        break;
                }
            });
        }
    }
    
    async createFloatingWindow() {
        if (window.electronAPI) {
            await window.electronAPI.createFloatingWindow();
        }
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
        console.debug('🚀 [Electron] Starting timer - clearing any existing timers first');
        this.pauseTimer();
        
        this.isRunning = true;
        this.intervalId = setInterval(() => {
            this.timeRemaining--;
            this.updateDisplay();
            this.updateFloatingWindow();
            
            if (this.timeRemaining <= 0) {
                this.completeInterval();
            }
        }, 1000);
        
        console.debug('✅ [Electron] Timer started with intervalId:', this.intervalId);
        this.updateControls();
    }
    
    pauseTimer() {
        console.debug('⏸️ [Electron] Pausing timer, intervalId:', this.intervalId);
        this.isRunning = false;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            console.debug('✅ [Electron] Timer cleared successfully');
        }
        this.updateControls();
    }
    
    resetTimer() {
        this.pauseTimer();
        this.currentIntervalIndex = 0;
        this.timeRemaining = this.intervals[0].duration;
        this.updateDisplay();
        this.updateIntervalsList();
        this.updateFloatingWindow();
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
            this.timeRemaining = this.intervals[this.currentIntervalIndex].duration;
        } else {
            this.currentIntervalIndex = (this.currentIntervalIndex + 1) % this.intervals.length;
            this.timeRemaining = this.intervals[this.currentIntervalIndex].duration;
        }
        this.updateDisplay();
        this.updateIntervalsList();
        this.updateFloatingWindow();
    }
    
    updateDisplay() {
        const minutes = Math.floor(this.timeRemaining / 60);
        const seconds = this.timeRemaining % 60;
        const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        this.timeDisplay.textContent = timeString;
        this.currentSessionElement.textContent = this.intervals[this.currentIntervalIndex].name;
        this.sessionProgressElement.textContent = `${this.currentIntervalIndex + 1} of ${this.intervals.length}`;
        
        document.title = `${timeString} - ${this.intervals[this.currentIntervalIndex].name}`;
    }
    
    updateControls() {
        const buttonText = this.isRunning ? 'Pause' : 'Start';
        this.startPauseBtn.textContent = buttonText;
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
    
    async updateFloatingWindow() {
        if (window.electronAPI) {
            const data = {
                timeRemaining: this.timeRemaining,
                sessionName: this.intervals[this.currentIntervalIndex].name,
                isRunning: this.isRunning,
                progress: 1 - (this.timeRemaining / this.intervals[this.currentIntervalIndex].duration)
            };
            
            await window.electronAPI.updateFloatingTimer(data);
        }
    }
    
    showNotification() {
        if (!this.settings.notificationsEnabled) return;
        
        if ('Notification' in window && Notification.permission === 'granted') {
            const notification = new Notification('Focus Timer', {
                body: `${this.intervals[this.currentIntervalIndex].name} session completed!`,
                icon: '../assets/icon.png',
                tag: 'focus-timer'
            });
            
            setTimeout(() => notification.close(), 5000);
        }
    }
    
    playSound() {
        if (!this.settings.soundAlertsEnabled) return;
        
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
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
        } catch (error) {
            console.log('Audio not available:', error);
        }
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
        
        if (this.currentIntervalIndex >= this.intervals.length) {
            this.currentIntervalIndex = 0;
            this.timeRemaining = this.intervals[0].duration;
        } else if (!this.isRunning) {
            this.timeRemaining = this.intervals[this.currentIntervalIndex].duration;
        }
        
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
        localStorage.setItem('electronFocusTimerState', JSON.stringify(state));
    }
    
    loadState() {
        const savedState = localStorage.getItem('electronFocusTimerState');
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
}

// Initialize timer when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.timer = new ElectronFocusTimer();
});

// Global timer functions for modal buttons
window.removeInterval = (index) => {
    if (window.timer) {
        window.timer.removeInterval(index);
    }
};