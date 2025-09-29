#!/bin/bash

# Hidden Camera Finder - Professional Setup Script
# This script sets up the development environment with comprehensive checks

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_header() {
    echo -e "${PURPLE}$1${NC}"
}

# Header
print_header "🔍 Hidden Camera Finder - Professional Setup Script"
print_header "=================================================="

# Check system requirements
print_info "Checking system requirements..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js 18+ first."
    print_info "Visit: https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    print_error "Node.js version 18+ is required. Current version: $(node -v)"
    print_info "Please upgrade Node.js to version 18 or higher"
    exit 1
fi

print_status "Node.js version: $(node -v)"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    print_error "npm is not installed. Please install npm first."
    exit 1
fi

print_status "npm version: $(npm -v)"

# Check if git is installed
if ! command -v git &> /dev/null; then
    print_warning "Git is not installed. Some features may not work properly."
else
    print_status "Git version: $(git --version)"
fi

# Create project structure
print_info "Setting up project structure..."

# Create necessary directories
mkdir -p backend/logs
mkdir -p backend/coverage
mkdir -p frontend/assets/screenshots

print_status "Project directories created"

# Install backend dependencies
print_info "Installing backend dependencies..."
cd backend

# Check if package.json exists
if [ ! -f package.json ]; then
    print_error "package.json not found in backend directory"
    exit 1
fi

# Install dependencies
npm install

if [ $? -ne 0 ]; then
    print_error "Failed to install backend dependencies"
    exit 1
fi

print_status "Backend dependencies installed"

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    print_info "Creating .env file..."
    cat > .env << EOF
# Hidden Camera Finder - Environment Configuration
NODE_ENV=development
PORT=3000
LOG_LEVEL=info
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
RATE_LIMIT_MAX=100
EOF
    print_status ".env file created"
else
    print_info ".env file already exists"
fi

# Run security audit
print_info "Running security audit..."
npm audit --audit-level=moderate || print_warning "Security audit found issues. Please review and fix."

# Run linting
print_info "Running code linting..."
npm run lint || print_warning "Linting found issues. Please review and fix."

# Run tests
print_info "Running tests..."
npm test || print_warning "Some tests failed. Please review and fix."

cd ..

# Create frontend package.json if it doesn't exist
if [ ! -f frontend/package.json ]; then
    print_info "Creating frontend package.json..."
    cat > frontend/package.json << EOF
{
  "name": "hidden-camera-finder-frontend",
  "version": "1.0.0",
  "description": "Frontend for Hidden Camera Finder application",
  "main": "index.html",
  "scripts": {
    "start": "python -m http.server 8080",
    "serve": "python -m http.server 8080"
  },
  "keywords": ["security", "camera", "detection", "frontend"],
  "author": "Hidden Camera Finder Team",
  "license": "MIT"
}
EOF
    print_status "Frontend package.json created"
fi

# Create README for quick start
print_info "Creating quick start guide..."
cat > QUICK_START.md << EOF
# Hidden Camera Finder - Quick Start Guide

## 🚀 Getting Started

### 1. Start the Backend Server
\`\`\`bash
cd backend
npm start
\`\`\`

### 2. Open the Frontend
Open \`frontend/index.html\` in your browser or serve it:
\`\`\`bash
cd frontend
python -m http.server 8080
# Then visit http://localhost:8080
\`\`\`

## 🔧 Development

### Backend Development
\`\`\`bash
cd backend
npm run dev          # Start with nodemon
npm test            # Run tests
npm run lint        # Run linting
npm run format      # Format code
\`\`\`

### API Endpoints
- Health Check: \`GET /health\`
- API Info: \`GET /api\`
- Perform Scan: \`GET /api/scan\`
- Get Results: \`GET /api/scan/results\`
- Get Status: \`GET /api/scan/status\`
- Get History: \`GET /api/scan/history\`
- Get Stats: \`GET /api/scan/stats\`
- Export Results: \`GET /api/scan/export\`
- Clear Results: \`DELETE /api/scan\`

## 📚 Documentation
- API Reference: \`docs/api-reference.md\`
- Architecture: \`docs/architecture.md\`
- User Guide: \`docs/user-guide.md\`

## 🛠️ Troubleshooting
- Check if backend is running on port 3000
- Check browser console for errors
- Check backend logs in \`backend/logs/\`
EOF

print_status "Quick start guide created"

# Final status
print_header ""
print_header "🎉 Setup completed successfully!"
print_header ""

print_info "Project Structure:"
echo "├── backend/          # Node.js API server"
echo "├── frontend/         # Web interface"
echo "├── docs/            # Documentation"
echo "├── scripts/         # Setup scripts"
echo "└── QUICK_START.md   # Quick start guide"

print_header ""
print_info "Next Steps:"
echo "1. Start the backend: cd backend && npm start"
echo "2. Open frontend/index.html in your browser"
echo "3. Or serve frontend: cd frontend && python -m http.server 8080"

print_header ""
print_info "Development Commands:"
echo "- Backend dev: cd backend && npm run dev"
echo "- Run tests: cd backend && npm test"
echo "- Run linting: cd backend && npm run lint"
echo "- Format code: cd backend && npm run format"

print_header ""
print_warning "Important Notes:"
echo "- Backend runs on http://localhost:3000"
echo "- Frontend should be served from a web server (not file://)"
echo "- Check QUICK_START.md for detailed instructions"

print_header ""
print_status "Happy coding! 🔍"
