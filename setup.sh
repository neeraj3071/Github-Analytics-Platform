#!/bin/bash

# GitHub Analytics Platform - Setup Script
# This script automates the initial setup process

set -e

echo "🚀 GitHub Analytics Platform - Setup Script"
echo "==========================================="
echo ""

# Check Node.js version
echo "📦 Checking Node.js version..."
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Error: Node.js 18 or higher is required. Current version: $(node -v)"
    exit 1
fi
echo "✅ Node.js version OK: $(node -v)"

# Check pnpm
echo "📦 Checking pnpm..."
if ! command -v pnpm &> /dev/null; then
    echo "❌ pnpm not found. Installing pnpm..."
    npm install -g pnpm
fi
echo "✅ pnpm version: $(pnpm -v)"

# Check Docker
echo "🐳 Checking Docker..."
if ! command -v docker &> /dev/null; then
    echo "❌ Docker not found. Please install Docker Desktop:"
    echo "   https://www.docker.com/products/docker-desktop"
    exit 1
fi
echo "✅ Docker version: $(docker -v)"

# Check Docker Compose
echo "🐳 Checking Docker Compose..."
if ! command -v docker-compose &> /dev/null; then
    echo "⚠️  docker-compose not found, trying 'docker compose'..."
    if ! docker compose version &> /dev/null; then
        echo "❌ Docker Compose not available. Please install Docker Desktop."
        exit 1
    fi
    DOCKER_COMPOSE="docker compose"
else
    DOCKER_COMPOSE="docker-compose"
fi
echo "✅ Docker Compose OK"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
pnpm install

# Setup environment file
echo ""
echo "🔧 Setting up environment..."
if [ ! -f .env ]; then
    cp .env.example .env
    echo "✅ Created .env file from template"
    echo ""
    echo "⚠️  IMPORTANT: Edit .env and add your GitHub token!"
    echo "   Get a token from: https://github.com/settings/tokens"
    echo ""
    read -p "Press enter to continue after adding your token..."
else
    echo "✅ .env file already exists"
fi

# Start Docker containers
echo ""
echo "🐳 Starting PostgreSQL and Redis containers..."
$DOCKER_COMPOSE up -d

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 5

# Check if containers are running
if ! docker ps | grep -q github-analytics-postgres; then
    echo "❌ PostgreSQL container failed to start"
    echo "Run: docker-compose logs postgres"
    exit 1
fi
echo "✅ PostgreSQL is running"

if ! docker ps | grep -q github-analytics-redis; then
    echo "⚠️  Redis container not running (optional)"
else
    echo "✅ Redis is running"
fi

# Initialize database
echo ""
echo "🗄️  Initializing database..."
cd apps/api
pnpm prisma generate
pnpm prisma db push
cd ../..
echo "✅ Database initialized"

# Final instructions
echo ""
echo "✅ Setup complete!"
echo ""
echo "🎉 Next steps:"
echo "   1. Make sure your GitHub token is in .env"
echo "   2. Run: pnpm dev"
echo "   3. Open: http://localhost:5173"
echo ""
echo "📚 Useful commands:"
echo "   pnpm dev              - Start development servers"
echo "   pnpm db:studio        - Open Prisma Studio"
echo "   docker-compose logs   - View container logs"
echo "   pnpm lint             - Lint code"
echo "   pnpm test             - Run tests"
echo ""
echo "📖 Documentation:"
echo "   README.md             - Main documentation"
echo "   docs/API.md           - API documentation"
echo "   docs/DEPLOYMENT.md    - Deployment guide"
echo ""
echo "Happy coding! 🚀"
