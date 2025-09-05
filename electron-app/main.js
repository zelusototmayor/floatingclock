const { app, BrowserWindow, ipcMain, screen, Menu } = require('electron');
const path = require('path');

// Keep a global reference of the window object
let mainWindow;
let floatingWindow;

function createWindow() {
    // Create the browser window
    mainWindow = new BrowserWindow({
        width: 800,
        height: 600,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        icon: path.join(__dirname, 'assets', 'icon.png'),
        titleBarStyle: 'default',
        show: false
    });

    // Load the app
    mainWindow.loadFile('renderer/index.html');

    // Show when ready to prevent visual flash
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // Emitted when the window is closed
    mainWindow.on('closed', () => {
        mainWindow = null;
        if (floatingWindow) {
            floatingWindow.close();
        }
    });
}

function createFloatingWindow() {
    if (floatingWindow) {
        floatingWindow.focus();
        return;
    }

    const { width, height } = screen.getPrimaryDisplay().workAreaSize;
    
    floatingWindow = new BrowserWindow({
        width: 280,
        height: 120,
        x: width - 300,
        y: 30,
        frame: false,
        alwaysOnTop: true,
        skipTaskbar: true,
        resizable: true,
        minimizable: false,
        maximizable: false,
        closable: true,
        focusable: true,
        show: false,
        transparent: true,
        vibrancy: 'hud', // macOS only
        visualEffectState: 'active', // macOS only
        titleBarStyle: 'hidden',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        }
    });

    // Set window level to be above everything
    floatingWindow.setAlwaysOnTop(true, 'floating', 1);
    floatingWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    floatingWindow.setFullScreenable(false);

    // Load floating window content
    floatingWindow.loadFile('renderer/floating.html');

    floatingWindow.once('ready-to-show', () => {
        floatingWindow.show();
        floatingWindow.focus();
    });

    // Prevent the window from being hidden when it loses focus
    floatingWindow.on('blur', () => {
        // Aggressive refocus every 2 seconds when blurred
        setTimeout(() => {
            if (floatingWindow && !floatingWindow.isDestroyed()) {
                floatingWindow.focus();
                floatingWindow.setAlwaysOnTop(true, 'floating', 1);
            }
        }, 2000);
    });

    floatingWindow.on('closed', () => {
        floatingWindow = null;
    });

    // Make sure window stays within screen bounds
    floatingWindow.on('moved', () => {
        if (!floatingWindow) return;
        
        const bounds = floatingWindow.getBounds();
        const display = screen.getDisplayNearestPoint({ x: bounds.x, y: bounds.y });
        const workArea = display.workArea;
        
        let newX = bounds.x;
        let newY = bounds.y;
        
        // Keep window within screen bounds
        if (bounds.x < workArea.x) newX = workArea.x;
        if (bounds.y < workArea.y) newY = workArea.y;
        if (bounds.x + bounds.width > workArea.x + workArea.width) {
            newX = workArea.x + workArea.width - bounds.width;
        }
        if (bounds.y + bounds.height > workArea.y + workArea.height) {
            newY = workArea.y + workArea.height - bounds.height;
        }
        
        if (newX !== bounds.x || newY !== bounds.y) {
            floatingWindow.setPosition(newX, newY);
        }
    });
}

// IPC handlers
ipcMain.handle('create-floating-window', () => {
    createFloatingWindow();
});

ipcMain.handle('close-floating-window', () => {
    if (floatingWindow) {
        floatingWindow.close();
        floatingWindow = null;
    }
});

ipcMain.handle('update-floating-timer', (event, data) => {
    if (floatingWindow) {
        floatingWindow.webContents.send('timer-update', data);
    }
});

ipcMain.handle('get-app-path', () => {
    return app.getAppPath();
});

ipcMain.handle('move-floating-window', (event, deltaX, deltaY) => {
    if (floatingWindow) {
        const currentPos = floatingWindow.getPosition();
        const newX = currentPos[0] + deltaX;
        const newY = currentPos[1] + deltaY;
        
        // Keep window within screen bounds
        const display = screen.getPrimaryDisplay();
        const workArea = display.workArea;
        const bounds = floatingWindow.getBounds();
        
        const clampedX = Math.max(workArea.x, Math.min(workArea.x + workArea.width - bounds.width, newX));
        const clampedY = Math.max(workArea.y, Math.min(workArea.y + workArea.height - bounds.height, newY));
        
        floatingWindow.setPosition(clampedX, clampedY);
    }
});

// Timer control IPC handlers for floating window
ipcMain.handle('floating-toggle-timer', () => {
    if (mainWindow) {
        mainWindow.webContents.send('timer-action', 'toggle');
    }
});

ipcMain.handle('floating-skip-interval', () => {
    if (mainWindow) {
        mainWindow.webContents.send('timer-action', 'skip');
    }
});

ipcMain.handle('floating-reset-timer', () => {
    if (mainWindow) {
        mainWindow.webContents.send('timer-action', 'reset');
    }
});

// App event handlers
app.whenReady().then(() => {
    createWindow();

    // Create application menu
    const template = [
        {
            label: 'Floating Timer',
            submenu: [
                { role: 'about' },
                { type: 'separator' },
                { role: 'services' },
                { type: 'separator' },
                { role: 'hide' },
                { role: 'hideothers' },
                { role: 'unhide' },
                { type: 'separator' },
                { role: 'quit' }
            ]
        },
        {
            label: 'Edit',
            submenu: [
                { role: 'undo' },
                { role: 'redo' },
                { type: 'separator' },
                { role: 'cut' },
                { role: 'copy' },
                { role: 'paste' },
                { role: 'selectall' }
            ]
        },
        {
            label: 'View',
            submenu: [
                { role: 'reload' },
                { role: 'forceReload' },
                { role: 'toggleDevTools' },
                { type: 'separator' },
                { role: 'resetZoom' },
                { role: 'zoomIn' },
                { role: 'zoomOut' },
                { type: 'separator' },
                { role: 'togglefullscreen' }
            ]
        },
        {
            label: 'Window',
            submenu: [
                { role: 'minimize' },
                { role: 'close' },
                { type: 'separator' },
                {
                    label: 'Floating Timer',
                    click: () => createFloatingWindow()
                }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('before-quit', () => {
    if (floatingWindow) {
        floatingWindow.close();
    }
});

// Prevent navigation away from the app
app.on('web-contents-created', (event, contents) => {
    contents.on('new-window', (event, navigationUrl) => {
        event.preventDefault();
    });
    
    contents.on('will-navigate', (event, navigationUrl) => {
        if (navigationUrl !== contents.getURL()) {
            event.preventDefault();
        }
    });
});