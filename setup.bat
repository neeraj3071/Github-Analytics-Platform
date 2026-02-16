@echo off
REM GitHub Analytics Platform - Setup Script for Windows
REM This script automates the initial setup process

echo ========================================
echo GitHub Analytics Platform - Setup Script
echo ========================================
echo.

REM Check Node.js
echo Checking Node.js version...
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Node.js not found. Please install Node.js 18 or higher.
    echo Download from: https://nodejs.org/
    pause
    exit /b 1
)
echo Node.js version: 
node -v
echo.

REM Check pnpm
echo Checking pnpm...
pnpm -v >nul 2>&1
if %errorlevel% neq 0 (
    echo pnpm not found. Installing pnpm...
    npm install -g pnpm
)
echo pnpm version:
pnpm -v
echo.

REM Check Docker
echo Checking Docker...
docker -v >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Docker not found. Please install Docker Desktop.
    echo Download from: https://www.docker.com/products/docker-desktop
    pause
    exit /b 1
)
echo Docker version:
docker -v
echo.

REM Check Docker Compose
echo Checking Docker Compose...
docker-compose version >nul 2>&1
if %errorlevel% neq 0 (
    docker compose version >nul 2>&1
    if %errorlevel% neq 0 (
        echo Error: Docker Compose not found.
        pause
        exit /b 1
    )
)
echo Docker Compose OK
echo.

REM Install dependencies
echo Installing dependencies...
pnpm install
if %errorlevel% neq 0 (
    echo Error: Failed to install dependencies
    pause
    exit /b 1
)
echo Dependencies installed successfully
echo.

REM Setup environment file
echo Setting up environment...
if not exist .env (
    copy .env.example .env
    echo Created .env file from template
    echo.
    echo IMPORTANT: Edit .env and add your GitHub token!
    echo Get a token from: https://github.com/settings/tokens
    echo.
    pause
) else (
    echo .env file already exists
)
echo.

REM Start Docker containers
echo Starting PostgreSQL and Redis containers...
docker-compose up -d
if %errorlevel% neq 0 (
    echo Error: Failed to start containers
    pause
    exit /b 1
)
echo.

REM Wait for PostgreSQL
echo Waiting for PostgreSQL to be ready...
timeout /t 5 /nobreak >nul
echo.

REM Initialize database
echo Initializing database...
cd apps\api
call pnpm prisma generate
call pnpm prisma db push
cd ..\..
echo Database initialized successfully
echo.

REM Final instructions
echo ========================================
echo Setup complete!
echo ========================================
echo.
echo Next steps:
echo   1. Make sure your GitHub token is in .env
echo   2. Run: pnpm dev
echo   3. Open: http://localhost:5173
echo.
echo Useful commands:
echo   pnpm dev              - Start development servers
echo   pnpm db:studio        - Open Prisma Studio
echo   docker-compose logs   - View container logs
echo   pnpm lint             - Lint code
echo   pnpm test             - Run tests
echo.
echo Documentation:
echo   README.md             - Main documentation
echo   docs\API.md           - API documentation
echo   docs\DEPLOYMENT.md    - Deployment guide
echo.
echo Happy coding!
pause
