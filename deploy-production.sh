#!/bin/bash

echo "🚀 Deploying Floating Clock to floatingclock.zelusottomayor.com..."

# Check if we have the server IP configured
if grep -q "YOUR_SERVER_IP_HERE" config/deploy.yml; then
    echo "❌ Please update config/deploy.yml with your server IP first!"
    echo "   Replace 'YOUR_SERVER_IP_HERE' with your actual server IP address"
    exit 1
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Check if we have the Rails master key
if [ ! -f .kamal/secrets ] || [ ! -s .kamal/secrets ]; then
    echo "❌ Rails master key not found in .kamal/secrets"
    echo "   Please add your Rails master key:"
    echo "   echo 'your_master_key_here' > .kamal/secrets"
    exit 1
fi

# Build assets
echo "📦 Building production assets..."
RAILS_ENV=production yarn build:css
RAILS_ENV=production yarn build

# Precompile assets
echo "🔨 Precompiling Rails assets..."
RAILS_ENV=production bin/rails assets:precompile

# Deploy with KAMAL
echo "🐳 Deploying with KAMAL..."
bin/kamal deploy

echo ""
echo "✅ Production deployment complete!"
echo "🌐 Your app should be available at: https://floatingclock.zelusottomayor.com"
echo ""
echo "Useful commands:"
echo "  bin/kamal logs          - View logs"
echo "  bin/kamal app exec --interactive --reuse 'bin/rails console'  - Rails console"
echo "  bin/kamal app exec --interactive --reuse bash                 - Server shell"
echo "  bin/kamal rollback      - Rollback to previous version"
