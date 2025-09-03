#!/bin/bash

# Floating Timer - Installation Script
# This script installs dependencies and prepares the app for development or building

echo "🕐 Floating Timer - Installation Script"
echo "======================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first:"
    echo "   https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js found: $(node --version)"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ npm found: $(npm --version)"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install

if [ $? -eq 0 ]; then
    echo "✅ Dependencies installed successfully!"
else
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo ""
echo "🚀 Installation complete! You can now:"
echo ""
echo "  Development mode:"
echo "    npm start"
echo ""
echo "  Build for macOS:"
echo "    npm run build-mac"
echo ""
echo "  The built app will be in the 'dist' directory"
echo "  Look for 'Floating Timer.app' and drag it to Applications folder"
echo ""
echo "📖 See README.md for more detailed instructions"