#!/bin/bash

echo "🚀 Deploying Floating Clock with KAMAL..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Build assets
echo "📦 Building assets..."
yarn build:css
yarn build

# Setup database
echo "🗄️  Setting up database..."
bin/rails db:create db:migrate

# Deploy with KAMAL
echo "🐳 Deploying with KAMAL..."
bin/kamal deploy

echo "✅ KAMAL deployment complete!"
echo ""
echo "Useful commands:"
echo "  bin/kamal logs          - View logs"
echo "  bin/kamal app exec --interactive --reuse 'bin/rails console'  - Rails console"
echo "  bin/kamal app exec --interactive --reuse bash                 - Server shell"
