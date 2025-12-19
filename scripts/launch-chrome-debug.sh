#!/bin/bash

# Launch Chrome with Remote Debugging for Claude Code Integration
# This enables Chrome DevTools Protocol access on port 9222

echo ""
echo "========================================"
echo " Chrome DevTools Remote Debugging"
echo "========================================"
echo ""
echo "Starting Chrome with remote debugging enabled..."
echo "Port: 9222"
echo ""

# Create user data directory if it doesn't exist
USER_DATA_DIR="$HOME/.chrome-debug-profile"
mkdir -p "$USER_DATA_DIR"

# Detect Chrome binary location based on OS
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    CHROME_BIN="google-chrome"
elif [[ "$OSTYPE" == "darwin"* ]]; then
    CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
else
    echo "ERROR: Unsupported OS"
    exit 1
fi

# Launch Chrome with remote debugging
echo "Launching Chrome..."
"$CHROME_BIN" --remote-debugging-port=9222 --user-data-dir="$USER_DATA_DIR" &

echo ""
echo "Chrome launched with remote debugging on port 9222"
echo "You can now connect Claude Code using the MCP setup"
echo ""
