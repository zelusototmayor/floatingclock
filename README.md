# Floating Clock - Focus Timer App

A Rails-based focus timer application featuring Alex Hormozi's "One Little Clock" with Pomodoro intervals. The app includes both an in-page mode and a floating widget mode that automatically activates when you switch tabs or applications.

## Features

- **Pomodoro Timer**: 25-minute focus sessions with 5-minute short breaks and 15-minute long breaks
- **Floating Widget**: Automatically switches to a floating widget when you're not actively using the app
- **Customizable Intervals**: Add, remove, and modify timer intervals
- **Notifications**: Desktop notifications when sessions complete
- **Sound Alerts**: Audio feedback for session completion
- **Responsive Design**: Works on desktop and mobile devices
- **State Persistence**: Saves your timer state and settings locally

## Tech Stack

- **Backend**: Ruby on Rails 8.0
- **Frontend**: HTML, CSS, JavaScript (ES6+)
- **Styling**: Tailwind CSS
- **Asset Pipeline**: Propshaft with esbuild
- **Database**: SQLite3
- **Deployment**: KAMAL (Docker-based deployment)

## Getting Started

### Prerequisites

- Ruby 3.2.4
- Node.js 18+
- Yarn
- Docker (for KAMAL deployment)

### Local Development

1. **Clone and setup**:
   ```bash
   git clone <repository-url>
   cd floating-clock
   rbenv local 3.2.4
   bundle install
   yarn install
   ```

2. **Setup database**:
   ```bash
   bin/rails db:create db:migrate
   ```

3. **Build assets**:
   ```bash
   yarn build:css
   yarn build
   ```

4. **Start the server**:
   ```bash
   bin/dev
   ```

5. **Visit the app**: http://localhost:3000

### Quick Start Script

Use the included deployment script for a quick setup:

```bash
chmod +x deploy.sh
./deploy.sh
```

## Usage

### Basic Timer Controls

- **Start/Pause**: Begin or pause the current session
- **Skip**: Move to the next interval
- **Reset**: Return to the beginning of the first interval

### Floating Widget Mode

The app automatically switches to floating widget mode when:
- You switch to another tab
- You switch to another application
- The page loses focus

The floating widget provides:
- Compact timer display
- Basic controls (play/pause, skip, reset)
- Draggable and resizable interface
- Always-on-top behavior

### Customizing Intervals

1. Click "Customize Intervals" in the settings panel
2. Modify existing intervals or add new ones
3. Set custom names and durations (in minutes)
4. Save your changes

### Settings

- **Notifications**: Enable/disable desktop notifications
- **Sound Alerts**: Enable/disable audio feedback

## Deployment with KAMAL

This app is configured for deployment using KAMAL, a modern deployment tool for Rails applications.

### Prerequisites

- Docker installed on your server
- SSH access to your server
- Domain name (optional, for SSL)

### Deployment Steps

1. **Configure deployment**:
   ```bash
   # Edit config/deploy.yml with your server details
   # Update the servers section with your server IP
   ```

2. **Setup secrets**:
   ```bash
   # Add your RAILS_MASTER_KEY to .kamal/secrets
   echo "your_master_key_here" > .kamal/secrets
   ```

3. **Deploy**:
   ```bash
   bin/kamal deploy
   ```

4. **Monitor**:
   ```bash
   bin/kamal logs
   bin/kamal app exec --interactive --reuse "bin/rails console"
   ```

### KAMAL Commands

- `bin/kamal deploy` - Deploy the application
- `bin/kamal logs` - View application logs
- `bin/kamal app exec --interactive --reuse "bin/rails console"` - Access Rails console
- `bin/kamal app exec --interactive --reuse "bash"` - Access server shell

## Development

### Asset Building

- **CSS**: `yarn build:css` - Builds Tailwind CSS
- **JavaScript**: `yarn build` - Builds JavaScript with esbuild

### Testing

```bash
bin/rails test
```

### Code Quality

```bash
bin/rubocop
bin/brakeman
```

## Architecture

The app follows a simple structure:

- **Controller**: `TimerController` handles the main page
- **View**: Single page application with embedded JavaScript
- **JavaScript**: `FocusTimer` class manages all timer functionality
- **CSS**: Custom styles built on top of Tailwind CSS

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is open source and available under the [MIT License](LICENSE).

## Acknowledgments

- Inspired by Alex Hormozi's "One Little Clock" concept
- Built with modern Rails 8.0 and KAMAL deployment
- Uses Tailwind CSS for responsive design
