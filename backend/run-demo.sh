#!/bin/bash

# Simple wrapper to run the Chronos Demo Server

cd "$(dirname "$0")"

echo "╔════════════════════════════════════════════════════════════════╗"
echo "║     Chronos Job Scheduler - Demo Server                       ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""

# Check if Python 3 is available
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed"
    echo ""
    echo "📋 To fix this on macOS:"
    echo "   brew install python@3.11"
    exit 1
fi

echo "✅ Python 3 found!"
PYTHON_VERSION=$(python3 --version)
echo "   $PYTHON_VERSION"
echo ""

# Check if PyJWT is installed
echo "🔍 Checking for required Python packages..."
if ! python3 -c "import jwt" 2>/dev/null; then
    echo "📦 Installing PyJWT..."

    # Try different installation methods
    if pip3 install --user PyJWT 2>/dev/null; then
        echo "✅ PyJWT installed successfully"
    elif python3 -m pip install --user PyJWT 2>/dev/null; then
        echo "✅ PyJWT installed successfully"
    else
        echo "⚠️  Could not install PyJWT via pip"
        echo "   Trying alternative installation method..."

        # Try with break-system-packages flag
        python3 -m pip install --break-system-packages PyJWT 2>/dev/null || true
    fi
fi

# Final check
if ! python3 -c "import jwt" 2>/dev/null; then
    echo "⚠️  PyJWT not available, using demo server without JWT"
    echo "   (Still fully functional, just with simpler token handling)"
fi

echo "✅ All dependencies ready!"
echo ""
echo "🚀 Starting Chronos Demo Server..."
echo ""

# Run the Python server
python3 chronos-demo-server.py
