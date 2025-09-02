#!/bin/bash

echo "🚀 Deploying Floating Clock Rails App..."

# Build assets
echo "📦 Building assets..."
yarn build:css
yarn build

# Setup database
echo "🗄️  Setting up database..."
bin/rails db:create db:migrate

# Start the server
echo "🌐 Starting Rails server..."
bin/rails server -p 3000 -b 0.0.0.0

echo "✅ Deployment complete! App running at http://localhost:3000"
