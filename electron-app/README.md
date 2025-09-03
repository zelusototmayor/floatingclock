# Floating Timer - Native Desktop App

A powerful always-on-top focus timer with Pomodoro intervals, built with Electron for true native always-on-top functionality that works across all applications and desktop spaces.

## ✨ Features

- **True Always-On-Top**: Native Electron window stays above ALL applications, even Cursor/VSCode
- **Desktop Space Persistence**: Visible across all macOS desktop spaces and full-screen apps
- **Floating Mini Window**: Minimal overlay that doesn't interfere with your work
- **Pomodoro Timer**: Customizable focus and break intervals
- **Sound & Notifications**: Audio alerts and system notifications
- **Persistent State**: Remembers your settings and timer progress

## 🚀 Quick Start

### Development Mode

1. **Install Dependencies**:
   ```bash
   cd electron-app
   npm install
   ```

2. **Run in Development**:
   ```bash
   npm start
   ```

### Building for macOS

1. **Build App**:
   ```bash
   npm run build-mac
   ```

2. **Find Your App**:
   - Built app will be in `dist/` directory
   - Look for `Floating Timer.app`
   - Drag to Applications folder to install

## 📱 How to Use

### Main Window
- Start/pause timer with spacebar or button
- Skip intervals when needed
- Customize intervals (focus/break durations)
- Toggle floating window on/off

### Floating Window
- **Always stays on top** - even above other apps
- **Works across desktop spaces** - follows you everywhere
- **Draggable** - position anywhere on screen
- **Minimal controls** - play/pause/skip/reset
- **Close button** - X in top-right corner

### Settings
- **Enable Notifications**: System notifications when intervals complete
- **Sound Alerts**: Audio beeps when sessions end
- **Always On Top**: Control floating window behavior

## 🔧 Technical Features

### Native Always-On-Top
- Uses Electron's `alwaysOnTop: true` with maximum priority
- `setVisibleOnAllWorkspaces(true)` for desktop space persistence
- Aggressive focus maintenance every 2 seconds
- Special 'toolbar' window type for better macOS integration

### Window Management
- Frameless floating window for minimal visual impact
- Transparent background with macOS vibrancy effects
- Automatic screen boundary enforcement
- Draggable interface with protected control areas

## 🛠️ Development

### Project Structure
```
electron-app/
├── main.js           # Main Electron process
├── preload.js        # Secure IPC bridge
├── package.json      # Dependencies and build config
└── renderer/         # UI files
    ├── index.html    # Main timer interface
    ├── floating.html # Floating window
    ├── styles.css    # Styling
    ├── timer.js      # Main timer logic
    └── floating-timer.js # Floating window logic
```

### Build Commands
- `npm start` - Development mode
- `npm run build` - Build for current platform
- `npm run build-mac` - Build macOS .dmg installer
- `npm run pack` - Build without installer

## 🎯 Always-On-Top Guarantee

Unlike web-based timers, this Electron app provides **guaranteed always-on-top** functionality:

- ✅ Stays above Cursor, VSCode, and all other apps
- ✅ Persists across macOS desktop spaces
- ✅ Survives full-screen app switching
- ✅ Works with Mission Control and Spaces
- ✅ Never gets buried or hidden

Perfect for the "One Little Clock" productivity method!

## 📦 Distribution

The built app is a standard macOS application that:
- Installs like any native app
- Appears in Applications folder
- Shows in Dock when running
- Integrates with macOS notifications
- No browser or web dependencies required

## 🐛 Troubleshooting

**Floating window not staying on top?**
- Make sure "Always On Top" is enabled in settings
- Try closing and reopening the floating window

**App won't launch?**
- Make sure you have the latest version of macOS
- Check Console.app for error messages
- Try rebuilding: `npm run build-mac`

**Notifications not working?**
- Grant notification permissions in System Preferences
- Enable notifications in the app settings